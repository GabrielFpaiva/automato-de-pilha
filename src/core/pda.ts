import { type Automaton, EPSILON } from './types'

export type CopyStatus = 'viva' | 'morta' | 'aceita'

/** Uma cópia do autômato: em que estado está, quanto da entrada já leu e a sua própria pilha. */
export interface PdaCopy {
  id: string // 'c1', 'c2'... na ordem de criação
  parentId: string | null
  stateId: string
  pos: number // quantos símbolos da entrada já leu
  stack: string[] // índice 0 = topo
  viaTransitionId: string | null
  status: CopyStatus
}

export interface PdaStep {
  index: number
  copies: PdaCopy[]
}

export interface PdaLimits {
  maxSteps: number
  maxCopies: number
}

export const DEFAULT_LIMITS: PdaLimits = { maxSteps: 200, maxCopies: 500 }

export interface PdaResult {
  verdict: 'aceita' | 'rejeita' | 'inconclusivo'
  steps: PdaStep[]
  reason?: string
}

/**
 * Simula um autômato de pilha não-determinístico sobre `input`, passo a passo.
 * Escrito pelo Gabriel: as regras estão em docs/superpowers/plans/2026-12-04-automato-de-pilha.md (Task 1)
 * e em src/core/pda.test.ts.
 */
export function simulatePda(_automaton: Automaton, _input: string, _limits: PdaLimits = DEFAULT_LIMITS): PdaResult {
  const initialStates = _automaton.states.filter((state) => state.isInitial)
  if (initialStates.length === 0) {
    return { verdict: 'rejeita', steps: [], reason: 'O autômato não tem estado inicial.' }
  }

  const acceptingStates = new Set(_automaton.states.filter((state) => state.isAccepting).map((state) => state.id))
  const applicableTransitions = (copy: PdaCopy) => _automaton.transitions.filter((transition) =>
    transition.from === copy.stateId &&
    (transition.symbol === EPSILON || transition.symbol === _input[copy.pos]) &&
    (transition.pop === EPSILON || transition.pop === copy.stack[0]),
  )

  let nextId = 1
  let copies: PdaCopy[] = initialStates.map((state) => ({
    id: `c${nextId++}`,
    parentId: null,
    stateId: state.id,
    pos: 0,
    stack: [],
    viaTransitionId: null,
    status: 'viva',
  }))
  const steps: PdaStep[] = []

  while (true) {
    for (const copy of copies) {
      copy.status = copy.pos === _input.length && acceptingStates.has(copy.stateId)
        ? 'aceita'
        : applicableTransitions(copy).length === 0 ? 'morta' : 'viva'
    }
    steps.push({ index: steps.length, copies })

    if (copies.some((copy) => copy.status === 'aceita')) return { verdict: 'aceita', steps }
    if (!copies.some((copy) => copy.status === 'viva')) return { verdict: 'rejeita', steps }
    if (steps.length > _limits.maxSteps) {
      return { verdict: 'inconclusivo', steps, reason: 'Limite de passos atingido.' }
    }

    const children: PdaCopy[] = []
    const seen = new Set<string>()
    for (const copy of copies) {
      if (copy.status !== 'viva') continue
      for (const transition of applicableTransitions(copy)) {
        const pos = copy.pos + (transition.symbol === EPSILON ? 0 : 1)
        const remainingStack = transition.pop === EPSILON ? [...copy.stack] : copy.stack.slice(1)
        const stack = transition.push === EPSILON ? remainingStack : [...transition.push, ...remainingStack]
        const key = JSON.stringify([transition.to, pos, stack])
        if (seen.has(key)) continue
        seen.add(key)
        children.push({
          id: `c${nextId++}`,
          parentId: copy.id,
          stateId: transition.to,
          pos,
          stack,
          viaTransitionId: transition.id,
          status: 'viva',
        })
        if (children.length > _limits.maxCopies) {
          return { verdict: 'inconclusivo', steps, reason: 'Limite de cópias atingido.' }
        }
      }
    }
    copies = children
  }
}
