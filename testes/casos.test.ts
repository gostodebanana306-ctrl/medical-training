/**
 * Todo caso (fora os exemplos) é jogado pelo robô no seu caminho ideal,
 * nos três níveis: precisa tirar 100, sem alertas de dose, e terminar.
 */
import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { jogar } from '../src/motor/robo'
import { avaliar } from '../src/motor/avaliar'
import { NIVEIS } from '../src/motor/esquemas'

const r = carregarConteudo()
if (!r.ok) throw new Error(r.erros.join('\n'))
const casos = r.conteudo.casos.filter((c) => c.status !== 'exemplo')

describe.each(casos.map((c) => [c.id, c] as const))('caminho ideal · %s', (_id, caso) => {
  it.each(NIVEIS)('nível %s: nota 100, sem alertas, atendimento encerrado', (nivel) => {
    const ctx = { caso, conteudo: r.ok ? r.conteudo : (undefined as never) }
    const { estado } = jogar(ctx, caso.caminho_ideal!, nivel)
    const a = avaliar(estado, ctx)
    const faltou = a.itens.filter((i) => i.status === 'nao-cumprido' || i.status === 'atrasado' || i.status === 'cometido')
    expect(faltou.map((i) => `${i.item.id}:${i.status}`)).toEqual([])
    expect(a.doses).toEqual([])
    expect(a.nota).toBe(100)
    expect(a.diagnostico.acertou).toBe(true)
    expect(estado.encerrado).toBe(true)
    expect(estado.ordens.filter((o) => o.executaEm === undefined)).toEqual([])
  })
})
