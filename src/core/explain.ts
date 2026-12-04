import type { PdaCopy, PdaStep } from './pda'
import { type Automaton, EPSILON } from './types'

const labelOf = (automaton: Automaton, id: string) => automaton.states.find((s) => s.id === id)?.label ?? id

/** O que a cópia acabou de fazer, em uma frase. */
export function explainMove(copy: PdaCopy, automaton: Automaton): string {
  const t = automaton.transitions.find((x) => x.id === copy.viaTransitionId)
  if (!t) return 'Começa com a pilha vazia.'
  const parts = [t.symbol === EPSILON ? 'Não leu nada' : `Leu ${t.symbol}`]
  if (t.pop !== EPSILON) parts.push(`desempilhou ${t.pop}`)
  if (t.push !== EPSILON) parts.push(`empilhou ${t.push}`)
  if (t.from !== t.to) parts.push(`foi para ${labelOf(automaton, t.to)}`)
  const last = parts.pop()!
  return `${parts.length ? `${parts.join(', ')} e ` : ''}${last}.`
}

/** Por que a cópia parou; null se ela continua viva. */
export function explainOutcome(copy: PdaCopy, automaton: Automaton, input: string): string | null {
  if (copy.status === 'viva') return null
  const state = labelOf(automaton, copy.stateId)
  if (copy.status === 'aceita') return `Leu tudo e ${state} é de aceitação.`
  const rest = input.slice(copy.pos)
  return rest ? `Travou: falta ler ${rest} e nenhuma seta serve.` : `Travou: leu tudo, mas ${state} não é de aceitação.`
}

/** Dá a cada cópia uma raia (cor e coluna): a primeira filha herda a da mãe, as outras pegam a menor livre. */
export function assignLanes(steps: PdaStep[]): Map<string, number> {
  const lanes = new Map<string, number>()
  for (const { copies } of steps) {
    const used = new Set<number>()
    for (const c of copies) {
      const inherited = c.parentId === null ? undefined : lanes.get(c.parentId)
      if (inherited === undefined || used.has(inherited)) continue
      lanes.set(c.id, inherited)
      used.add(inherited)
    }
    let free = 0
    for (const c of copies) {
      if (lanes.has(c.id)) continue
      while (used.has(free)) free++
      lanes.set(c.id, free)
      used.add(free)
    }
  }
  return lanes
}
