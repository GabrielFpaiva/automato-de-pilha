import React from 'react'
import { explainMove, explainOutcome } from '../core/explain'
import type { PdaCopy } from '../core/pda'
import { type Automaton, EPSILON } from '../core/types'
import { laneColor } from './laneColor'

const MAX_BLOCKS = 7
const MAX_COPIES = 12
const BLOCK = 38

interface StacksProps {
  automaton: Automaton
  input: string
  copies: PdaCopy[]
  lanes: Map<string, number>
  deepest: number // maior pilha da simulação inteira: a altura não muda de um passo para o outro
}

export const Stacks: React.FC<StacksProps> = ({ automaton, input, copies, lanes, deepest }) => {
  const laneOf = (c: PdaCopy) => lanes.get(c.id) ?? 0
  const shown = [...copies].sort((a, b) => laneOf(a) - laneOf(b)).slice(0, MAX_COPIES)
  const height = (Math.min(Math.max(deepest, 3), MAX_BLOCKS) + 1) * BLOCK

  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-5 gap-y-8">
        {shown.map((copy) => {
          const color = laneColor(laneOf(copy))
          const state = automaton.states.find((s) => s.id === copy.stateId)?.label ?? copy.stateId
          const popped = automaton.transitions.find((t) => t.id === copy.viaTransitionId)?.pop
          const visible = copy.stack.slice(0, MAX_BLOCKS)
          const hidden = copy.stack.length - visible.length
          const outcome = explainOutcome(copy, automaton, input)
          return (
            <section key={laneOf(copy)} aria-label={`Cópia ${copy.id}`}>
              <div
                className="flex flex-col items-center justify-end border-b-4"
                style={{ height, borderColor: color, opacity: copy.status === 'morta' ? 0.45 : 1 }}
              >
                {popped && popped !== EPSILON && (
                  <span
                    key={copy.id}
                    aria-hidden
                    className="block-out flex w-20 shrink-0 items-center justify-center border-2 border-dashed text-xl"
                    style={{ height: BLOCK, marginBottom: -BLOCK, borderColor: color, color }}
                  >
                    {popped}
                  </span>
                )}
                {copy.stack.length === 0 && <span className="pb-2 text-faded">vazia</span>}
                {visible.map((symbol, i) => (
                  <span
                    key={`${copy.stack.length - i}${symbol}`}
                    className="block-in -mb-0.5 flex w-20 shrink-0 items-center justify-center border-2 text-xl font-semibold"
                    style={{
                      height: BLOCK,
                      borderColor: color,
                      background: i === 0 ? color : 'var(--color-board)',
                      color: i === 0 ? '#fff' : color,
                    }}
                  >
                    {symbol}
                  </span>
                ))}
                {hidden > 0 && <span className="text-sm text-faded">mais {hidden} embaixo</span>}
              </div>
              <h3 className="mt-2 text-lg font-bold" style={{ color }}>
                {copy.id} em {state}
              </h3>
              {copy.parentId && <p className="text-sm text-faded">nasceu de {copy.parentId}</p>}
              <p className="leading-snug">{explainMove(copy, automaton)}</p>
              {outcome && (
                <p className={`mt-1 font-semibold leading-snug ${copy.status === 'aceita' ? 'text-accept' : 'text-reject'}`}>
                  {outcome}
                </p>
              )}
            </section>
          )
        })}
      </div>
      {copies.length > shown.length && (
        <p className="mt-4 text-faded">E mais {copies.length - shown.length} cópias neste passo.</p>
      )}
    </div>
  )
}
