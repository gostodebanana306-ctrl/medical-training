import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { conferirEscore } from '../src/motor/simulacao'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const heart = r.conteudo.escores.find((e) => e.id === 'heart')!

describe('escores (M8)', () => {
  it('HEART: soma, faixa de risco e itens', () => {
    const c = conferirEscore(heart, { historia: 2, ecg: 1, idade: 1, fatores: 2, troponina: 0 })!
    expect(c.total).toBe(6)
    expect(c.faixa).toBe('risco intermediário')
    expect(c.certo).toBeUndefined()
    expect(conferirEscore(heart, { historia: 0, ecg: 0, idade: 0, fatores: 1, troponina: 0 })!.faixa).toBe('baixo risco')
    expect(conferirEscore(heart, { historia: 2, ecg: 2, idade: 2, fatores: 2, troponina: 2 })!.faixa).toBe('alto risco')
  })
  it('confere contra o esperado do caso, aceitando mais de um valor por item', () => {
    const esperado = { historia: [2], ecg: [1, 2], idade: [1], fatores: [2], troponina: [1] }
    expect(conferirEscore(heart, { historia: 2, ecg: 2, idade: 1, fatores: 2, troponina: 1 }, esperado)!.certo).toBe(true)
    const errado = conferirEscore(heart, { historia: 1, ecg: 1, idade: 1, fatores: 2, troponina: 1 }, esperado)!
    expect(errado.certo).toBe(false)
    expect(errado.itens.find((i) => i.id === 'historia')).toEqual({ id: 'historia', dado: 1, aceitos: [2] })
  })
  it('recusa preenchimento incompleto ou com valor que não existe', () => {
    expect(conferirEscore(heart, { historia: 2, ecg: 1, idade: 1, fatores: 2 })).toBeUndefined()
    expect(conferirEscore(heart, { historia: 3, ecg: 1, idade: 1, fatores: 2, troponina: 0 })).toBeUndefined()
    expect(conferirEscore(heart, undefined)).toBeUndefined()
  })
})
