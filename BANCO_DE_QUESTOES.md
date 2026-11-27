# Banco de Questões — Neon Bay: O Último Golpe

Documento gerado automaticamente por `node tools/verificar.js` a partir de `js/questions.js`.

Toda resposta abaixo foi **conferida por força bruta**: um programa gera todas as configurações possíveis do enunciado (sem usar fórmula) e conta as válidas. O resultado coincide com a resposta obtida pela resolução.

| Fase | Nível | Acertos para avançar | Questões no banco |
|---|---|---|---|
| 1 | Fácil | 1 | 12 |
| 2 | Básico | 2 | 12 |
| 3 | Intermediário | 2 | 12 |
| 4 | Avançado | 3 | 12 |
| 5 | Difícil | 4 | 12 |

**Total:** 60 questões.

---

## Fase 1 — Fácil

### F1-01 · Princípio Fundamental da Contagem

O Tonho tem 4 modelos de carro "sem dono" no desmanche e pode pintar qualquer um deles em 5 cores diferentes. Quantos carros diferentes (modelo + cor) você pode escolher para o golpe?

**Resolução:**

- Etapa 1: escolher o modelo → 4 opções.
- Etapa 2: escolher a cor → 5 opções.
- PFC: 4 × 5 = 20.

**Resposta:** 20 ✔ (conferida por força bruta)

### F1-02 · Princípio Fundamental da Contagem

A máquina de placas do desmanche só tem moldes das letras N, E, O, B e A. A placa fria terá 2 letras seguidas de 3 algarismos (0 a 9), podendo repetir letras e algarismos. Quantas placas diferentes a máquina consegue gravar?

**Resolução:**

- Cada letra: 5 opções → 5 × 5 = 25.
- Cada algarismo: 10 opções → 10 × 10 × 10 = 1000.
- PFC: 25 × 1000 = 25 000.

**Resposta:** 25.000 ✔ (conferida por força bruta)

### F1-03 · Princípio Fundamental da Contagem

Para não ser reconhecido, você monta um disfarce com 1 jaqueta, 1 óculos e 1 boné. No porta-malas há 3 jaquetas, 4 óculos e 2 bonés. Quantos disfarces diferentes são possíveis?

**Resolução:**

- Jaqueta: 3 opções; óculos: 4 opções; boné: 2 opções.
- PFC: 3 × 4 × 2 = 24.

**Resposta:** 24 ✔ (conferida por força bruta)

### F1-04 · Princípio Fundamental da Contagem

O portão da garagem do desmanche abre com uma senha de 4 algarismos (podem repetir), mas o sistema não aceita senha começando com 0. Quantas senhas são possíveis?

**Resolução:**

- 1º algarismo: 1 a 9 → 9 opções.
- 2º, 3º e 4º: 0 a 9 → 10 opções cada.
- PFC: 9 × 10 × 10 × 10 = 9 000.

**Resposta:** 9.000 ✔ (conferida por força bruta)

### F1-05 · Princípio Fundamental da Contagem

Da praia até o centro existem 3 avenidas, e do centro até o desmanche existem 4 ruas. Passando obrigatoriamente pelo centro, de quantas maneiras você pode ir da praia ao desmanche?

**Resolução:**

- Praia → centro: 3 opções.
- Centro → desmanche: 4 opções.
- PFC: 3 × 4 = 12.

**Resposta:** 12 ✔ (conferida por força bruta)

### F1-06 · Princípio Fundamental da Contagem

Da praia ao centro há 3 avenidas e do centro ao desmanche há 4 ruas. Você vai até o desmanche e volta à praia (sempre pelo centro), mas na volta NÃO pode usar nenhuma rua ou avenida usada na ida. Quantos trajetos de ida e volta existem?

**Resolução:**

- Ida: 3 × 4 = 12 trajetos.
- Volta: desmanche → centro sem a rua da ida: 3 opções; centro → praia sem a avenida da ida: 2 opções → 3 × 2 = 6.
- PFC: 12 × 6 = 72.

