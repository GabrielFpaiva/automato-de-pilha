# Projeto 02: Autômato de Pilha (LFC / UFPB)

Simulador de autômatos de pilha não-determinísticos, feito para a opção 2.1 do Projeto 2 de **Linguagens Formais e Computabilidade** (Prof. Andrei Formiga, UFPB).

Você desenha o autômato (ou carrega um exemplo ou um JSON), digita uma cadeia e anda passo a passo. Em cada passo a tela mostra todas as cópias do autômato que estão rodando, cada uma com o seu estado, o que falta ler da entrada e a sua própria pilha. A notação segue o Sipser (seção 2.2): a transição `a, X → YZ` lê `a`, desempilha `X` e empilha `YZ`, com `Y` ficando no topo. A cadeia é aceita se alguma cópia termina de ler a entrada num estado de aceitação.

## Como rodar

Precisa do [Bun](https://bun.sh).

```bash
bun install
bun test      # testes do núcleo (src/core)
bun run dev   # abre o simulador no navegador
```

## Exemplos prontos

| Exemplo | Linguagem | O que mostra |
|---|---|---|
| aⁿbⁿ | n `a` seguidos de n `b` (Sipser, ex. 2.14) | pilha como contador, `$` marcando o fundo |
| Parênteses balanceados | `()`, `(())()`… | o mesmo truque com outro alfabeto |
| Palíndromos de tamanho par | w seguido de w ao contrário (Sipser, ex. 2.18) | não-determinismo: o autômato "chuta" o meio e cada chute vira uma cópia |

## Formato do JSON

```json
{
  "inicial": "q1",
  "aceitacao": ["q1", "q4"],
  "transicoes": [
    { "de": "q1", "le": "", "desempilha": "", "empilha": "$", "para": "q2" },
    { "de": "q2", "le": "a", "desempilha": "", "empilha": "a", "para": "q2" }
  ]
}
```

Campo vazio (`""`) ou `"ε"` significa ε. Cada caractere de `empilha` é um símbolo da pilha, e o primeiro fica no topo. Um estado que aparece só em `para` é criado na importação.

## Limites

Um autômato de pilha pode rodar para sempre (por exemplo, um laço de transições vazias que só empilha). Por isso o simulador para depois de 200 passos ou 500 cópias ao mesmo tempo e responde **inconclusivo**: ele não achou uma cópia que aceite, mas também não provou que nenhuma vai aceitar. Cópias iguais (mesmo estado, mesma posição na entrada e mesma pilha) viram uma só.

## Estrutura

- `src/core/pda.ts`: a simulação (`simulatePda`), passo a passo, com todas as cópias.
- `src/core/pda.test.ts`: os testes da simulação, com os exemplos do Sipser.
- `src/core/types.ts`: tipos do autômato e o rótulo `a, X → YZ` (montar e ler).
- `src/core/pdaJson.ts`: importação e exportação do JSON.
- `src/core/presets.ts`: os três exemplos.
- `src/components/`: editor gráfico e painel de simulação.

## Uso de LLMs

- **Núcleo da simulação** (`simulatePda`, em `src/core/pda.ts`): escrito por mim, sem IA.
- **Testes, adaptação da interface e JSON**: feitos com um agente de IA (Claude Code). Eu decidi as regras da simulação e os exemplos; o agente escreveu os testes a partir delas, trocou o editor e o painel do Projeto 1 para transições de pilha e fez a importação e exportação do JSON.
- **Editor gráfico e estrutura da tela**: herdados do meu Projeto 1 (Linguagens Regulares), cuja interface já tinha sido feita com ajuda de IA.
