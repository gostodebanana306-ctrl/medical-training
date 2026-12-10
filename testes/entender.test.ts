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
