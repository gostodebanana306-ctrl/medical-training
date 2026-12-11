/**
 * Conferência de dose contra as faixas do catálogo de medicamentos.
 * As faixas vêm das fichas de evidências (pasta /evidencias) e passam por revisão médica.
 */
import { TOMADAS_DIA, type Frequencia, type Medicamento } from './esquemas'

/** Dose, unidade e via; numa receita para casa, também frequência e duração (dias ou "continuo"). */
export type Prescricao = { dose: number; unidade: string; via: string; frequencia?: Frequencia; duracao?: number | 'continuo' }
/** Paciente e, opcionalmente, os contextos de dose do caso (ex.: 'icp-primaria'). */
export type Paciente = { idade: number; peso_kg?: number; contextos?: string[] }

export type ConferenciaDose =
  | { status: 'adequada'; indicacao: string }
  | { status: 'fora-da-faixa'; esperado: string }
  | { status: 'via-inadequada'; esperado: string }
  /** O catálogo ainda não tem faixa para este remédio, via ou perfil de paciente: não pontua nem penaliza. */
  | { status: 'sem-referencia' }

/** Dose por peso: aceita até 10% de diferença (arredondamento de ampola/seringa). */
const TOLERANCIA_POR_PESO = 0.1

type Faixa = Medicamento['doses'][number]

function vale(f: Faixa, p: Paciente): boolean {
  if (f.contexto && !(p.contextos ?? []).includes(f.contexto)) return false
  if (f.idade_min !== undefined && p.idade < f.idade_min) return false
  if (f.idade_max !== undefined && p.idade >= f.idade_max) return false
  if (f.peso_min !== undefined || f.peso_max !== undefined) {
    if (p.peso_kg === undefined) return false
    if (f.peso_min !== undefined && p.peso_kg < f.peso_min) return false
    if (f.peso_max !== undefined && p.peso_kg >= f.peso_max) return false
  }
  return true
}

function numero(n: number): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

/** Via como aparece em prescrições ("40 mg VO", "6 jatos via inalatória"). */
export const SIGLA_VIA: Record<string, string> = {
  vo: 'VO',
  sl: 'SL',
  iv: 'IV',
  im: 'IM',
  sc: 'SC',
  inalatoria: 'via inalatória',
  nasal: 'via nasal',
  retal: 'via retal',
  topica: 'uso tópico',
}
export const siglaVia = (v: string) => SIGLA_VIA[v] ?? v.toUpperCase()

/** Unidade como aparece em prescrições. */
export const nomeUnidade = (u: string) => (u === 'inalacoes' ? 'inalações' : u)

export const NOME_FREQUENCIA: Record<Frequencia, string> = {
  '1x-dia': '1x ao dia',
  '2x-dia': '2x ao dia (12/12 h)',
  '3x-dia': '3x ao dia (8/8 h)',
  '4x-dia': '4x ao dia (6/6 h)',
  '6x-dia': '6x ao dia (4/4 h)',
  'se-necessario': 'se necessário',
  'dose-unica': 'dose única',
}

export function descreverFaixa(f: Faixa, p: Paciente): string {
  if (f.diaria_min !== undefined || f.diaria_max !== undefined || f.frequencias) {
    const diaria =
      f.diaria_min !== undefined && f.diaria_max !== undefined
        ? `${numero(f.diaria_min)} a ${numero(f.diaria_max)} ${nomeUnidade(f.unidade)}/dia`
        : `${numero(f.min)} a ${numero(f.max)} ${nomeUnidade(f.unidade)} por tomada`
    const freq = f.frequencias ? `, ${f.frequencias.map((x) => NOME_FREQUENCIA[x]).join(' ou ')}` : ''
    const dias =
      f.dias_min !== undefined || f.dias_max !== undefined
        ? `, por ${f.dias_min === f.dias_max ? f.dias_min : `${f.dias_min ?? 1} a ${f.dias_max ?? '…'}`} dias`
        : ''
    return `${diaria} ${siglaVia(f.via)}${freq}${f.uso_continuo ? ', uso contínuo' : ''}${dias} — ${f.indicacao}`
  }
  const faixa = f.min === f.max ? numero(f.min) : `${numero(f.min)} a ${numero(f.max)}`
  const porPeso = f.unidade.endsWith('/kg') && p.peso_kg !== undefined
  const total = porPeso
    ? ` (${f.min === f.max ? numero(f.min * p.peso_kg!) : `${numero(f.min * p.peso_kg!)} a ${numero(f.max * p.peso_kg!)}`} ${f.unidade.replace('/kg', '')} para ${numero(p.peso_kg!)} kg)`
    : ''
  return `${faixa} ${nomeUnidade(f.unidade)} ${siglaVia(f.via)}${total} — ${f.indicacao}`
}

