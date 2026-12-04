# Simulador de Autômato de Pilha — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** simulador web de autômato de pilha não-determinístico, com editor gráfico e JSON, mostrando cada cópia e a
sua pilha passo a passo.

**Architecture:** base copiada do Projeto 1 (React + Vite + Tailwind). A transição ganha `pop` e `push`; o núcleo
`src/core/pda.ts` (escrito pelo Gabriel) gera os passos; editor, JSON e painel consomem o resultado.

**Tech Stack:** TypeScript 5.9, React 19, Vite 8, Tailwind 4, Bun 1.3 (`bun test`).

**Spec:** `docs/superpowers/specs/2026-12-04-automato-de-pilha-design.md`

## Global Constraints

- ε é sempre a constante `EPSILON` (`'ε'`) de `types.ts`, em `symbol`, `pop` e `push`. Na entrada do usuário, `''`,
  `'ε'`, `'eps'`, `'epsilon'` e `'λ'` viram ε (`normalizeSymbol`).
- Cada caractere é um símbolo da pilha; `push` `'ab'` põe `a` no topo. Pilha: `string[]`, índice 0 = topo.
- Textos da interface em português. Código em inglês, como no Projeto 1.
- `src/core/pda.ts` é escrito pelo Gabriel (Task G). Nenhuma outra task escreve o corpo de `simulatePda`.
- `bun run build` (tsc + vite) só precisa passar a partir da Task 4.

## Review Focus

1. Transição vazia que empilha em laço (ε, ε → A): o simulador para e diz "inconclusivo", sem travar a aba.
2. Caractere fora do alfabeto na entrada (`'c'` no aⁿbⁿ): rejeita, sem erro.
3. Entrada vazia: aceita nos três exemplos (os três aceitam ε).
4. Autômato sem estado inicial (o usuário apagou): rejeita com motivo, sem quebrar o painel.
5. JSON com estado citado só em `para` ou com `le: ""`: importa, criando o estado e tratando `""` como ε.

---

### Task 0: Commit da base

- [ ] **Step 1:** commitar a cópia atual (já sem regex e conversões).

```bash
git add -A && git commit -m "chore: base copied from Projeto 1 (linguagens-regulares@a468493), minus regex and conversion code"
```

### Task 1: Tipos, exemplos, testes do núcleo e esqueleto de `pda.ts`

