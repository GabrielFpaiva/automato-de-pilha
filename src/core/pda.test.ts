import { describe, expect, it } from 'bun:test'
import { simulatePda } from './pda'
import { PDA_PRESETS } from './presets'
import { type Automaton, EPSILON } from './types'

const preset = (id: string) => PDA_PRESETS.find((p) => p.id === id)!.automaton
const anbn = preset('anbn')
const parenteses = preset('parenteses')
const palindromoPar = preset('palindromo-par')

const E = EPSILON
const state = (id: string, isInitial = false, isAccepting = false) => ({ id, label: id, x: 0, y: 0, isInitial, isAccepting })
const tr = (id: string, from: string, to: string, symbol: string, pop: string, push: string) => ({ id, from, to, symbol, pop, push })

describe('aⁿbⁿ', () => {
  it.each(['', 'ab', 'aabb', 'aaabbb'])('aceita %p', (w) => expect(simulatePda(anbn, w).verdict).toBe('aceita'))
  it.each(['a', 'b', 'ba', 'abb', 'aab', 'abab'])('rejeita %p', (w) => expect(simulatePda(anbn, w).verdict).toBe('rejeita'))
})

describe('parênteses balanceados', () => {
  it.each(['', '()', '(())', '(())()'])('aceita %p', (w) => expect(simulatePda(parenteses, w).verdict).toBe('aceita'))
  it.each(['(', ')', ')(', '(()'])('rejeita %p', (w) => expect(simulatePda(parenteses, w).verdict).toBe('rejeita'))
})

describe('palíndromos de tamanho par', () => {
  it.each(['', 'aa', 'abba', 'baab'])('aceita %p', (w) => expect(simulatePda(palindromoPar, w).verdict).toBe('aceita'))
  it.each(['a', 'ab', 'aba', 'abab'])('rejeita %p', (w) => expect(simulatePda(palindromoPar, w).verdict).toBe('rejeita'))
})

describe('passos e cópias', () => {
  it('passo 0 tem uma cópia no estado inicial, sem ler nada e com a pilha vazia', () => {
    expect(simulatePda(anbn, 'ab').steps[0]!.copies).toMatchObject([
      { id: 'c1', parentId: null, stateId: 'q1', pos: 0, stack: [], viaTransitionId: null },
    ])
  })

  it('o topo da pilha fica no índice 0', () => {
    const steps = simulatePda(anbn, 'aab').steps
    expect(steps.some((s) => s.copies.some((c) => c.pos === 2 && c.stack.join('') === 'aa$'))).toBe(true)
  })

  it('a filha guarda a mãe e a transição usada', () => {
    const second = simulatePda(anbn, 'ab').steps[1]!.copies[0]!
    expect(second).toMatchObject({ parentId: 'c1', stateId: 'q2', pos: 0, stack: ['$'], viaTransitionId: 't1' })
  })

  it('o não-determinismo cria duas cópias vivas ao mesmo tempo', () => {
    const steps = simulatePda(palindromoPar, 'abba').steps
    expect(steps.some((s) => s.copies.filter((c) => c.status === 'viva').length >= 2)).toBe(true)
  })

  it('cópias iguais (estado, posição e pilha) viram uma só', () => {
    const dup: Automaton = {
      states: [state('q0', true), state('q1')],
      transitions: [tr('t1', 'q0', 'q1', E, E, E), tr('t2', 'q0', 'q1', E, E, E)],
    }
    expect(simulatePda(dup, 'x').steps[1]!.copies).toHaveLength(1)
  })

  it('o último passo de uma palavra aceita tem uma cópia aceita', () => {
    const steps = simulatePda(anbn, 'ab').steps
    expect(steps.at(-1)!.copies.some((c) => c.status === 'aceita')).toBe(true)
  })

  it('o último passo de uma palavra rejeitada só tem cópias mortas', () => {
    const steps = simulatePda(anbn, 'abb').steps
    expect(steps.at(-1)!.copies.every((c) => c.status === 'morta')).toBe(true)
  })
})

describe('limites e casos estranhos', () => {
  it('laço vazio que empilha para no limite de passos e diz inconclusivo', () => {
    const loop: Automaton = { states: [state('q0', true)], transitions: [tr('t1', 'q0', 'q0', E, E, 'A')] }
    const r = simulatePda(loop, 'a', { maxSteps: 10, maxCopies: 500 })
    expect(r.verdict).toBe('inconclusivo')
    expect(r.steps.length).toBeLessThanOrEqual(11)
  })

  it('passar do limite de cópias diz inconclusivo', () => {
    expect(simulatePda(palindromoPar, 'abba', { maxSteps: 200, maxCopies: 1 }).verdict).toBe('inconclusivo')
  })

  it('símbolo fora do alfabeto rejeita', () => {
    expect(simulatePda(anbn, 'c').verdict).toBe('rejeita')
  })

  it('sem estado inicial rejeita com o motivo', () => {
    const semInicial: Automaton = { states: [state('q0')], transitions: [] }
    expect(simulatePda(semInicial, 'a')).toEqual({ verdict: 'rejeita', steps: [], reason: 'O autômato não tem estado inicial.' })
  })
})
