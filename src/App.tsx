import { useState, type CSSProperties } from 'react'
import { carregarConteudo } from './conteudo/carregar'
import { CENARIOS, NIVEIS, type Caso, type Nivel } from './motor/esquemas'
import { Partida } from './telas/Partida'
import { Tutorial } from './telas/Tutorial'
import { NOME_NIVEL } from './telas/rotulos'
import { CenaPaciente } from './componentes/CenaPaciente'
import { Icone } from './componentes/Icone'
import { lerProgresso, marcarTutorialVisto, melhorNota, resumo, tutorialVisto, type Progresso, type ResultadoCaso } from './progresso'

const CHAVE_NIVEL = 'mt:nivel'
function nivelSalvo(): Nivel {
  try {
    const n = localStorage.getItem(CHAVE_NIVEL)
    return (NIVEIS as readonly string[]).includes(n ?? '') ? (n as Nivel) : 'academico'
  } catch {
    return 'academico'
  }
}

const resultado = carregarConteudo()

const INFO_CENARIO: Record<(typeof CENARIOS)[number], { nome: string; descricao: string; cor: string; fundo: string }> = {
  ubs: { nome: 'UBS', descricao: 'Consultas do dia a dia, com retorno', cor: '#0E7C6B', fundo: '#E6F2EF' },
  upa: { nome: 'UPA', descricao: 'Urgências: tratar, reavaliar e decidir', cor: '#B45309', fundo: '#FEF3E2' },
  'sala-vermelha': { nome: 'Sala vermelha', descricao: 'Emergência em tempo real', cor: '#B42318', fundo: '#FDECEA' },
}

