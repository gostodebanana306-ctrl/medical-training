import { MINUTOS_POR_DIA, consultasDo, descreverReceita, infusoesCorrendo, momentoNoCaso, nomeDoAlvo, prescreveReceita, resumoEscore, separar, ultimaConsulta, type Contexto, type Estado, type Registro } from '../motor/simulacao'
import { nomeUnidade } from '../motor/doses'

const TIPO: Record<string, string> = {
  impressao: 'Impressão',
  perguntar: 'Anamnese',
  examinar: 'Exame físico',
  'pedir-exame': 'Exame pedido',
  prescrever: 'Medicação',
  receitar: 'Receita',
  reavaliar: 'Reavaliação',
  escore: 'Escore',
  procedimento: 'Procedimento',
  diagnostico: 'Hipótese',
  destino: 'Destino',
  orientar: 'Orientação',
  falar: 'Você disse',
  agendar: 'Retorno agendado',
}

function descrever(r: Pick<Registro, 'acao' | 'detalhe' | 'conferenciaEscore'>, ctx: Contexto): string {
  const [tipo, alvo] = separar(r.acao)
  if (tipo === 'impressao') return { estavel: 'Estável', 'potencialmente-grave': 'Potencialmente grave', grave: 'Grave' }[alvo] ?? alvo
  const nome = nomeDoAlvo(r.acao, ctx)
  const escore = tipo === 'escore' ? ctx.conteudo.escores.find((x) => x.id === alvo) : undefined
  if (r.conferenciaEscore && escore) return `${nome}: ${resumoEscore(escore, r.conferenciaEscore)}`
  const rx = r.detalhe?.prescricao
  return rx ? descreverReceita(nome, rx) : nome
}

/** "O que já fiz": ordens em andamento, exames, medicações e a linha do tempo. */
export function Prontuario({ estado, ctx, abrirResultado }: { estado: Estado; ctx: Contexto; abrirResultado: (id: string) => void }) {
  const m = estado.minuto
  const receita = prescreveReceita(ctx)
  const quando = (minuto: number) => momentoNoCaso(ctx.caso, minuto)
  const exames = estado.exames
  const meds = estado.registros.filter((r) => r.acao.startsWith('prescrever:'))
  const receitados = estado.registros.filter((r) => r.acao.startsWith('receitar:') && r.minuto >= consultasDo(ctx.caso)[estado.consulta].inicio - 1e-9)
  const linha = estado.registros.filter((r) => !r.acao.startsWith('perguntar:'))
  const perguntas = estado.registros.filter((r) => r.acao.startsWith('perguntar:')).length
  const infusoes = infusoesCorrendo(estado, ctx)

  return (
    <div className="prontuario">
      {estado.ordens.length > 0 && (
        <section>
          <h3>Em andamento</h3>
          <ul>
            {estado.ordens.map((o, i) => (
              <li key={i} className="em-andamento">
                <span>{descrever(o, ctx)}</span>
                <small>{o.executaEm === undefined ? 'aguardando acesso venoso' : `~${Math.max(1, Math.ceil(o.executaEm - m))} min`}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {infusoes.length > 0 && (
        <section>
          <h3>Infusões correndo</h3>
          <ul>
            {infusoes.map((i) => (
              <li key={i.id} className="infusao">
                <span>
                  {i.nome} · {i.prescricao.dose.toLocaleString('pt-BR')} {nomeUnidade(i.prescricao.unidade)}
                </span>
                <small>desde {quando(i.desde)}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3>Exames</h3>
        {exames.length === 0 ? (
          <p className="dica">Nenhum exame pedido.</p>
        ) : (
          <ul>
            {exames.map((e) => {
              const pronto = e.prontoEm <= m + 1e-9
              const nome = ctx.conteudo.exames.find((x) => x.id === e.id)?.nome ?? e.id
              return (
                <li key={e.id}>
                  {pronto ? (
                    <button type="button" className="link-linha" onClick={() => abrirResultado(e.id)}>
                      <span>{nome}</span>
                      <small>ver resultado</small>
                    </button>
                  ) : (
                    <>
                      <span>{nome}</span>
                      <small>
                        {e.prontoEm - m >= MINUTOS_POR_DIA
                          ? ultimaConsulta(estado, ctx)
                            ? `sai em ~${Math.round((e.prontoEm - m) / MINUTOS_POR_DIA)} dias, depois do atendimento`
                            : 'chega no retorno'
                          : `sai em ~${Math.max(1, Math.ceil(e.prontoEm - m))} min`}
                      </small>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {!receita && (
        <section>
          <h3>Medicações administradas</h3>
          {meds.length === 0 ? (
            <p className="dica">Nenhuma ainda.</p>
          ) : (
            <ul>
              {meds.map((r, i) => (
                <li key={i}>
                  <span>{descrever(r, ctx)}</span>
                  <small>{quando(r.minuto)}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {(receita || receitados.length > 0) && (
        <section>
          <h3>{receita ? 'Receita' : 'Receita de alta'}</h3>
          {receitados.length === 0 ? (
            <p className="dica">Nada receitado nesta consulta.</p>
          ) : (
            <ul>
              {receitados.map((r, i) => (
                <li key={i}>
                  <span>{descrever(r, ctx)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section>
        <h3>Linha do tempo</h3>
        <ol className="linha-tempo">
          {linha.map((r, i) => (
            <li key={i}>
              <time>{quando(r.minuto)}</time>
              <span>
                <small>{TIPO[separar(r.acao)[0]]}</small> {descrever(r, ctx)}
              </span>
            </li>
          ))}
          {perguntas > 0 && (
            <li>
              <time>·</time>
              <span>
                <small>Anamnese</small> {perguntas} pergunta(s) feitas
              </span>
            </li>
          )}
        </ol>
      </section>
    </div>
  )
}
