/** Funções puras do traçado de ECG (o componente fica em TracadoECG.tsx). */

export type Tracado = { hz: number; unidade: 'uV'; derivacoes: Record<string, number[]> }

export const MM_S = 25 // velocidade do papel
export const MM_MV = 10 // ganho

/** Caminho SVG (em mm) de um trecho da derivação: de t0 a t1 segundos, começando em x0, com a linha de base em y0. */
export function caminho(amostras: number[], hz: number, t0: number, t1: number, x0: number, y0: number): string {
  const i0 = Math.round(t0 * hz)
  const i1 = Math.min(amostras.length - 1, Math.round(t1 * hz))
  let d = ''
  for (let i = i0; i <= i1; i++) {
    const x = x0 + ((i - i0) / hz) * MM_S
    const y = y0 - (amostras[i] / 1000) * MM_MV
    d += `${i === i0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
  }
  return d
}
