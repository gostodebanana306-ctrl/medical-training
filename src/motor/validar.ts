/**
 * Validação do conteúdo: forma de cada arquivo (esquemas) + checagens entre
 * arquivos (referências cruzadas). Roda nos testes e ao carregar o app.
 */
import { z } from 'zod'
import {
  CasoSchema,
  DESTINOS,
  DiagnosticoSchema,
  ExameSchema,
  IMPRESSOES,
  ManobraSchema,
  MedicamentoSchema,
  OntologiaSchema,
  ProcedimentoSchema,
  type Caso,
  type Condicao,
  type TipoAcao,
} from './esquemas'

export type ConteudoBruto = {
  ontologia: unknown
  exames: unknown
  exameFisico: unknown
  medicamentos: unknown
  procedimentos: unknown
  diagnosticos: unknown
  /** caminho do arquivo → conteúdo */
  casos: Record<string, unknown>
}

export type Conteudo = {
  ontologia: z.infer<typeof OntologiaSchema>
  exames: z.infer<typeof ExameSchema>[]
  exameFisico: z.infer<typeof ManobraSchema>[]
  medicamentos: z.infer<typeof MedicamentoSchema>[]
  procedimentos: z.infer<typeof ProcedimentoSchema>[]
  diagnosticos: z.infer<typeof DiagnosticoSchema>[]
  casos: Caso[]
}

export type ResultadoValidacao = { ok: true; conteudo: Conteudo } | { ok: false; erros: string[] }

function formatarErrosZod(origem: string, erro: z.ZodError): string[] {
  return erro.issues.map((i) => `${origem} → ${i.path.join('.') || '(raiz)'}: ${i.message}`)
}

function analisar<T>(origem: string, schema: z.ZodType<T>, dados: unknown, erros: string[]): T | undefined {
  const r = schema.safeParse(dados)
  if (!r.success) {
    erros.push(...formatarErrosZod(origem, r.error))
    return undefined
  }
  return r.data
}

function idsRepetidos(origem: string, ids: string[], erros: string[]) {
  const vistos = new Set<string>()
  for (const id of ids) {
    if (vistos.has(id)) erros.push(`${origem}: id repetido "${id}"`)
    vistos.add(id)
  }
}

function acoesDaCondicao(c: Condicao): string[] {
  if ('acao' in c) return [c.acao]
  if ('todas' in c) return c.todas.flatMap(acoesDaCondicao)
  if ('alguma' in c) return c.alguma.flatMap(acoesDaCondicao)
  return acoesDaCondicao(c.nao)
}