export default function App() {
  const [casoId, setCasoId] = useState<string>()
  const [nivel, setNivelEstado] = useState<Nivel>(nivelSalvo)
  const [progresso, setProgresso] = useState<Progresso>(lerProgresso)
  const [verTutorial, setVerTutorial] = useState(() => !tutorialVisto())
  const [filtro, setFiltro] = useState<(typeof CENARIOS)[number]>()
  const fecharTutorial = () => {
    marcarTutorialVisto()
    setVerTutorial(false)
  }
  const setNivel = (n: Nivel) => {
    setNivelEstado(n)
    try {
      localStorage.setItem(CHAVE_NIVEL, n)
    } catch {
      /* sem armazenamento: só não lembra */
    }
  }

  if (!resultado.ok) {
    return (
      <main className="pagina">
        <h1>Conteúdo com erros</h1>
        <p>Corrija os arquivos em /conteudo:</p>
        <ul className="erros">
          {resultado.erros.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </main>
    )
  }

  const casos = resultado.conteudo.casos
  const caso = casos.find((c) => c.id === casoId)
  if (caso) {
    // próximo caso: o primeiro ainda não jogado depois deste, na ordem da tela inicial
    const ordem = CENARIOS.flatMap((c) => casos.filter((x) => x.status !== 'exemplo' && x.cenario === c))
    const depois = [...ordem.slice(ordem.indexOf(caso) + 1), ...ordem.slice(0, ordem.indexOf(caso))]
    const prox = depois.find((x) => !progresso[x.id]) ?? depois[0]
    return (
      <Partida
        key={caso.id}
        caso={caso}
        conteudo={resultado.conteudo}
        nivel={caso.niveis.includes(nivel) ? nivel : caso.niveis[0]}
        aoSair={() => {
          setProgresso(lerProgresso())
          setCasoId(undefined)
        }}
        proximo={
          prox && {
            titulo: prox.titulo,
            ir: () => {
              setProgresso(lerProgresso())
              setCasoId(prox.id)
            },
          }
        }
      />
    )
  }

  const visiveis = casos.filter((x) => x.status !== 'exemplo')
  const r = resumo(progresso, visiveis.map((c) => c.id))
  return (
    <main className="pagina">
      <header className="topo">
        <div>
          <p className="marca">Medical Training</p>
          <h1>Escolha um caso</h1>
        </div>
        <button type="button" className="botao-ajuda" onClick={() => setVerTutorial(true)}>
          <Icone nome="dica" tamanho={18} />
          Como jogar
        </button>
      </header>
      <PainelProgresso jogados={r.jogados} total={r.total} media={r.media} tentativas={visiveis.reduce((t, c) => t + (progresso[c.id]?.tentativas ?? 0), 0)} />
      <div className="controles-inicio">
      <section className="escolha-nivel" aria-label="Nível de dificuldade">
        <div className="abas" role="radiogroup">
          {NIVEIS.map((n) => (
            <button key={n} type="button" role="radio" aria-checked={nivel === n} onClick={() => setNivel(n)}>
              {NOME_NIVEL[n].nome}
            </button>
          ))}
        </div>
        <p className="dica">{NOME_NIVEL[nivel].descricao}</p>
      </section>
      <div className="filtros filtros-inicio" role="group" aria-label="Filtrar por cenário">
        <button type="button" className="filtro" aria-pressed={!filtro} onClick={() => setFiltro(undefined)}>
          Todos · {visiveis.length}
        </button>
        {CENARIOS.map((c) => (
          <button key={c} type="button" className="filtro" aria-pressed={filtro === c} onClick={() => setFiltro(filtro === c ? undefined : c)} style={{ '--cor': INFO_CENARIO[c].cor } as CSSProperties}>
            {INFO_CENARIO[c].nome} · {visiveis.filter((x) => x.cenario === c).length}
          </button>
        ))}
      </div>
      </div>
      <div className="cenarios">
        {CENARIOS.filter((c) => !filtro || c === filtro).map((c) => (
          <CartaoCenario key={c} cenario={c} casos={visiveis.filter((x) => x.cenario === c)} progresso={progresso} aoEscolher={setCasoId} />
        ))}
      </div>
      {import.meta.env.DEV && (
        <CartaoCenario
          cenario="ubs"
          titulo="Exemplos de formato"
          casos={casos.filter((x) => x.status === 'exemplo')}
          progresso={progresso}
          aoEscolher={setCasoId}
        />
      )}
      <p className="aviso-legal">Casos fictícios, para treino. Não substituem protocolos institucionais nem o julgamento clínico.</p>
      {verTutorial && <Tutorial aoFechar={fecharTutorial} />}
    </main>
  )
}

function CartaoCenario(props: {
  cenario: (typeof CENARIOS)[number]
  casos: Caso[]
  progresso: Progresso
  titulo?: string
  aoEscolher: (id: string) => void
}) {
  const info = INFO_CENARIO[props.cenario]
  return (
    <section className="cenario" style={{ borderColor: info.cor }}>
      <div className="cenario-cabeca">
        <span className="selo" style={{ background: info.fundo, color: info.cor }}>
          {props.titulo ?? info.nome}
        </span>
        <span className="contagem">{props.casos.length === 1 ? '1 caso' : `${props.casos.length} casos`}</span>
      </div>
      {!props.titulo && <p className="descricao">{info.descricao}</p>}
      {props.casos.length === 0 ? (
        <p className="vazio">Em breve.</p>
      ) : (
        <ul className="lista">
          {props.casos.map((caso, i) => (
            <li key={caso.id} style={{ '--i': i } as CSSProperties}>
              <CartaoCaso caso={caso} resultado={props.progresso[caso.id]} cor={info.cor} fundo={info.fundo} aoEscolher={props.aoEscolher} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Cartão do caso: o paciente como aparece na chegada, o título e a sua melhor nota. */
function CartaoCaso(props: { caso: Caso; resultado?: ResultadoCaso; cor: string; fundo: string; aoEscolher: (id: string) => void }) {
  const { caso } = props
  const melhor = melhorNota(props.resultado)
  return (
    <button type="button" className="caso" onClick={() => props.aoEscolher(caso.id)}>
      <span className="caso-figura" style={{ background: props.fundo }} aria-hidden="true">
        <CenaPaciente avatar={caso.paciente.avatar} sinais={caso.estado_inicial} monitor={false} descricao="" preencher />
      </span>
      <span className="caso-texto">
        <strong>{caso.titulo}</strong>
        <span>
          {caso.paciente.nome}, {caso.paciente.idade} anos{caso.status !== 'aprovado' && ' · em revisão'}
        </span>
        <span className="caso-meta">
          {caso.tema && <span>{caso.tema}</span>}
          <span>≈ {tempoEstimado(caso)} min</span>
          {caso.dificuldade && (
            <span className={`dificuldade d-${caso.dificuldade}`} aria-label={`Dificuldade: ${NOME_DIFICULDADE[caso.dificuldade].nome}`}>
              <i />
              <i />
              <i />
              {NOME_DIFICULDADE[caso.dificuldade].nome}
            </span>
          )}
        </span>
        <span className="caso-selos">
          {melhor ? (
            <span className="caso-nota" style={{ color: props.cor, borderColor: props.cor }}>
              Melhor nota {melhor.nota} · {NOME_NIVEL[melhor.nivel].nome}
            </span>
          ) : (
            <span className="caso-novo">Novo</span>
          )}
          {props.resultado && props.resultado.tentativas > 1 && <span className="caso-tentativas">{props.resultado.tentativas} tentativas</span>}
        </span>
      </span>
    </button>
  )
}

const NOME_DIFICULDADE = { basico: { nome: 'Básico' }, intermediario: { nome: 'Intermediário' }, avancado: { nome: 'Avançado' } } as const

/** Tempo de jogo aproximado, a partir do tamanho do caminho ideal (múltiplos de 5 min). */
function tempoEstimado(caso: Caso): number {
  return Math.max(10, Math.round(((caso.caminho_ideal?.length ?? 20) * 0.45) / 5) * 5)
}

/** Faixa de progresso: casos jogados (anel), média das melhores notas e tentativas. */
function PainelProgresso({ jogados, total, media, tentativas }: { jogados: number; total: number; media?: number; tentativas: number }) {
  const fracao = total ? jogados / total : 0
  const raio = 22
  const volta = 2 * Math.PI * raio
  return (
    <section className="painel-progresso" aria-label="Seu progresso">
      <div className="anel" aria-hidden="true">
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r={raio} fill="none" stroke="#e1ece8" strokeWidth="6" />
          <circle
            className="anel-valor"
            cx="28"
            cy="28"
            r={raio}
            fill="none"
            stroke="var(--primaria)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={volta}
            strokeDashoffset={volta * (1 - fracao)}
            transform="rotate(-90 28 28)"
          />
        </svg>
        <span>{Math.round(fracao * 100)}%</span>
      </div>
      <div className="progresso-dados">
        <p>
          <strong>
            {jogados} de {total}
          </strong>{' '}
          casos jogados
        </p>
        <p className="progresso-resumo">
          {jogados === 0 ? 'Comece por qualquer cenário. A melhor nota fica salva neste aparelho.' : `Média das melhores notas: ${media} · ${tentativas} tentativa${tentativas === 1 ? '' : 's'}`}
        </p>
      </div>
    </section>
  )
}