/** Frequência, dose diária e duração de uma receita (só confere o que a faixa e a receita informam). */
function receitaCerta(f: Faixa, rx: Prescricao): boolean {
  if (!rx.frequencia) return true
  if (f.frequencias && !f.frequencias.includes(rx.frequencia)) return false
  const tomadas = TOMADAS_DIA[rx.frequencia]
  if (tomadas !== undefined && rx.unidade === f.unidade) {
    const diaria = rx.dose * tomadas
    if (f.diaria_min !== undefined && diaria < f.diaria_min - 1e-9) return false
    if (f.diaria_max !== undefined && diaria > f.diaria_max + 1e-9) return false
  }
  if (f.uso_continuo && rx.duracao !== undefined && rx.duracao !== 'continuo') return false
  if ((f.dias_min !== undefined || f.dias_max !== undefined) && rx.duracao !== undefined) {
    if (rx.duracao === 'continuo') return false
    if (f.dias_min !== undefined && rx.duracao < f.dias_min) return false
    if (f.dias_max !== undefined && rx.duracao > f.dias_max) return false
  }
  return true
}

/** Separa "mcg/kg/min" em base "mcg/min" e "por kg". */
function partesUnidade(u: string): { base: string; porKg: boolean } {
  return u.includes('/kg') ? { base: u.replace('/kg', ''), porKg: true } : { base: u, porKg: false }
}

/**
 * Converte uma dose entre unidades com e sem peso (mg ↔ mg/kg, mL ↔ mL/kg, mcg/min ↔ mcg/kg/min).
 * `undefined` se as unidades não se convertem ou se falta o peso.
 */
export function converterDose(dose: number, de: string, para: string, peso_kg?: number): number | undefined {
  if (de === para) return dose
  const a = partesUnidade(de)
  const b = partesUnidade(para)
  if (a.base !== b.base || !peso_kg) return undefined
  return a.porKg ? dose * peso_kg : dose / peso_kg
}

function dentro(f: Faixa, rx: Prescricao, p: Paciente): boolean {
  if (!receitaCerta(f, rx)) return false
  if (rx.unidade === f.unidade) return rx.dose >= f.min - 1e-9 && rx.dose <= f.max + 1e-9
  // unidades diferentes (total × por kg): converte pelo peso, com tolerância de arredondamento
  const convertida = converterDose(rx.dose, rx.unidade, f.unidade, p.peso_kg)
  if (convertida === undefined) return false
  return convertida >= f.min * (1 - TOLERANCIA_POR_PESO) && convertida <= f.max * (1 + TOLERANCIA_POR_PESO)
}

export function conferirDose(med: Medicamento, rx: Prescricao, paciente: Paciente): ConferenciaDose {
  if (!med.vias.includes(rx.via as Medicamento['vias'][number]))
    return { status: 'via-inadequada', esperado: `${med.nome}: vias possíveis ${med.vias.map(siglaVia).join(', ')}` }
  const faixas = med.doses.filter((f) => f.via === rx.via && vale(f, paciente))
  if (!faixas.length) return { status: 'sem-referencia' }
  const certa = faixas.find((f) => dentro(f, rx, paciente))
  if (certa) return { status: 'adequada', indicacao: certa.indicacao }
  return { status: 'fora-da-faixa', esperado: faixas.map((f) => descreverFaixa(f, paciente)).join('; ') }
}
