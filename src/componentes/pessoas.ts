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
  brinco?: string
  oculos?: boolean
  rugas?: boolean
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
