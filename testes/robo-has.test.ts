/**
 * Mecânicas da UBS no caso U1 (HAS): consultas com retorno, exames que chegam
 * no retorno, receita para casa, orientações e momentos de fala.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import { agir, consultasDo, duracaoTotal, iniciar, momentoNoCaso, pedirDica, resultadoExame, type Contexto } from '../src/motor/simulacao'
import type { PassoIdeal } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const caso = r.conteudo.casos.find((c) => c.id === 'has-diagnostico')!
const ctx: Contexto = { caso, conteudo: r.conteudo }
const ideal = caso.caminho_ideal!

const acaoDe = (p: PassoIdeal) => (typeof p === 'string' ? p : 'acao' in p ? p.acao : undefined)
/** Caminho ideal sem os passos cujas ações estão em `tirar`. */
const sem = (...tirar: string[]) => ideal.filter((p) => !tirar.includes(acaoDe(p) ?? ''))
/** Caminho ideal com `novos` passos inseridos antes da ação `antes`. */
const inserir = (antes: string, passos: PassoIdeal[], base = ideal) => {
  const i = base.findIndex((p) => acaoDe(p) === antes)
  return [...base.slice(0, i), ...passos, ...base.slice(i)]
}
const item = (a: ReturnType<typeof avaliar>, id: string) => a.itens.find((i) => i.item.id === id)!

describe('U1 · consultas e retorno', () => {
  it('o retorno começa 28 dias depois, com divisória, abertura e os exames do laboratório', () => {
    const { estado } = jogar(ctx, ideal)
    const [c1, c2] = consultasDo(caso)
    expect(c2.inicio - c1.inicio).toBe(28 * 1440)
    expect(estado.consulta).toBe(1)
    const div = estado.conversa.find((m) => m.separador)!
    expect(div.texto).toBe('Retorno — 28 dias depois')
    expect(estado.conversa.some((m) => m.texto.startsWith('Resultados disponíveis:') && m.texto.includes('MRPA'))).toBe(true)
    expect(resultadoExame(estado, 'mrpa')).toContain('142/91')
    expect(resultadoExame(estado, 'perfil-lipidico')).toContain('LDL 156')
    // a duração soma o tempo das consultas, não os 28 dias
    expect(duracaoTotal(estado, ctx)).toBeLessThan(60)
    expect(momentoNoCaso(caso, c2.inicio + 5)).toBe('Retorno · 05:00')
  })

  it('quem orientou sal e atividade encontra hábitos mudados e PA um pouco menor no retorno', () => {
    const { estado } = jogar(ctx, ideal)
    expect(estado.eventosAplicados).toEqual(['retorno-base', 'retorno-mudou-habitos', 'retorno-cigarro', 'retorno-sem-aine'])
    expect(estado.sinais.pas).toBe(148)
    const sal = estado.registros.find((x) => x.acao === 'perguntar:AP.adesao')!
    expect(sal.resposta).toContain('Tirei o tempero pronto')
  })

  it('sem orientações, o retorno mostra que nada mudou', () => {
    const passos = sem('orientar:reduzir-sal', 'orientar:atividade-fisica', 'orientar:cessar-tabagismo', 'orientar:evitar-aine')
    const { estado } = jogar(ctx, passos)
    expect(estado.eventosAplicados).toEqual(['retorno-base'])
    expect(estado.sinais.pas).toBe(152)
    const a = avaliar(estado, ctx)
    expect(item(a, 'orientar-sal').status).toBe('nao-cumprido')
  })

  it('exames pedidos só no retorno valem metade e o resultado fica para a próxima consulta', () => {
    const passos = inserir('perguntar:AP.adesao', ['pedir-exame:perfil-lipidico'], sem('pedir-exame:perfil-lipidico'))
    const { estado } = jogar(ctx, passos)
    const a = avaliar(estado, ctx)
    expect(item(a, 'lipidios').status).toBe('atrasado')
    expect(resultadoExame(estado, 'perfil-lipidico')).toBeUndefined()
    expect(estado.conversa.some((m) => m.texto.includes('fica para a próxima consulta'))).toBe(true)
  })

  it('a PA medida só na 1ª consulta não cumpre o item do retorno', () => {
    const i = ideal.findLastIndex((p) => acaoDe(p) === 'examinar:cardio.pa_tecnica')
    const { estado } = jogar(ctx, [...ideal.slice(0, i), ...ideal.slice(i + 1)])
    expect(item(avaliar(estado, ctx), 'pa-retorno').status).toBe('nao-cumprido')
  })

  it('"como eu falei" não vale de uma consulta para a outra', () => {
    const passos = inserir('perguntar:AP.adesao', ['perguntar:HV.etilismo'])
    const { estado } = jogar(ctx, passos)
    const respostas = estado.conversa.filter((m) => m.de === 'paciente' && m.texto.includes('fim de semana'))
    expect(respostas).toHaveLength(2)
    expect(respostas.every((m) => !m.texto.startsWith('Como eu falei'))).toBe(true)
  })

  it('só dá para agendar a próxima consulta, e não dá para agendar no retorno', () => {
    let e = iniciar(caso)
    expect(agir(e, 'agendar:inicial', ctx).recusada).toBe(true)
    e = agir(e, 'agendar:retorno', ctx).estado
    expect(e.consulta).toBe(1)
    expect(agir(e, 'agendar:retorno', ctx).recusada).toBe(true)
  })
})

