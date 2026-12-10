import { useState } from 'react'
import { carregarConteudo } from './conteudo/carregar'
import { CENARIOS, NIVEIS, type Caso, type Nivel } from './motor/esquemas'
import { Partida } from './telas/Partida'
import { NOME_NIVEL } from './telas/rotulos'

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
        aoSair={() => setCasoId(undefined)}
      />
    )

  return (
    <main className="pagina">
      <header className="topo">
        <p className="marca">Medical Training</p>
        <h1>Escolha um cenário</h1>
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
        <CartaoCenario key={c} cenario={c} casos={casos.filter((x) => x.cenario === c && x.status !== 'exemplo')} aoEscolher={setCasoId} />
      ))}
      {import.meta.env.DEV && (
        <CartaoCenario cenario="ubs" titulo="Exemplos de formato" casos={casos.filter((x) => x.status === 'exemplo')} aoEscolher={setCasoId} />
      )}
      <p className="aviso-legal">Casos fictícios, para treino. Não substituem protocolos institucionais nem o julgamento clínico.</p>
    </main>
  )
}

function CartaoCenario(props: { cenario: (typeof CENARIOS)[number]; casos: Caso[]; titulo?: string; aoEscolher: (id: string) => void }) {
  const info = INFO_CENARIO[props.cenario]
  return (
    <section className="cenario" style={{ borderColor: info.cor }}>
      <div className="cenario-cabeca">
        <span className="selo" style={{ background: info.fundo, color: info.cor }}>
          {props.titulo ?? info.nome}
        </span>
        <span className="contagem">{props.casos.length} caso(s)</span>
      </div>
      {!props.titulo && <p className="descricao">{info.descricao}</p>}
      {props.casos.length === 0 ? (
        <p className="vazio">Em breve.</p>
      ) : (
        <ul className="lista">
          {props.casos.map((caso) => (
            <li key={caso.id}>
              <button type="button" className="caso" onClick={() => props.aoEscolher(caso.id)}>
                <strong>{caso.titulo}</strong>
                <span>
                  {caso.paciente.nome}, {caso.paciente.idade} anos{caso.status !== 'aprovado' && ' · em revisão'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
