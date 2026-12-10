import type { Caso } from '../motor/esquemas'
import { formatarMinuto } from '../motor/simulacao'

const NOME_CENARIO = { ubs: 'UBS · Consultório', upa: 'UPA · Consultório', 'sala-vermelha': 'Sala vermelha · Leito 1' }
const COR_CENARIO = { ubs: '#0E7C6B', upa: '#B45309', 'sala-vermelha': '#B42318' }

export function CabecalhoCaso({ caso, minuto, aoVoltar }: { caso: Caso; minuto: number; aoVoltar: () => void }) {
  const cor = COR_CENARIO[caso.cenario]
  const tratamento = caso.paciente.sexo === 'M' ? 'Sr.' : 'Sra.'
  const primeiroNome = caso.paciente.nome.split(' ')[0]
  return (
    <header className="cabecalho">
      <button type="button" className="voltar" aria-label="Sair do caso" onClick={aoVoltar}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <div className="cabecalho-texto">
        <div className="cabecalho-local" style={{ color: cor }}>
          {NOME_CENARIO[caso.cenario]}
        </div>
        <div className="cabecalho-nome">
          {caso.paciente.idade >= 50 ? `${tratamento} ${primeiroNome}` : primeiroNome}, {caso.paciente.idade} anos
        </div>
      </div>
      <div className="relogio" style={{ background: cor }} aria-label={`Tempo desde a chegada: ${formatarMinuto(minuto)}`}>
        <span>{caso.cenario === 'sala-vermelha' ? 'PORTA' : 'TEMPO'}</span>
        {formatarMinuto(minuto)}
      </div>
    </header>
  )
}
