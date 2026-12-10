/** Medidas da ficha do consultório (UBS). */
import { achadosDaConsulta, type Contexto, type Estado } from '../motor/simulacao'

/** Manobras cujo resultado vai para a ficha. */
export const MEDIDAS_DA_FICHA = ['cardio.pa_tecnica', 'cardio.pa_bracos', 'geral.antropometria', 'cardio.pa_ortostatica']

/** PA para o visor do aparelho: a média da medida com técnica, senão a do braço direito. */
export function paNoVisor(estado: Estado, ctx: Contexto): string | undefined {
  const medidas = achadosDaConsulta(estado, ctx, ['cardio.pa_tecnica', 'cardio.pa_bracos'])
  for (const m of medidas) {
    const media = m.texto.match(/Média[^:]*:\s*(\d{2,3}\/\d{2,3})/)
    if (media) return media[1]
    const primeira = m.texto.match(/(\d{2,3}\/\d{2,3})/)
    if (primeira) return primeira[1]
  }
  return undefined
}
