/*
 * Verifica TODAS as questões do banco por força bruta e gera BANCO_DE_QUESTOES.md.
 *
 * Uso:  node tools/verificar.js
 *
 * Para cada questão, a função brute() enumera todas as configurações possíveis
 * (sem usar fórmula) e o resultado precisa bater com a resposta da resolução.
 */
const fs = require('fs');
const path = require('path');
const QUESTOES = require('../js/questions.js');

const NIVEIS = { 1: 'Fácil', 2: 'Básico', 3: 'Intermediário', 4: 'Avançado', 5: 'Difícil' };
let falhas = 0;
const ids = new Set();

console.log('Verificando banco de questões por força bruta...\n');
for (const q of QUESTOES) {
  if (ids.has(q.id)) { console.log(`✖ ID duplicado: ${q.id}`); falhas++; }
  ids.add(q.id);
  const t0 = Date.now();
  const bruto = q.brute();
  const ms = Date.now() - t0;
  const ok = bruto === q.resposta;
  if (!ok) falhas++;
  console.log(`${ok ? '✔' : '✖'} ${q.id}  resposta=${q.resposta}  força bruta=${bruto}  (${ms} ms)`);
}

console.log('\nQuestões por fase (exigido: 10 a 20):');
for (let f = 1; f <= 5; f++) {
  const n = QUESTOES.filter((q) => q.fase === f).length;
  const ok = n >= 10 && n <= 20;
  if (!ok) falhas++;
  console.log(`  ${ok ? '✔' : '✖'} Fase ${f} (${NIVEIS[f]}): ${n}`);
}

// ---------- Gera o documento do banco de questões ----------
const fmt = (n) => n.toLocaleString('pt-BR');
let md = '# Banco de Questões — Neon Bay: O Último Golpe\n\n';
md += 'Documento gerado automaticamente por `node tools/verificar.js` a partir de `js/questions.js`.\n\n';
md += 'Toda resposta abaixo foi **conferida por força bruta**: um programa gera todas as configurações possíveis ';
md += 'do enunciado (sem usar fórmula) e conta as válidas. O resultado coincide com a resposta obtida pela resolução.\n\n';
md += '| Fase | Nível | Acertos para avançar | Questões no banco |\n|---|---|---|---|\n';
const ACERTOS = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
for (let f = 1; f <= 5; f++) md += `| ${f} | ${NIVEIS[f]} | ${ACERTOS[f]} | ${QUESTOES.filter((q) => q.fase === f).length} |\n`;
md += `\n**Total:** ${QUESTOES.length} questões.\n\n`;

const desenhaGrade = (g) => {
  // Desenho ASCII da grade: A no canto inferior esquerdo, B no superior direito
  const linhas = [];
  for (let y = g.h; y >= 0; y--) {
    let s = '';
    for (let x = 0; x <= g.w; x++) {
      let c = '+';
      if (x === 0 && y === 0) c = 'A';
      else if (x === g.w && y === g.h) c = 'B';
      else if ((g.blocked || []).some(([bx, by]) => bx === x && by === y)) c = 'X';
      else if ((g.via || []).some(([vx, vy]) => vx === x && vy === y)) c = '*';
      s += c + (x < g.w ? '---' : '');
    }
    linhas.push(s);
    if (y > 0) linhas.push(Array.from({ length: g.w + 1 }, () => '|').join('   '));
  }
  return '```\n' + linhas.join('\n') + '\n```\n(A = partida, B = chegada, * = passagem obrigatória, X = bloqueado)\n\n';
};

for (let f = 1; f <= 5; f++) {
  md += `---\n\n## Fase ${f} — ${NIVEIS[f]}\n\n`;
  for (const q of QUESTOES.filter((x) => x.fase === f)) {
    md += `### ${q.id} · ${q.conteudo}\n\n${q.enunciado}\n\n`;
    if (q.grid) md += desenhaGrade(q.grid);
    md += '**Resolução:**\n\n' + q.resolucao.map((p) => `- ${p}`).join('\n') + '\n\n';
    md += `**Resposta:** ${fmt(q.resposta)} ✔ (conferida por força bruta)\n\n`;
  }
}
fs.writeFileSync(path.join(__dirname, '..', 'BANCO_DE_QUESTOES.md'), md, 'utf8');

console.log(`\nBANCO_DE_QUESTOES.md gerado (${QUESTOES.length} questões).`);
if (falhas) { console.log(`\n✖ ${falhas} problema(s) encontrado(s).`); process.exit(1); }
console.log('\n✔ Todas as respostas conferem com a força bruta.');
