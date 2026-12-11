import { PENALIDADE_DOSE, type Avaliacao, type ItemAvaliado } from '../motor/avaliar'
import { useMemo } from 'react'
import { descreverReceita, formatarMinuto, momentoNoCaso, nomeDoAlvo, type Contexto, type Estado } from '../motor/simulacao'
import { detalheDoPasso, jogar } from '../motor/robo'
import { NOME_CATEGORIA, NOME_NIVEL } from './rotulos'

const NOME_IMPRESSAO: Record<string, string> = { estavel: 'Estável', 'potencialmente-grave': 'Potencialmente grave', grave: 'Grave' }

function Item({ i }: { i: ItemAvaliado }) {
  const marca = { cumprido: '✔', atrasado: '◐', 'nao-cumprido': '✘', evitado: '✔', cometido: '✘' }[i.status]
  const pontos = i.pontos > 0 ? `+${i.pontos}` : i.pontos < 0 ? `${i.pontos}` : ''
  return (
    <li className={`item-debrief ${i.status}`}>
      <span className="marca" aria-hidden="true">
        {marca}
      </span>
      <div>
        <p>{i.item.feedback}</p>
        {pontos && <small>{pontos} pontos</small>}
        {i.status === 'nao-cumprido' && <small>{i.item.tipo === 'obrigatorio' ? 'Obrigatório' : 'Desejável'} · valia {i.item.peso} pontos</small>}
      </div>
    </li>
  )
}

function mensagemGeral(a: Avaliacao): string {
  if (a.errosCriticos.length) return 'Houve um erro crítico neste atendimento. Vamos entender o que aconteceu, porque na vida real ele custaria caro ao paciente.'
  if (a.nota >= 90) return 'Excelente condução! Você reconheceu a gravidade e fez o que importa no tempo certo.'
  if (a.nota >= 70) return 'Boa condução, com alguns pontos para ajustar. Veja abaixo o que faltou.'
  if (a.nota >= 50) return 'Você acertou parte do caminho, mas perdeu pontos importantes. Vale jogar de novo depois de ler o debriefing.'
  return 'Este caso ficou difícil. Leia com calma os pontos abaixo e tente de novo: é assim que se aprende.'
}

