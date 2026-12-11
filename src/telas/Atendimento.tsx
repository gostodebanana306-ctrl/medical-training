import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { DESTINOS, FREQUENCIAS, UNIDADES_DOSE, type Escore, type Frequencia, type Medicamento } from '../motor/esquemas'
import {
  MAX_DICAS,
  MINUTOS_POR_DIA,
  VELOCIDADE_RELOGIO,
  agir,
  aguardar,
  consultasDo,
  infusoesCorrendo,
  inicioDaConsulta,
  momentoNoCaso,
  monitorizado,
  nomeEnfermagem,
  pedirDica,
  prescreveReceita,
  resultadoExame,
  temRespostaPropria,
  ultimaConsulta,
  type Contexto,
  type Detalhe,
  type Estado,
} from '../motor/simulacao'
import { NOME_FREQUENCIA, nomeUnidade, siglaVia, type Prescricao } from '../motor/doses'
import { FichaConsultorio } from '../componentes/FichaConsultorio'
import { paNoVisor } from '../componentes/ficha'
import { criarIndice, entender, type Candidato } from '../motor/entender'
import { CabecalhoCaso } from '../componentes/CabecalhoCaso'
import { CenaPaciente } from '../componentes/CenaPaciente'
import { Monitor } from '../componentes/Monitor'
import { Folha, ListaBusca } from '../componentes/Folha'
import { Icone, type NomeIcone } from '../componentes/Icone'
import { Prontuario } from '../componentes/Prontuario'
import { TracadoECG } from '../componentes/TracadoECG'
import { Avisos } from '../componentes/Avisos'
import { useAvisos } from '../componentes/useAvisos'
import { AncoraFolha } from '../componentes/ancoraFolha'
import { useRevelacao } from './useRevelacao'
import { NOME_CATEGORIA_EXAME, NOME_CLASSE_MEDICAMENTO, NOME_DESTINO, NOME_GRUPO, NOME_VIA, capituloCid, ordenarPorGrupo } from './rotulos'
import { calar, ditadoDisponivel, falar, gravarLeitura, leituraDisponivel, leituraLigada, useDitado, vozDaMensagem } from '../voz'

type Painel =
  | 'examinar'
  | 'exames'
  | 'prescrever'
  | 'procedimentos'
  | 'decidir'
  | 'roteiro'
  | 'prontuario'
  | 'orientar'
  | 'aguardar'
  | { resultado: string }
  | { prescrever: string; receita: boolean }
  | { escore: string }