export function validarConteudo(bruto: ConteudoBruto): ResultadoValidacao {
  const erros: string[] = []

  const ontologia = analisar('ontologia', OntologiaSchema, bruto.ontologia, erros) ?? []
  const exames = analisar('catálogo de exames', z.array(ExameSchema), bruto.exames, erros) ?? []
  const exameFisico = analisar('catálogo de exame físico', z.array(ManobraSchema), bruto.exameFisico, erros) ?? []
  const medicamentos = analisar('catálogo de medicamentos', z.array(MedicamentoSchema), bruto.medicamentos, erros) ?? []
  const procedimentos = analisar('catálogo de procedimentos', z.array(ProcedimentoSchema), bruto.procedimentos, erros) ?? []
  const diagnosticos = analisar('catálogo de diagnósticos', z.array(DiagnosticoSchema), bruto.diagnosticos, erros) ?? []

  idsRepetidos('ontologia', ontologia.map((i) => i.id), erros)
  idsRepetidos('exames', exames.map((i) => i.id), erros)
  idsRepetidos('exame físico', exameFisico.map((i) => i.id), erros)
  idsRepetidos('medicamentos', medicamentos.map((i) => i.id), erros)
  idsRepetidos('procedimentos', procedimentos.map((i) => i.id), erros)
  idsRepetidos('diagnósticos', diagnosticos.map((i) => i.id), erros)

  const alvos: Record<TipoAcao, Set<string>> = {
    perguntar: new Set(ontologia.map((i) => i.id)),
    examinar: new Set(exameFisico.map((i) => i.id)),
    'pedir-exame': new Set(exames.map((i) => i.id)),
    prescrever: new Set(medicamentos.map((i) => i.id)),
    procedimento: new Set(procedimentos.map((i) => i.id)),
    diagnostico: new Set(diagnosticos.map((i) => i.id)),
    destino: new Set<string>(DESTINOS),
    impressao: new Set<string>(IMPRESSOES),
  }

  const casos: Caso[] = []
  for (const [arquivo, dados] of Object.entries(bruto.casos)) {
    const caso = analisar(arquivo, CasoSchema, dados, erros)
    if (!caso) continue
    casos.push(caso)
    const e = (msg: string) => erros.push(`${arquivo} → ${msg}`)

    const pasta = arquivo.split('/').slice(-2, -1)[0]
    if (pasta !== caso.cenario && pasta !== 'exemplo') e(`está na pasta "${pasta}" mas o cenário é "${caso.cenario}"`)

    for (const id of Object.keys(caso.anamnese.respostas))
      if (!alvos.perguntar.has(id)) e(`anamnese: a intenção "${id}" não existe na ontologia`)
    for (const id of Object.keys(caso.exame_fisico))
      if (!alvos.examinar.has(id)) e(`exame_fisico: a manobra "${id}" não existe no catálogo`)
    for (const id of Object.keys(caso.exames)) {
      const ex = exames.find((x) => x.id === id)
      if (!ex) e(`exames: o exame "${id}" não existe no catálogo`)
      else if (!ex.disponivel[caso.cenario]) e(`exames: "${id}" não está disponível no cenário ${caso.cenario}`)
    }
    for (const id of [caso.diagnostico.principal, ...caso.diagnostico.diferenciais])
      if (!alvos.diagnostico.has(id)) e(`diagnostico: "${id}" não existe no catálogo de diagnósticos`)

    const refs = new Set(caso.referencias.map((r) => r.id))
    idsRepetidos(`${arquivo} → rubrica`, caso.rubrica.map((r) => r.id), erros)
    idsRepetidos(`${arquivo} → eventos`, caso.eventos.map((r) => r.id), erros)

    const condicoes: { onde: string; c: Condicao }[] = [
      ...caso.rubrica.map((r) => ({ onde: `rubrica "${r.id}"`, c: r.condicao })),
      ...caso.eventos.flatMap((ev) => (ev.quando.a_menos_que ? [{ onde: `evento "${ev.id}"`, c: ev.quando.a_menos_que }] : [])),
    ]
    for (const ev of caso.eventos) {
      if (ev.quando.apos) condicoes.push({ onde: `evento "${ev.id}" (apos)`, c: { acao: ev.quando.apos } })
      for (const id of Object.keys(ev.anamnese ?? {}))
        if (!alvos.perguntar.has(id)) e(`evento "${ev.id}": a intenção "${id}" não existe na ontologia`)
      for (const id of Object.keys(ev.exame_fisico ?? {}))
        if (!alvos.examinar.has(id)) e(`evento "${ev.id}": a manobra "${id}" não existe no catálogo`)
      for (const id of Object.keys(ev.exames ?? {}))
        if (!alvos['pedir-exame'].has(id)) e(`evento "${ev.id}": o exame "${id}" não existe no catálogo`)
    }
    for (const [i, p] of (caso.caminho_ideal ?? []).entries()) {
      const a = typeof p === 'string' ? p : 'acao' in p ? p.acao : undefined
      if (a) condicoes.push({ onde: `caminho_ideal[${i}]`, c: { acao: a } })
    }
    if (caso.status !== 'exemplo') {
      if (!caso.caminho_ideal?.length) e('falta o caminho_ideal (o jogador robô precisa dele)')
      if (!caso.pontos_chave || caso.pontos_chave.length < 2) e('faltam os pontos_chave (2 a 4 frases para levar para casa)')
    }
    for (const { onde, c } of condicoes) {
      for (const a of acoesDaCondicao(c)) {
        const [tipo, alvo] = a.split(':') as [TipoAcao, string]
        if (!alvos[tipo].has(alvo)) e(`${onde}: a ação "${a}" aponta para "${alvo}", que não existe`)
      }
    }
    for (const r of caso.rubrica) if (!refs.has(r.ref)) e(`rubrica "${r.id}": a referência "${r.ref}" não está em referencias`)

    if (!caso.rubrica.some((r) => r.tipo === 'obrigatorio')) e('a rubrica precisa de pelo menos um item obrigatório')
    if (caso.status === 'aprovado' && !caso.revisao) e('caso "aprovado" precisa do bloco revisao (revisor e data)')
  }
  idsRepetidos('casos', casos.map((c) => c.id), erros)

  if (erros.length) return { ok: false, erros }
  return { ok: true, conteudo: { ontologia, exames, exameFisico, medicamentos, procedimentos, diagnosticos, casos } }
}
