import { describe, expect, it } from 'vitest'
import { caminho } from '../src/componentes/TracadoECG'

describe('traçado de ECG', () => {
  it('converte amostras em mm: 25 mm/s e 10 mm/mV', () => {
    // 4 amostras a 100 Hz = 0,03 s; 1000 µV = 1 mV = 10 mm para cima
    expect(caminho([0, 1000, -500, 0], 100, 0, 0.03, 5, 20)).toBe('M5.00 20.00L5.25 10.00L5.50 25.00L5.75 20.00')
  })
  it('recorta a janela pedida', () => {
    const d = caminho([0, 0, 1000, 0, 0], 100, 0.02, 0.03, 0, 0)
    expect(d).toBe('M0.00 -10.00L0.25 0.00')
  })
})