**Resposta:** 72 ✔ (conferida por força bruta)

### F1-07 · Princípio Fundamental da Contagem

O Tonho só grava a parte numérica da placa com 3 algarismos TODOS DIFERENTES (o zero pode vir na frente). Quantas partes numéricas diferentes ele pode gravar?

**Resolução:**

- 1º algarismo: 10 opções.
- 2º: 9 opções (não pode repetir o 1º).
- 3º: 8 opções.
- PFC: 10 × 9 × 8 = 720.

**Resposta:** 720 ✔ (conferida por força bruta)

### F1-08 · Princípio Fundamental da Contagem

O rádio do carro pega 6 estações. Você escolhe uma estação para a ida e uma estação DIFERENTE para a volta. De quantas maneiras pode fazer essa escolha?

**Resolução:**

- Ida: 6 opções.
- Volta: 5 opções (diferente da ida).
- PFC: 6 × 5 = 30.

**Resposta:** 30 ✔ (conferida por força bruta)

### F1-09 · Princípio Fundamental da Contagem

O carro de fuga vai ganhar 3 faixas lado a lado no capô, pintadas com 5 cores disponíveis. Faixas vizinhas não podem ter a mesma cor (a 1ª e a 3ª podem). Quantas pinturas são possíveis?

**Resolução:**

- 1ª faixa: 5 cores.
- 2ª faixa: 4 cores (diferente da 1ª).
- 3ª faixa: 4 cores (diferente da 2ª).
- PFC: 5 × 4 × 4 = 80.

**Resposta:** 80 ✔ (conferida por força bruta)

### F1-10 · Princípio Fundamental da Contagem

Antes do serviço, uma parada na lanchonete: o combo tem 1 hambúrguer (4 tipos), 1 bebida (3 tipos) e, se quiser, 1 sobremesa (2 tipos) — a sobremesa é opcional. Quantos pedidos diferentes existem?

**Resolução:**

- Hambúrguer: 4 opções; bebida: 3 opções.
- Sobremesa: 2 tipos ou "sem sobremesa" → 3 opções.
- PFC: 4 × 3 × 3 = 36.

**Resposta:** 36 ✔ (conferida por força bruta)

### F1-11 · Princípio Fundamental da Contagem

O número de série do motor tem 3 algarismos escolhidos entre 1, 2, 3, 4 e 5 (podendo repetir) e precisa ser PAR. Quantos números de série são possíveis?

**Resolução:**

- Último algarismo (par): 2 ou 4 → 2 opções.
- Os outros dois: 5 opções cada.
- PFC: 5 × 5 × 2 = 50.

**Resposta:** 50 ✔ (conferida por força bruta)

### F1-12 · Princípio Fundamental da Contagem

O cadeado do armário do Tonho usa um código de 2 VOGAIS seguidas de 2 algarismos ÍMPARES, podendo repetir. Quantos códigos existem?

**Resolução:**

- Vogais: 5 opções cada → 5 × 5.
- Algarismos ímpares (1,3,5,7,9): 5 opções cada → 5 × 5.
- PFC: 5⁴ = 625.

**Resposta:** 625 ✔ (conferida por força bruta)

---

## Fase 2 — Básico

### F2-01 · Combinação simples

No Bar Flamingo há 8 candidatos querendo entrar no golpe. A Madame Zero quer apenas 3 deles, sem cargos definidos. Quantas equipes diferentes podem ser formadas?

**Resolução:**

- A ordem não importa (não há cargos) → combinação.
- C(8,3) = 8! / (3! · 5!) = (8 × 7 × 6) / 6 = 56.

**Resposta:** 56 ✔ (conferida por força bruta)

### F2-02 · Permutação simples

Na reunião secreta, os 5 membros da equipe vão falar um de cada vez. De quantas ordens diferentes pode acontecer a reunião?

**Resolução:**

- Ordenar 5 pessoas distintas → permutação simples.
- P₅ = 5! = 5 × 4 × 3 × 2 × 1 = 120.

