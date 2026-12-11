/**
 * Avaliação da partida pela rubrica do caso: nota, itens cumpridos/perdidos,
 * erros críticos, doses fora da faixa, impressão inicial e diagnóstico.
 * O debriefing da preceptora é montado a partir daqui.
 */
import type { Condicao, ItemRubrica } from './esquemas'
import { cumpre, consultasDo, descreverReceita, duracaoTotal, nomeDoAlvo, opcaoDeFala, separar, type ConferenciaEscore, type Contexto, type Estado, type Registro } from './simulacao'

export type StatusItem =
  /** obrigatório/desejável feito dentro do prazo */
  | 'cumprido'
  /** feito, mas depois do prazo (ate_minuto): vale metade */
  | 'atrasado'
  | 'nao-cumprido'
  /** desnecessário ou erro crítico que o usuário NÃO fez */
  | 'evitado'
  /** desnecessário ou erro crítico que o usuário fez */
  | 'cometido'

export type ItemAvaliado = { item: ItemRubrica; status: StatusItem; pontos: number }

export type AlertaDose = { minuto: number; medicamento: string; dada: string; problema: string }

type OpcaoAvaliada = { texto: string; feedback: string; nota: number }

/** Um momento de comunicação: o que o paciente disse, o que você respondeu e a melhor resposta. */
export type FalaAvaliada = {
  id: string
  texto: string
  peso: number
  pontos: number
  /** Ausente se o momento não aconteceu ou ficou sem resposta. */
  escolhida?: OpcaoAvaliada
  melhor: OpcaoAvaliada
}

export type Avaliacao = {
  nota: number
  pontosObtidos: number
  pontosPossiveis: number
  penalidades: number
  itens: ItemAvaliado[]
  errosCriticos: ItemAvaliado[]
  doses: AlertaDose[]
  impressao: {
    escolhida?: string
    esperada: string
    achadosNotados: string[]
    achadosPerdidos: string[]
    distratoresMarcados: string[]
  }
  diagnostico: { dados: string[]; principal: string; acertou: boolean }
  duracaoMin: number
  dicasUsadas: number
  /** Pontos por categoria (só obrigatórios e desejáveis). */
  categorias: { categoria: ItemRubrica['categoria']; obtidos: number; possiveis: number }[]
  /** Metas de tempo (itens com `marco`): meta em minutos e quando o usuário cumpriu. */
  marcos: { rotulo: string; meta?: number; minuto?: number }[]
  /** Momentos de comunicação com escolha de fala. */
  falas: FalaAvaliada[]
  /** Escores que o caso espera: o último preenchimento de cada um (ou nenhum). */
  escores: { id: string; conferencia?: ConferenciaEscore }[]
}

/** Pontos descontados por prescrição com dose ou via inadequada. */
export const PENALIDADE_DOSE = 5
/** Pontos descontados por dica da preceptora. */
export const PENALIDADE_DICA = 2
/** Com qualquer erro crítico, a nota não passa disto. */
export const TETO_COM_ERRO_CRITICO = 40

