/**
 * Motor da simulação: relógio, ações do usuário, eventos do caso e estado do paciente.
 *
 * Tudo é função pura sobre um `Estado` imutável: a mesma sequência de ações
 * sempre dá o mesmo resultado. É isso que permite testar cada caso com um
 * "jogador robô" e reproduzir uma partida para o debriefing.
 */
import type { Caso, Condicao, Sinais, TipoAcao } from './esquemas'
import type { Conteudo } from './validar'
import { conferirDose, type ConferenciaDose, type Prescricao } from './doses'

// ---------------------------------------------------------------- tipos

export type Detalhe = {
  /** Prescrição: dose, unidade e via informadas pelo usuário. */
  prescricao?: Prescricao
  /** Impressão inicial: achados que o usuário marcou. */
  achados?: string[]
  /** Pergunta como o usuário escreveu/falou (aparece na conversa). */
  pergunta?: string
}

export type Registro = {
  acao: string
  /** Minuto do caso em que a ação foi feita. */
  minuto: number
  detalhe?: Detalhe
  conferencia?: ConferenciaDose
}

export type Mensagem = {
  minuto: number
  /** 'medico' = o usuário; 'paciente'; 'sistema' (avisos do jogo); ou o nome de outro personagem (ex.: "Enf. Carla"). */
  de: string
  texto: string
}

export type ExamePedido = { id: string; pedidoEm: number; prontoEm: number; avisado: boolean }

export type Estado = {
  casoId: string
  minuto: number
  sinais: Sinais
  registros: Registro[]
  eventosOcorridos: string[]
  exames: ExamePedido[]
  conversa: Mensagem[]
  encerrado: boolean
  motivoFim?: 'destino' | 'tempo'
}

export type Contexto = { caso: Caso; conteudo: Conteudo }

export type Resultado = { estado: Estado; resposta: string; recusada?: boolean }

// ---------------------------------------------------------------- tempo

/** Quanto tempo simulado (min) cada tipo de ação consome. */
export const CUSTO_MIN: Record<TipoAcao, number> = {
  impressao: 0.5,
  perguntar: 0.5,
  examinar: 1,
  'pedir-exame': 0.5,
  prescrever: 1,
  procedimento: 2,
  diagnostico: 0,
  destino: 0,
}
const CUSTO_PROCEDIMENTO: Record<string, number> = { monitorizacao: 1, oxigenio: 1, 'acesso-venoso': 3, regulacao: 5 }

/** Depois deste tempo o caso termina sozinho. */
export const DURACAO_MAX_MIN = 90

export function formatarMinuto(m: number): string {
  const total = Math.round(m * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

// ---------------------------------------------------------------- condições

/** Uma condição é cumprida pelos registros feitos até `ateMinuto` (inclusive). */
export function cumpre(c: Condicao, registros: Registro[], opcoes: { ignorarPrazo?: boolean; ateMinuto?: number } = {}): boolean {
  if ('acao' in c) {
    const limite = Math.min(opcoes.ignorarPrazo ? Infinity : (c.ate_minuto ?? Infinity), opcoes.ateMinuto ?? Infinity)
    return registros.some((r) => r.acao === c.acao && r.minuto <= limite)
  }
  if ('todas' in c) return c.todas.every((x) => cumpre(x, registros, opcoes))
  if ('alguma' in c) return c.alguma.some((x) => cumpre(x, registros, opcoes))
  return !cumpre(c.nao, registros, opcoes)
}

// ---------------------------------------------------------------- início

export function iniciar(caso: Caso): Estado {
  return {
    casoId: caso.id,
    minuto: 0,
    sinais: { ...caso.estado_inicial },
    registros: [],
    eventosOcorridos: [],
    exames: [],
    conversa: [{ minuto: 0, de: 'paciente', texto: caso.impressao_inicial.fala_abertura }],
    encerrado: false,
  }
}

// ---------------------------------------------------------------- consultas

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
      return achar(conteudo.medicamentos)?.nome ?? alvo
    case 'procedimento':
      return achar(conteudo.procedimentos)?.nome ?? alvo
    case 'diagnostico':
      return achar(conteudo.diagnosticos)?.nome ?? alvo
    default:
      return alvo
  }
}

export function separar(acao: string): [TipoAcao, string] {
  const i = acao.indexOf(':')
  return [acao.slice(0, i) as TipoAcao, acao.slice(i + 1)]
}