/** Abas da folha de prescrição fora da UBS: na unidade, receita de alta e orientações. */
type AbaPrescrever = 'unidade' | 'receita' | 'orientar'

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
  const [abaPrescrever, setAbaPrescrever] = useState<AbaPrescrever>('unidade')
  const indice = useMemo(() => criarIndice(conteudo.ontologia), [conteudo.ontologia])
  const fimConversa = useRef<HTMLDivElement>(null)
  const larga = useTelaLarga()
  const [ancora, setAncora] = useState<HTMLDivElement | null>(null)
  const monit = monitorizado(estado)
  const nivel = estado.nivel
  const velocidade = VELOCIDADE_RELOGIO[nivel]
  const podePausar = nivel === 'padrao'
  const ubs = caso.cenario === 'ubs'
  const receita = prescreveReceita(ctx)
  const consultaAtual = consultasDo(caso)[estado.consulta]
  const inicio = inicioDaConsulta(estado, ctx)
  const falaPendente = caso.falas.find((f) => f.id === estado.falasPendentes[0])

  // relógio em tempo real (padrão e plantão)
  useEffect(() => {
    if (!velocidade || pausado) return
    const id = window.setInterval(() => setEstado((e) => aguardar(e, velocidade / 60, ctx)), 1000)
    return () => window.clearInterval(id)
  }, [velocidade, pausado, ctx, setEstado])

  // conversa viva: falas novas aparecem depois de um instante de "digitando…" (não no plantão)
  const { visiveis, digitando } = useRevelacao(estado.conversa, nivel === 'plantao')
  const mostradas = estado.conversa.slice(0, visiveis)
  const temDigitando = !!digitando
  useEffect(() => {
    fimConversa.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [visiveis, temDigitando, duvida])

  // avisos flutuantes: resultado pronto (com "Ver") e falas da equipe enquanto uma folha cobre a conversa
  const { avisos, avisar, dispensar } = useAvisos()
  const avisadas = useRef(visiveis)
  const painelAberto = useRef(false)
  useEffect(() => {
    painelAberto.current = painel !== undefined
  }, [painel])
  useEffect(() => {
    if (visiveis < avisadas.current) avisadas.current = visiveis
    for (const m of estado.conversa.slice(avisadas.current, visiveis)) {
      if (m.separador) continue
      if (m.de === 'sistema' && m.texto.startsWith('Resultado disponível: ')) {
        const exame = conteudo.exames.find((x) => m.texto.endsWith(`${x.nome}.`))
        avisar({
          texto: `Resultado pronto: ${exame?.nome ?? m.texto.slice(22, -1)}`,
          icone: 'exames',
          tom: 'info',
          acao: exame ? { rotulo: 'Ver', fazer: () => setPainel({ resultado: exame.id }) } : undefined,
        })
      } else if (painelAberto.current && ehEquipe(m.de) && !CONFIRMACAO.test(m.texto)) {
        avisar({ texto: `${m.de}: ${m.texto}`, icone: 'procedimento', tom: 'equipe' })
      }
    }
    avisadas.current = visiveis
  }, [visiveis, estado.conversa, conteudo.exames, avisar])

  const fazer = (acao: string, detalhe?: Detalhe, manterPainel = false) => {
    setEstado((e) => agir(e, acao, ctx, detalhe).estado)
    if (!manterPainel) setPainel(undefined)
  }

  const perguntar = (ev: React.FormEvent) => {
    ev.preventDefault()
    enviarPergunta(texto)
  }

  // voz: ditado da pergunta e leitura das respostas
  const ditado = useDitado(setTexto, (t) => enviarPergunta(t))
  const [lendo, setLendo] = useState(() => leituraDisponivel() && leituraLigada())
  const lidas = useRef(0)
  useEffect(() => {
    if (!lendo) return
    window.speechSynthesis.getVoices() // algumas vozes só carregam depois do primeiro pedido
    for (const m of estado.conversa.slice(lidas.current, visiveis)) {
      const voz = m.separador ? undefined : vozDaMensagem(m.de, caso.paciente.sexo)
      if (voz) falar(m.texto, voz)
    }
    lidas.current = visiveis
  }, [lendo, estado.conversa, visiveis, caso.paciente.sexo])
  useEffect(() => () => calar(), [])
  const alternarLeitura = () => {
    const ligar = !lendo
    if (!ligar) calar()
    else lidas.current = visiveis // não lê o que já passou
    gravarLeitura(ligar)
    setLendo(ligar)
  }

  function enviarPergunta(bruto: string) {
    const p = bruto.trim()
    if (!p) return
    const r = entender(p, indice, (id) => temRespostaPropria(estado, ctx, id))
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
  // botão da barra que corresponde à folha aberta (resultado e escore pertencem a Exames)
  const grupoPainel =
    typeof painel === 'object' ? ('prescrever' in painel ? 'prescrever' : 'exames') : painel

  return (
    <AncoraFolha.Provider value={larga ? ancora : null}>
    <div className={`tela-atendimento${larga ? ' larga' : ''}`}>
      <CabecalhoCaso caso={caso} minuto={estado.minuto - inicio} etapa={caso.consultas ? consultaAtual.rotulo : undefined} aoVoltar={aoVoltar}>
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
        {velocidade > 0 && podePausar && (
          <button type="button" className="botao-topo" onClick={() => setPausado((p) => !p)} aria-label={pausado ? 'Continuar o relógio' : 'Pausar o relógio'}>
            <Icone nome={pausado ? 'tocar' : 'pausa'} />
          </button>
        )}
        {leituraDisponivel() && (
          <button
            type="button"
            className="botao-topo"
            onClick={alternarLeitura}
            aria-pressed={lendo}
            aria-label={lendo ? 'Desligar a voz do paciente' : 'Ouvir o paciente em voz alta'}
            title={lendo ? 'Voz ligada' : 'Voz desligada'}
          >
            <Icone nome={lendo ? 'som' : 'mudo'} />
          </button>
        )}
      </CabecalhoCaso>

      <div className="coluna-paciente">
        <section className={`palco${palcoAberto ? '' : ' recolhido'}`} aria-label={ubs ? 'Paciente e ficha' : 'Paciente e monitor'}>
          {palcoAberto && (
            <div className="palco-cena">
              <CenaPaciente
                avatar={caso.paciente.avatar}
                sinais={estado.sinais}
                monitor={monit}
                preencher
                preocupado={!!falaPendente}
                pa={ubs ? paNoVisor(estado, ctx) : undefined}
                descricao={ubs ? `${caso.paciente.nome} no consultório` : `${caso.paciente.nome} no leito`}
              />
            </div>
          )}
          {!larga && (
            <div className="pilulas-palco">
              <button type="button" className="pilula-palco" onClick={() => setPainel('prontuario')}>
                <Icone nome="prontuario" tamanho={16} />
                O que já fiz
                {estado.ordens.length > 0 && (
                  <span className="contador-pilula" aria-label={`${estado.ordens.length} em andamento`}>
                    {estado.ordens.length}
                  </span>
                )}
              </button>
              <button type="button" className="pilula-palco" onClick={() => setPalcoAberto((a) => !a)} aria-expanded={palcoAberto}>
                <Icone nome={palcoAberto ? 'recolher' : 'olho'} tamanho={16} />
                {palcoAberto ? 'Recolher' : 'Ver paciente'}
              </button>
            </div>
          )}
          {ubs ? <FichaConsultorio estado={estado} ctx={ctx} /> : <Monitor atual={estado.sinais} triagem={caso.estado_inicial} monitorizado={monit} />}
        </section>
        {larga && (
          <section className="prontuario-lateral" aria-label="Prontuário">
            <h2>O que já fiz</h2>
            <Prontuario estado={estado} ctx={ctx} abrirResultado={abrirResultado} />
          </section>
        )}
      </div>

      <div className="coluna-dialogo">
        <div className="dialogo-principal">
        {larga && <div className="ancora-folha" ref={setAncora} />}
        {pausado && <p className="faixa-pausa">Relógio pausado</p>}
        <div className="conversa" aria-live="polite">
          {mostradas.map((m, i) => (
            <Mensagem key={i} m={m} estado={estado} ctx={ctx} abrirResultado={abrirResultado} />
          ))}
          {digitando && (
            <div className={`linha-msg${digitando.de === 'paciente' ? '' : ' de-equipe'}`}>
              <Avatar m={digitando} ctx={ctx} />
              <div className={`digitando${digitando.de === 'paciente' ? '' : ' digitando-equipe'}`} role="status">
                <span />
                <span />
                <span />
                <span className="visualmente-oculto">{digitando.de === 'paciente' ? 'O paciente está respondendo' : `${digitando.de} está respondendo`}</span>
              </div>
            </div>
          )}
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

        {falaPendente && (
          <div className="escolha-fala" role="group" aria-label="Como você responde?">
            <p>Como você responde?</p>
            {embaralhar(falaPendente.opcoes, falaPendente.id).map((o) => (
              <button key={o.id} type="button" className="opcao-fala" onClick={() => fazer(`falar:${falaPendente.id}.${o.id}`)}>
                {o.texto}
              </button>
            ))}
          </div>
        )}

        {ditado.erro && (
          <p className="aviso-voz" role="alert">
            {ditado.erro}
            <button type="button" className="link" onClick={ditado.limparErro}>
              Ok
            </button>
          </p>
        )}
        <form className="compositor" onSubmit={perguntar}>
          {nivel === 'academico' && (
            <button type="button" className="roteiro" aria-label="Roteiro de anamnese" onClick={() => setPainel('roteiro')}>
              <Icone nome="roteiro" />
            </button>
          )}
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={ditado.estado === 'ouvindo' ? 'Ouvindo…' : 'Pergunte aqui…'}
            aria-label="Pergunta ao paciente"
            enterKeyHint="send"
          />
          {ditadoDisponivel() && (
            <button
              type="button"
              className={`microfone${ditado.estado === 'ouvindo' ? ' ouvindo' : ''}`}
              onClick={ditado.estado === 'ouvindo' ? ditado.parar : ditado.ouvir}
              aria-pressed={ditado.estado === 'ouvindo'}
              aria-label={ditado.estado === 'ouvindo' ? 'Parar de ouvir' : 'Falar a pergunta'}
            >
              <Icone nome="microfone" />
            </button>
          )}
          <button type="submit" className="enviar" disabled={!texto.trim()} aria-label="Perguntar">
            <Icone nome="enviar" />
          </button>
        </form>
        </div>

        <nav className="barra-acoes" aria-label="Ações">
          <BotaoAcao icone="estetoscopio" rotulo="Examinar" onClick={() => setPainel('examinar')} ativo={grupoPainel === 'examinar'} />
          <BotaoAcao icone="exames" rotulo="Exames" onClick={() => setPainel('exames')} aviso={examesProntosNaoVistos} ativo={grupoPainel === 'exames'} />
          <BotaoAcao icone="prescrever" rotulo={receita ? 'Receita' : 'Prescrever'} onClick={() => setPainel('prescrever')} ativo={grupoPainel === 'prescrever'} />
          {ubs ? (
            <BotaoAcao icone="orientar" rotulo="Orientar" onClick={() => setPainel('orientar')} ativo={grupoPainel === 'orientar'} />
          ) : (
            <BotaoAcao icone="procedimento" rotulo="Procedim." onClick={() => setPainel('procedimentos')} ativo={grupoPainel === 'procedimentos'} />
          )}
          <BotaoAcao icone="relogio" rotulo="Aguardar" onClick={() => setPainel('aguardar')} ativo={grupoPainel === 'aguardar'} />
          <BotaoAcao icone="decidir" rotulo="Decidir" onClick={() => setPainel('decidir')} destaque ativo={grupoPainel === 'decidir'} />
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
              ...(estado.registros.some((r) => r.acao === `perguntar:${i.id}`) ? { detalhe: 'já perguntado', feito: true } : {}),
            }))}
            aoEscolher={(id) => fazer(`perguntar:${id}`)}
          />
        </Folha>
      )}

      {painel === 'examinar' && (
        <Folha titulo="Exame físico" aoFechar={() => setPainel(undefined)}>
          {!ubs && (
            <button type="button" className="botao-reavaliar" onClick={() => fazer('reavaliar:paciente')}>
              <Icone nome="estetoscopio" tamanho={18} />
              <span>
                <strong>Reavaliar agora</strong>
                <small>Sinais vitais e os achados principais, como estão neste momento (1 min)</small>
              </span>
            </button>
          )}
          <ListaBusca
            placeholder="Buscar manobra"
            itens={conteudo.exameFisico.map((m) => ({
              id: m.id,
              nome: m.nome,
              grupo: m.sistema,
              ...(estado.registros.some((r) => r.acao === `examinar:${m.id}` && r.minuto >= inicio - 1e-9) ? { detalhe: 'já examinado', feito: true } : {}),
            }))}
            aoEscolher={(id) => fazer(`examinar:${id}`)}
          />
        </Folha>
      )}

      {painel === 'exames' && (
        <Folha titulo="Exames" aoFechar={() => setPainel(undefined)}>
          {conteudo.escores.some((x) => x.disponivel[caso.cenario]) && (
            <div className="escores-atalho">
              <div className="lista-grupo">Escores e escalas</div>
              <div className="chips">
                {conteudo.escores
                  .filter((x) => x.disponivel[caso.cenario])
                  .map((x) => (
                    <button key={x.id} type="button" className="chip" onClick={() => setPainel({ escore: x.id })}>
                      {x.nome}
                    </button>
                  ))}
              </div>
            </div>
          )}
          <ListaBusca
            placeholder="Buscar exame"
            itens={ordenarPorGrupo(
              conteudo.exames
              .filter((x) => x.disponivel[caso.cenario])
              .map((x) => {
                const pedido = estado.exames.find((p) => p.id === x.id)
                const pronto = pedido && pedido.prontoEm <= estado.minuto + 1e-9
                return {
                  id: x.id,
                  nome: x.nome,
                  sinonimos: x.sinonimos,
                  grupo: NOME_CATEGORIA_EXAME[x.categoria],
                  feito: !!pedido,
                  destaque: !!pronto,
                  detalhe: pronto
                    ? 'resultado pronto · ver'
                    : pedido
                      ? quandoSai(pedido.prontoEm - estado.minuto, ultimaConsulta(estado, ctx))
                      : `leva ${tempoLegivel(caso.exames[x.id]?.tempo_min ?? x.tempo_min[caso.cenario], !ultimaConsulta(estado, ctx))}`,
                }
              }),
              Object.values(NOME_CATEGORIA_EXAME),
            )}
            aoEscolher={(id) => {
              const pedido = estado.exames.find((p) => p.id === id)
              if (pedido && pedido.prontoEm <= estado.minuto + 1e-9) setPainel({ resultado: id })
              else if (!pedido) fazer(`pedir-exame:${id}`)
            }}
          />
          <p className="dica">Para repetir um exame já feito, abra o resultado e toque em “Pedir de novo”.</p>
        </Folha>
      )}

      {typeof painel === 'object' && 'escore' in painel && (
        <FolhaEscore
          escore={conteudo.escores.find((x) => x.id === painel.escore)!}
          aoFechar={() => setPainel(undefined)}
          aoRegistrar={(pontos) => fazer(`escore:${painel.escore}`, { escore: pontos })}
        />
      )}

      {typeof painel === 'object' && 'resultado' in painel && (
        <Folha titulo={conteudo.exames.find((x) => x.id === painel.resultado)?.nome ?? 'Resultado'} aoFechar={() => setPainel(undefined)}>
          {(() => {
            const tracado = tracadoDoResultado(estado, ctx, painel.resultado)
            return tracado && <TracadoECG url={tracado.url} registro={tracado.registro} />
          })()}
          <p className="laudo">{resultadoExame(estado, painel.resultado) ?? 'Ainda sem resultado.'}</p>
          <p className="dica">
            Pedido em: {momentoNoCaso(caso, estado.exames.find((e) => e.id === painel.resultado)?.pedidoEm ?? 0)}.
          </p>
          <button type="button" className="botao-secundario" onClick={() => fazer(`pedir-exame:${painel.resultado}`)}>
            Pedir de novo
          </button>
        </Folha>
      )}

      {painel === 'prescrever' && (
        <Folha titulo={receita ? 'Receita' : 'Prescrever'} aoFechar={() => setPainel(undefined)}>
          {!receita && (
            <div className="abas" role="tablist">
              <button type="button" role="tab" aria-selected={abaPrescrever === 'unidade'} onClick={() => setAbaPrescrever('unidade')}>
                Na unidade
              </button>
              <button type="button" role="tab" aria-selected={abaPrescrever === 'receita'} onClick={() => setAbaPrescrever('receita')}>
                Receita de alta
              </button>
              <button type="button" role="tab" aria-selected={abaPrescrever === 'orientar'} onClick={() => setAbaPrescrever('orientar')}>
                Orientações
              </button>
            </div>
          )}
          {!receita && abaPrescrever === 'orientar' ? (
            <ListaOrientacoes estado={estado} ctx={ctx} inicio={inicio} aoEscolher={(id) => fazer(`orientar:${id}`, undefined, true)} />
          ) : (
            <>
              <p className="dica">
                {receita || abaPrescrever === 'receita'
                  ? 'Receita para casa: escolha o remédio, a dose, quantas vezes ao dia e por quanto tempo.'
                  : `${nomeEnfermagem(ctx)} prepara e administra aqui na unidade.`}
              </p>
              <ListaBusca
                placeholder="Buscar medicamento"
                itens={ordenarPorGrupo(
                  conteudo.medicamentos
                    .filter((m) => receita || abaPrescrever === 'receita' || m.disponivel[caso.cenario])
                    .map((m) => ({
                      id: m.id,
                      nome: m.nome,
                      sinonimos: m.sinonimos,
                      grupo: NOME_CLASSE_MEDICAMENTO[m.classe],
                      detalhe: m.apresentacoes[0] ?? m.vias.map(siglaVia).join(' · '),
                    })),
                  Object.values(NOME_CLASSE_MEDICAMENTO),
                )}
                aoEscolher={(id) => setPainel({ prescrever: id, receita: receita || abaPrescrever === 'receita' })}
              />
            </>
          )}
        </Folha>
      )}

      {typeof painel === 'object' && 'prescrever' in painel && (
        <FormPrescricao
          med={conteudo.medicamentos.find((m) => m.id === painel.prescrever)!}
          enfermagem={nomeEnfermagem(ctx)}
          receita={painel.receita}
          correndo={painel.receita ? undefined : infusoesCorrendo(estado, ctx).find((i) => i.id === painel.prescrever)?.prescricao}
          aoFechar={() => setPainel('prescrever')}
          aoConfirmar={(prescricao) => fazer(`${painel.receita ? 'receitar' : 'prescrever'}:${painel.prescrever}`, { prescricao })}
        />
      )}

      {painel === 'aguardar' && (
        <Folha titulo="Aguardar" aoFechar={() => setPainel(undefined)}>
          <p className="dica">
            O tempo passa: a equipe termina as ordens, os exames saem e o paciente evolui.
            {estado.ordens.length > 0 && ` ${estado.ordens.length} ordem(ns) em andamento.`}
          </p>
          <div className="chips opcoes-aguardar">
            {[5, 10, 20, 30].map((min) => (
              <button
                key={min}
                type="button"
                className="chip"
                onClick={() => {
                  setEstado((e) => aguardar(e, min, ctx))
                  setPainel(undefined)
                }}
              >
                {min} min
              </button>
            ))}
          </div>
        </Folha>
      )}

      {painel === 'procedimentos' && (
        <Folha titulo="Procedimentos" aoFechar={() => setPainel(undefined)}>
          <p className="dica">{nomeEnfermagem(ctx)} executa enquanto você continua o atendimento.</p>
          <ListaProcedimentos estado={estado} ctx={ctx} aoEscolher={(id) => fazer(`procedimento:${id}`)} />
        </Folha>
      )}

      {painel === 'orientar' && (
        <Folha titulo="Orientar o paciente" aoFechar={() => setPainel(undefined)}>
          <ListaOrientacoes estado={estado} ctx={ctx} inicio={inicio} aoEscolher={(id) => fazer(`orientar:${id}`, undefined, true)} />
          {ubs && (
            <section className="procedimentos-ubs" aria-label="Procedimentos e registros">
              <h3>Procedimentos e registros</h3>
              <ListaProcedimentos estado={estado} ctx={ctx} aoEscolher={(id) => fazer(`procedimento:${id}`, undefined, true)} />
            </section>
          )}
        </Folha>
      )}

      <Avisos avisos={avisos} dispensar={dispensar} />

      {painel === 'decidir' && <FolhaDecidir ctx={ctx} estado={estado} aoFechar={() => setPainel(undefined)} fazer={fazer} />}
    </div>
    </AncoraFolha.Provider>
  )
}

