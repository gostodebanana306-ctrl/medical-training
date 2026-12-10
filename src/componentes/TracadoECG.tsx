/**
 * ECG de 12 derivações em papel milimetrado, a partir de um traçado real
 * (PTB-XL, CC BY 4.0) convertido para JSON por ferramentas/ptbxl-para-json.py.
 * Layout clássico 3 × 4 (2,5 s por derivação) + DII longo de 10 s; 25 mm/s, 10 mm/mV.
 */
import { useEffect, useState } from 'react'

export type Tracado = { hz: number; unidade: 'uV'; derivacoes: Record<string, number[]> }

const LINHAS = [
  ['I', 'aVR', 'V1', 'V4'],
  ['II', 'aVL', 'V2', 'V5'],
  ['III', 'aVF', 'V3', 'V6'],
]
const ROTULO: Record<string, string> = { I: 'DI', II: 'DII', III: 'DIII' }

const MM_S = 25 // velocidade do papel
const MM_MV = 10 // ganho
const CAL = 7 // espaço do pulso de calibração, em mm
const ALT_LINHA = 38
const LARGURA = CAL + 10 * MM_S + 2
const ALTURA = ALT_LINHA * 4 + 4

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

const cache = new Map<string, Promise<Tracado>>()
function carregar(url: string): Promise<Tracado> {
  let p = cache.get(url)
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.json() as Promise<Tracado>
    })
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return p
}

export function TracadoECG({ url, registro }: { url: string; registro: string }) {
  const [tracado, setTracado] = useState<Tracado>()
  const [erro, setErro] = useState(false)
  const [ampliado, setAmpliado] = useState(false)

  useEffect(() => {
    let vivo = true
    carregar(url).then(
      (t) => vivo && setTracado(t),
      () => vivo && setErro(true),
    )
    return () => {
      vivo = false
    }
  }, [url])

  if (erro) return <p className="dica">Não foi possível carregar o traçado. O laudo está abaixo.</p>

  return (
    <figure className="ecg">
      <div className={`ecg-papel${ampliado ? ' ampliado' : ''}`}>
        {tracado ? (
          <PapelECG tracado={tracado} />
        ) : (
          <div className="ecg-carregando" style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}>
            Carregando o traçado…
          </div>
        )}
      </div>
      <figcaption>
        <button type="button" className="link" onClick={() => setAmpliado((a) => !a)} aria-pressed={ampliado}>
          {ampliado ? 'Ajustar à tela' : 'Ampliar'}
        </button>
        <span>
          25 mm/s · 10 mm/mV. Traçado real do PTB-XL (registro {registro}; Wagner et al., PhysioNet,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
          ), filtrado para exibição e usado num caso fictício.
        </span>
      </figcaption>
    </figure>
  )
}

function PapelECG({ tracado }: { tracado: Tracado }) {
  const { hz, derivacoes } = tracado
  const linhas: { d: string; rotulo: string; x: number; y: number }[] = []
  LINHAS.forEach((linha, r) => {
    const y0 = ALT_LINHA * r + ALT_LINHA * 0.62
    linha.forEach((lead, c) => {
      const amostras = derivacoes[lead]
      if (!amostras) return
      const x0 = CAL + c * 2.5 * MM_S
      linhas.push({ d: caminho(amostras, hz, c * 2.5, (c + 1) * 2.5, x0, y0), rotulo: ROTULO[lead] ?? lead, x: x0 + 1.2, y: ALT_LINHA * r + 6 })
    })
  })
  const yLongo = ALT_LINHA * 3 + ALT_LINHA * 0.62
  if (derivacoes.II) linhas.push({ d: caminho(derivacoes.II, hz, 0, 10, CAL, yLongo), rotulo: 'DII', x: CAL + 1.2, y: ALT_LINHA * 3 + 6 })
  const calibracoes = [0, 1, 2, 3].map((r) => {
    const y = ALT_LINHA * r + ALT_LINHA * 0.62
    return `M1 ${y}h1.5v-${MM_MV}h5v${MM_MV}h1.5`
  })
  const divisas = LINHAS.flatMap((_, r) => [1, 2, 3].map((c) => ({ x: CAL + c * 2.5 * MM_S, y: ALT_LINHA * r + ALT_LINHA * 0.62 })))

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="img" aria-label="Eletrocardiograma de 12 derivações" className="ecg-svg">
      <defs>
        <pattern id="ecg-mm" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M1 0V1H0" fill="none" stroke="#f6c9c9" strokeWidth="0.08" />
        </pattern>
        <pattern id="ecg-5mm" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="url(#ecg-mm)" />
          <path d="M5 0V5H0" fill="none" stroke="#ec9a9a" strokeWidth="0.18" />
        </pattern>
      </defs>
      <rect width={LARGURA} height={ALTURA} fill="#fff7f6" />
      <rect width={LARGURA} height={ALTURA} fill="url(#ecg-5mm)" />
      <g fill="none" stroke="#1c1c1c" strokeWidth="0.32" strokeLinejoin="round" strokeLinecap="round">
        {calibracoes.map((d) => (
          <path key={d} d={d} />
        ))}
        {linhas.map((l) => (
          <path key={l.rotulo + l.x + l.y} d={l.d} />
        ))}
        {divisas.map((p) => (
          <path key={`${p.x}-${p.y}`} d={`M${p.x} ${p.y - 3}v6`} strokeWidth="0.25" />
        ))}
      </g>
      <g fontSize="3.6" fontWeight="700" fill="#1c1c1c" fontFamily="system-ui, sans-serif">
        {linhas.map((l) => (
          <text key={'t' + l.rotulo + l.x + l.y} x={l.x} y={l.y}>
            {l.rotulo}
          </text>
        ))}
      </g>
    </svg>
  )
}
