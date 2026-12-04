import React, { useRef, useState } from 'react'
import { fromPdaJson, toPdaJson } from '../core/pdaJson'
import { exportAutomatonToSvg } from '../core/svgExport'
import {
  type Automaton,
  autoLayoutAutomaton,
  groupEdges,
  EPSILON,
  parseTransitionLabel,
  transitionLabel,
} from '../core/types'
import { LANE_COLORS } from './laneColor'

export type EditorTool = 'select' | 'add-state' | 'add-transition'

/** Onde uma cópia está, a seta que ela acabou de usar e a cor dela. */
export interface CopyMark {
  stateId: string
  transitionId: string | null
  color: string
  dead: boolean
}

interface AutomatonCanvasProps {
  automaton: Automaton
  onChange: (next: Automaton) => void
  marks: CopyMark[]
  hint: string
}

const RADIUS = 30
const WIDTH = 860
const HEIGHT = 380
const INK = '#2b2f33'
const IDLE = '#7d878e'

/** Fatia `i` de `n` de um círculo: um estado com várias cópias mostra a cor de todas. */
function slicePath(x: number, y: number, r: number, i: number, n: number): string {
  const at = (k: number) => `${x + r * Math.sin((2 * Math.PI * k) / n)} ${y - r * Math.cos((2 * Math.PI * k) / n)}`
  return `M ${x} ${y} L ${at(i)} A ${r} ${r} 0 ${n === 2 ? 1 : 0} 1 ${at(i + 1)} Z`
}

const EdgeLabel: React.FC<{ lines: string[]; x: number; y: number; width: number; colorOf: (label: string) => string | undefined }> = ({
  lines, x, y, width, colorOf,
}) => (
  <>
    <rect x={x - width / 2} y={y - lines.length * 9} width={width} height={lines.length * 18} fill="var(--color-board)" />
    {lines.map((line, i) => (
      <text
        key={line}
        x={x}
        y={y - lines.length * 9 + i * 18 + 14}
        textAnchor="middle"
        fontSize={16}
        fontWeight={colorOf(line) ? 800 : 500}
        fill={colorOf(line) ?? INK}
      >
        {line}
      </text>
    ))}
  </>
)

