/**
 * Voz pelo próprio navegador (Web Speech API), sem servidor nem chave:
 * - ditado: o usuário fala a pergunta e ela vira texto (pt-BR);
 * - leitura: o paciente e a equipe "falam" as respostas.
 * Onde o navegador não tem o recurso, o botão simplesmente não aparece.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

// ---------------------------------------------------------------- tipos mínimos (a API não está no lib.dom de todos os TS)

type ResultadoReconhecimento = { isFinal: boolean; 0: { transcript: string } }
type EventoReconhecimento = { resultIndex: number; results: ArrayLike<ResultadoReconhecimento> }
type Reconhecedor = {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: EventoReconhecimento) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type ConstrutorReconhecedor = new () => Reconhecedor

function construtorReconhecedor(): ConstrutorReconhecedor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: ConstrutorReconhecedor; webkitSpeechRecognition?: ConstrutorReconhecedor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const ditadoDisponivel = (): boolean => !!construtorReconhecedor()
export const leituraDisponivel = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

// ---------------------------------------------------------------- funções puras

/** Tira do texto o que não se fala: rubricas entre parênteses ou asteriscos, aspas e reticências repetidas. */
export function textoParaFala(texto: string): string {
  return texto
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\*[^*]*\*/g, ' ')
    .replace(/[“”"]/g, '')
    .replace(/\.{2,}|…/g, ', ')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/** Prefere uma voz em português do Brasil; depois qualquer português; senão, a padrão. */
export function escolherVoz<V extends { lang: string; name: string; localService?: boolean }>(vozes: V[], feminina?: boolean): V | undefined {
  const lang = (v: V) => v.lang.replace('_', '-').toLowerCase()
  const br = vozes.filter((v) => lang(v) === 'pt-br')
  const pt = br.length ? br : vozes.filter((v) => lang(v).startsWith('pt'))
  if (!pt.length) return undefined
  if (feminina !== undefined) {
    const nomesF = /luciana|francisca|maria|vit[oó]ria|thalita|leila|female|feminin|joana|fernanda|camila|let[ií]cia/i
    const nomesM = /daniel|felipe|ant[oô]nio|male|masculin|ricardo|donato|fabio|h[eé]lio/i
    const certa = pt.find((v) => (feminina ? nomesF : nomesM).test(v.name))
    if (certa) return certa
  }
  return pt.find((v) => v.localService) ?? pt[0]
}

/** Quem fala cada mensagem e com que tom; `undefined` = não se lê (falas do médico e avisos do jogo). */
export function vozDaMensagem(de: string, sexoPaciente: 'F' | 'M'): { feminina: boolean; tom: number } | undefined {
  if (de === 'medico' || de === 'sistema') return undefined
  if (de === 'paciente') return { feminina: sexoPaciente === 'F', tom: sexoPaciente === 'F' ? 1.1 : 0.9 }
  if (de === 'preceptora') return { feminina: true, tom: 1 }
  // equipe: "Enf. Rosa", "Téc. Carlos"… pelo nome não dá para saber; usa a voz padrão
  return { feminina: true, tom: 1.05 }
}

// ---------------------------------------------------------------- leitura em voz alta

const CHAVE_LEITURA = 'mt:voz-leitura'

export function leituraLigada(): boolean {
  try {
    return localStorage.getItem(CHAVE_LEITURA) === '1'
  } catch {
    return false
  }
}

export function gravarLeitura(ligada: boolean): void {
  try {
    localStorage.setItem(CHAVE_LEITURA, ligada ? '1' : '0')
  } catch {
    /* sem armazenamento */
  }
}

export function falar(texto: string, opcoes: { feminina?: boolean; tom?: number } = {}): void {
  if (!leituraDisponivel()) return
  const frase = textoParaFala(texto)
  if (!frase) return
  const u = new SpeechSynthesisUtterance(frase)
  u.lang = 'pt-BR'
  const voz = escolherVoz(window.speechSynthesis.getVoices(), opcoes.feminina)
  if (voz) u.voice = voz
  u.pitch = opcoes.tom ?? 1
  u.rate = 1.05
  window.speechSynthesis.speak(u)
}

export function calar(): void {
  if (leituraDisponivel()) window.speechSynthesis.cancel()
}

// ---------------------------------------------------------------- ditado

export type EstadoDitado = 'parado' | 'ouvindo' | 'erro'

const MENSAGEM_ERRO: Record<string, string> = {
  'not-allowed': 'Microfone bloqueado. Permita o acesso ao microfone nas configurações do navegador.',
  'service-not-allowed': 'O navegador não liberou o reconhecimento de voz.',
  'audio-capture': 'Nenhum microfone encontrado.',
  network: 'O reconhecimento de voz deste navegador precisa de internet.',
  'no-speech': 'Não ouvi nada. Toque no microfone e fale a pergunta.',
}

/**
 * Ditado de uma pergunta: enquanto ouve, `aoParcial` recebe o texto provisório;
 * no fim da frase, `aoFinal` recebe o texto completo.
 */
export function useDitado(aoParcial: (t: string) => void, aoFinal: (t: string) => void) {
  const [estado, setEstado] = useState<EstadoDitado>('parado')
  const [erro, setErro] = useState<string>()
  const rec = useRef<Reconhecedor>(undefined)
  const cb = useRef({ aoParcial, aoFinal })
  useEffect(() => {
    cb.current = { aoParcial, aoFinal }
  })
  useEffect(() => () => rec.current?.abort(), [])

  const parar = useCallback(() => rec.current?.stop(), [])
  const ouvir = useCallback(() => {
    const C = construtorReconhecedor()
    if (!C) return
    rec.current?.abort()
    calar() // não ouvir a si mesmo
    const r = new C()
    r.lang = 'pt-BR'
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 1
    let final = ''
    r.onresult = (e) => {
      let parcial = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) final += t
        else parcial += t
      }
      cb.current.aoParcial((final + parcial).trim())
    }
    r.onerror = (e) => {
      if (e.error === 'aborted') return
      setErro(MENSAGEM_ERRO[e.error] ?? 'Não consegui ouvir. Tente de novo ou digite a pergunta.')
      setEstado('erro')
    }
    r.onend = () => {
      rec.current = undefined
      setEstado((s) => (s === 'erro' ? s : 'parado'))
      if (final.trim()) cb.current.aoFinal(final.trim())
    }
    rec.current = r
    setErro(undefined)
    setEstado('ouvindo')
    try {
      r.start()
    } catch {
      setErro('Não consegui ligar o microfone.')
      setEstado('erro')
    }
  }, [])

  return { estado, erro, ouvir, parar, limparErro: () => (setErro(undefined), setEstado('parado')) }
}
