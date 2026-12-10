/**
 * Motor da simulação: relógio, ações do usuário, ordens à equipe, eventos do
 * caso e estado do paciente.
 *
 * Tudo é função pura sobre um `Estado` imutável: a mesma sequência de ações
 * sempre dá o mesmo resultado. É isso que permite testar cada caso com um
 * "jogador robô" e reproduzir uma partida no debriefing.
 *
 * Dois tempos convivem:
 * - o tempo do **médico** (perguntar, examinar) faz o relógio andar;
 * - as **ordens** (procedimentos, remédios) são executadas pela equipe em
 *   paralelo e só contam quando terminam.
 */
import type { Caso, Condicao, ItemRubrica, Nivel, Sinais, TipoAcao } from './esquemas'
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

/** Algo que **aconteceu** no atendimento. Rubrica e eventos olham só para os registros. */
export type Registro = {
  acao: string
  /** Minuto do caso em que a ação aconteceu (para ordens: quando a equipe terminou). */
  minuto: number
  /** Para ordens: quando o médico pediu. */
  pedidaEm?: number
  detalhe?: Detalhe
  conferencia?: ConferenciaDose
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
}

export type ExamePedido = { id: string; pedidoEm: number; prontoEm: number; avisado: boolean; resultado: string }

export type Estado = {
  casoId: string
  nivel: Nivel
  minuto: number
  sinais: Sinais
  registros: Registro[]
  ordens: Ordem[]
  /** Eventos já processados (acontecidos ou evitados). */
  eventosOcorridos: string[]
  /** Eventos que de fato aconteceram, na ordem. */
  eventosAplicados: string[]
  exames: ExamePedido[]
  conversa: Mensagem[]
  dicasUsadas: number
  encerrado: boolean
  motivoFim?: 'destino' | 'tempo'
}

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
  procedimento: 0.25,
  diagnostico: 0,
  destino: 0,
}

/** Quanto a equipe leva para executar cada procedimento (min). */
export const DURACAO_PROCEDIMENTO: Record<string, number> = { monitorizacao: 1, oxigenio: 1, 'acesso-venoso': 3, regulacao: 5 }
const DURACAO_PROCEDIMENTO_PADRAO = 2
/** Preparar e administrar um remédio (min). */
export const DURACAO_ADMINISTRACAO = 1

/** Depois deste tempo o caso termina sozinho. */
export const DURACAO_MAX_MIN = 90
export const MAX_DICAS = 3

/** Quantos segundos simulados passam a cada segundo real, por nível (0 = por turnos). */
export const VELOCIDADE_RELOGIO: Record<Nivel, number> = { academico: 0, padrao: 6, plantao: 10 }