/** Resultado de um exame já pronto, ou undefined se ainda não saiu. */
export function resultadoExame(estado: Estado, id: string, ctx: Contexto): string | undefined {
  const pedido = estado.exames.find((e) => e.id === id)
  if (!pedido || pedido.prontoEm > estado.minuto) return undefined
  return ctx.caso.exames[id]?.resultado ?? ctx.conteudo.exames.find((e) => e.id === id)?.resultado_normal
}

/** O monitor só mostra traçado contínuo depois da monitorização. */
export function monitorizado(estado: Estado): boolean {
  return estado.registros.some((r) => r.acao === 'procedimento:monitorizacao')
}

// ---------------------------------------------------------------- ações

function registrar(estado: Estado, r: Registro, mensagens: Mensagem[]): Estado {
  return { ...estado, registros: [...estado.registros, r], conversa: [...estado.conversa, ...mensagens] }
}

function recusar(estado: Estado, texto: string): Resultado {
  return { estado: { ...estado, conversa: [...estado.conversa, { minuto: estado.minuto, de: 'sistema', texto }] }, resposta: texto, recusada: true }
}

/**
 * Executa uma ação do usuário ("tipo:alvo"), avança o relógio e processa
 * o que acontecer nesse intervalo (eventos, resultados de exame).
 */
export function agir(estado: Estado, acao: string, ctx: Contexto, detalhe?: Detalhe): Resultado {
  if (estado.encerrado) return { estado, resposta: 'O atendimento já foi encerrado.', recusada: true }
  const { caso, conteudo } = ctx
  const [tipo, alvo] = separar(acao)
  const m = estado.minuto
  const nome = nomeDoAlvo(acao, ctx)
  let resposta = ''
  let conferencia: ConferenciaDose | undefined
  let fala: Mensagem[] = []

  switch (tipo) {
    case 'impressao': {
      if (estado.registros.some((r) => r.acao.startsWith('impressao:'))) return recusar(estado, 'A impressão inicial já foi registrada.')
      resposta = 'Impressão inicial registrada.'
      break
    }
    case 'perguntar': {
      const intencao = conteudo.ontologia.find((i) => i.id === alvo)
      if (!intencao) return recusar(estado, 'Pergunta desconhecida.')
      resposta = caso.anamnese.respostas[alvo] ?? intencao.resposta_padrao
      fala = [
        { minuto: m, de: 'medico', texto: detalhe?.pergunta ?? intencao.rotulo },
        { minuto: m, de: 'paciente', texto: resposta },
      ]
      break
    }
    case 'examinar': {
      const manobra = conteudo.exameFisico.find((x) => x.id === alvo)
      if (!manobra) return recusar(estado, 'Manobra desconhecida.')
      resposta = caso.exame_fisico[alvo] ?? manobra.achado_normal
      fala = [{ minuto: m, de: 'sistema', texto: `${manobra.nome}: ${resposta}` }]
      break
    }
    case 'pedir-exame': {
      const exame = conteudo.exames.find((x) => x.id === alvo)
      if (!exame) return recusar(estado, 'Exame desconhecido.')
      if (!exame.disponivel[caso.cenario]) return recusar(estado, `${exame.nome} não está disponível nesta unidade.`)
      if (estado.exames.some((e) => e.id === alvo && e.prontoEm > m)) return recusar(estado, `${exame.nome} já foi pedido e ainda não saiu.`)
      const tempo = caso.exames[alvo]?.tempo_min ?? exame.tempo_min[caso.cenario]
      const pedido: ExamePedido = { id: alvo, pedidoEm: m, prontoEm: m + CUSTO_MIN['pedir-exame'] + tempo, avisado: false }
      estado = { ...estado, exames: [...estado.exames.filter((e) => e.id !== alvo), pedido] }
      resposta = `${exame.nome} solicitado. Resultado em cerca de ${tempo} min.`
      fala = [{ minuto: m, de: 'sistema', texto: resposta }]
      break
    }
    case 'prescrever': {
      const med = conteudo.medicamentos.find((x) => x.id === alvo)
      if (!med) return recusar(estado, 'Medicamento desconhecido.')
      if (!med.disponivel[caso.cenario]) return recusar(estado, `Não há ${med.nome} nesta unidade.`)
      if (detalhe?.prescricao) conferencia = conferirDose(med, detalhe.prescricao, caso.paciente)
      const rx = detalhe?.prescricao
      resposta = rx ? `${med.nome} ${rx.dose.toLocaleString('pt-BR')} ${rx.unidade} ${rx.via.toUpperCase()} administrado.` : `${med.nome} administrado.`
      fala = [{ minuto: m, de: 'sistema', texto: resposta }]
      break
    }
    case 'procedimento': {
      const proc = conteudo.procedimentos.find((x) => x.id === alvo)
      if (!proc) return recusar(estado, 'Procedimento desconhecido.')
      if (!proc.disponivel[caso.cenario]) return recusar(estado, `${proc.nome} não está disponível nesta unidade.`)
      resposta = `${proc.nome}: feito.`
      fala = [{ minuto: m, de: 'sistema', texto: resposta }]
      break
    }
    case 'diagnostico': {
      resposta = `Hipótese registrada: ${nome}.`
      fala = [{ minuto: m, de: 'sistema', texto: resposta }]
      break
    }
    case 'destino': {
      resposta = `Destino definido: ${nome}. Atendimento encerrado.`
      fala = [{ minuto: m, de: 'sistema', texto: resposta }]
      break
    }
  }

  const custo = tipo === 'procedimento' ? (CUSTO_PROCEDIMENTO[alvo] ?? CUSTO_MIN.procedimento) : CUSTO_MIN[tipo]
  let novo = registrar(estado, { acao, minuto: m, detalhe, conferencia }, fala)
  novo = avancar(novo, custo, ctx)
  if (tipo === 'destino') novo = { ...novo, encerrado: true, motivoFim: 'destino' }
  return { estado: novo, resposta }
}

