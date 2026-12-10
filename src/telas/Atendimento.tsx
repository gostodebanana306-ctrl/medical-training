import { useEffect, useMemo, useRef, useState } from 'react'
import { DESTINOS, UNIDADES_DOSE, type Medicamento } from '../motor/esquemas'
import { agir, aguardar, monitorizado, resultadoExame, type Contexto, type Detalhe, type Estado } from '../motor/simulacao'
import { criarIndice, entender, type Candidato } from '../motor/entender'
import { CabecalhoCaso } from '../componentes/CabecalhoCaso'
import { CenaPaciente } from '../componentes/CenaPaciente'
import { Monitor } from '../componentes/Monitor'
import { Folha, ListaBusca } from '../componentes/Folha'

export const NOME_DESTINO: Record<(typeof DESTINOS)[number], string> = {
  alta: 'Alta',
  'alta-com-retorno': 'Alta com retorno',
  observacao: 'Observação na unidade',
  internacao: 'Internação',
  uti: 'UTI',
  transferencia: 'Transferência (regulação)',
  hemodinamica: 'Hemodinâmica',
  'centro-cirurgico': 'Centro cirúrgico',
  'encaminhamento-especialidade': 'Encaminhar ao especialista',
}

const NOME_VIA: Record<string, string> = {
  vo: 'VO (oral)',
  sl: 'SL (sublingual)',
  iv: 'IV (endovenosa)',
  im: 'IM (intramuscular)',
  sc: 'SC (subcutânea)',
  inalatoria: 'Inalatória',
  nasal: 'Nasal',
  retal: 'Retal',
  topica: 'Tópica',
}

const NOME_GRUPO: Record<string, string> = {
  ID: 'Identificação',
  QP: 'Queixa principal',
  HDA: 'História da doença atual',
  ISDA: 'Outros sintomas',
  AP: 'Antecedentes pessoais',
  AF: 'Antecedentes familiares',
  HV: 'Hábitos de vida',
}

type Painel = 'examinar' | 'exames' | 'prescrever' | 'procedimentos' | 'decidir' | 'roteiro' | { resultado: string } | { prescrever: string }

type Props = { ctx: Contexto; estado: Estado; setEstado: (e: Estado) => void; aoVoltar: () => void }