/** Procedimentos do cenário; na UBS ficam dentro da folha de orientações (não há equipe de leito). */
function ListaProcedimentos({ estado, ctx, aoEscolher }: { estado: Estado; ctx: Contexto; aoEscolher: (id: string) => void }) {
  return (
    <ListaBusca
      placeholder="Buscar procedimento"
      itens={ctx.conteudo.procedimentos
        .filter((p) => p.disponivel[ctx.caso.cenario])
        .map((p) => {
          const acao = `procedimento:${p.id}`
          const feito = estado.registros.some((r) => r.acao === acao)
          const andamento = estado.ordens.some((o) => o.acao === acao)
          return { id: p.id, nome: p.nome, desabilitado: feito || andamento, feito, detalhe: feito ? 'feito' : andamento ? 'em andamento' : undefined }
        })}
      aoEscolher={aoEscolher}
    />
  )
}

function BotaoAcao(props: { icone: NomeIcone; rotulo: string; onClick: () => void; aviso?: boolean; destaque?: boolean; ativo?: boolean }) {
  return (
    <button
      type="button"
      className={`botao-acao${props.destaque ? ' destaque' : ''}${props.ativo ? ' ativo' : ''}`}
      aria-current={props.ativo ? 'true' : undefined}
      onClick={props.onClick}
      aria-label={props.aviso ? `${props.rotulo} (há resultado novo)` : undefined}
    >
      <span className="icone">
        <Icone nome={props.icone} />
        {props.aviso && <span className="ponto" aria-hidden="true" />}
      </span>
      {props.rotulo}
    </button>
  )
}

