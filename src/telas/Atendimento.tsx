import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { DESTINOS, UNIDADES_DOSE, type Medicamento } from '../motor/esquemas'
import {
  MAX_DICAS,
  VELOCIDADE_RELOGIO,
  agir,
  aguardar,
  monitorizado,
  nomeEnfermagem,
  pedirDica,
  resultadoExame,
  type Contexto,
  type Detalhe,
  type Estado,
} from '../motor/simulacao'
import { criarIndice, entender, type Candidato } from '../motor/entender'
import { CabecalhoCaso } from '../componentes/CabecalhoCaso'
import { CenaPaciente } from '../componentes/CenaPaciente'
import { Monitor } from '../componentes/Monitor'
import { Folha, ListaBusca } from '../componentes/Folha'
import { Icone, type NomeIcone } from '../componentes/Icone'
import { Prontuario } from '../componentes/Prontuario'
import { NOME_DESTINO, NOME_GRUPO, NOME_VIA } from './rotulos'

type Painel =
  | 'examinar'
  | 'exames'
  | 'prescrever'
  | 'procedimentos'
  | 'decidir'
  | 'roteiro'
  | 'prontuario'
  | { resultado: string }
  | { prescrever: string }

type Props = { ctx: Contexto; estado: Estado; setEstado: Dispatch<SetStateAction<Estado>>; aoVoltar: () => void }

/** Tela larga o suficiente para duas colunas (paciente | conversa)? */
function useTelaLarga() {
  const consulta = '(min-width: 900px)'
  const [larga, setLarga] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(consulta).matches)
  useEffect(() => {
    const mq = window.matchMedia?.(consulta)
    if (!mq) return
    const ouvir = () => setLarga(mq.matches)
    mq.addEventListener('change', ouvir)
    return () => mq.removeEventListener('change', ouvir)
  }, [])
  return larga
}

