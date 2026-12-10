/**
 * Variação do V1: mesmo paciente e mesmo ECG, mas o hospital tem hemodinâmica.
 * O caminho ideal (ICP primária) é testado em casos.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import type { Contexto } from '../src/motor/simulacao'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const caso = r.conteudo.casos.find((c) => c.id === 'iam-csst-hemodinamica')!
const base = r.conteudo.casos.find((c) => c.id === 'iam-csst-anterior')!
const ctx: Contexto = { caso, conteudo: r.conteudo }
const IDEAL = caso.caminho_ideal!
const acaoDe = (p: PassoIdeal) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : '')
const trocar = (acao: string, novo: PassoIdeal | PassoIdeal[]): PassoIdeal[] => IDEAL.flatMap((p) => (acaoDe(p) === acao ? novo : [p]))
const status = (passos: PassoIdeal[], c: Contexto = ctx) => {
  const a = avaliar(jogar(c, passos).estado, c)
  return { a, de: (id: string) => a.itens.find((i) => i.item.id === id)?.status }
}

describe('V1b · IAM com supra, hospital com hemodinâmica', () => {
  it('é a mesma apresentação do V1: mesmo paciente, mesmo ECG e o mesmo traçado', () => {
    expect(caso.paciente).toEqual(base.paciente)
    expect(caso.exames['ecg-12']).toEqual(base.exames['ecg-12'])
    expect(caso.exames['ecg-12'].tracado).toBe('ptbxl-08773')
  })

  it('fibrinólise antes da ICP primária é erro crítico', () => {
    const passos = trocar('destino:hemodinamica', [{ acao: 'prescrever:tenecteplase', dose: 45, unidade: 'mg', via: 'iv' }, IDEAL.at(-1)!])
    const { a, de } = status(passos)
    expect(de('fibrinolise-com-hemodinamica')).toBe('cometido')
    expect(a.errosCriticos.map((i) => i.item.id)).toContain('fibrinolise-com-hemodinamica')
  })

  it('a dose de clopidogrel depende do contexto do caso: 600 mg aqui, 300 mg no V1', () => {
    const com300 = trocar('prescrever:clopidogrel', { acao: 'prescrever:clopidogrel', dose: 300, unidade: 'mg', via: 'vo' })
    expect(status(com300).a.doses.map((d) => d.medicamento)).toContain('Clopidogrel')
    expect(status(IDEAL).a.doses).toEqual([])

    const ctxBase: Contexto = { caso: base, conteudo: r.conteudo }
    const baseCom600 = base.caminho_ideal!.map(
      (p): PassoIdeal => (acaoDe(p) === 'prescrever:clopidogrel' ? { acao: 'prescrever:clopidogrel', dose: 600, unidade: 'mg', via: 'vo' } : p),
    )
    expect(status(baseCom600, ctxBase).a.doses.map((d) => d.medicamento)).toContain('Clopidogrel')
  })

  it('ticagrelor 180 mg também cumpre o inibidor P2Y12, sem alerta de dose', () => {
    const passos = trocar('prescrever:clopidogrel', { acao: 'prescrever:ticagrelor', dose: 180, unidade: 'mg', via: 'vo' })
    const { a, de } = status(passos)
    expect(de('p2y12-icp')).toBe('cumprido')
    expect(a.doses).toEqual([])
    expect(a.nota).toBe(100)
  })

  it('transferir para outro hospital perde pontos e não aciona a hemodinâmica', () => {
    const { de } = status(trocar('destino:hemodinamica', { acao: 'destino:transferencia' }))
    expect(de('transferir-sem-necessidade')).toBe('cometido')
    expect(de('acionar-hemodinamica')).toBe('nao-cumprido')
  })

  it('acionar a hemodinâmica tarde: o paciente hipotensa e o item fica atrasado', () => {
    const passos = trocar('destino:hemodinamica', [{ aguardar: 45 }, IDEAL.at(-1)!])
    const { estado } = jogar(ctx, passos)
    expect(estado.eventosAplicados).toContain('hipotensao')
    expect(avaliar(estado, ctx).itens.find((i) => i.item.id === 'acionar-hemodinamica')?.status).toBe('atrasado')
  })
})
