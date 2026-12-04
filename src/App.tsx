import React, { useEffect, useMemo, useState } from 'react'
import { AutomatonCanvas } from './components/AutomatonCanvas'
import { laneColor } from './components/laneColor'
import { Player } from './components/Player'
import { Stacks } from './components/Stacks'
import { WordTape } from './components/WordTape'
import { assignLanes } from './core/explain'
import { simulatePda } from './core/pda'
import { PDA_PRESETS } from './core/presets'
import type { Automaton } from './core/types'

const STEP_MS = 1100

export const App: React.FC = () => {
  const [preset, setPreset] = useState(PDA_PRESETS[0]!)
  const [automaton, setAutomaton] = useState<Automaton>(preset.automaton)
  const [input, setInput] = useState(preset.sampleInputs.accept[2]!)
  const [rawStep, setStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const result = useMemo(() => simulatePda(automaton, input), [automaton, input])
  const lanes = useMemo(() => assignLanes(result.steps), [result])
  const deepest = useMemo(
    () => result.steps.reduce((max, s) => s.copies.reduce((m, c) => Math.max(m, c.stack.length), max), 0),
    [result],
  )
  const samples = useMemo(() => {
    const words = [...preset.sampleInputs.accept, ...preset.sampleInputs.reject]
    return words.map((word) => ({ word, verdict: simulatePda(automaton, word).verdict }))
  }, [automaton, preset])

  // editar o exemplo mantém o nome; carregar um JSON troca
  const isPreset = automaton.name === preset.automaton.name
  const last = Math.max(0, result.steps.length - 1)
  const step = Math.min(rawStep, last)
  const copies = result.steps[step]?.copies ?? []

  useEffect(() => {
    if (!isPlaying) return
    if (step >= last) {
      setIsPlaying(false)
      return
    }
    const timer = setTimeout(() => setStep(step + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [isPlaying, step, last])

  const goTo = (next: number) => {
    setIsPlaying(false)
    setStep(next)
  }
  const changeInput = (word: string) => {
    setInput(word)
    goTo(0)
  }
  const choosePreset = (next: typeof preset) => {
    setPreset(next)
    setAutomaton(next.automaton)
    changeInput(next.sampleInputs.accept[2]!)
  }
  const togglePlay = () => {
    if (!isPlaying && step >= last) setStep(0)
    setIsPlaying(!isPlaying)
  }

  const marks = copies.map((c) => ({
    stateId: c.stateId,
    transitionId: c.viaTransitionId,
    color: laneColor(lanes.get(c.id) ?? 0),
    dead: c.status === 'morta',
  }))

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-[92rem] flex-wrap items-end justify-between gap-x-10 gap-y-3 px-6 pt-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Autômato de pilha</h1>
          <p className="text-faded">Gabriel Fernandes Paiva, Linguagens Formais e Computabilidade, UFPB</p>
        </div>
        <nav className="flex flex-wrap gap-x-6" aria-label="Exemplos">
          {PDA_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={isPreset && p.id === preset.id}
              onClick={() => choosePreset(p)}
              className={`border-b-4 py-1 text-lg ${
                isPreset && p.id === preset.id ? 'border-ink font-bold' : 'border-transparent text-faded hover:border-line'
              }`}
            >
              {p.title}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[92rem] flex-1 px-6 pb-8 pt-6">
        <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
          <label className="block">
            <span className="block">Palavra para testar</span>
            <input
              type="text"
              value={input}
              onChange={(e) => changeInput(e.target.value)}
              placeholder="vazia"
              spellCheck={false}
              autoCapitalize="off"
              className="mt-1 h-11 w-52 rounded-md border-2 border-ink bg-white px-3 text-xl placeholder:text-faded"
            />
          </label>
          <div className="min-w-0">
            <WordTape input={input} copies={copies} lanes={lanes} />
          </div>
          <div className="max-w-2xl space-y-1 lg:ml-auto">
            {(['aceita', 'rejeita', 'inconclusivo'] as const).map((verdict) => {
              const words = samples.filter((s) => s.verdict === verdict)
              if (words.length === 0) return null
              return (
                <p key={verdict} className="flex flex-wrap items-baseline gap-x-1">
                  <span className="w-28">{{ aceita: 'Aceita', rejeita: 'Rejeita', inconclusivo: 'Sem resposta' }[verdict]}</span>
                  {words.map(({ word }) => (
                    <button
                      key={word}
                      type="button"
                      onClick={() => changeInput(word)}
                      className={`rounded px-2 py-0.5 text-lg ${word === input ? 'bg-ink text-white' : 'hover:bg-tray'}`}
                    >
                      {word || 'vazia'}
                    </button>
                  ))}
                </p>
              )
            })}
          </div>
        </div>

        <div className="mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_27rem]">
          <AutomatonCanvas automaton={automaton} onChange={setAutomaton} marks={marks} hint={isPreset ? preset.description : 'Autômato carregado do JSON.'} />
          <Stacks automaton={automaton} input={input} copies={copies} lanes={lanes} deepest={deepest} />
        </div>
      </main>

      <Player result={result} step={step} isPlaying={isPlaying} onStep={goTo} onTogglePlay={togglePlay} />
    </div>
  )
}

export default App