/** Deixa o tempo passar (ex.: botão "Aguardar 5 min"). */
export function aguardar(estado: Estado, minutos: number, ctx: Contexto): Estado {
  if (estado.encerrado) return estado
  return avancar(estado, minutos, ctx)
}

// ---------------------------------------------------------------- tempo e eventos

/** Minuto em que o evento deve acontecer, ou undefined se ainda não tem gatilho. */
function quandoAcontece(ev: Caso['eventos'][number], registros: Registro[]): number | undefined {
  if (!ev.quando.apos) return ev.quando.minuto
  const gatilho = registros.find((r) => r.acao === ev.quando.apos)
  return gatilho ? gatilho.minuto + ev.quando.minuto : undefined
}

function avancar(estado: Estado, minutos: number, ctx: Contexto): Estado {
  const fim = Math.min(estado.minuto + minutos, DURACAO_MAX_MIN)
  let s = estado

  // eventos e resultados acontecem em ordem cronológica até `fim`
  for (;;) {
    const proximoEvento = ctx.caso.eventos
      .filter((ev) => !s.eventosOcorridos.includes(ev.id))
      .map((ev) => ({ ev, em: quandoAcontece(ev, s.registros) }))
      .filter((x): x is { ev: typeof x.ev; em: number } => x.em !== undefined && x.em <= fim)
      .sort((a, b) => a.em - b.em)[0]
    const proximoExame = s.exames.filter((e) => !e.avisado && e.prontoEm <= fim).sort((a, b) => a.prontoEm - b.prontoEm)[0]
    if (!proximoEvento && !proximoExame) break

    if (proximoExame && (!proximoEvento || proximoExame.prontoEm <= proximoEvento.em)) {
      const nome = ctx.conteudo.exames.find((e) => e.id === proximoExame.id)?.nome ?? proximoExame.id
      s = {
        ...s,
        exames: s.exames.map((e) => (e === proximoExame ? { ...e, avisado: true } : e)),
        conversa: [...s.conversa, { minuto: Math.max(proximoExame.prontoEm, s.minuto), de: 'sistema', texto: `Resultado disponível: ${nome}.` }],
      }
      continue
    }

    const { ev, em } = proximoEvento!
    const evitado = ev.quando.a_menos_que ? cumpre(ev.quando.a_menos_que, s.registros, { ateMinuto: em }) : false
    s = { ...s, eventosOcorridos: [...s.eventosOcorridos, ev.id] }
    if (evitado) continue
    s = {
      ...s,
      sinais: { ...s.sinais, ...ev.sinais },
      conversa: ev.fala
        ? [...s.conversa, { minuto: Math.max(em, s.minuto), de: ev.fala.personagem, texto: ev.fala.texto }]
        : s.conversa,
    }
  }

  s = { ...s, minuto: fim }
  if (fim >= DURACAO_MAX_MIN && !s.encerrado) {
    s = {
      ...s,
      encerrado: true,
      motivoFim: 'tempo',
      conversa: [...s.conversa, { minuto: fim, de: 'sistema', texto: 'O tempo do caso acabou.' }],
    }
  }
  return s
}
