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
  OrientacaoSchema,
  EscoreSchema,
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
  orientacoes: unknown
  escores?: unknown
  /** caminho do arquivo → conteúdo */
  casos: Record<string, unknown>
  /** caminho do arquivo do traçado (ECG) → URL para carregar */
  tracados?: Record<string, string>
}

export type Conteudo = {
  ontologia: z.infer<typeof OntologiaSchema>
  exames: z.infer<typeof ExameSchema>[]
  exameFisico: z.infer<typeof ManobraSchema>[]
  medicamentos: z.infer<typeof MedicamentoSchema>[]
  procedimentos: z.infer<typeof ProcedimentoSchema>[]
  diagnosticos: z.infer<typeof DiagnosticoSchema>[]
  orientacoes: z.infer<typeof OrientacaoSchema>[]
  escores: z.infer<typeof EscoreSchema>[]
  casos: Caso[]
  /** id do traçado (ex.: ptbxl-08773) → URL do arquivo */
  tracados: Record<string, string>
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

function folhas(c: Condicao): Extract<Condicao, { acao: string }>[] {
  if ('acao' in c) return [c]
  if ('todas' in c) return c.todas.flatMap(folhas)
  if ('alguma' in c) return c.alguma.flatMap(folhas)
  return folhas(c.nao)
}

function acoesDaCondicao(c: Condicao): string[] {
  return folhas(c).flatMap((f) => (f.depois_de ? [f.acao, f.depois_de] : [f.acao]))
}

export function validarConteudo(bruto: ConteudoBruto): ResultadoValidacao {
  const erros: string[] = []
  const tracados = Object.fromEntries(
    Object.entries(bruto.tracados ?? {}).map(([caminho, url]) => [caminho.replace(/^.*\//, '').replace(/\.json$/, ''), url]),
  )

  const ontologia = analisar('ontologia', OntologiaSchema, bruto.ontologia, erros) ?? []
  const exames = analisar('catálogo de exames', z.array(ExameSchema), bruto.exames, erros) ?? []
  const exameFisico = analisar('catálogo de exame físico', z.array(ManobraSchema), bruto.exameFisico, erros) ?? []
  const medicamentos = analisar('catálogo de medicamentos', z.array(MedicamentoSchema), bruto.medicamentos, erros) ?? []
  const procedimentos = analisar('catálogo de procedimentos', z.array(ProcedimentoSchema), bruto.procedimentos, erros) ?? []
  const diagnosticos = analisar('catálogo de diagnósticos', z.array(DiagnosticoSchema), bruto.diagnosticos, erros) ?? []
  const orientacoes = analisar('catálogo de orientações', z.array(OrientacaoSchema), bruto.orientacoes, erros) ?? []

  idsRepetidos('ontologia', ontologia.map((i) => i.id), erros)
  idsRepetidos('exames', exames.map((i) => i.id), erros)
  idsRepetidos('exame físico', exameFisico.map((i) => i.id), erros)
  idsRepetidos('medicamentos', medicamentos.map((i) => i.id), erros)
  idsRepetidos('procedimentos', procedimentos.map((i) => i.id), erros)
  idsRepetidos('diagnósticos', diagnosticos.map((i) => i.id), erros)
  idsRepetidos('orientações', orientacoes.map((i) => i.id), erros)
  const escores = analisar('catálogo de escores', z.array(EscoreSchema), bruto.escores ?? [], erros) ?? []
  idsRepetidos('escores', escores.map((i) => i.id), erros)
  for (const es of escores) {
    idsRepetidos(`escore ${es.id}: itens`, es.itens.map((i) => i.id), erros)
    const min = es.itens.reduce((t, i) => t + Math.min(...i.opcoes.map((o) => o.pontos)), 0)
    const max = es.itens.reduce((t, i) => t + Math.max(...i.opcoes.map((o) => o.pontos)), 0)
    for (let t = min; t <= max; t++) {
      const n = es.faixas.filter((f) => t >= f.min && t <= f.max).length
      if (n !== 1) erros.push(`escore ${es.id}: o total ${t} está em ${n} faixas (precisa estar em exatamente 1)`)
    }
  }

  const alvos: Record<TipoAcao, Set<string>> = {
    perguntar: new Set(ontologia.map((i) => i.id)),
    examinar: new Set(exameFisico.map((i) => i.id)),
    'pedir-exame': new Set(exames.map((i) => i.id)),
    prescrever: new Set(medicamentos.map((i) => i.id)),
    receitar: new Set(medicamentos.map((i) => i.id)),
    reavaliar: new Set(['paciente']),
    procedimento: new Set(procedimentos.map((i) => i.id)),
    diagnostico: new Set(diagnosticos.map((i) => i.id)),
    destino: new Set<string>(DESTINOS),
    impressao: new Set<string>(IMPRESSOES),
    orientar: new Set(orientacoes.map((i) => i.id)),
    escore: new Set(escores.map((i) => i.id)),
    // por caso, abaixo
    falar: new Set<string>(),
    agendar: new Set<string>(),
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
    for (const [id, esperado] of Object.entries(caso.escores)) {
      const es = escores.find((x) => x.id === id)
      if (!es) {
        e(`escores: "${id}" não existe no catálogo de escores`)
        continue
      }
      for (const [item, aceitos] of Object.entries(esperado.itens)) {
        const def = es.itens.find((i) => i.id === item)
        if (!def) e(`escores.${id}: o item "${item}" não existe`)
        else for (const v of aceitos) if (!def.opcoes.some((o) => o.pontos === v)) e(`escores.${id}.${item}: ${v} não é uma opção do item`)
      }
      for (const def of es.itens) if (!(def.id in esperado.itens)) e(`escores.${id}: falta o esperado do item "${def.id}"`)
    }
    const contextosDoCatalogo = new Set(medicamentos.flatMap((m) => m.doses.flatMap((f) => (f.contexto ? [f.contexto] : []))))
    for (const c of caso.contextos_dose) if (!contextosDoCatalogo.has(c)) e(`contextos_dose: "${c}" não aparece em nenhuma faixa de dose do catálogo`)
    for (const id of Object.keys(caso.exames)) {
      const ex = exames.find((x) => x.id === id)
      if (!ex) e(`exames: o exame "${id}" não existe no catálogo`)
      else if (!ex.disponivel[caso.cenario]) e(`exames: "${id}" não está disponível no cenário ${caso.cenario}`)
      const tracado = caso.exames[id].tracado
      if (tracado && !tracados[tracado]) e(`exames: o traçado "${tracado}" não existe em /conteudo/tracados`)
    }
    for (const id of [caso.diagnostico.principal, ...caso.diagnostico.diferenciais])
      if (!alvos.diagnostico.has(id)) e(`diagnostico: "${id}" não existe no catálogo de diagnósticos`)

    const refs = new Set(caso.referencias.map((r) => r.id))
    idsRepetidos(`${arquivo} → rubrica`, caso.rubrica.map((r) => r.id), erros)
    idsRepetidos(`${arquivo} → eventos`, caso.eventos.map((r) => r.id), erros)
    idsRepetidos(`${arquivo} → falas`, caso.falas.map((r) => r.id), erros)

    // consultas (casos com retorno)
    const idsConsultas = caso.consultas?.map((c) => c.id) ?? []
    if (caso.consultas) {
      idsRepetidos(`${arquivo} → consultas`, idsConsultas, erros)
      if (caso.consultas[0].dias !== 0) e('consultas: a primeira consulta precisa ter dias: 0')
      for (const c of caso.consultas.slice(1)) if (c.dias < 1) e(`consultas: "${c.id}" precisa acontecer pelo menos 1 dia depois da anterior`)
    }
    const alvosCaso = {
      ...alvos,
      falar: new Set(caso.falas.flatMap((f) => f.opcoes.map((o) => `${f.id}.${o.id}`))),
      agendar: new Set(idsConsultas.slice(1)),
    }
    const consultaExiste = (id: string | undefined, onde: string) => {
      if (id !== undefined && !idsConsultas.includes(id)) e(`${onde}: a consulta "${id}" não existe em consultas`)
    }

    for (const id of Object.keys(caso.orientacoes))
      if (!alvos.orientar.has(id)) e(`orientacoes: "${id}" não existe no catálogo de orientações`)
    for (const f of caso.falas) {
      idsRepetidos(`${arquivo} → fala "${f.id}"`, f.opcoes.map((o) => o.id), erros)
      if (!f.opcoes.some((o) => o.nota === 1)) e(`fala "${f.id}": pelo menos uma opção precisa ter nota 1`)
      if (!refs.has(f.ref)) e(`fala "${f.id}": a referência "${f.ref}" não está em referencias`)
    }

    const gatilhos = [...caso.eventos.map((ev) => ({ onde: `evento "${ev.id}"`, q: ev.quando })), ...caso.falas.map((f) => ({ onde: `fala "${f.id}"`, q: f.quando }))]
    const condicoes: { onde: string; c: Condicao }[] = caso.rubrica.map((r) => ({ onde: `rubrica "${r.id}"`, c: r.condicao }))
    for (const { onde, q } of gatilhos) {
      consultaExiste(q.consulta, onde)
      if (q.dose !== undefined && !q.apos) e(`${onde}: "dose" só vale junto com "apos"`)
      if (q.faixa_dose && !q.apos?.startsWith('prescrever:')) e(`${onde}: "faixa_dose" só vale junto com "apos" de uma prescrição`)
      if (q.apos) condicoes.push({ onde: `${onde} (apos)`, c: { acao: q.apos } })
      if (q.se) condicoes.push({ onde: `${onde} (se)`, c: q.se })
      if (q.a_menos_que) condicoes.push({ onde: `${onde} (a_menos_que)`, c: q.a_menos_que })
    }
    for (const id of caso.reavaliacao) if (!alvos.examinar.has(id)) e(`reavaliacao: a manobra "${id}" não existe no catálogo`)
    for (const ev of caso.eventos) {
      if (ev.ao_longo_de && !ev.sinais) e(`evento "${ev.id}": "ao_longo_de" sem "sinais"`)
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
      for (const f of folhas(c)) {
        if (f.espera_min !== undefined && !f.depois_de) e(`${onde}: "espera_min" só vale junto com "depois_de"`)
        if (f.correto && !f.acao.startsWith('escore:')) e(`${onde}: "correto" só vale para ações de escore`)
        if (f.correto && !caso.escores[f.acao.slice(7)]) e(`${onde}: "correto" precisa do esperado em escores.${f.acao.slice(7)}`)
        const prescricao = f.acao.startsWith('prescrever:') || f.acao.startsWith('receitar:')
        if ((f.faixa_dose || f.dose_total) && !prescricao) e(`${onde}: "faixa_dose" e "dose_total" só valem para prescrições`)
        const porKg = (u: string) => u.includes('/kg')
        if ((f.faixa_dose && porKg(f.faixa_dose.unidade)) || (f.dose_total && porKg(f.dose_total.unidade)))
          if (!caso.paciente.peso_kg) e(`${onde}: dose por kg precisa de paciente.peso_kg`)
        consultaExiste(f.consulta, onde)
        consultaExiste(f.ate_consulta, onde)
      }
      for (const a of acoesDaCondicao(c)) {
        const i = a.indexOf(':')
        const tipo = a.slice(0, i) as TipoAcao
        const alvo = a.slice(i + 1)
        if (!alvosCaso[tipo].has(alvo)) e(`${onde}: a ação "${a}" aponta para "${alvo}", que não existe`)
      }
    }
    for (const r of caso.rubrica) if (!refs.has(r.ref)) e(`rubrica "${r.id}": a referência "${r.ref}" não está em referencias`)

    if (!caso.rubrica.some((r) => r.tipo === 'obrigatorio')) e('a rubrica precisa de pelo menos um item obrigatório')
    if (caso.status === 'aprovado' && !caso.revisao) e('caso "aprovado" precisa do bloco revisao (revisor e data)')
  }
  idsRepetidos('casos', casos.map((c) => c.id), erros)

  if (erros.length) return { ok: false, erros }
  return { ok: true, conteudo: { ontologia, exames, exameFisico, medicamentos, procedimentos, diagnosticos, orientacoes, escores, casos, tracados } }
}
