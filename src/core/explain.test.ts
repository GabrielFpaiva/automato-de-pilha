import { describe, expect, it } from 'bun:test'
import { assignLanes, explainMove, explainOutcome } from './explain'
import { type PdaCopy, simulatePda } from './pda'
import { PDA_PRESETS } from './presets'

const anbn = PDA_PRESETS.find((p) => p.id === 'anbn')!.automaton
const palindromo = PDA_PRESETS.find((p) => p.id === 'palindromo-par')!.automaton
const copy = (over: Partial<PdaCopy>): PdaCopy => ({
  id: 'c2', parentId: 'c1', stateId: 'q2', pos: 0, stack: [], viaTransitionId: null, status: 'viva', ...over,
})

describe('explainMove', () => {
  it('cópia inicial', () => {
    expect(explainMove(copy({ parentId: null }), anbn)).toBe('Começa com a pilha vazia.')
  })
  it('leu e empilhou sem sair do estado', () => {
    expect(explainMove(copy({ viaTransitionId: 't2' }), anbn)).toBe('Leu a e empilhou a.')
  })
  it('leu, desempilhou e mudou de estado', () => {
    expect(explainMove(copy({ viaTransitionId: 't3' }), anbn)).toBe('Leu b, desempilhou a e foi para q3.')
  })
  it('só mudou de estado', () => {
    expect(explainMove(copy({ viaTransitionId: 't4' }), palindromo)).toBe('Não leu nada e foi para q3.')
  })
})

describe('explainOutcome', () => {
  it('viva não tem desfecho', () => {
    expect(explainOutcome(copy({}), anbn, 'ab')).toBe(null)
  })
  it('aceita diz o estado', () => {
    expect(explainOutcome(copy({ stateId: 'q4', pos: 2, status: 'aceita' }), anbn, 'ab')).toBe('Leu tudo e q4 é de aceitação.')
  })
  it('travou com palavra sobrando', () => {
    expect(explainOutcome(copy({ stateId: 'q4', pos: 2, status: 'morta' }), anbn, 'abb')).toBe('Travou: falta ler b e nenhuma seta serve.')
  })
  it('travou depois de ler tudo', () => {
    expect(explainOutcome(copy({ pos: 1, status: 'morta' }), anbn, 'a')).toBe('Travou: leu tudo, mas q2 não é de aceitação.')
  })
})

describe('assignLanes', () => {
  const { steps } = simulatePda(palindromo, 'abba')
  const lanes = assignLanes(steps)

  it('a primeira filha continua na raia da mãe', () => {
    expect(lanes.get('c1')).toBe(0)
    expect(lanes.get(steps[1]!.copies[0]!.id)).toBe(0)
  })
  it('cópias do mesmo passo nunca dividem raia', () => {
    for (const s of steps) expect(new Set(s.copies.map((c) => lanes.get(c.id))).size).toBe(s.copies.length)
  })
  it('a raia de quem morreu volta a ser usada', () => {
    const widest = Math.max(...steps.map((s) => s.copies.length))
    expect(Math.max(...lanes.values())).toBeLessThanOrEqual(widest)
  })
})