**Resposta:** 120 ✔ (conferida por força bruta)

### F2-03 · Arranjo simples

Dos 7 candidatos do bar, você precisa de um MOTORISTA, um HACKER e um VIGIA (pessoas diferentes). De quantas maneiras pode preencher esses três cargos?

**Resolução:**

- Cargos diferentes → a ordem importa → arranjo.
- A(7,3) = 7! / 4! = 7 × 6 × 5 = 210.

**Resposta:** 210 ✔ (conferida por força bruta)

### F2-04 · Permutação simples

A senha do grupo da equipe é um anagrama da palavra ROTA. Quantos anagramas (com ou sem sentido) existem?

**Resolução:**

- ROTA tem 4 letras distintas.
- P₄ = 4! = 24.

**Resposta:** 24 ✔ (conferida por força bruta)

### F2-05 · Combinação simples

Para selar o acordo, cada um dos 6 membros da equipe aperta a mão de cada um dos outros exatamente uma vez. Quantos apertos de mão acontecem?

**Resolução:**

- Cada aperto é um par de pessoas, sem ordem.
- C(6,2) = (6 × 5) / 2 = 15.

**Resposta:** 15 ✔ (conferida por força bruta)

### F2-06 · Arranjo simples

O recrutamento é decidido num racha: 10 pilotos disputam e só importam o 1º, o 2º e o 3º lugares. Quantos pódios diferentes são possíveis?

**Resolução:**

- As posições são diferentes → arranjo.
- A(10,3) = 10 × 9 × 8 = 720.

**Resposta:** 720 ✔ (conferida por força bruta)

### F2-07 · Combinação simples + PFC

No fliperama estão 4 hackers e 6 motoristas disponíveis. A equipe precisa de 2 hackers e 3 motoristas. Quantas equipes diferentes podem ser montadas?

**Resolução:**

- Hackers: C(4,2) = 6.
- Motoristas: C(6,3) = 20.
- PFC: 6 × 20 = 120.

**Resposta:** 120 ✔ (conferida por força bruta)

### F2-08 · Arranjo simples

O galpão da equipe tem 4 vagas numeradas e há 6 carros disponíveis. Cada vaga recebe um carro diferente. De quantas maneiras os carros podem ocupar as 4 vagas?

**Resolução:**

- Vagas numeradas → a ordem importa → arranjo.
- A(6,4) = 6 × 5 × 4 × 3 = 360.

**Resposta:** 360 ✔ (conferida por força bruta)

### F2-09 · Permutação com repetição

O letreiro do Bar Flamingo pisca NEON. Quantos anagramas distintos da palavra NEON existem?

**Resolução:**

- 4 letras, com N repetido 2 vezes.
- P₄⁽²⁾ = 4! / 2! = 24 / 2 = 12.

**Resposta:** 12 ✔ (conferida por força bruta)

### F2-10 · Combinação simples

A caixa de ferramentas tem 9 itens diferentes, mas a mochila só comporta 4. Quantas seleções de 4 ferramentas são possíveis?

**Resolução:**

- A ordem de colocar na mochila não importa → combinação.
- C(9,4) = (9 × 8 × 7 × 6) / 4! = 3024 / 24 = 126.

**Resposta:** 126 ✔ (conferida por força bruta)

### F2-11 · Arranjo simples

O código de acesso ao porão do bar tem 3 letras DISTINTAS escolhidas entre as 8 letras do teclado (A a H). Quantos códigos existem?

**Resolução:**

- A ordem das letras importa e não há repetição → arranjo.
- A(8,3) = 8 × 7 × 6 = 336.

**Resposta:** 336 ✔ (conferida por força bruta)

### F2-12 · Arranjo simples

Para o comboio da fuga, 3 dos 5 carros vão sair em fila (1º, 2º e 3º). Quantas filas diferentes podem ser formadas?

**Resolução:**

- Escolher e ordenar 3 de 5 → arranjo.
- A(5,3) = 5 × 4 × 3 = 60.

**Resposta:** 60 ✔ (conferida por força bruta)

