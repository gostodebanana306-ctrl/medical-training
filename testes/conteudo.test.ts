import { describe, expect, it } from 'vitest'
import { carregarConteudo } from '../src/conteudo/carregar'
import { validarConteudo, type ConteudoBruto } from '../src/motor/validar'
import ontologia from '../conteudo/ontologia/anamnese.yaml'
import exames from '../conteudo/catalogos/exames.yaml'
import exameFisico from '../conteudo/catalogos/exame-fisico.yaml'
import medicamentos from '../conteudo/catalogos/medicamentos.yaml'
import procedimentos from '../conteudo/catalogos/procedimentos.yaml'
import diagnosticos from '../conteudo/catalogos/diagnosticos.yaml'
import orientacoes from '../conteudo/catalogos/orientacoes.yaml'
import exemplo from '../conteudo/casos/exemplo/exemplo-formato.yaml'

describe('conteúdo do repositório', () => {
  it('todos os casos, catálogos e a ontologia são válidos', () => {
    const r = carregarConteudo()
    if (!r.ok) throw new Error('Conteúdo inválido:\n' + r.erros.join('\n'))
    expect(r.conteudo.casos.length).toBeGreaterThan(0)
  })
  it('os traçados de ECG citados existem e têm 12 derivações a 250 Hz', async () => {
    const r = carregarConteudo()
    if (!r.ok) throw new Error(r.erros.join('\n'))
    const citados = r.conteudo.casos.flatMap((c) => Object.values(c.exames).flatMap((e) => (e.tracado ? [e.tracado] : [])))
    expect(citados).toEqual(expect.arrayContaining(['ptbxl-08773', 'ptbxl-00304']))
    for (const id of citados) {
      const t = (await import(`../conteudo/tracados/${id}.json`)).default
      expect(t.hz).toBe(250)
      expect(Object.keys(t.derivacoes)).toHaveLength(12)
      for (const amostras of Object.values(t.derivacoes) as number[][]) expect(amostras).toHaveLength(2500)
    }
  })
})

/** Cria um conteúdo com uma cópia modificada do caso de exemplo. */
function comCaso(mudar: (c: any) => void, arquivo = '/conteudo/casos/exemplo/x.yaml'): ConteudoBruto {
  const caso = structuredClone(exemplo) as any
  mudar(caso)
  return { ontologia, exames, exameFisico, medicamentos, procedimentos, diagnosticos, orientacoes, casos: { [arquivo]: caso } }
}

function erros(b: ConteudoBruto): string[] {
  const r = validarConteudo(b)
  return r.ok ? [] : r.erros
}

describe('o validador pega erros de autoria', () => {
  it('traçado de ECG que não existe', () => {
    expect(erros(comCaso((c) => (c.exames['ecg-12'] = { resultado: 'x', tracado: 'ptbxl-99999' })))).toEqual(
      expect.arrayContaining([expect.stringMatching(/ptbxl-99999/)]),
    )
  })
  it('campo com nome errado', () => {
    expect(erros(comCaso((c) => (c.pacient = {})))).toEqual(expect.arrayContaining([expect.stringMatching(/pacient/)]))
  })
  it('intenção de anamnese que não existe na ontologia', () => {
    expect(erros(comCaso((c) => (c.anamnese.respostas['HDA.inexistente'] = 'x')))).toEqual(
      expect.arrayContaining([expect.stringMatching(/HDA.inexistente/)]),
    )
  })
  it('ação da rubrica que aponta para exame inexistente', () => {
    expect(erros(comCaso((c) => (c.rubrica[0].condicao = { acao: 'pedir-exame:exame-que-nao-existe' })))).toEqual(
      expect.arrayContaining([expect.stringMatching(/exame-que-nao-existe/)]),
    )
  })
  it('exame indisponível no cenário', () => {
    expect(erros(comCaso((c) => (c.exames = { troponina: { resultado: 'x' } })))).toEqual(
      expect.arrayContaining([expect.stringMatching(/não está disponível no cenário ubs/)]),
    )
  })
  it('referência da rubrica que não existe', () => {
    expect(erros(comCaso((c) => (c.rubrica[0].ref = 'diretriz-fantasma')))).toEqual(
      expect.arrayContaining([expect.stringMatching(/diretriz-fantasma/)]),
    )
  })
  it('caso aprovado sem revisão médica registrada', () => {
    expect(erros(comCaso((c) => (c.status = 'aprovado')))).toEqual(
      expect.arrayContaining([expect.stringMatching(/precisa do bloco revisao/)]),
    )
  })
  it('caso na pasta do cenário errado', () => {
    expect(erros(comCaso(() => {}, '/conteudo/casos/upa/x.yaml'))).toEqual(
      expect.arrayContaining([expect.stringMatching(/pasta "upa"/)]),
    )
  })
})
