import { type Automaton, autoLayoutAutomaton, EPSILON, normalizeSymbol, singleSymbol } from './types'

interface PdaJson {
  inicial: string
  aceitacao: string[]
  transicoes: Array<{ de: string; le: string; desempilha: string; empilha: string; para: string }>
}

const out = (v: string) => (v === EPSILON ? '' : v)

/** Exporta no formato { inicial, aceitacao, transicoes: [{ de, le, desempilha, empilha, para }] }, com ε como "". */
export function toPdaJson(automaton: Automaton): string {
  const label = new Map(automaton.states.map((s) => [s.id, s.label]))
  const json: PdaJson = {
    inicial: automaton.states.find((s) => s.isInitial)?.label ?? '',
    aceitacao: automaton.states.filter((s) => s.isAccepting).map((s) => s.label),
    transicoes: automaton.transitions.map((t) => ({
      de: label.get(t.from) ?? t.from,
      le: out(t.symbol),
      desempilha: out(t.pop),
      empilha: out(t.push),
      para: label.get(t.to) ?? t.to,
    })),
  }
  return JSON.stringify(json, null, 2)
}

/** Importa o formato de `toPdaJson`; "" ou "ε" valem ε e estados citados só em "para" são criados. */
export function fromPdaJson(text: string): Automaton {
  let json: Partial<PdaJson>
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('O texto não é um JSON válido.')
  }
  if (typeof json?.inicial !== 'string' || json.inicial === '') throw new Error('JSON sem "inicial".')
  const accepting = new Set((Array.isArray(json.aceitacao) ? json.aceitacao : []).map(String))
  const rows = Array.isArray(json.transicoes) ? json.transicoes : []

  // ordem: inicial, depois na ordem em que aparecem nas transições, depois aceitação solta
  const names = new Set([json.inicial])
  const transitions = rows.map((r, i) => {
    if (typeof r?.de !== 'string' || typeof r?.para !== 'string' || !r.de || !r.para) {
      throw new Error(`Transição ${i + 1} sem "de" ou "para".`)
    }
    names.add(r.de).add(r.para)
    return {
      id: `t${i + 1}`,
      from: r.de,
      to: r.para,
      symbol: singleSymbol(String(r.le ?? ''), 'lê'),
      pop: singleSymbol(String(r.desempilha ?? ''), 'desempilha'),
      push: normalizeSymbol(String(r.empilha ?? '')),
    }
  })

  for (const name of accepting) names.add(name)
  const states = [...names].map((id) => ({ id, label: id, x: 0, y: 0, isInitial: id === json.inicial, isAccepting: accepting.has(id) }))
  return autoLayoutAutomaton({ name: 'Autômato importado (JSON)', states, transitions })
}
