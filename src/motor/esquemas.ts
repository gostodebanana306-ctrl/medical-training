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
  'seguimento-ubs',
] as const

export type Destino = (typeof DESTINOS)[number]
export const NOME_DESTINO: Record<Destino, string> = {
  alta: 'Alta',
  'alta-com-retorno': 'Alta com retorno',
  observacao: 'Observação na unidade',
  internacao: 'Internação',
  uti: 'UTI',
  transferencia: 'Transferência (regulação)',
  hemodinamica: 'Hemodinâmica',
  'centro-cirurgico': 'Centro cirúrgico',
  'encaminhamento-especialidade': 'Encaminhar ao especialista',
  'seguimento-ubs': 'Seguimento na UBS',
}

/** Tipos de ação que o usuário pode fazer; cada ação é escrita "tipo:alvo". */
export const TIPOS_ACAO = [
  'perguntar', // alvo: id da ontologia de anamnese
  'examinar', // alvo: id do catálogo de exame físico
  'pedir-exame', // alvo: id do catálogo de exames
  'prescrever', // alvo: id do catálogo de medicamentos (ordem à equipe, feita na unidade)
  'receitar', // alvo: id do catálogo de medicamentos (receita para casa: vale na hora)
  'reavaliar', // alvo: "paciente" (sinais e achados de agora)
  'procedimento', // alvo: id do catálogo de procedimentos
  'diagnostico', // alvo: id do catálogo de diagnósticos
  'destino', // alvo: um dos DESTINOS
  'impressao', // alvo: uma das IMPRESSOES
  'orientar', // alvo: id do catálogo de orientações (medidas não medicamentosas, sinais de alarme)
  'falar', // alvo: "momento.opcao" — escolha de fala num momento de comunicação do caso
  'agendar', // alvo: id da próxima consulta do caso (encerra a atual e pula para o retorno)
  'escore', // alvo: id do catálogo de escores (o usuário preenche os itens; o motor confere)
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

export const UNIDADES_DOSE = ['mg', 'mcg', 'g', 'UI', 'mL', 'mL/kg', 'mg/kg', 'mcg/kg', 'mcg/min', 'mcg/kg/min', 'jatos', 'inalacoes', 'gotas'] as const
export const VIAS = ['vo', 'sl', 'iv', 'im', 'sc', 'inalatoria', 'nasal', 'retal', 'topica'] as const
/** Frequências de uma receita para casa. */
export const FREQUENCIAS = ['1x-dia', '2x-dia', '3x-dia', '4x-dia', '6x-dia', 'se-necessario', 'dose-unica'] as const
export type Frequencia = (typeof FREQUENCIAS)[number]
/** Tomadas por dia de cada frequência (para conferir a dose diária); "se necessário" não tem dose diária fixa. */
export const TOMADAS_DIA: Record<Frequencia, number | undefined> = {
  '1x-dia': 1,
  '2x-dia': 2,
  '3x-dia': 3,
  '4x-dia': 4,
  '6x-dia': 6,
  'se-necessario': undefined,
  'dose-unica': 1,
}

export const CLASSES_MEDICAMENTO = ['analgesia', 'antitromboticos', 'cardiovascular', 'respiratorio', 'corticoides', 'antimicrobianos', 'solucoes', 'vasoativos', 'outros'] as const

export const MedicamentoSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  sinonimos: z.array(z.string()).default([]),
  vias: z.array(z.enum(VIAS)).min(1),
  /** Como o remédio existe na unidade (ex.: "Comprimido 100 mg"); aparece na hora de prescrever. */
  apresentacoes: z.array(z.string()).default([]),
  /** Grupo para os filtros da folha de prescrição. */
  classe: z.enum(CLASSES_MEDICAMENTO).default('outros'),
  /** Infusão contínua (ex.: noradrenalina): prescrever de novo ajusta a dose da que já está correndo. */
  infusao: z.boolean().default(false),
  /** Unidade sugerida no formulário quando o catálogo ainda não tem faixa de dose (ex.: mL para soros). */
  unidade_padrao: z.enum(UNIDADES_DOSE).optional(),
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
        /** Receita para casa: frequências aceitas e faixa da dose diária (dose × tomadas). */
        frequencias: z.array(z.enum(FREQUENCIAS)).optional(),
        diaria_min: z.number().positive().optional(),
        diaria_max: z.number().positive().optional(),
        /** Remédio de uso contínuo: receita com duração em dias fica fora do esperado. */
        uso_continuo: z.boolean().optional(),
        /** Receita por tempo definido (ex.: corticoide 5 a 7 dias): duração aceita, em dias. */
        dias_min: z.number().int().positive().optional(),
        dias_max: z.number().int().positive().optional(),
        /** A faixa só vale em casos que declaram este contexto (ex.: clopidogrel 300 mg com fibrinólise, 600 mg na ICP primária). */
        contexto: slug.optional(),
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

/** Escore ou escala que o usuário preenche item a item (HEART, CURB-65, NIHSS...). */
export const EscoreSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  /** Para que serve, em uma frase (aparece no topo do formulário). */
  descricao: z.string().min(1),
  /** `soma`: os pontos somam e o total cai numa faixa (HEART). `classificacao`: o resultado é a faixa, sem total (grupos da dengue). */
  tipo: z.enum(['soma', 'classificacao']).default('soma'),
  itens: z
    .array(
      z.strictObject({
        id: slug,
        rotulo: z.string().min(1),
        /** Explicação curta do item (critérios). */
        ajuda: z.string().optional(),
        opcoes: z.array(z.strictObject({ rotulo: z.string().min(1), pontos: z.number().int() })).min(2),
      }),
    )
    .min(1),
  /** Interpretação do total (faixas sem buracos nem sobreposição). */
  faixas: z.array(z.strictObject({ min: z.number().int(), max: z.number().int(), rotulo: z.string(), conduta: z.string().optional() })).min(1),
  fonte: z.string().min(1),
  disponivel: z.strictObject({ ubs: z.boolean(), upa: z.boolean(), 'sala-vermelha': z.boolean() }),
})
export type Escore = z.infer<typeof EscoreSchema>

