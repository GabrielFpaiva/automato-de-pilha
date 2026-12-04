export const EPSILON = 'ε'

export interface AutomatonState {
  id: string
  label: string
  x: number
  y: number
  isInitial: boolean
  isAccepting: boolean
}

export interface AutomatonTransition {
  id: string
  from: string
  to: string
  symbol: string // símbolo lido ou 'ε'
  pop: string // símbolo desempilhado ou 'ε'
  push: string // cadeia empilhada (1º caractere no topo) ou 'ε'
}

export interface Automaton {
  name?: string
  description?: string
  states: AutomatonState[]
  transitions: AutomatonTransition[]
}

export function normalizeSymbol(sym: string): string {
  const trimmed = sym.trim()
  if (trimmed === '' || trimmed === 'epsilon' || trimmed === 'eps' || trimmed === 'λ' || trimmed === 'ε') {
    return EPSILON
  }
  return trimmed
}

export function getAlphabet(automaton: Automaton): string[] {
  const set = new Set<string>()
  for (const t of automaton.transitions) {
    if (t.symbol !== EPSILON) {
      set.add(t.symbol)
    }
  }
  return Array.from(set).sort()
}

/**
 * Posiciona os estados automaticamente em camadas por busca em largura (BFS)
 * a partir do estado inicial, mantendo um visual limpo para grafos gerados.
 */
export function autoLayoutAutomaton(
  automaton: Automaton,
  width = 820,
  height = 420,
): Automaton {
  const n = automaton.states.length
  if (n === 0) return automaton

  const initial = automaton.states.find((s) => s.isInitial) ?? automaton.states[0]!
  const adj = new Map<string, string[]>()
  for (const s of automaton.states) adj.set(s.id, [])
  for (const t of automaton.transitions) {
    adj.get(t.from)?.push(t.to)
  }

  const layerOf = new Map<string, number>()
  const queue: string[] = [initial.id]
  layerOf.set(initial.id, 0)

  while (queue.length > 0) {
    const curr = queue.shift()!
    const currLayer = layerOf.get(curr)!
    for (const next of adj.get(curr) ?? []) {
      if (!layerOf.has(next)) {
        layerOf.set(next, currLayer + 1)
        queue.push(next)
      }
    }
  }

  let maxLayer = Math.max(0, ...Array.from(layerOf.values()))
  for (const s of automaton.states) {
    if (!layerOf.has(s.id)) {
      maxLayer += 1
      layerOf.set(s.id, maxLayer)
    }
  }

  const layers = new Map<number, AutomatonState[]>()
  for (const s of automaton.states) {
    const l = layerOf.get(s.id) ?? 0
    const list = layers.get(l) ?? []
    list.push(s)
    layers.set(l, list)
  }

  const sortedLayerIndices = Array.from(layers.keys()).sort((a, b) => a - b)
  const numLayers = sortedLayerIndices.length

  const padX = 110
  const padY = 85
  const usableW = Math.max(240, width - padX * 2)
  const usableH = Math.max(180, height - padY * 2)

  const newStates = automaton.states.map((s) => ({ ...s }))
  const byId = new Map(newStates.map((s) => [s.id, s]))

  if (numLayers <= 2 && n >= 4) {
    // Layout circular quando há poucos níveis e muitos estados
    const cx = width / 2
    const cy = height / 2
    const rx = Math.min(usableW / 2, 260)
    const ry = Math.min(usableH / 2, 160)
    newStates.forEach((s, idx) => {
      const angle = Math.PI + (2 * Math.PI * idx) / n
      s.x = Math.round(cx + rx * Math.cos(angle))
      s.y = Math.round(cy + ry * Math.sin(angle))
    })
    return { ...automaton, states: newStates }
  }

  sortedLayerIndices.forEach((layerIdx, colIndex) => {
    const group = layers.get(layerIdx)!
    const x =
      numLayers === 1
        ? width / 2
        : Math.round(padX + (colIndex / (numLayers - 1)) * usableW)

    group.forEach((stateItem, rowIndex) => {
      const target = byId.get(stateItem.id)!
      const m = group.length
      const y =
        m === 1
          ? Math.round(height / 2 + (colIndex % 2 === 1 && numLayers > 3 ? -18 : 0))
          : Math.round(padY + (rowIndex / (m - 1)) * usableH)
      target.x = x
      target.y = y
    })
  })

  return { ...automaton, states: newStates }
}

/** Rótulo de uma transição de autômato de pilha: `a, X → YZ`. */
export function transitionLabel(t: Pick<AutomatonTransition, 'symbol' | 'pop' | 'push'>): string {
  return `${t.symbol}, ${t.pop} → ${t.push}`
}

/** Normaliza o que a transição lê ou desempilha: ε ou um símbolo só (a simulação compara com um caractere). */
export function singleSymbol(value: string, field: 'lê' | 'desempilha'): string {
  const sym = normalizeSymbol(value)
  if (sym !== EPSILON && [...sym].length > 1) throw new Error(`"${field}" tem que ser um símbolo só ou ε, não "${sym}".`)
  return sym
}

const LABEL_FORMAT = 'Use o formato "a, X → YZ" (lê, desempilha → empilha).'

/** Lê uma ou mais transições no formato `a, X → YZ`, separadas por `;`. Campo vazio é ε. */
export function parseTransitionLabel(text: string): Array<{ symbol: string; pop: string; push: string }> {
  return text
    .split(';')
    .filter((part) => part.trim() !== '')
    .map((part) => {
      const arrow = part.split(/→|->/)
      if (arrow.length !== 2) throw new Error(LABEL_FORMAT)
      const comma = arrow[0]!.split(',')
      if (comma.length !== 2) throw new Error(LABEL_FORMAT)
      return { symbol: singleSymbol(comma[0]!, 'lê'), pop: singleSymbol(comma[1]!, 'desempilha'), push: normalizeSymbol(arrow[1]!) }
    })
}

/** Junta as transições de cada par (origem, destino) numa aresta com um rótulo por linha. */
export function groupEdges(transitions: AutomatonTransition[]) {
  const groups = new Map<string, { from: string; to: string; labels: string[]; ids: string[] }>()
  for (const t of transitions) {
    const key = `${t.from}:::${t.to}`
    const group = groups.get(key) ?? { from: t.from, to: t.to, labels: [], ids: [] }
    if (!group.labels.includes(transitionLabel(t))) group.labels.push(transitionLabel(t))
    group.ids.push(t.id)
    groups.set(key, group)
  }
  return groups
}
