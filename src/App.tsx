import { useMemo } from 'react'
import { carregarConteudo } from './conteudo/carregar'
import { CENARIOS, type Caso } from './motor/esquemas'

const INFO_CENARIO: Record<(typeof CENARIOS)[number], { nome: string; descricao: string; cor: string; fundo: string }> = {
  ubs: { nome: 'UBS', descricao: 'Consultas do dia a dia, com retorno', cor: '#0E7C6B', fundo: '#E6F2EF' },
  upa: { nome: 'UPA', descricao: 'Urgências: tratar, reavaliar e decidir', cor: '#B45309', fundo: '#FEF3E2' },
  'sala-vermelha': { nome: 'Sala vermelha', descricao: 'Emergência em tempo real', cor: '#B42318', fundo: '#FDECEA' },
}

export default function App() {
  const resultado = useMemo(carregarConteudo, [])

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
  return (
    <main className="pagina">
      <header className="topo">
        <p className="marca">Medical Training</p>
        <h1>Escolha um cenário</h1>
      </header>
      {CENARIOS.map((c) => (
        <CartaoCenario key={c} cenario={c} casos={casos.filter((x) => x.cenario === c && x.status !== 'exemplo')} />
      ))}
      <CartaoCenario cenario="ubs" titulo="Exemplos de formato" casos={casos.filter((x) => x.status === 'exemplo')} />
    </main>
  )
}

function CartaoCenario(props: { cenario: (typeof CENARIOS)[number]; casos: Caso[]; titulo?: string }) {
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
              <button type="button" className="caso">
                <strong>{caso.titulo}</strong>
                <span>
                  {caso.paciente.nome}, {caso.paciente.idade} anos · {caso.status}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
