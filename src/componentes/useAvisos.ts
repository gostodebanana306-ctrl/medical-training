import { useCallback, useRef, useState } from 'react'
import type { Aviso } from './Avisos'

const MAXIMO = 2

/** Fila de avisos flutuantes (toasts): somem sozinhos e nunca passam de dois na tela. */
export function useAvisos() {
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const proximo = useRef(1)
  const avisar = useCallback((a: Omit<Aviso, 'id'>) => {
    const id = proximo.current++
    setAvisos((lista) => [...lista, { ...a, id }].slice(-MAXIMO))
  }, [])
  const dispensar = useCallback((id: number) => setAvisos((lista) => lista.filter((a) => a.id !== id)), [])
  return { avisos, avisar, dispensar }
}