/** Orientações ao paciente (medidas não medicamentosas, sinais de alarme): o que o médico fala, resumido. */
export const OrientacaoSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  fala: z.string().min(10),
  sinonimos: z.array(z.string()).default([]),
})
export type Orientacao = z.infer<typeof OrientacaoSchema>

export const DiagnosticoSchema = z.strictObject({
  id: slug,
  nome: z.string().min(1),
  cid10: z.string().regex(/^[A-Z]\d{2}(\.\d)?$/).optional(),
  sinonimos: z.array(z.string()).default([]),
})

// ---------------------------------------------------------------- caso

/** Faixa de dose de uma prescrição (ex.: noradrenalina de pelo menos 0,1 mcg/kg/min). Converte total ↔ por kg pelo peso. */
export const FaixaDoseFiltroSchema = z
  .strictObject({ min: z.number().nonnegative().optional(), max: z.number().positive().optional(), unidade: z.enum(UNIDADES_DOSE) })
  .refine((f) => f.min !== undefined || f.max !== undefined, 'faixa_dose precisa de min ou max')
export type FaixaDoseFiltro = z.infer<typeof FaixaDoseFiltroSchema>

export type Condicao =
  | {
      acao: string
      /** Prazo: depois dele o item vale metade. */
      ate_minuto?: number
      /** Prazo em consultas: feito numa consulta posterior a esta, vale metade. */
      ate_consulta?: string
      /** Só conta se feito nesta consulta. */
      consulta?: string
      /** Precisa ter sido feito pelo menos esta quantidade de vezes (ex.: 3 doses de broncodilatador). */
      vezes?: number
      /** Só conta se feito depois desta outra ação (ex.: reavaliar depois do broncodilatador). */
      depois_de?: string
      /** Com `depois_de`: pelo menos estes minutos depois da última vez que a outra ação aconteceu antes (ex.: alta 60 min depois da última dose). */
      espera_min?: number
      /** Escores: só conta se o preenchimento bateu com o esperado pelo caso em todos os itens. */
      correto?: true
      /** Prescrições: só conta se a dose ficou nesta faixa (ex.: titular a noradrenalina). */
      faixa_dose?: FaixaDoseFiltro
      /** Prescrições: a soma das doses (dentro do prazo) chega a este mínimo (ex.: 30 mL/kg de cristaloide em etapas). */
      dose_total?: { min: number; unidade: (typeof UNIDADES_DOSE)[number] }
    }
  | { todas: Condicao[] }
  | { alguma: Condicao[] }
  | { nao: Condicao }

