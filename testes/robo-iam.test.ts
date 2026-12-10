/**
 * Jogador robô do caso V1 (IAM com supra): joga o caso inteiro pelo motor
 * e confere nota, eventos e debriefing. Se alguém mudar o caso ou o motor
 * e quebrar a lógica clínica, estes testes falham.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { agir, aguardar, iniciar, resultadoExame, type Contexto, type Detalhe, type Estado } from '../src/motor/simulacao'
import { avaliar } from '../src/motor/avaliar'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const caso = r.conteudo.casos.find((c) => c.id === 'iam-csst-anterior')!
const ctx: Contexto = { caso, conteudo: r.conteudo }

type Passo = string | [string, Detalhe] | { aguardar: number }
const rx = (dose: number, unidade: string, via: string): Detalhe => ({ prescricao: { dose, unidade, via } })

function jogar(passos: Passo[]): Estado {
  let e = iniciar(caso)
  for (const p of passos) {
    if (typeof p === 'object' && 'aguardar' in p) e = aguardar(e, p.aguardar, ctx)
    else {
      const [acao, det] = typeof p === 'string' ? [p, undefined] : p
      const res = agir(e, acao, ctx, det)
      if (res.recusada) throw new Error(`ação recusada: ${acao} → ${res.resposta}`)
      e = res.estado
    }
  }
  return e
}

const IDEAL: Passo[] = [
  ['impressao:grave', { achados: ['Sudorese', 'Palidez', 'Fácies de dor', 'Mão no peito'] }],
  'procedimento:monitorizacao',
  'pedir-exame:ecg-12',
  ['prescrever:aas', rx(300, 'mg', 'vo')],
  'perguntar:QP.motivo',
  'perguntar:HDA.inicio',
  'perguntar:HDA.irradiacao',
  'perguntar:AP.inibidor_pde5',
  ['prescrever:dinitrato-isossorbida', rx(5, 'mg', 'sl')],
  'procedimento:acesso-venoso',
  'perguntar:HDA.dor_dorso',
  'examinar:cardio.pulsos',
  'perguntar:ID.peso',
  'perguntar:AP.avc_previo',
  'perguntar:AP.sangramento',
  'perguntar:AP.trauma_recente',
  'perguntar:AP.cirurgias',
  'diagnostico:iam-csst',
  ['prescrever:tenecteplase', rx(45, 'mg', 'iv')],
  ['prescrever:clopidogrel', rx(300, 'mg', 'vo')],
  ['prescrever:enoxaparina', rx(30, 'mg', 'iv')],
  ['prescrever:enoxaparina', rx(82, 'mg', 'sc')],
  { aguardar: 30 },
  'destino:transferencia',
]

describe('V1 · IAM com supra · jogador robô', () => {
  it('caminho ideal tira 100, sem alertas', () => {
    const e = jogar(IDEAL)
    const a = avaliar(e, ctx)
    const faltou = a.itens.filter((i) => i.status === 'nao-cumprido' || i.status === 'atrasado' || i.status === 'cometido')
    expect(faltou.map((i) => `${i.item.id}:${i.status}`)).toEqual([])
    expect(a.doses).toEqual([])
    expect(a.nota).toBe(100)
    expect(a.diagnostico.acertou).toBe(true)
    expect(a.impressao.achadosPerdidos).toEqual([])
    expect(e.encerrado).toBe(true)
    // o tratamento mudou o paciente: a dor caiu e a hipotensão não aconteceu
    expect(e.eventosOcorridos).toContain('melhora-pos-fibrinolise')
    expect(e.sinais.dor).toBe(2)
    expect(e.sinais.pas).toBeGreaterThan(100)
    expect(e.conversa.some((m) => m.de === 'Enf. Carla')).toBe(false)
  })

  it('o ECG só tem resultado depois do tempo de laudo', () => {
    let e = jogar(['pedir-exame:ecg-12'])
    expect(resultadoExame(e, 'ecg-12', ctx)).toBeUndefined()
    e = aguardar(e, 5, ctx)
    expect(resultadoExame(e, 'ecg-12', ctx)).toMatch(/Supradesnivelamento/)
    expect(e.conversa.some((m) => m.texto.includes('Resultado disponível'))).toBe(true)
  })

  it('dar alta é erro crítico e limita a nota', () => {
    const e = jogar(['impressao:estavel', 'pedir-exame:ecg-12', 'destino:alta'])
    const a = avaliar(e, ctx)
    expect(a.errosCriticos.map((i) => i.item.id)).toEqual(['alta-indevida'])
    expect(a.nota).toBeLessThanOrEqual(40)
  })

  it('sem nitrato a dor piora; sem fibrinólise ele hipotensiona aos 40 min', () => {
    const e = jogar(['procedimento:monitorizacao', { aguardar: 45 }])
    expect(e.eventosOcorridos).toEqual(expect.arrayContaining(['dor-piora', 'hipotensao']))
    expect(e.sinais.pas).toBe(96)
    expect(e.sinais.dor).toBe(9)
    expect(e.conversa.at(-1)?.de).toBe('Enf. Carla')
  })

  it('ECG e fibrinólise fora do prazo contam metade', () => {
    const passos = IDEAL.filter((p) => p !== 'pedir-exame:ecg-12')
    const i = passos.findIndex((p) => Array.isArray(p) && p[0] === 'prescrever:tenecteplase')
    passos.splice(i, 0, { aguardar: 20 }, 'pedir-exame:ecg-12')
    const a = avaliar(jogar(passos), ctx)
    const status = Object.fromEntries(a.itens.map((x) => [x.item.id, x.status]))
    expect(status['ecg-10-min']).toBe('atrasado')
    expect(status['fibrinolise-30-min']).toBe('atrasado')
    expect(a.nota).toBeLessThan(85)
  })

  it('dose errada de tenecteplase gera alerta e desconto', () => {
    const passos = IDEAL.map((p) => (Array.isArray(p) && p[0] === 'prescrever:tenecteplase' ? (['prescrever:tenecteplase', rx(50, 'mg', 'iv')] as Passo) : p))
    const a = avaliar(jogar(passos), ctx)
    expect(a.doses).toHaveLength(1)
    expect(a.doses[0].problema).toMatch(/45 mg/)
    expect(a.nota).toBe(95)
  })

  it('enoxaparina em mg/kg aceita o total pelo peso (82 kg)', () => {
    const a = avaliar(jogar([['prescrever:enoxaparina', rx(80, 'mg', 'sc')], ['prescrever:enoxaparina', rx(1, 'mg/kg', 'sc')]]), ctx)
    expect(a.doses).toEqual([])
    const b = avaliar(jogar([['prescrever:enoxaparina', rx(160, 'mg', 'sc')]]), ctx)
    expect(b.doses).toHaveLength(1)
  })

  it('oxigênio sem hipoxemia desconta como desnecessário', () => {
    const a = avaliar(jogar([...IDEAL.slice(0, -1), 'procedimento:oxigenio', 'destino:transferencia']), ctx)
    expect(a.itens.find((i) => i.item.id === 'oxigenio-sem-indicacao')?.status).toBe('cometido')
    expect(a.nota).toBe(97)
  })

  it('não deixa pedir o que a unidade não tem nem agir depois de encerrar', () => {
    const e = jogar(['destino:transferencia'])
    expect(agir(e, 'perguntar:QP.motivo', ctx).recusada).toBe(true)
  })
})