**Files:**
- Modify: `src/core/types.ts` (transição com `pop`/`push`; remover `classifyAutomaton`, `toProfessorJson`, `fromJsonString`)
- Rewrite: `src/core/presets.ts`
- Create: `src/core/pda.ts` (só tipos e assinatura; corpo `throw new Error('não implementado')`)
- Create: `src/core/pda.test.ts`
- Delete: `src/core/simulator.ts`, `src/core/simulator.test.ts`, `src/core/types.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  - `AutomatonTransition = { id; from; to; symbol: string; pop: string; push: string }`
  - `transitionLabel(t): string` → `"a, X → YZ"` (ε onde vazio)
  - `parseTransitionLabel(text: string): Array<{ symbol; pop; push }>` — aceita `a, X → YZ` e `a,X->YZ`, várias
    separadas por `;`; lança `Error` com mensagem em português se faltar a seta ou a vírgula.
- Produces (`pda.ts`):

```ts
export type CopyStatus = 'viva' | 'morta' | 'aceita'
export interface PdaCopy {
  id: string                 // 'c1', 'c2'... na ordem de criação
  parentId: string | null
  stateId: string
  pos: number                // quantos símbolos da entrada já leu
  stack: string[]            // índice 0 = topo
  viaTransitionId: string | null
  status: CopyStatus
}
export interface PdaStep { index: number; copies: PdaCopy[] }
export interface PdaLimits { maxSteps: number; maxCopies: number }
export const DEFAULT_LIMITS: PdaLimits = { maxSteps: 200, maxCopies: 500 }
export interface PdaResult { verdict: 'aceita' | 'rejeita' | 'inconclusivo'; steps: PdaStep[]; reason?: string }
export function simulatePda(automaton: Automaton, input: string, limits?: PdaLimits): PdaResult
```

- Produces (`presets.ts`): `PDA_PRESETS: AutomatonPreset[]` com ids `anbn`, `parenteses`, `palindromo-par`
  (mesmo `AutomatonPreset` do Projeto 1).

Regras que os testes fixam (o Gabriel decide o resto):
- Passo 0: uma cópia por estado inicial, `pos 0`, pilha vazia, `parentId null`.
- Status: `aceita` se `pos === input.length` e o estado é de aceitação; senão `morta` se nenhuma transição se aplica;
  senão `viva`.
- Transição se aplica se `from` é o estado, `symbol` é ε ou `input[pos]`, e `pop` é ε ou o topo. Filha: `pos + 1` se
  leu; pilha = `push` + (pilha sem o topo se `pop` não é ε).
- Próximo passo = filhas de todas as cópias `viva`, sem repetir (estado, pos, pilha).
- Para no primeiro passo com cópia `aceita` (`aceita`), ou sem cópia `viva` (`rejeita`), ou com
  `steps.length > maxSteps`, ou se o próximo passo teria mais que `maxCopies` cópias (`inconclusivo`, sem incluir esse passo).
- Sem estado inicial: `{ verdict: 'rejeita', steps: [], reason: 'O autômato não tem estado inicial.' }`.

Exemplos (Sipser, ex. 2.14 e 2.18; `S,P→U` = lê S, tira P, põe U):
- `anbn`: q1 (inicial, aceitação), q2, q3, q4 (aceitação). q1→q2 `ε,ε→$`; q2→q2 `a,ε→a`; q2→q3 `b,a→ε`;
  q3→q3 `b,a→ε`; q3→q4 `ε,$→ε`. Aceita `'' ab aabb aaabbb`; rejeita `a b ba abb aab abab`.
- `parenteses`: q1 (inicial, aceitação), q2, q3 (aceitação). q1→q2 `ε,ε→$`; q2→q2 `(,ε→(`; q2→q2 `),(→ε`;
  q2→q3 `ε,$→ε`. Aceita `'' () (()) (())()`; rejeita `( ) )( (()`.
- `palindromo-par`: q1 (inicial, aceitação), q2, q3, q4 (aceitação). q1→q2 `ε,ε→$`; q2→q2 `a,ε→a` e `b,ε→b`;
  q2→q3 `ε,ε→ε`; q3→q3 `a,a→ε` e `b,b→ε`; q3→q4 `ε,$→ε`. Aceita `'' aa abba baab`; rejeita `a ab aba abab`.

- [ ] **Step 1: Escrever `pda.test.ts`**

```ts
it.each(['', 'ab', 'aabb', 'aaabbb'])('anbn aceita %p', w => expect(simulatePda(anbn, w).verdict).toBe('aceita'))
it.each(['a', 'b', 'ba', 'abb', 'aab', 'abab'])('anbn rejeita %p', w => expect(simulatePda(anbn, w).verdict).toBe('rejeita'))
// idem parenteses e palindromo-par, com as listas acima
it('passo 0', () => expect(simulatePda(anbn, 'ab').steps[0]!.copies).toMatchObject([{ id: 'c1', parentId: null, stateId: 'q1', pos: 0, stack: [] }]))
it('topo no índice 0', () => expect(simulatePda(anbn, 'aab').steps.some(s => s.copies.some(c => c.pos === 2 && c.stack.join('') === 'aa$'))).toBe(true))
it('não-determinismo', () => expect(simulatePda(palindromoPar, 'abba').steps.some(s => s.copies.filter(c => c.status === 'viva').length >= 2)).toBe(true))
it('sem repetição', () => /* q0→q1 ε,ε→ε duas vezes */ expect(simulatePda(dup, 'x').steps[1]!.copies).toHaveLength(1))
it('laço que empilha é inconclusivo', () => {
  const r = simulatePda(loop /* q0→q0 ε,ε→A, sem aceitação */, 'a', { maxSteps: 10, maxCopies: 500 })
  expect(r.verdict).toBe('inconclusivo'); expect(r.steps.length).toBeLessThanOrEqual(11)
})
it('limite de cópias', () => expect(simulatePda(palindromoPar, 'abba', { maxSteps: 200, maxCopies: 1 }).verdict).toBe('inconclusivo'))
it('símbolo fora do alfabeto', () => expect(simulatePda(anbn, 'c').verdict).toBe('rejeita'))
it('sem estado inicial', () => expect(simulatePda(semInicial, 'a')).toEqual({ verdict: 'rejeita', steps: [], reason: 'O autômato não tem estado inicial.' }))
```

Mais em `types.test.ts` (recriado): `transitionLabel` com ε nos três campos; `parseTransitionLabel('a, X → YZ; ε,ε->$')`;
`parseTransitionLabel('a X')` lança.

- [ ] **Step 2:** `bun test src/core` → `types.test.ts` passa; `pda.test.ts` FAIL com "não implementado".
- [ ] **Step 3:** atualizar o script `test` do `package.json` para `bun test src/core`.
- [ ] **Step 4: Commit** `test(pda): specify the pushdown simulator with Sipser examples`

### Task G (Gabriel): `simulatePda`

- [ ] Escrever o corpo de `simulatePda` em `src/core/pda.ts` até `bun test src/core` passar inteiro.
- [ ] Commit `feat(pda): simulate a nondeterministic pushdown automaton` (autor: Gabriel).

### Task 2: Editor e SVG com rótulo de pilha

**Files:** Modify `src/components/AutomatonCanvas.tsx`, `src/core/svgExport.ts`

**Interfaces:** Consumes `transitionLabel`, `parseTransitionLabel` (Task 1).

- Arestas agrupadas por (from, to) juntam `transitionLabel(t)` com quebra de linha (`<tspan>` por rótulo), no editor
  e no SVG.
- `activeTransitions` vira `activeTransitionIds: string[]`; aresta acesa se algum id do grupo estiver na lista.
- Caixa de nova transição: um campo com placeholder `a, X → YZ` + botão "Inserir ε"; erro do
  `parseTransitionLabel` aparece em vermelho, sem fechar a caixa.
- [ ] Step 1: abrir `bun run dev`, criar q0→q1 com `a, ε → A; b, A → ε`; ver os dois rótulos; exportar SVG e ver os
  dois rótulos no arquivo.
- [ ] Step 2: Commit `feat(editor): edit and draw pushdown transitions`

### Task 3: JSON de autômato de pilha

**Files:** Create `src/core/pdaJson.ts`, `src/core/pdaJson.test.ts`; Modify `AutomatonCanvas.tsx` (modal usa as
funções novas)

**Interfaces:** Produces `toPdaJson(a: Automaton): string` e `fromPdaJson(text: string): Automaton` no formato do spec
(`inicial`, `aceitacao`, `transicoes[{ de, le, desempilha, empilha, para }]`); ε exportado como `""`; estados
posicionados por `autoLayoutAutomaton`.

- [ ] Step 1: testes: ida e volta do `anbn` preserva estados, inicial, aceitação e as 5 transições; `le: "ε"` e
  `le: ""` viram `EPSILON`; estado só em `para` é criado; sem `inicial` → `Error('JSON sem "inicial".')`; texto
  inválido → `Error` com mensagem em português.
- [ ] Step 2: `bun test src/core/pdaJson.test.ts` FAIL → implementar → PASS.
- [ ] Step 3: Commit `feat(json): import and export pushdown automata`

### Task 4: Painel de simulação e App

**Files:** Rewrite `src/components/SimulatorPanel.tsx`; Modify `src/App.tsx`, `index.html` (título)

**Interfaces:** Consumes `simulatePda`, `PdaResult`, `PDA_PRESETS`; `onStepChange(step: PdaStep | null)`.

- Painel: entrada, controles do Projeto 1 (reiniciar, voltar, simular, avançar, fim), selo do veredito (Aceita /
  Rejeita / Inconclusivo, com `reason` quando houver), lista das cópias do passo:
  `c7  q2  falta: b  pilha: A$  viva` (pilha com topo à esquerda, `ε` se vazia), filha mostra `← c3`.
  Bateria de cadeias de teste como no Projeto 1.
- App: sem abas; título "Autômato de Pilha", subtítulo "Projeto 2 · Linguagens Formais e Computabilidade · UFPB";
  estados acesos = estados das cópias `viva`/`aceita` do passo; transições acesas = `viaTransitionId` delas.
- [ ] Step 1: `bun run build` passa.
- [ ] Step 2: `bun run dev`: nos três exemplos, a bateria bate com as listas da Task 1; no palíndromo `abba`,
  avançar até ver duas cópias vivas; no editor, criar `q0→q0 ε,ε→A` e ver "Inconclusivo" sem travar.
- [ ] Step 3: Commit `feat(ui): pushdown simulator panel with every copy and its stack`

### Task 5: README

**Files:** Rewrite `README.md`

- O que é, como rodar (`bun install`, `bun test`, `bun run dev`), formato do JSON, os três exemplos.
- "Uso de LLMs": núcleo `src/core/pda.ts` escrito pelo Gabriel; testes, adaptação da interface e JSON com agente de
  IA; editor e tela herdados do Projeto 1, cuja interface já tinha sido feita com ajuda de IA.
- [ ] Commit `docs: readme with how to run and how the LLM was used`
