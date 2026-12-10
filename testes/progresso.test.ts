import { describe, expect, it } from 'vitest'
import { melhorNota, resumo, somarResultado, type Progresso } from '../src/progresso'

describe('progresso salvo', () => {
  const data = new Date('2026-12-10T12:00:00Z')
  it('soma tentativas e guarda a melhor nota por nível', () => {
    let p: Progresso = {}
    p = somarResultado(p, 'asma-crise', 'academico', 70, data)
    p = somarResultado(p, 'asma-crise', 'academico', 60, data)
    p = somarResultado(p, 'asma-crise', 'padrao', 85, data)
    expect(p['asma-crise'].tentativas).toBe(3)
    expect(p['asma-crise'].melhor).toEqual({ academico: 70, padrao: 85 })
    expect(p['asma-crise'].ultima).toEqual({ nota: 85, nivel: 'padrao', data: data.toISOString() })
    expect(melhorNota(p['asma-crise'])).toEqual({ nota: 85, nivel: 'padrao' })
  })
  it('resumo: casos jogados e média das melhores notas', () => {
    let p: Progresso = {}
    p = somarResultado(p, 'a', 'academico', 80, data)
    p = somarResultado(p, 'b', 'plantao', 91, data)
    expect(resumo(p, ['a', 'b', 'c'])).toEqual({ jogados: 2, total: 3, media: 86 })
    expect(resumo({}, ['a'])).toEqual({ jogados: 0, total: 1, media: undefined })
  })
  it('não muda o progresso recebido', () => {
    const p: Progresso = {}
    somarResultado(p, 'a', 'academico', 80, data)
    expect(p).toEqual({})
  })
})