export const CondicaoSchema: z.ZodType<Condicao> = z.lazy(() =>
  z.union([
    z.strictObject({
      acao,
      ate_minuto: z.number().int().positive().optional(),
      ate_consulta: slug.optional(),
      consulta: slug.optional(),
      vezes: z.number().int().min(2).max(20).optional(),
      depois_de: acao.optional(),
      espera_min: z.number().positive().optional(),
      correto: z.literal(true).optional(),
      faixa_dose: FaixaDoseFiltroSchema.optional(),
      dose_total: z.strictObject({ min: z.number().positive(), unidade: z.enum(UNIDADES_DOSE) }).optional(),
    }),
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

/**
 * Quando algo do caso acontece (evento ou momento de fala).
 * O minuto conta do início da consulta (`consulta`, padrão: a primeira); com
 * `apos`, conta daquela ação (se ela foi numa consulta anterior, vale o início desta).
 */
export const GatilhoSchema = z.strictObject({
  minuto: z.number().int().nonnegative(),
  /** Ação que dispara (ex.: resposta a um remédio). */
  apos: acao.optional(),
  /** Com `apos`: conta a partir da n-ésima vez que a ação aconteceu (doses repetidas). Padrão: 1. */
  dose: z.number().int().min(1).max(20).optional(),
  /** Com `apos`: só contam as vezes em que a dose ficou nesta faixa (resposta a uma infusão titulada). */
  faixa_dose: FaixaDoseFiltroSchema.optional(),
  /** Só acontece se esta condição estiver cumprida na hora. */
  se: CondicaoSchema.optional(),
  /** NÃO acontece se esta condição já tiver sido cumprida. */
  a_menos_que: CondicaoSchema.optional(),
  /** Consulta em que acontece (casos com retorno). */
  consulta: slug.optional(),
})
export type Gatilho = z.infer<typeof GatilhoSchema>

export const EventoSchema = z.strictObject({
  id: slug,
  quando: GatilhoSchema,
  sinais: SinaisSchema.partial().optional(),
  /** Os sinais mudam aos poucos, ao longo destes minutos, em vez de pular para o valor novo. */
  ao_longo_de: z.number().int().positive().max(240).optional(),
  fala: z.strictObject({ personagem: z.string(), texto: z.string() }).optional(),
  /** A partir do evento, estas respostas, achados e resultados substituem os do caso. */
  anamnese: z.record(idIntencao, z.string().min(1)).optional(),
  exame_fisico: z.record(idManobra, z.string().min(1)).optional(),
  exames: z.record(slug, z.string().min(1)).optional(),
})
export type Evento = z.infer<typeof EventoSchema>

/**
 * Momento de comunicação: o paciente diz algo e o usuário escolhe como responder.
 * Cada momento vale `peso` pontos em "comunicação", multiplicados pela `nota` da opção.
 */
export const MomentoFalaSchema = z.strictObject({
  id: slug,
  quando: GatilhoSchema,
  personagem: z.string().default('paciente'),
  texto: z.string().min(5),
  peso: z.number().int().min(1).max(20),
  ref: z.string(),
  opcoes: z
    .array(
      z.strictObject({
        id: slug,
        /** O que o médico diz. */
        texto: z.string().min(5),
        /** Como o paciente reage. */
        resposta: z.string().min(2),
        /** 0 a 1: fração do peso que esta resposta vale. */
        nota: z.number().min(0).max(1),
        /** Comentário da preceptora no debriefing. */
        feedback: z.string().min(10),
      }),
    )
    .min(2)
    .max(4),
})
export type MomentoFala = z.infer<typeof MomentoFalaSchema>

/** Consulta de um caso com retorno. A primeira tem dias = 0; as outras, dias depois da anterior. */
export const ConsultaSchema = z.strictObject({
  id: slug,
  rotulo: z.string().min(1),
  dias: z.number().int().nonnegative(),
  /** Primeira fala do paciente ao entrar (nas consultas depois da primeira). */
  fala_abertura: z.string().optional(),
  /** Anotações da triagem de enfermagem que aparecem na ficha (ex.: "PA 162/100 mmHg (1 medida, ao chegar)"). */
  triagem: z.array(z.string()).default([]),
})
export type Consulta = z.infer<typeof ConsultaSchema>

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
    frequencia: z.enum(FREQUENCIAS).optional(),
    /** Dias de tratamento, ou "continuo". */
    duracao: z.union([z.number().int().positive(), z.literal('continuo')]).optional(),
    achados: z.array(z.string()).optional(),
    /** Escore: pontos escolhidos em cada item. */
    escore: z.record(slug, z.number().int()).optional(),
    nota: z.string().optional(),
  }),
  z.strictObject({ aguardar: z.number().positive(), nota: z.string().optional() }),
])
export type PassoIdeal = z.infer<typeof PassoIdealSchema>