export function formatarMinuto(m: number): string {
  const total = Math.round(m * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

// ---------------------------------------------------------------- condições

/** Uma condição é cumprida pelos registros feitos até `ateMinuto` (inclusive). */
export function cumpre(c: Condicao, registros: Registro[], opcoes: { ignorarPrazo?: boolean; ateMinuto?: number } = {}): boolean {
  if ('acao' in c) {
    const limite = Math.min(opcoes.ignorarPrazo ? Infinity : (c.ate_minuto ?? Infinity), opcoes.ateMinuto ?? Infinity)
    return registros.some((r) => r.acao === c.acao && r.minuto <= limite + 1e-9)
  }
  if ('todas' in c) return c.todas.every((x) => cumpre(x, registros, opcoes))
  if ('alguma' in c) return c.alguma.some((x) => cumpre(x, registros, opcoes))
  return !cumpre(c.nao, registros, opcoes)
}

// ---------------------------------------------------------------- início

export function iniciar(caso: Caso, nivel: Nivel = 'academico'): Estado {
  return {
    casoId: caso.id,
    nivel,
    minuto: 0,
    sinais: { ...caso.estado_inicial },
    registros: [],
    ordens: [],
    eventosOcorridos: [],
    eventosAplicados: [],
    exames: [],
    conversa: [{ minuto: 0, de: 'paciente', texto: caso.impressao_inicial.fala_abertura }],
    dicasUsadas: 0,
    encerrado: false,
  }
}

// ---------------------------------------------------------------- consultas

export function separar(acao: string): [TipoAcao, string] {
  const i = acao.indexOf(':')
  return [acao.slice(0, i) as TipoAcao, acao.slice(i + 1)]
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
      return achar(conteudo.medicamentos)?.nome ?? alvo
    case 'procedimento':
      return achar(conteudo.procedimentos)?.nome ?? alvo
    case 'diagnostico':
      return achar(conteudo.diagnosticos)?.nome ?? alvo
    default:
      return alvo
  }
}

export function nomeEnfermagem(ctx: Contexto): string {
  return ctx.caso.equipe?.enfermagem ?? 'Enfermagem'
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

/** Resultado de um exame já pronto, ou undefined se ainda não saiu. */
export function resultadoExame(estado: Estado, id: string): string | undefined {
  const pedido = estado.exames.find((e) => e.id === id)
  if (!pedido || pedido.prontoEm > estado.minuto + 1e-9) return undefined
  return pedido.resultado
}

/** O monitor só mostra os sinais em tempo real depois da monitorização. */
export function monitorizado(estado: Estado): boolean {
  return estado.registros.some((r) => r.acao === 'procedimento:monitorizacao')
}

function feito(estado: Estado, acao: string): boolean {
  return estado.registros.some((r) => r.acao === acao)
}

function viaDaOrdem(acao: string, detalhe: Detalhe | undefined, ctx: Contexto): string | undefined {
  const med = ctx.conteudo.medicamentos.find((m) => m.id === separar(acao)[1])
  return detalhe?.prescricao?.via ?? med?.vias[0]
}

// ---------------------------------------------------------------- ações

function falar(estado: Estado, ...mensagens: Mensagem[]): Estado {
  return { ...estado, conversa: [...estado.conversa, ...mensagens] }
}

function recusar(estado: Estado, texto: string): Resultado {
  return { estado: falar(estado, { minuto: estado.minuto, de: 'sistema', texto }), resposta: texto, recusada: true }
}

/**
 * Executa uma ação do usuário ("tipo:alvo"), avança o relógio pelo tempo do
 * médico e processa o que acontecer nesse intervalo (ordens concluídas,
 * eventos, resultados de exame).
 */
export function agir(estado: Estado, acao: string, ctx: Contexto, detalhe?: Detalhe): Resultado {
  if (estado.encerrado) return { estado, resposta: 'O atendimento já foi encerrado.', recusada: true }
  const { caso, conteudo } = ctx
  const [tipo, alvo] = separar(acao)
  const m = estado.minuto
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
      const anterior = [...s.registros].reverse().find((r) => r.acao === acao)
      resposta = anterior?.resposta === texto ? `Como eu falei, doutor: ${texto.charAt(0).toLowerCase()}${texto.slice(1)}` : texto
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
      resposta = `${exame.nome} solicitado. Resultado em cerca de ${tempo} min.`
      s = falar(s, { minuto: m, de: 'sistema', texto: resposta })
      break
    }
    case 'prescrever': {
      const med = conteudo.medicamentos.find((x) => x.id === alvo)
      if (!med) return recusar(s, 'Medicamento desconhecido.')
      if (!med.disponivel[caso.cenario]) return recusar(s, `Não há ${med.nome} nesta unidade.`)
      const conferencia = detalhe?.prescricao ? conferirDose(med, detalhe.prescricao, caso.paciente) : undefined
      const precisaAcesso = viaDaOrdem(acao, detalhe, ctx) === 'iv' && !feito(s, 'procedimento:acesso-venoso')
      const acessoPendente = s.ordens.find((o) => o.acao === 'procedimento:acesso-venoso')
      let executaEm: number | undefined = m + CUSTO_MIN.prescrever + DURACAO_ADMINISTRACAO
      if (precisaAcesso) {
        executaEm = acessoPendente ? Math.max(acessoPendente.executaEm! + DURACAO_ADMINISTRACAO, executaEm) : undefined
        resposta = acessoPendente
          ? `Certo, doutor. Faço ${med.nome} assim que o acesso venoso estiver pronto.`
          : `Doutor, ele ainda não tem acesso venoso. Assim que tiver, eu faço ${med.nome}.`
      } else resposta = `Certo, doutor. Preparando ${med.nome}.`
      s = { ...s, ordens: [...s.ordens, { acao, detalhe, conferencia, pedidaEm: m, executaEm }] }
      s = falar(s, { minuto: m, de: enf, texto: resposta })
      registro = undefined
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
      resposta = `Certo, doutor: ${proc.nome.charAt(0).toLowerCase()}${proc.nome.slice(1)}.`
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
  }

  if (registro) s = { ...s, registros: [...s.registros, registro] }
  s = avancar(s, CUSTO_MIN[tipo], ctx)
  if (tipo === 'destino') s = encerrarComDestino(s, ctx)
  return { estado: s, resposta }
}

/** Antes de o paciente sair, a equipe conclui as ordens em andamento; as que esperam acesso venoso não são feitas. */
function encerrarComDestino(estado: Estado, ctx: Contexto): Estado {
  let s = estado
  const ultimas = s.ordens.filter((o) => o.executaEm !== undefined).map((o) => o.executaEm!)
  if (ultimas.length) s = avancar(s, Math.max(...ultimas) - s.minuto, ctx)
  for (const o of s.ordens)
    s = falar(s, { minuto: s.minuto, de: 'sistema', texto: `${nomeDoAlvo(o.acao, ctx)} não foi administrado: o paciente não tinha acesso venoso.` })
  return { ...s, ordens: [], encerrado: true, motivoFim: 'destino' }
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
  const pendentes = ctx.caso.rubrica.filter((i) => i.tipo === 'obrigatorio' && !cumpre(i.condicao, estado.registros, { ignorarPrazo: true }))
  // primeiro o que tem prazo, depois na ordem da rubrica
  const item = pendentes.find((i) => temPrazo(i.condicao)) ?? pendentes[0]
  const texto = item ? (item.dica ?? DICA_POR_CATEGORIA[item.categoria]) : 'Você já fez o essencial. Pense no destino do paciente.'
  return {
    estado: falar({ ...estado, dicasUsadas: estado.dicasUsadas + 1 }, { minuto: estado.minuto, de: 'preceptora', texto }),
    resposta: texto,
  }
}

function temPrazo(c: Condicao): boolean {
  if ('acao' in c) return c.ate_minuto !== undefined
  if ('todas' in c) return c.todas.some(temPrazo)
  if ('alguma' in c) return c.alguma.some(temPrazo)
  return temPrazo(c.nao)
}

// ---------------------------------------------------------------- tempo e eventos

/** Minuto em que o evento deve acontecer, ou undefined se ainda não tem gatilho. */
function quandoAcontece(ev: Caso['eventos'][number], registros: Registro[]): number | undefined {
  if (!ev.quando.apos) return ev.quando.minuto
  const gatilho = registros.find((r) => r.acao === ev.quando.apos)
  return gatilho ? gatilho.minuto + ev.quando.minuto : undefined
}

function textoConclusao(o: Ordem, ctx: Contexto): string {
  const nome = nomeDoAlvo(o.acao, ctx)
  const rx = o.detalhe?.prescricao
  if (o.acao.startsWith('prescrever:'))
    return rx ? `${nome} ${rx.dose.toLocaleString('pt-BR')} ${rx.unidade} ${rx.via.toUpperCase()} administrado.` : `${nome} administrado.`
  return `${nome}: feito.`
}

function avancar(estado: Estado, minutos: number, ctx: Contexto): Estado {
  const fim = Math.min(estado.minuto + minutos, DURACAO_MAX_MIN)
  let s = estado

  // ordens, resultados e eventos acontecem em ordem cronológica até `fim`
  for (;;) {
    const ordem = s.ordens
      .filter((o) => o.executaEm !== undefined && o.executaEm <= fim + 1e-9)
      .sort((a, b) => a.executaEm! - b.executaEm!)[0]
    const exame = s.exames.filter((e) => !e.avisado && e.prontoEm <= fim + 1e-9).sort((a, b) => a.prontoEm - b.prontoEm)[0]
    const evento = ctx.caso.eventos
      .filter((ev) => !s.eventosOcorridos.includes(ev.id))
      .map((ev) => ({ ev, em: quandoAcontece(ev, s.registros) }))
      .filter((x): x is { ev: typeof x.ev; em: number } => x.em !== undefined && x.em <= fim + 1e-9)
      .sort((a, b) => a.em - b.em)[0]

    const tOrdem = ordem?.executaEm ?? Infinity
    const tExame = exame?.prontoEm ?? Infinity
    const tEvento = evento?.em ?? Infinity
    const t = Math.min(tOrdem, tExame, tEvento)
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

    const { ev, em } = evento!
    const evitado = ev.quando.a_menos_que ? cumpre(ev.quando.a_menos_que, s.registros, { ateMinuto: em }) : false
    s = { ...s, eventosOcorridos: [...s.eventosOcorridos, ev.id] }
    if (evitado) continue
    s = { ...s, eventosAplicados: [...s.eventosAplicados, ev.id], sinais: { ...s.sinais, ...ev.sinais } }
    if (ev.fala) s = falar(s, { minuto: quando, de: ev.fala.personagem, texto: ev.fala.texto })
  }

  s = { ...s, minuto: fim }
  if (fim >= DURACAO_MAX_MIN && !s.encerrado) {
    s = falar({ ...s, encerrado: true, motivoFim: 'tempo' }, { minuto: fim, de: 'sistema', texto: 'O tempo do caso acabou.' })
  }
  return s
}
