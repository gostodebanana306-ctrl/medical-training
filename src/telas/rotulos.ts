/** Nomes exibidos na interface. */
import type { DESTINOS, Nivel } from '../motor/esquemas'

export const NOME_DESTINO: Record<(typeof DESTINOS)[number], string> = {
  alta: 'Alta',
  'alta-com-retorno': 'Alta com retorno',
  observacao: 'Observação na unidade',
  internacao: 'Internação',
  uti: 'UTI',
  transferencia: 'Transferência (regulação)',
  hemodinamica: 'Hemodinâmica',
  'centro-cirurgico': 'Centro cirúrgico',
  'encaminhamento-especialidade': 'Encaminhar ao especialista',
  'seguimento-ubs': 'Seguimento na UBS',
}

export const NOME_VIA: Record<string, string> = {
  vo: 'VO (oral)',
  sl: 'SL (sublingual)',
  iv: 'IV (endovenosa)',
  im: 'IM (intramuscular)',
  sc: 'SC (subcutânea)',
  inalatoria: 'Inalatória',
  nasal: 'Nasal',
  retal: 'Retal',
  topica: 'Tópica',
}

export const NOME_GRUPO: Record<string, string> = {
  ID: 'Identificação',
  QP: 'Queixa principal',
  HDA: 'História da doença atual',
  ISDA: 'Outros sintomas',
  AP: 'Antecedentes pessoais',
  AF: 'Antecedentes familiares',
  HV: 'Hábitos de vida',
  GO: 'Gineco-obstétrico',
  SOC: 'Contexto social',
  COM: 'Comunicação',
}

export const NOME_NIVEL: Record<Nivel, { nome: string; descricao: string }> = {
  academico: { nome: 'Acadêmico', descricao: 'Por turnos, com roteiro e até 3 dicas' },
  padrao: { nome: 'Padrão', descricao: 'O relógio corre (com pausa), sem roteiro nem dicas' },
  plantao: { nome: 'Plantão', descricao: 'Relógio rápido e sem pausa' },
}

export const NOME_CATEGORIA: Record<string, string> = {
  impressao: 'Impressão inicial',
  anamnese: 'Anamnese',
  'exame-fisico': 'Exame físico',
  exames: 'Exames',
  diagnostico: 'Diagnóstico',
  conduta: 'Conduta',
  tempo: 'Tempo',
  seguranca: 'Segurança',
  comunicacao: 'Comunicação',
}
