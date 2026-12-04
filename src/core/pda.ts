import type { Automaton } from './types'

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
  // tire os _ dos nomes quando for usar
  throw new Error('não implementado')
}
