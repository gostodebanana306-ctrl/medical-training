import { useEffect, useState } from 'react'
import type { Estado } from '../motor/simulacao'

type Mensagem = Estado['conversa'][number]

/** Quem "fala" na conversa e por isso ganha o indicador de digitação antes de aparecer. */
function falante(m: Mensagem): boolean {
  return !m.separador && m.de !== 'medico' && m.de !== 'sistema'
}

/** Tempo de "digitação": cresce com o tamanho da fala, dentro de limites curtos. */
function pausaDe(m: Mensagem, fila: number): number {
  const base = Math.min(1100, 380 + m.texto.length * 9)
  // muitas mensagens de uma vez (depois de aguardar, por exemplo): anda mais depressa
  return fila > 2 ? Math.min(base, 320) : base
}

export function movimentoReduzido(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Apresentação da conversa: as mensagens novas do paciente e da equipe aparecem
 * depois de um instante de "digitando…". O estado do jogo já tem a resposta; aqui
 * só se decide quando mostrá-la. Médico, sistema e separadores aparecem na hora.
 * Sem animação (movimento reduzido ou `imediato`), tudo aparece na hora.
 */
export function useRevelacao(conversa: Mensagem[], imediato: boolean): { visiveis: number; digitando?: Mensagem } {
  const total = conversa.length
  const [reveladas, setReveladas] = useState(total)
  const semEspera = imediato || movimentoReduzido()

  // o que já pode aparecer: as reveladas e, em seguida, tudo que não é fala
  let visiveis = semEspera ? total : Math.min(reveladas, total)
  while (visiveis < total && !falante(conversa[visiveis])) visiveis++
  const digitando = visiveis < total ? conversa[visiveis] : undefined

  useEffect(() => {
    if (!digitando) return
    const id = window.setTimeout(() => setReveladas(visiveis + 1), pausaDe(digitando, total - visiveis))
    return () => window.clearTimeout(id)
  }, [digitando, visiveis, total])

  return { visiveis, digitando }
}
