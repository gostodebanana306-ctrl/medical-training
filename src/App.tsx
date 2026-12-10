import { useState } from 'react'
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
  if (caso)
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
      />
    )

  const visiveis = casos.filter((x) => x.status !== 'exemplo')
  const r = resumo(progresso, visiveis.map((c) => c.id))
  return (
    <main className="pagina">
      <header className="topo">
        <div>
          <p className="marca">Medical Training</p>
          <h1>Escolha um caso</h1>
          <p className="progresso-resumo">
            {r.jogados === 0
              ? `${r.total} casos para treinar`
              : `${r.jogados} de ${r.total} casos jogados · média das melhores notas ${r.media}`}
          </p>
        </div>
        <button type="button" className="botao-ajuda" onClick={() => setVerTutorial(true)}>
          <Icone nome="dica" tamanho={18} />
          Como jogar
        </button>
      </header>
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
      {CENARIOS.map((c) => (
        <CartaoCenario key={c} cenario={c} casos={visiveis.filter((x) => x.cenario === c)} progresso={progresso} aoEscolher={setCasoId} />
      ))}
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
          {props.casos.map((caso) => (
            <li key={caso.id}>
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
