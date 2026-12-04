import { describe, expect, it } from 'bun:test'
import { EPSILON, parseTransitionLabel, transitionLabel } from './types'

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

  it('recusa texto sem vírgula', () => {
    expect(() => parseTransitionLabel('a → B')).toThrow('Use o formato')
  })
})
