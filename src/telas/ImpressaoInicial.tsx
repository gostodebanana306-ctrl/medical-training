import { useState } from 'react'
import type { Caso } from '../motor/esquemas'
import { CenaPaciente } from '../componentes/CenaPaciente'
import { CabecalhoCaso } from '../componentes/CabecalhoCaso'

const OPCOES = [
  { id: 'estavel', rotulo: 'Estável', cor: '#0E7C6B' },
  { id: 'potencialmente-grave', rotulo: 'Potencialmente grave', cor: '#B45309' },
  { id: 'grave', rotulo: 'Grave · agir agora', cor: '#B42318' },
] as const

type Props = {
  caso: Caso
  aoVoltar: () => void
  aoConfirmar: (impressao: string, achados: string[]) => void
}

export function ImpressaoInicial({ caso, aoVoltar, aoConfirmar }: Props) {
  const [impressao, setImpressao] = useState<string>()
  const [marcados, setMarcados] = useState<string[]>([])
  const { achados, distratores, fala_abertura } = caso.impressao_inicial
  // ordem alfabética: não entrega quais são os achados verdadeiros
  const opcoesAchados = [...achados, ...distratores].sort((a, b) => a.localeCompare(b, 'pt-BR'))

  const alternar = (a: string) => setMarcados((m) => (m.includes(a) ? m.filter((x) => x !== a) : [...m, a]))

  return (
    <div className="tela">
      <CabecalhoCaso caso={caso} minuto={0} aoVoltar={aoVoltar} />
      <div className="cena-moldura">
        <CenaPaciente
          avatar={caso.paciente.avatar}
          sinais={caso.estado_inicial}
          monitor={false}
          altura={260}
          descricao={`${caso.paciente.nome} na maca, no primeiro contato`}
        />
        <span className="etiqueta-cena">👁 Primeiro contato · observe</span>
      </div>

      <div className="corpo">
        <p className="contexto">
          <strong>Contexto:</strong> {caso.contexto}
        </p>
        <p className="balao balao-paciente">{fala_abertura}</p>

        <h2 className="pergunta-titulo">Qual sua impressão inicial?</h2>
        <div className="opcoes-impressao" role="radiogroup" aria-label="Impressão inicial">
          {OPCOES.map((o) => {
            const sel = impressao === o.id
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={sel}
                onClick={() => setImpressao(o.id)}
                style={{ borderColor: o.cor, background: sel ? o.cor : '#fff', color: sel ? '#fff' : o.cor }}
              >
                {o.rotulo}
              </button>
            )
          })}
        </div>

        <h2 className="pergunta-titulo">O que você notou?</h2>
        <div className="chips">
          {opcoesAchados.map((a) => (
            <button key={a} type="button" className="chip" aria-pressed={marcados.includes(a)} onClick={() => alternar(a)}>
              {a}
            </button>
          ))}
        </div>

        <button type="button" className="botao-principal" disabled={!impressao} onClick={() => impressao && aoConfirmar(impressao, marcados)}>
          {impressao ? 'Iniciar atendimento' : 'Escolha uma impressão'}
        </button>
      </div>
    </div>
  )
}
