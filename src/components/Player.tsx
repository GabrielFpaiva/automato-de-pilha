import React from 'react'
import type { PdaResult } from '../core/pda'

interface PlayerProps {
  result: PdaResult
  step: number
  isPlaying: boolean
  onStep: (step: number) => void
  onTogglePlay: () => void
}

function verdictText(result: PdaResult): { title: string; detail: string; className: string } {
  if (result.verdict === 'aceita') {
    const winner = result.steps.at(-1)!.copies.find((c) => c.status === 'aceita')!
    return { title: 'Palavra aceita', detail: `A cópia ${winner.id} aceitou, e basta uma.`, className: 'text-accept' }
  }
  if (result.verdict === 'rejeita') {
    return { title: 'Palavra rejeitada', detail: result.reason ?? 'Todas as cópias travaram.', className: 'text-reject' }
  }
  return {
    title: 'Sem resposta',
    detail: `${result.reason ?? ''} Isso não prova que a palavra é rejeitada.`.trim(),
    className: 'text-ink',
  }
}

const button = 'h-11 rounded-md border-2 border-ink px-4 font-semibold disabled:opacity-35'

export const Player: React.FC<PlayerProps> = ({ result, step, isPlaying, onStep, onTogglePlay }) => {
  const last = Math.max(0, result.steps.length - 1)
  const verdict = step >= last ? verdictText(result) : null
  return (
    <footer className="sticky bottom-0 z-10 bg-tray">
      <div className="mx-auto flex max-w-[92rem] flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <div className="flex gap-2">
          <button type="button" className={`${button} bg-board`} disabled={step <= 0} onClick={() => onStep(step - 1)}>
            Voltar
          </button>
          <button type="button" className={`${button} bg-ink text-white`} disabled={step >= last} onClick={() => onStep(step + 1)}>
            Avançar
          </button>
          <button type="button" className={`${button} w-24 bg-board`} disabled={last === 0} onClick={onTogglePlay}>
            {isPlaying ? 'Pausar' : 'Tocar'}
          </button>
        </div>
        <label className="flex min-w-60 flex-1 items-center gap-3">
          <span className="whitespace-nowrap tabular-nums">
            Passo {step} de {last}
          </span>
          <input
            type="range"
            min={0}
            max={last}
            value={step}
            disabled={last === 0}
            onChange={(e) => onStep(Number(e.target.value))}
            className="w-full accent-ink"
          />
        </label>
        <p className="w-72 leading-tight md:min-h-12" aria-live="polite">
          {verdict && (
            <>
              <strong className={`block text-xl ${verdict.className}`}>{verdict.title}</strong>
              {verdict.detail}
            </>
          )}
        </p>
      </div>
    </footer>
  )
}
