import type { ReactNode } from 'react'
import type { Caso } from '../motor/esquemas'
import { Icone } from './Icone'
import { formatarMinuto } from '../motor/simulacao'

const NOME_CENARIO = { ubs: 'UBS · Consultório', upa: 'UPA · Consultório', 'sala-vermelha': 'Sala vermelha · Leito 1' }
const COR_CENARIO = { ubs: '#0E7C6B', upa: '#B45309', 'sala-vermelha': '#B42318' }

export function CabecalhoCaso({ caso, minuto, etapa, aoVoltar, children }: { caso: Caso; minuto: number; etapa?: string; aoVoltar: () => void; children?: ReactNode }) {
  const cor = COR_CENARIO[caso.cenario]
  const tratamento = caso.paciente.sexo === 'M' ? 'Sr.' : 'Sra.'
  const primeiroNome = caso.paciente.nome.split(' ')[0]
  return (
    <header className="cabecalho">
      <button type="button" className="voltar" aria-label="Sair do caso" onClick={aoVoltar}>
        <Icone nome="voltar" />
      </button>
      <div className="cabecalho-texto">
        <div className="cabecalho-local" style={{ color: cor }}>
          {NOME_CENARIO[caso.cenario]}
          {etapa && ` · ${etapa}`}
        </div>
        <div className="cabecalho-nome">
          {caso.paciente.idade >= 50 ? `${tratamento} ${primeiroNome}` : primeiroNome}, {caso.paciente.idade} anos
        </div>
      </div>
      {children}
      <div className="relogio" style={{ background: cor }} aria-label={`Tempo ${etapa ? 'nesta consulta' : 'desde a chegada'}: ${formatarMinuto(minuto)}`}>
        <span>{caso.cenario === 'sala-vermelha' ? 'PORTA' : 'TEMPO'}</span>
        {formatarMinuto(minuto)}
      </div>
    </header>
  )
}
