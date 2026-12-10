/**
 * Esquemas (formato) de todo o conteúdo do simulador.
 *
 * Casos, ontologia de anamnese e catálogos são arquivos YAML em /conteudo.
 * Estes esquemas garantem que cada arquivo tem a forma certa: um erro de
 * digitação num campo vira erro de validação, e não um caso quebrado em silêncio.
 * As checagens entre arquivos (ex.: "este exame existe no catálogo?") ficam em
 * validar.ts.
 */
import { z } from 'zod'

// ---------------------------------------------------------------- básicos

export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use minúsculas, números e hífens (ex.: ecg-12)')
export const idIntencao = z
  .string()
  .regex(/^[A-Z]+(\.[a-z0-9_]+)+$/, 'formato GRUPO.item (ex.: HDA.dor_irradiacao)')
export const idManobra = z.string().regex(/^[a-z]+\.[a-z0-9_]+$/, 'formato sistema.manobra (ex.: cardio.ausculta)')

export const CENARIOS = ['ubs', 'upa', 'sala-vermelha'] as const
export const cenario = z.enum(CENARIOS)
export const NIVEIS = ['academico', 'padrao', 'plantao'] as const
export type Nivel = (typeof NIVEIS)[number]
export const IMPRESSOES = ['estavel', 'potencialmente-grave', 'grave'] as const
export const RITMOS = [
  'sinusal',
  'taquicardia-sinusal',
  'bradicardia-sinusal',
  'fa',
  'flutter',
  'tsv',
  'tv',
  'fv',
  'aesp',
  'assistolia',
] as const
export const DESTINOS = [
  'alta',
  'alta-com-retorno',
  'observacao',
  'internacao',
  'uti',
  'transferencia',
  'hemodinamica',
  'centro-cirurgico',
  'encaminhamento-especialidade',
] as const

/** Tipos de ação que o usuário pode fazer; cada ação é escrita "tipo:alvo". */
export const TIPOS_ACAO = [
  'perguntar', // alvo: id da ontologia de anamnese
  'examinar', // alvo: id do catálogo de exame físico
  'pedir-exame', // alvo: id do catálogo de exames
  'prescrever', // alvo: id do catálogo de medicamentos
  'procedimento', // alvo: id do catálogo de procedimentos
  'diagnostico', // alvo: id do catálogo de diagnósticos
  'destino', // alvo: um dos DESTINOS
  'impressao', // alvo: uma das IMPRESSOES
] as const
export type TipoAcao = (typeof TIPOS_ACAO)[number]

export const acao = z
  .string()
  .regex(new RegExp(`^(${TIPOS_ACAO.join('|')}):[A-Za-z0-9._-]+$`), 'formato tipo:alvo (ex.: pedir-exame:ecg-12)')

// ---------------------------------------------------------------- ontologia

export const GRUPOS_ANAMNESE = ['ID', 'QP', 'HDA', 'ISDA', 'AP', 'AF', 'HV', 'GO', 'SOC', 'COM'] as const

export const IntencaoSchema = z.strictObject({
  id: idIntencao,
  rotulo: z.string().min(1),
  /** Formas de perguntar: quanto mais variadas (técnicas e populares), melhor o motor entende. */
  exemplos: z.array(z.string().min(2)).min(3),
  /** Resposta quando o caso não define nada para esta intenção. */
  resposta_padrao: z.string().min(1),
})
export type Intencao = z.infer<typeof IntencaoSchema>
export const OntologiaSchema = z.array(IntencaoSchema).min(1)

// ---------------------------------------------------------------- catálogos

const disponibilidade = z.strictObject({
  ubs: z.boolean(),
  upa: z.boolean(),
  'sala-vermelha': z.boolean(),
})

export const ExameSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  sinonimos: z.array(z.string()).default([]),
  categoria: z.enum(['laboratorio', 'imagem', 'grafico', 'beira-leito']),
  disponivel: disponibilidade,
  /** Tempo simulado até o resultado, em minutos, por cenário. */
  tempo_min: z.strictObject({ ubs: z.number().int().nonnegative(), upa: z.number().int().nonnegative(), 'sala-vermelha': z.number().int().nonnegative() }),
  resultado_normal: z.string().min(1),
})
export type Exame = z.infer<typeof ExameSchema>