---

## Fase 3 — Intermediário

### F3-01 · Permutação com restrição

A senha do servidor das câmeras é um anagrama de HACKER que começa com a letra H. Quantas senhas assim existem?

**Resolução:**

- HACKER tem 6 letras distintas.
- Fixando o H na 1ª posição, permutam-se as outras 5.
- P₅ = 5! = 120.

**Resposta:** 120 ✔ (conferida por força bruta)

### F3-02 · Permutação com repetição

O usuário de administrador é um anagrama da palavra CAMERA. Quantos anagramas distintos existem?

**Resolução:**

- 6 letras, com A repetido 2 vezes.
- P₆⁽²⁾ = 6! / 2! = 720 / 2 = 360.

**Resposta:** 360 ✔ (conferida por força bruta)

### F3-03 · Permutação com repetição

O firewall pede um anagrama da palavra SISTEMA. Quantos anagramas distintos existem?

**Resolução:**

- 7 letras, com S repetido 2 vezes.
- P₇⁽²⁾ = 7! / 2! = 5040 / 2 = 2520.

**Resposta:** 2.520 ✔ (conferida por força bruta)

### F3-04 · PFC com restrições (casos)

O PIN da central é um número de 4 algarismos DISTINTOS (não começa com 0) e PAR. Quantos PINs são possíveis?

**Resolução:**

- Caso 1 — termina em 0: 1º: 9 opções, 2º: 8, 3º: 7 → 9 × 8 × 7 = 504.
- Caso 2 — termina em 2, 4, 6 ou 8 (4 opções): 1º: 8 opções (nem 0 nem o último), 2º: 8, 3º: 7 → 4 × 8 × 8 × 7 = 1792.
- Total: 504 + 1792 = 2296.

**Resposta:** 2.296 ✔ (conferida por força bruta)

### F3-05 · Combinação com restrição

Há 8 câmeras enfileiradas no corredor. Para não disparar o alarme, você deve desligar exatamente 3, e NUNCA duas vizinhas. De quantas maneiras pode escolher as câmeras?

**Resolução:**

- Deixe as 5 câmeras ligadas em fila: elas formam 6 "espaços" (antes, entre e depois).
- Cada câmera desligada ocupa um espaço diferente → nenhuma fica vizinha de outra.
- C(6,3) = 20.

**Resposta:** 20 ✔ (conferida por força bruta)

### F3-06 · Permutação com restrição (bloco)

Os 6 membros da equipe entram em fila no prédio. O motorista e o hacker precisam ficar JUNTOS (lado a lado, em qualquer ordem). Quantas filas são possíveis?

**Resolução:**

- Trate motorista + hacker como um bloco: 5 "elementos" → 5! = 120.
- Dentro do bloco, 2 ordens → 2! = 2.
- Total: 120 × 2 = 240.

**Resposta:** 240 ✔ (conferida por força bruta)

### F3-07 · Permutação com restrição (complementar)

Os 6 membros entram em fila, mas o motorista e o hacker brigaram e NÃO podem ficar lado a lado. Quantas filas são possíveis?

**Resolução:**

- Total de filas: 6! = 720.
- Filas com os dois juntos: 5! × 2! = 240.
- Complementar: 720 − 240 = 480.

**Resposta:** 480 ✔ (conferida por força bruta)

### F3-08 · Permutação com restrição (bloco)

A senha do painel é um anagrama de TECLADO em que as vogais (E, A, O) aparecem todas juntas. Quantas senhas existem?

**Resolução:**

- Bloco das vogais + 4 consoantes (T, C, L, D) = 5 elementos → 5! = 120.
- Vogais dentro do bloco: 3! = 6.
- Total: 120 × 6 = 720.

**Resposta:** 720 ✔ (conferida por força bruta)

### F3-09 · Combinação com "pelo menos"

Há 5 hackers e 4 motoristas no grupo. Para invadir a central vão 4 pessoas, com PELO MENOS 1 motorista. Quantos grupos são possíveis?

