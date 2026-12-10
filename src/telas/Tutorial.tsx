import { useState } from 'react'
import { Folha } from '../componentes/Folha'
import { Icone, type NomeIcone } from '../componentes/Icone'

const PASSOS: { icone: NomeIcone; titulo: string; texto: string }[] = [
  {
    icone: 'coracao',
    titulo: 'Você está de plantão',
    texto:
      'Cada caso é fictício e segue diretrizes atuais. Não há resposta escondida: o que conta é conduzir bem, na ordem e no tempo certos. No fim, o debriefing mostra o que você fez, o que faltou e as fontes.',
  },
  {
    icone: 'olho',
    titulo: 'Primeiro, olhe o paciente',
    texto: 'Antes de qualquer pergunta, diga se ele parece estável, potencialmente grave ou grave. É a sua impressão inicial, e ela também vale nota.',
  },
  {
    icone: 'enviar',
    titulo: 'Converse como numa consulta',
    texto: 'Digite as perguntas do seu jeito ("desde quando?", "já teve isso antes?"). Exame físico, exames e prescrição ficam nos botões de baixo.',
  },
  {
    icone: 'relogio',
    titulo: 'O tempo é parte do caso',
    texto:
      'Cada ação gasta minutos e o paciente muda com o tempo: melhora com o tratamento certo, piora sem ele. A equipe cumpre suas ordens enquanto você segue. No nível Acadêmico o tempo só anda quando você age.',
  },
  {
    icone: 'decidir',
    titulo: 'Decida o destino',
    texto: 'Alta, observação, internação ou transferência: decidir encerra o atendimento e abre o debriefing. Jogue de novo para melhorar a nota; a melhor fica salva neste aparelho.',
  },
]

/** Tutorial curto, mostrado no primeiro uso e reaberto pelo botão "Como jogar". */
export function Tutorial({ aoFechar }: { aoFechar: () => void }) {
  const [i, setI] = useState(0)
  const passo = PASSOS[i]
  const ultimo = i === PASSOS.length - 1
  return (
    <Folha titulo="Como jogar" aoFechar={aoFechar}>
      <div className="tutorial" aria-live="polite">
        <span className="tutorial-icone" aria-hidden="true">
          <Icone nome={passo.icone} tamanho={28} />
        </span>
        <h3>{passo.titulo}</h3>
        <p>{passo.texto}</p>
        <div className="tutorial-pontos" aria-label={`Passo ${i + 1} de ${PASSOS.length}`}>
          {PASSOS.map((p, k) => (
            <span key={p.titulo} className={k === i ? 'atual' : undefined} />
          ))}
        </div>
      </div>
      <div className="linha">
        {i > 0 ? (
          <button type="button" className="botao-secundario" onClick={() => setI(i - 1)}>
            Voltar
          </button>
        ) : (
          <button type="button" className="botao-secundario" onClick={aoFechar}>
            Pular
          </button>
        )}
        <button type="button" className="botao-principal" onClick={() => (ultimo ? aoFechar() : setI(i + 1))}>
          {ultimo ? 'Começar' : 'Próximo'}
        </button>
      </div>
    </Folha>
  )
}
