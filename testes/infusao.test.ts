import { describe, expect, it } from 'vitest'
import { converterDose } from '../src/motor/doses'
import { cumpre, naFaixaDose, type Registro } from '../src/motor/simulacao'

const rx = (acao: string, minuto: number, dose: number, unidade: string, via = 'iv'): Registro => ({
  acao,
  minuto,
  detalhe: { prescricao: { dose, unidade, via } },
})

describe('conversão de dose', () => {
  it('converte total ↔ por kg pelo peso', () => {
    expect(converterDose(600, 'mL', 'mL/kg', 60)).toBe(10)
    expect(converterDose(1, 'mg/kg', 'mg', 72)).toBe(72)
    expect(converterDose(6, 'mcg/min', 'mcg/kg/min', 60)).toBeCloseTo(0.1)
    expect(converterDose(0.1, 'mcg/kg/min', 'mcg/min', 60)).toBeCloseTo(6)
  })
  it('não converte unidades diferentes nem sem peso', () => {
    expect(converterDose(1, 'mg', 'mL', 60)).toBeUndefined()
    expect(converterDose(1, 'mg', 'mg/kg')).toBeUndefined()
  })
})

describe('faixa de dose e dose total', () => {
  const nora = (min: number, dose: number) => rx('prescrever:noradrenalina', min, dose, 'mcg/kg/min')
  it('faixa_dose filtra pela dose do registro (com conversão)', () => {
    const f = { min: 0.1, unidade: 'mcg/kg/min' as const }
    expect(naFaixaDose(nora(10, 0.05), f, 60)).toBe(false)
    expect(naFaixaDose(nora(10, 0.12), f, 60)).toBe(true)
    expect(naFaixaDose(rx('prescrever:noradrenalina', 10, 9, 'mcg/min'), f, 60)).toBe(true)
  })
  it('condição com faixa_dose: titular até a dose-alvo dentro do prazo', () => {
    const c = { acao: 'prescrever:noradrenalina', faixa_dose: { min: 0.1, unidade: 'mcg/kg/min' as const }, ate_minuto: 90 }
    expect(cumpre(c, [nora(30, 0.05)], { peso_kg: 60 })).toBe(false)
    expect(cumpre(c, [nora(30, 0.05), nora(45, 0.1)], { peso_kg: 60 })).toBe(true)
    expect(cumpre(c, [nora(30, 0.05), nora(120, 0.1)], { peso_kg: 60 })).toBe(false)
  })
  it('dose_total soma as etapas dentro do prazo', () => {
    const c = { acao: 'prescrever:ringer-lactato', dose_total: { min: 30, unidade: 'mL/kg' as const }, ate_minuto: 180 }
    const rl = (min: number, ml: number) => rx('prescrever:ringer-lactato', min, ml, 'mL')
    expect(cumpre(c, [rl(10, 1000)], { peso_kg: 60 })).toBe(false)
    expect(cumpre(c, [rl(10, 1000), rl(60, 800)], { peso_kg: 60 })).toBe(true)
    expect(cumpre(c, [rl(10, 1000), rl(200, 800)], { peso_kg: 60 })).toBe(false)
  })
})
