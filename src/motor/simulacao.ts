/**
 * Motor da simulação: relógio, ações do usuário, ordens à equipe, eventos do
 * caso, momentos de fala, consultas de retorno e estado do paciente.
 *
 * Tudo é função pura sobre um `Estado` imutável: a mesma sequência de ações
 * sempre dá o mesmo resultado. É isso que permite testar cada caso com um
 * "jogador robô" e reproduzir uma partida no debriefing.
 *
 * Dois tempos convivem:
 * - o tempo do **médico** (perguntar, examinar) faz o relógio andar;
 * - as **ordens** (procedimentos, remédios) são executadas pela equipe em
 *   paralelo e só contam quando terminam.
 *
 * Casos com retorno (UBS) têm várias **consultas**. O relógio é um só, em
 * minutos desde o início do caso: a consulta k começa em
 * 1440 × (soma dos `dias` até ela). Assim a ordem dos registros continua
 * valendo entre consultas e o início de cada uma não depende do jogador.
 */
import type { Caso, Condicao, Destino, FaixaDoseFiltro, Gatilho, ItemRubrica, MomentoFala, Nivel, Sinais, TipoAcao } from './esquemas'
import { NOME_DESTINO } from './esquemas'
import type { Conteudo } from './validar'
import { conferirDose, converterDose, nomeUnidade, NOME_FREQUENCIA, siglaVia, type ConferenciaDose, type Prescricao } from './doses'

// ---------------------------------------------------------------- tipos

export type Detalhe = {
  /** Prescrição: dose, unidade e via informadas pelo usuário (e, na receita, frequência e duração). */
  prescricao?: Prescricao
  /** Impressão inicial: achados que o usuário marcou. */
  achados?: string[]
  /** Pergunta como o usuário escreveu/falou (aparece na conversa). */
  pergunta?: string
  /** Escore: pontos escolhidos em cada item. */
  escore?: Record<string, number>
}

/** Conferência de um escore preenchido contra o esperado pelo caso. */
export type ConferenciaEscore = {
  total: number
  faixa?: string
  /** `undefined` quando o caso não define o esperado (não pontua). */
  certo?: boolean
  itens: { id: string; dado: number; aceitos?: number[] }[]
}

/** Algo que **aconteceu** no atendimento. Rubrica e eventos olham só para os registros. */
export type Registro = {
  acao: string
  /** Minuto do caso em que a ação aconteceu (para ordens: quando a equipe terminou). */
  minuto: number
  /** Para ordens: quando o médico pediu. */
  pedidaEm?: number
  detalhe?: Detalhe
  conferencia?: ConferenciaDose
  conferenciaEscore?: ConferenciaEscore
  /** Para perguntas: o que o paciente respondeu. */
  resposta?: string
}

/** Ordem dada à equipe e ainda não concluída. */
export type Ordem = {
  acao: string
  detalhe?: Detalhe
  conferencia?: ConferenciaDose
  pedidaEm: number
  /** undefined = aguardando acesso venoso. */
  executaEm?: number
}

export type Mensagem = {
  minuto: number
  /** 'medico' = o usuário; 'paciente'; 'sistema' (avisos do jogo); 'preceptora'; ou o nome de outro personagem (ex.: "Enf. Carla"). */
  de: string
  texto: string
  /** Divisória entre consultas ("Retorno — 28 dias depois"). */
  separador?: boolean
}

export type ExamePedido = { id: string; pedidoEm: number; prontoEm: number; avisado: boolean; resultado: string }

export type Estado = {
  casoId: string
  nivel: Nivel
  minuto: number
  /** Índice da consulta atual (0 em casos de atendimento único). */
  consulta: number
  /** Minutos gastos em cada consulta já encerrada. */
  duracoes: number[]
  sinais: Sinais
  /** Sinais mudando aos poucos (o valor de agora já está em `sinais`). */
  tendencias: Tendencia[]
  registros: Registro[]
  ordens: Ordem[]
  /** Eventos já processados (acontecidos ou evitados). */
  eventosOcorridos: string[]
  /** Eventos que de fato aconteceram, na ordem. */
  eventosAplicados: string[]
  /** Momentos de fala já disparados (respondidos ou não). */
  momentosOcorridos: string[]
  /** Momentos de fala esperando a resposta do usuário. */
  falasPendentes: string[]
  exames: ExamePedido[]
  conversa: Mensagem[]
  dicasUsadas: number
  encerrado: boolean
  motivoFim?: 'destino' | 'tempo'
}

/** Um sinal vital indo aos poucos de um valor a outro (evento com `ao_longo_de`). */
export type Tendencia = { sinal: SinalNumerico; de: number; para: number; inicio: number; fim: number }
type SinalNumerico = Exclude<keyof Sinais, 'ritmo'>

export type Contexto = { caso: Caso; conteudo: Conteudo }

export type Resultado = { estado: Estado; resposta: string; recusada?: boolean }

// ---------------------------------------------------------------- tempo

/** Tempo do médico (min) gasto em cada tipo de ação. */
export const CUSTO_MIN: Record<TipoAcao, number> = {
  impressao: 0.5,
  perguntar: 0.5,
  examinar: 1,
  'pedir-exame': 0.25,
  prescrever: 0.25,
  receitar: 0.25,
  reavaliar: 1,
  procedimento: 0.25,
  diagnostico: 0,
  destino: 0,
  orientar: 1,
  falar: 0.5,
  agendar: 0,
  escore: 1,
}

/** Quanto a equipe leva para executar cada procedimento (min). */
export const DURACAO_PROCEDIMENTO: Record<string, number> = { monitorizacao: 1, oxigenio: 1, 'acesso-venoso': 3, regulacao: 5 }
const DURACAO_PROCEDIMENTO_PADRAO = 2
/** Preparar e administrar um remédio (min). */
export const DURACAO_ADMINISTRACAO = 1

/** Depois deste tempo (em cada consulta) o caso termina sozinho, salvo se o caso definir outro. */
export const DURACAO_MAX_MIN = 90