describe('U1 · receita para casa', () => {
  const rx = (acao: string, dose: number, frequencia: string, duracao: number | 'continuo' = 'continuo'): PassoIdeal =>
    ({ acao, dose, unidade: 'mg', via: 'vo', frequencia, duracao }) as PassoIdeal
  const trocar = (de: string, por: PassoIdeal) => ideal.map((p) => (acaoDe(p) === de ? por : p))

  it('na UBS a prescrição vira receita na hora, sem ordem à equipe', () => {
    const { estado } = jogar(ctx, ideal)
    expect(estado.ordens).toEqual([])
    expect(estado.conversa.some((m) => m.texto === 'Receita: Losartana 50 mg VO, 1x ao dia, uso contínuo.')).toBe(true)
  })

  it('losartana 25 mg 2x ao dia (50 mg/dia) está na faixa', () => {
    const { estado } = jogar(ctx, trocar('prescrever:losartana', rx('prescrever:losartana', 25, '2x-dia')))
    expect(avaliar(estado, ctx).doses).toEqual([])
  })

  it('losartana 25 mg 1x ao dia fica abaixo da dose diária', () => {
    const { estado } = jogar(ctx, trocar('prescrever:losartana', rx('prescrever:losartana', 25, '1x-dia')))
    const a = avaliar(estado, ctx)
    expect(a.doses).toHaveLength(1)
    expect(a.doses[0].problema).toContain('50 a 100 mg/dia')
    expect(a.penalidades).toBe(5)
    expect(a.nota).toBe(Math.round(((a.pontosPossiveis - 5) / a.pontosPossiveis) * 100))
  })

  it('anlodipino 2x ao dia e losartana por 30 dias ficam fora do esperado', () => {
    let passos = trocar('prescrever:anlodipino', rx('prescrever:anlodipino', 5, '2x-dia'))
    passos = passos.map((p) => (acaoDe(p) === 'prescrever:losartana' ? rx('prescrever:losartana', 50, '1x-dia', 30) : p))
    const { estado } = jogar(ctx, passos)
    expect(avaliar(estado, ctx).doses.map((d) => d.medicamento)).toEqual(['Losartana', 'Anlodipino'])
  })

  it('IECA + BRA juntos é penalizado em segurança', () => {
    const { estado } = jogar(ctx, inserir('orientar:adesao', [rx('prescrever:enalapril', 10, '1x-dia')]))
    const a = avaliar(estado, ctx)
    expect(item(a, 'ieca-com-bra').status).toBe('cometido')
    expect(a.nota).toBeLessThan(100)
  })

  it('monoterapia ganha "iniciar tratamento", mas perde a associação', () => {
    const { estado } = jogar(ctx, sem('prescrever:anlodipino'))
    const a = avaliar(estado, ctx)
    expect(item(a, 'iniciar-tratamento').status).toBe('cumprido')
    expect(item(a, 'associacao-dupla').status).toBe('nao-cumprido')
  })

  it('remédio na 1ª consulta: penalidade leve e um retorno sem como confirmar o diagnóstico', () => {
    const { estado } = jogar(ctx, inserir('agendar:retorno', [rx('prescrever:losartana', 50, '1x-dia')]))
    const a = avaliar(estado, ctx)
    expect(item(a, 'remedio-antes-de-confirmar').status).toBe('cometido')
    expect(estado.eventosAplicados).toContain('retorno-remedio-precoce')
    expect(resultadoExame(estado, 'mrpa')).toContain('já em uso do anti-hipertensivo')
    expect(estado.sinais.pas).toBe(136)
  })
})

