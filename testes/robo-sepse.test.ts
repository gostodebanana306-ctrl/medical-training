/**
 * Caso V2 (choque séptico de foco urinário na sala vermelha) e infusões contínuas (noradrenalina titulada).
 * O caminho ideal é testado em casos.test.ts; aqui, os desvios e as mecânicas próprias.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import { infusoesCorrendo, type Contexto } from '../src/motor/simulacao'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const conteudo = r.conteudo
const caso = conteudo.casos.find((c) => c.id === 'choque-septico-urinario')!
const ctx: Contexto = { caso, conteudo }
const IDEAL = caso.caminho_ideal!
const acaoDe = (p: PassoIdeal) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : '')

function status(passos: PassoIdeal[]) {
  const estado = jogar(ctx, passos).estado
  const a = avaliar(estado, ctx)
  return { estado, a, de: (item: string) => a.itens.find((i) => i.item.id === item)?.status }
}
/** Troca a n-ésima (0 = primeira) ocorrência da ação. */
function trocar(acao: string, novo: PassoIdeal | PassoIdeal[], n = 0, base = IDEAL): PassoIdeal[] {
  let vista = -1
  return base.flatMap((p) => (acaoDe(p) === acao && ++vista === n ? novo : [p]))
}
const nora = (dose: number, unidade: 'mcg/kg/min' | 'mcg/min' = 'mcg/kg/min'): PassoIdeal => ({ acao: 'prescrever:noradrenalina', dose, unidade, via: 'iv' })

describe('infusão contínua (noradrenalina)', () => {
  it('a dose baixa deixa a PAM em 63; titular para 0,1 leva à meta', () => {
    const baixa = status(trocar('prescrever:noradrenalina', nora(0.05)))
    expect(baixa.estado.eventosAplicados).toContain('nora-insuficiente')
    expect(baixa.estado.eventosAplicados).not.toContain('nora-alvo')
    expect(baixa.de('titular')).toBe('nao-cumprido')
    expect(baixa.de('noradrenalina')).toBe('cumprido')

    const titulada = status(trocar('prescrever:noradrenalina', [nora(0.05), { aguardar: 10 }, nora(0.1)]))
    expect(titulada.estado.eventosAplicados).toEqual(expect.arrayContaining(['nora-insuficiente', 'nora-alvo']))
    expect(titulada.de('titular')).toBe('cumprido')
    const correndo = infusoesCorrendo(titulada.estado, ctx)
    expect(correndo).toHaveLength(1)
    expect(correndo[0].prescricao.dose).toBe(0.1)
    expect(titulada.estado.conversa.some((m) => m.texto.includes('Ajustando noradrenalina'))).toBe(true)
  })

  it('dose em mcg/min é convertida pelo peso (6 mcg/min em 60 kg = 0,1 mcg/kg/min)', () => {
    const { estado, de } = status(trocar('prescrever:noradrenalina', nora(6, 'mcg/min')))
    expect(estado.eventosAplicados).toContain('nora-alvo')
    expect(de('titular')).toBe('cumprido')
  })

  it('sem noradrenalina, o choque persiste e o item obrigatório falha', () => {
    const { estado, de } = status(IDEAL.filter((p) => acaoDe(p) !== 'prescrever:noradrenalina'))
    expect(estado.eventosAplicados).toContain('choque-persistente')
    expect(de('noradrenalina')).toBe('nao-cumprido')
  })
})

describe('V2 · choque séptico de foco urinário', () => {
  it('a meta da PAM chega com o caminho ideal e o lactato de controle cai', () => {
    const { estado, a } = status(IDEAL)
    expect(estado.eventosAplicados).toEqual(expect.arrayContaining(['resposta-volume-rl', 'nora-alvo']))
    expect(estado.sinais.pas).toBeGreaterThanOrEqual(100)
    const lactatos = estado.exames.filter((e) => e.id === 'lactato')
    expect(lactatos.at(-1)!.resultado).toContain('2,7')
    expect(a.nota).toBe(100)
  })

  it('volume em etapas soma até 30 mL/kg; só 1 litro não basta', () => {
    const umLitro = IDEAL.filter((p, i) => !(acaoDe(p) === 'prescrever:ringer-lactato' && IDEAL.findIndex((q) => acaoDe(q) === 'prescrever:ringer-lactato') !== i))
    expect(status(umLitro).de('volume')).toBe('nao-cumprido')
    const tresEtapas = trocar('prescrever:ringer-lactato', [
      { acao: 'prescrever:ringer-lactato', dose: 400, unidade: 'mL', via: 'iv' },
      { acao: 'prescrever:ringer-lactato', dose: 400, unidade: 'mL', via: 'iv' },
    ], 1)
    expect(status(tresEtapas).de('volume')).toBe('cumprido')
  })

  it('soro fisiológico cumpre o volume, mas não o cristaloide balanceado', () => {
    const sf = IDEAL.map((p) =>
      typeof p !== 'string' && 'acao' in p && p.acao === 'prescrever:ringer-lactato' ? { ...p, acao: 'prescrever:soro-fisiologico' } : p,
    )
    const { estado, de } = status(sf)
    expect(de('volume')).toBe('cumprido')
    expect(de('balanceado')).toBe('nao-cumprido')
    expect(estado.eventosAplicados).toContain('resposta-volume-sf')
  })

  it('sem volume, a paciente piora aos 30 minutos', () => {
    const { estado, de } = status(IDEAL.filter((p) => acaoDe(p) !== 'prescrever:ringer-lactato'))
    expect(estado.eventosAplicados).toContain('piora-sem-volume')
    expect(de('volume')).toBe('nao-cumprido')
  })

  it('antibiótico depois de 60 minutos vale metade', () => {
    const atb = IDEAL.find((p) => acaoDe(p) === 'prescrever:ceftriaxona')!
    const semAtb = IDEAL.filter((p) => acaoDe(p) !== 'prescrever:ceftriaxona')
    const destino = semAtb.findIndex((p) => acaoDe(p) === 'destino:uti')
    const tarde = [...semAtb.slice(0, destino), atb, ...semAtb.slice(destino)]
    expect(status(tarde).de('antibiotico')).toBe('atrasado')
  })

  it('antibiótico antes das hemoculturas não cumpre "culturas antes"', () => {
    const semCultura = IDEAL.filter((p) => acaoDe(p) !== 'pedir-exame:hemocultura')
    const destino = semCultura.findIndex((p) => acaoDe(p) === 'destino:uti')
    const depois = [...semCultura.slice(0, destino), 'pedir-exame:hemocultura', ...semCultura.slice(destino)]
    const { de } = status(depois)
    expect(de('hemoculturas')).toBe('cumprido')
    expect(de('culturas-antes')).toBe('nao-cumprido')
  })

  it('hidrocortisona precoce, dopamina e vancomicina contam como desnecessárias', () => {
    const extras = trocar('diagnostico:choque-septico', [
      'diagnostico:choque-septico',
      { acao: 'prescrever:hidrocortisona', dose: 50, unidade: 'mg', via: 'iv' },
      { acao: 'prescrever:vancomicina', dose: 1, unidade: 'g', via: 'iv' },
    ])
    const { de } = status(extras)
    expect(de('hidrocortisona-precoce')).toBe('cometido')
    expect(de('vancomicina')).toBe('cometido')
  })

  it('alta é erro crítico', () => {
    const { a } = status(trocar('destino:uti', 'destino:alta'))
    expect(a.errosCriticos.map((i) => i.item.id)).toContain('alta')
    expect(a.nota).toBeLessThanOrEqual(40)
  })
})
