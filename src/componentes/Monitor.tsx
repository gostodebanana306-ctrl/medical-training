import type { Sinais } from '../motor/esquemas'

const NOME_RITMO: Record<Sinais['ritmo'], string> = {
  sinusal: 'Sinusal',
  'taquicardia-sinusal': 'Taqui sinusal',
  'bradicardia-sinusal': 'Bradi sinusal',
  fa: 'FA',
  flutter: 'Flutter',
  tsv: 'TSV',
  tv: 'TV',
  fv: 'FV',
  aesp: 'AESP',
  assistolia: 'Assistolia',
}

/**
 * Faixa de sinais vitais. Antes da monitorização mostra só os sinais da triagem
 * (o usuário não vê o paciente mudar); depois, os sinais atuais, com destaque no que mudou.
 */
export function Monitor({ atual, triagem, monitorizado }: { atual: Sinais; triagem: Sinais; monitorizado: boolean }) {
  const s = monitorizado ? atual : triagem
  const mudou = (k: keyof Sinais) => monitorizado && atual[k] !== triagem[k]
  const itens: { k: keyof Sinais; rotulo: string; valor: string; cor: string; alerta?: boolean }[] = [
    { k: 'fc', rotulo: 'FC', valor: String(s.fc), cor: '#5EE0B5', alerta: s.fc > 100 || s.fc < 50 },
    { k: 'pas', rotulo: 'PA', valor: `${s.pas}/${s.pad}`, cor: '#FFC861', alerta: s.pas < 100 || s.pas >= 180 },
    { k: 'spo2', rotulo: 'SpO₂', valor: `${s.spo2}%`, cor: '#7CC7FF', alerta: s.spo2 < 92 },
    { k: 'fr', rotulo: 'FR', valor: String(s.fr), cor: '#FFFFFF', alerta: s.fr > 24 },
    { k: 'dor', rotulo: 'Dor', valor: `${s.dor}/10`, cor: '#FF9C8F', alerta: s.dor >= 7 },
  ]
  return (
    <section className="monitor" aria-label={monitorizado ? 'Monitor multiparamétrico' : 'Sinais vitais da triagem'}>
      <div className="monitor-topo">
        <span>{monitorizado ? `Monitor · ${NOME_RITMO[s.ritmo]}` : 'Triagem (chegada)'}</span>
        {!monitorizado && <span className="monitor-dica">sem monitor</span>}
      </div>
      <div className="monitor-valores">
        {itens.map((i) => (
          <div key={i.k} className={`sinal${mudou(i.k) || (i.k === 'pas' && mudou('pad')) ? ' mudou' : ''}`}>
            <span className="sinal-rotulo">{i.rotulo}</span>
            <span className="sinal-valor" style={{ color: i.cor }}>
              {i.valor}
              {i.alerta && <span className="sinal-alerta" aria-label="alterado"> !</span>}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
