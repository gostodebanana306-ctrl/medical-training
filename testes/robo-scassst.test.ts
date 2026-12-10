/**
 * Caso P2 · SCA sem supra na UPA. O caminho ideal é testado em casos.test.ts;
 * aqui, os desvios que o caso precisa reconhecer.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import { resultadoExame, type Contexto } from '../src/motor/simulacao'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const caso = r.conteudo.casos.find((c) => c.id === 'scassst-troponina')!
const ctx: Contexto = { caso, conteudo: r.conteudo }
const IDEAL = caso.caminho_ideal!
const acaoDe = (p: PassoIdeal) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : '')
const trocar = (acao: string, novo: PassoIdeal | PassoIdeal[]): PassoIdeal[] => IDEAL.flatMap((p) => (acaoDe(p) === acao ? novo : [p]))
const status = (passos: PassoIdeal[]) => {
  const estado = jogar(ctx, passos).estado
  const a = avaliar(estado, ctx)
  return { estado, a, de: (id: string) => a.itens.find((i) => i.item.id === id)?.status }
}
const HEART_CERTO = { historia: 2, ecg: 2, idade: 1, fatores: 2, troponina: 2 }

describe('P2 · SCA sem supra na UPA', () => {
  it('usa o traçado real com infra de ST e a enoxaparina da SCA sem supra', () => {
    expect(caso.exames['ecg-12'].tracado).toBe('ptbxl-02101')
    expect(caso.contextos_dose).toEqual(['sca-sem-supra'])
    expect(caso.escores.heart.itens).toEqual({ historia: [2], ecg: [2], idade: [1], fatores: [2], troponina: [2] })
  })

  it('HEART errado (contando o ex-tabagismo e a idade como 65+) não cumpre o item, e o debriefing mostra onde errou', () => {
    const passos = trocar('escore:heart', { acao: 'escore:heart', escore: { ...HEART_CERTO, idade: 2 } })
    const { a, de } = status(passos)
    expect(de('heart-correto')).toBe('nao-cumprido')
    const conf = a.escores.find((e) => e.id === 'heart')!.conferencia!
    expect(conf.total).toBe(10)
    expect(conf.certo).toBe(false)
    expect(conf.itens.find((i) => i.id === 'idade')).toEqual({ id: 'idade', dado: 2, aceitos: [1] })
  })

  it('HEART certo dá 9, alto risco', () => {
    const conf = status(IDEAL).a.escores.find((e) => e.id === 'heart')!.conferencia!
    expect(conf.total).toBe(9)
    expect(conf.faixa).toBe('alto risco')
    expect(conf.certo).toBe(true)
  })

  it('sem anticoagulação, perde o item obrigatório; heparina não fracionada também cumpre', () => {
    expect(status(trocar('prescrever:enoxaparina', [])).de('enoxaparina')).toBe('nao-cumprido')
    expect(status(trocar('prescrever:enoxaparina', { acao: 'prescrever:heparina-nao-fracionada' })).de('enoxaparina')).toBe('cumprido')
  })

  it('enoxaparina em dose de profilaxia (40 mg SC) gera alerta de dose; 1 mg/kg não', () => {
    const passos = trocar('prescrever:enoxaparina', { acao: 'prescrever:enoxaparina', dose: 40, unidade: 'mg', via: 'sc' })
    const alerta = status(passos).a.doses.find((d) => d.medicamento === 'Enoxaparina')
    expect(alerta).toBeDefined()
    expect(status(IDEAL).a.doses).toEqual([])
  })

  it('alta é erro crítico, mesmo com retorno', () => {
    for (const destino of ['destino:alta', 'destino:alta-com-retorno']) {
      const { a } = status(trocar('destino:transferencia', { acao: destino }))
      expect(a.errosCriticos.map((i) => i.item.id)).toContain('alta-indevida')
    }
  })

  it('fibrinolítico é erro crítico', () => {
    const passos = trocar('destino:transferencia', [{ acao: 'prescrever:tenecteplase', dose: 35, unidade: 'mg', via: 'iv' }, IDEAL.at(-1)!])
    expect(status(passos).a.errosCriticos.map((i) => i.item.id)).toContain('fibrinolise-sem-supra')
  })

  it('a troponina sobe: a primeira vem em 48 ng/L e a repetida em 112 ng/L', () => {
    const ate = IDEAL.findIndex((p) => acaoDe(p) === 'escore:heart')
    const antes = jogar(ctx, IDEAL.slice(0, ate)).estado
    expect(resultadoExame(antes, 'troponina')).toContain('48 ng/L')

    const { estado, de } = status(IDEAL)
    expect(de('troponina-seriada')).toBe('cumprido')
    expect(resultadoExame(estado, 'troponina')).toBeUndefined() // a segunda ainda está no laboratório
    expect(estado.exames.find((e) => e.id === 'troponina')!.resultado).toContain('112 ng/L')
  })

  it('sem repetir a troponina, a seriada não conta (e a da admissão continua cumprida)', () => {
    const ultima = IDEAL.map(acaoDe).lastIndexOf('pedir-exame:troponina')
    const { de } = status(IDEAL.filter((_, i) => i !== ultima))
    expect(de('troponina-seriada')).toBe('nao-cumprido')
    expect(de('troponina-admissao')).toBe('cumprido')
  })

  it('sem nitrato, a dor volta mais forte', () => {
    const { estado } = status(trocar('prescrever:dinitrato-isossorbida', []))
    expect(estado.eventosAplicados).toContain('dor-volta')
    expect(status(IDEAL).estado.eventosAplicados).not.toContain('dor-volta')
  })
})
