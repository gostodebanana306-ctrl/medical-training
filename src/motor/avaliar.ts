/**
 * Avaliação da partida pela rubrica do caso: nota, itens cumpridos/perdidos,
 * erros críticos, doses fora da faixa, impressão inicial e diagnóstico.
 * O debriefing da preceptora é montado a partir daqui.
 */
import type { ItemRubrica } from './esquemas'
import { cumpre, nomeDoAlvo, separar, type Contexto, type Estado } from './simulacao'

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
}

/** Pontos descontados por prescrição com dose ou via inadequada. */
export const PENALIDADE_DOSE = 5
/** Com qualquer erro crítico, a nota não passa disto. */
export const TETO_COM_ERRO_CRITICO = 40

export function avaliar(estado: Estado, ctx: Contexto): Avaliacao {
  const { caso } = ctx
  const reg = estado.registros

  const itens: ItemAvaliado[] = caso.rubrica.map((item) => {
    const feito = cumpre(item.condicao, reg)
    if (item.tipo === 'desnecessario') return { item, status: feito ? 'cometido' : 'evitado', pontos: feito ? -item.peso : 0 }
    if (item.tipo === 'erro-critico') return { item, status: feito ? 'cometido' : 'evitado', pontos: 0 }
    if (feito) return { item, status: 'cumprido', pontos: item.peso }
    if (cumpre(item.condicao, reg, { ignorarPrazo: true })) return { item, status: 'atrasado', pontos: item.peso / 2 }
    return { item, status: 'nao-cumprido', pontos: 0 }
  })

  const doses: AlertaDose[] = reg.flatMap((r) => {
    const c = r.conferencia
    if (!c || (c.status !== 'fora-da-faixa' && c.status !== 'via-inadequada')) return []
    const rx = r.detalhe!.prescricao!
    return [
      {
        minuto: r.minuto,
        medicamento: nomeDoAlvo(r.acao, ctx),
        dada: `${rx.dose.toLocaleString('pt-BR')} ${rx.unidade} ${rx.via.toUpperCase()}`,
        problema: c.esperado,
      },
    ]
  })

  const pontosPossiveis = caso.rubrica.filter((i) => i.tipo === 'obrigatorio' || i.tipo === 'desejavel').reduce((s, i) => s + i.peso, 0)
  const positivos = itens.filter((i) => i.pontos > 0).reduce((s, i) => s + i.pontos, 0)
  const penalidades = -itens.filter((i) => i.pontos < 0).reduce((s, i) => s + i.pontos, 0) + doses.length * PENALIDADE_DOSE
  const errosCriticos = itens.filter((i) => i.item.tipo === 'erro-critico' && i.status === 'cometido')
  let nota = pontosPossiveis ? Math.round(((positivos - penalidades) / pontosPossiveis) * 100) : 0
  nota = Math.max(0, Math.min(100, nota))
  if (errosCriticos.length) nota = Math.min(nota, TETO_COM_ERRO_CRITICO)

  const regImpressao = reg.find((r) => r.acao.startsWith('impressao:'))
  const marcados = regImpressao?.detalhe?.achados ?? []
  const { achados, distratores, esperada } = caso.impressao_inicial

  const dados = reg.filter((r) => r.acao.startsWith('diagnostico:')).map((r) => separar(r.acao)[1])

  return {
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
    duracaoMin: estado.minuto,
  }
}
