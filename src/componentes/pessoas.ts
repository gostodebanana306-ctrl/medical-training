/** Personagens desenhadas nas cenas (aparência; o comportamento fica em cada cena). */

/** Aparência de uma personagem da cena da UPA. */
export type PessoaUPA = {
  /** Prefixo dos ids dos gradientes (duas cenas na mesma página não podem repetir ids). */
  id: string
  /** Pele: centro, meio e borda do gradiente do rosto; `palida` quando a paciente piora. */
  pele: [string, string, string]
  palida: [string, string, string]
  sombra: string
  orelha: [string, string]
  cabelo: string
  penteado: 'coque' | 'curto'
  blusa: [string, string]
  gola: string
  /** Contorno do cabelo curto e cor das sobrancelhas (padrão: grisalhos). */
  cabeloTraco?: string
  sobrancelha?: string
  brinco?: string
  oculos?: boolean
  rugas?: boolean
  barba?: boolean
  /** Onde a dor leva a mão: no peito (padrão), na barriga, ou dor no corpo todo (sem gesto). */
  dor?: 'peito' | 'barriga' | 'corpo'
}

export const MARIANA: PessoaUPA = {
  id: 'mariana',
  pele: ['#C08A66', '#A9714E', '#8C5B3E'],
  palida: ['#B98A6E', '#A67A60', '#8E6852'],
  sombra: '#A36D4C',
  orelha: ['#A66F4D', '#9C6646'],
  cabelo: '#2A1C17',
  penteado: 'coque',
  blusa: ['#EE8B78', '#C9604F'],
  gola: '#B5503F',
  brinco: '#E8C66A',
}

export const APARECIDA: PessoaUPA = {
  id: 'aparecida',
  pele: ['#DDB08C', '#C99572', '#AD7B5A'],
  palida: ['#DCC0A8', '#C9AA90', '#AE9077'],
  sombra: '#BD8865',
  orelha: ['#C38F6C', '#B98563'],
  cabelo: '#C9C5BF',
  penteado: 'curto',
  blusa: ['#A98BD0', '#7B5FAE'],
  gola: '#6A4F99',
  brinco: '#D9DDE3',
  oculos: true,
  rugas: true,
}

export const LOURDES: PessoaUPA = {
  id: 'lourdes',
  pele: ['#9A6A4A', '#83563A', '#6A452E'],
  palida: ['#A07C64', '#8A6A55', '#715644'],
  sombra: '#77503A',
  orelha: ['#86593D', '#7C5237'],
  cabelo: '#E4E1DC',
  penteado: 'coque',
  sobrancelha: '#CFCAC3',
  blusa: ['#7CC29A', '#3F8C64'],
  gola: '#2F6F4E',
  brinco: '#E8C66A',
  rugas: true,
  dor: 'corpo',
}

export const RAFAEL: PessoaUPA = {
  id: 'rafael',
  pele: ['#E3B791', '#CF9E78', '#B4815D'],
  palida: ['#E2CBB6', '#CDB49E', '#B29A85'],
  sombra: '#C08C67',
  orelha: ['#D3A07B', '#C99572'],
  cabelo: '#2B211C',
  penteado: 'curto',
  cabeloTraco: '#1C1512',
  sobrancelha: '#2B211C',
  blusa: ['#5F93D3', '#3A69AE'],
  gola: '#2F5A94',
  barba: true,
  dor: 'barriga',
}

/** Dona Sebastiana (V2): idosa, cabelo grisalho curto, avental do hospital. */
export const SEBASTIANA: PessoaUPA = {
  id: 'sebastiana',
  pele: ['#D9A982', '#C4916B', '#A87652'],
  palida: ['#D6BFA9', '#C2AA94', '#A79079'],
  sombra: '#B07C58',
  orelha: ['#C8956F', '#BE8B66'],
  cabelo: '#C9C5BF',
  penteado: 'curto',
  cabeloTraco: '#A39E97',
  sobrancelha: '#B9B4AD',
  blusa: ['#CFE0EC', '#A9C3D6'],
  gola: '#8FAEC4',
  rugas: true,
  dor: 'corpo',
}
