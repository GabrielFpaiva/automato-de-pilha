# Simulador de Autômato de Pilha (Projeto 2, LFC/UFPB)

Aprovado pelo Gabriel em 04/12/2026. Entrega: hoje, 04/12, com vídeo.

## Por quê

Projeto 2 da disciplina (opção 2.1 do PDF: simuladores). O professor quer ver o aluno explicando a ligação entre o
autômato de pilha e a aplicação, e pede que o vídeo diga como a IA foi usada.

## Metas

- Simular um autômato de pilha não-determinístico mostrando, passo a passo, cada cópia do autômato com a sua pilha.
- Definir o autômato pelo editor gráfico (herdado do Projeto 1) ou por JSON.
- Exemplos prontos: aⁿbⁿ, parênteses balanceados, palíndromos de tamanho par.

Fora: conversões AP↔GLC, expressões regulares, aceitação por pilha vazia, minimização.
Antimeta: o simulador (núcleo) escrito pela IA. Ele é do Gabriel; a IA escreve testes e adapta a interface.

## Abordagens

1. Repositório novo copiando a base do Projeto 1 (escolhida): reaproveita editor, JSON, SVG e painel; o Projeto 1
   fica intacto e o vídeo mostra só o que é da unidade 2.
2. Nova aba no Projeto 1: menos montagem, mas mexe num trabalho entregue e mistura as unidades.
3. Do zero e simples: tudo do Gabriel, mas perde o editor gráfico.

## Modelo (Sipser, seção 2.2)

- Transição `a, X → w`: lê `a` ou ε, desempilha `X` ou ε, empilha a cadeia `w` (ou ε); o primeiro símbolo de `w` fica
  no topo.
- A pilha começa vazia; os exemplos põem `$` no fundo com uma transição ε, ε → $.
- Aceita se alguma cópia leu toda a entrada e está num estado de aceitação.

## Simulação (`src/core/pda.ts`, escrito pelo Gabriel)

- Cópia = { id, idDoPai, estado, posição na entrada, pilha }.
- Um passo: cada cópia viva aplica todas as transições possíveis; cada aplicação gera uma cópia filha. Cópia sem
  transição possível morre. Configurações idênticas (estado, posição, pilha) viram uma só.
- Limites de passos e de cópias por passo. Batendo no limite sem aceitar: resultado "inconclusivo", nunca "rejeita".

## Tela

Editor do Projeto 1 com rótulo `a, X → YZ` e painel com a lista de cópias (estado, o que falta ler, pilha, viva /
morta / aceita), controles de passo, rodar e voltar.

## JSON

```json
{ "inicial": "q0", "aceitacao": ["q3"],
  "transicoes": [{ "de": "q0", "le": "", "desempilha": "", "empilha": "$", "para": "q1" }] }
```

Cadeia vazia ou "ε" significam ε.

## Divisão do trabalho

1. IA: monta o repositório e escreve primeiro os testes do núcleo.
2. Gabriel: escreve `pda.ts` até os testes passarem.
3. IA: adapta tipos, editor, SVG, JSON, painel e exemplos.

No vídeo: testes e adaptação da interface com IA; simulador escrito pelo Gabriel; interface herdada do Projeto 1
(que já tinha sido feita com ajuda de IA).

## Visual da tela (revisado em 2026-12-04, aprovado pelo Gabriel)

Motivo: a pilha era um texto numa tabela cinza, o resultado aparecia no passo 0 e o visual tinha cara de IA.

- Quadro branco de aula: fundo branco, sem caixinhas, uma cor de pincel por cópia (azul, laranja, roxo, verde-água).
  A cor é a mesma na palavra, no estado e na pilha, e segue a cópia de um passo para o outro. Verde e vermelho são só
  do resultado.
- A pilha é desenhada em blocos, com o topo em cima; embaixo, uma frase diz o que a cópia fez ou por que travou.
- O resultado da palavra aparece só no último passo.
- Botões com nome (Voltar, Avançar, Tocar) numa barra embaixo. Letra Atkinson Hyperlegible, servida localmente.
- Alternativa descartada: só trocar cores e espaços do painel antigo; a pilha continuaria sendo texto.
- `simulatePda` não muda.
