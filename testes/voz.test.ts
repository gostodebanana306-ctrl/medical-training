import { describe, expect, it } from 'vitest'
import { escolherVoz, textoParaFala, vozDaMensagem } from '../src/voz'

describe('voz', () => {
  it('tira rubricas e reticências do que vai ser falado', () => {
    expect(textoParaFala('(tossindo) Doutor… não consigo falar direito *ofegante*.')).toBe('Doutor, não consigo falar direito.')
    expect(textoParaFala('Tá “apertando” aqui.')).toBe('Tá apertando aqui.')
  })
  it('prefere voz pt-BR, e o sexo do paciente quando dá para saber', () => {
    const vozes = [
      { name: 'Google US English', lang: 'en-US' },
      { name: 'Joana', lang: 'pt-PT' },
      { name: 'Microsoft Daniel', lang: 'pt-BR' },
      { name: 'Luciana', lang: 'pt_BR' },
    ]
    expect(escolherVoz(vozes, true)?.name).toBe('Luciana')
    expect(escolherVoz(vozes, false)?.name).toBe('Microsoft Daniel')
    expect(escolherVoz([vozes[0], vozes[1]])?.name).toBe('Joana')
    expect(escolherVoz([vozes[0]])).toBeUndefined()
  })
  it('lê paciente, preceptora e equipe; não lê o médico nem os avisos', () => {
    expect(vozDaMensagem('paciente', 'F')).toEqual({ feminina: true, tom: 1.1 })
    expect(vozDaMensagem('paciente', 'M')?.feminina).toBe(false)
    expect(vozDaMensagem('Enf. Rosa', 'M')).toBeDefined()
    expect(vozDaMensagem('medico', 'M')).toBeUndefined()
    expect(vozDaMensagem('sistema', 'M')).toBeUndefined()
  })
})