export function Atendimento({ ctx, estado, setEstado, aoVoltar }: Props) {
  const { caso, conteudo } = ctx
  const [painel, setPainel] = useState<Painel>()
  const [texto, setTexto] = useState('')
  const [duvida, setDuvida] = useState<{ pergunta: string; opcoes: Candidato[] }>()
  const indice = useMemo(() => criarIndice(conteudo.ontologia), [conteudo.ontologia])
  const fimConversa = useRef<HTMLDivElement>(null)
  const monit = monitorizado(estado)

  useEffect(() => {
    fimConversa.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [estado.conversa.length, duvida])

  const fazer = (acao: string, detalhe?: Detalhe) => {
    setEstado(agir(estado, acao, ctx, detalhe).estado)
    setPainel(undefined)
  }

  const perguntar = (e: React.FormEvent) => {
    e.preventDefault()
    const p = texto.trim()
    if (!p) return
    const r = entender(p, indice)
    setTexto('')
    if (r.tipo === 'entendido') {
      setDuvida(undefined)
      fazer(`perguntar:${r.intencao.id}`, { pergunta: p })
    } else if (r.tipo === 'duvida') {
      setDuvida({ pergunta: p, opcoes: r.opcoes })
    } else {
      setDuvida({ pergunta: p, opcoes: [] })
    }
  }

  return (
    <div className="tela tela-atendimento">
      <CabecalhoCaso caso={caso} minuto={estado.minuto} aoVoltar={aoVoltar} />

      <div className="painel-paciente">
        <div className="cena-mini">
          <CenaPaciente avatar={caso.paciente.avatar} sinais={estado.sinais} monitor={monit} altura={150} descricao={`${caso.paciente.nome} no leito`} />
        </div>
        <Monitor atual={estado.sinais} triagem={caso.estado_inicial} monitorizado={monit} />
      </div>

      <div className="conversa" aria-live="polite">
        {estado.conversa.map((m, i) => (
          <Mensagem key={i} m={m} estado={estado} abrirResultado={(id) => setPainel({ resultado: id })} ctx={ctx} />
        ))}
        {duvida && (
          <div className="duvida">
            {duvida.opcoes.length ? (
              <>
                <p>
                  “{duvida.pergunta}” — você quis dizer:
                </p>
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
              <p>O paciente não entendeu “{duvida.pergunta}”. Tente perguntar de outro jeito ou veja o roteiro.</p>
            )}
            <button type="button" className="link" onClick={() => setDuvida(undefined)}>
              Dispensar
            </button>
          </div>
        )}
        <div ref={fimConversa} />
      </div>

      <form className="compositor" onSubmit={perguntar}>
        <button type="button" className="roteiro" aria-label="Roteiro de anamnese" onClick={() => setPainel('roteiro')}>
          ☰
        </button>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pergunte ao paciente…" aria-label="Pergunta ao paciente" enterKeyHint="send" />
        <button type="submit" className="enviar" disabled={!texto.trim()}>
          Perguntar
        </button>
      </form>

      <nav className="barra-acoes" aria-label="Ações">
        <BotaoAcao icone="🩺" rotulo="Examinar" onClick={() => setPainel('examinar')} />
        <BotaoAcao icone="🧪" rotulo="Exames" onClick={() => setPainel('exames')} aviso={estado.exames.some((e) => e.prontoEm <= estado.minuto)} />
        <BotaoAcao icone="💊" rotulo="Prescrever" onClick={() => setPainel('prescrever')} />
        <BotaoAcao icone="🩹" rotulo="Procedim." onClick={() => setPainel('procedimentos')} />
        <BotaoAcao icone="⏱" rotulo="+5 min" onClick={() => setEstado(aguardar(estado, 5, ctx))} />
        <BotaoAcao icone="✅" rotulo="Decidir" onClick={() => setPainel('decidir')} destaque />
      </nav>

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
            itens={conteudo.exameFisico.map((m) => ({ id: m.id, nome: m.nome, grupo: m.sistema }))}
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
                const pronto = pedido && pedido.prontoEm <= estado.minuto
                return {
                  id: x.id,
                  nome: x.nome,
                  sinonimos: x.sinonimos,
                  detalhe: pronto ? '✔ resultado pronto · ver' : pedido ? `aguardando · ~${Math.ceil(pedido.prontoEm - estado.minuto)} min` : `~${x.tempo_min[caso.cenario]} min`,
                }
              })}
            aoEscolher={(id) => {
              const pedido = estado.exames.find((p) => p.id === id)
              if (pedido && pedido.prontoEm <= estado.minuto) setPainel({ resultado: id })
              else if (!pedido) fazer(`pedir-exame:${id}`)
            }}
          />
        </Folha>
      )}

      {typeof painel === 'object' && 'resultado' in painel && (
        <Folha titulo={conteudo.exames.find((x) => x.id === painel.resultado)?.nome ?? 'Resultado'} aoFechar={() => setPainel(undefined)}>
          <p className="laudo">{resultadoExame(estado, painel.resultado, ctx) ?? 'Ainda sem resultado.'}</p>
        </Folha>
      )}

      {painel === 'prescrever' && (
        <Folha titulo="Prescrever" aoFechar={() => setPainel(undefined)}>
          <ListaBusca
            placeholder="Buscar medicamento"
            itens={conteudo.medicamentos
              .filter((m) => m.disponivel[caso.cenario])
              .map((m) => ({ id: m.id, nome: m.nome, sinonimos: m.sinonimos, detalhe: m.vias.map((v) => v.toUpperCase()).join(' · ') }))}
            aoEscolher={(id) => setPainel({ prescrever: id })}
          />
        </Folha>
      )}

      {typeof painel === 'object' && 'prescrever' in painel && (
        <FormPrescricao
          med={conteudo.medicamentos.find((m) => m.id === painel.prescrever)!}
          aoFechar={() => setPainel('prescrever')}
          aoConfirmar={(dose, unidade, via) => fazer(`prescrever:${painel.prescrever}`, { prescricao: { dose, unidade, via } })}
        />
      )}

      {painel === 'procedimentos' && (
        <Folha titulo="Procedimentos" aoFechar={() => setPainel(undefined)}>
          <ListaBusca
            placeholder="Buscar procedimento"
            itens={conteudo.procedimentos
              .filter((p) => p.disponivel[caso.cenario])
              .map((p) => ({
                id: p.id,
                nome: p.nome,
                detalhe: estado.registros.some((r) => r.acao === `procedimento:${p.id}`) ? 'feito' : undefined,
              }))}
            aoEscolher={(id) => fazer(`procedimento:${id}`)}
          />
        </Folha>
      )}

      {painel === 'decidir' && <FolhaDecidir ctx={ctx} estado={estado} aoFechar={() => setPainel(undefined)} fazer={fazer} />}
    </div>
  )
}

