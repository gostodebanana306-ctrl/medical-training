/**
 * Entende a pergunta digitada (ou falada) pelo usuário e a liga a uma intenção
 * da ontologia de anamnese. Roda inteiro no aparelho, sem IA paga:
 * normalização + sinônimos + casamento aproximado com os exemplos de cada intenção.
 */
import type { Intencao } from './esquemas'
import { normalizar, palavrasParecidas, similaridade, tokens } from './texto'

export type Candidato = { intencao: Intencao; pontuacao: number }

export type Entendimento =
  /** Certeza suficiente: responde direto. */
  | { tipo: 'entendido'; intencao: Intencao; pontuacao: number }
  /** Ficou em dúvida: mostra "Você quis dizer…?" com até 3 opções. */
  | { tipo: 'duvida'; opcoes: Candidato[] }
  | { tipo: 'nao-entendido' }

/** Limiares calibrados com testes/entender.test.ts. */
export const LIMIAR_CERTEZA = 0.62
export const LIMIAR_DUVIDA = 0.4
/** Se as duas melhores intenções ficam muito próximas, pergunta em vez de chutar. */
const MARGEM_MINIMA = 0.06

type Indice = { itens: { intencao: Intencao; frases: string[][]; rotulo: string[] }[]; peso: (t: string) => number }

/**
 * Prepara a ontologia para busca. Cada palavra recebe um peso IDF: palavras que
 * aparecem em poucas intenções ("família", "viagra") pesam mais do que as que
 * aparecem em muitas ("dor", "tem").
 */
export function criarIndice(ontologia: Intencao[]): Indice {
  const itens = ontologia.map((intencao) => ({
    intencao,
    frases: intencao.exemplos.map(tokens).filter((t) => t.length > 0),
    rotulo: tokens(intencao.rotulo),
  }))
  const df = new Map<string, number>()
  for (const it of itens) for (const t of new Set([...it.frases.flat(), ...it.rotulo])) df.set(t, (df.get(t) ?? 0) + 1)
  const n = itens.length
  const idf = (d: number) => Math.log(1 + n / d)
  const vocabulario = [...df.keys()]
  const mediana = idf(1 + Math.round(n / 20))
  const cache = new Map<string, number>()
  const peso = (t: string): number => {
    let p = cache.get(t)
    if (p !== undefined) return p
    const d = df.get(t)
    if (d) p = idf(d)
    else {
      // palavra fora do vocabulário: usa a parecida mais próxima (erro de digitação), senão um peso médio
      const parecida = vocabulario.find((v) => palavrasParecidas(t, v) > 0)
      p = parecida ? idf(df.get(parecida)!) : mediana
    }
    cache.set(t, p)
    return p
  }
  return { itens, peso }
}

export function candidatos(pergunta: string, indice: Indice, quantos = 3): Candidato[] {
  const t = tokens(pergunta)
  const exata = normalizar(pergunta)
  if (!exata) return []
  const { peso } = indice
  return indice.itens
    .map(({ intencao, frases, rotulo }) => {
      if (intencao.exemplos.some((e) => normalizar(e) === exata)) return { intencao, pontuacao: 1 }
      if (!t.length) return { intencao, pontuacao: 0 }
      const melhor = Math.max(similaridade(t, rotulo, peso) * 0.9, ...frases.map((f) => similaridade(t, f, peso)))
      return { intencao, pontuacao: melhor }
    })
    .sort((a, b) => b.pontuacao - a.pontuacao)
    .slice(0, quantos)
}

/**
 * Liga a pergunta a uma intenção. `temResposta` (opcional) diz se o caso responde
 * a intenção com uma fala própria: quando duas intenções empatam (ex.: "teve algum
 * sangramento?" serve a sangramento atual e a antecedente de sangramento) e só uma
 * tem fala no caso, o paciente entende a pergunta no sentido que faz sentido para ele.
 */
export function entender(pergunta: string, indice: Indice, temResposta?: (id: string) => boolean): Entendimento {
  const lista = candidatos(pergunta, indice)
  const [primeiro, segundo] = lista
  if (!primeiro || primeiro.pontuacao < LIMIAR_DUVIDA) return { tipo: 'nao-entendido' }
  const folga = primeiro.pontuacao - (segundo?.pontuacao ?? 0)
  if (primeiro.pontuacao >= LIMIAR_CERTEZA && folga >= MARGEM_MINIMA) {
    return { tipo: 'entendido', intencao: primeiro.intencao, pontuacao: primeiro.pontuacao }
  }
  if (primeiro.pontuacao >= LIMIAR_CERTEZA && temResposta) {
    const empatadas = lista.filter((c) => primeiro.pontuacao - c.pontuacao < MARGEM_MINIMA)
    const doCaso = empatadas.filter((c) => temResposta(c.intencao.id))
    if (doCaso.length === 1) return { tipo: 'entendido', intencao: doCaso[0].intencao, pontuacao: doCaso[0].pontuacao }
  }
  return { tipo: 'duvida', opcoes: lista.filter((c) => c.pontuacao >= LIMIAR_DUVIDA) }
}
