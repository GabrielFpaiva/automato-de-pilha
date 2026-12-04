import React from 'react'
import type { PdaCopy } from '../core/pda'
import { laneColor } from './laneColor'

interface WordTapeProps {
  input: string
  copies: PdaCopy[]
  lanes: Map<string, number>
}

/** A palavra em casas, com uma marca por cópia na próxima letra que ela vai ler. */
export const WordTape: React.FC<WordTapeProps> = ({ input, copies, lanes }) => (
  <ol className="flex overflow-x-auto" aria-label="Palavra e onde cada cópia está">
    {[...input.split(''), null].map((char, i) => {
      const here = copies.filter((c) => c.pos === i)
      return (
        <li key={i} className="flex min-w-12 flex-col items-center">
          <span
            className={`flex h-12 items-center justify-center text-2xl font-semibold ${
              char === null ? 'px-3 text-base font-normal text-faded' : 'w-12 border-2 border-ink not-first:-ml-0.5'
            }`}
          >
            {char ?? 'fim'}
          </span>
          <span className="flex min-h-7 flex-wrap justify-center gap-x-1.5 pt-1 text-sm font-semibold">
            {here.slice(0, 3).map((c) => (
              <span key={c.id} style={{ color: laneColor(lanes.get(c.id) ?? 0) }}>
                {c.id}
              </span>
            ))}
            {here.length > 3 && <span className="text-faded">+{here.length - 3}</span>}
          </span>
        </li>
      )
    })}
  </ol>
)
