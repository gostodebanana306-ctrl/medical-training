/**
 * Mecânicas da UPA no caso P1 (crise de asma): doses repetidas com efeito que
 * se soma, sinais que mudam aos poucos, reavaliação, observação antes da alta
 * e receita de alta.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import { agir, aguardar, cumpre, iniciar, resultadoExame, type Contexto, type Registro } from '../src/motor/simulacao'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const caso = r.conteudo.casos.find((c) => c.id === 'asma-crise')!
const ctx: Contexto = { caso, conteudo: r.conteudo }
const ideal = caso.caminho_ideal!

const acaoDe = (p: PassoIdeal) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : undefined)
const sem = (...tirar: string[]) => ideal.filter((p) => !tirar.includes(acaoDe(p) ?? ''))
const ate = (acao: string, base = ideal) => base.slice(0, base.findIndex((p) => acaoDe(p) === acao))
const item = (a: ReturnType<typeof avaliar>, id: string) => a.itens.find((i) => i.item.id === id)!
const receitas = ideal.filter((p) => acaoDe(p)?.startsWith('receitar:') || acaoDe(p)?.startsWith('orientar:'))

describe('P1 · condições novas (vezes, depois_de, espera_min)', () => {
  const reg = (acao: string, minuto: number): Registro => ({ acao, minuto })
  const registros = [reg('prescrever:x', 1), reg('reavaliar:paciente', 0.5), reg('prescrever:x', 20), reg('destino:alta', 70), reg('prescrever:x', 40)]
  it('vezes conta as repetições', () => {
    expect(cumpre({ acao: 'prescrever:x', vezes: 3 }, registros)).toBe(true)
    expect(cumpre({ acao: 'prescrever:x', vezes: 4 }, registros)).toBe(false)
    expect(cumpre({ acao: 'prescrever:x', vezes: 2, ate_minuto: 30 }, registros)).toBe(true)
  })
  it('depois_de só conta o que veio depois da outra ação', () => {
    expect(cumpre({ acao: 'reavaliar:paciente', depois_de: 'prescrever:x' }, registros)).toBe(false)
    expect(cumpre({ acao: 'reavaliar:paciente', depois_de: 'prescrever:x' }, [...registros, reg('reavaliar:paciente', 21)])).toBe(true)
  })
  it('espera_min mede da última vez antes (não da primeira)', () => {
    expect(cumpre({ acao: 'destino:alta', depois_de: 'prescrever:x', espera_min: 60 }, registros)).toBe(false) // 70 − 40 = 30
    expect(cumpre({ acao: 'destino:alta', depois_de: 'prescrever:x', espera_min: 30 }, registros)).toBe(true)
  })
})

describe('P1 · resposta ao tratamento', () => {
  it('caminho ideal: PFE 56% na chegada, 82% depois da 1ª hora; as 3 respostas acontecem e não há recaída', () => {
    const { estado } = jogar(ctx, ideal)
    expect(estado.eventosAplicados).toEqual(['resposta-dose-1', 'resposta-dose-2', 'resposta-dose-3'])
    const pfes = estado.conversa.filter((m) => m.texto.startsWith('Resultado disponível: Pico'))
    expect(pfes).toHaveLength(2)
    expect(resultadoExame(estado, 'pfe')).toContain('82%')
    expect(estado.sinais).toMatchObject({ spo2: 97, fr: 20 })
  })

  it('os sinais mudam aos poucos depois de cada dose, não de uma vez', () => {
    let s = agir(iniciar(caso), 'prescrever:salbutamol', ctx, { prescricao: { dose: 6, unidade: 'jatos', via: 'inalatoria' } }).estado
    // dose feita em 1,25 min; resposta começa 5 min depois e leva 12 min (FR 28 → 26)
    s = aguardar(s, 5.75, ctx) // minuto 6,25: começou
    expect(s.sinais.fr).toBe(28)
    s = aguardar(s, 6, ctx) // metade do caminho
    expect(s.sinais.fr).toBe(27)
    s = aguardar(s, 10, ctx)
    expect(s.sinais.fr).toBe(26)
    expect(s.tendencias).toHaveLength(0)
  })

  it('sem broncodilatador até o minuto 15 a crise piora (SpO2 90%) e a enfermeira avisa', () => {
    let s = iniciar(caso)
    s = aguardar(s, 25, ctx)
    expect(s.eventosAplicados).toContain('piora-sem-broncodilatador')
    expect(s.sinais.spo2).toBe(90)
    expect(s.conversa.some((m) => m.de === 'Enf. Rosa' && m.texto.includes('piorando'))).toBe(true)
    const r2 = agir(s, 'pedir-exame:pfe', ctx)
    expect(aguardar(r2.estado, 2, ctx).exames.at(-1)!.resultado).toContain('Não consegue')
  })

  it('depois da piora, o salbutamol parte do valor de agora (a tendência é substituída)', () => {
    let s = aguardar(iniciar(caso), 18, ctx) // no meio da piora (SpO2 93 → 90 entre 15 e 23)
    const spo2Agora = s.sinais.spo2
    expect(spo2Agora).toBeLessThan(93)
    expect(spo2Agora).toBeGreaterThan(90)
    s = agir(s, 'prescrever:salbutamol', ctx, { prescricao: { dose: 6, unidade: 'jatos', via: 'inalatoria' } }).estado
    s = aguardar(s, 6.5, ctx) // a resposta da dose 1 começa: a piora para
    const inicioResposta = s.sinais.spo2
    s = aguardar(s, 12, ctx)
    expect(s.sinais.spo2).toBe(94)
    expect(inicioResposta).toBeLessThanOrEqual(94)
  })

  it('só 2 doses: a melhora para no meio (PFE 73%) e o item das 3 doses fica faltando', () => {
    const passos = ideal.filter((p, i) => !(acaoDe(p) === 'prescrever:salbutamol' && i === ideal.findLastIndex((x) => acaoDe(x) === 'prescrever:salbutamol')))
    const { estado } = jogar(ctx, passos)
    expect(estado.eventosAplicados).not.toContain('resposta-dose-3')
    expect(resultadoExame(estado, 'pfe')).toContain('73%')
    expect(item(avaliar(estado, ctx), 'tres-doses').status).toBe('nao-cumprido')
  })

  it('sem corticoide sistêmico, a melhora não se mantém: recaída 50 min depois da 3ª dose', () => {
    const { estado } = jogar(ctx, sem('prescrever:prednisona'))
    expect(estado.eventosAplicados).toContain('recaida-sem-corticoide')
    expect(resultadoExame(estado, 'pfe')).toContain('82%') // o PFE foi feito antes da recaída
    const a = avaliar(estado, ctx)
    expect(item(a, 'corticoide-sistemico').status).toBe('nao-cumprido')
  })

  it('salbutamol depois de 10 min vale metade (atrasado)', () => {
    const passos: PassoIdeal[] = [{ aguardar: 12 }, ...sem()]
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(item(a, 'broncodilatador-10-min').status).toBe('atrasado')
  })
})

describe('P1 · reavaliação e alta', () => {
  it('reavaliar mostra os sinais e os achados de agora', () => {
    const { estado } = jogar(ctx, ate('reavaliar:paciente'))
    const s = agir(estado, 'reavaliar:paciente', ctx)
    expect(s.resposta).toMatch(/^Reavaliação: FR \d+ irpm, SpO2 \d+% em ar ambiente, FC \d+ bpm/)
    expect(s.resposta).toContain('Ausculta pulmonar:')
    expect(s.resposta).toContain('Fala e postura')
  })

  it('reavaliar antes do primeiro salbutamol não cumpre a reavaliação', () => {
    const passos: PassoIdeal[] = ['reavaliar:paciente', ...sem('reavaliar:paciente')]
    expect(item(avaliar(jogar(ctx, passos).estado, ctx), 'reavaliacao').status).toBe('nao-cumprido')
  })

  it('alta logo depois da reavaliação (sem observar 1 h) perde o item de alta segura', () => {
    const i = ideal.findIndex((p) => typeof p !== 'string' && 'aguardar' in p && p.aguardar === 40)
    const passos = [...ideal.slice(0, i), ...ideal.slice(i + 1)]
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(item(a, 'alta-observada').status).toBe('nao-cumprido')
  })

  it('alta só com salbutamol: perde o corticoide inalatório; salbutamol de horário vira alerta de dose', () => {
    const passos: PassoIdeal[] = [
      ...sem('receitar:budesonida-formoterol'),
    ]
    const j = passos.findIndex((p) => acaoDe(p) === 'destino:alta-com-retorno')
    passos.splice(j, 0, { acao: 'receitar:salbutamol', dose: 2, unidade: 'jatos', via: 'inalatoria', frequencia: '4x-dia', duracao: 7 })
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(item(a, 'ci-na-alta').status).toBe('nao-cumprido')
    expect(a.doses.map((d) => d.medicamento)).toContain('Salbutamol spray 100 mcg/jato')
  })

  it('prednisona por 10 dias fica fora do esperado (5 a 7 dias)', () => {
    const passos = ideal.map((p) => (acaoDe(p) === 'receitar:prednisona' ? { ...(p as object), duracao: 10 } : p)) as PassoIdeal[]
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(a.doses).toHaveLength(1)
    expect(a.doses[0].problema).toContain('5 a 7 dias')
  })

  it('a receita não deixa repetir o mesmo remédio; prescrever na unidade e receitar são coisas diferentes', () => {
    const { estado } = jogar(ctx, ate('destino:alta-com-retorno'))
    const r2 = agir(estado, 'receitar:prednisona', ctx, { prescricao: { dose: 40, unidade: 'mg', via: 'vo', frequencia: '1x-dia', duracao: 5 } })
    expect(r2.recusada).toBe(true)
    expect(r2.resposta).toContain('já está na receita')
    // a prednisona da unidade (minuto 8) e a da receita contam separado
    expect(estado.registros.filter((x) => x.acao === 'prescrever:prednisona')).toHaveLength(1)
    expect(estado.registros.filter((x) => x.acao === 'receitar:prednisona')).toHaveLength(1)
  })

  it('receita de alta: texto com jatos/inalações e via por extenso', () => {
    const { estado } = jogar(ctx, ideal)
    const textos = estado.conversa.map((m) => m.texto)
    expect(textos).toContain('Receita: Budesonida + formoterol 200/6 mcg 2 inalações via inalatória, 2x ao dia (12/12 h), uso contínuo.')
    expect(textos.some((t) => t.startsWith('Feito: Salbutamol spray 100 mcg/jato 6 jatos via inalatória'))).toBe(true)
    expect(textos.at(-1)).toBe('Destino definido: Alta com retorno. Atendimento encerrado.')
  })
})

describe('P1 · erros e comunicação', () => {
  it('sedativo é erro crítico (nota limitada a 40)', () => {
    const passos: PassoIdeal[] = [...ate('diagnostico:crise-asmatica'), { acao: 'prescrever:diazepam', dose: 5, unidade: 'mg', via: 'vo' }, ...ideal.slice(ideal.findIndex((p) => acaoDe(p) === 'diagnostico:crise-asmatica'))]
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(a.errosCriticos.map((e) => e.item.id)).toEqual(['sedativo'])
    expect(a.nota).toBeLessThanOrEqual(40)
  })

  it('raio X e gasometria de rotina são desnecessários', () => {
    const passos: PassoIdeal[] = [...ideal.slice(0, 4), 'pedir-exame:raio-x-torax', 'pedir-exame:gasometria-arterial', ...ideal.slice(4)]
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(item(a, 'raio-x-rotina').status).toBe('cometido')
    expect(item(a, 'gasometria-rotina').status).toBe('cometido')
    expect(a.nota).toBe(100 - Math.round((6 / a.pontosPossiveis) * 100))
  })

  it('concordar com "só o aerolin" zera o momento de comunicação', () => {
    const passos = ideal.map((p) => (acaoDe(p) === 'falar:corticoide.explicar' ? 'falar:corticoide.concordar' : p))
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    const f = a.falas.find((x) => x.id === 'corticoide')!
    expect(f.pontos).toBe(0)
    expect(f.melhor.texto).toContain('dose bem pequena')
  })

  it('o caso dura até 180 min (observação na UPA)', () => {
    const s = aguardar(iniciar(caso), 120, ctx)
    expect(s.encerrado).toBe(false)
    expect(aguardar(s, 60, ctx).encerrado).toBe(true)
  })

  it('as receitas e orientações do caminho ideal existem', () => {
    expect(receitas.length).toBeGreaterThanOrEqual(7)
  })
})