export function duracaoMaxima(caso: Caso): number {
  return caso.duracao_max_min ?? DURACAO_MAX_MIN
}
export const MAX_DICAS = 3
export const MINUTOS_POR_DIA = 1440

/** Quantos segundos simulados passam a cada segundo real, por nível (0 = por turnos). */
export const VELOCIDADE_RELOGIO: Record<Nivel, number> = { academico: 0, padrao: 6, plantao: 10 }

export function formatarMinuto(m: number): string {
  const total = Math.round(m * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

// ---------------------------------------------------------------- consultas

export type ConsultaNoTempo = { id: string; rotulo: string; dias: number; inicio: number; fim: number }

/** Consultas do caso com o minuto de início de cada uma (casos sem retorno têm uma só). */
export function consultasDo(caso: Caso): ConsultaNoTempo[] {
  if (!caso.consultas) return [{ id: 'atendimento', rotulo: 'Atendimento', dias: 0, inicio: 0, fim: Infinity }]
  let inicio = 0
  const lista = caso.consultas.map((c) => {
    inicio += c.dias * MINUTOS_POR_DIA
    return { id: c.id, rotulo: c.rotulo, dias: c.dias, inicio, fim: Infinity }
  })
  for (let i = 0; i < lista.length - 1; i++) lista[i].fim = lista[i + 1].inicio
  return lista
}

/** Índice da consulta em que caiu um minuto do caso. */
export function consultaNoMinuto(caso: Caso, minuto: number): number {
  const lista = consultasDo(caso)
  let k = 0
  for (let i = 0; i < lista.length; i++) if (minuto >= lista[i].inicio - 1e-9) k = i
  return k
}

/** Hora do relógio da consulta (00:00 no início de cada consulta). */
export function relogio(caso: Caso, minuto: number): string {
  return formatarMinuto(minuto - consultasDo(caso)[consultaNoMinuto(caso, minuto)].inicio)
}

/** "Retorno · 00:05" em casos com retorno; só a hora nos outros. */
export function momentoNoCaso(caso: Caso, minuto: number): string {
  if (!caso.consultas) return formatarMinuto(minuto)
  return `${consultasDo(caso)[consultaNoMinuto(caso, minuto)].rotulo} · ${relogio(caso, minuto)}`
}

export function inicioDaConsulta(estado: Estado, ctx: Contexto): number {
  return consultasDo(ctx.caso)[estado.consulta].inicio
}

export function ultimaConsulta(estado: Estado, ctx: Contexto): boolean {
  return estado.consulta === consultasDo(ctx.caso).length - 1
}

/** Tempo total de atendimento (soma das consultas), em minutos. */
export function duracaoTotal(estado: Estado, ctx: Contexto): number {
  return estado.duracoes.reduce((s, d) => s + d, 0) + (estado.minuto - inicioDaConsulta(estado, ctx))
}

// ---------------------------------------------------------------- condições

export type OpcoesCumpre = {
  ignorarPrazo?: boolean
  ateMinuto?: number
  /** Consultas do caso (para `consulta` e `ate_consulta`); sem elas, esses filtros são ignorados. */
  consultas?: ConsultaNoTempo[]
  /** Peso do paciente (para `faixa_dose` entre unidades com e sem kg). */
  peso_kg?: number
}

/** A dose deste registro de prescrição cai na faixa? Sem dose ou sem conversão possível, não cai. */
export function naFaixaDose(r: Registro, f: FaixaDoseFiltro | undefined, peso_kg?: number): boolean {
  if (!f) return true
  const rx = r.detalhe?.prescricao
  if (!rx) return false
  const d = converterDose(rx.dose, rx.unidade, f.unidade, peso_kg)
  if (d === undefined) return false
  return (f.min === undefined || d >= f.min - 1e-9) && (f.max === undefined || d <= f.max + 1e-9)
}

/** Uma condição é cumprida pelos registros feitos até `ateMinuto` (inclusive). */
export function cumpre(c: Condicao, registros: Registro[], opcoes: OpcoesCumpre = {}): boolean {
  if ('acao' in c) {
    let limite = Math.min(opcoes.ignorarPrazo ? Infinity : (c.ate_minuto ?? Infinity), opcoes.ateMinuto ?? Infinity)
    let piso = -Infinity
    const k = (id: string) => opcoes.consultas?.find((x) => x.id === id)
    if (c.ate_consulta && !opcoes.ignorarPrazo) {
      const fim = k(c.ate_consulta)?.fim
      if (fim !== undefined) limite = Math.min(limite, fim - 1e-6)
    }
    if (c.consulta) {
      const faixa = k(c.consulta)
      if (faixa) {
        piso = faixa.inicio
        limite = Math.min(limite, faixa.fim - 1e-6)
      }
    }
    const valeDepois = (r: Registro) => {
      if (!c.depois_de) return true
      // a última vez que a outra ação aconteceu antes desta
      const antes = registros.filter((x) => x.acao === c.depois_de && x.minuto < r.minuto - 1e-9).map((x) => x.minuto)
      if (!antes.length) return false
      return r.minuto >= Math.max(...antes) + (c.espera_min ?? 0) - 1e-9
    }
    const certo = (r: Registro) => !c.correto || r.conferenciaEscore?.certo === true
    const validas = registros.filter(
      (r) =>
        r.acao === c.acao &&
        r.minuto >= piso - 1e-9 &&
        r.minuto <= limite + 1e-9 &&
        valeDepois(r) &&
        certo(r) &&
        naFaixaDose(r, c.faixa_dose, opcoes.peso_kg),
    )
    if (c.dose_total) {
      const alvo = c.dose_total
      const soma = validas.reduce((t, r) => {
        const rx = r.detalhe?.prescricao
        return t + (rx ? (converterDose(rx.dose, rx.unidade, alvo.unidade, opcoes.peso_kg) ?? 0) : 0)
      }, 0)
      if (soma < alvo.min - 1e-9) return false
    }
    return validas.length >= (c.vezes ?? 1)
  }
  if ('todas' in c) return c.todas.every((x) => cumpre(x, registros, opcoes))
  if ('alguma' in c) return c.alguma.some((x) => cumpre(x, registros, opcoes))
  return !cumpre(c.nao, registros, opcoes)
}

/** `cumpre` já com as consultas do caso. */
export function cumpreNoCaso(c: Condicao, registros: Registro[], caso: Caso, opcoes: Omit<OpcoesCumpre, 'consultas'> = {}): boolean {
  return cumpre(c, registros, { ...opcoes, consultas: consultasDo(caso), peso_kg: caso.paciente.peso_kg })
}

/** Soma o escore, acha a faixa e compara com o esperado pelo caso. `undefined` se faltar item ou um valor não existir. */
export function conferirEscore(
  escore: Conteudo['escores'][number],
  dados: Record<string, number> | undefined,
  esperado?: Record<string, number[]>,
): ConferenciaEscore | undefined {
  if (!dados) return undefined
  const itens: ConferenciaEscore['itens'] = []
  for (const item of escore.itens) {
    const dado = dados[item.id]
    if (dado === undefined || !item.opcoes.some((o) => o.pontos === dado)) return undefined
    itens.push({ id: item.id, dado, aceitos: esperado?.[item.id] })
  }
  const total = itens.reduce((t, i) => t + i.dado, 0)
  const faixa = escore.faixas.find((f) => total >= f.min && total <= f.max)?.rotulo
  const certo = esperado ? itens.every((i) => !i.aceitos || i.aceitos.includes(i.dado)) : undefined
  return { total, faixa, certo, itens }
}

// ---------------------------------------------------------------- início

export function iniciar(caso: Caso, nivel: Nivel = 'academico'): Estado {
  return {
    casoId: caso.id,
    nivel,
    minuto: 0,
    consulta: 0,
    duracoes: [],
    sinais: { ...caso.estado_inicial },
    tendencias: [],
    registros: [],
    ordens: [],
    eventosOcorridos: [],
    eventosAplicados: [],
    momentosOcorridos: [],
    falasPendentes: [],
    exames: [],
    conversa: [{ minuto: 0, de: 'paciente', texto: caso.impressao_inicial.fala_abertura }],
    dicasUsadas: 0,
    encerrado: false,
  }
}

// ---------------------------------------------------------------- consultas ao conteúdo

export function separar(acao: string): [TipoAcao, string] {
  const i = acao.indexOf(':')
  return [acao.slice(0, i) as TipoAcao, acao.slice(i + 1)]
}

/** Momento de fala e opção de uma ação "falar:momento.opcao". */
export function opcaoDeFala(acao: string, caso: Caso): { momento?: MomentoFala; opcao?: MomentoFala['opcoes'][number] } {
  const [idMomento, idOpcao] = separar(acao)[1].split('.')
  const momento = caso.falas.find((f) => f.id === idMomento)
  return { momento, opcao: momento?.opcoes.find((o) => o.id === idOpcao) }
}

export function nomeDoAlvo(acao: string, ctx: Contexto): string {
  const [tipo, alvo] = separar(acao)
  const { conteudo } = ctx
  const achar = <T extends { id: string }>(lista: T[]) => lista.find((x) => x.id === alvo)
  switch (tipo) {
    case 'perguntar':
      return achar(conteudo.ontologia)?.rotulo ?? alvo
    case 'examinar':
      return achar(conteudo.exameFisico)?.nome ?? alvo
    case 'pedir-exame':
      return achar(conteudo.exames)?.nome ?? alvo
    case 'prescrever':
    case 'receitar':
      return achar(conteudo.medicamentos)?.nome ?? alvo
    case 'reavaliar':
      return 'Reavaliação'
    case 'escore':
      return achar(conteudo.escores)?.nome ?? alvo
    case 'procedimento':
      return achar(conteudo.procedimentos)?.nome ?? alvo
    case 'diagnostico':
      return achar(conteudo.diagnosticos)?.nome ?? alvo
    case 'orientar':
      return achar(conteudo.orientacoes)?.nome ?? alvo
    case 'destino':
      return NOME_DESTINO[alvo as Destino] ?? alvo
    case 'agendar':
      return ctx.caso.consultas?.find((c) => c.id === alvo)?.rotulo ?? alvo
    case 'falar':
      return opcaoDeFala(acao, ctx.caso).opcao?.texto ?? alvo
    default:
      return alvo
  }
}

export function nomeEnfermagem(ctx: Contexto): string {
  return ctx.caso.equipe?.enfermagem ?? 'Enfermagem'
}

/** "9 pontos (alto risco)" num escore que soma; "Grupo C" numa classificação. */
export function resumoEscore(escore: Pick<Conteudo['escores'][number], 'tipo'>, conf: Pick<ConferenciaEscore, 'total' | 'faixa'>): string {
  if (escore.tipo === 'classificacao') return conf.faixa ?? String(conf.total)
  return `${conf.total} ${conf.total === 1 ? 'ponto' : 'pontos'}${conf.faixa ? ` (${conf.faixa})` : ''}`
}

/** Valor atual de uma resposta/achado/resultado: o último evento que o mudou, senão o do caso. */
function atual(estado: Estado, ctx: Contexto, bloco: 'anamnese' | 'exame_fisico' | 'exames', id: string): string | undefined {
  for (let i = estado.eventosAplicados.length - 1; i >= 0; i--) {
    const ev = ctx.caso.eventos.find((e) => e.id === estado.eventosAplicados[i])
    const v = ev?.[bloco]?.[id]
    if (v) return v
  }
  if (bloco === 'anamnese') return ctx.caso.anamnese.respostas[id]
  if (bloco === 'exame_fisico') return ctx.caso.exame_fisico[id]
  return ctx.caso.exames[id]?.resultado
}

/** O caso (ou um evento já ocorrido) tem fala própria para esta intenção da anamnese? */
export function temRespostaPropria(estado: Estado, ctx: Contexto, id: string): boolean {
  return atual(estado, ctx, 'anamnese', id) !== undefined
}

/** Resultado de um exame já pronto, ou undefined se ainda não saiu. */
export function resultadoExame(estado: Estado, id: string): string | undefined {
  const pedido = estado.exames.find((e) => e.id === id)
  if (!pedido || pedido.prontoEm > estado.minuto + 1e-9) return undefined
  return pedido.resultado
}

/** Infusões contínuas correndo agora: a dose é a da última prescrição; `desde` é a primeira. */
export function infusoesCorrendo(estado: Estado, ctx: Contexto): { id: string; nome: string; prescricao: Prescricao; desde: number }[] {
  return ctx.conteudo.medicamentos
    .filter((med) => med.infusao)
    .flatMap((med) => {
      const regs = estado.registros.filter((r) => r.acao === `prescrever:${med.id}` && r.detalhe?.prescricao)
      if (!regs.length) return []
      return [{ id: med.id, nome: med.nome, prescricao: regs[regs.length - 1].detalhe!.prescricao!, desde: regs[0].minuto }]
    })
}

/** O monitor só mostra os sinais em tempo real depois da monitorização. */
export function monitorizado(estado: Estado): boolean {
  return estado.registros.some((r) => r.acao === 'procedimento:monitorizacao')
}

/** Na UBS só existe receita para casa (`receitar`); nos outros cenários, prescrever na unidade e, na alta, receitar. */
export function prescreveReceita(ctx: Contexto): boolean {
  return ctx.caso.cenario === 'ubs'
}

/** Achados das manobras feitas na consulta atual, na ordem (para a ficha da UBS). */
export function achadosDaConsulta(estado: Estado, ctx: Contexto, ids: string[]): { id: string; nome: string; texto: string }[] {
  const inicio = inicioDaConsulta(estado, ctx)
  return ids.flatMap((id) => {
    if (!estado.registros.some((r) => r.acao === `examinar:${id}` && r.minuto >= inicio - 1e-9)) return []
    const manobra = ctx.conteudo.exameFisico.find((m) => m.id === id)
    if (!manobra) return []
    return [{ id, nome: manobra.nome, texto: atual(estado, ctx, 'exame_fisico', id) ?? manobra.achado_normal }]
  })
}

/** "Reavaliação: FR 24 irpm, SpO2 95% em ar ambiente, FC 110 bpm, PA 120/80 mmHg. Ausculta pulmonar: …" */
export function textoReavaliacao(estado: Estado, ctx: Contexto): string {
  const v = estado.sinais
  const o2 = feito(estado, 'procedimento:oxigenio') ? 'com O2' : 'em ar ambiente'
  const partes = [`Reavaliação: FR ${v.fr} irpm, SpO2 ${v.spo2}% ${o2}, FC ${v.fc} bpm, PA ${v.pas}/${v.pad} mmHg.`]
  for (const id of ctx.caso.reavaliacao) {
    const manobra = ctx.conteudo.exameFisico.find((x) => x.id === id)
    if (manobra) partes.push(`${manobra.nome}: ${atual(estado, ctx, 'exame_fisico', id) ?? manobra.achado_normal}`)
  }
  return partes.join(' ')
}

function feito(estado: Estado, acao: string): boolean {
  return estado.registros.some((r) => r.acao === acao)
}

function viaDaOrdem(acao: string, detalhe: Detalhe | undefined, ctx: Contexto): string | undefined {
  const med = ctx.conteudo.medicamentos.find((m) => m.id === separar(acao)[1])
  return detalhe?.prescricao?.via ?? med?.vias[0]
}

/** "Losartana 50 mg VO, 1x ao dia, uso contínuo" */
export function descreverReceita(nome: string, rx: Prescricao): string {
  const partes = [`${nome} ${rx.dose.toLocaleString('pt-BR')} ${nomeUnidade(rx.unidade)} ${siglaVia(rx.via)}`]
  if (rx.frequencia) partes.push(NOME_FREQUENCIA[rx.frequencia])
  if (rx.duracao !== undefined) partes.push(rx.duracao === 'continuo' ? 'uso contínuo' : `por ${rx.duracao} dias`)
  return partes.join(', ')
}

// ---------------------------------------------------------------- ações

function falar(estado: Estado, ...mensagens: Mensagem[]): Estado {
  return { ...estado, conversa: [...estado.conversa, ...mensagens] }
}

function recusar(estado: Estado, texto: string): Resultado {
  return { estado: falar(estado, { minuto: estado.minuto, de: 'sistema', texto }), resposta: texto, recusada: true }
}

function minusculaInicial(t: string): string {
  return `${t.charAt(0).toLowerCase()}${t.slice(1)}`
}

/**
 * Executa uma ação do usuário ("tipo:alvo"), avança o relógio pelo tempo do
 * médico e processa o que acontecer nesse intervalo (ordens concluídas,
 * eventos, momentos de fala, resultados de exame).
 */
export function agir(estado: Estado, acao: string, ctx: Contexto, detalhe?: Detalhe): Resultado {
  if (estado.encerrado) return { estado, resposta: 'O atendimento já foi encerrado.', recusada: true }
  const { caso, conteudo } = ctx
  const [tipo, alvo] = separar(acao)
  const m = estado.minuto
  const inicio = inicioDaConsulta(estado, ctx)
  const nome = nomeDoAlvo(acao, ctx)
  const enf = nomeEnfermagem(ctx)
  let resposta = ''
  let s = estado
  /** Registro imediato (ações do próprio médico). Ordens não registram agora. */
  let registro: Registro | undefined = { acao, minuto: m, detalhe }

  switch (tipo) {
    case 'impressao': {
      if (s.registros.some((r) => r.acao.startsWith('impressao:'))) return recusar(s, 'A impressão inicial já foi registrada.')
      resposta = 'Impressão inicial registrada.'
      break
    }
    case 'perguntar': {
      const intencao = conteudo.ontologia.find((i) => i.id === alvo)
      if (!intencao) return recusar(s, 'Pergunta desconhecida.')
      const texto = atual(s, ctx, 'anamnese', alvo) ?? intencao.resposta_padrao
      // "como eu falei" só vale dentro da mesma consulta
      const anterior = [...s.registros].reverse().find((r) => r.acao === acao && r.minuto >= inicio - 1e-9)
      resposta = anterior?.resposta === texto ? `Como eu falei, doutor: ${minusculaInicial(texto)}` : texto
      registro = { ...registro, resposta: texto }
      s = falar(s, { minuto: m, de: 'medico', texto: detalhe?.pergunta ?? intencao.rotulo }, { minuto: m, de: 'paciente', texto: resposta })
      break
    }
    case 'examinar': {
      const manobra = conteudo.exameFisico.find((x) => x.id === alvo)
      if (!manobra) return recusar(s, 'Manobra desconhecida.')
      resposta = atual(s, ctx, 'exame_fisico', alvo) ?? manobra.achado_normal
      s = falar(s, { minuto: m, de: 'sistema', texto: `${manobra.nome}: ${resposta}` })
      break
    }
    case 'pedir-exame': {
      const exame = conteudo.exames.find((x) => x.id === alvo)
      if (!exame) return recusar(s, 'Exame desconhecido.')
      if (!exame.disponivel[caso.cenario]) return recusar(s, `${exame.nome} não está disponível nesta unidade.`)
      if (s.exames.some((e) => e.id === alvo && e.prontoEm > m)) return recusar(s, `${exame.nome} já foi pedido e ainda não saiu.`)
      const tempo = caso.exames[alvo]?.tempo_min ?? exame.tempo_min[caso.cenario]
      const pedido: ExamePedido = {
        id: alvo,
        pedidoEm: m,
        prontoEm: m + CUSTO_MIN['pedir-exame'] + tempo,
        avisado: false,
        resultado: atual(s, ctx, 'exames', alvo) ?? exame.resultado_normal,
      }
      s = { ...s, exames: [...s.exames.filter((e) => e.id !== alvo), pedido] }
      resposta =
        tempo >= MINUTOS_POR_DIA
          ? ultimaConsulta(s, ctx)
            ? `${exame.nome} solicitado. O resultado fica para a próxima consulta.`
            : `${exame.nome} solicitado. O resultado chega até o retorno.`
          : `${exame.nome} solicitado. Resultado em cerca de ${tempo} min.`
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'prescrever': {
      const med = conteudo.medicamentos.find((x) => x.id === alvo)
      if (!med) return recusar(s, 'Medicamento desconhecido.')
      if (!med.disponivel[caso.cenario]) return recusar(s, `Não há ${med.nome} nesta unidade.`)
      if (prescreveReceita(ctx)) return recusar(s, 'Aqui não há medicação na unidade: faça uma receita.')
      const conferencia = detalhe?.prescricao ? conferirDose(med, detalhe.prescricao, { ...caso.paciente, contextos: caso.contextos_dose }) : undefined
      const precisaAcesso = viaDaOrdem(acao, detalhe, ctx) === 'iv' && !feito(s, 'procedimento:acesso-venoso')
      const acessoPendente = s.ordens.find((o) => o.acao === 'procedimento:acesso-venoso')
      let executaEm: number | undefined = m + CUSTO_MIN.prescrever + DURACAO_ADMINISTRACAO
      if (precisaAcesso) {
        executaEm = acessoPendente ? Math.max(acessoPendente.executaEm! + DURACAO_ADMINISTRACAO, executaEm) : undefined
        resposta = acessoPendente
          ? `Certo, doutor. Faço ${med.nome} assim que o acesso venoso estiver pronto.`
          : `Doutor, ele ainda não tem acesso venoso. Assim que tiver, eu faço ${med.nome}.`
      } else resposta = `Certo, doutor. Preparando ${med.nome}.`
      const correndo = med.infusao && (feito(s, acao) || s.ordens.some((o) => o.acao === acao))
      if (correndo && detalhe?.prescricao) {
        const rx = detalhe.prescricao
        resposta = `Certo, doutor. Ajustando ${med.nome.toLowerCase()} para ${rx.dose.toLocaleString('pt-BR')} ${nomeUnidade(rx.unidade)}.`
        executaEm = m + CUSTO_MIN.prescrever + DURACAO_ADMINISTRACAO
      }
      s = { ...s, ordens: [...s.ordens, { acao, detalhe, conferencia, pedidaEm: m, executaEm }] }
      s = falar(s, { minuto: m, de: enf, texto: resposta })
      registro = undefined
      break
    }
    case 'receitar': {
      // receita para casa: conta na hora, sem ordem à equipe (o remédio é da farmácia, não da unidade)
      const med = conteudo.medicamentos.find((x) => x.id === alvo)
      if (!med) return recusar(s, 'Medicamento desconhecido.')
      if (s.registros.some((r) => r.acao === acao && r.minuto >= inicio - 1e-9)) return recusar(s, `${med.nome} já está na receita.`)
      const conferencia = detalhe?.prescricao ? conferirDose(med, detalhe.prescricao, { ...caso.paciente, contextos: caso.contextos_dose }) : undefined
      resposta = `Receita: ${detalhe?.prescricao ? descreverReceita(med.nome, detalhe.prescricao) : med.nome}.`
      registro = { ...registro, conferencia }
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'escore': {
      const escore = conteudo.escores.find((x) => x.id === alvo)
      if (!escore) return recusar(s, 'Escore desconhecido.')
      const conf = conferirEscore(escore, detalhe?.escore, caso.escores[alvo]?.itens)
      if (!conf) return recusar(s, `Preencha todos os itens do ${escore.nome}.`)
      registro = { ...registro, conferenciaEscore: conf }
      resposta = `${escore.nome}: ${resumoEscore(escore, conf)}.`
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'reavaliar': {
      resposta = textoReavaliacao(s, ctx)
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'procedimento': {
      const proc = conteudo.procedimentos.find((x) => x.id === alvo)
      if (!proc) return recusar(s, 'Procedimento desconhecido.')
      if (!proc.disponivel[caso.cenario]) return recusar(s, `${proc.nome} não está disponível nesta unidade.`)
      if (feito(s, acao)) return recusar(s, `${proc.nome} já foi feito.`)
      if (s.ordens.some((o) => o.acao === acao)) return recusar(s, `${proc.nome} já está em andamento.`)
      const duracao = DURACAO_PROCEDIMENTO[alvo] ?? DURACAO_PROCEDIMENTO_PADRAO
      s = { ...s, ordens: [...s.ordens, { acao, detalhe, pedidaEm: m, executaEm: m + CUSTO_MIN.procedimento + duracao }] }
      resposta = `Certo, doutor: ${minusculaInicial(proc.nome)}.`
      s = falar(s, { minuto: m, de: enf, texto: resposta })
      registro = undefined
      break
    }
    case 'diagnostico': {
      resposta = `Hipótese registrada: ${nome}.`
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'destino': {
      resposta = `Destino definido: ${nome}. Atendimento encerrado.`
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'orientar': {
      const orientacao = conteudo.orientacoes.find((o) => o.id === alvo)
      if (!orientacao) return recusar(s, 'Orientação desconhecida.')
      if (s.registros.some((r) => r.acao === acao && r.minuto >= inicio - 1e-9)) return recusar(s, `Você já orientou sobre isso nesta consulta: ${minusculaInicial(orientacao.nome)}.`)
      resposta = caso.orientacoes[alvo] ?? 'Tá bom, doutor. Vou tentar.'
      s = falar(s, { minuto: m, de: 'medico', texto: orientacao.fala }, { minuto: m, de: 'paciente', texto: resposta })
      break
    }
    case 'falar': {
      const { momento, opcao } = opcaoDeFala(acao, caso)
      if (!momento || !opcao) return recusar(s, 'Opção de fala desconhecida.')
      if (!s.falasPendentes.includes(momento.id)) return recusar(s, 'Esse momento da conversa já passou.')
      resposta = opcao.resposta
      s = {
        ...falar(s, { minuto: m, de: 'medico', texto: opcao.texto }, { minuto: m, de: momento.personagem, texto: opcao.resposta }),
        falasPendentes: s.falasPendentes.filter((f) => f !== momento.id),
      }
      break
    }
    case 'agendar': {
      const lista = consultasDo(caso)
      const proxima = lista[s.consulta + 1]
      if (!proxima || proxima.id !== alvo) return recusar(s, 'Não há essa consulta para agendar agora.')
      resposta = `Retorno agendado: ${proxima.rotulo.toLowerCase()} em ${proxima.dias} dias.`
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
  }

  if (registro) s = { ...s, registros: [...s.registros, registro] }
  s = avancar(s, CUSTO_MIN[tipo], ctx)
  if (tipo === 'destino') s = encerrarComDestino(s, ctx)
  if (tipo === 'agendar' && !s.encerrado) s = irParaProximaConsulta(s, ctx)
  return { estado: s, resposta }
}

/** A equipe conclui as ordens em andamento; as que esperam acesso venoso não são feitas. */
function concluirOrdens(estado: Estado, ctx: Contexto): Estado {
  let s = estado
  const ultimas = s.ordens.filter((o) => o.executaEm !== undefined).map((o) => o.executaEm!)
  if (ultimas.length) s = avancar(s, Math.max(...ultimas) - s.minuto, ctx)
  for (const o of s.ordens)
    s = falar(s, { minuto: s.minuto, de: 'sistema', texto: `${nomeDoAlvo(o.acao, ctx)} não foi administrado: o paciente não tinha acesso venoso.` })
  return { ...s, ordens: [] }
}

/** Antes de o paciente sair, a equipe conclui as ordens em andamento. */
function encerrarComDestino(estado: Estado, ctx: Contexto): Estado {
  return { ...concluirOrdens(estado, ctx), encerrado: true, motivoFim: 'destino' }
}

/**
 * Fim de uma consulta e início da seguinte: o tempo pula para o dia do
 * retorno, os eventos do início do retorno acontecem e os exames pedidos
 * antes chegam (com o resultado de agora, que pode depender da conduta).
 */
function irParaProximaConsulta(estado: Estado, ctx: Contexto): Estado {
  let s = concluirOrdens(estado, ctx)
  const lista = consultasDo(ctx.caso)
  const anterior = lista[s.consulta]
  const proxima = lista[s.consulta + 1]
  const def = ctx.caso.consultas![s.consulta + 1]
  s = {
    ...s,
    duracoes: [...s.duracoes, s.minuto - anterior.inicio],
    consulta: s.consulta + 1,
    minuto: proxima.inicio,
    falasPendentes: [],
  }
  s = falar(s, { minuto: proxima.inicio, de: 'sistema', texto: `${proxima.rotulo} — ${proxima.dias} dias depois`, separador: true })
  // os exames que estavam no laboratório ficam de lado enquanto os eventos do minuto 0 do retorno acontecem…
  const chegaram = s.exames.filter((e) => !e.avisado)
  s = avancar({ ...s, exames: s.exames.filter((e) => e.avisado) }, 0, ctx)
  // …e chegam agora, com o resultado de agora (que pode depender da conduta)
  const comResultado = chegaram.map((e) => {
    const catalogo = ctx.conteudo.exames.find((x) => x.id === e.id)
    return { ...e, prontoEm: Math.min(e.prontoEm, proxima.inicio), avisado: true, resultado: atual(s, ctx, 'exames', e.id) ?? catalogo?.resultado_normal ?? e.resultado }
  })
  s = { ...s, exames: [...s.exames, ...comResultado] }
  if (def.fala_abertura) s = falar(s, { minuto: proxima.inicio, de: 'paciente', texto: def.fala_abertura })
  if (chegaram.length) {
    const nomes = chegaram.map((e) => ctx.conteudo.exames.find((x) => x.id === e.id)?.nome ?? e.id)
    s = falar(s, { minuto: proxima.inicio, de: 'sistema', texto: `Resultados disponíveis: ${nomes.join(', ')}.` })
  }
  return s
}

/** Deixa o tempo passar (botão "+5 min" ou relógio em tempo real). */
export function aguardar(estado: Estado, minutos: number, ctx: Contexto): Estado {
  if (estado.encerrado) return estado
  return avancar(estado, minutos, ctx)
}

// ---------------------------------------------------------------- dicas

const DICA_POR_CATEGORIA: Record<ItemRubrica['categoria'], string> = {
  impressao: 'Olhe de novo para o paciente: como ele chegou?',
  anamnese: 'Tem alguma informação da história que mudaria a sua conduta?',
  'exame-fisico': 'Há algo no exame físico que você ainda não checou?',
  exames: 'Algum exame ajudaria você a decidir agora?',
  diagnostico: 'Você já registrou a sua hipótese diagnóstica?',
  conduta: 'Pense no tratamento: falta alguma medicação ou medida importante?',
  tempo: 'Cuidado com o relógio: tem coisa aqui com prazo.',
  seguranca: 'Antes de tratar, há algo que você precisa perguntar ou checar por segurança?',
  comunicacao: 'Como está a comunicação com o paciente?',
}

/** Próxima dica da preceptora (só no nível acadêmico, até MAX_DICAS). */
export function pedirDica(estado: Estado, ctx: Contexto): Resultado {
  if (estado.nivel !== 'academico') return recusar(estado, 'Dicas só no nível acadêmico.')
  if (estado.dicasUsadas >= MAX_DICAS) return recusar(estado, 'Você já usou todas as dicas deste caso.')
  const consultas = consultasDo(ctx.caso)
  const atualId = consultas[estado.consulta].id
  const final = ultimaConsulta(estado, ctx)
  const pendentes = ctx.caso.rubrica.filter(
    (i) =>
      i.tipo === 'obrigatorio' &&
      cabeNaConsulta(i.condicao, estado.consulta, consultas) &&
      // antes da última consulta, só o que é desta consulta (o resto fica para o retorno)
      (final || temPrazo(i.condicao, atualId)) &&
      !cumpreNoCaso(i.condicao, estado.registros, ctx.caso, { ignorarPrazo: true }),
  )
  // primeiro o que tem prazo (em minutos ou nesta consulta), depois na ordem da rubrica
  const item = pendentes.find((i) => temPrazo(i.condicao, atualId)) ?? pendentes[0]
  const texto = item
    ? (item.dica ?? DICA_POR_CATEGORIA[item.categoria])
    : final
      ? 'Você já fez o essencial. Pense no destino do paciente.'
      : 'Você já fez o essencial desta consulta. Quando quiser, agende o retorno.'
  return {
    estado: falar({ ...estado, dicasUsadas: estado.dicasUsadas + 1 }, { minuto: estado.minuto, de: 'preceptora', texto }),
    resposta: texto,
  }
}

/** Itens presos a uma consulta (`consulta`) só entram nas dicas daquela consulta. */
function cabeNaConsulta(c: Condicao, k: number, consultas: ConsultaNoTempo[]): boolean {
  if ('acao' in c) return !c.consulta || consultas.findIndex((x) => x.id === c.consulta) === k
  if ('todas' in c) return c.todas.every((x) => cabeNaConsulta(x, k, consultas))
  if ('alguma' in c) return c.alguma.some((x) => cabeNaConsulta(x, k, consultas))
  return true
}

function temPrazo(c: Condicao, consultaAtual: string): boolean {
  if ('acao' in c) return c.ate_minuto !== undefined || c.ate_consulta === consultaAtual
  if ('todas' in c) return c.todas.some((x) => temPrazo(x, consultaAtual))
  if ('alguma' in c) return c.alguma.some((x) => temPrazo(x, consultaAtual))
  return temPrazo(c.nao, consultaAtual)
}

// ---------------------------------------------------------------- tempo, eventos e momentos

/**
 * Minuto em que um gatilho dispara, ou undefined se ainda não tem gatilho.
 * Só dispara na sua consulta (padrão: a primeira).
 */
function quandoDispara(q: Gatilho, estado: Estado, ctx: Contexto): number | undefined {
  const consultas = consultasDo(ctx.caso)
  const k = q.consulta ? consultas.findIndex((c) => c.id === q.consulta) : 0
  if (k !== estado.consulta) return undefined
  const base = consultas[k].inicio + q.minuto
  if (!q.apos) return base
  const gatilho = estado.registros
    .filter((r) => r.acao === q.apos && naFaixaDose(r, q.faixa_dose, ctx.caso.paciente.peso_kg))
    .sort((a, b) => a.minuto - b.minuto)[(q.dose ?? 1) - 1]
  return gatilho ? Math.max(base, gatilho.minuto + q.minuto) : undefined
}

/** Na hora do disparo: acontece mesmo? (`se` cumprido e `a_menos_que` não). */
function aconteceMesmo(q: Gatilho, estado: Estado, em: number, ctx: Contexto): boolean {
  if (q.se && !cumpreNoCaso(q.se, estado.registros, ctx.caso, { ateMinuto: em })) return false
  if (q.a_menos_que && cumpreNoCaso(q.a_menos_que, estado.registros, ctx.caso, { ateMinuto: em })) return false
  return true
}

function textoConclusao(o: Ordem, ctx: Contexto): string {
  const nome = nomeDoAlvo(o.acao, ctx)
  const rx = o.detalhe?.prescricao
  if (o.acao.startsWith('prescrever:')) {
    const infusao = ctx.conteudo.medicamentos.find((x) => `prescrever:${x.id}` === o.acao)?.infusao
    if (rx && infusao) return `${nome} correndo a ${rx.dose.toLocaleString('pt-BR')} ${nomeUnidade(rx.unidade)} ${siglaVia(rx.via)}.`
    return rx ? `Feito: ${nome} ${rx.dose.toLocaleString('pt-BR')} ${nomeUnidade(rx.unidade)} ${siglaVia(rx.via)}.` : `Feito: ${nome}.`
  }
  return `${nome}: feito.`
}

function avancar(estado: Estado, minutos: number, ctx: Contexto): Estado {
  const limite = inicioDaConsulta(estado, ctx) + duracaoMaxima(ctx.caso)
  const fim = Math.min(estado.minuto + minutos, limite)
  let s = estado

  // ordens, resultados, eventos e momentos acontecem em ordem cronológica até `fim`
  for (;;) {
    const ordem = s.ordens
      .filter((o) => o.executaEm !== undefined && o.executaEm <= fim + 1e-9)
      .sort((a, b) => a.executaEm! - b.executaEm!)[0]
    const exame = s.exames.filter((e) => !e.avisado && e.prontoEm <= fim + 1e-9).sort((a, b) => a.prontoEm - b.prontoEm)[0]
    const evento = ctx.caso.eventos
      .filter((ev) => !s.eventosOcorridos.includes(ev.id))
      .map((ev) => ({ ev, em: quandoDispara(ev.quando, s, ctx) }))
      .filter((x): x is { ev: typeof x.ev; em: number } => x.em !== undefined && x.em <= fim + 1e-9)
      .sort((a, b) => a.em - b.em)[0]
    const momento = ctx.caso.falas
      .filter((f) => !s.momentosOcorridos.includes(f.id))
      .map((f) => ({ f, em: quandoDispara(f.quando, s, ctx) }))
      .filter((x): x is { f: MomentoFala; em: number } => x.em !== undefined && x.em <= fim + 1e-9)
      .sort((a, b) => a.em - b.em)[0]

    const tOrdem = ordem?.executaEm ?? Infinity
    const tExame = exame?.prontoEm ?? Infinity
    const tEvento = evento?.em ?? Infinity
    const tMomento = momento?.em ?? Infinity
    const t = Math.min(tOrdem, tExame, tEvento, tMomento)
    if (t === Infinity) break
    const quando = Math.max(t, s.minuto)

    if (tOrdem === t) {
      // ordem concluída: vira registro (no empate, antes dos eventos, para contar no "a menos que")
      s = {
        ...s,
        ordens: s.ordens.filter((o) => o !== ordem),
        registros: [...s.registros, { acao: ordem!.acao, minuto: t, pedidaEm: ordem!.pedidaEm, detalhe: ordem!.detalhe, conferencia: ordem!.conferencia }],
      }
      s = falar(s, { minuto: quando, de: 'sistema', texto: textoConclusao(ordem!, ctx) })
      if (ordem!.acao === 'procedimento:acesso-venoso') {
        // remédios IV que aguardavam o acesso podem ser feitos agora
        s = { ...s, ordens: s.ordens.map((o) => (o.executaEm === undefined ? { ...o, executaEm: t + DURACAO_ADMINISTRACAO } : o)) }
      }
      continue
    }

    if (tExame === t) {
      const nome = ctx.conteudo.exames.find((e) => e.id === exame!.id)?.nome ?? exame!.id
      s = { ...s, exames: s.exames.map((e) => (e === exame ? { ...e, avisado: true } : e)) }
      s = falar(s, { minuto: quando, de: 'sistema', texto: `Resultado disponível: ${nome}.` })
      continue
    }

    if (tEvento === t) {
      const { ev, em } = evento!
      s = { ...s, eventosOcorridos: [...s.eventosOcorridos, ev.id] }
      if (!aconteceMesmo(ev.quando, s, em, ctx)) continue
      s = { ...aplicarSinais(sinaisNoMinuto(s, quando), ev.sinais ?? {}, quando, ev.ao_longo_de), eventosAplicados: [...s.eventosAplicados, ev.id] }
      if (ev.fala) s = falar(s, { minuto: quando, de: ev.fala.personagem, texto: ev.fala.texto })
      continue
    }

    const { f, em } = momento!
    s = { ...s, momentosOcorridos: [...s.momentosOcorridos, f.id] }
    if (!aconteceMesmo(f.quando, s, em, ctx)) continue
    s = falar({ ...s, falasPendentes: [...s.falasPendentes, f.id] }, { minuto: quando, de: f.personagem, texto: f.texto })
  }

  s = { ...sinaisNoMinuto(s, fim), minuto: fim }
  if (fim >= limite - 1e-9 && !s.encerrado) {
    s = falar({ ...s, encerrado: true, motivoFim: 'tempo' }, { minuto: fim, de: 'sistema', texto: 'O tempo do caso acabou.' })
  }
  return s
}

// ---------------------------------------------------------------- sinais que mudam aos poucos

function arredondar(sinal: SinalNumerico, v: number): number {
  return sinal === 'temp' ? Math.round(v * 10) / 10 : Math.round(v)
}

/** Atualiza `sinais` pelas tendências até o minuto `t` e descarta as que já terminaram. */
function sinaisNoMinuto(estado: Estado, t: number): Estado {
  if (!estado.tendencias.length) return estado
  const sinais = { ...estado.sinais }
  for (const td of estado.tendencias) {
    const f = Math.min(1, Math.max(0, (t - td.inicio) / (td.fim - td.inicio)))
    sinais[td.sinal] = arredondar(td.sinal, td.de + (td.para - td.de) * f)
  }
  return { ...estado, sinais, tendencias: estado.tendencias.filter((td) => td.fim > t + 1e-9) }
}

/** Sinais de um evento: na hora, ou aos poucos (`ao_longo_de`) a partir do valor de agora. Substitui tendências do mesmo sinal. */
function aplicarSinais(estado: Estado, novos: Partial<Sinais>, t: number, aoLongoDe?: number): Estado {
  const chaves = Object.keys(novos) as (keyof Sinais)[]
  let tendencias = estado.tendencias.filter((td) => !chaves.includes(td.sinal))
  const sinais = { ...estado.sinais }
  for (const k of chaves) {
    const para = novos[k]
    if (para === undefined) continue
    if (k === 'ritmo' || !aoLongoDe) {
      Object.assign(sinais, { [k]: para })
      continue
    }
    const de = sinais[k]
    if (typeof de !== 'number' || typeof para !== 'number') {
      Object.assign(sinais, { [k]: para })
      continue
    }
    tendencias = [...tendencias, { sinal: k, de, para, inicio: t, fim: t + aoLongoDe }]
  }
  return { ...estado, sinais, tendencias }
}