**Resolução:**

- Total de grupos de 4 entre 9: C(9,4) = 126.
- Grupos sem nenhum motorista (só hackers): C(5,4) = 5.
- Complementar: 126 − 5 = 121.

**Resposta:** 121 ✔ (conferida por força bruta)

### F3-10 · Arranjo + PFC

A credencial falsa tem 3 letras DISTINTAS (de A a H) seguidas de 2 algarismos DISTINTOS. Quantas credenciais diferentes existem?

**Resolução:**

- Letras: A(8,3) = 8 × 7 × 6 = 336.
- Algarismos: A(10,2) = 10 × 9 = 90.
- PFC: 336 × 90 = 30 240.

**Resposta:** 30.240 ✔ (conferida por força bruta)

### F3-11 · Permutação com repetição (caminhos)

No mapa, a central de câmeras (B) fica 3 quarteirões a leste e 2 ao norte de você (A). Andando só para LESTE ou NORTE pelas ruas, quantos caminhos mínimos existem de A até B?

```
+---+---+---B
|   |   |   |
+---+---+---+
|   |   |   |
A---+---+---+
```
(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)

**Resolução:**

- Todo caminho mínimo é uma sequência de 3 L e 2 N, ex.: LLNLN.
- Anagramas de LLLNN: 5! / (3! · 2!) = 10.

**Resposta:** 10 ✔ (conferida por força bruta)

### F3-12 · PFC com restrições

O número do servidor tem 4 algarismos DISTINTOS escolhidos entre 1, 2, 3, 5, 7 e 9, e é MAIOR que 5000. Quantos números são possíveis?

**Resolução:**

- Para ser maior que 5000, o 1º algarismo é 5, 7 ou 9 → 3 opções.
- Restam 5 algarismos para as outras posições: 5 × 4 × 3 = 60.
- PFC: 3 × 60 = 180.

**Resposta:** 180 ✔ (conferida por força bruta)

---

## Fase 4 — Avançado

### F4-01 · Permutação com repetição (caminhos)

A rota de fuga vai do banco (A) até a ponte (B), 5 quarteirões a leste e 3 ao norte. Andando só para LESTE ou NORTE, quantos caminhos mínimos existem?

```
+---+---+---+---+---B
|   |   |   |   |   |
+---+---+---+---+---+
|   |   |   |   |   |
+---+---+---+---+---+
|   |   |   |   |   |
A---+---+---+---+---+
```
(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)

**Resolução:**

- Cada caminho é um anagrama de LLLLLNNN (5 L e 3 N).
- 8! / (5! · 3!) = 56.

**Resposta:** 56 ✔ (conferida por força bruta)

### F4-02 · Caminhos + PFC

A rota vai de A até B (4 leste, 4 norte), mas você PRECISA passar pelo posto de gasolina ★ (2 leste, 2 norte de A) para abastecer. Quantos caminhos mínimos existem?

```
+---+---+---+---B
|   |   |   |   |
+---+---+---+---+
|   |   |   |   |
+---+---*---+---+
|   |   |   |   |
+---+---+---+---+
|   |   |   |   |
A---+---+---+---+
```
(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)

**Resolução:**

- A → posto (2L, 2N): 4! / (2! · 2!) = 6.
- Posto → B (2L, 2N): 6.
- PFC: 6 × 6 = 36.

**Resposta:** 36 ✔ (conferida por força bruta)

### F4-03 · Caminhos + complementar

De A até B são 5 quarteirões a leste e 3 ao norte, mas há uma blitz na esquina ✖ (2 leste, 1 norte de A). Quantos caminhos mínimos EVITAM a blitz?

```
+---+---+---+---+---B
|   |   |   |   |   |
+---+---+---+---+---+
|   |   |   |   |   |
+---+---X---+---+---+
|   |   |   |   |   |
A---+---+---+---+---+
```
(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)

**Resolução:**

- Total sem restrição: 8! / (5! · 3!) = 56.
- Pela blitz: A → ✖ (2L,1N) = 3; ✖ → B (3L,2N) = 10 → 3 × 10 = 30.
- Evitando: 56 − 30 = 26.