export const ManobraSchema = z.strictObject({
  id: idManobra,
  sistema: z.string().min(1),
  nome: z.string().min(1),
  achado_normal: z.string().min(1),
})

export const UNIDADES_DOSE = ['mg', 'mcg', 'g', 'UI', 'mL', 'mg/kg', 'mcg/kg', 'mcg/kg/min', 'puffs', 'gotas'] as const
export const VIAS = ['vo', 'sl', 'iv', 'im', 'sc', 'inalatoria', 'nasal', 'retal', 'topica'] as const

export const MedicamentoSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  sinonimos: z.array(z.string()).default([]),
  vias: z.array(z.enum(VIAS)).min(1),
  /** Como o remédio existe na unidade (ex.: "Comprimido 100 mg"); aparece na hora de prescrever. */
  apresentacoes: z.array(z.string()).default([]),
  /** Faixas de dose entram junto com a ficha de evidências de cada tema e a revisão médica. */
  doses: z
    .array(
      z.strictObject({
        indicacao: z.string(),
        via: z.enum(VIAS),
        min: z.number().positive(),
        max: z.number().positive(),
        unidade: z.enum(UNIDADES_DOSE),
        /** Filtros opcionais: a faixa só vale para pacientes dentro deles (mínimo inclusive, máximo exclusive). */
        idade_min: z.number().int().nonnegative().optional(),
        idade_max: z.number().int().positive().optional(),
        peso_min: z.number().nonnegative().optional(),
        peso_max: z.number().positive().optional(),
        ref: z.string(),
      }),
    )
    .default([]),
  disponivel: disponibilidade,
})
export type Medicamento = z.infer<typeof MedicamentoSchema>

export const ProcedimentoSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  disponivel: disponibilidade,
})

export const DiagnosticoSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  cid10: z.string().regex(/^[A-Z]\d{2}(\.\d)?$/).optional(),
  sinonimos: z.array(z.string()).default([]),
})

// ---------------------------------------------------------------- caso

export type Condicao =
  | { acao: string; ate_minuto?: number }
  | { todas: Condicao[] }
  | { alguma: Condicao[] }
  | { nao: Condicao }

export const CondicaoSchema: z.ZodType<Condicao> = z.lazy(() =>
  z.union([
    z.strictObject({ acao, ate_minuto: z.number().int().positive().optional() }),
    z.strictObject({ todas: z.array(CondicaoSchema).min(2) }),
    z.strictObject({ alguma: z.array(CondicaoSchema).min(2) }),
    z.strictObject({ nao: CondicaoSchema }),
  ]),
)

export const SinaisSchema = z.strictObject({
  fc: z.number().int().min(0).max(300),
  pas: z.number().int().min(0).max(300),
  pad: z.number().int().min(0).max(200),
  fr: z.number().int().min(0).max(80),
  spo2: z.number().int().min(0).max(100),
  temp: z.number().min(25).max(44),
  ritmo: z.enum(RITMOS),
  dor: z.number().int().min(0).max(10),
  glasgow: z.number().int().min(3).max(15),
  glicemia: z.number().int().positive().optional(),
})
export type Sinais = z.infer<typeof SinaisSchema>

export const EventoSchema = z.strictObject({
  id: slug,
  quando: z.strictObject({
    /** Minuto do caso em que o evento acontece; com `apos`, minutos depois daquela ação. */
    minuto: z.number().int().nonnegative(),
    /** Ação que dispara o evento (ex.: resposta a um remédio). Sem ela, o minuto conta da chegada. */
    apos: acao.optional(),
    /** O evento NÃO acontece se esta condição já tiver sido cumprida. */
    a_menos_que: CondicaoSchema.optional(),
  }),
  sinais: SinaisSchema.partial().optional(),
  fala: z.strictObject({ personagem: z.string(), texto: z.string() }).optional(),
  /** A partir do evento, estas respostas, achados e resultados substituem os do caso. */
  anamnese: z.record(idIntencao, z.string().min(1)).optional(),
  exame_fisico: z.record(idManobra, z.string().min(1)).optional(),
  exames: z.record(slug, z.string().min(1)).optional(),
})
export type Evento = z.infer<typeof EventoSchema>

