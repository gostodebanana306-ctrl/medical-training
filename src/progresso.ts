/**
 * Progresso do usuário, salvo no próprio aparelho (localStorage).
 * Sem conta e sem servidor: se o armazenamento não estiver disponível
 * (modo privado, cota cheia), o jogo funciona igual, só não lembra.
 */
import type { Nivel } from './motor/esquemas'

export type ResultadoCaso = {
  tentativas: number
  /** Melhor nota em cada nível já jogado. */
  melhor: Partial<Record<Nivel, number>>
  ultima?: { nota: number; nivel: Nivel; data: string }
}

export type Progresso = Record<string, ResultadoCaso>

const CHAVE = 'mt:progresso'
const CHAVE_TUTORIAL = 'mt:tutorial-visto'

function ler<T>(chave: string, padrao: T): T {
  try {
    const bruto = localStorage.getItem(chave)
    return bruto ? (JSON.parse(bruto) as T) : padrao
  } catch {
    return padrao
  }
}

function gravar(chave: string, valor: unknown): void {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    /* sem armazenamento: só não lembra */
  }
}

export function lerProgresso(): Progresso {
  const p = ler<Progresso>(CHAVE, {})
  return p && typeof p === 'object' ? p : {}
}

/** Soma uma partida terminada ao progresso (função pura: devolve o novo progresso). */
export function somarResultado(p: Progresso, casoId: string, nivel: Nivel, nota: number, data = new Date()): Progresso {
  const atual: ResultadoCaso = p[casoId] ?? { tentativas: 0, melhor: {} }
  const melhorAntes = atual.melhor[nivel]
  return {
    ...p,
    [casoId]: {
      tentativas: atual.tentativas + 1,
      melhor: { ...atual.melhor, [nivel]: melhorAntes === undefined ? nota : Math.max(melhorAntes, nota) },
      ultima: { nota, nivel, data: data.toISOString() },
    },
  }
}

export function registrarResultado(casoId: string, nivel: Nivel, nota: number): Progresso {
  const novo = somarResultado(lerProgresso(), casoId, nivel, nota)
  gravar(CHAVE, novo)
  return novo
}

/** Melhor nota do caso em qualquer nível, com o nível em que foi feita. */
export function melhorNota(r: ResultadoCaso | undefined): { nota: number; nivel: Nivel } | undefined {
  if (!r) return undefined
  let melhor: { nota: number; nivel: Nivel } | undefined
  for (const [nivel, nota] of Object.entries(r.melhor) as [Nivel, number][]) if (!melhor || nota > melhor.nota) melhor = { nota, nivel }
  return melhor
}

/** Resumo para a tela inicial: casos jogados e média das melhores notas. */
export function resumo(p: Progresso, casoIds: string[]): { jogados: number; total: number; media?: number } {
  const notas = casoIds.map((id) => melhorNota(p[id])?.nota).filter((n): n is number => n !== undefined)
  return {
    jogados: notas.length,
    total: casoIds.length,
    media: notas.length ? Math.round(notas.reduce((s, n) => s + n, 0) / notas.length) : undefined,
  }
}

export function tutorialVisto(): boolean {
  return ler<boolean>(CHAVE_TUTORIAL, false) === true
}

export function marcarTutorialVisto(): void {
  gravar(CHAVE_TUTORIAL, true)
}