describe('U1 · momentos de fala', () => {
  it('o momento aparece depois da medida com técnica e espera a resposta', () => {
    const ate = ideal.findIndex((p) => acaoDe(p) === 'falar:pa.confirmar')
    const { estado } = jogar(ctx, ideal.slice(0, ate))
    expect(estado.falasPendentes).toEqual(['pa'])
    expect(estado.conversa.at(-1)!.texto).toContain('Então eu sou hipertenso mesmo?')
    expect(agir(estado, 'falar:pra-sempre.acolher', ctx).recusada).toBe(true)
    const depois = agir(estado, 'falar:pa.confirmar', ctx).estado
    expect(depois.falasPendentes).toEqual([])
    expect(agir(depois, 'falar:pa.rotular', ctx).recusada).toBe(true)
  })

  it('as falas valem pontos em comunicação', () => {
    const a = avaliar(jogar(ctx, ideal).estado, ctx)
    expect(a.falas.map((f) => f.pontos)).toEqual([4, 4])
    expect(a.categorias.find((c) => c.categoria === 'comunicacao')).toEqual({ categoria: 'comunicacao', obtidos: 8, possiveis: 8 })
  })

  it('minimizar a PA: zero no momento e, no retorno, ele não fez a MRPA', () => {
    const passos = ideal.map((p) => (acaoDe(p) === 'falar:pa.confirmar' ? 'falar:pa.minimizar' : p))
    const { estado } = jogar(ctx, passos)
    const a = avaliar(estado, ctx)
    const fala = a.falas.find((f) => f.id === 'pa')!
    expect(fala.pontos).toBe(0)
    expect(fala.escolhida!.feedback).toContain('Minimizar')
    expect(fala.melhor.nota).toBe(1)
    expect(resultadoExame(estado, 'mrpa')).toContain('Não realizada')
    expect(a.nota).toBeLessThan(100)
  })

  it('resposta técnica vale metade', () => {
    const passos = ideal.map((p) => (acaoDe(p) === 'falar:pra-sempre.acolher' ? 'falar:pra-sempre.tecnica' : p))
    const a = avaliar(jogar(ctx, passos).estado, ctx)
    expect(a.falas.find((f) => f.id === 'pra-sempre')!.pontos).toBe(2)
  })

  it('momento que não aconteceu (sem diagnóstico) não pontua', () => {
    const { estado } = jogar(ctx, sem('diagnostico:has', 'falar:pra-sempre.acolher'))
    const a = avaliar(estado, ctx)
    expect(a.falas.find((f) => f.id === 'pra-sempre')!.escolhida).toBeUndefined()
  })
})

describe('U1 · dicas', () => {
  it('na 1ª consulta a dica vai para o que é desta consulta, nunca para o diagnóstico', () => {
    const ate = ideal.findIndex((p) => acaoDe(p) === 'examinar:cardio.pa_bracos')
    const { estado } = jogar(ctx, ideal.slice(0, ate))
    // anamnese feita: a próxima pendência da 1ª consulta é a PA nos dois braços (sem dica própria)
    expect(pedirDica(estado, ctx).resposta).toBe('Há algo no exame físico que você ainda não checou?')
  })

  it('com o essencial da 1ª consulta feito, a dica manda agendar o retorno', () => {
    const ate = ideal.findIndex((p) => acaoDe(p) === 'agendar:retorno')
    const { estado } = jogar(ctx, ideal.slice(0, ate))
    expect(pedirDica(estado, ctx).resposta).toBe('Você já fez o essencial desta consulta. Quando quiser, agende o retorno.')
  })
})