export const ItemRubricaSchema = z.strictObject({
  id: slug,
  tipo: z.enum(['obrigatorio', 'desejavel', 'desnecessario', 'erro-critico']),
  categoria: z.enum(['impressao', 'anamnese', 'exame-fisico', 'exames', 'diagnostico', 'conduta', 'tempo', 'seguranca', 'comunicacao']),
  peso: z.number().int().min(0).max(100),
  condicao: CondicaoSchema,
  /** O que o preceptor diz no debriefing sobre este item. */
  feedback: z.string().min(10),
  /** id de uma entrada em `referencias` deste caso. */
  ref: z.string(),
  /** Nome curto do item na linha do tempo do debriefing (ex.: "Porta-ECG"); use em itens com prazo. */
  marco: z.string().optional(),
  /** Dica da preceptora no nível acadêmico; sem ela, usa uma dica genérica da categoria. */
  dica: z.string().optional(),
})
export type ItemRubrica = z.infer<typeof ItemRubricaSchema>

/** Um passo do caminho ideal: ação simples, ação com detalhes (dose, achados) ou espera. */
export const PassoIdealSchema = z.union([
  acao,
  z.strictObject({
    acao,
    dose: z.number().positive().optional(),
    unidade: z.enum(UNIDADES_DOSE).optional(),
    via: z.enum(VIAS).optional(),
    achados: z.array(z.string()).optional(),
    nota: z.string().optional(),
  }),
  z.strictObject({ aguardar: z.number().positive(), nota: z.string().optional() }),
])
export type PassoIdeal = z.infer<typeof PassoIdealSchema>

export const CasoSchema = z.strictObject({
  id: slug,
  versao: z.number().int().positive(),
  titulo: z.string().min(1),
  cenario,
  niveis: z.array(z.enum(NIVEIS)).min(1),
  status: z.enum(['exemplo', 'rascunho', 'revisao', 'aprovado']),
  revisao: z
    .strictObject({ revisor: z.string(), data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), notas: z.string().optional() })
    .optional(),
  /** O que o usuário sabe do serviço antes de começar (recursos, distâncias, regulação). Aparece no início e na hora de decidir. */
  contexto: z.string().min(20),
  objetivos: z.array(z.string().min(5)).min(1),
  referencias: z
    .array(
      z.strictObject({
        id: slug,
        documento: z.string().min(3),
        ano: z.number().int().min(1990).max(2100),
        secao: z.string().optional(),
        url: z.url().optional(),
      }),
    )
    .min(1),
  paciente: z.strictObject({
    nome: z.string().min(1),
    idade: z.number().int().min(0).max(120),
    sexo: z.enum(['F', 'M']),
    ocupacao: z.string().optional(),
    /** Usado para conferir doses por peso (mg/kg) e faixas de peso. */
    peso_kg: z.number().positive().max(300).optional(),
    personalidade: z.array(z.string()).default([]),
    avatar: z.string().min(1),
  }),
  impressao_inicial: z.strictObject({
    esperada: z.enum(IMPRESSOES),
    fala_abertura: z.string().min(1),
    /** Achados visíveis no primeiro contato que o usuário deveria notar. */
    achados: z.array(z.string()).min(1),
    /** Opções erradas oferecidas junto, para não entregar a resposta. */
    distratores: z.array(z.string()).default([]),
  }),
  anamnese: z.strictObject({
    respostas: z.record(idIntencao, z.string().min(1)),
  }),
  exame_fisico: z.record(idManobra, z.string().min(1)).default({}),
  exames: z.record(slug, z.strictObject({ resultado: z.string().min(1), tempo_min: z.number().int().nonnegative().optional() })).default({}),
  estado_inicial: SinaisSchema,
  eventos: z.array(EventoSchema).default([]),
  diagnostico: z.strictObject({ principal: slug, diferenciais: z.array(slug).default([]) }),
  rubrica: z.array(ItemRubricaSchema).min(1),
  /** Sequência que tira 100: o jogador robô joga e o debriefing mostra. Obrigatório fora dos exemplos. */
  caminho_ideal: z.array(PassoIdealSchema).optional(),
  /** 2 a 4 frases "para levar para casa" no debriefing. Obrigatório fora dos exemplos. */
  pontos_chave: z.array(z.string().min(10)).max(5).optional(),
  /** Nomes da equipe que fala com o usuário. */
  equipe: z.strictObject({ enfermagem: z.string() }).optional(),
})
export type Caso = z.infer<typeof CasoSchema>
