/** Utilidades de texto para o entendimento das perguntas (sem IA, roda no aparelho). */

export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Palavras que não ajudam a identificar a pergunta. (Interrogativos como "como", "onde" e "quando" ficam: eles distinguem intenções.) */
const PALAVRAS_VAZIAS = new Set(
  (
    'o a os as um uma uns umas de do da dos das e ou em no na nos nas por pelo pela para pra pro com sem que se ' +
    'voce vc senhor senhora sr sra seu sua seus suas meu minha eu ele ela isso isto esse essa aquele aquela ' +
    'tem teve ter esta estao ta tava foi era e eh ja ai aqui la agora algum alguma alguns algumas ' +
    'porque por que muito pouco mais menos tambem entao me te lhe nao sim ne hoje doutor dr dra ' +
    'consegue pode poderia sabe sabia dizer fala falar conta contar'
  ).split(' '),
)

/** Variações coloquiais → forma usada nos exemplos da ontologia. */
const SINONIMOS: Record<string, string> = {
  remedio: 'medicacao',
  remedios: 'medicacao',
  medicamento: 'medicacao',
  medicamentos: 'medicacao',
  medicacoes: 'medicacao',
  derrame: 'avc',
  isquemia: 'avc',
  infartou: 'infarto',
  infartar: 'infarto',
  enfarte: 'infarto',
  infarte: 'infarto',
  cigarro: 'fuma',
  fumante: 'fuma',
  fumar: 'fuma',
  fumou: 'fuma',
  fumo: 'fuma',
  tabagismo: 'fuma',
  bebida: 'bebe',
  beber: 'bebe',
  alcool: 'bebe',
  cerveja: 'bebe',
  quilos: 'peso',
  kg: 'peso',
  pesa: 'peso',
  irradia: 'irradiacao',
  espalha: 'irradiacao',
  corre: 'irradiacao',
  vai: 'irradiacao',
  suou: 'suor',
  suando: 'suor',
  sudorese: 'suor',
  transpirou: 'suor',
  enjoo: 'enjoado',
  nausea: 'enjoado',
  vomitou: 'vomito',
  vomitar: 'vomito',
  ar: 'respirar',
  respiracao: 'respirar',
  dispneia: 'respirar',
  folego: 'respirar',
  sangrou: 'sangramento',
  sangue: 'sangramento',
  sangrando: 'sangramento',
  operou: 'cirurgia',
  operado: 'cirurgia',
  cirurgias: 'cirurgia',
  machucou: 'trauma',
  bateu: 'trauma',
  queda: 'trauma',
  caiu: 'trauma',
  viagra: 'erecao',
  sildenafil: 'erecao',
  tadalafila: 'erecao',
  alergico: 'alergia',
  alergica: 'alergia',
  alergias: 'alergia',
  comecou: 'inicio',
  iniciou: 'inicio',
  desmaiou: 'desmaio',
  desmaiar: 'desmaio',
  apagou: 'desmaio',
  sincope: 'desmaio',
  costas: 'dorso',
  coluna: 'dorso',
  familia: 'familiar',
  pai: 'familiar',
  mae: 'familiar',
  pais: 'familiar',
  anos: 'idade',
  trabalha: 'trabalho',
  profissao: 'trabalho',
  ocupacao: 'trabalho',
  doi: 'dor',
  doendo: 'dor',
  dores: 'dor',
}

export function tokens(s: string): string[] {
  return normalizar(s)
    .split(' ')
    .filter((t) => t.length > 1 && !PALAVRAS_VAZIAS.has(t))
    .map((t) => SINONIMOS[t] ?? t)
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  let anterior = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const atual = [i]
    for (let j = 1; j <= n; j++) {
      atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    anterior = atual
  }
  return anterior[n]
}

/** Duas palavras "batem" se forem iguais, tiverem a mesma raiz ou diferirem por erro de digitação. */
export function palavrasParecidas(a: string, b: string): number {
  if (a === b) return 1
  const raiz = Math.min(a.length, b.length, 5)
  if (raiz >= 4 && a.slice(0, raiz) === b.slice(0, raiz)) return 0.9
  const maior = Math.max(a.length, b.length)
  if (maior >= 5 && levenshtein(a, b) <= 1) return 0.85
  if (maior >= 8 && levenshtein(a, b) <= 2) return 0.75
  return 0
}

/**
 * Similaridade (0 a 1) entre dois conjuntos de palavras: coeficiente de Dice com
 * casamento aproximado, ponderado pelo peso de cada palavra (ex.: IDF).
 */
export function similaridade(a: string[], b: string[], peso: (t: string) => number = () => 1): number {
  if (!a.length || !b.length) return 0
  const somaMelhores = (x: string[], y: string[]) =>
    x.reduce((soma, t) => soma + peso(t) * Math.max(...y.map((u) => palavrasParecidas(t, u))), 0)
  const total = (x: string[]) => x.reduce((soma, t) => soma + peso(t), 0)
  return (somaMelhores(a, b) + somaMelhores(b, a)) / (total(a) + total(b))
}