function ListaOrientacoes(props: { estado: Estado; ctx: Contexto; inicio: number; aoEscolher: (id: string) => void }) {
  const { estado, ctx, inicio } = props
  return (
    <>
      <p className="dica">Toque em cada orientação que quiser dar. A folha fica aberta para você dar várias.</p>
      <ListaBusca
        placeholder="Buscar orientação"
        itens={ctx.conteudo.orientacoes.map((o) => {
          const dada = estado.registros.some((r) => r.acao === `orientar:${o.id}` && r.minuto >= inicio - 1e-9)
          return { id: o.id, nome: o.nome, sinonimos: o.sinonimos, desabilitado: dada, feito: dada, detalhe: dada ? 'orientado' : undefined }
        })}
        aoEscolher={props.aoEscolher}
      />
    </>
  )
}

/** Ordem das opções de fala que não entrega a melhor (estável para o mesmo momento). */
function embaralhar<T extends { id: string }>(opcoes: T[], semente: string): T[] {
  const h = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return [...opcoes].sort((a, b) => h(semente + a.id) - h(semente + b.id))
}

/** Quanto um exame demora; em dias, diz se chega no retorno ou só depois deste atendimento. */
function tempoLegivel(min: number, temRetorno: boolean): string {
  if (min >= MINUTOS_POR_DIA) return `~${Math.round(min / MINUTOS_POR_DIA)} dias (${temRetorno ? 'chega no retorno' : 'sai depois do atendimento'})`
  return `~${min} min`
}

