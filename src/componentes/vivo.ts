/**
 * Paciente vivo (E3): ritmo das animações das cenas a partir dos sinais.
 * As animações em si ficam no CSS (classes `vivo-*`); com movimento reduzido elas param.
 */
import type { CSSProperties } from 'react'

/** Respiração no ritmo da FR: o ciclo dura 60/FR segundos; na dispneia o movimento é maior. */
export function estiloRespiracao(fr: number, dispneia: boolean): CSSProperties {
  if (fr <= 0) return { animation: 'none' }
  const ciclo = 60 / Math.min(Math.max(fr, 6), 50)
  return { '--ciclo': `${ciclo.toFixed(2)}s`, '--amplitude': dispneia ? '-3.4px' : '-1.4px', '--expansao': dispneia ? '1.022' : '1.009' } as CSSProperties
}

/** Piscar com intervalo próprio de cada personagem, para não piscarem todos juntos. */
export function estiloPiscar(semente: string): CSSProperties {
  const h = [...semente].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return { '--intervalo': `${(3.6 + (h % 23) / 10).toFixed(1)}s`, animationDelay: `${(h % 17) / 10}s` } as CSSProperties
}