export const AutomatonCanvas: React.FC<AutomatonCanvasProps> = ({
  automaton,
  onChange,
  marks,
  hint,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [tool, setTool] = useState<EditorTool>('select')
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null)
  const [draggingStateId, setDraggingStateId] = useState<string | null>(null)
  const [transitionSourceId, setTransitionSourceId] = useState<string | null>(null)
  const [pendingTransitionTarget, setPendingTransitionTarget] = useState<{
    from: string
    to: string
  } | null>(null)
  const [symbolInput, setSymbolInput] = useState('a, ε → A')
  const [transitionError, setTransitionError] = useState<string | null>(null)
  const [jsonModalOpen, setJsonModalOpen] = useState(false)
  const [jsonText, setJsonText] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  const stateMap = new Map(automaton.states.map((s) => [s.id, s]))

  const getSvgCoords = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const rect = svg.getBoundingClientRect()
    const scale = WIDTH / rect.width
    return {
      x: Math.round((e.clientX - rect.left) * scale),
      y: Math.round((e.clientY - rect.top) * scale),
    }
  }

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.target !== svgRef.current && (e.target as SVGElement).tagName !== 'rect') {
      return
    }

    if (tool === 'add-state') {
      const { x, y } = getSvgCoords(e)
      let idx = automaton.states.length
      while (automaton.states.some((s) => s.id === `q${idx}` || s.label === `q${idx}`)) {
        idx++
      }
      const newId = `q${idx}`
      const next: Automaton = {
        ...automaton,
        states: [
          ...automaton.states,
          {
            id: newId,
            label: newId,
            x: Math.max(50, Math.min(810, x)),
            y: Math.max(50, Math.min(HEIGHT - 50, y)),
            isInitial: automaton.states.length === 0,
            isAccepting: false,
          },
        ],
      }
      onChange(next)
      setSelectedStateId(newId)
    } else {
      setSelectedStateId(null)
      setTransitionSourceId(null)
    }
  }

  const handleStateMouseDown = (e: React.MouseEvent, stateId: string) => {
    e.stopPropagation()

    if (tool === 'select') {
      setSelectedStateId(stateId)
      setDraggingStateId(stateId)
    } else if (tool === 'add-transition') {
      if (!transitionSourceId) {
        setTransitionSourceId(stateId)
      } else {
        setPendingTransitionTarget({ from: transitionSourceId, to: stateId })
        setSymbolInput('a, ε → A')
        setTransitionError(null)
        setTransitionSourceId(null)
      }
    }
  }

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggingStateId) return
    const { x, y } = getSvgCoords(e)
    onChange({
      ...automaton,
      states: automaton.states.map((s) =>
        s.id === draggingStateId
          ? {
              ...s,
              x: Math.max(45, Math.min(815, x)),
              y: Math.max(45, Math.min(HEIGHT - 45, y)),
            }
          : s,
      ),
    })
  }

  const handleMouseUp = () => {
    setDraggingStateId(null)
  }

  const confirmAddTransition = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pendingTransitionTarget) return
    let parts: ReturnType<typeof parseTransitionLabel>
    try {
      parts = parseTransitionLabel(symbolInput)
    } catch (err) {
      setTransitionError(err instanceof Error ? err.message : 'Transição inválida.')
      return
    }
    setTransitionError(null)
    const newTransitions = [...automaton.transitions]

    for (const part of parts) {
      const exists = newTransitions.some(
        (t) =>
          t.from === pendingTransitionTarget.from &&
          t.to === pendingTransitionTarget.to &&
          transitionLabel(t) === transitionLabel(part),
      )
      if (!exists) {
        newTransitions.push({
          id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          from: pendingTransitionTarget.from,
          to: pendingTransitionTarget.to,
          ...part,
        })
      }
    }

    onChange({ ...automaton, transitions: newTransitions })
    setPendingTransitionTarget(null)
  }

  const toggleInitial = (stateId: string) => {
    onChange({
      ...automaton,
      states: automaton.states.map((s) => ({
        ...s,
        isInitial: s.id === stateId ? !s.isInitial : false,
      })),
    })
  }

  const toggleAccepting = (stateId: string) => {
    onChange({
      ...automaton,
      states: automaton.states.map((s) =>
        s.id === stateId ? { ...s, isAccepting: !s.isAccepting } : s,
      ),
    })
  }

  const deleteState = (stateId: string) => {
    onChange({
      ...automaton,
      states: automaton.states.filter((s) => s.id !== stateId),
      transitions: automaton.transitions.filter(
        (t) => t.from !== stateId && t.to !== stateId,
      ),
    })
    setSelectedStateId(null)
  }

  const deleteEdgeGroup = (from: string, to: string) => {
    onChange({
      ...automaton,
      transitions: automaton.transitions.filter(
        (t) => !(t.from === from && t.to === to),
      ),
    })
  }

  const handleDownloadSvg = () => {
    const svgContent = exportAutomatonToSvg(automaton, WIDTH, HEIGHT)
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(automaton.name ?? 'automato').toLowerCase().replace(/\s+/g, '-')}.svg`
    a.click()
    URL.revokeObjectURL(url)
  }

  const openJsonModal = () => {
    setJsonText(toPdaJson(automaton))
    setJsonError(null)
    setJsonModalOpen(true)
  }

  const handleImportJson = () => {
    try {
      const imported = fromPdaJson(jsonText)
      onChange(imported)
      setJsonModalOpen(false)
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'JSON inválido.')
    }
  }

  // Agrupa arestas (from, to)
  const groupedEdges = groupEdges(automaton.transitions)

  const selectedState = automaton.states.find((s) => s.id === selectedStateId)

  const tools: Array<[EditorTool, string]> = [
    ['select', 'Mover'],
    ['add-state', 'Novo estado'],
    ['add-transition', 'Nova seta'],
  ]
  const textButton = 'text-faded underline-offset-4 hover:text-ink hover:underline'
  const smallButton = 'rounded-md border-2 border-ink px-2.5 py-0.5 font-semibold'
  const sourceLabel = transitionSourceId ? stateMap.get(transitionSourceId)?.label : null
  const toolHint =
    tool === 'add-state'
      ? 'Clique num lugar vazio do quadro para criar o estado.'
      : tool === 'add-transition'
        ? sourceLabel
          ? `Saindo de ${sourceLabel}. Agora clique no estado de destino.`
          : 'Clique no estado de onde a seta sai.'
        : hint

  return (
    <div>
      <div className="min-h-10">
        {pendingTransitionTarget ? (
          <form onSubmit={confirmAddTransition} className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              Seta de {stateMap.get(pendingTransitionTarget.from)?.label} para{' '}
              {stateMap.get(pendingTransitionTarget.to)?.label} (lê, desempilha → empilha)
              <input
                type="text"
                value={symbolInput}
                onChange={(e) => setSymbolInput(e.target.value)}
                placeholder="a, X → YZ"
                className="h-9 w-40 rounded-md border-2 border-ink bg-white px-2 text-lg"
                autoFocus
              />
            </label>
            <button type="button" onClick={() => setSymbolInput((v) => v + EPSILON)} className={smallButton}>
              Pôr {EPSILON}
            </button>
            <button type="submit" className={`${smallButton} bg-ink text-white`}>
              Criar seta
            </button>
            <button type="button" onClick={() => setPendingTransitionTarget(null)} className={textButton}>
              Cancelar
            </button>
            {transitionError && <p className="w-full font-semibold text-reject">{transitionError}</p>}
          </form>
        ) : selectedState ? (
          <div className="flex flex-wrap items-center gap-2">
            <strong className="mr-1">Estado {selectedState.label}</strong>
            <button
              type="button"
              aria-pressed={selectedState.isInitial}
              onClick={() => toggleInitial(selectedState.id)}
              className={`${smallButton} ${selectedState.isInitial ? 'bg-ink text-white' : ''}`}
            >
              Inicial
            </button>
            <button
              type="button"
              aria-pressed={selectedState.isAccepting}
              onClick={() => toggleAccepting(selectedState.id)}
              className={`${smallButton} ${selectedState.isAccepting ? 'bg-ink text-white' : ''}`}
            >
              De aceitação
            </button>
            <button type="button" onClick={() => deleteState(selectedState.id)} className="px-1 font-semibold text-reject">
              Apagar estado
            </button>
          </div>
        ) : (
          <p>{toolHint}</p>
        )}
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={`block w-full select-none border-2 border-line ${tool === 'add-state' ? 'cursor-crosshair' : ''}`}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          {[IDLE, INK, ...LANE_COLORS].map((color) => (
            <marker
              key={color}
              id={`arrow-${color.slice(1)}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="13"
              markerHeight="13"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={color} />
            </marker>
          ))}
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="var(--color-board)" />

        {Array.from(groupedEdges.values()).map((edge) => {
          const fromState = stateMap.get(edge.from)
          const toState = stateMap.get(edge.to)
          if (!fromState || !toState) return null

          const used = marks.filter((m) => m.transitionId && edge.ids.includes(m.transitionId))
          const colorOf = (label: string) =>
            used.find((m) => automaton.transitions.some((t) => t.id === m.transitionId && transitionLabel(t) === label))?.color
          const color = used[0]?.color ?? IDLE
          const boxW = Math.max(...edge.labels.map((l) => l.length)) * 7.6 + 10
          const boxH = edge.labels.length * 18

          let d: string
          let labelX: number
          let labelY: number
          if (edge.from === edge.to) {
            const { x, y } = fromState
            const top = y - RADIUS
            d = `M ${x - 13} ${top + 3} C ${x - 38} ${top - 54}, ${x + 38} ${top - 54}, ${x + 14} ${top}`
            labelX = x
            labelY = top - 46 - boxH / 2
          } else {
            const hasReverse = groupedEdges.has(`${edge.to}:::${edge.from}`)
            const dx = toState.x - fromState.x
            const dy = toState.y - fromState.y
            const dist = Math.hypot(dx, dy) || 1
            const nx = -dy / dist
            const ny = dx / dist
            const bend = hasReverse ? 28 : 0
            const midX = (fromState.x + toState.x) / 2 + nx * bend
            const midY = (fromState.y + toState.y) / 2 + ny * bend
            const startAngle = Math.atan2(midY - fromState.y, midX - fromState.x)
            const endAngle = Math.atan2(toState.y - midY, toState.x - midX)
            const sx = fromState.x + Math.cos(startAngle) * RADIUS
            const sy = fromState.y + Math.sin(startAngle) * RADIUS
            const ex = toState.x - Math.cos(endAngle) * (RADIUS + 3)
            const ey = toState.y - Math.sin(endAngle) * (RADIUS + 3)
            d = `M ${sx} ${sy} Q ${midX} ${midY} ${ex} ${ey}`
            // rótulo do lado de fora da curva; em seta reta, do lado de cima
            const side = hasReverse ? 1 : -1
            const gap = (Math.abs(nx) * boxW + Math.abs(ny) * boxH) / 2 + 6
            labelX = (sx + 2 * midX + ex) / 4 + side * nx * gap
            labelY = (sy + 2 * midY + ey) / 4 + side * ny * gap
          }

          return (
            <g
              key={`${edge.from}->${edge.to}`}
              className="cursor-pointer hover:opacity-50"
              onClick={(e) => {
                e.stopPropagation()
                deleteEdgeGroup(edge.from, edge.to)
              }}
            >
              <title>{`Clique para apagar a seta de ${fromState.label} para ${toState.label}`}</title>
              <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
              <path
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={used.length ? 4 : 2}
                markerEnd={`url(#arrow-${color.slice(1)})`}
              />
              <EdgeLabel lines={edge.labels} x={labelX} y={labelY} width={boxW} colorOf={colorOf} />
            </g>
          )
        })}

        {automaton.states.map((s) => {
          const here = marks.filter((m) => m.stateId === s.id)
          const live = here.filter((m) => !m.dead)
          const isSelected = selectedStateId === s.id || transitionSourceId === s.id
          const stroke = live.length ? '#fff' : INK
          return (
            <g key={s.id} onMouseDown={(e) => handleStateMouseDown(e, s.id)} className="cursor-grab active:cursor-grabbing">
              {s.isInitial && (
                <line
                  x1={s.x - RADIUS - 40}
                  y1={s.y}
                  x2={s.x - RADIUS - 3}
                  y2={s.y}
                  stroke={INK}
                  strokeWidth={2}
                  markerEnd={`url(#arrow-${INK.slice(1)})`}
                />
              )}
              {isSelected && <circle cx={s.x} cy={s.y} r={RADIUS + 7} fill="none" stroke={INK} strokeWidth={2} />}
              <circle cx={s.x} cy={s.y} r={RADIUS} fill={live[0]?.color ?? '#fff'} />
              {live.length > 1 &&
                live.map((m, i) => <path key={i} d={slicePath(s.x, s.y, RADIUS, i, live.length)} fill={m.color} />)}
              <circle
                cx={s.x}
                cy={s.y}
                r={RADIUS}
                fill="none"
                stroke={live.length ? 'none' : (here[0]?.color ?? INK)}
                strokeWidth={here.length ? 4 : 2}
                strokeDasharray={here.length ? '7 5' : undefined}
              />
              {s.isAccepting && <circle cx={s.x} cy={s.y} r={RADIUS - 6} fill="none" stroke={stroke} strokeWidth={2} />}
              <text
                x={s.x}
                y={s.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={18}
                fontWeight={700}
                fill={live.length ? '#fff' : INK}
              >
                {s.label}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="mt-2 flex flex-wrap justify-between gap-x-8 gap-y-1">
        <div className="flex gap-5">
          {tools.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tool === id}
              onClick={() => {
                setTool(id)
                setTransitionSourceId(null)
                setSelectedStateId(null)
              }}
              className={tool === id ? 'font-bold underline decoration-2 underline-offset-4' : textButton}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex gap-5">
          <button type="button" onClick={() => onChange(autoLayoutAutomaton(automaton, WIDTH, HEIGHT))} className={textButton}>
            Organizar
          </button>
          <button
            type="button"
            aria-expanded={jsonModalOpen}
            onClick={() => (jsonModalOpen ? setJsonModalOpen(false) : openJsonModal())}
            className={textButton}
          >
            {jsonModalOpen ? 'Fechar JSON' : 'Abrir JSON'}
          </button>
          <button type="button" onClick={handleDownloadSvg} className={textButton}>
            Baixar SVG
          </button>
        </div>
      </div>

      {jsonModalOpen && (
        <div className="mt-4">
          <label>
            Este é o autômato do quadro. Cole outro por cima para carregar; campo vazio é {EPSILON}.
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={12}
              spellCheck={false}
              className="mt-1 block w-full rounded-md border-2 border-ink bg-white p-3 font-mono text-sm"
            />
          </label>
          {jsonError && <p className="mt-1 font-semibold text-reject">{jsonError}</p>}
          <button type="button" onClick={handleImportJson} className={`${smallButton} mt-2 bg-ink text-white`}>
            Carregar no quadro
          </button>
        </div>
      )}
    </div>
  )
}