function quandoSai(faltam: number, ultima: boolean): string {
  if (faltam >= MINUTOS_POR_DIA) return ultima ? `sai em ~${Math.round(faltam / MINUTOS_POR_DIA)} dias, depois do atendimento` : 'chega no retorno'
  return `sai em ~${Math.max(1, Math.ceil(faltam))} min`
}

function Mensagem({ m, estado, ctx, abrirResultado }: { m: Estado['conversa'][number]; estado: Estado; ctx: Contexto; abrirResultado: (id: string) => void }) {
  if (m.separador) return <p className="separador-consulta">{m.texto}</p>
  if (m.de === 'paciente')
    return (
      <div className="linha-msg">
        <Avatar m={m} ctx={ctx} />
        <p className="balao balao-paciente">{m.texto}</p>
      </div>
    )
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
    <div className="linha-msg de-equipe">
      <Avatar m={m} ctx={ctx} />
      <p className="balao balao-equipe">
        <strong>{m.de}:</strong> {m.texto}
      </p>
    </div>
  )
}

/** "Certo, doutor…": confirmação de ordem, que não precisa de aviso por cima da folha. */
const CONFIRMACAO = /^(certo|ok|pode deixar|já vou|entendido)/i
const ehEquipe = (de: string) => de !== 'paciente' && de !== 'medico' && de !== 'sistema' && de !== 'preceptora'

