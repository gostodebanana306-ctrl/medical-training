/**
 * Conferência de dose contra as faixas do catálogo de medicamentos.
 * As faixas vêm das fichas de evidências (pasta /evidencias) e passam por revisão médica.
 */
import type { Medicamento } from './esquemas'

export type Prescricao = { dose: number; unidade: string; via: string }
export type Paciente = { idade: number; peso_kg?: number }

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

export function descreverFaixa(f: Faixa, p: Paciente): string {
  const faixa = f.min === f.max ? numero(f.min) : `${numero(f.min)} a ${numero(f.max)}`
  const porPeso = f.unidade.endsWith('/kg') && p.peso_kg !== undefined
  const total = porPeso
    ? ` (${f.min === f.max ? numero(f.min * p.peso_kg!) : `${numero(f.min * p.peso_kg!)} a ${numero(f.max * p.peso_kg!)}`} ${f.unidade.replace('/kg', '')} para ${numero(p.peso_kg!)} kg)`
    : ''
  return `${faixa} ${f.unidade} ${f.via.toUpperCase()}${total} — ${f.indicacao}`
}

function dentro(f: Faixa, rx: Prescricao, p: Paciente): boolean {
  if (rx.unidade === f.unidade) return rx.dose >= f.min - 1e-9 && rx.dose <= f.max + 1e-9
  // faixa em X/kg e prescrição no total (X): converte pelo peso
  if (f.unidade === `${rx.unidade}/kg` && p.peso_kg) {
    const porKg = rx.dose / p.peso_kg
    return porKg >= f.min * (1 - TOLERANCIA_POR_PESO) && porKg <= f.max * (1 + TOLERANCIA_POR_PESO)
  }
  return false
}

export function conferirDose(med: Medicamento, rx: Prescricao, paciente: Paciente): ConferenciaDose {
  if (!med.vias.includes(rx.via as Medicamento['vias'][number]))
    return { status: 'via-inadequada', esperado: `${med.nome}: vias possíveis ${med.vias.map((v) => v.toUpperCase()).join(', ')}` }
  const faixas = med.doses.filter((f) => f.via === rx.via && vale(f, paciente))
  if (!faixas.length) return { status: 'sem-referencia' }
  const certa = faixas.find((f) => dentro(f, rx, paciente))
  if (certa) return { status: 'adequada', indicacao: certa.indicacao }
  return { status: 'fora-da-faixa', esperado: faixas.map((f) => descreverFaixa(f, paciente)).join('; ') }
}
