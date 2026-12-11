import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icone } from './Icone'
import type { Sinais } from '../motor/esquemas'

const NOME_RITMO: Record<Sinais['ritmo'], string> = {
  sinusal: 'Sinusal',
  'taquicardia-sinusal': 'Taquicardia sinusal',
  'bradicardia-sinusal': 'Bradicardia sinusal',
  fa: 'Fibrilação atrial',
  flutter: 'Flutter atrial',
  tsv: 'TSV',
  tv: 'Taquicardia ventricular',
  fv: 'Fibrilação ventricular',
  aesp: 'Ritmo organizado',
  assistolia: 'Assistolia',
}

const ALTURA = 40
const LARGURA_BATIMENTO = 60
const BASE = 26

/** Um "pedaço" de traçado que se repete; `batimentos` = quantos QRS ele tem. */
function tracado(ritmo: Sinais['ritmo']): { d: string; largura: number; batimentos: number } {
  const qrs = (estreito = true) => (estreito ? 'l2 3 l3 -20 l3 24 l2 -7' : 'l3 6 l5 -22 l6 26 l4 -10')
  switch (ritmo) {
    case 'assistolia':
      return { d: `M0 ${BASE} h${LARGURA_BATIMENTO}`, largura: LARGURA_BATIMENTO, batimentos: 0 }
    case 'fv': {
      let d = `M0 ${BASE}`
      const ondas = [9, -12, 7, -5, 11, -9, 6, -10, 8, -6, 12, -8]
      for (const a of ondas) d += ` q5 ${a} 10 0`
      return { d, largura: ondas.length * 10, batimentos: 0 }
    }
    case 'tv': {
      const beat = `${qrs(false)} q10 -10 22 0 h4`
      return { d: `M0 ${BASE} h2 ${beat} h1`, largura: LARGURA_BATIMENTO, batimentos: 1 }
    }
    case 'fa': {
      // intervalos irregulares e linha de base ondulada, sem onda P
      const f = 'q2 -1.5 4 0 q2 1.5 4 0'
      const d = `M0 ${BASE} ${f} ${qrs()} h2 q4 -5 8 0 ${f} ${f} ${qrs()} q4 -5 8 0 ${f} ${f} ${f} ${f} ${qrs()} h2 q4 -5 8 0 ${f} ${qrs()} q4 -5 8 0 ${f} ${f} h8`
      return { d, largura: 4 * LARGURA_BATIMENTO, batimentos: 4 }
    }
    default:
      return { d: `M0 ${BASE} h8 q3 -4 6 0 h4 ${qrs()} h6 q5 -6 10 0 h16`, largura: LARGURA_BATIMENTO, batimentos: 1 }
  }
}

const PLETISMOGRAFIA = `M0 30 C8 30 12 8 20 8 S30 20 34 19 S46 28 ${LARGURA_BATIMENTO} 30`

function Onda({ d, largura, periodoS, cor, rotulo }: { d: string; largura: number; periodoS: number; cor: string; rotulo: string }) {
  const repeticoes = Math.ceil(900 / largura) + 1
  const estilo = { '--deslocamento': `-${largura}px`, animationDuration: `${periodoS}s` } as CSSProperties
  return (
    <div className="onda" aria-hidden="true" title={rotulo}>
      <svg width={largura * repeticoes} height={ALTURA} viewBox={`0 0 ${largura * repeticoes} ${ALTURA}`} className={periodoS > 0 ? 'rolando' : ''} style={estilo}>
        {Array.from({ length: repeticoes }, (_, i) => (
          <path key={i} d={d} transform={`translate(${i * largura} 0)`} fill="none" stroke={cor} strokeWidth="2" strokeLinejoin="round" />
        ))}
      </svg>
    </div>
  )
}

type Nivel = 'ok' | 'alerta' | 'critico'
const nivelFC = (v: number): Nivel => (v > 130 || v < 45 ? 'critico' : v > 100 || v < 55 ? 'alerta' : 'ok')
const nivelPAS = (v: number): Nivel => (v < 90 || v >= 200 ? 'critico' : v < 100 || v >= 160 ? 'alerta' : 'ok')
const nivelSpO2 = (v: number): Nivel => (v < 90 ? 'critico' : v < 94 ? 'alerta' : 'ok')
const nivelFR = (v: number): Nivel => (v > 30 || v < 8 ? 'critico' : v > 22 || v < 10 ? 'alerta' : 'ok')
const nivelDor = (v: number): Nivel => (v >= 7 ? 'alerta' : 'ok')

const PESO_NIVEL: Record<Nivel, number> = { ok: 0, alerta: 1, critico: 2 }
type Rastro = { sentido: 'subiu' | 'desceu'; tom: 'pior' | 'melhor' | 'neutro'; ate: number }
const RASTRO_MS = 6000

/**
 * Lembra a última mudança de cada sinal mostrado: a seta fica alguns segundos e a cor diz
 * se o paciente foi para pior (nível mais grave), para melhor ou ficou no mesmo nível.
 */