export const CasoSchema = z.strictObject({
  id: slug,
  versao: z.number().int().positive(),
  titulo: z.string().min(1),
  /** Rótulo curto da área (aparece no cartão da tela inicial). */
  tema: z.string().min(2).max(30).optional(),
  dificuldade: z.enum(['basico', 'intermediario', 'avancado']).optional(),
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
  exames: z
    .record(
      slug,
      z.strictObject({
        resultado: z.string().min(1),
        tempo_min: z.number().int().nonnegative().optional(),
        /** Traçado real mostrado com o laudo (arquivo em /conteudo/tracados, sem a extensão). */
        tracado: slug.optional(),
      }),
    )
    .default({}),
  estado_inicial: SinaisSchema,
  /** Tempo máximo de cada consulta (padrão 90 min); casos com observação longa (UPA) precisam de mais. */
  duracao_max_min: z.number().int().min(30).max(480).optional(),
  /** Manobras mostradas na ação "Reavaliar", além dos sinais vitais. */
  reavaliacao: z.array(idManobra).default([]),
  /** Escores do caso: pontos aceitos em cada item (mais de um valor quando o item é discutível). */
  escores: z.record(slug, z.strictObject({ itens: z.record(slug, z.array(z.number().int()).min(1)) })).default({}),
  /** Contextos que escolhem as faixas de dose do catálogo (campo `contexto` da faixa). */
  contextos_dose: z.array(slug).default([]),
  eventos: z.array(EventoSchema).default([]),
  /** Casos com retorno: a lista de consultas, na ordem (mínimo 2). */
  consultas: z.array(ConsultaSchema).min(2).optional(),
  /** Como o paciente reage a cada orientação (id do catálogo → fala); sem ela, uma resposta genérica. */
  orientacoes: z.record(slug, z.string().min(2)).default({}),
  /** Momentos de comunicação com escolha de fala. */
  falas: z.array(MomentoFalaSchema).default([]),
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
