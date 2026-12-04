import { describe, expect, it } from 'bun:test'
import { fromPdaJson, toPdaJson } from './pdaJson'
import { PDA_PRESETS } from './presets'
import { EPSILON } from './types'

const anbn = PDA_PRESETS.find((p) => p.id === 'anbn')!.automaton
const essence = (a: typeof anbn) => ({
  states: a.states.map((s) => [s.label, s.isInitial, s.isAccepting]),
  transitions: a.transitions.map((t) => [t.from, t.symbol, t.pop, t.push, t.to]),
})

describe('JSON de autômato de pilha', () => {
  it('ida e volta preserva estados, inicial, aceitação e transições', () => {
    expect(essence(fromPdaJson(toPdaJson(anbn)))).toEqual(essence(anbn))
  })

  it('exporta no formato do enunciado, com ε como ""', () => {
    const json = JSON.parse(toPdaJson(anbn))
    expect(json.inicial).toBe('q1')
    expect(json.aceitacao).toEqual(['q1', 'q4'])
    expect(json.transicoes[0]).toEqual({ de: 'q1', le: '', desempilha: '', empilha: '$', para: 'q2' })
  })

  it('"" e "ε" significam ε', () => {
    const a = fromPdaJson(JSON.stringify({ inicial: 'q0', aceitacao: [], transicoes: [{ de: 'q0', le: 'ε', desempilha: '', empilha: 'ε', para: 'q0' }] }))
    expect(a.transitions[0]).toMatchObject({ symbol: EPSILON, pop: EPSILON, push: EPSILON })
  })

  it('cria o estado que só aparece em "para"', () => {
    const a = fromPdaJson(JSON.stringify({ inicial: 'q0', aceitacao: ['q9'], transicoes: [{ de: 'q0', le: 'a', desempilha: '', empilha: '', para: 'q9' }] }))
    expect(a.states.map((s) => s.id).sort()).toEqual(['q0', 'q9'])
    expect(a.states.find((s) => s.id === 'q9')!.isAccepting).toBe(true)
  })

  it('recusa JSON sem "inicial"', () => {
    expect(() => fromPdaJson(JSON.stringify({ aceitacao: [], transicoes: [] }))).toThrow('JSON sem "inicial".')
  })

  it('recusa texto que não é JSON, com mensagem em português', () => {
    expect(() => fromPdaJson('{ isso não é json')).toThrow('O texto não é um JSON válido.')
  })

  it('recusa "le" ou "desempilha" com mais de um símbolo', () => {
    const json = (le: string, desempilha: string) => JSON.stringify({ inicial: 'q0', aceitacao: [], transicoes: [{ de: 'q0', le, desempilha, empilha: '', para: 'q0' }] })
    expect(() => fromPdaJson(json('ab', ''))).toThrow('um símbolo só')
    expect(() => fromPdaJson(json('a', 'XY'))).toThrow('um símbolo só')
  })

  it('recusa transição sem "de" ou "para"', () => {
    expect(() => fromPdaJson(JSON.stringify({ inicial: 'q0', aceitacao: [], transicoes: [{ le: 'a' }] }))).toThrow('Transição 1 sem "de" ou "para".')
  })
})