const COR_AVATAR = { ubs: '#0E7C6B', upa: '#B45309', 'sala-vermelha': '#B42318' }

/** Bolinha com a inicial de quem fala: o paciente (cor do cenário) ou alguém da equipe. */
function Avatar({ m, ctx }: { m: Estado['conversa'][number]; ctx: Contexto }) {
  const paciente = m.de === 'paciente'
  const nome = paciente ? ctx.caso.paciente.nome : m.de.replace(/^(Enf\.|Téc\.|Dr\.|Dra\.)\s*/, '')
  return (
    <span className="avatar" aria-hidden="true" style={paciente ? { background: COR_AVATAR[ctx.caso.cenario] } : undefined}>
      {nome.charAt(0).toUpperCase()}
    </span>
  )
}

/** Formulário de um escore: um grupo de opções por item, com o total ao vivo. */
function FolhaEscore({ escore, aoFechar, aoRegistrar }: { escore: Escore; aoFechar: () => void; aoRegistrar: (pontos: Record<string, number>) => void }) {
  const [pontos, setPontos] = useState<Record<string, number>>({})
  const completo = escore.itens.every((i) => pontos[i.id] !== undefined)
  const total = Object.values(pontos).reduce((t, p) => t + p, 0)
  const faixa = completo ? escore.faixas.find((f) => total >= f.min && total <= f.max) : undefined
  return (
    <Folha titulo={escore.nome} aoFechar={aoFechar}>
      <p className="dica">{escore.descricao}</p>
      {escore.itens.map((item) => (
        <fieldset key={item.id} className="escore-item">
          <legend>{item.rotulo}</legend>
          {item.ajuda && <p className="dica">{item.ajuda}</p>}
          <div className="escore-opcoes" role="radiogroup" aria-label={item.rotulo}>
            {item.opcoes.map((o) => (
              <button
                key={o.rotulo}
                type="button"
                role="radio"
                aria-checked={pontos[item.id] === o.pontos}
                className="escore-opcao"
                onClick={() => setPontos((p) => ({ ...p, [item.id]: o.pontos }))}
              >
                <span>{o.rotulo}</span>
                {escore.tipo !== 'classificacao' && <strong>{o.pontos}</strong>}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {escore.tipo === 'classificacao' ? (
        <p className="escore-total" aria-live="polite">
          Classificação: <strong>{faixa?.rotulo ?? '–'}</strong>
        </p>
      ) : (
        <p className="escore-total" aria-live="polite">
          Total: <strong>{completo ? total : '–'}</strong>
          {faixa && ` · ${faixa.rotulo}`}
        </p>
      )}
      <button type="button" className="botao-principal" disabled={!completo} onClick={() => aoRegistrar(pontos)}>
        Registrar no prontuário
      </button>
      <p className="dica fonte-escore">{escore.fonte}</p>
    </Folha>
  )
}

/** O traçado só aparece com o laudo original do caso (um evento que muda o resultado, como o ECG pós-reperfusão, fica só no texto). */
function tracadoDoResultado(estado: Estado, ctx: Contexto, id: string): { url: string; registro: string } | undefined {
  const doCaso = ctx.caso.exames[id]
  const resultado = resultadoExame(estado, id)
  if (!doCaso?.tracado || !resultado || resultado !== doCaso.resultado) return undefined
  const url = ctx.conteudo.tracados[doCaso.tracado]
  return url ? { url, registro: doCaso.tracado.replace(/^ptbxl-/, '') } : undefined
}

/** Unidades: primeiro as que o catálogo usa para este remédio, depois as comuns. */
function unidadesDe(med: Medicamento): string[] {
  const doCatalogo = med.doses.map((d) => d.unidade)
  const padrao = med.unidade_padrao ? [med.unidade_padrao] : []
  const infusao = med.infusao ? ['mcg/kg/min', 'mcg/min'] : []
  return [...new Set([...doCatalogo, ...padrao, ...infusao, 'mg', 'mcg', 'g', 'UI', 'mL', ...UNIDADES_DOSE])]
}

const FREQUENCIAS_COMUNS: Frequencia[] = ['1x-dia', '2x-dia', '3x-dia', '4x-dia', 'se-necessario']

function FormPrescricao(props: {
  med: Medicamento
  enfermagem: string
  receita: boolean
  /** Infusão já correndo: a dose atual (o formulário vira "ajustar"). */
  correndo?: Prescricao
  aoFechar: () => void
  aoConfirmar: (rx: Prescricao) => void
}) {
  const { med, receita } = props
  const [dose, setDose] = useState('')
  const [frequencia, setFrequencia] = useState<Frequencia>()
  const [continuo, setContinuo] = useState(true)
  const [dias, setDias] = useState('')
  const [via, setVia] = useState<string>(props.correndo?.via ?? med.vias[0])
  const unidades = unidadesDe(med)
  const unidadeDaVia = (v: string) => med.doses.find((d) => d.via === v)?.unidade ?? unidades[0]
  const [unidade, setUnidade] = useState<string>(() => props.correndo?.unidade ?? unidadeDaVia(med.vias[0]))
  const valor = Number(dose.replace(',', '.'))
  const nDias = Number(dias)
  const valido =
    dose !== '' && Number.isFinite(valor) && valor > 0 && (!receita || (frequencia !== undefined && (continuo || (Number.isInteger(nDias) && nDias > 0))))
  const frequencias = FREQUENCIAS.filter((f) => FREQUENCIAS_COMUNS.includes(f))
  return (
    <Folha titulo={med.nome} aoFechar={props.aoFechar}>
      <form
        className="form-prescricao"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valido) return
          props.aoConfirmar(receita ? { dose: valor, unidade, via, frequencia, duracao: continuo ? 'continuo' : nDias } : { dose: valor, unidade, via })
        }}
      >
        {med.apresentacoes.length > 0 && (
          <p className="dica">
            {receita ? 'Apresentações' : 'Na unidade'}: {med.apresentacoes.join(' · ')}
          </p>
        )}
        {props.correndo && (
          <p className="infusao-atual">
            Correndo agora: <strong>{props.correndo.dose.toLocaleString('pt-BR')} {nomeUnidade(props.correndo.unidade)}</strong>. Informe a nova dose.
          </p>
        )}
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
                <option key={u} value={u}>
                  {nomeUnidade(u)}
                </option>
              ))}
            </select>
          </div>
        </label>
        {receita && (
          <>
            <fieldset className="vias">
              <legend>Quantas vezes ao dia</legend>
              {frequencias.map((f) => (
                <button key={f} type="button" className="chip" aria-pressed={frequencia === f} onClick={() => setFrequencia(f)}>
                  {NOME_FREQUENCIA[f]}
                </button>
              ))}
            </fieldset>
            <fieldset className="vias">
              <legend>Por quanto tempo</legend>
              <button type="button" className="chip" aria-pressed={continuo} onClick={() => setContinuo(true)}>
                Uso contínuo
              </button>
              <button type="button" className="chip" aria-pressed={!continuo} onClick={() => setContinuo(false)}>
                Por alguns dias
              </button>
              {!continuo && (
                <input className="dias" inputMode="numeric" value={dias} onChange={(e) => setDias(e.target.value)} placeholder="dias" aria-label="Número de dias" />
              )}
            </fieldset>
          </>
        )}
        <button type="submit" className="botao-principal" disabled={!valido}>
          {receita ? 'Adicionar à receita' : props.correndo ? 'Ajustar a dose' : `Pedir para ${props.enfermagem}`}
        </button>
      </form>
    </Folha>
  )
}