export function Debriefing({ ctx, estado, avaliacao: a, aoRepetir, aoSair }: { ctx: Contexto; estado: Estado; avaliacao: Avaliacao; aoRepetir: () => void; aoSair: () => void }) {
  const { caso, conteudo } = ctx
  const grupo = (f: (i: ItemAvaliado) => boolean) => a.itens.filter(f)
  const bem = grupo((i) => i.status === 'cumprido')
  const tarde = grupo((i) => i.status === 'atrasado')
  const faltou = grupo((i) => i.status === 'nao-cumprido').sort((x, y) => (x.item.tipo === 'obrigatorio' ? -1 : 1) - (y.item.tipo === 'obrigatorio' ? -1 : 1))
  const evitar = grupo((i) => i.status === 'cometido')
  const nomeDx = (id: string) => conteudo.diagnosticos.find((d) => d.id === id)?.nome ?? id
  const cor = a.errosCriticos.length ? '#B42318' : a.nota >= 70 ? '#0E7C6B' : '#B45309'
  const caminho = useMemo(() => {
    if (!caso.caminho_ideal) return undefined
    try {
      return jogar(ctx, caso.caminho_ideal).linha.map(({ passo, minuto }) => {
        if (typeof passo !== 'string' && 'aguardar' in passo) return { minuto, texto: `Aguardar ${passo.aguardar} min`, nota: passo.nota }
        const { acao, detalhe } = detalheDoPasso(passo)
        const rx = detalhe?.prescricao
        const nome = acao!.startsWith('impressao:') ? `Impressão: ${NOME_IMPRESSAO[acao!.split(':')[1]]}` : nomeDoAlvo(acao!, ctx)
        const texto = rx ? descreverReceita(nome, rx) : nome
        return { minuto, texto, nota: typeof passo === 'string' ? undefined : passo.nota }
      })
    } catch {
      return undefined
    }
  }, [caso, ctx])

  return (
    <div className="tela debriefing">
      <header className="debrief-topo">
        <div className="preceptora" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="56" height="56">
            <circle cx="32" cy="32" r="32" fill="#E6F2EF" />
            <path d="M12 64c2-14 10-20 20-20s18 6 20 20Z" fill="#FFFFFF" />
            <path d="M26 44l6 8 6-8" fill="none" stroke="#0E7C6B" strokeWidth="2" />
            <ellipse cx="32" cy="28" rx="11" ry="13" fill="#C48A68" />
            <path d="M20 28c0-12 6-17 12-17s13 5 13 17c-3-6-8-9-13-9s-9 3-12 9z" fill="#3A2A22" />
            <path d="M27 33q5 3 10 0" fill="none" stroke="#7A4433" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <p className="marca">Debriefing · Dra. Helena</p>
          <h1>{caso.titulo}</h1>
        </div>
      </header>

      <section className="nota-cartao" style={{ borderColor: cor }}>
        <div className="nota" style={{ color: cor }}>
          {a.nota}
          <small>/100</small>
        </div>
        <p>{mensagemGeral(a)}</p>
        <p className="dica">
          Nível {NOME_NIVEL[estado.nivel].nome.toLowerCase()} · tempo de atendimento {formatarMinuto(a.duracaoMin)} ·{' '}
          {estado.motivoFim === 'tempo' ? 'o tempo acabou' : 'encerrado por você'}
          {a.dicasUsadas > 0 && ` · ${a.dicasUsadas} dica(s) usada(s)`}
        </p>
      </section>

      {caso.pontos_chave && (
        <section className="bloco levar">
          <h2>Para levar para casa</h2>
          <ol>
            {caso.pontos_chave.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </section>
      )}

      {a.marcos.length > 0 && (
        <section className="bloco">
          <h2>Metas de tempo</h2>
          <ul className="marcos">
            {a.marcos.map((m) => {
              const escala = Math.max((m.meta ?? 0) * 1.6, (m.minuto ?? 0) * 1.1, 10)
              const ok = m.minuto !== undefined && (m.meta === undefined || m.minuto <= m.meta + 1e-9)
              return (
                <li key={m.rotulo}>
                  <div className="marco-cabeca">
                    <strong>{m.rotulo}</strong>
                    <span className={ok ? 'ok' : 'falhou'}>
                      {m.minuto === undefined ? 'não feito' : `você: ${formatarMinuto(m.minuto)}`}
                      {m.meta !== undefined && ` · meta: até ${m.meta} min`}
                    </span>
                  </div>
                  <div className="marco-trilho" aria-hidden="true">
                    {m.meta !== undefined && <span className="marco-meta" style={{ left: `${(m.meta / escala) * 100}%` }} />}
                    {m.minuto !== undefined && (
                      <span className={`marco-voce ${ok ? 'ok' : 'falhou'}`} style={{ width: `${Math.min(100, (m.minuto / escala) * 100)}%` }} />
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="bloco">
        <h2>Por área</h2>
        <ul className="categorias">
          {a.categorias.map((c) => (
            <li key={c.categoria}>
              <span>{NOME_CATEGORIA[c.categoria] ?? c.categoria}</span>
              <div className="barra" role="img" aria-label={`${c.obtidos} de ${c.possiveis} pontos`}>
                <span style={{ width: `${c.possiveis ? (c.obtidos / c.possiveis) * 100 : 0}%` }} />
              </div>
              <small>
                {c.obtidos.toLocaleString('pt-BR')}/{c.possiveis}
              </small>
            </li>
          ))}
        </ul>
      </section>

      {a.falas.length > 0 && (
        <section className="bloco">
          <h2>Comunicação</h2>
          <ul className="falas-debrief">
            {a.falas.map((f) => {
              const otima = f.escolhida?.nota === 1
              return (
                <li key={f.id} className={otima ? 'ok' : 'ajustar'}>
                  <p className="fala-paciente">“{f.texto}”</p>
                  {f.escolhida ? (
                    <>
                      <p>
                        <strong>Você:</strong> “{f.escolhida.texto}”
                      </p>
                      <p className="dica">{f.escolhida.feedback}</p>
                    </>
                  ) : (
                    <p className="dica">Esse momento não aconteceu ou ficou sem resposta.</p>
                  )}
                  {!otima && (
                    <p className="melhor">
                      <strong>Uma resposta melhor:</strong> “{f.melhor.texto}”
                    </p>
                  )}
                  <small>
                    {f.pontos.toLocaleString('pt-BR')}/{f.peso} pontos
                  </small>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {a.errosCriticos.length > 0 && (
        <section className="bloco bloco-critico">
          <h2>Erro crítico</h2>
          <ul>{a.errosCriticos.map((i) => <Item key={i.item.id} i={i} />)}</ul>
        </section>
      )}

      <section className="bloco">
        <h2>Impressão inicial</h2>
        <p>
          Você marcou <strong>{a.impressao.escolhida ? NOME_IMPRESSAO[a.impressao.escolhida] : '—'}</strong>; a esperada era{' '}
          <strong>{NOME_IMPRESSAO[a.impressao.esperada]}</strong>.
        </p>
        {a.impressao.achadosNotados.length > 0 && <p>✔ Notou: {a.impressao.achadosNotados.join(', ')}.</p>}
        {a.impressao.achadosPerdidos.length > 0 && <p>✘ Passou despercebido: {a.impressao.achadosPerdidos.join(', ')}.</p>}
        {a.impressao.distratoresMarcados.length > 0 && <p>⚠ Marcou, mas não estava presente: {a.impressao.distratoresMarcados.join(', ')}.</p>}
      </section>

      <section className="bloco">
        <h2>Diagnóstico</h2>
        <p>
          {a.diagnostico.dados.length ? `Sua hipótese: ${a.diagnostico.dados.map(nomeDx).join(', ')}. ` : 'Você não registrou hipótese diagnóstica. '}
          {a.diagnostico.acertou ? '✔ Correto.' : `O diagnóstico era ${nomeDx(a.diagnostico.principal)}.`}
        </p>
        {caso.diagnostico.diferenciais.length > 0 && <p className="dica">Diferenciais a considerar: {caso.diagnostico.diferenciais.map(nomeDx).join(', ')}.</p>}
      </section>

      {a.escores.map(({ id, conferencia }) => {
        const escore = ctx.conteudo.escores.find((x) => x.id === id)
        if (!escore) return null
        const rotuloOpcao = (itemId: string, pontos: number) =>
          escore.itens.find((i) => i.id === itemId)?.opcoes.find((o) => o.pontos === pontos)?.rotulo ?? String(pontos)
        return (
          <section className="bloco" key={id}>
            <h2>{escore.nome}</h2>
            {!conferencia ? (
              <p>Você não calculou o {escore.nome}.</p>
            ) : (
              <>
                <p>
                  {escore.tipo === 'classificacao' ? (
                    <>
                      Sua classificação: <strong>{conferencia.faixa}</strong>.
                    </>
                  ) : (
                    <>
                      Seu total: <strong>{conferencia.total}</strong>
                      {conferencia.faixa && ` (${conferencia.faixa})`}.
                    </>
                  )}{' '}
                  {conferencia.certo ? '✔ Preenchimento correto.' : 'Alguns itens divergem do esperado:'}
                </p>
                <ul className="escore-conferencia">
                  {conferencia.itens.map((i) => {
                    const item = escore.itens.find((x) => x.id === i.id)!
                    const ok = !i.aceitos || i.aceitos.includes(i.dado)
                    return (
                      <li key={i.id} className={ok ? 'cumprido' : 'nao-cumprido'}>
                        <span className="marca">{ok ? '✔' : '✘'}</span>
                        <span>
                          <strong>{item.rotulo}:</strong> {rotuloOpcao(i.id, i.dado)} ({i.dado})
                          {!ok && i.aceitos && <> · esperado: {i.aceitos.map((v) => `${rotuloOpcao(i.id, v)} (${v})`).join(' ou ')}</>}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </section>
        )
      })}

      {faltou.length > 0 && (
        <section className="bloco">
          <h2>O que faltou</h2>
          <ul>{faltou.map((i) => <Item key={i.item.id} i={i} />)}</ul>
        </section>
      )}
      {tarde.length > 0 && (
        <section className="bloco">
          <h2>{caso.consultas ? 'Feito, mas fora da hora certa (vale metade)' : 'Feito, mas fora do tempo (vale metade)'}</h2>
          <ul>{tarde.map((i) => <Item key={i.item.id} i={i} />)}</ul>
        </section>
      )}
      {(evitar.filter((i) => i.item.tipo !== 'erro-critico').length > 0 || a.doses.length > 0) && (
        <section className="bloco">
          <h2>Cuidado</h2>
          <ul>
            {evitar
              .filter((i) => i.item.tipo !== 'erro-critico')
              .map((i) => (
                <Item key={i.item.id} i={i} />
              ))}
            {a.doses.map((d, k) => (
              <li key={k} className="item-debrief cometido">
                <span className="marca">✘</span>
                <div>
                  <p>
                    {d.medicamento} {d.dada} ({caso.consultas ? momentoNoCaso(caso, d.minuto) : `aos ${formatarMinuto(d.minuto)}`}). Esperado: {d.problema}.
                  </p>
                  <small>−{PENALIDADE_DOSE} pontos</small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {bem.length > 0 && (
        <section className="bloco">
          <h2>O que você fez bem</h2>
          <ul>{bem.map((i) => <Item key={i.item.id} i={i} />)}</ul>
        </section>
      )}

      {caminho && (
        <details className="bloco caminho">
          <summary>Ver o caminho ideal</summary>
          <ol>
            {caminho.map((p, i) => (
              <li key={i}>
                <time>{momentoNoCaso(caso, p.minuto)}</time>
                <div>
                  <span>{p.texto}</span>
                  {p.nota && <small>{p.nota}</small>}
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}

      <section className="bloco referencias">
        <h2>Referências</h2>
        <ul>
          {caso.referencias.map((r) => (
            <li key={r.id}>
              {r.url ? (
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.documento}
                </a>
              ) : (
                r.documento
              )}
            </li>
          ))}
        </ul>
        <p className="dica">
          Caso fictício, para treino. {caso.status !== 'aprovado' && 'Conteúdo ainda em revisão médica.'}
        </p>
      </section>

      <div className="linha rodape-debrief">
        <button type="button" className="botao-secundario" onClick={aoSair}>
          Outros casos
        </button>
        <button type="button" className="botao-principal" onClick={aoRepetir}>
          Jogar de novo
        </button>
      </div>
    </div>
  )
}