**Resposta:** 26 ✔ (conferida por força bruta)

### F4-04 · Permutação com repetição

A senha do esconderijo da grana é um anagrama de DINHEIRO. Quantos anagramas distintos existem?

**Resolução:**

- 8 letras, com I repetido 2 vezes.
- 8! / 2! = 40 320 / 2 = 20 160.

**Resposta:** 20.160 ✔ (conferida por força bruta)

### F4-05 · Permutação com repetição + bloco

A etiqueta da mala de dinheiro é um anagrama de MALETA em que as 3 vogais (A, E, A) ficam juntas. Quantos anagramas assim existem?

**Resolução:**

- Bloco de vogais + M, L, T = 4 elementos → 4! = 24.
- Dentro do bloco (A, E, A, com A repetido): 3! / 2! = 3.
- Total: 24 × 3 = 72.

**Resposta:** 72 ✔ (conferida por força bruta)

### F4-06 · Combinação com restrição

Os 6 membros (2 deles são motoristas) se dividem em 2 carros de fuga — o vermelho e o azul —, 3 em cada. Cada carro precisa ter exatamente 1 motorista. De quantas maneiras isso pode ser feito?

**Resolução:**

- Escolher qual motorista vai no vermelho: 2 opções (o outro vai no azul).
- Escolher 2 dos 4 demais para o vermelho: C(4,2) = 6 (o resto vai no azul).
- PFC: 2 × 6 = 12.

**Resposta:** 12 ✔ (conferida por força bruta)

### F4-07 · Permutação com repetição

Na avenida da fuga há 7 semáforos em sequência. Para você passar, 4 devem estar VERDES e 3 VERMELHOS. Quantas sequências de cores são possíveis?

**Resolução:**

- Anagramas de VVVVRRR.
- 7! / (4! · 3!) = 35.

**Resposta:** 35 ✔ (conferida por força bruta)

### F4-08 · Permutação com repetição

O código do túnel tem 6 algarismos usando exatamente dois 1, dois 2 e dois 3. Quantos códigos existem?

**Resolução:**

- Anagramas de 112233.
- 6! / (2! · 2! · 2!) = 720 / 8 = 90.

**Resposta:** 90 ✔ (conferida por força bruta)

### F4-09 · Combinação + PFC

O rádio da polícia usa palavras de 5 letras feitas só com A, B e C, contendo EXATAMENTE duas letras A. Quantas palavras assim existem?

**Resolução:**

- Escolher as posições dos dois A: C(5,2) = 10.
- As outras 3 posições: B ou C → 2³ = 8.
- PFC: 10 × 8 = 80.

**Resposta:** 80 ✔ (conferida por força bruta)

### F4-10 · Permutação + arranjo (separação)

Na fila do pedágio estão 4 carros civis e 3 viaturas (todos distintos). Para você escapar, NENHUMA viatura pode estar ao lado de outra viatura. Quantas filas são possíveis?

**Resolução:**

- Organize primeiro os 4 civis: 4! = 24.
- Eles criam 5 espaços (_C_C_C_C_); escolha e ordene 3 espaços para as viaturas: A(5,3) = 60.
- PFC: 24 × 60 = 1440.

**Resposta:** 1.440 ✔ (conferida por força bruta)

### F4-11 · Combinação + PFC (casos)

O cofre do píer usa números de 5 algarismos (não começam com 0) com EXATAMENTE três algarismos 7. Quantos números assim existem?

**Resolução:**

- Caso 1 — o 1º algarismo é 7: escolher mais 2 posições para o 7 entre 4: C(4,2) = 6; as 2 restantes: 9 × 9 = 81 → 486.
- Caso 2 — o 1º não é 7: ele tem 8 opções (1–9 sem o 7); os três 7 ocupam 3 das 4 posições: C(4,3) = 4; a posição restante: 9 opções → 8 × 4 × 9 = 288.
- Total: 486 + 288 = 774.