function useRastros(chaves: string[], valores: number[], niveis: Nivel[], ativo: boolean) {
  const anterior = useRef<{ valores: number[]; niveis: Nivel[] } | undefined>(undefined)
  const [rastros, setRastros] = useState<Record<string, Rastro>>({})
  const assinatura = valores.join('|')
  useEffect(() => {
    const ant = anterior.current
    anterior.current = { valores, niveis }
    if (!ativo || !ant) return
    const agora = Date.now()
    const novos: Record<string, Rastro> = {}
    valores.forEach((v, i) => {
      if (v === ant.valores[i]) return
      const dif = PESO_NIVEL[niveis[i]] - PESO_NIVEL[ant.niveis[i]]
      novos[chaves[i]] = { sentido: v > ant.valores[i] ? 'subiu' : 'desceu', tom: dif > 0 ? 'pior' : dif < 0 ? 'melhor' : 'neutro', ate: agora + RASTRO_MS }
    })
    if (!Object.keys(novos).length) return
    const t0 = window.setTimeout(() => setRastros((r) => ({ ...r, ...novos })), 0)
    const t1 = window.setTimeout(() => setRastros((r) => Object.fromEntries(Object.entries(r).filter(([, x]) => x.ate > Date.now()))), RASTRO_MS + 50)
    return () => {
      window.clearTimeout(t0)
      window.clearTimeout(t1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinatura, ativo])
  return rastros
}

/**
 * Monitor multiparamétrico. Antes da monitorização mostra só os sinais da triagem,
 * sem traçado: o usuário não vê o paciente mudar até monitorizar.
 */
export function Monitor({ atual, triagem, monitorizado }: { atual: Sinais; triagem: Sinais; monitorizado: boolean }) {
  const s = monitorizado ? atual : triagem
  const mudou = (...ks: (keyof Sinais)[]) => monitorizado && ks.some((k) => atual[k] !== triagem[k])
  const ecg = tracado(s.ritmo)
  const periodoECG = ecg.batimentos && s.fc > 0 ? (ecg.batimentos * 60) / s.fc : ecg.batimentos === 0 && s.ritmo === 'fv' ? 0.9 : 0
  const semPulso = s.ritmo === 'fv' || s.ritmo === 'assistolia' || s.ritmo === 'aesp' || s.ritmo === 'tv'
  const valores: { k: (keyof Sinais)[]; rotulo: string; valor: string; unidade: string; cor: string; nivel: Nivel }[] = [
    { k: ['fc'], rotulo: 'FC', valor: String(s.fc), unidade: 'bpm', cor: '#5EE0B5', nivel: nivelFC(s.fc) },
    { k: ['pas', 'pad'], rotulo: 'PA', valor: `${s.pas}/${s.pad}`, unidade: 'mmHg', cor: '#FFC861', nivel: nivelPAS(s.pas) },
    { k: ['spo2'], rotulo: 'SpO₂', valor: String(s.spo2), unidade: '%', cor: '#7CC7FF', nivel: nivelSpO2(s.spo2) },
    { k: ['fr'], rotulo: 'FR', valor: String(s.fr), unidade: 'irpm', cor: '#E9EEF0', nivel: nivelFR(s.fr) },
    { k: ['dor'], rotulo: 'Dor', valor: String(s.dor), unidade: '/10', cor: '#FF9C8F', nivel: nivelDor(s.dor) },
  ]

  const rastros = useRastros(
    valores.map((v) => v.rotulo),
    [s.fc, s.pas, s.spo2, s.fr, s.dor],
    valores.map((v) => v.nivel),
    monitorizado,
  )

  return (
    <section className="monitor" aria-label={monitorizado ? 'Monitor multiparamétrico' : 'Sinais vitais da triagem'}>
      <div className="monitor-topo">
        <span>{monitorizado ? NOME_RITMO[s.ritmo] : 'Triagem · sinais da chegada'}</span>
        {!monitorizado && <span className="monitor-dica">sem monitor</span>}
      </div>
      {monitorizado && (
        <div className="ondas">
          <Onda d={ecg.d} largura={ecg.largura} periodoS={periodoECG} cor="#5EE0B5" rotulo="ECG" />
          {!semPulso && <Onda d={PLETISMOGRAFIA} largura={LARGURA_BATIMENTO} periodoS={s.fc > 0 ? 60 / s.fc : 0} cor="#7CC7FF" rotulo="Pletismografia" />}
        </div>
      )}
      <div className="monitor-valores">
        {valores.map((v) => (
          <div key={v.rotulo} className={`sinal ${v.nivel}${mudou(...v.k) ? ' mudou' : ''}${rastros[v.rotulo] ? ` rastro-${rastros[v.rotulo].tom}` : ''}`}>
            <span className="sinal-rotulo">
              {v.rotulo}
              {rastros[v.rotulo] && (
                <span className={`seta seta-${rastros[v.rotulo].tom}`} key={rastros[v.rotulo].ate}>
                  <Icone nome={rastros[v.rotulo].sentido} tamanho={11} />
                  <span className="visualmente-oculto">{rastros[v.rotulo].sentido === 'subiu' ? ' subiu' : ' desceu'}</span>
                </span>
              )}
            </span>
            <span className="sinal-valor" style={{ color: v.nivel === 'critico' ? '#FF6B5B' : v.cor }}>
              {v.valor}
              <small className={v.unidade.length > 2 ? 'longa' : undefined}>{v.unidade}</small>
            </span>
            {v.nivel !== 'ok' && <span className="visualmente-oculto">{v.nivel === 'critico' ? '(crítico)' : '(alterado)'}</span>}
          </div>
        ))}
      </div>
    </section>
  )
}