export function Atendimento({ ctx, estado, setEstado, aoVoltar }: Props) {
  const { caso, conteudo } = ctx
  const [painel, setPainel] = useState<Painel>()
  const [texto, setTexto] = useState('')
  const [duvida, setDuvida] = useState<{ pergunta: string; opcoes: Candidato[] }>()
  const [palcoAberto, setPalcoAberto] = useState(true)
  const [pausado, setPausado] = useState(false)
  const indice = useMemo(() => criarIndice(conteudo.ontologia), [conteudo.ontologia])
  const fimConversa = useRef<HTMLDivElement>(null)
  const larga = useTelaLarga()
  const monit = monitorizado(estado)
  const nivel = estado.nivel
  const velocidade = VELOCIDADE_RELOGIO[nivel]
  const podePausar = nivel === 'padrao'

  // relógio em tempo real (padrão e plantão)
  useEffect(() => {
    if (!velocidade || pausado) return
    const id = window.setInterval(() => setEstado((e) => aguardar(e, velocidade / 60, ctx)), 1000)
    return () => window.clearInterval(id)
  }, [velocidade, pausado, ctx, setEstado])

  useEffect(() => {
    fimConversa.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [estado.conversa.length, duvida])

  const fazer = (acao: string, detalhe?: Detalhe) => {
    setEstado((e) => agir(e, acao, ctx, detalhe).estado)
    setPainel(undefined)
  }

  const perguntar = (ev: React.FormEvent) => {
    ev.preventDefault()
    const p = texto.trim()
    if (!p) return
    const r = entender(p, indice)
    setTexto('')
    if (r.tipo === 'entendido') {
      setDuvida(undefined)
      fazer(`perguntar:${r.intencao.id}`, { pergunta: p })
    } else if (r.tipo === 'duvida' && nivel !== 'plantao') {
      setDuvida({ pergunta: p, opcoes: r.opcoes })
    } else {
      setDuvida({ pergunta: p, opcoes: [] })
    }
  }

  const abrirResultado = (id: string) => setPainel({ resultado: id })
  const examesProntosNaoVistos = estado.exames.some((e) => e.prontoEm <= estado.minuto + 1e-9)
  const dicasRestantes = MAX_DICAS - estado.dicasUsadas

  return (
    <div className={`tela-atendimento${larga ? ' larga' : ''}`}>
      <CabecalhoCaso caso={caso} minuto={estado.minuto} aoVoltar={aoVoltar}>
        {nivel === 'academico' && (
          <button
            type="button"
            className="botao-topo"
            disabled={dicasRestantes <= 0}
            onClick={() => setEstado((e) => pedirDica(e, ctx).estado)}
            aria-label={`Pedir dica à preceptora (${dicasRestantes} restantes, −2 pontos cada)`}
            title="Dica da preceptora (−2 pontos)"
          >
            <Icone nome="dica" />
            <span className="contador">{dicasRestantes}</span>
          </button>
        )}
        {!larga && (
          <button type="button" className="botao-topo" onClick={() => setPainel('prontuario')} aria-label="Prontuário: o que já fiz">
            <Icone nome="prontuario" />
            {estado.ordens.length > 0 && <span className="contador">{estado.ordens.length}</span>}
          </button>
        )}
        {velocidade > 0 && podePausar && (
          <button type="button" className="botao-topo" onClick={() => setPausado((p) => !p)} aria-label={pausado ? 'Continuar o relógio' : 'Pausar o relógio'}>
            <Icone nome={pausado ? 'tocar' : 'pausa'} />
          </button>
        )}
      </CabecalhoCaso>

      <div className="coluna-paciente">
        <section className={`palco${palcoAberto ? '' : ' recolhido'}`} aria-label="Paciente e monitor">
          {palcoAberto && (
            <div className="palco-cena">
              <CenaPaciente avatar={caso.paciente.avatar} sinais={estado.sinais} monitor={monit} preencher descricao={`${caso.paciente.nome} no leito`} />
            </div>
          )}
          {!larga && (
            <button type="button" className="alternar-palco" onClick={() => setPalcoAberto((a) => !a)} aria-expanded={palcoAberto}>
              <Icone nome={palcoAberto ? 'recolher' : 'olho'} tamanho={16} />
              {palcoAberto ? 'Recolher' : 'Ver paciente'}
            </button>
          )}
          <Monitor atual={estado.sinais} triagem={caso.estado_inicial} monitorizado={monit} />
        </section>
        {larga && (
          <section className="prontuario-lateral" aria-label="Prontuário">
            <h2>O que já fiz</h2>
            <Prontuario estado={estado} ctx={ctx} abrirResultado={abrirResultado} />
          </section>
        )}
      </div>

      <div className="coluna-dialogo">
        {pausado && <p className="faixa-pausa">Relógio pausado</p>}
        <div className="conversa" aria-live="polite">
          {estado.conversa.map((m, i) => (
            <Mensagem key={i} m={m} estado={estado} ctx={ctx} abrirResultado={abrirResultado} />
          ))}
          {duvida && (
            <div className="duvida">
              {duvida.opcoes.length ? (
                <>
                  <p>“{duvida.pergunta}”: você quis dizer…</p>
                  <div className="chips">
                    {duvida.opcoes.map((o) => (
                      <button
                        key={o.intencao.id}
                        type="button"
                        className="chip"
                        onClick={() => {
                          setDuvida(undefined)
                          fazer(`perguntar:${o.intencao.id}`, { pergunta: duvida.pergunta })
                        }}
                      >
                        {o.intencao.rotulo}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  O paciente não entendeu “{duvida.pergunta}”. Tente perguntar de outro jeito
                  {nivel === 'academico' ? ' ou use o roteiro.' : '.'}
                </p>
              )}
              <button type="button" className="link" onClick={() => setDuvida(undefined)}>
                Dispensar
              </button>
            </div>
          )}
          <div ref={fimConversa} />
        </div>

        <form className="compositor" onSubmit={perguntar}>
          {nivel === 'academico' && (
            <button type="button" className="roteiro" aria-label="Roteiro de anamnese" onClick={() => setPainel('roteiro')}>
              <Icone nome="roteiro" />
            </button>
          )}
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pergunte ao paciente…" aria-label="Pergunta ao paciente" enterKeyHint="send" />
          <button type="submit" className="enviar" disabled={!texto.trim()} aria-label="Perguntar">
            <Icone nome="enviar" />
          </button>
        </form>

        <nav className="barra-acoes" aria-label="Ações">
          <BotaoAcao icone="estetoscopio" rotulo="Examinar" onClick={() => setPainel('examinar')} />
          <BotaoAcao icone="exames" rotulo="Exames" onClick={() => setPainel('exames')} aviso={examesProntosNaoVistos} />
          <BotaoAcao icone="prescrever" rotulo="Prescrever" onClick={() => setPainel('prescrever')} />
          <BotaoAcao icone="procedimento" rotulo="Procedim." onClick={() => setPainel('procedimentos')} />
          <BotaoAcao icone="relogio" rotulo="+5 min" onClick={() => setEstado((e) => aguardar(e, 5, ctx))} />
          <BotaoAcao icone="decidir" rotulo="Decidir" onClick={() => setPainel('decidir')} destaque />
        </nav>
      </div>

      {painel === 'prontuario' && (
        <Folha titulo="O que já fiz" aoFechar={() => setPainel(undefined)}>
          <Prontuario estado={estado} ctx={ctx} abrirResultado={abrirResultado} />
        </Folha>
      )}

      {painel === 'roteiro' && (
        <Folha titulo="Roteiro de anamnese" aoFechar={() => setPainel(undefined)}>
          <p className="dica">Toque para perguntar. Você também pode escrever do seu jeito.</p>
          <ListaBusca
            placeholder="Buscar pergunta"
            itens={conteudo.ontologia.map((i) => ({
              id: i.id,
              nome: i.rotulo,
              sinonimos: i.exemplos,
              grupo: NOME_GRUPO[i.id.split('.')[0]] ?? i.id.split('.')[0],
              detalhe: estado.registros.some((r) => r.acao === `perguntar:${i.id}`) ? 'já perguntado' : undefined,
            }))}
            aoEscolher={(id) => fazer(`perguntar:${id}`)}
          />
        </Folha>
      )}

      {painel === 'examinar' && (
        <Folha titulo="Exame físico" aoFechar={() => setPainel(undefined)}>
          <ListaBusca
            placeholder="Buscar manobra"
            itens={conteudo.exameFisico.map((m) => ({
              id: m.id,
              nome: m.nome,
              grupo: m.sistema,
              detalhe: estado.registros.some((r) => r.acao === `examinar:${m.id}`) ? 'já examinado' : undefined,
            }))}
            aoEscolher={(id) => fazer(`examinar:${id}`)}
          />
        </Folha>
      )}

      {painel === 'exames' && (
        <Folha titulo="Exames" aoFechar={() => setPainel(undefined)}>
          <ListaBusca
            placeholder="Buscar exame"
            itens={conteudo.exames
              .filter((x) => x.disponivel[caso.cenario])
              .map((x) => {
                const pedido = estado.exames.find((p) => p.id === x.id)
                const pronto = pedido && pedido.prontoEm <= estado.minuto + 1e-9
                return {
                  id: x.id,
                  nome: x.nome,
                  sinonimos: x.sinonimos,
                  detalhe: pronto ? 'resultado pronto · ver' : pedido ? `sai em ~${Math.max(1, Math.ceil(pedido.prontoEm - estado.minuto))} min` : `leva ~${x.tempo_min[caso.cenario]} min`,
                }
              })}
            aoEscolher={(id) => {
              const pedido = estado.exames.find((p) => p.id === id)
              if (pedido && pedido.prontoEm <= estado.minuto + 1e-9) setPainel({ resultado: id })
              else if (!pedido) fazer(`pedir-exame:${id}`)
            }}
          />
          <p className="dica">Para repetir um exame já feito, abra o resultado e toque em “Pedir de novo”.</p>
        </Folha>
      )}

      {typeof painel === 'object' && 'resultado' in painel && (
        <Folha titulo={conteudo.exames.find((x) => x.id === painel.resultado)?.nome ?? 'Resultado'} aoFechar={() => setPainel(undefined)}>
          <p className="laudo">{resultadoExame(estado, painel.resultado) ?? 'Ainda sem resultado.'}</p>
          <p className="dica">
            Coletado aos {Math.floor(estado.exames.find((e) => e.id === painel.resultado)?.pedidoEm ?? 0)} min de atendimento.
          </p>
          <button type="button" className="botao-secundario" onClick={() => fazer(`pedir-exame:${painel.resultado}`)}>
            Pedir de novo
          </button>
        </Folha>
      )}

      {painel === 'prescrever' && (
        <Folha titulo="Prescrever" aoFechar={() => setPainel(undefined)}>
          <ListaBusca
            placeholder="Buscar medicamento"
            itens={conteudo.medicamentos
              .filter((m) => m.disponivel[caso.cenario])
              .map((m) => ({ id: m.id, nome: m.nome, sinonimos: m.sinonimos, detalhe: m.apresentacoes[0] ?? m.vias.map((v) => v.toUpperCase()).join(' · ') }))}
            aoEscolher={(id) => setPainel({ prescrever: id })}
          />
        </Folha>
      )}

      {typeof painel === 'object' && 'prescrever' in painel && (
        <FormPrescricao
          med={conteudo.medicamentos.find((m) => m.id === painel.prescrever)!}
          enfermagem={nomeEnfermagem(ctx)}
          aoFechar={() => setPainel('prescrever')}
          aoConfirmar={(dose, unidade, via) => fazer(`prescrever:${painel.prescrever}`, { prescricao: { dose, unidade, via } })}
        />
      )}

      {painel === 'procedimentos' && (
        <Folha titulo="Procedimentos" aoFechar={() => setPainel(undefined)}>
          <p className="dica">{nomeEnfermagem(ctx)} executa enquanto você continua o atendimento.</p>
          <ListaBusca
            placeholder="Buscar procedimento"
            itens={conteudo.procedimentos
              .filter((p) => p.disponivel[caso.cenario])
              .map((p) => {
                const acao = `procedimento:${p.id}`
                const feito = estado.registros.some((r) => r.acao === acao)
                const andamento = estado.ordens.some((o) => o.acao === acao)
                return { id: p.id, nome: p.nome, desabilitado: feito || andamento, detalhe: feito ? 'feito' : andamento ? 'em andamento' : undefined }
              })}
            aoEscolher={(id) => fazer(`procedimento:${id}`)}
          />
        </Folha>
      )}

      {painel === 'decidir' && <FolhaDecidir ctx={ctx} estado={estado} aoFechar={() => setPainel(undefined)} fazer={fazer} />}
    </div>
  )
}

function BotaoAcao(props: { icone: NomeIcone; rotulo: string; onClick: () => void; aviso?: boolean; destaque?: boolean }) {
  return (
    <button type="button" className={`botao-acao${props.destaque ? ' destaque' : ''}`} onClick={props.onClick}>
      <span className="icone">
        <Icone nome={props.icone} />
        {props.aviso && <span className="ponto" aria-label="há resultado novo" />}
      </span>
      {props.rotulo}
    </button>
  )
}

function Mensagem({ m, estado, ctx, abrirResultado }: { m: Estado['conversa'][number]; estado: Estado; ctx: Contexto; abrirResultado: (id: string) => void }) {
  if (m.de === 'paciente') return <p className="balao balao-paciente">{m.texto}</p>
  if (m.de === 'medico') return <p className="balao balao-medico">{m.texto}</p>
  if (m.de === 'preceptora')
    return (
      <p className="balao balao-preceptora">
        <Icone nome="dica" tamanho={16} /> <strong>Dra. Helena:</strong> {m.texto}
      </p>
    )
  if (m.de === 'sistema') {
    const exame = m.texto.startsWith('Resultado disponível: ') ? ctx.conteudo.exames.find((x) => m.texto.endsWith(`${x.nome}.`)) : undefined
    return (
      <p className="nota-sistema">
        {m.texto}
        {exame && resultadoExame(estado, exame.id) && (
          <button type="button" className="link" onClick={() => abrirResultado(exame.id)}>
            Ver resultado
          </button>
        )}
      </p>
    )
  }
  return (
    <p className="balao balao-equipe">
      <strong>{m.de}:</strong> {m.texto}
    </p>
  )
}

/** Unidades: primeiro as que o catálogo usa para este remédio, depois as comuns. */
function unidadesDe(med: Medicamento): string[] {
  const doCatalogo = med.doses.map((d) => d.unidade)
  return [...new Set([...doCatalogo, 'mg', 'mcg', 'g', 'UI', 'mL', ...UNIDADES_DOSE])]
}

function FormPrescricao(props: { med: Medicamento; enfermagem: string; aoFechar: () => void; aoConfirmar: (dose: number, unidade: string, via: string) => void }) {
  const { med } = props
  const [dose, setDose] = useState('')
  const [via, setVia] = useState<string>(med.vias[0])
  const unidades = unidadesDe(med)
  const unidadeDaVia = (v: string) => med.doses.find((d) => d.via === v)?.unidade ?? unidades[0]
  const [unidade, setUnidade] = useState<string>(() => unidadeDaVia(med.vias[0]))
  const valor = Number(dose.replace(',', '.'))
  const valido = dose !== '' && Number.isFinite(valor) && valor > 0
  return (
    <Folha titulo={med.nome} aoFechar={props.aoFechar}>
      <form
        className="form-prescricao"
        onSubmit={(e) => {
          e.preventDefault()
          if (valido) props.aoConfirmar(valor, unidade, via)
        }}
      >
        {med.apresentacoes.length > 0 && <p className="dica">Na unidade: {med.apresentacoes.join(' · ')}</p>}
        <fieldset className="vias">
          <legend>Via</legend>
          {med.vias.map((v) => (
            <button
              key={v}
              type="button"
              className="chip"
              aria-pressed={via === v}
              onClick={() => {
                setVia(v)
                setUnidade(unidadeDaVia(v))
              }}
            >
              {NOME_VIA[v] ?? v}
            </button>
          ))}
        </fieldset>
        <label>
          Dose
          <div className="linha">
            <input inputMode="decimal" value={dose} onChange={(e) => setDose(e.target.value)} placeholder="ex.: 300" autoFocus />
            <select value={unidade} onChange={(e) => setUnidade(e.target.value)} aria-label="Unidade">
              {unidades.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
        </label>
        <button type="submit" className="botao-principal" disabled={!valido}>
          Pedir para {props.enfermagem}
        </button>
      </form>
    </Folha>
  )
}

function FolhaDecidir({ ctx, estado, aoFechar, fazer }: { ctx: Contexto; estado: Estado; aoFechar: () => void; fazer: (acao: string) => void }) {
  const [aba, setAba] = useState<'hipotese' | 'destino'>('hipotese')
  const [destino, setDestino] = useState<string>()
  const hipoteses = estado.registros.filter((r) => r.acao.startsWith('diagnostico:')).map((r) => r.acao.split(':')[1])
  const nomeDx = (id: string) => ctx.conteudo.diagnosticos.find((d) => d.id === id)?.nome ?? id
  return (
    <Folha titulo="Decidir" aoFechar={aoFechar}>
      <div className="abas" role="tablist">
        <button type="button" role="tab" aria-selected={aba === 'hipotese'} onClick={() => setAba('hipotese')}>
          1. Hipótese
        </button>
        <button type="button" role="tab" aria-selected={aba === 'destino'} onClick={() => setAba('destino')}>
          2. Destino
        </button>
      </div>
      {aba === 'hipotese' && (
        <>
          {hipoteses.length > 0 && <p className="dica">Registrada: {hipoteses.map(nomeDx).join(', ')}</p>}
          <ListaBusca
            placeholder="Buscar diagnóstico (nome, sigla ou CID)"
            itens={ctx.conteudo.diagnosticos.map((d) => ({ id: d.id, nome: d.nome, sinonimos: [...d.sinonimos, d.cid10 ?? ''], detalhe: d.cid10 }))}
            aoEscolher={(id) => {
              fazer(`diagnostico:${id}`)
            }}
          />
        </>
      )}
      {aba === 'destino' &&
        (destino ? (
          <div className="confirmar">
            <p>
              Encaminhar para <strong>{NOME_DESTINO[destino as keyof typeof NOME_DESTINO]}</strong> encerra o atendimento.
              {estado.ordens.length > 0 && ' A equipe termina as ordens em andamento antes da saída.'}
            </p>
            <div className="linha">
              <button type="button" className="botao-secundario" onClick={() => setDestino(undefined)}>
                Voltar
              </button>
              <button type="button" className="botao-principal" onClick={() => fazer(`destino:${destino}`)}>
                Encerrar atendimento
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="contexto">
              <strong>Lembrete do serviço:</strong> {ctx.caso.contexto}
            </p>
            {hipoteses.length === 0 && <p className="dica">Você ainda não registrou uma hipótese diagnóstica.</p>}
            <ListaBusca placeholder="Buscar destino" itens={DESTINOS.map((d) => ({ id: d, nome: NOME_DESTINO[d] }))} aoEscolher={setDestino} />
          </>
        ))}
    </Folha>
  )
}
