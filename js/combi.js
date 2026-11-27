/*
 * combi.js — utilitários de enumeração (força bruta) para Análise Combinatória.
 *
 * Cada questão do banco tem uma função `brute()` que NÃO usa fórmula:
 * ela gera explicitamente todas as configurações possíveis e conta as que
 * satisfazem o enunciado. Assim conferimos a resposta obtida por fórmula.
 *
 * Funciona no navegador (variável global `Combi`) e no Node (module.exports).
 */
const Combi = (() => {
  const range = (n, start = 0) => Array.from({ length: n }, (_, i) => i + start);
  const DIGITOS = range(10);

  // Produto cartesiano: product([a,b],[x,y]) -> [a,x],[a,y],[b,x],[b,y]
  function* product(...lists) {
    if (lists.length === 0) { yield []; return; }
    const [first, ...rest] = lists;
    for (const item of first) {
      for (const tail of product(...rest)) yield [item, ...tail];
    }
  }

  // Lista repetida n vezes (para produto com repetição)
  const rep = (list, n) => Array.from({ length: n }, () => list);

  // Todas as ordenações de k elementos distintos (por posição) de arr
  function* arrangements(arr, k) {
    if (k === 0) { yield []; return; }
    for (let i = 0; i < arr.length; i++) {
      const rest = arr.slice(0, i).concat(arr.slice(i + 1));
      for (const tail of arrangements(rest, k - 1)) yield [arr[i], ...tail];
    }
  }

  // Todas as permutações de arr (elementos tratados como distintos por posição)
  function* permutations(arr) { yield* arrangements(arr, arr.length); }

  // Todos os subconjuntos de tamanho k (ordem não importa)
  function* combinations(arr, k, start = 0) {
    if (k === 0) { yield []; return; }
    for (let i = start; i <= arr.length - k; i++) {
      for (const tail of combinations(arr, k - 1, i + 1)) yield [arr[i], ...tail];
    }
  }

  function count(iter, pred = () => true) {
    let n = 0;
    for (const x of iter) if (pred(x)) n++;
    return n;
  }

  // Conta configurações DISTINTAS (útil para anagramas com letras repetidas)
  function countDistinct(iter, pred = () => true, key = (x) => x.join('')) {
    const seen = new Set();
    for (const x of iter) if (pred(x)) seen.add(key(x));
    return seen.size;
  }

  // Anagramas distintos de uma palavra, com filtro opcional
  const anagramas = (palavra, pred) => countDistinct(permutations(palavra.split('')), pred);

  // Caminhos mínimos numa grade de ruas, de (0,0) até (w,h), andando só
  // para Leste (+x) ou Norte (+y). Enumera caminho por caminho.
  function gridPaths(w, h, opts = {}) {
    const blocked = new Set((opts.blocked || []).map(([x, y]) => x + ',' + y));
    const via = (opts.via || []).map(([x, y]) => x + ',' + y);
    let total = 0;
    const visit = (x, y, path) => {
      const key = x + ',' + y;
      if (blocked.has(key)) return;
      path.push(key);
      if (x === w && y === h) {
        if (via.every((v) => path.includes(v))) total++;
      } else {
        if (x < w) visit(x + 1, y, path);
        if (y < h) visit(x, y + 1, path);
      }
      path.pop();
    };
    visit(0, 0, []);
    return total;
  }

  const adjacentes = (posicoes) => {
    const s = [...posicoes].sort((a, b) => a - b);
    return s.every((p, i) => i === 0 || p === s[i - 1] + 1);
  };

  return {
    range, DIGITOS, product, rep, arrangements, permutations, combinations,
    count, countDistinct, anagramas, gridPaths, adjacentes,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Combi;
