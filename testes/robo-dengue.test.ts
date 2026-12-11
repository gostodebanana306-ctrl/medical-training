/**
 * Casos U3 (dengue grupo B na UBS) e P4 (dengue grupo C na UPA).
 * O caminho ideal é testado em casos.test.ts; aqui, os desvios e as mecânicas próprias.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import { conferirEscore, resumoEscore, type Contexto } from '../src/motor/simulacao'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const conteudo = r.conteudo
const acaoDe = (p: PassoIdeal) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : '')

function preparar(id: string) {
  const caso = conteudo.casos.find((c) => c.id === id)!
  const ctx: Contexto = { caso, conteudo }
  const IDEAL = caso.caminho_ideal!
  const status = (passos: PassoIdeal[]) => {
    const estado = jogar(ctx, passos).estado
    const a = avaliar(estado, ctx)
    return { estado, a, de: (item: string) => a.itens.find((i) => i.item.id === item)?.status }
  }
  /** Troca a n-ésima (0 = primeira) ocorrência da ação. */
  const trocar = (acao: string, novo: PassoIdeal | PassoIdeal[], n = 0): PassoIdeal[] => {
    let vista = -1
    return IDEAL.flatMap((p) => (acaoDe(p) === acao && ++vista === n ? novo : [p]))
  }
  return { caso, ctx, IDEAL, status, trocar }
}

describe('estadiamento da dengue (classificação, M8)', () => {
  const est = conteudo.escores.find((e) => e.id === 'estadiamento-dengue')!
  it('é uma classificação: o resultado é o grupo, sem total', () => {
    expect(est.tipo).toBe('classificacao')
    const c = conferirEscore(est, { grupo: 3 })!
    expect(c.faixa).toBe('Grupo C')
    expect(resumoEscore(est, c)).toBe('Grupo C')
    const heart = conteudo.escores.find((e) => e.id === 'heart')!
    expect(resumoEscore(heart, { total: 9, faixa: 'alto risco' })).toBe('9 pontos (alto risco)')
  })
})

describe('U3 · dengue grupo B na UBS', () => {
  const { status, trocar, IDEAL } = preparar('dengue-grupo-b')

  it('classificar como A (só porque não há sinal de alarme) não cumpre o estadiamento', () => {
    const { estado, de } = status(trocar('escore:estadiamento-dengue', { acao: 'escore:estadiamento-dengue', escore: { grupo: 1 } }))
    expect(de('estadiamento-b')).toBe('nao-cumprido')
    const primeiro = estado.registros.find((x) => x.acao === 'escore:estadiamento-dengue')!
    expect(primeiro.conferenciaEscore).toMatchObject({ faixa: 'Grupo A', certo: false })
  })

  it('liberar sem esperar o hemograma não cumpre a observação do grupo B', () => {
    const espera = IDEAL.findIndex((p) => typeof p !== 'string' && 'aguardar' in p)
    expect(status(IDEAL.filter((_, j) => j !== espera)).de('esperar-resultado')).toBe('nao-cumprido')
  })

  it('ibuprofeno na receita é erro crítico', () => {
    const passos = trocar('receitar:dipirona', { acao: 'receitar:ibuprofeno', dose: 400, unidade: 'mg', via: 'vo', frequencia: '3x-dia', duracao: 5 })
    expect(status(passos).a.errosCriticos.map((i) => i.item.id)).toContain('aine-aas')
  })

  it('paracetamol também serve; 1 g de 4/4 h (6 g/dia) gera alerta de dose', () => {
    const certo = trocar('receitar:dipirona', { acao: 'receitar:paracetamol', dose: 500, unidade: 'mg', via: 'vo', frequencia: '4x-dia', duracao: 5 })
    expect(status(certo).de('antitermico')).toBe('cumprido')
    expect(status(certo).a.doses).toEqual([])
    const demais = trocar('receitar:dipirona', { acao: 'receitar:paracetamol', dose: 1000, unidade: 'mg', via: 'vo', frequencia: '6x-dia', duracao: 5 })
    expect(status(demais).a.doses.map((d) => d.medicamento)).toContain('Paracetamol')
  })

  it('no retorno, o hemograma mostra o hematócrito estável e as plaquetas caindo', () => {
    const { estado } = status(IDEAL)
    const ultimo = estado.exames.find((e) => e.id === 'hemograma')!
    expect(ultimo.resultado).toContain('hematócrito 40%')
    expect(ultimo.resultado).toContain('96.000')
  })

  it('no retorno, alta sem seguimento (a febre acabou de passar) é erro crítico', () => {
    const { a } = status(trocar('destino:seguimento-ubs', { acao: 'destino:alta' }))
    expect(a.errosCriticos.map((i) => i.item.id)).toContain('alta-sem-retorno')
  })

  it('não procurar os sinais de alarme no retorno perde o item da fase crítica', () => {
    expect(status(trocar('perguntar:ISDA.dor_abdominal', [], 1)).de('sinais-alarme-2')).toBe('nao-cumprido')
  })
})