**Resposta:** 774 ✔ (conferida por força bruta)

### F4-12 · Caminhos + complementar

De A até B são 4 quarteirões a leste e 4 ao norte. A praça central ✖ (2 leste, 2 norte) está cheia de policiais. Quantos caminhos mínimos NÃO passam pela praça?

```
+---+---+---+---B
|   |   |   |   |
+---+---+---+---+
|   |   |   |   |
+---+---X---+---+
|   |   |   |   |
+---+---+---+---+
|   |   |   |   |
A---+---+---+---+
```
(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)

**Resolução:**

- Total: 8! / (4! · 4!) = 70.
- Pela praça: (4! / (2!·2!)) × (4! / (2!·2!)) = 6 × 6 = 36.
- Evitando: 70 − 36 = 34.

**Resposta:** 34 ✔ (conferida por força bruta)

---

## Fase 5 — Difícil

### F5-01 · Combinação com casos

Para o assalto final, a equipe terá 5 pessoas escolhidas entre 6 hackers e 5 motoristas, com PELO MENOS 2 hackers e PELO MENOS 2 motoristas. Quantas equipes são possíveis?

**Resolução:**

- Casos possíveis: (2 hackers, 3 motoristas) ou (3 hackers, 2 motoristas).
- C(6,2) × C(5,3) = 15 × 10 = 150.
- C(6,3) × C(5,2) = 20 × 10 = 200.
- Total: 150 + 200 = 350.

**Resposta:** 350 ✔ (conferida por força bruta)

### F5-02 · Permutação com restrição de ordem

A porta do cofre pede um anagrama de COFRE em que a letra C aparece ANTES da letra F (não necessariamente juntas). Quantos anagramas assim existem?

**Resolução:**

- Total de anagramas: 5! = 120.
- Por simetria, em metade deles C vem antes de F (trocar C e F leva um caso no outro).
- 120 / 2 = 60.

**Resposta:** 60 ✔ (conferida por força bruta)

### F5-03 · Permutação com repetição + bloco

O nome do arquivo do plano é um anagrama de ASSALTO em que as duas letras S ficam JUNTAS. Quantos anagramas distintos assim existem?

**Resolução:**

- Junte "SS" num bloco: elementos [SS], A, A, L, T, O → 6 elementos com A repetido 2 vezes.
- 6! / 2! = 720 / 2 = 360.
- (O bloco SS não tem ordem interna, pois as letras são iguais.)

**Resposta:** 360 ✔ (conferida por força bruta)

### F5-04 · Combinação com restrição (complementar)

São 8 candidatos para a equipe de 4 que entra no banco. Lua e Rex brigaram e NÃO podem ir juntos. Quantas equipes são possíveis?

**Resolução:**

- Total: C(8,4) = 70.
- Equipes com Lua E Rex: faltam 2 entre os outros 6 → C(6,2) = 15.
- Complementar: 70 − 15 = 55.

**Resposta:** 55 ✔ (conferida por força bruta)

### F5-05 · Arranjo + combinação

Entre 10 comparsas, a Madame Zero escolhe um CHEFE, um VICE e mais 3 membros comuns (sem cargo). De quantas maneiras pode montar esse time?

**Resolução:**

- Chefe e vice (cargos distintos): A(10,2) = 10 × 9 = 90.
- Membros comuns entre os 8 restantes: C(8,3) = 56.
- PFC: 90 × 56 = 5040.

**Resposta:** 5.040 ✔ (conferida por força bruta)

### F5-06 · Caminhos com passagem obrigatória e bloqueio

O carro-forte vai de A até B (6 leste, 4 norte). Ele PRECISA passar pelo banco ★ (3 leste, 2 norte) e deve EVITAR a viatura ✖ (1 leste, 1 norte). Quantos caminhos mínimos existem?

```
+---+---+---+---+---+---B
|   |   |   |   |   |   |
+---+---+---+---+---+---+
|   |   |   |   |   |   |
+---+---+---*---+---+---+
|   |   |   |   |   |   |
+---X---+---+---+---+---+
|   |   |   |   |   |   |
A---+---+---+---+---+---+
```
(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)