function BotaoAcao(props: { icone: string; rotulo: string; onClick: () => void; aviso?: boolean; destaque?: boolean }) {
  return (
    <button type="button" className={`botao-acao${props.destaque ? ' destaque' : ''}`} onClick={props.onClick}>
      <span aria-hidden="true" className="icone">
        {props.icone}
        {props.aviso && <span className="ponto" />}
      </span>
      {props.rotulo}
    </button>
  )
}

function Mensagem({ m, estado, ctx, abrirResultado }: { m: Estado['conversa'][number]; estado: Estado; ctx: Contexto; abrirResultado: (id: string) => void }) {
  if (m.de === 'paciente') return <p className="balao balao-paciente">{m.texto}</p>
  if (m.de === 'medico') return <p className="balao balao-medico">{m.texto}</p>
  if (m.de === 'sistema') {
    const exame = m.texto.startsWith('Resultado disponível: ') ? ctx.conteudo.exames.find((x) => m.texto.endsWith(`${x.nome}.`)) : undefined
    return (
      <p className="nota-sistema">
        {m.texto}
        {exame && resultadoExame(estado, exame.id, ctx) && (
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

function FormPrescricao({ med, aoFechar, aoConfirmar }: { med: Medicamento; aoFechar: () => void; aoConfirmar: (dose: number, unidade: string, via: string) => void }) {
  const [dose, setDose] = useState('')
  const [via, setVia] = useState<string>(med.vias[0])
  const [unidade, setUnidade] = useState<string>('mg')
  const valor = Number(dose.replace(',', '.'))
  const valido = dose !== '' && Number.isFinite(valor) && valor > 0
  return (
    <Folha titulo={med.nome} aoFechar={aoFechar}>
      <form
        className="form-prescricao"
        onSubmit={(e) => {
          e.preventDefault()
          if (valido) aoConfirmar(valor, unidade, via)
        }}
      >
        <label>
          Dose
          <div className="linha">
            <input inputMode="decimal" value={dose} onChange={(e) => setDose(e.target.value)} placeholder="ex.: 300" autoFocus />
            <select value={unidade} onChange={(e) => setUnidade(e.target.value)} aria-label="Unidade">
              {UNIDADES_DOSE.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
        </label>
        <label>
          Via
          <select value={via} onChange={(e) => setVia(e.target.value)}>
            {med.vias.map((v) => (
              <option key={v} value={v}>
                {NOME_VIA[v] ?? v}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="botao-principal" disabled={!valido}>
          Administrar
        </button>
      </form>
    </Folha>
  )
}

function FolhaDecidir({ ctx, estado, aoFechar, fazer }: { ctx: Contexto; estado: Estado; aoFechar: () => void; fazer: (acao: string) => void }) {
  const [destino, setDestino] = useState<string>()
  const hipoteses = estado.registros.filter((r) => r.acao.startsWith('diagnostico:')).map((r) => r.acao.split(':')[1])
  return (
    <Folha titulo="Decidir" aoFechar={aoFechar}>
      {destino ? (
        <div className="confirmar">
          <p>
            Encaminhar para <strong>{NOME_DESTINO[destino as keyof typeof NOME_DESTINO]}</strong> encerra o atendimento. Confirmar?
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
          <h3 className="subtitulo">Hipótese diagnóstica</h3>
          {hipoteses.length > 0 && <p className="dica">Registrada: {hipoteses.map((h) => ctx.conteudo.diagnosticos.find((d) => d.id === h)?.nome ?? h).join(', ')}</p>}
          <ListaBusca
            placeholder="Buscar diagnóstico"
            itens={ctx.conteudo.diagnosticos.map((d) => ({ id: d.id, nome: d.nome, sinonimos: d.sinonimos, detalhe: d.cid10 }))}
            aoEscolher={(id) => fazer(`diagnostico:${id}`)}
          />
          <h3 className="subtitulo">Destino do paciente</h3>
          <ListaBusca placeholder="Buscar destino" itens={DESTINOS.map((d) => ({ id: d, nome: NOME_DESTINO[d] }))} aoEscolher={setDestino} />
        </>
      )}
    </Folha>
  )
}
