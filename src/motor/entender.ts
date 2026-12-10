/**
 * Entende a pergunta digitada (ou falada) pelo usuário e a liga a uma intenção
 * da ontologia de anamnese. Roda inteiro no aparelho, sem IA paga:
 * normalização + sinônimos + casamento aproximado com os exemplos de cada intenção.
 */
import type { Intencao } from './esquemas'
import { normalizar, similaridade, tokens } from './texto'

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

type Indice = { intencao: Intencao; frases: string[][]; rotulo: string[] }[]

export function criarIndice(ontologia: Intencao[]): Indice {
  return ontologia.map((intencao) => ({
    intencao,
    frases: intencao.exemplos.map(tokens).filter((t) => t.length > 0),
    rotulo: tokens(intencao.rotulo),
  }))
}

export function candidatos(pergunta: string, indice: Indice, quantos = 3): Candidato[] {
  const t = tokens(pergunta)
  const exata = normalizar(pergunta)
  if (!exata) return []
  return indice
    .map(({ intencao, frases, rotulo }) => {
      if (intencao.exemplos.some((e) => normalizar(e) === exata)) return { intencao, pontuacao: 1 }
      if (!t.length) return { intencao, pontuacao: 0 }
      const melhor = Math.max(similaridade(t, rotulo) * 0.9, ...frases.map((f) => similaridade(t, f)))
      return { intencao, pontuacao: melhor }
    })
    .sort((a, b) => b.pontuacao - a.pontuacao)
    .slice(0, quantos)
}

export function entender(pergunta: string, indice: Indice): Entendimento {
  const lista = candidatos(pergunta, indice)
  const [primeiro, segundo] = lista
  if (!primeiro || primeiro.pontuacao < LIMIAR_DUVIDA) return { tipo: 'nao-entendido' }
  const folga = primeiro.pontuacao - (segundo?.pontuacao ?? 0)
  if (primeiro.pontuacao >= LIMIAR_CERTEZA && (folga >= MARGEM_MINIMA || primeiro.pontuacao === 1)) {
    return { tipo: 'entendido', intencao: primeiro.intencao, pontuacao: primeiro.pontuacao }
  }
  return { tipo: 'duvida', opcoes: lista.filter((c) => c.pontuacao >= LIMIAR_DUVIDA) }
}
