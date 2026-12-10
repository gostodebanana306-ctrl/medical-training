/**
 * Caminhos errados e mecânicas do caso V1 (IAM com supra). O caminho ideal
 * é testado em casos.test.ts, a partir do próprio YAML.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { agir, aguardar, iniciar, monitorizado, pedirDica, resultadoExame, type Contexto } from '../src/motor/simulacao'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const caso = r.conteudo.casos.find((c) => c.id === 'iam-csst-anterior')!
const ctx: Contexto = { caso, conteudo: r.conteudo }
const IDEAL = caso.caminho_ideal!
const sem = (acao: string) => IDEAL.filter((p) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : '') !== acao)
const indice = (acao: string) => IDEAL.findIndex((p) => typeof p !== 'string' && 'acao' in p && p.acao === acao)
const comDose = (acao: string, dose: number): PassoIdeal[] =>
  IDEAL.map((p) => (typeof p !== 'string' && 'acao' in p && p.acao === acao ? { ...p, dose } : p))

describe('V1 · IAM com supra', () => {
  it('após a fibrinólise ele melhora: dor cai, ECG mostra reperfusão, sem hipotensão', () => {
    const passos = [...IDEAL.slice(0, -1), { aguardar: 35 }, IDEAL.at(-1)!]
    const { estado } = jogar(ctx, passos)
    expect(estado.eventosAplicados).toContain('melhora-pos-fibrinolise')
    expect(estado.eventosAplicados).not.toContain('hipotensao')
    expect(estado.sinais.dor).toBe(2)
    expect(agir({ ...estado, encerrado: false }, 'perguntar:HDA.intensidade', ctx).resposta).toMatch(/uns 2/)
  })

  it('o ECG repetido após a lise mostra a redução do supra; o da admissão, o supra', () => {
    let e = jogar(ctx, sem('destino:transferencia')).estado
    expect(resultadoExame(e, 'ecg-12')).toMatch(/Supradesnivelamento/)
    e = aguardar(e, 35, ctx)
    e = agir(e, 'pedir-exame:ecg-12', ctx).estado
    e = aguardar(e, 6, ctx)
    expect(resultadoExame(e, 'ecg-12')).toMatch(/Redução de mais de 50%/)
  })

  it('o ECG só tem resultado depois do tempo de laudo', () => {
    let e = agir(iniciar(caso), 'pedir-exame:ecg-12', ctx).estado
    expect(resultadoExame(e, 'ecg-12')).toBeUndefined()
    e = aguardar(e, 5, ctx)
    expect(resultadoExame(e, 'ecg-12')).toMatch(/Supradesnivelamento/)
  })

  it('procedimentos são ordens: a equipe faz em paralelo e só contam quando terminam', () => {
    let e = agir(iniciar(caso), 'procedimento:monitorizacao', ctx).estado
    expect(e.minuto).toBe(0.25)
    expect(monitorizado(e)).toBe(false)
    e = agir(e, 'perguntar:QP.motivo', ctx).estado
    e = agir(e, 'perguntar:HDA.inicio', ctx).estado
    expect(monitorizado(e)).toBe(true)
    expect(agir(e, 'procedimento:monitorizacao', ctx).recusada).toBe(true)
  })

  it('remédio IV sem acesso venoso fica aguardando; com o acesso, é administrado', () => {
    let e = agir(iniciar(caso), 'prescrever:tenecteplase', ctx, { prescricao: { dose: 45, unidade: 'mg', via: 'iv' } }).estado
    expect(e.conversa.at(-1)?.texto).toMatch(/ainda não tem acesso venoso/)
    e = aguardar(e, 10, ctx)
    expect(e.registros.some((x) => x.acao === 'prescrever:tenecteplase')).toBe(false)
    e = agir(e, 'procedimento:acesso-venoso', ctx).estado
    e = aguardar(e, 5, ctx)
    const tnk = e.registros.find((x) => x.acao === 'prescrever:tenecteplase')!
    expect(tnk.minuto).toBeCloseTo(0.25 + 10 + 0.25 + 3 + 1)
    expect(tnk.pedidaEm).toBe(0)
  })

  it('sem acesso venoso a fibrinólise atrasa e conta metade', () => {
    const a = avaliar(jogar(ctx, [...sem('procedimento:acesso-venoso').slice(0, -1), { aguardar: 25 }, 'procedimento:acesso-venoso', { aguardar: 5 }, 'destino:transferencia']).estado, ctx)
    expect(a.itens.find((i) => i.item.id === 'fibrinolise-30-min')?.status).toBe('atrasado')
  })

  it('dar alta é erro crítico e limita a nota', () => {
    const { estado } = jogar(ctx, ['impressao:estavel', 'pedir-exame:ecg-12', 'destino:alta'])
    const a = avaliar(estado, ctx)
    expect(a.errosCriticos.map((i) => i.item.id)).toEqual(['alta-indevida'])
    expect(a.nota).toBeLessThanOrEqual(40)
  })

  it('sem nitrato a dor piora; sem fibrinólise ele hipotensiona aos 40 min, e o exame muda', () => {
    let e = jogar(ctx, ['procedimento:monitorizacao', { aguardar: 45 }]).estado
    expect(e.eventosAplicados).toEqual(['dor-piora', 'hipotensao'])
    expect(e.sinais.pas).toBe(96)
    expect(e.sinais.dor).toBe(9)
    expect(agir(e, 'examinar:geral.coloracao', ctx).resposta).toMatch(/extremidades frias/)
    e = agir(e, 'perguntar:HDA.intensidade', ctx).estado
    expect(e.conversa.at(-1)?.texto).toMatch(/Nove/)
  })

  it('pergunta repetida: "como eu falei"', () => {
    let e = agir(iniciar(caso), 'perguntar:HDA.inicio', ctx).estado
    const r2 = agir(e, 'perguntar:HDA.inicio', ctx)
    expect(r2.resposta).toMatch(/^Como eu falei, doutor: começou/)
    e = r2.estado
    expect(e.registros.filter((x) => x.acao === 'perguntar:HDA.inicio')).toHaveLength(2)
  })

  it('ECG fora do prazo conta metade', () => {
    const passos = sem('pedir-exame:ecg-12')
    passos.splice(indice('diagnostico:iam-csst') - 1, 0, { aguardar: 10 }, 'pedir-exame:ecg-12', { aguardar: 6 })
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(a.itens.find((x) => x.item.id === 'ecg-10-min')?.status).toBe('atrasado')
    expect(a.marcos.find((m) => m.rotulo === 'Porta-ECG')?.minuto).toBeGreaterThan(10)
  })

  it('dose errada de tenecteplase gera alerta e desconto', () => {
    const a = avaliar(jogar(ctx, comDose('prescrever:tenecteplase', 50)).estado, ctx)
    expect(a.doses).toHaveLength(1)
    expect(a.doses[0].problema).toMatch(/45 mg/)
    expect(a.nota).toBe(95)
  })

  it('enoxaparina em mg/kg aceita o total pelo peso (82 kg)', () => {
    const rx = (dose: number, unidade: string) => ({ prescricao: { dose, unidade, via: 'sc' } })
    let e = agir(iniciar(caso), 'prescrever:enoxaparina', ctx, rx(80, 'mg')).estado
    e = agir(e, 'prescrever:enoxaparina', ctx, rx(1, 'mg/kg')).estado
    e = agir(e, 'prescrever:enoxaparina', ctx, rx(160, 'mg')).estado
    e = aguardar(e, 3, ctx)
    expect(avaliar(e, ctx).doses).toHaveLength(1)
  })

  it('oxigênio sem hipoxemia desconta como desnecessário', () => {
    const a = avaliar(jogar(ctx, [...IDEAL.slice(0, -1), 'procedimento:oxigenio', { aguardar: 2 }, IDEAL.at(-1)!]).estado, ctx)
    expect(a.itens.find((i) => i.item.id === 'oxigenio-sem-indicacao')?.status).toBe('cometido')
    expect(a.nota).toBe(97)
  })

  it('marcos e categorias aparecem na avaliação do caminho ideal', () => {
    const a = avaliar(jogar(ctx, IDEAL).estado, ctx)
    expect(a.marcos.map((m) => m.rotulo)).toEqual(['Porta-ECG', 'Porta-agulha'])
    expect(a.marcos.every((m) => m.minuto !== undefined && m.minuto <= m.meta!)).toBe(true)
    expect(a.categorias.every((c) => c.obtidos === c.possiveis)).toBe(true)
  })

  it('dicas: só no acadêmico, no máximo 3, primeiro o que tem prazo, com desconto', () => {
    let e = iniciar(caso, 'academico')
    const d1 = pedirDica(e, ctx)
    expect(d1.resposta).toMatch(/10 minutos/)
    e = pedirDica(pedirDica(d1.estado, ctx).estado, ctx).estado
    expect(pedirDica(e, ctx).recusada).toBe(true)
    expect(pedirDica(iniciar(caso, 'padrao'), ctx).recusada).toBe(true)
    expect(avaliar({ ...jogar(ctx, IDEAL).estado, dicasUsadas: 2 }, ctx).nota).toBe(96)
  })

  it('não deixa agir depois de encerrar', () => {
    const { estado } = jogar(ctx, ['destino:transferencia'])
    expect(agir(estado, 'perguntar:QP.motivo', ctx).recusada).toBe(true)
  })
})
