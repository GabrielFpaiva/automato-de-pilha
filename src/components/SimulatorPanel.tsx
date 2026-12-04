import { CheckCircle2, CircleHelp, FastForward, Layers, Play, RotateCcw, StepBack, StepForward, XCircle } from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
import { type PdaCopy, type PdaResult, type PdaStep, simulatePda } from '../core/pda'
import type { Automaton } from '../core/types'

interface SimulatorPanelProps {
  automaton: Automaton
  sampleAccept?: string[]
  sampleReject?: string[]
  onStepChange?: (step: PdaStep | null) => void
}

// o simulador pode lançar erro (por exemplo, enquanto não está implementado): mostra o motivo em vez de quebrar a tela
function run(automaton: Automaton, input: string): PdaResult {
  try {
    return simulatePda(automaton, input)
  } catch (err) {
    return { verdict: 'rejeita', steps: [], reason: `Erro no simulador: ${err instanceof Error ? err.message : String(err)}` }
  }
}

const VERDICT = {
  aceita: { text: 'Aceita', icon: CheckCircle2, className: 'bg-neutral-900 border-neutral-900 text-white' },
  rejeita: { text: 'Rejeitada', icon: XCircle, className: 'bg-neutral-100 border-neutral-300 text-neutral-500' },
  inconclusivo: { text: 'Inconclusivo', icon: CircleHelp, className: 'bg-amber-50 border-amber-300 text-amber-800' },
} as const

const STATUS_CLASS: Record<PdaCopy['status'], string> = {
  viva: 'bg-white text-neutral-900',
  morta: 'bg-neutral-100 text-neutral-400 line-through',
  aceita: 'bg-neutral-900 text-white',
}

