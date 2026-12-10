/**
 * Jogador robô: joga uma sequência de passos pelo motor.
 * Usado pelos testes (todo caso precisa tirar 100 no caminho ideal) e pelo
 * debriefing (mostrar o caminho ideal com o minuto de cada passo).
 */
import type { Nivel, PassoIdeal } from './esquemas'
import { agir, aguardar, iniciar, type Contexto, type Detalhe, type Estado } from './simulacao'

export type PassoJogado = { passo: PassoIdeal; minuto: number; acao?: string; detalhe?: Detalhe }

export function detalheDoPasso(p: PassoIdeal): { acao?: string; detalhe?: Detalhe } {
  if (typeof p === 'string') return { acao: p }
  if ('aguardar' in p) return {}
  const detalhe: Detalhe = {}
  if (p.dose !== undefined)
    detalhe.prescricao = {
      dose: p.dose,
      unidade: p.unidade ?? 'mg',
      via: p.via ?? 'vo',
      ...(p.frequencia ? { frequencia: p.frequencia } : {}),
      ...(p.duracao !== undefined ? { duracao: p.duracao } : {}),
    }
  if (p.achados) detalhe.achados = p.achados
  if (p.escore) detalhe.escore = p.escore
  return { acao: p.acao, detalhe: Object.keys(detalhe).length ? detalhe : undefined }
}

/** Joga os passos e devolve o estado final e o minuto em que cada passo começou. Lança erro se uma ação for recusada. */
export function jogar(ctx: Contexto, passos: PassoIdeal[], nivel: Nivel = 'academico'): { estado: Estado; linha: PassoJogado[] } {
  let estado = iniciar(ctx.caso, nivel)
  const linha: PassoJogado[] = []
  for (const passo of passos) {
    const minuto = estado.minuto
    if (typeof passo !== 'string' && 'aguardar' in passo) {
      estado = aguardar(estado, passo.aguardar, ctx)
      linha.push({ passo, minuto })
      continue
    }
    const { acao, detalhe } = detalheDoPasso(passo)
    const r = agir(estado, acao!, ctx, detalhe)
    if (r.recusada) throw new Error(`${ctx.caso.id}: ação recusada no minuto ${minuto}: ${acao} → ${r.resposta}`)
    estado = r.estado
    linha.push({ passo, minuto, acao, detalhe })
  }
  return { estado, linha }
}
