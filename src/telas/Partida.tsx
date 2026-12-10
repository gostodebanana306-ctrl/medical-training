import { useMemo, useState } from 'react'
import type { Caso } from '../motor/esquemas'
import type { Conteudo } from '../motor/validar'
import { agir, iniciar, type Contexto, type Estado } from '../motor/simulacao'
import { avaliar } from '../motor/avaliar'
import { ImpressaoInicial } from './ImpressaoInicial'
import { Atendimento } from './Atendimento'
import { Debriefing } from './Debriefing'

/** Uma partida de um caso: impressão inicial → atendimento → debriefing. */
export function Partida({ caso, conteudo, aoSair }: { caso: Caso; conteudo: Conteudo; aoSair: () => void }) {
  const ctx: Contexto = useMemo(() => ({ caso, conteudo }), [caso, conteudo])
  const [estado, setEstado] = useState<Estado>(() => iniciar(caso))
  const [comecou, setComecou] = useState(false)

  const sair = () => {
    if (!comecou || estado.encerrado || window.confirm('Sair do caso? O atendimento será perdido.')) aoSair()
  }

  if (!comecou)
    return (
      <ImpressaoInicial
        caso={caso}
        aoVoltar={aoSair}
        aoConfirmar={(impressao, achados) => {
          setEstado(agir(iniciar(caso), `impressao:${impressao}`, ctx, { achados }).estado)
          setComecou(true)
        }}
      />
    )

  if (estado.encerrado)
    return (
      <Debriefing
        ctx={ctx}
        estado={estado}
        avaliacao={avaliar(estado, ctx)}
        aoSair={aoSair}
        aoRepetir={() => {
          setEstado(iniciar(caso))
          setComecou(false)
        }}
      />
    )

  return <Atendimento ctx={ctx} estado={estado} setEstado={setEstado} aoVoltar={sair} />
}
