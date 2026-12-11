import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AncoraFolha } from './ancoraFolha'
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
  const ancora = useContext(AncoraFolha)
  const folha = (
    <div className={`folha-fundo${ancora ? ' lateral' : ''}`} onClick={aoFechar}>
      <div className="folha" role="dialog" aria-modal={ancora ? undefined : true} aria-label={titulo} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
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
  return ancora ? createPortal(folha, ancora) : folha
}

export type ItemLista = {
  id: string
  nome: string
  sinonimos?: string[]
  detalhe?: ReactNode
  desabilitado?: boolean
  grupo?: string
  /** Já feito/pedido/dado: ganha a marca ✓ além do texto do detalhe. */
  feito?: boolean
  /** Resultado novo ou algo que pede atenção. */
  destaque?: boolean
}

/**
 * Lista com campo de busca (nome e sinônimos, sem acento). Listas longas com 3 ou mais
 * grupos ganham filtros em fichas; escrever na busca procura em todos os grupos.
 */
export function ListaBusca({ itens, aoEscolher, placeholder }: { itens: ItemLista[]; aoEscolher: (id: string) => void; placeholder: string }) {
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<string>()
  const q = normalizar(busca)
  const grupos = [...new Set(itens.map((i) => i.grupo).filter((g): g is string => !!g))]
  const comFiltros = itens.length > 8 && grupos.length >= 3
  const filtrados = q
    ? itens.filter((i) => [i.nome, ...(i.sinonimos ?? [])].some((n) => normalizar(n).includes(q)))
    : filtro
      ? itens.filter((i) => i.grupo === filtro)
      : itens
  return (
    <>
      {itens.length > 6 && (
        <div className="busca-fixa">
          <input
            className="busca"
            type="search"
            placeholder={placeholder}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label={placeholder}
          />
          {comFiltros && !q && (
            <div className="filtros" role="group" aria-label="Filtrar por grupo">
              <button type="button" className="filtro" aria-pressed={!filtro} onClick={() => setFiltro(undefined)}>
                Todos
              </button>
              {grupos.map((g) => (
                <button key={g} type="button" className="filtro" aria-pressed={filtro === g} onClick={() => setFiltro(filtro === g ? undefined : g)}>
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <ul className="lista-acoes">
        {filtrados.map((i, k) => {
          const cabeca = !filtro && i.grupo && i.grupo !== filtrados[k - 1]?.grupo ? i.grupo : undefined
          return (
            <li key={i.id}>
              {cabeca && <div className="lista-grupo">{cabeca}</div>}
              <button
                type="button"
                className={`item-acao${i.feito ? ' feito' : ''}${i.destaque ? ' destaque' : ''}`}
                disabled={i.desabilitado}
                onClick={() => aoEscolher(i.id)}
              >
                <span className="item-nome">
                  {i.feito && <Icone nome="check" tamanho={16} />}
                  {i.nome}
                </span>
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
