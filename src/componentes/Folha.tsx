import { useEffect, useRef, useState, type ReactNode } from 'react'
import { normalizar } from '../motor/texto'
import { Icone } from './Icone'

/** Painel que sobe de baixo (bottom sheet) com as opções de uma ação. */
export function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const fechar = useRef(aoFechar)
  useEffect(() => {
    fechar.current = aoFechar
  })
  // só ao abrir: foca a folha (sem roubar o foco a cada nova renderização, como as do relógio)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current()
    window.addEventListener('keydown', esc)
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus()
    return () => window.removeEventListener('keydown', esc)
  }, [])
  return (
    <div className="folha-fundo" onClick={aoFechar}>
      <div className="folha" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="folha-cabeca">
          <h2>{titulo}</h2>
          <button type="button" className="fechar" aria-label="Fechar" onClick={aoFechar}>
            <Icone nome="fechar" tamanho={18} />
          </button>
        </div>
        <div className="folha-conteudo">{children}</div>
      </div>
    </div>
  )
}

export type ItemLista = { id: string; nome: string; sinonimos?: string[]; detalhe?: ReactNode; desabilitado?: boolean; grupo?: string }

/** Lista com campo de busca (nome e sinônimos, sem acento). */
export function ListaBusca({ itens, aoEscolher, placeholder }: { itens: ItemLista[]; aoEscolher: (id: string) => void; placeholder: string }) {
  const [busca, setBusca] = useState('')
  const q = normalizar(busca)
  const filtrados = q ? itens.filter((i) => [i.nome, ...(i.sinonimos ?? [])].some((n) => normalizar(n).includes(q))) : itens
  return (
    <>
      {itens.length > 6 && (
        <input className="busca" type="search" placeholder={placeholder} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={placeholder} />
      )}
      <ul className="lista-acoes">
        {filtrados.map((i, k) => {
          const cabeca = i.grupo && i.grupo !== filtrados[k - 1]?.grupo ? i.grupo : undefined
          return (
            <li key={i.id}>
              {cabeca && <div className="lista-grupo">{cabeca}</div>}
              <button type="button" className="item-acao" disabled={i.desabilitado} onClick={() => aoEscolher(i.id)}>
                <span>{i.nome}</span>
                {i.detalhe && <small>{i.detalhe}</small>}
              </button>
            </li>
          )
        })}
        {!filtrados.length && <li className="vazio">Nada encontrado.</li>}
      </ul>
    </>
  )
}
