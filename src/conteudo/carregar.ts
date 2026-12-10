/**
 * Junta todos os arquivos de /conteudo e valida.
 * Os .yaml viram objetos JS na hora do build (plugin em vite.config.ts),
 * então o app não lê arquivos nem acessa a internet para ter os casos.
 */
import { validarConteudo, type ResultadoValidacao } from '../motor/validar'
import ontologia from '../../conteudo/ontologia/anamnese.yaml'
import exames from '../../conteudo/catalogos/exames.yaml'
import exameFisico from '../../conteudo/catalogos/exame-fisico.yaml'
import medicamentos from '../../conteudo/catalogos/medicamentos.yaml'
import procedimentos from '../../conteudo/catalogos/procedimentos.yaml'
import diagnosticos from '../../conteudo/catalogos/diagnosticos.yaml'
import orientacoes from '../../conteudo/catalogos/orientacoes.yaml'
import escores from '../../conteudo/catalogos/escores.yaml'

const casos = import.meta.glob<unknown>('/conteudo/casos/**/*.yaml', { eager: true, import: 'default' })
// traçados de ECG: só a URL entra no pacote; o arquivo é baixado quando o resultado é aberto
const tracados = import.meta.glob<string>('/conteudo/tracados/*.json', { eager: true, query: '?url', import: 'default' })

export function carregarConteudo(): ResultadoValidacao {
  return validarConteudo({ ontologia, exames, exameFisico, medicamentos, procedimentos, diagnosticos, orientacoes, escores, casos, tracados })
}
