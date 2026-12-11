import { describe, expect, it } from 'vitest'
import ontologia from '../conteudo/ontologia/anamnese.yaml'
import { OntologiaSchema } from '../src/motor/esquemas'
import { criarIndice, entender, candidatos } from '../src/motor/entender'

const indice = criarIndice(OntologiaSchema.parse(ontologia))

/** Perguntas como um aluno digitaria (com erros, gírias, sem acento) → intenção esperada. */
const CASOS: [string, string][] = [
  ['o que o senhor está sentindo?', 'QP.motivo'],
  ['o que houve', 'QP.motivo'],
  ['quando começou essa dor?', 'HDA.inicio'],
  ['ha quanto tempo esta com dor', 'HDA.inicio'],
  ['a dor vai pra algum lugar?', 'HDA.irradiacao'],
  ['irradia pro braço?', 'HDA.irradiacao'],
  ['como é essa dor? aperto, pontada, queimação?', 'HDA.carater'],
  ['de 0 a 10 quanto é a dor', 'HDA.intensidade'],
  ['onde doi', 'HDA.localizacao'],
  ['alguma coisa melhora a dor?', 'HDA.fatores_melhora'],
  ['piora quando respira fundo?', 'HDA.fatores_piora'],
  ['a dor vai pras costas?', 'HDA.dor_dorso'],
  ['suou frio?', 'ISDA.sudorese'],
  ['teve enjoo ou vomito', 'ISDA.nausea_vomito'],
  ['falta de ar?', 'ISDA.dispneia'],
  ['chegou a desmaiar?', 'ISDA.sincope'],
  ['tem alguma doença?', 'AP.doencas'],
  ['toma algum remedio', 'AP.medicacoes'],
  ['é alergico a alguma medicação?', 'AP.alergias'],
  ['ja teve derrame?', 'AP.avc_previo'],
  ['teve algum sangramento recente?', 'AP.sangramento'],
  ['bateu a cabeça ou caiu recentemente?', 'AP.trauma_recente'],
  ['ja fez alguma cirurgia?', 'AP.cirurgias'],
  ['usa algum anticoagulante, tipo marevan?', 'AP.anticoagulante'],
  ['usou viagra nos ultimos dias?', 'AP.inibidor_pde5'],
  ['quanto o senhor pesa?', 'ID.peso'],
  ['qual sua idade', 'ID.idade'],
  ['trabalha com o que?', 'ID.ocupacao'],
  ['alguem na familia tem problema de coração?', 'AF.doencas'],
  ['o senhor fuma?', 'HV.tabagismo'],
  ['bebe bebida alcoolica?', 'HV.etilismo'],
  ['faz exercicio?', 'HV.atividade_fisica'],
  ['ja sentiu isso antes?', 'HDA.episodios_previos'],
  ['qaundo comecou', 'HDA.inicio'],
]

describe('entendimento das perguntas', () => {
  it.each(CASOS)('"%s" → %s', (pergunta, esperado) => {
    const r = entender(pergunta, indice)
    const top = candidatos(pergunta, indice).map((c) => `${c.intencao.id}=${c.pontuacao.toFixed(2)}`).join(' ')
    if (r.tipo === 'entendido') expect(r.intencao.id, top).toBe(esperado)
    else if (r.tipo === 'duvida') expect(r.opcoes.map((o) => o.intencao.id), top).toContain(esperado)
    else expect.fail(`não entendido (${top})`)
  })

  it('frases sem relação não são entendidas', () => {
    expect(entender('qual o time do senhor', indice).tipo).not.toBe('entendido')
    expect(entender('', indice).tipo).toBe('nao-entendido')
  })
})

const CASOS_AMPLIADOS: [string, string][] = [
  ['o senhor tem diabetes?', 'AP.diabetes'],
  ['tem pressao alta?', 'AP.hipertensao'],
  ['e o colesterol?', 'AP.dislipidemia'],
  ['ja infartou antes?', 'AP.cardiopatia'],
  ['ja ficou internado alguma vez?', 'AP.internacoes'],
  ['toma o remedio da pressao certinho?', 'AP.adesao'],
  ['tomou algum remedio antes de vir pra ca?', 'HDA.tratamento_previo'],
  ['a dor começou fazendo esforço?', 'HDA.relacao_esforco'],
  ['muda quando o senhor deita?', 'HDA.posicao'],
  ['a dor vai e volta ou é contínua?', 'HDA.duracao_episodio'],
  ['tem inchaço nas pernas?', 'ISDA.edema'],
  ['a batata da perna doi?', 'ISDA.dor_panturrilha'],
  ['ficou com a boca torta ou fraqueza de um lado?', 'ISDA.deficit_neurologico'],
  ['tossiu sangue?', 'ISDA.hemoptise'],
  ['o que o senhor acha que é?', 'COM.preocupacao'],
  ['qual o seu nome?', 'ID.nome'],
  ['mora com quem?', 'ID.estado_civil'],
  ['usa droga?', 'HV.drogas'],
  // regressões: interrogativos distinguem intenções; família ≠ antecedente pessoal
  ['e essa dor, como que ela é?', 'HDA.carater'],
  ['o pai do senhor tinha problema de coração?', 'AF.doencas'],
]

describe('entendimento · ontologia ampliada', () => {
  it.each(CASOS_AMPLIADOS)('"%s" → %s', (pergunta, esperado) => {
    const r = entender(pergunta, indice)
    const top = candidatos(pergunta, indice).map((c) => `${c.intencao.id}=${c.pontuacao.toFixed(2)}`).join(' ')
    if (r.tipo === 'entendido') expect(r.intencao.id, top).toBe(esperado)
    else if (r.tipo === 'duvida') expect(r.opcoes.map((o) => o.intencao.id), top).toContain(esperado)
    else expect.fail(`não entendido (${top})`)
  })

  it('a maioria das perguntas é entendida direto, sem "você quis dizer"', () => {
    const todas = [...CASOS, ...CASOS_AMPLIADOS]
    const diretas = todas.filter(([p, id]) => {
      const r = entender(p, indice)
      return r.tipo === 'entendido' && r.intencao.id === id
    })
    expect(diretas.length / todas.length).toBeGreaterThanOrEqual(0.8)
  })
})

describe('entendimento · empate entre sentidos', () => {
  it('pergunta exata de duas intenções vira dúvida sem o caso', () => {
    const r = entender('teve algum sangramento?', indice)
    expect(r.tipo).toBe('duvida')
    if (r.tipo === 'duvida') expect(r.opcoes.map((o) => o.intencao.id)).toEqual(expect.arrayContaining(['AP.sangramento', 'ISDA.sangramento_atual']))
  })

  it('no empate, vale o sentido que o caso responde', () => {
    const dengue = entender('teve algum sangramento?', indice, (id) => id === 'ISDA.sangramento_atual')
    const iam = entender('teve algum sangramento?', indice, (id) => id === 'AP.sangramento')
    expect(dengue.tipo === 'entendido' && dengue.intencao.id).toBe('ISDA.sangramento_atual')
    expect(iam.tipo === 'entendido' && iam.intencao.id).toBe('AP.sangramento')
  })

  it('se o caso responde os dois sentidos, continua perguntando', () => {
    expect(entender('teve algum sangramento?', indice, () => true).tipo).toBe('duvida')
  })

  it('"está urinando?" é sobre a diurese, não sobre poliúria', () => {
    const r = entender('está urinando?', indice)
    expect(r.tipo === 'entendido' && r.intencao.id).toBe('ISDA.urina')
  })
})
