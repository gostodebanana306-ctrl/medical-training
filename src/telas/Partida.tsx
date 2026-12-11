import { useEffect, useMemo, useRef, useState } from 'react'
import type { Caso, Nivel } from '../motor/esquemas'
import type { Conteudo } from '../motor/validar'
import { agir, iniciar, type Contexto, type Estado } from '../motor/simulacao'
import { avaliar } from '../motor/avaliar'
import { ImpressaoInicial } from './ImpressaoInicial'
import { Atendimento } from './Atendimento'
import { Debriefing } from './Debriefing'
import { Folha } from '../componentes/Folha'
import { registrarResultado } from '../progresso'

/** Uma partida de um caso: impressão inicial → atendimento → debriefing. */
export function Partida({ caso, conteudo, nivel, aoSair, proximo }: { caso: Caso; conteudo: Conteudo; nivel: Nivel; aoSair: () => void; proximo?: { titulo: string; ir: () => void } }) {
  const ctx: Contexto = useMemo(() => ({ caso, conteudo }), [caso, conteudo])
  const [estado, setEstado] = useState<Estado>(() => iniciar(caso, nivel))
  const [comecou, setComecou] = useState(false)
  const [confirmarSaida, setConfirmarSaida] = useState(false)
  const avaliacao = useMemo(() => (estado.encerrado ? avaliar(estado, ctx) : undefined), [estado, ctx])

  // guarda a nota uma vez por partida terminada (a repetição cria um novo estado)
  const salvo = useRef<Estado>(undefined)
  useEffect(() => {
    if (!avaliacao || salvo.current === estado) return
    salvo.current = estado
    registrarResultado(caso.id, nivel, avaliacao.nota)
  }, [avaliacao, estado, caso.id, nivel])

  if (!comecou)
    return (
      <ImpressaoInicial
        caso={caso}
        aoVoltar={aoSair}
        aoConfirmar={(impressao, achados) => {
          setEstado(agir(iniciar(caso, nivel), `impressao:${impressao}`, ctx, { achados }).estado)
          setComecou(true)
        }}
      />
    )

  if (avaliacao)
    return (
      <Debriefing
        ctx={ctx}
        estado={estado}
        avaliacao={avaliacao}
        aoSair={aoSair}
        proximo={proximo}
        aoRepetir={() => {
          setEstado(iniciar(caso, nivel))
          setComecou(false)
        }}
      />
    )

  return (
    <>
      <Atendimento ctx={ctx} estado={estado} setEstado={setEstado} aoVoltar={() => setConfirmarSaida(true)} />
      {confirmarSaida && (
        <Folha titulo="Sair do caso?" aoFechar={() => setConfirmarSaida(false)}>
          <p className="dica">O atendimento em andamento será perdido.</p>
          <div className="linha">
            <button type="button" className="botao-secundario" onClick={() => setConfirmarSaida(false)}>
              Continuar o caso
            </button>
            <button type="button" className="botao-principal" onClick={aoSair}>
              Sair
            </button>
          </div>
        </Folha>
      )}
    </>
  )
}
