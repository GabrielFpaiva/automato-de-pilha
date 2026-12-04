import { describe, expect, it } from 'bun:test'
import { EPSILON, groupEdges, parseTransitionLabel, transitionLabel } from './types'

const t = (symbol: string, pop: string, push: string) => ({ id: 't', from: 'q0', to: 'q1', symbol, pop, push })

describe('transitionLabel', () => {
  it('mostra lê, desempilha e empilha', () => {
    expect(transitionLabel(t('a', 'X', 'YZ'))).toBe('a, X → YZ')
  })

  it('mostra ε nos três campos', () => {
    expect(transitionLabel(t(EPSILON, EPSILON, EPSILON))).toBe('ε, ε → ε')
  })
})

describe('parseTransitionLabel', () => {
  it('lê várias transições separadas por ;, com → ou ->', () => {
    expect(parseTransitionLabel('a, X → YZ; ε,ε->$')).toEqual([
      { symbol: 'a', pop: 'X', push: 'YZ' },
      { symbol: EPSILON, pop: EPSILON, push: '$' },
    ])
  })

  it('campo vazio vira ε', () => {
    expect(parseTransitionLabel('b, A → ')).toEqual([{ symbol: 'b', pop: 'A', push: EPSILON }])
  })

  it('recusa texto sem seta', () => {
    expect(() => parseTransitionLabel('a X')).toThrow('Use o formato')
  })

  it('recusa ler ou desempilhar mais de um símbolo', () => {
    expect(() => parseTransitionLabel('ab, X → Y')).toThrow('um símbolo só')
    expect(() => parseTransitionLabel('a, XY → Y')).toThrow('um símbolo só')
  })

  it('recusa texto sem vírgula', () => {
    expect(() => parseTransitionLabel('a → B')).toThrow('Use o formato')
  })
})

describe('groupEdges', () => {
  it('junta as transições do mesmo par num grupo, com um rótulo por transição diferente', () => {
    const g = groupEdges([
      { id: 't1', from: 'q0', to: 'q1', symbol: 'a', pop: EPSILON, push: 'A' },
      { id: 't2', from: 'q0', to: 'q1', symbol: 'b', pop: 'A', push: EPSILON },
      { id: 't3', from: 'q1', to: 'q0', symbol: 'a', pop: EPSILON, push: 'A' },
    ])
    expect(g.get('q0:::q1')).toEqual({ from: 'q0', to: 'q1', labels: ['a, ε → A', 'b, A → ε'], ids: ['t1', 't2'] })
    expect(g.size).toBe(2)
  })
})
