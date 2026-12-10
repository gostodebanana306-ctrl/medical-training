/**
 * Ficha do consultório (UBS), no lugar do monitor: o que a triagem anotou e
 * as medidas que o próprio médico fez nesta consulta (PA com técnica, peso).
 */
import { achadosDaConsulta, nomeEnfermagem, type Contexto, type Estado } from '../motor/simulacao'
import { MEDIDAS_DA_FICHA } from './ficha'

export function FichaConsultorio({ estado, ctx }: { estado: Estado; ctx: Contexto }) {
  const triagem = ctx.caso.consultas?.[estado.consulta]?.triagem ?? []
  const medidas = achadosDaConsulta(estado, ctx, MEDIDAS_DA_FICHA)
  return (
    <section className="ficha-consultorio" aria-label="Ficha do consultório">
      {triagem.length > 0 && (
        <div>
          <h3>Triagem · {nomeEnfermagem(ctx)}</h3>
          <ul>
            {triagem.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h3>Suas medidas</h3>
        {medidas.length ? (
          <ul>
            {medidas.map((m) => (
              <li key={m.id}>
                <strong>{m.nome}:</strong> {m.texto}
              </li>
            ))}
          </ul>
        ) : (
          <p className="dica">Meça a PA e o peso pelo exame físico; o resultado aparece aqui.</p>
        )}
      </div>
    </section>
  )
}
