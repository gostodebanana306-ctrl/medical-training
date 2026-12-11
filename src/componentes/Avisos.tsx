import { useEffect } from 'react'
import { Icone, type NomeIcone } from './Icone'

export type Aviso = { id: number; texto: string; icone: NomeIcone; tom: 'info' | 'equipe' | 'perigo'; acao?: { rotulo: string; fazer: () => void } }

const DURACAO_MS = 4500

function AvisoItem({ aviso, dispensar }: { aviso: Aviso; dispensar: (id: number) => void }) {
  useEffect(() => {
    const t = window.setTimeout(() => dispensar(aviso.id), DURACAO_MS)
    return () => window.clearTimeout(t)
  }, [aviso.id, dispensar])
  return (
    <div className={`aviso aviso-${aviso.tom}`} role="status">
      <Icone nome={aviso.icone} tamanho={18} />
      <span className="aviso-texto">{aviso.texto}</span>
      {aviso.acao && (
        <button
          type="button"
          className="aviso-acao"
          onClick={() => {
            aviso.acao!.fazer()
            dispensar(aviso.id)
          }}
        >
          {aviso.acao.rotulo}
        </button>
      )}
      <button type="button" className="aviso-fechar" aria-label="Dispensar aviso" onClick={() => dispensar(aviso.id)}>
        <Icone nome="fechar" tamanho={14} />
      </button>
    </div>
  )
}

export function Avisos({ avisos, dispensar }: { avisos: Aviso[]; dispensar: (id: number) => void }) {
  if (!avisos.length) return null
  return (
    <div className="avisos" aria-live="polite">
      {avisos.map((a) => (
        <AvisoItem key={a.id} aviso={a} dispensar={dispensar} />
      ))}
    </div>
  )
}
