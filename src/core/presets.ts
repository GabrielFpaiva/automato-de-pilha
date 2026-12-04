import { type Automaton, EPSILON as E } from './types'

export interface AutomatonPreset {
  id: string
  title: string
  badge: string
  sectionRef: string
  sampleInputs: { accept: string[]; reject: string[] }
  automaton: Automaton
}

type Row = [from: string, to: string, symbol: string, pop: string, push: string]

const pda = (name: string, description: string, states: Array<[string, number, number, boolean, boolean]>, rows: Row[]): Automaton => ({
  name,
  description,
  states: states.map(([id, x, y, isInitial, isAccepting]) => ({ id, label: id, x, y, isInitial, isAccepting })),
  transitions: rows.map(([from, to, symbol, pop, push], i) => ({ id: `t${i + 1}`, from, to, symbol, pop, push })),
})

// Exemplos 2.14 e 2.18 do Sipser, com o alfabeto trocado para {a, b} e {(, )}
export const PDA_PRESETS: AutomatonPreset[] = [
  {
    id: 'anbn',
    title: 'aⁿbⁿ',
    badge: 'Sipser, ex. 2.14',
    sectionRef: 'Empilha um "a" para cada "a" lido e desempilha um para cada "b".',
    sampleInputs: { accept: ['', 'ab', 'aabb', 'aaabbb'], reject: ['a', 'b', 'ba', 'abb', 'aab', 'abab'] },
    automaton: pda(
      'aⁿbⁿ',
      'Aceita n "a" seguidos de n "b".',
      [['q1', 120, 210, true, true], ['q2', 330, 210, false, false], ['q3', 540, 210, false, false], ['q4', 740, 210, false, true]],
      [['q1', 'q2', E, E, '$'], ['q2', 'q2', 'a', E, 'a'], ['q2', 'q3', 'b', 'a', E], ['q3', 'q3', 'b', 'a', E], ['q3', 'q4', E, '$', E]],
    ),
  },
  {
    id: 'parenteses',
    title: 'Parênteses balanceados',
    badge: 'Pilha como contador',
    sectionRef: 'Empilha cada "(" e desempilha um a cada ")".',
    sampleInputs: { accept: ['', '()', '(())', '(())()'], reject: ['(', ')', ')(', '(()'] },
    automaton: pda(
      'Parênteses balanceados',
      'Aceita parênteses que abrem e fecham certo.',
      [['q1', 150, 210, true, true], ['q2', 430, 210, false, false], ['q3', 710, 210, false, true]],
      [['q1', 'q2', E, E, '$'], ['q2', 'q2', '(', E, '('], ['q2', 'q2', ')', '(', E], ['q2', 'q3', E, '$', E]],
    ),
  },
  {
    id: 'palindromo-par',
    title: 'Palíndromos de tamanho par',
    badge: 'Sipser, ex. 2.18 · não-determinismo',
    sectionRef: 'O autômato "chuta" onde é o meio: cada chute vira uma cópia com a sua pilha.',
    sampleInputs: { accept: ['', 'aa', 'abba', 'baab'], reject: ['a', 'ab', 'aba', 'abab'] },
    automaton: pda(
      'Palíndromos de tamanho par',
      'Aceita w seguido de w ao contrário.',
      [['q1', 120, 210, true, true], ['q2', 330, 210, false, false], ['q3', 540, 210, false, false], ['q4', 740, 210, false, true]],
      [
        ['q1', 'q2', E, E, '$'], ['q2', 'q2', 'a', E, 'a'], ['q2', 'q2', 'b', E, 'b'], ['q2', 'q3', E, E, E],
        ['q3', 'q3', 'a', 'a', E], ['q3', 'q3', 'b', 'b', E], ['q3', 'q4', E, '$', E],
      ],
    ),
  },
]