**Resolução:**

- A → ★ (3L, 2N): 5! / (3!·2!) = 10; os que passam por ✖: [A → ✖: 2] × [✖ → ★ (2L,1N): 3] = 6 → 10 − 6 = 4.
- ★ → B (3L, 2N): 10.
- PFC: 4 × 10 = 40.

**Resposta:** 40 ✔ (conferida por força bruta)

### F5-07 · PFC + complementar

O teclado do cofre aceita senhas de 4 algarismos (0 a 9, podendo começar com 0). Pela pista do segurança, a senha tem PELO MENOS UM algarismo repetido. Quantas senhas satisfazem essa condição?

**Resolução:**

- Total de senhas: 10⁴ = 10 000.
- Senhas com todos os algarismos distintos: 10 × 9 × 8 × 7 = 5040.
- Com pelo menos uma repetição: 10 000 − 5040 = 4960.

**Resposta:** 4.960 ✔ (conferida por força bruta)

### F5-08 · Permutação com restrição de posição

O código do corredor é um anagrama de BANCO que NÃO começa nem termina com vogal. Quantos anagramas assim existem?

**Resolução:**

- As pontas devem ser consoantes (B, N, C): A(3,2) = 3 × 2 = 6 maneiras.
- As 3 letras restantes no meio: 3! = 6.
- PFC: 6 × 6 = 36.

**Resposta:** 36 ✔ (conferida por força bruta)

### F5-09 · Combinação em etapas (divisão em grupos)

No cofre há 9 barras de ouro numeradas (distintas). Elas serão divididas entre Você, Lua e Rex, 3 barras para cada. De quantas maneiras a divisão pode ser feita?

**Resolução:**

- Você escolhe 3 das 9: C(9,3) = 84.
- Lua escolhe 3 das 6 restantes: C(6,3) = 20.
- Rex fica com as 3 últimas: C(3,3) = 1.
- PFC: 84 × 20 × 1 = 1680.

**Resposta:** 1.680 ✔ (conferida por força bruta)

### F5-10 · Arranjo + PFC + paridade

O cartão de acesso da sala-forte tem 3 letras DISTINTAS de A a E, seguidas de 3 algarismos (podem repetir) cuja SOMA É PAR. Quantos cartões são possíveis?

**Resolução:**

- Letras: A(5,3) = 5 × 4 × 3 = 60.
- Algarismos: os dois primeiros são livres (10 × 10); o terceiro deve ter a paridade que deixa a soma par → 5 opções → 500.
- PFC: 60 × 500 = 30 000.

**Resposta:** 30.000 ✔ (conferida por força bruta)

### F5-11 · Permutação + complementar (bloco)

Na saída do banco, 8 carros distintos formam fila na avenida. Os 3 carros da equipe NÃO podem estar os três juntos (em sequência), senão a polícia percebe. Quantas filas são possíveis?

**Resolução:**

- Total de filas: 8! = 40 320.
- Filas com os 3 juntos: bloco + 5 carros = 6 elementos → 6! = 720; dentro do bloco: 3! = 6 → 4320.
- Complementar: 40 320 − 4320 = 36 000.

**Resposta:** 36.000 ✔ (conferida por força bruta)

### F5-12 · PFC com várias restrições (casos)

O último cadeado abre com um número de 4 algarismos DISTINTOS, MAIOR que 3000 e DIVISÍVEL por 5. Quantos números satisfazem tudo isso?

**Resolução:**

- Divisível por 5 → termina em 0 ou 5.
- Termina em 0: 1º algarismo entre 3 e 9 → 7 opções; meio: 8 × 7 = 56 → 392.
- Termina em 5: 1º algarismo entre 3 e 9, exceto 5 → 6 opções; meio: 8 × 7 = 56 → 336.
- Total: 392 + 336 = 728.

**Resposta:** 728 ✔ (conferida por força bruta)