export const SimulatorPanel: React.FC<SimulatorPanelProps> = ({ automaton, sampleAccept = [], sampleReject = [], onStepChange }) => {
  const [input, setInput] = useState(sampleAccept[1] ?? sampleAccept[0] ?? '')
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const simulation = useMemo(() => run(automaton, input), [automaton, input])
  const labelOf = useMemo(() => new Map(automaton.states.map((s) => [s.id, s.label])), [automaton])
  const batchWords = useMemo(() => Array.from(new Set([...sampleAccept, ...sampleReject])), [sampleAccept, sampleReject])

  useEffect(() => {
    setStepIndex(0)
    setIsPlaying(false)
  }, [automaton, input])

  useEffect(() => {
    if (sampleAccept.length) setInput(sampleAccept[1] ?? sampleAccept[0]!)
  }, [sampleAccept])

  const currentStep = simulation.steps[Math.min(stepIndex, simulation.steps.length - 1)] ?? null

  useEffect(() => {
    onStepChange?.(currentStep)
  }, [currentStep, onStepChange])

  useEffect(() => {
    if (!isPlaying) return
    if (stepIndex >= simulation.steps.length - 1) {
      setIsPlaying(false)
      return
    }
    const timer = setTimeout(() => setStepIndex((prev) => Math.min(prev + 1, simulation.steps.length - 1)), 650)
    return () => clearTimeout(timer)
  }, [isPlaying, stepIndex, simulation.steps.length])

  const isAtFinalStep = stepIndex >= simulation.steps.length - 1
  const verdict = VERDICT[simulation.verdict]
  const alive = currentStep?.copies.filter((c) => c.status !== 'morta').length ?? 0

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-neutral-200 bg-white/90 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center rounded-full border border-neutral-300 bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-900">
            Autômato de pilha
          </span>
          <span className="text-xs text-neutral-500">Simulação passo a passo</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1">
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Cadeia de entrada <code className="text-neutral-900">w</code> (vazio = ε):
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite a cadeia (ex: aabb)"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 font-mono text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="flex items-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false)
                setStepIndex(0)
              }}
              className="rounded-lg bg-neutral-100 p-2 text-neutral-700 hover:bg-neutral-200"
              title="Reiniciar"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={stepIndex <= 0}
              onClick={() => {
                setIsPlaying(false)
                setStepIndex((s) => Math.max(0, s - 1))
              }}
              className="rounded-lg bg-neutral-100 p-2 text-neutral-700 hover:bg-neutral-200 disabled:opacity-40"
              title="Passo anterior"
            >
              <StepBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isAtFinalStep) setStepIndex(0)
                setIsPlaying((p) => !p)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-neutral-900"
            >
              <Play className="h-4 w-4" />
              {isPlaying ? 'Pausar' : 'Simular'}
            </button>
            <button
              type="button"
              disabled={isAtFinalStep}
              onClick={() => {
                setIsPlaying(false)
                setStepIndex((s) => Math.min(simulation.steps.length - 1, s + 1))
              }}
              className="rounded-lg bg-neutral-100 p-2 text-neutral-700 hover:bg-neutral-200 disabled:opacity-40"
              title="Próximo passo"
            >
              <StepForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={isAtFinalStep}
              onClick={() => {
                setIsPlaying(false)
                setStepIndex(simulation.steps.length - 1)
              }}
              className="rounded-lg bg-neutral-100 p-2 text-neutral-700 hover:bg-neutral-200 disabled:opacity-40"
              title="Ir para o fim"
            >
              <FastForward className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-neutral-500">
            Passo {stepIndex} de {Math.max(0, simulation.steps.length - 1)} · entrada &quot;
            <span className="font-mono text-neutral-900">{input || 'ε'}</span>&quot;
          </span>
          <span className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold ${verdict.className}`}>
            <verdict.icon className="h-4 w-4" />
            {verdict.text}
          </span>
        </div>
        {simulation.reason && <p className="mt-2 text-xs text-red-600">{simulation.reason}</p>}
        {simulation.verdict === 'inconclusivo' && (
          <p className="mt-2 text-xs text-amber-800">
            O simulador parou no limite de passos ou de cópias sem achar uma cópia que aceite. Isso não prova que a
            cadeia é rejeitada: pode haver um laço de transições vazias.
          </p>
        )}

        {currentStep && (
          <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50/80 p-3">
            <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
              <Layers className="h-3.5 w-3.5" />
              Cópias neste passo ({currentStep.copies.length}, {alive} viva{alive === 1 ? '' : 's'} ou aceita
              {alive === 1 ? '' : 's'})
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {currentStep.copies.map((copy) => (
                <div
                  key={copy.id}
                  className={`grid grid-cols-[3rem_3rem_1fr_1fr_4rem] items-center gap-2 rounded px-2.5 py-1 font-mono text-xs ${STATUS_CLASS[copy.status]}`}
                >
                  <span title={copy.parentId ? `nasceu de ${copy.parentId}` : 'cópia inicial'}>
                    {copy.id}
                    {copy.parentId && <span className="opacity-60"> ←{copy.parentId}</span>}
                  </span>
                  <span className="font-semibold">{labelOf.get(copy.stateId) ?? copy.stateId}</span>
                  <span>falta: {input.slice(copy.pos) || 'ε'}</span>
                  <span title="topo à esquerda">pilha: {copy.stack.join('') || 'ε'}</span>
                  <span className="text-right font-sans">{copy.status}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-neutral-500">A pilha é mostrada com o topo à esquerda.</p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white/90 p-4">
        <h4 className="text-xs font-semibold text-neutral-700 mb-2.5">Cadeias de teste</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {batchWords.map((w) => {
            const res = run(automaton, w)
            return (
              <button
                key={w}
                type="button"
                onClick={() => setInput(w)}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-xs transition ${
                  w === input
                    ? 'border-neutral-900 bg-neutral-100 text-neutral-900'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300'
                }`}
              >
                <span>&quot;{w || 'ε'}&quot;</span>
                <span
                  className={`ml-1.5 shrink-0 rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold ${
                    res.verdict === 'aceita' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-500'
                  }`}
                >
                  {res.verdict.toUpperCase()}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
