/*
 * questions.js — Banco de questões de Neon Bay: O Último Golpe.
 *
 * Campos de cada questão:
 *   id         identificador (F<fase>-<nº>)
 *   fase       1..5 (Fácil, Básico, Intermediário, Avançado, Difícil)
 *   conteudo   conteúdo combinatório principal
 *   enunciado  texto mostrado ao jogador
 *   resposta   valor correto (número inteiro)
 *   resolucao  passos da resolução matemática (por fórmula)
 *   grid       (opcional) desenho de grade de ruas: {w, h, via, blocked}
 *   brute()    contagem por FORÇA BRUTA (enumera todas as configurações),
 *              usada por tools/verificar.js para conferir `resposta`
 *              e pelo próprio jogo na animação de "quebra" do código.
 */
const CB = (typeof Combi !== 'undefined') ? Combi : require('./combi.js');

const QUESTOES = (() => {
  const { range, DIGITOS, product, rep, arrangements, permutations, combinations,
    count, anagramas, gridPaths, adjacentes } = CB;
  const VOGAIS = ['A', 'E', 'I', 'O', 'U'];
  const isVogal = (c) => VOGAIS.includes(c);
  const distintos = (arr) => new Set(arr).size === arr.length;

  return [
    // ================= FASE 1 — FÁCIL — Princípio Fundamental da Contagem =================
    {
      id: 'F1-01', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O Tonho tem 4 modelos de carro "sem dono" no desmanche e pode pintar qualquer um deles em 5 cores diferentes. Quantos carros diferentes (modelo + cor) você pode escolher para o golpe?',
      resposta: 20,
      resolucao: ['Etapa 1: escolher o modelo → 4 opções.', 'Etapa 2: escolher a cor → 5 opções.', 'PFC: 4 × 5 = 20.'],
      brute: () => count(product(range(4), range(5))),
    },
    {
      id: 'F1-02', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'A máquina de placas do desmanche só tem moldes das letras N, E, O, B e A. A placa fria terá 2 letras seguidas de 3 algarismos (0 a 9), podendo repetir letras e algarismos. Quantas placas diferentes a máquina consegue gravar?',
      resposta: 25000,
      resolucao: ['Cada letra: 5 opções → 5 × 5 = 25.', 'Cada algarismo: 10 opções → 10 × 10 × 10 = 1000.', 'PFC: 25 × 1000 = 25 000.'],
      brute: () => count(product(...rep(['N', 'E', 'O', 'B', 'A'], 2), ...rep(DIGITOS, 3))),
    },
    {
      id: 'F1-03', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'Para não ser reconhecido, você monta um disfarce com 1 jaqueta, 1 óculos e 1 boné. No porta-malas há 3 jaquetas, 4 óculos e 2 bonés. Quantos disfarces diferentes são possíveis?',
      resposta: 24,
      resolucao: ['Jaqueta: 3 opções; óculos: 4 opções; boné: 2 opções.', 'PFC: 3 × 4 × 2 = 24.'],
      brute: () => count(product(range(3), range(4), range(2))),
    },
    {
      id: 'F1-04', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O portão da garagem do desmanche abre com uma senha de 4 algarismos (podem repetir), mas o sistema não aceita senha começando com 0. Quantas senhas são possíveis?',
      resposta: 9000,
      resolucao: ['1º algarismo: 1 a 9 → 9 opções.', '2º, 3º e 4º: 0 a 9 → 10 opções cada.', 'PFC: 9 × 10 × 10 × 10 = 9 000.'],
      brute: () => count(product(...rep(DIGITOS, 4)), (d) => d[0] !== 0),
    },
    {
      id: 'F1-05', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'Da praia até o centro existem 3 avenidas, e do centro até o desmanche existem 4 ruas. Passando obrigatoriamente pelo centro, de quantas maneiras você pode ir da praia ao desmanche?',
      resposta: 12,
      resolucao: ['Praia → centro: 3 opções.', 'Centro → desmanche: 4 opções.', 'PFC: 3 × 4 = 12.'],
      brute: () => count(product(range(3), range(4))),
    },
    {
      id: 'F1-06', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'Da praia ao centro há 3 avenidas e do centro ao desmanche há 4 ruas. Você vai até o desmanche e volta à praia (sempre pelo centro), mas na volta NÃO pode usar nenhuma rua ou avenida usada na ida. Quantos trajetos de ida e volta existem?',
      resposta: 72,
      resolucao: ['Ida: 3 × 4 = 12 trajetos.', 'Volta: desmanche → centro sem a rua da ida: 3 opções; centro → praia sem a avenida da ida: 2 opções → 3 × 2 = 6.', 'PFC: 12 × 6 = 72.'],
      brute: () => count(product(range(3), range(4), range(4), range(3)), ([a, b, c, d]) => c !== b && d !== a),
    },
    {
      id: 'F1-07', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O Tonho só grava a parte numérica da placa com 3 algarismos TODOS DIFERENTES (o zero pode vir na frente). Quantas partes numéricas diferentes ele pode gravar?',
      resposta: 720,
      resolucao: ['1º algarismo: 10 opções.', '2º: 9 opções (não pode repetir o 1º).', '3º: 8 opções.', 'PFC: 10 × 9 × 8 = 720.'],
      brute: () => count(product(...rep(DIGITOS, 3)), distintos),
    },
    {
      id: 'F1-08', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O rádio do carro pega 6 estações. Você escolhe uma estação para a ida e uma estação DIFERENTE para a volta. De quantas maneiras pode fazer essa escolha?',
      resposta: 30,
      resolucao: ['Ida: 6 opções.', 'Volta: 5 opções (diferente da ida).', 'PFC: 6 × 5 = 30.'],
      brute: () => count(product(range(6), range(6)), ([a, b]) => a !== b),
    },
    {
      id: 'F1-09', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O carro de fuga vai ganhar 3 faixas lado a lado no capô, pintadas com 5 cores disponíveis. Faixas vizinhas não podem ter a mesma cor (a 1ª e a 3ª podem). Quantas pinturas são possíveis?',
      resposta: 80,
      resolucao: ['1ª faixa: 5 cores.', '2ª faixa: 4 cores (diferente da 1ª).', '3ª faixa: 4 cores (diferente da 2ª).', 'PFC: 5 × 4 × 4 = 80.'],
      brute: () => count(product(...rep(range(5), 3)), ([a, b, c]) => a !== b && b !== c),
    },
    {
      id: 'F1-10', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'Antes do serviço, uma parada na lanchonete: o combo tem 1 hambúrguer (4 tipos), 1 bebida (3 tipos) e, se quiser, 1 sobremesa (2 tipos) — a sobremesa é opcional. Quantos pedidos diferentes existem?',
      resposta: 36,
      resolucao: ['Hambúrguer: 4 opções; bebida: 3 opções.', 'Sobremesa: 2 tipos ou "sem sobremesa" → 3 opções.', 'PFC: 4 × 3 × 3 = 36.'],
      brute: () => count(product(range(4), range(3), range(3))),
    },
    {
      id: 'F1-11', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O número de série do motor tem 3 algarismos escolhidos entre 1, 2, 3, 4 e 5 (podendo repetir) e precisa ser PAR. Quantos números de série são possíveis?',
      resposta: 50,
      resolucao: ['Último algarismo (par): 2 ou 4 → 2 opções.', 'Os outros dois: 5 opções cada.', 'PFC: 5 × 5 × 2 = 50.'],
      brute: () => count(product(...rep([1, 2, 3, 4, 5], 3)), (d) => d[2] % 2 === 0),
    },
    {
      id: 'F1-12', fase: 1, conteudo: 'Princípio Fundamental da Contagem',
      enunciado: 'O cadeado do armário do Tonho usa um código de 2 VOGAIS seguidas de 2 algarismos ÍMPARES, podendo repetir. Quantos códigos existem?',
      resposta: 625,
      resolucao: ['Vogais: 5 opções cada → 5 × 5.', 'Algarismos ímpares (1,3,5,7,9): 5 opções cada → 5 × 5.', 'PFC: 5⁴ = 625.'],
      brute: () => count(product(...rep(VOGAIS, 2), ...rep([1, 3, 5, 7, 9], 2))),
    },

    // ================= FASE 2 — BÁSICO — Permutação, Arranjo e Combinação simples =================
    {
      id: 'F2-01', fase: 2, conteudo: 'Combinação simples',
      enunciado: 'No Bar Flamingo há 8 candidatos querendo entrar no golpe. A Madame Zero quer apenas 3 deles, sem cargos definidos. Quantas equipes diferentes podem ser formadas?',
      resposta: 56,
      resolucao: ['A ordem não importa (não há cargos) → combinação.', 'C(8,3) = 8! / (3! · 5!) = (8 × 7 × 6) / 6 = 56.'],
      brute: () => count(combinations(range(8), 3)),
    },
    {
      id: 'F2-02', fase: 2, conteudo: 'Permutação simples',
      enunciado: 'Na reunião secreta, os 5 membros da equipe vão falar um de cada vez. De quantas ordens diferentes pode acontecer a reunião?',
      resposta: 120,
      resolucao: ['Ordenar 5 pessoas distintas → permutação simples.', 'P₅ = 5! = 5 × 4 × 3 × 2 × 1 = 120.'],
      brute: () => count(permutations(range(5))),
    },
    {
      id: 'F2-03', fase: 2, conteudo: 'Arranjo simples',
      enunciado: 'Dos 7 candidatos do bar, você precisa de um MOTORISTA, um HACKER e um VIGIA (pessoas diferentes). De quantas maneiras pode preencher esses três cargos?',
      resposta: 210,
      resolucao: ['Cargos diferentes → a ordem importa → arranjo.', 'A(7,3) = 7! / 4! = 7 × 6 × 5 = 210.'],
      brute: () => count(arrangements(range(7), 3)),
    },
    {
      id: 'F2-04', fase: 2, conteudo: 'Permutação simples',
      enunciado: 'A senha do grupo da equipe é um anagrama da palavra ROTA. Quantos anagramas (com ou sem sentido) existem?',
      resposta: 24,
      resolucao: ['ROTA tem 4 letras distintas.', 'P₄ = 4! = 24.'],
      brute: () => anagramas('ROTA'),
    },
    {
      id: 'F2-05', fase: 2, conteudo: 'Combinação simples',
      enunciado: 'Para selar o acordo, cada um dos 6 membros da equipe aperta a mão de cada um dos outros exatamente uma vez. Quantos apertos de mão acontecem?',
      resposta: 15,
      resolucao: ['Cada aperto é um par de pessoas, sem ordem.', 'C(6,2) = (6 × 5) / 2 = 15.'],
      brute: () => count(combinations(range(6), 2)),
    },
    {
      id: 'F2-06', fase: 2, conteudo: 'Arranjo simples',
      enunciado: 'O recrutamento é decidido num racha: 10 pilotos disputam e só importam o 1º, o 2º e o 3º lugares. Quantos pódios diferentes são possíveis?',
      resposta: 720,
      resolucao: ['As posições são diferentes → arranjo.', 'A(10,3) = 10 × 9 × 8 = 720.'],
      brute: () => count(arrangements(range(10), 3)),
    },
    {
      id: 'F2-07', fase: 2, conteudo: 'Combinação simples + PFC',
      enunciado: 'No fliperama estão 4 hackers e 6 motoristas disponíveis. A equipe precisa de 2 hackers e 3 motoristas. Quantas equipes diferentes podem ser montadas?',
      resposta: 120,
      resolucao: ['Hackers: C(4,2) = 6.', 'Motoristas: C(6,3) = 20.', 'PFC: 6 × 20 = 120.'],
      brute: () => count(product([...combinations(range(4), 2)], [...combinations(range(6), 3)])),
    },
    {
      id: 'F2-08', fase: 2, conteudo: 'Arranjo simples',
      enunciado: 'O galpão da equipe tem 4 vagas numeradas e há 6 carros disponíveis. Cada vaga recebe um carro diferente. De quantas maneiras os carros podem ocupar as 4 vagas?',
      resposta: 360,
      resolucao: ['Vagas numeradas → a ordem importa → arranjo.', 'A(6,4) = 6 × 5 × 4 × 3 = 360.'],
      brute: () => count(arrangements(range(6), 4)),
    },
    {
      id: 'F2-09', fase: 2, conteudo: 'Permutação com repetição',
      enunciado: 'O letreiro do Bar Flamingo pisca NEON. Quantos anagramas distintos da palavra NEON existem?',
      resposta: 12,
      resolucao: ['4 letras, com N repetido 2 vezes.', 'P₄⁽²⁾ = 4! / 2! = 24 / 2 = 12.'],
      brute: () => anagramas('NEON'),
    },
    {
      id: 'F2-10', fase: 2, conteudo: 'Combinação simples',
      enunciado: 'A caixa de ferramentas tem 9 itens diferentes, mas a mochila só comporta 4. Quantas seleções de 4 ferramentas são possíveis?',
      resposta: 126,
      resolucao: ['A ordem de colocar na mochila não importa → combinação.', 'C(9,4) = (9 × 8 × 7 × 6) / 4! = 3024 / 24 = 126.'],
      brute: () => count(combinations(range(9), 4)),
    },
    {
      id: 'F2-11', fase: 2, conteudo: 'Arranjo simples',
      enunciado: 'O código de acesso ao porão do bar tem 3 letras DISTINTAS escolhidas entre as 8 letras do teclado (A a H). Quantos códigos existem?',
      resposta: 336,
      resolucao: ['A ordem das letras importa e não há repetição → arranjo.', 'A(8,3) = 8 × 7 × 6 = 336.'],
      brute: () => count(arrangements(range(8), 3)),
    },
    {
      id: 'F2-12', fase: 2, conteudo: 'Arranjo simples',
      enunciado: 'Para o comboio da fuga, 3 dos 5 carros vão sair em fila (1º, 2º e 3º). Quantas filas diferentes podem ser formadas?',
      resposta: 60,
      resolucao: ['Escolher e ordenar 3 de 5 → arranjo.', 'A(5,3) = 5 × 4 × 3 = 60.'],
      brute: () => count(arrangements(range(5), 3)),
    },

    // ================= FASE 3 — INTERMEDIÁRIO — restrições simples =================
    {
      id: 'F3-01', fase: 3, conteudo: 'Permutação com restrição',
      enunciado: 'A senha do servidor das câmeras é um anagrama de HACKER que começa com a letra H. Quantas senhas assim existem?',
      resposta: 120,
      resolucao: ['HACKER tem 6 letras distintas.', 'Fixando o H na 1ª posição, permutam-se as outras 5.', 'P₅ = 5! = 120.'],
      brute: () => anagramas('HACKER', (p) => p[0] === 'H'),
    },
    {
      id: 'F3-02', fase: 3, conteudo: 'Permutação com repetição',
      enunciado: 'O usuário de administrador é um anagrama da palavra CAMERA. Quantos anagramas distintos existem?',
      resposta: 360,
      resolucao: ['6 letras, com A repetido 2 vezes.', 'P₆⁽²⁾ = 6! / 2! = 720 / 2 = 360.'],
      brute: () => anagramas('CAMERA'),
    },
    {
      id: 'F3-03', fase: 3, conteudo: 'Permutação com repetição',
      enunciado: 'O firewall pede um anagrama da palavra SISTEMA. Quantos anagramas distintos existem?',
      resposta: 2520,
      resolucao: ['7 letras, com S repetido 2 vezes.', 'P₇⁽²⁾ = 7! / 2! = 5040 / 2 = 2520.'],
      brute: () => anagramas('SISTEMA'),
    },
    {
      id: 'F3-04', fase: 3, conteudo: 'PFC com restrições (casos)',
      enunciado: 'O PIN da central é um número de 4 algarismos DISTINTOS (não começa com 0) e PAR. Quantos PINs são possíveis?',
      resposta: 2296,
      resolucao: ['Caso 1 — termina em 0: 1º: 9 opções, 2º: 8, 3º: 7 → 9 × 8 × 7 = 504.', 'Caso 2 — termina em 2, 4, 6 ou 8 (4 opções): 1º: 8 opções (nem 0 nem o último), 2º: 8, 3º: 7 → 4 × 8 × 8 × 7 = 1792.', 'Total: 504 + 1792 = 2296.'],
      brute: () => count(product(...rep(DIGITOS, 4)), (d) => distintos(d) && d[0] !== 0 && d[3] % 2 === 0),
    },
    {
      id: 'F3-05', fase: 3, conteudo: 'Combinação com restrição',
      enunciado: 'Há 8 câmeras enfileiradas no corredor. Para não disparar o alarme, você deve desligar exatamente 3, e NUNCA duas vizinhas. De quantas maneiras pode escolher as câmeras?',
      resposta: 20,
      resolucao: ['Deixe as 5 câmeras ligadas em fila: elas formam 6 "espaços" (antes, entre e depois).', 'Cada câmera desligada ocupa um espaço diferente → nenhuma fica vizinha de outra.', 'C(6,3) = 20.'],
      brute: () => count(combinations(range(8), 3), ([a, b, c]) => b - a > 1 && c - b > 1),
    },
    {
      id: 'F3-06', fase: 3, conteudo: 'Permutação com restrição (bloco)',
      enunciado: 'Os 6 membros da equipe entram em fila no prédio. O motorista e o hacker precisam ficar JUNTOS (lado a lado, em qualquer ordem). Quantas filas são possíveis?',
      resposta: 240,
      resolucao: ['Trate motorista + hacker como um bloco: 5 "elementos" → 5! = 120.', 'Dentro do bloco, 2 ordens → 2! = 2.', 'Total: 120 × 2 = 240.'],
      brute: () => count(permutations(range(6)), (p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === 1),
    },
    {
      id: 'F3-07', fase: 3, conteudo: 'Permutação com restrição (complementar)',
      enunciado: 'Os 6 membros entram em fila, mas o motorista e o hacker brigaram e NÃO podem ficar lado a lado. Quantas filas são possíveis?',
      resposta: 480,
      resolucao: ['Total de filas: 6! = 720.', 'Filas com os dois juntos: 5! × 2! = 240.', 'Complementar: 720 − 240 = 480.'],
      brute: () => count(permutations(range(6)), (p) => Math.abs(p.indexOf(0) - p.indexOf(1)) !== 1),
    },
    {
      id: 'F3-08', fase: 3, conteudo: 'Permutação com restrição (bloco)',
      enunciado: 'A senha do painel é um anagrama de TECLADO em que as vogais (E, A, O) aparecem todas juntas. Quantas senhas existem?',
      resposta: 720,
      resolucao: ['Bloco das vogais + 4 consoantes (T, C, L, D) = 5 elementos → 5! = 120.', 'Vogais dentro do bloco: 3! = 6.', 'Total: 120 × 6 = 720.'],
      brute: () => anagramas('TECLADO', (p) => adjacentes(p.map((c, i) => (isVogal(c) ? i : -1)).filter((i) => i >= 0))),
    },
    {
      id: 'F3-09', fase: 3, conteudo: 'Combinação com "pelo menos"',
      enunciado: 'Há 5 hackers e 4 motoristas no grupo. Para invadir a central vão 4 pessoas, com PELO MENOS 1 motorista. Quantos grupos são possíveis?',
      resposta: 121,
      resolucao: ['Total de grupos de 4 entre 9: C(9,4) = 126.', 'Grupos sem nenhum motorista (só hackers): C(5,4) = 5.', 'Complementar: 126 − 5 = 121.'],
      brute: () => count(combinations(range(9), 4), (g) => g.some((x) => x >= 5)),
    },
    {
      id: 'F3-10', fase: 3, conteudo: 'Arranjo + PFC',
      enunciado: 'A credencial falsa tem 3 letras DISTINTAS (de A a H) seguidas de 2 algarismos DISTINTOS. Quantas credenciais diferentes existem?',
      resposta: 30240,
      resolucao: ['Letras: A(8,3) = 8 × 7 × 6 = 336.', 'Algarismos: A(10,2) = 10 × 9 = 90.', 'PFC: 336 × 90 = 30 240.'],
      brute: () => count(arrangements(range(8), 3)) * count(arrangements(DIGITOS, 2)),
    },
    {
      id: 'F3-11', fase: 3, conteudo: 'Permutação com repetição (caminhos)',
      grid: { w: 3, h: 2 },
      enunciado: 'No mapa, a central de câmeras (B) fica 3 quarteirões a leste e 2 ao norte de você (A). Andando só para LESTE ou NORTE pelas ruas, quantos caminhos mínimos existem de A até B?',
      resposta: 10,
      resolucao: ['Todo caminho mínimo é uma sequência de 3 L e 2 N, ex.: LLNLN.', 'Anagramas de LLLNN: 5! / (3! · 2!) = 10.'],
      brute: () => gridPaths(3, 2),
    },
    {
      id: 'F3-12', fase: 3, conteudo: 'PFC com restrições',
      enunciado: 'O número do servidor tem 4 algarismos DISTINTOS escolhidos entre 1, 2, 3, 5, 7 e 9, e é MAIOR que 5000. Quantos números são possíveis?',
      resposta: 180,
      resolucao: ['Para ser maior que 5000, o 1º algarismo é 5, 7 ou 9 → 3 opções.', 'Restam 5 algarismos para as outras posições: 5 × 4 × 3 = 60.', 'PFC: 3 × 60 = 180.'],
      brute: () => count(product(...rep([1, 2, 3, 5, 7, 9], 4)), (d) => distintos(d) && Number(d.join('')) > 5000),
    },

    // ================= FASE 4 — AVANÇADO — integração de conceitos =================
    {
      id: 'F4-01', fase: 4, conteudo: 'Permutação com repetição (caminhos)',
      grid: { w: 5, h: 3 },
      enunciado: 'A rota de fuga vai do banco (A) até a ponte (B), 5 quarteirões a leste e 3 ao norte. Andando só para LESTE ou NORTE, quantos caminhos mínimos existem?',
      resposta: 56,
      resolucao: ['Cada caminho é um anagrama de LLLLLNNN (5 L e 3 N).', '8! / (5! · 3!) = 56.'],
      brute: () => gridPaths(5, 3),
    },
    {
      id: 'F4-02', fase: 4, conteudo: 'Caminhos + PFC',
      grid: { w: 4, h: 4, via: [[2, 2]] },
      enunciado: 'A rota vai de A até B (4 leste, 4 norte), mas você PRECISA passar pelo posto de gasolina ★ (2 leste, 2 norte de A) para abastecer. Quantos caminhos mínimos existem?',
      resposta: 36,
      resolucao: ['A → posto (2L, 2N): 4! / (2! · 2!) = 6.', 'Posto → B (2L, 2N): 6.', 'PFC: 6 × 6 = 36.'],
      brute: () => gridPaths(4, 4, { via: [[2, 2]] }),
    },
    {
      id: 'F4-03', fase: 4, conteudo: 'Caminhos + complementar',
      grid: { w: 5, h: 3, blocked: [[2, 1]] },
      enunciado: 'De A até B são 5 quarteirões a leste e 3 ao norte, mas há uma blitz na esquina ✖ (2 leste, 1 norte de A). Quantos caminhos mínimos EVITAM a blitz?',
      resposta: 26,
      resolucao: ['Total sem restrição: 8! / (5! · 3!) = 56.', 'Pela blitz: A → ✖ (2L,1N) = 3; ✖ → B (3L,2N) = 10 → 3 × 10 = 30.', 'Evitando: 56 − 30 = 26.'],
      brute: () => gridPaths(5, 3, { blocked: [[2, 1]] }),
    },
    {
      id: 'F4-04', fase: 4, conteudo: 'Permutação com repetição',
      enunciado: 'A senha do esconderijo da grana é um anagrama de DINHEIRO. Quantos anagramas distintos existem?',
      resposta: 20160,
      resolucao: ['8 letras, com I repetido 2 vezes.', '8! / 2! = 40 320 / 2 = 20 160.'],
      brute: () => anagramas('DINHEIRO'),
    },
    {
      id: 'F4-05', fase: 4, conteudo: 'Permutação com repetição + bloco',
      enunciado: 'A etiqueta da mala de dinheiro é um anagrama de MALETA em que as 3 vogais (A, E, A) ficam juntas. Quantos anagramas assim existem?',
      resposta: 72,
      resolucao: ['Bloco de vogais + M, L, T = 4 elementos → 4! = 24.', 'Dentro do bloco (A, E, A, com A repetido): 3! / 2! = 3.', 'Total: 24 × 3 = 72.'],
      brute: () => anagramas('MALETA', (p) => adjacentes(p.map((c, i) => (isVogal(c) ? i : -1)).filter((i) => i >= 0))),
    },
    {
      id: 'F4-06', fase: 4, conteudo: 'Combinação com restrição',
      enunciado: 'Os 6 membros (2 deles são motoristas) se dividem em 2 carros de fuga — o vermelho e o azul —, 3 em cada. Cada carro precisa ter exatamente 1 motorista. De quantas maneiras isso pode ser feito?',
      resposta: 12,
      resolucao: ['Escolher qual motorista vai no vermelho: 2 opções (o outro vai no azul).', 'Escolher 2 dos 4 demais para o vermelho: C(4,2) = 6 (o resto vai no azul).', 'PFC: 2 × 6 = 12.'],
      brute: () => count(product(...rep([0, 1], 6)), (c) => c.filter((x) => x === 0).length === 3 && c[0] !== c[1]),
    },
    {
      id: 'F4-07', fase: 4, conteudo: 'Permutação com repetição',
      enunciado: 'Na avenida da fuga há 7 semáforos em sequência. Para você passar, 4 devem estar VERDES e 3 VERMELHOS. Quantas sequências de cores são possíveis?',
      resposta: 35,
      resolucao: ['Anagramas de VVVVRRR.', '7! / (4! · 3!) = 35.'],
      brute: () => count(product(...rep(['V', 'R'], 7)), (s) => s.filter((x) => x === 'V').length === 4),
    },
    {
      id: 'F4-08', fase: 4, conteudo: 'Permutação com repetição',
      enunciado: 'O código do túnel tem 6 algarismos usando exatamente dois 1, dois 2 e dois 3. Quantos códigos existem?',
      resposta: 90,
      resolucao: ['Anagramas de 112233.', '6! / (2! · 2! · 2!) = 720 / 8 = 90.'],
      brute: () => anagramas('112233'),
    },
    {
      id: 'F4-09', fase: 4, conteudo: 'Combinação + PFC',
      enunciado: 'O rádio da polícia usa palavras de 5 letras feitas só com A, B e C, contendo EXATAMENTE duas letras A. Quantas palavras assim existem?',
      resposta: 80,
      resolucao: ['Escolher as posições dos dois A: C(5,2) = 10.', 'As outras 3 posições: B ou C → 2³ = 8.', 'PFC: 10 × 8 = 80.'],
      brute: () => count(product(...rep(['A', 'B', 'C'], 5)), (s) => s.filter((x) => x === 'A').length === 2),
    },
    {
      id: 'F4-10', fase: 4, conteudo: 'Permutação + arranjo (separação)',
      enunciado: 'Na fila do pedágio estão 4 carros civis e 3 viaturas (todos distintos). Para você escapar, NENHUMA viatura pode estar ao lado de outra viatura. Quantas filas são possíveis?',
      resposta: 1440,
      resolucao: ['Organize primeiro os 4 civis: 4! = 24.', 'Eles criam 5 espaços (_C_C_C_C_); escolha e ordene 3 espaços para as viaturas: A(5,3) = 60.', 'PFC: 24 × 60 = 1440.'],
      brute: () => count(permutations(range(7)), (p) => p.every((x, i) => i === 0 || !(x >= 4 && p[i - 1] >= 4))),
    },
    {
      id: 'F4-11', fase: 4, conteudo: 'Combinação + PFC (casos)',
      enunciado: 'O cofre do píer usa números de 5 algarismos (não começam com 0) com EXATAMENTE três algarismos 7. Quantos números assim existem?',
      resposta: 774,
      resolucao: ['Caso 1 — o 1º algarismo é 7: escolher mais 2 posições para o 7 entre 4: C(4,2) = 6; as 2 restantes: 9 × 9 = 81 → 486.', 'Caso 2 — o 1º não é 7: ele tem 8 opções (1–9 sem o 7); os três 7 ocupam 3 das 4 posições: C(4,3) = 4; a posição restante: 9 opções → 8 × 4 × 9 = 288.', 'Total: 486 + 288 = 774.'],
      brute: () => count(range(90000, 10000), (n) => String(n).split('').filter((c) => c === '7').length === 3),
    },
    {
      id: 'F4-12', fase: 4, conteudo: 'Caminhos + complementar',
      grid: { w: 4, h: 4, blocked: [[2, 2]] },
      enunciado: 'De A até B são 4 quarteirões a leste e 4 ao norte. A praça central ✖ (2 leste, 2 norte) está cheia de policiais. Quantos caminhos mínimos NÃO passam pela praça?',
      resposta: 34,
      resolucao: ['Total: 8! / (4! · 4!) = 70.', 'Pela praça: (4! / (2!·2!)) × (4! / (2!·2!)) = 6 × 6 = 36.', 'Evitando: 70 − 36 = 34.'],
      brute: () => gridPaths(4, 4, { blocked: [[2, 2]] }),
    },

    // ================= FASE 5 — DIFÍCIL — problemas com várias restrições =================
    {
      id: 'F5-01', fase: 5, conteudo: 'Combinação com casos',
      enunciado: 'Para o assalto final, a equipe terá 5 pessoas escolhidas entre 6 hackers e 5 motoristas, com PELO MENOS 2 hackers e PELO MENOS 2 motoristas. Quantas equipes são possíveis?',
      resposta: 350,
      resolucao: ['Casos possíveis: (2 hackers, 3 motoristas) ou (3 hackers, 2 motoristas).', 'C(6,2) × C(5,3) = 15 × 10 = 150.', 'C(6,3) × C(5,2) = 20 × 10 = 200.', 'Total: 150 + 200 = 350.'],
      brute: () => count(combinations(range(11), 5), (g) => { const h = g.filter((x) => x < 6).length; return h >= 2 && 5 - h >= 2; }),
    },
    {
      id: 'F5-02', fase: 5, conteudo: 'Permutação com restrição de ordem',
      enunciado: 'A porta do cofre pede um anagrama de COFRE em que a letra C aparece ANTES da letra F (não necessariamente juntas). Quantos anagramas assim existem?',
      resposta: 60,
      resolucao: ['Total de anagramas: 5! = 120.', 'Por simetria, em metade deles C vem antes de F (trocar C e F leva um caso no outro).', '120 / 2 = 60.'],
      brute: () => anagramas('COFRE', (p) => p.indexOf('C') < p.indexOf('F')),
    },
    {
      id: 'F5-03', fase: 5, conteudo: 'Permutação com repetição + bloco',
      enunciado: 'O nome do arquivo do plano é um anagrama de ASSALTO em que as duas letras S ficam JUNTAS. Quantos anagramas distintos assim existem?',
      resposta: 360,
      resolucao: ['Junte "SS" num bloco: elementos [SS], A, A, L, T, O → 6 elementos com A repetido 2 vezes.', '6! / 2! = 720 / 2 = 360.', '(O bloco SS não tem ordem interna, pois as letras são iguais.)'],
      brute: () => anagramas('ASSALTO', (p) => p.join('').includes('SS')),
    },
    {
      id: 'F5-04', fase: 5, conteudo: 'Combinação com restrição (complementar)',
      enunciado: 'São 8 candidatos para a equipe de 4 que entra no banco. Lua e Rex brigaram e NÃO podem ir juntos. Quantas equipes são possíveis?',
      resposta: 55,
      resolucao: ['Total: C(8,4) = 70.', 'Equipes com Lua E Rex: faltam 2 entre os outros 6 → C(6,2) = 15.', 'Complementar: 70 − 15 = 55.'],
      brute: () => count(combinations(range(8), 4), (g) => !(g.includes(0) && g.includes(1))),
    },
    {
      id: 'F5-05', fase: 5, conteudo: 'Arranjo + combinação',
      enunciado: 'Entre 10 comparsas, a Madame Zero escolhe um CHEFE, um VICE e mais 3 membros comuns (sem cargo). De quantas maneiras pode montar esse time?',
      resposta: 5040,
      resolucao: ['Chefe e vice (cargos distintos): A(10,2) = 10 × 9 = 90.', 'Membros comuns entre os 8 restantes: C(8,3) = 56.', 'PFC: 90 × 56 = 5040.'],
      brute: () => { let n = 0; for (const [c, v] of arrangements(range(10), 2)) n += count(combinations(range(10).filter((x) => x !== c && x !== v), 3)); return n; },
    },
    {
      id: 'F5-06', fase: 5, conteudo: 'Caminhos com passagem obrigatória e bloqueio',
      grid: { w: 6, h: 4, via: [[3, 2]], blocked: [[1, 1]] },
      enunciado: 'O carro-forte vai de A até B (6 leste, 4 norte). Ele PRECISA passar pelo banco ★ (3 leste, 2 norte) e deve EVITAR a viatura ✖ (1 leste, 1 norte). Quantos caminhos mínimos existem?',
      resposta: 40,
      resolucao: ['A → ★ (3L, 2N): 5! / (3!·2!) = 10; os que passam por ✖: [A → ✖: 2] × [✖ → ★ (2L,1N): 3] = 6 → 10 − 6 = 4.', '★ → B (3L, 2N): 10.', 'PFC: 4 × 10 = 40.'],
      brute: () => gridPaths(6, 4, { via: [[3, 2]], blocked: [[1, 1]] }),
    },
    {
      id: 'F5-07', fase: 5, conteudo: 'PFC + complementar',
      enunciado: 'O teclado do cofre aceita senhas de 4 algarismos (0 a 9, podendo começar com 0). Pela pista do segurança, a senha tem PELO MENOS UM algarismo repetido. Quantas senhas satisfazem essa condição?',
      resposta: 4960,
      resolucao: ['Total de senhas: 10⁴ = 10 000.', 'Senhas com todos os algarismos distintos: 10 × 9 × 8 × 7 = 5040.', 'Com pelo menos uma repetição: 10 000 − 5040 = 4960.'],
      brute: () => count(product(...rep(DIGITOS, 4)), (d) => !distintos(d)),
    },
    {
      id: 'F5-08', fase: 5, conteudo: 'Permutação com restrição de posição',
      enunciado: 'O código do corredor é um anagrama de BANCO que NÃO começa nem termina com vogal. Quantos anagramas assim existem?',
      resposta: 36,
      resolucao: ['As pontas devem ser consoantes (B, N, C): A(3,2) = 3 × 2 = 6 maneiras.', 'As 3 letras restantes no meio: 3! = 6.', 'PFC: 6 × 6 = 36.'],
      brute: () => anagramas('BANCO', (p) => !isVogal(p[0]) && !isVogal(p[4])),
    },
    {
      id: 'F5-09', fase: 5, conteudo: 'Combinação em etapas (divisão em grupos)',
      enunciado: 'No cofre há 9 barras de ouro numeradas (distintas). Elas serão divididas entre Você, Lua e Rex, 3 barras para cada. De quantas maneiras a divisão pode ser feita?',
      resposta: 1680,
      resolucao: ['Você escolhe 3 das 9: C(9,3) = 84.', 'Lua escolhe 3 das 6 restantes: C(6,3) = 20.', 'Rex fica com as 3 últimas: C(3,3) = 1.', 'PFC: 84 × 20 × 1 = 1680.'],
      brute: () => count(product(...rep([0, 1, 2], 9)), (a) => [0, 1, 2].every((k) => a.filter((x) => x === k).length === 3)),
    },
    {
      id: 'F5-10', fase: 5, conteudo: 'Arranjo + PFC + paridade',
      enunciado: 'O cartão de acesso da sala-forte tem 3 letras DISTINTAS de A a E, seguidas de 3 algarismos (podem repetir) cuja SOMA É PAR. Quantos cartões são possíveis?',
      resposta: 30000,
      resolucao: ['Letras: A(5,3) = 5 × 4 × 3 = 60.', 'Algarismos: os dois primeiros são livres (10 × 10); o terceiro deve ter a paridade que deixa a soma par → 5 opções → 500.', 'PFC: 60 × 500 = 30 000.'],
      brute: () => count(arrangements(['A', 'B', 'C', 'D', 'E'], 3)) * count(product(...rep(DIGITOS, 3)), (d) => (d[0] + d[1] + d[2]) % 2 === 0),
    },
    {
      id: 'F5-11', fase: 5, conteudo: 'Permutação + complementar (bloco)',
      enunciado: 'Na saída do banco, 8 carros distintos formam fila na avenida. Os 3 carros da equipe NÃO podem estar os três juntos (em sequência), senão a polícia percebe. Quantas filas são possíveis?',
      resposta: 36000,
      resolucao: ['Total de filas: 8! = 40 320.', 'Filas com os 3 juntos: bloco + 5 carros = 6 elementos → 6! = 720; dentro do bloco: 3! = 6 → 4320.', 'Complementar: 40 320 − 4320 = 36 000.'],
      brute: () => count(permutations(range(8)), (p) => !adjacentes([p.indexOf(0), p.indexOf(1), p.indexOf(2)])),
    },
    {
      id: 'F5-12', fase: 5, conteudo: 'PFC com várias restrições (casos)',
      enunciado: 'O último cadeado abre com um número de 4 algarismos DISTINTOS, MAIOR que 3000 e DIVISÍVEL por 5. Quantos números satisfazem tudo isso?',
      resposta: 728,
      resolucao: ['Divisível por 5 → termina em 0 ou 5.', 'Termina em 0: 1º algarismo entre 3 e 9 → 7 opções; meio: 8 × 7 = 56 → 392.', 'Termina em 5: 1º algarismo entre 3 e 9, exceto 5 → 6 opções; meio: 8 × 7 = 56 → 336.', 'Total: 392 + 336 = 728.'],
      brute: () => count(range(9000, 1000), (n) => n > 3000 && n % 5 === 0 && distintos(String(n).split(''))),
    },
  ];
})();

if (typeof module !== 'undefined' && module.exports) module.exports = QUESTOES;