function FolhaDecidir({ ctx, estado, aoFechar, fazer }: { ctx: Contexto; estado: Estado; aoFechar: () => void; fazer: (acao: string) => void }) {
  const [aba, setAba] = useState<'hipotese' | 'destino'>('hipotese')
  const final = ultimaConsulta(estado, ctx)
  const proxima = consultasDo(ctx.caso)[estado.consulta + 1]
  const destinos = ctx.caso.cenario === 'ubs' ? ['seguimento-ubs' as const, ...DESTINOS.filter((d) => d !== 'seguimento-ubs')] : DESTINOS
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
          {final ? '2. Destino' : '2. Encerrar consulta'}
        </button>
      </div>
      {aba === 'hipotese' && (
        <>
          {hipoteses.length > 0 && <p className="dica">Registrada: {hipoteses.map(nomeDx).join(', ')}</p>}
          <ListaBusca
            placeholder="Buscar diagnóstico (nome, sigla ou CID)"
            itens={ordenarPorGrupo(
              ctx.conteudo.diagnosticos.map((d) => ({
                id: d.id,
                nome: d.nome,
                sinonimos: [...d.sinonimos, d.cid10 ?? ''],
                detalhe: d.cid10,
                grupo: capituloCid(d.cid10),
                feito: hipoteses.includes(d.id),
              })),
              ['Circulatório', 'Respiratório', 'Infecciosas', 'Sinais, sintomas e choque', 'Endócrinas e metabólicas', 'Geniturinário', 'Digestivo', 'Saúde mental', 'Lesões e intoxicações', 'Outros'],
            )}
            aoEscolher={(id) => {
              fazer(`diagnostico:${id}`)
            }}
          />
        </>
      )}
      {aba === 'destino' && !final && proxima && (
        <div className="confirmar">
          <p>
            Encerrar a {ctx.caso.consultas?.[estado.consulta]?.rotulo.toLowerCase()} e agendar o <strong>{proxima.rotulo.toLowerCase()}</strong> {proxima.dias === 1 ? 'para amanhã' : `para daqui a ${proxima.dias} dias`}. Os exames pedidos chegam até lá.
          </p>
          {estado.falasPendentes.length > 0 && <p className="dica">O paciente ainda espera uma resposta sua.</p>}
          <button type="button" className="botao-principal" onClick={() => fazer(`agendar:${proxima.id}`)}>
            {proxima.dias === 1 ? 'Agendar retorno para amanhã' : `Agendar retorno em ${proxima.dias} dias`}
          </button>
        </div>
      )}
      {aba === 'destino' &&
        final &&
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
            <ListaBusca placeholder="Buscar destino" itens={destinos.map((d) => ({ id: d, nome: NOME_DESTINO[d] }))} aoEscolher={setDestino} />
          </>
        ))}
    </Folha>
  )
}