export function avaliar(estado: Estado, ctx: Contexto): Avaliacao {
  const { caso } = ctx
  const reg = estado.registros
  const consultas = consultasDo(caso)

  const itens: ItemAvaliado[] = caso.rubrica.map((item) => {
    const feito = cumpre(item.condicao, reg, { consultas, peso_kg: caso.paciente.peso_kg })
    if (item.tipo === 'desnecessario') return { item, status: feito ? 'cometido' : 'evitado', pontos: feito ? -item.peso : 0 }
    if (item.tipo === 'erro-critico') return { item, status: feito ? 'cometido' : 'evitado', pontos: 0 }
    if (feito) return { item, status: 'cumprido', pontos: item.peso }
    if (cumpre(item.condicao, reg, { ignorarPrazo: true, consultas, peso_kg: caso.paciente.peso_kg })) return { item, status: 'atrasado', pontos: item.peso / 2 }
    return { item, status: 'nao-cumprido', pontos: 0 }
  })

  const falas: FalaAvaliada[] = caso.falas.map((f) => {
    const r = reg.find((x) => x.acao.startsWith(`falar:${f.id}.`))
    const escolhida = r ? opcaoDeFala(r.acao, caso).opcao : undefined
    const melhor = [...f.opcoes].sort((a, b) => b.nota - a.nota)[0]
    const resumo = (o: typeof melhor): OpcaoAvaliada => ({ texto: o.texto, feedback: o.feedback, nota: o.nota })
    return {
      id: f.id,
      texto: f.texto,
      peso: f.peso,
      pontos: escolhida ? f.peso * escolhida.nota : 0,
      escolhida: escolhida ? resumo(escolhida) : undefined,
      melhor: resumo(melhor),
    }
  })

  const doses: AlertaDose[] = reg.flatMap((r) => {
    const c = r.conferencia
    if (!c || (c.status !== 'fora-da-faixa' && c.status !== 'via-inadequada')) return []
    const rx = r.detalhe!.prescricao!
    return [
      {
        minuto: r.minuto,
        medicamento: nomeDoAlvo(r.acao, ctx),
        dada: descreverReceita('', rx).trim(),
        problema: c.esperado,
      },
    ]
  })

  const pontosPossiveis =
    caso.rubrica.filter((i) => i.tipo === 'obrigatorio' || i.tipo === 'desejavel').reduce((s, i) => s + i.peso, 0) + falas.reduce((s, f) => s + f.peso, 0)
  const positivos = itens.filter((i) => i.pontos > 0).reduce((s, i) => s + i.pontos, 0) + falas.reduce((s, f) => s + f.pontos, 0)
  const penalidades =
    -itens.filter((i) => i.pontos < 0).reduce((s, i) => s + i.pontos, 0) + doses.length * PENALIDADE_DOSE + estado.dicasUsadas * PENALIDADE_DICA
  const errosCriticos = itens.filter((i) => i.item.tipo === 'erro-critico' && i.status === 'cometido')
  let nota = pontosPossiveis ? Math.round(((positivos - penalidades) / pontosPossiveis) * 100) : 0
  nota = Math.max(0, Math.min(100, nota))
  if (errosCriticos.length) nota = Math.min(nota, TETO_COM_ERRO_CRITICO)

  const regImpressao = reg.find((r) => r.acao.startsWith('impressao:'))
  const marcados = regImpressao?.detalhe?.achados ?? []
  const { achados, distratores, esperada } = caso.impressao_inicial

  const dados = reg.filter((r) => r.acao.startsWith('diagnostico:')).map((r) => separar(r.acao)[1])

  const escores = Object.keys(caso.escores).map((id) => ({
    id,
    conferencia: [...reg].reverse().find((r) => r.acao === `escore:${id}`)?.conferenciaEscore,
  }))

  return {
    escores,
    nota,
    pontosObtidos: positivos,
    pontosPossiveis,
    penalidades,
    itens,
    errosCriticos,
    doses,
    impressao: {
      escolhida: regImpressao ? separar(regImpressao.acao)[1] : undefined,
      esperada,
      achadosNotados: achados.filter((a) => marcados.includes(a)),
      achadosPerdidos: achados.filter((a) => !marcados.includes(a)),
      distratoresMarcados: distratores.filter((d) => marcados.includes(d)),
    },
    diagnostico: { dados, principal: caso.diagnostico.principal, acertou: dados.includes(caso.diagnostico.principal) },
    duracaoMin: duracaoTotal(estado, ctx),
    dicasUsadas: estado.dicasUsadas,
    categorias: porCategoria(itens, falas),
    marcos: caso.rubrica
      .filter((i) => i.marco)
      .map((i) => ({ rotulo: i.marco!, meta: prazo(i.condicao), minuto: quandoCumpriu(i.condicao, reg, caso.paciente.peso_kg) })),
    falas,
  }
}

function porCategoria(itens: ItemAvaliado[], falas: FalaAvaliada[]): Avaliacao['categorias'] {
  const mapa = new Map<ItemRubrica['categoria'], { obtidos: number; possiveis: number }>()
  for (const i of itens) {
    if (i.item.tipo !== 'obrigatorio' && i.item.tipo !== 'desejavel') continue
    const c = mapa.get(i.item.categoria) ?? { obtidos: 0, possiveis: 0 }
    c.obtidos += i.pontos
    c.possiveis += i.item.peso
    mapa.set(i.item.categoria, c)
  }
  if (falas.length) {
    const c = mapa.get('comunicacao') ?? { obtidos: 0, possiveis: 0 }
    for (const f of falas) {
      c.obtidos += f.pontos
      c.possiveis += f.peso
    }
    mapa.set('comunicacao', c)
  }
  return [...mapa].map(([categoria, v]) => ({ categoria, ...v }))
}

/** Maior prazo (ate_minuto) dentro de uma condição. */
function prazo(c: Condicao): number | undefined {
  if ('acao' in c) return c.ate_minuto
  const filhos = 'todas' in c ? c.todas : 'alguma' in c ? c.alguma : [c.nao]
  const ps = filhos.map(prazo).filter((x): x is number => x !== undefined)
  return ps.length ? Math.max(...ps) : undefined
}

/** Primeiro minuto em que a condição ficou cumprida (ignorando prazos). */
function quandoCumpriu(c: Condicao, reg: Registro[], peso_kg?: number): number | undefined {
  const tempos = [...new Set(reg.map((r) => r.minuto))].sort((a, b) => a - b)
  return tempos.find((t) => cumpre(c, reg, { ignorarPrazo: true, ateMinuto: t, peso_kg }))
}