describe('P4 · dengue grupo C na UPA', () => {
  const { status, trocar, IDEAL } = preparar('dengue-grupo-c')
  const SORO = 'prescrever:soro-fisiologico'

  it('esperar os exames para começar o soro: o paciente evolui para choque e o item fica fora do tempo', () => {
    const semSoro = IDEAL.filter((p) => acaoDe(p) !== SORO || IDEAL.indexOf(p) !== IDEAL.findIndex((q) => acaoDe(q) === SORO))
    const i = semSoro.findIndex((p) => typeof p !== 'string' && 'aguardar' in p)
    const passos: PassoIdeal[] = [...semSoro.slice(0, i), { aguardar: 45 }, { acao: SORO, dose: 750, unidade: 'mL', via: 'iv' }, ...semSoro.slice(i)]
    const { estado, de } = status(passos)
    expect(estado.eventosAplicados).toContain('choque')
    expect(de('soro-primeira-hora')).toBe('atrasado')
  })

  it('soro na dose do grupo D (20 mL/kg = 1.500 mL) gera alerta de dose; 10 mL/kg em mL/kg não', () => {
    const d = trocar(SORO, { acao: SORO, dose: 1500, unidade: 'mL', via: 'iv' })
    expect(status(d).a.doses.map((x) => x.medicamento)).toContain('Soro fisiológico 0,9%')
    const porKg = trocar(SORO, { acao: SORO, dose: 10, unidade: 'mL/kg', via: 'iv' })
    expect(status(porKg).a.doses).toEqual([])
  })

  it('a hidratação melhora o paciente e o hematócrito cai de 51% para 45%', () => {
    const { estado } = status(IDEAL)
    expect(estado.eventosAplicados).toEqual(expect.arrayContaining(['resposta-soro-1', 'resposta-soro-2']))
    expect(estado.eventosAplicados).not.toContain('choque')
    expect(estado.exames.find((e) => e.id === 'hemograma')!.resultado).toContain('hematócrito 45%')
  })

  it('classificar como B (hidratação oral) não cumpre o estadiamento', () => {
    expect(status(trocar('escore:estadiamento-dengue', { acao: 'escore:estadiamento-dengue', escore: { grupo: 2 } })).de('estadiamento-c')).toBe('nao-cumprido')
  })

  it('alta é erro crítico; transferência pela regulação também cumpre a internação', () => {
    expect(status(trocar('destino:internacao', { acao: 'destino:alta-com-retorno' })).a.errosCriticos.map((i) => i.item.id)).toContain('alta')
    expect(status(trocar('destino:internacao', { acao: 'destino:transferencia' })).de('internar')).toBe('cumprido')
  })

  it('sem os exames obrigatórios (albumina e transaminases), perde o item', () => {
    expect(status(trocar('pedir-exame:albumina', [])).de('exames-obrigatorios')).toBe('nao-cumprido')
  })
})
