/** Nomes exibidos na interface. */
import type { Nivel } from '../motor/esquemas'

export { NOME_DESTINO } from '../motor/esquemas'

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

/** Grupos dos filtros das folhas (E4). A ordem do objeto é a ordem dos grupos. */
export const NOME_CATEGORIA_EXAME: Record<string, string> = {
  laboratorio: 'Laboratório',
  grafico: 'ECG e traçados',
  imagem: 'Imagem',
  'beira-leito': 'Beira-leito',
}

export const NOME_CLASSE_MEDICAMENTO: Record<string, string> = {
  analgesia: 'Analgesia',
  antitromboticos: 'Antitrombóticos',
  cardiovascular: 'Cardiovascular',
  respiratorio: 'Respiratório',
  corticoides: 'Corticoides',
  antimicrobianos: 'Antimicrobianos',
  solucoes: 'Soros e soluções',
  vasoativos: 'Vasoativos',
  outros: 'Outros',
}

/** Capítulos da CID-10 pela letra inicial do código. */
const CAPITULO_CID: Record<string, string> = {
  A: 'Infecciosas',
  B: 'Infecciosas',
  E: 'Endócrinas e metabólicas',
  F: 'Saúde mental',
  I: 'Circulatório',
  J: 'Respiratório',
  K: 'Digestivo',
  N: 'Geniturinário',
  R: 'Sinais, sintomas e choque',
  S: 'Lesões e intoxicações',
  T: 'Lesões e intoxicações',
}

export function capituloCid(cid?: string): string {
  return (cid && CAPITULO_CID[cid.charAt(0)]) || 'Outros'
}

/** Ordena itens pela ordem dos grupos (estável dentro de cada grupo). */
export function ordenarPorGrupo<T extends { grupo?: string }>(itens: T[], ordem: string[]): T[] {
  const pos = (g?: string) => {
    const i = g ? ordem.indexOf(g) : -1
    return i < 0 ? ordem.length : i
  }
  return itens.map((x, i) => ({ x, i })).sort((a, b) => pos(a.x.grupo) - pos(b.x.grupo) || a.i - b.i).map((o) => o.x)
}
