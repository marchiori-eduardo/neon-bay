/*
 * game.js — Neon Bay: O Último Golpe
 * Jogo de mundo aberto (visão de cima) no estilo escape room de Análise Combinatória.
 *
 * Organização:
 *   1. Configuração, fases e missões
 *   2. Geração da cidade
 *   3. Estado da partida (regras do escape room)
 *   4. Física do carro, trânsito e polícia
 *   5. Renderização (cidade pseudo-3D, luzes, partículas, minimapa)
 *   6. Painel de questões (trava da missão)
 *   7. Telas, HUD, mensagens e laço principal
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // celular/tablet: tela de toque → mostra os controles na tela
  const TOQUE = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || location.search.includes('toque');
  if (TOQUE) {
    document.body.classList.add('touch');
    // os controles começam escondidos no HTML; só aparecem em tela de toque
    for (const id of ['touch-ui', 'rotate-hint']) { const el = document.getElementById(id); if (el) el.style.display = ''; }
  }
  const retrato = () => TOQUE && window.innerHeight > window.innerWidth;

  // =====================================================================
  // 1. CONFIGURAÇÃO
  // =====================================================================
  const T = 96;                 // tamanho de um "tile" em pixels de mundo
  const BS = 5;                 // a cada 5 tiles há uma rua
  const NI = 8, NJ = 9;         // cruzamentos: i = 0..7 (colunas), j = 0..8 (linhas)
  const MW = 44, MH = 41;       // mapa em tiles
  const WORLD_W = MW * T, WORLD_H = MH * T;
  const SAND_X = 36 * T, WATER_X = 39 * T;

  const TEMPO_TOTAL = 20 * 60;  // segundos
  const MAX_ERROS = 5;          // 5 estrelas = preso
  const PEN_DICA = 30, PEN_POLICIA = 15;
  const TOTAL_ACERTOS = 12;

  const node = (i, j) => ({ x: i * BS * T + T / 2, y: j * BS * T + T / 2 });
  const S = (nome, i, j, block) => ({ nome, i, j, block });

  const FASES = [
    {
      nivel: 'Fácil', nome: 'Placa Fria', need: 1, cor: '#39ff88', device: 'GRAVADOR DE PLACAS',
      spots: [S('Desmanche do Tonho', 1, 6)],
      intro: 'Ás, aqui é a Madame Zero. Em 20 minutos a polícia fecha Neon Bay — até lá, a gente esvazia o Banco Central. Primeiro passo: uma placa fria. Vai no Desmanche do Tonho.',
    },
    {
      nivel: 'Básico', nome: 'Recrutamento', need: 2, cor: '#00f0ff', device: 'CELULAR · GRUPO "O GOLPE"',
      spots: [S('Bar Flamingo', 4, 5), S('Fliperama Pixel', 2, 2)],
      intro: 'Placa no carro. Agora preciso de gente boa. Passa no Bar Flamingo e depois no Fliperama Pixel. Escolhe direito.',
    },
    {
      nivel: 'Intermediário', nome: 'Olhos Fechados', need: 2, cor: '#8a5cff', device: 'TERMINAL · ROOT@CAMERAS',
      spots: [S('Central de Câmeras', 5, 1), S('Torre de Rádio', 6, 4)],
      intro: 'Equipe fechada. A Pixel disse que dá pra colocar as câmeras em loop: invade a Central de Câmeras e depois a Torre de Rádio.',
    },
    {
      nivel: 'Avançado', nome: 'Rota de Fuga', need: 3, cor: '#ff9f1c', device: 'GPS · PLANEJADOR DE ROTAS',
      spots: [S('Ponte Norte', 3, 0), S('Túnel Oeste', 0, 4), S('Píer 7', 7, 7)],
      intro: 'Câmeras cegas. Agora a rota de fuga: Ponte Norte, Túnel Oeste e o Píer 7. Conta cada caminho — nada de improviso.',
    },
    {
      nivel: 'Difícil', nome: 'O Cofre', need: 4, cor: '#ffd23f', device: 'COFRE · TECLADO BLINDADO',
      spots: [S('Subestação Elétrica', 1, 1), S('Garagem do Carro-Forte', 7, 2), S('Banco Central · Portão', 4, 3, [4, 2]), S('Banco Central · Cofre', 5, 3, [4, 2])],
      intro: 'É AGORA. Subestação pra cortar a luz, Garagem do Carro-Forte, Portão do Banco e o Cofre. Quatro travas, quatro códigos.',
    },
  ];
  const FUGA = S('Marina · lancha de fuga', 7, 5);
  const INICIO = { i: 3, j: 7 };

  // =====================================================================
  // 2. GERAÇÃO DA CIDADE (determinística)
  // =====================================================================
  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const rng = mulberry32(1986);
  const rnd = (a, b) => a + rng() * (b - a);
  const NEONS = ['#ff2bd6', '#00f0ff', '#8a5cff', '#ff9f1c', '#39ff88', '#ff5e7e'];
  const NB = 7, NBY = 8;        // blocos: bx 0..6, by 0..7
  const blocks = [];
  for (let by = 0; by < NBY; by++) {
    for (let bx = 0; bx < NB; bx++) {
      blocks.push({ bx, by, x: (bx * BS + 1) * T, y: (by * BS + 1) * T, w: 4 * T, h: 4 * T, park: false, buildings: [], palms: [], landmark: null });
    }
  }
  const blockAt = (bx, by) => (bx >= 0 && bx < NB && by >= 0 && by < NBY) ? blocks[by * NB + bx] : null;

  function makeBuilding(x, y, w, h, opts = {}) {
    const neon = opts.neon || NEONS[Math.floor(rng() * NEONS.length)];
    const base = 18 + Math.floor(rng() * 18);
    const b = {
      x, y, w, h, neon, h3: opts.h3 || rnd(0.07, 0.2),
      roof: `rgb(${base + 10},${base + 4},${base + 30})`,
      wallA: `rgb(${base},${base - 4},${base + 18})`,
      wallB: `rgb(${base - 6},${base - 8},${base + 10})`,
      win: hexA(neon, 0.55), details: [], sign: opts.sign || null,
    };
    const n = Math.floor(rnd(1, 4));
    for (let k = 0; k < n; k++) {
      const dw = rnd(16, 40), dh = rnd(16, 40);
      b.details.push([rnd(10, Math.max(11, w - dw - 10)), rnd(10, Math.max(11, h - dh - 10)), dw, dh]);
    }
    return b;
  }

  // Marcos (landmarks) das missões
  const todosSpots = [...FASES.flatMap((f, fi) => f.spots.map((s) => ({ ...s, fase: fi }))), { ...FUGA, fase: 5 }];
  for (const s of todosSpots) {
    let blk = s.block ? blockAt(s.block[0], s.block[1]) : null;
    if (!blk) {
      const cands = [[s.i - 1, s.j - 1], [s.i, s.j - 1], [s.i - 1, s.j], [s.i, s.j]];
      for (const [bx, by] of cands) { const b = blockAt(bx, by); if (b && (!b.landmark || b.landmark === s.nome)) { blk = b; break; } }
    }
    s.blk = blk;
    if (blk && !blk.landmark) {
      const cor = s.fase < 5 ? FASES[s.fase].cor : '#00f0ff';
      const isBanco = s.nome.startsWith('Banco');
      blk.landmark = isBanco ? 'BANCO CENTRAL' : s.nome.toUpperCase();
      blk.buildings.push(makeBuilding(blk.x + 14, blk.y + 14, blk.w - 28, blk.h - 28,
        { neon: cor, h3: isBanco ? 0.26 : 0.17, sign: blk.landmark }));
    }
  }
  // Demais quarteirões: prédios ou praças
  for (const b of blocks) {
    if (b.landmark) continue;
    if (rng() < 0.17) {
      b.park = true;
      const n = 4 + Math.floor(rng() * 5);
      for (let k = 0; k < n; k++) b.palms.push({ x: b.x + rnd(40, b.w - 40), y: b.y + rnd(40, b.h - 40), r: rnd(22, 34), rot: rnd(0, 6) });
      continue;
    }
    const m = 14, g = 16, r = rng();
    const iw = b.w - 2 * m, ih = b.h - 2 * m;
    if (r < 0.35) b.buildings.push(makeBuilding(b.x + m, b.y + m, iw, ih));
    else if (r < 0.65) {
      const cut = rnd(0.35, 0.65) * iw;
      b.buildings.push(makeBuilding(b.x + m, b.y + m, cut - g / 2, ih));
      b.buildings.push(makeBuilding(b.x + m + cut + g / 2, b.y + m, iw - cut - g / 2, ih));
    } else if (r < 0.85) {
      const cut = rnd(0.35, 0.65) * ih;
      b.buildings.push(makeBuilding(b.x + m, b.y + m, iw, cut - g / 2));
      b.buildings.push(makeBuilding(b.x + m, b.y + m + cut + g / 2, iw, ih - cut - g / 2));
    } else {
      const hw = (iw - g) / 2, hh = (ih - g) / 2;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) b.buildings.push(makeBuilding(b.x + m + dx * (hw + g), b.y + m + dy * (hh + g), hw, hh));
    }
  }
  // Píeres (sobre a água são dirigíveis)
  const piers = [
    { x: SAND_X - 10, y: 35 * T + 10, w: 7.5 * T, h: T - 20 },
    { x: SAND_X - 10, y: 25 * T + 10, w: 5.5 * T, h: T - 20 },
  ];
  const boats = [
    { x: 41.8 * T, y: 24.3 * T, a: 0.1, c: '#00f0ff', fuga: true }, { x: 42 * T, y: 26.8 * T, a: -0.2, c: '#ff2bd6' },
    { x: 43 * T, y: 34.2 * T, a: 0.3, c: '#ff9f1c' }, { x: 41 * T, y: 13 * T, a: 1.2, c: '#8a5cff' },
  ];

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // ---------- colisão ----------
  function circleRect(cx, cy, r, b) {
    const nx = Math.max(b.x, Math.min(cx, b.x + b.w)), ny = Math.max(b.y, Math.min(cy, b.y + b.h));
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
  }
  const naPonte = (x, y) => piers.some((p) => x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h);
  function solido(x, y, r) {
    if (x < r || y < r || x > WORLD_W - r || y > WORLD_H - r) return true;
    if (x + r * 0.4 > WATER_X && !naPonte(x, y)) return true;
    const bx = Math.floor(x / (BS * T)), by = Math.floor(y / (BS * T));
    for (let yy = by - 1; yy <= by + 1; yy++) for (let xx = bx - 1; xx <= bx + 1; xx++) {
      const b = blockAt(xx, yy);
      if (b) for (const bd of b.buildings) if (circleRect(x, y, r, bd)) return true;
    }
    return false;
  }
  function superficie(x, y) {
    if (x > SAND_X && !naPonte(x, y)) return 0.65;               // areia
    const b = blockAt(Math.floor(x / (BS * T)), Math.floor(y / (BS * T)));
    if (b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return b.park ? 0.7 : 0.92; // grama / calçada
    return 1;
  }

  // =====================================================================
  // 3. ESTADO DA PARTIDA
  // =====================================================================
  let G = null;           // estado da partida atual
  let R3 = null;          // renderizador 3D (js/render3d.js), se carregou
  let token = 0;          // invalida timeouts de partidas antigas
  const keys = new Set();
  const cam = { x: 0, y: 0, zoom: 1, shake: 0 };
  let particles = [], skids = [], traffic = [];

  function embaralhar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function novoJogo() {
    token++;
    const p = node(INICIO.i, INICIO.j);
    G = {
      fase: 0, hitsFase: 0, total: 0, erros: 0, dicas: 0, tempo: TEMPO_TOTAL, nitro: 1, caos: 0,
      estado: 'transition', fuga: false, q: null, dicaUsada: false, respondida: false,
      pools: {}, ultimas: {}, spotCooldown: false, cops: [], inicio: performance.now(),
      car: { x: p.x, y: p.y - 60, ang: -Math.PI / 2, vx: 0, vy: 0, invul: 0 },
    };
    particles = []; skids = [];
    traffic = [];
    for (let k = 0; k < 18; k++) traffic.push(novoAgente('civil'));
    cam.x = G.car.x; cam.y = G.car.y; cam.zoom = baseZoom();
    Som.setTensao(0);
    atualizarHUD(true);
    if (R3) R3.resetCamera(G);
  }

  // Sorteio sem repetição: cada fase tem seu "baralho"; só repete após esgotar
  function sortearQuestao(f) {
    const fase = f + 1;
    if (!G.pools[fase] || G.pools[fase].length === 0) {
      let ids = QUESTOES.filter((q) => q.fase === fase);
      ids = embaralhar(ids);
      if (ids.length > 1 && ids[ids.length - 1] === G.ultimas[fase]) ids.unshift(ids.pop());
      G.pools[fase] = ids;
    }
    const q = G.pools[fase].pop();
    G.ultimas[fase] = q;
    return q;
  }

  const alvoAtual = () => {
    if (G.fuga) return FUGA;
    const spots = FASES[G.fase].spots;
    return spots[Math.min(G.hitsFase, spots.length - 1)];
  };

  // =====================================================================
  // 4. FÍSICA, TRÂNSITO E POLÍCIA
  // =====================================================================
  const CAR = { acc: 560, brake: 1000, max: 640, rev: 220, steer: 2.9, grip: 9, gripHand: 1.6, drag: 0.35, r: 19 };

  function atualizarCarro(dt) {
    const c = G.car;
    const up = keys.has('ArrowUp') || keys.has('KeyW') || keys.has('Turbo');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const hand = keys.has('Space');
    const surf = superficie(c.x, c.y);

    let fx = Math.cos(c.ang), fy = Math.sin(c.ang);
    let fwd = c.vx * fx + c.vy * fy;
    let lat = -c.vx * fy + c.vy * fx;

    // turbo (Shift): gasta a barra de nitro, que recarrega sozinha
    const querTurbo = ((keys.has('ShiftLeft') || keys.has('ShiftRight')) && up) || keys.has('Turbo');
    const turbo = querTurbo && G.nitro > 0.02;
    if (turbo) { G.nitro = Math.max(0, G.nitro - 0.38 * dt); if (!c.nitroOn) Som.turbo(); }
    else G.nitro = Math.min(1, G.nitro + 0.07 * dt);
    c.nitroOn = turbo;
    const boost = turbo ? 1.4 : 1;

    if (up) fwd += CAR.acc * surf * dt * (turbo ? 1.8 : 1);
    if (down) fwd -= (fwd > 20 ? CAR.brake : CAR.acc * 0.7) * dt;
    if (hand) fwd *= 1 - 1.2 * dt;
    fwd *= 1 - (CAR.drag + (1 - surf) * 2.2) * dt;
    if (!up && !down) fwd *= 1 - 0.9 * dt;
    fwd = Math.max(-CAR.rev, Math.min(CAR.max * boost * (0.55 + 0.45 * surf), fwd));
    c.braking = (down && fwd > 20) || hand;

    const steer = (right ? 1 : 0) - (left ? 1 : 0);
    c.steer = steer;
    if (turbo && Math.random() < 0.6) particles.push({ x: c.x - fx * 26, y: c.y - fy * 26, vx: -fx * 200 + rnd2(-40, 40), vy: -fy * 200 + rnd2(-40, 40), life: 0.25, max: 0.25, color: '#40c8ff', size: 7 });
    const steerAmt = Math.max(-1, Math.min(1, fwd / 220));
    c.ang += steer * CAR.steer * dt * steerAmt * (hand ? 1.35 : 1);

    lat *= Math.exp(-(hand ? CAR.gripHand : CAR.grip) * dt);
    fx = Math.cos(c.ang); fy = Math.sin(c.ang);
    c.vx = fx * fwd - fy * lat;
    c.vy = fy * fwd + fx * lat;

    // marcas de pneu na derrapagem
    c.drift = Math.min(1, Math.max(0, (Math.abs(lat) - 120) / 260) + (hand && Math.abs(fwd) > 200 ? 0.5 : 0));
    if (Math.abs(lat) > 140 || (hand && Math.abs(fwd) > 200)) {
      for (const s of [-1, 1]) {
        const rx = c.x - fx * 16 - fy * 9 * s, ry = c.y - fy * 16 + fx * 9 * s;
        const last = c['skid' + s];
        if (last) skids.push([last[0], last[1], rx, ry, 1]);
        c['skid' + s] = [rx, ry];
      }
      if (skids.length > 700) skids.splice(0, skids.length - 700);
      if (Math.random() < 0.3) particles.push({ x: c.x - fx * 20, y: c.y - fy * 20, vx: rnd2(-30, 30), vy: rnd2(-30, 30), life: 0.6, max: 0.6, color: 'rgba(200,200,220,0.25)', size: 10, smoke: true });
    } else { c['skid-1'] = null; c.skid1 = null; }

    // movimento com colisão (eixo por eixo)
    const nx = c.x + c.vx * dt;
    if (!solido(nx, c.y, CAR.r)) c.x = nx; else { impacto(Math.abs(c.vx)); c.vx *= -0.35; }
    const ny = c.y + c.vy * dt;
    if (!solido(c.x, ny, CAR.r)) c.y = ny; else { impacto(Math.abs(c.vy)); c.vy *= -0.35; }
    if (c.invul > 0) c.invul -= dt;

    Som.motor(Math.hypot(c.vx, c.vy) / CAR.max, true);
  }
  const rnd2 = (a, b) => a + Math.random() * (b - a);

  function impacto(v) {
    if (v < 160) return;
    const k = Math.min(1, v / 600);
    Som.batida(k);
    cam.shake = Math.max(cam.shake, 6 + 14 * k);
    for (let i = 0; i < 10 * k + 4; i++) particles.push({ x: G.car.x, y: G.car.y, vx: rnd2(-260, 260), vy: rnd2(-260, 260), life: 0.4, max: 0.4, color: '#ffd23f', size: 3 });
  }

  // ----- agentes que andam nos trilhos das ruas (trânsito e viaturas) -----
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const dirsValidas = (i, j) => DIRS.filter(([dx, dy]) => i + dx >= 0 && i + dx < NI && j + dy >= 0 && j + dy < NJ);
  const CIVIS = ['#4dd2ff', '#ffe066', '#ff7a59', '#b8f35d', '#d0d0e0', '#f0f0ff', '#7c6cff', '#46e0b0'];

  function novoAgente(kind, longeDe) {
    let i, j, tries = 0;
    do {
      i = Math.floor(Math.random() * NI); j = Math.floor(Math.random() * NJ); tries++;
    } while (longeDe && tries < 60 && Math.hypot(node(i, j).x - longeDe.x, node(i, j).y - longeDe.y) < 1500);
    const d = dirsValidas(i, j)[Math.floor(Math.random() * dirsValidas(i, j).length)];
    const a = {
      kind, fi: i, fj: j, ti: i + d[0], tj: j + d[1], t: Math.random() * 0.8,
      speed: kind === 'cop' ? 440 : rnd2(130, 230), mul: 1, color: CIVIS[Math.floor(Math.random() * CIVIS.length)],
      x: 0, y: 0, px: null, py: null, ang: 0,
    };
    posAgente(a, 1);
    return a;
  }

  function posAgente(a, k) {
    const f = node(a.fi, a.fj), to = node(a.ti, a.tj);
    const dx = Math.sign(a.ti - a.fi), dy = Math.sign(a.tj - a.fj);
    const lane = a.kind === 'cop' ? 14 : 22;
    a.x = f.x + (to.x - f.x) * a.t + (-dy) * lane;
    a.y = f.y + (to.y - f.y) * a.t + dx * lane;
    if (a.px === null) { a.px = a.x; a.py = a.y; a.ang = Math.atan2(dy, dx); }
    a.px += (a.x - a.px) * k; a.py += (a.y - a.py) * k;
    const alvo = Math.atan2(dy, dx);
    let diff = alvo - a.ang; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
    a.ang += diff * Math.min(1, k * 0.9);
  }

  function atualizarAgente(a, dt) {
    if (a.kind === 'civil') {
      // freia se houver alguém logo à frente
      const fx = Math.cos(a.ang), fy = Math.sin(a.ang);
      let bloq = false;
      const checar = (ox, oy) => { const dx = ox - a.px, dy = oy - a.py, d = Math.hypot(dx, dy); if (d < 80 && d > 1 && (dx * fx + dy * fy) / d > 0.75) bloq = true; };
      checar(G.car.x, G.car.y);
      for (const o of traffic) if (o !== a) checar(o.px, o.py);
      a.mul += ((bloq ? 0 : 1) - a.mul) * Math.min(1, dt * 6);
    }
    a.t += (a.speed * a.mul * dt) / (BS * T);
    while (a.t >= 1) {
      a.t -= 1;
      const pi = a.fi, pj = a.fj;
      a.fi = a.ti; a.fj = a.tj;
      let ops = dirsValidas(a.fi, a.fj).filter(([dx, dy]) => !(a.fi + dx === pi && a.fj + dy === pj));
      if (ops.length === 0) ops = dirsValidas(a.fi, a.fj);
      let d;
      if (a.kind === 'cop') {
        // a viatura escolhe a rua que mais a aproxima do jogador
        d = ops.reduce((best, o) => {
          const n = node(a.fi + o[0], a.fj + o[1]);
          const dist = Math.hypot(n.x - G.car.x, n.y - G.car.y);
          return dist < best.dist ? { o, dist } : best;
        }, { o: ops[0], dist: Infinity }).o;
      } else {
        const reto = ops.find(([dx, dy]) => dx === a.fi - pi && dy === a.fj - pj);
        d = (reto && Math.random() < 0.55) ? reto : ops[Math.floor(Math.random() * ops.length)];
      }
      a.ti = a.fi + d[0]; a.tj = a.fj + d[1];
    }
    posAgente(a, Math.min(1, dt * 10));
  }

  function colisoesAgentes() {
    const c = G.car;
    const todos = traffic.concat(G.cops);
    for (const a of todos) {
      const dx = c.x - a.px, dy = c.y - a.py, d = Math.hypot(dx, dy);
      if (a.kind === 'cop' && d < 50 && c.invul <= 0) { pegoPelaPolicia(a); continue; }
      if (d < 38 && d > 0.01) {
        const nx = dx / d, ny = dy / d;
        const tx = c.x + nx * (38 - d), ty = c.y + ny * (38 - d);
        if (!solido(tx, ty, CAR.r)) { c.x = tx; c.y = ty; }
        const vn = c.vx * nx + c.vy * ny;
        if (vn < 0) { c.vx -= 1.6 * vn * nx; c.vy -= 1.6 * vn * ny; impacto(-vn); }
      }
    }
  }

  function pegoPelaPolicia(cop) {
    G.tempo = Math.max(0, G.tempo - PEN_POLICIA);
    G.car.invul = 2.5;
    G.car.vx *= -0.5; G.car.vy *= -0.5;
    cam.shake = 18;
    Som.batida(1); Som.sirene();
    toast(`ABORDADO! −${PEN_POLICIA}s`);
    flash('blue');
    // a viatura reaparece longe
    const novo = novoAgente('cop', G.car);
    Object.assign(cop, novo);
  }

  function spawnViatura() {
    G.cops.push(novoAgente('cop', G.car));
    Som.sirene();
  }

  // =====================================================================
  // 5. RENDERIZAÇÃO
  // =====================================================================
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const mini = $('minimap'), mctx = mini.getContext('2d');
  let W = 0, H = 0, DPR = 1, vignette = null;
  const glowCache = {};

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
    vignette = document.createElement('canvas');
    vignette.width = 256; vignette.height = 256;
    const v = vignette.getContext('2d');
    const g = v.createRadialGradient(128, 128, 60, 128, 128, 190);
    g.addColorStop(0, 'rgba(5,3,15,0)'); g.addColorStop(1, 'rgba(5,3,15,0.78)');
    v.fillStyle = g; v.fillRect(0, 0, 256, 256);
  }
  const baseZoom = () => Math.max(0.55, Math.min(1.1, Math.min(W, H) / 820));

  function glow(color, r) {
    const key = color + r;
    if (glowCache[key]) return glowCache[key];
    const c = document.createElement('canvas'); c.width = c.height = r * 2;
    const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, hexA(color, 0.9)); gr.addColorStop(0.25, hexA(color, 0.35)); gr.addColorStop(1, hexA(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return (glowCache[key] = c);
  }
  let coneSprite = null;
  function cone() {
    if (coneSprite) return coneSprite;
    const c = document.createElement('canvas'); c.width = 300; c.height = 180;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 300, 0);
    gr.addColorStop(0, 'rgba(255,240,200,0.45)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 80); g.lineTo(300, 0); g.lineTo(300, 180); g.lineTo(0, 100); g.closePath(); g.fill();
    return (coneSprite = c);
  }

  function rrect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawCar(x, y, ang, body, opts = {}) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const L = 46, Wd = 24;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(-L / 2 + 4, -Wd / 2 + 5, L, Wd, 6); ctx.fill();
    ctx.fillStyle = body; rrect(-L / 2, -Wd / 2, L, Wd, 6); ctx.fill();
    if (opts.cop) { ctx.fillStyle = '#f4f4f8'; ctx.fillRect(-8, -Wd / 2, 16, Wd); }
    ctx.fillStyle = 'rgba(8,10,25,0.9)'; rrect(-9, -Wd / 2 + 3, 24, Wd - 6, 4); ctx.fill();
    ctx.fillStyle = opts.cop ? '#111' : 'rgba(255,255,255,0.18)'; rrect(-6, -Wd / 2 + 4, 13, Wd - 8, 3); ctx.fill();
    ctx.fillStyle = '#fff6cf'; ctx.fillRect(L / 2 - 4, -Wd / 2 + 3, 3, 5); ctx.fillRect(L / 2 - 4, Wd / 2 - 8, 3, 5);
    ctx.fillStyle = '#ff2040'; ctx.fillRect(-L / 2, -Wd / 2 + 3, 3, 5); ctx.fillRect(-L / 2, Wd / 2 - 8, 3, 5);
    if (opts.cop) {
      const on = Math.floor(performance.now() / 160) % 2;
      ctx.fillStyle = on ? '#ff1e3c' : '#2a5bff'; ctx.fillRect(-3, -Wd / 2 + 2, 6, Wd / 2 - 2);
      ctx.fillStyle = on ? '#2a5bff' : '#ff1e3c'; ctx.fillRect(-3, 0, 6, Wd / 2 - 2);
    }
    if (opts.player) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-L / 2 + 4, 0); ctx.lineTo(-12, 0); ctx.stroke(); }
    ctx.restore();
  }

  function drawBuilding(b) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const ox = (cx - cam.x) * b.h3, oy = (cy - cam.y) * b.h3;
    const B = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
    const R = B.map(([x, y]) => [x + ox, y + oy]);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      ctx.fillStyle = k % 2 ? b.wallB : b.wallA;
      ctx.beginPath(); ctx.moveTo(B[k][0], B[k][1]); ctx.lineTo(B[k2][0], B[k2][1]); ctx.lineTo(R[k2][0], R[k2][1]); ctx.lineTo(R[k][0], R[k][1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = b.win; ctx.lineWidth = 3; ctx.setLineDash([5, 8]);
      ctx.beginPath();
      for (const t of [0.3, 0.62]) {
        ctx.moveTo(B[k][0] + (R[k][0] - B[k][0]) * t, B[k][1] + (R[k][1] - B[k][1]) * t);
        ctx.lineTo(B[k2][0] + (R[k2][0] - B[k2][0]) * t, B[k2][1] + (R[k2][1] - B[k2][1]) * t);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }
    const rx = b.x + ox, ry = b.y + oy;
    ctx.fillStyle = b.roof; ctx.fillRect(rx, ry, b.w, b.h);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (const [dx, dy, dw, dh] of b.details) ctx.fillRect(rx + dx, ry + dy, dw, dh);
    ctx.strokeStyle = b.neon; ctx.lineWidth = 3; ctx.strokeRect(rx + 4, ry + 4, b.w - 8, b.h - 8);
    if (b.sign) {
      ctx.save();
      ctx.font = `700 ${b.sign.length > 16 ? 24 : 30}px Rajdhani, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = b.neon; ctx.shadowBlur = 16; ctx.fillStyle = b.neon;
      const palavras = b.sign.split(' · ')[0].split(' ');
      const linhas = palavras.length > 2 ? [palavras.slice(0, Math.ceil(palavras.length / 2)).join(' '), palavras.slice(Math.ceil(palavras.length / 2)).join(' ')] : [palavras.join(' ')];
      linhas.forEach((l, i) => ctx.fillText(l, rx + b.w / 2, ry + b.h / 2 + (i - (linhas.length - 1) / 2) * 30));
      ctx.restore();
    }
  }

  function drawPalm(p) {
    const ox = (p.x - cam.x) * 0.08, oy = (p.y - cam.y) * 0.08;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(p.x + 6, p.y + 6, p.r * 0.7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5a3d2b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + ox, p.y + oy); ctx.stroke();
    ctx.save(); ctx.translate(p.x + ox, p.y + oy); ctx.rotate(p.rot);
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = k % 2 ? '#1f8f5a' : '#2bd17e';
      ctx.beginPath(); ctx.ellipse(p.r * 0.55, 0, p.r * 0.6, p.r * 0.2, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function render(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#05040c'; ctx.fillRect(0, 0, W, H);
    if (!G) return;

    if (R3) {
      const alvo = alvoAtual();
      R3.frame({
        G, traffic, particles, skids, now, dt: lastDt, shake: cam.shake, alvo, alvoNode: node(alvo.i, alvo.j),
        corAlvo: G.fuga ? '#00f0ff' : FASES[G.fase].cor,
        mostrarAlvo: (G.estado !== 'transition' && G.estado !== 'cutscene') || !!(G.cine && !G.cine.player),
      });
      renderMinimap(now);
      return;
    }

    const sx = (Math.random() - 0.5) * cam.shake, sy = (Math.random() - 0.5) * cam.shake;
    const z = cam.zoom;
    ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 - cam.x * z + sx), DPR * (H / 2 - cam.y * z + sy));
    const vx0 = cam.x - W / 2 / z - 200, vx1 = cam.x + W / 2 / z + 200, vy0 = cam.y - H / 2 / z - 200, vy1 = cam.y + H / 2 / z + 200;
    const vis = (x, y, w, h) => x + w > vx0 && x < vx1 && y + h > vy0 && y < vy1;

    // asfalto
    ctx.fillStyle = '#16141f'; ctx.fillRect(Math.max(0, vx0), Math.max(0, vy0), Math.min(WORLD_W, vx1) - Math.max(0, vx0), Math.min(WORLD_H, vy1) - Math.max(0, vy0));
    // areia e mar
    if (vx1 > SAND_X) {
      ctx.fillStyle = '#2c2235'; ctx.fillRect(SAND_X, 0, WATER_X - SAND_X, WORLD_H);
      ctx.fillStyle = '#04163a'; ctx.fillRect(WATER_X, 0, WORLD_W - WATER_X + 400, WORLD_H);
      ctx.strokeStyle = 'rgba(0,240,255,0.18)'; ctx.lineWidth = 2;
      const tt = now / 1000;
      for (let y = Math.max(0, Math.floor(vy0 / 60) * 60); y < Math.min(WORLD_H, vy1); y += 60) {
        ctx.beginPath();
        for (let x = WATER_X; x < WORLD_W + 400; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.02 + tt * 1.5 + y) * 6);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4; ctx.beginPath();
      for (let y = 0; y < WORLD_H; y += 30) ctx.lineTo(WATER_X + Math.sin(y * 0.03 + tt * 2) * 8, y);
      ctx.stroke();
      for (const p of piers) {
        ctx.fillStyle = '#3d2c22'; ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
        for (let x = p.x; x < p.x + p.w; x += 18) { ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, p.y + p.h); ctx.stroke(); }
      }
      for (const b of boats) {
        ctx.save(); ctx.translate(b.x, b.y + Math.sin(now / 600 + b.x) * 3); ctx.rotate(b.a);
        ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 22, 0, 0, 7); ctx.fill();
        ctx.fillStyle = b.c; ctx.fillRect(-30, -10, 40, 20);
        ctx.restore();
      }
    }
    // faixas das ruas
    ctx.strokeStyle = 'rgba(255,210,63,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([26, 26]);
    ctx.beginPath();
    for (let j = 0; j < NJ; j++) { const y = j * BS * T + T / 2; if (y > vy0 && y < vy1) { ctx.moveTo(Math.max(0, vx0), y); ctx.lineTo(Math.min(SAND_X - T, vx1), y); } }
    for (let i = 0; i < NI; i++) { const x = i * BS * T + T / 2; if (x > vx0 && x < vx1) { ctx.moveTo(x, Math.max(0, vy0)); ctx.lineTo(x, Math.min(WORLD_H, vy1)); } }
    ctx.stroke(); ctx.setLineDash([]);

    // calçadas, praças e base dos prédios
    for (const b of blocks) {
      if (!vis(b.x, b.y, b.w, b.h)) continue;
      ctx.fillStyle = b.park ? '#0c2418' : '#272436'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.park ? 'rgba(57,255,136,0.25)' : 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      if (b.park) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h / 2); ctx.lineTo(b.x + b.w, b.y + b.h / 2); ctx.moveTo(b.x + b.w / 2, b.y); ctx.lineTo(b.x + b.w / 2, b.y + b.h); ctx.stroke();
      }
    }
    // marcas de pneu
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 5; ctx.beginPath();
    for (const s of skids) if (vis(s[0], s[1], 1, 1)) { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }
    ctx.stroke();

    // marcador da missão (no chão)
    const alvo = alvoAtual(); const an = node(alvo.i, alvo.j);
    const pulse = (Math.sin(now / 250) + 1) / 2;
    const corAlvo = G.fuga ? '#00f0ff' : FASES[G.fase].cor;
    if (G.estado !== 'transition') {
      ctx.fillStyle = hexA(corAlvo, 0.18 + pulse * 0.12); ctx.beginPath(); ctx.arc(an.x, an.y, 62, 0, 7); ctx.fill();
      ctx.strokeStyle = corAlvo; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -now / 30;
      ctx.beginPath(); ctx.arc(an.x, an.y, 62 + pulse * 8, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }

    // carros
    for (const a of traffic) if (vis(a.px - 30, a.py - 30, 60, 60)) drawCar(a.px, a.py, a.ang, a.color);
    for (const a of G.cops) if (vis(a.px - 30, a.py - 30, 60, 60)) drawCar(a.px, a.py, a.ang, '#15151c', { cop: true });
    const c = G.car;
    if (!(c.invul > 0 && Math.floor(now / 100) % 2)) drawCar(c.x, c.y, c.ang, '#ff2bd6', { player: true });

    // prédios (pseudo-3D) e palmeiras
    for (const b of blocks) {
      if (!vis(b.x - 300, b.y - 300, b.w + 600, b.h + 600)) continue;
      for (const bd of b.buildings) drawBuilding(bd);
      for (const p of b.palms) drawPalm(p);
    }

    // ---- luzes (modo aditivo) ----
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
      const n = node(i, j); if (!vis(n.x - 100, n.y - 100, 200, 200)) continue;
      const gimg = glow((i + j) % 3 === 0 ? '#ff2bd6' : (i + j) % 3 === 1 ? '#ff9f1c' : '#00f0ff', 130);
      ctx.globalAlpha = 0.35; ctx.drawImage(gimg, n.x - T / 2 - 130 + 10, n.y - T / 2 - 130 + 10);
    }
    ctx.globalAlpha = 1;
    // faróis do jogador
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang); ctx.drawImage(cone(), 20, -90); ctx.restore();
    for (const a of traffic) if (vis(a.px - 60, a.py - 60, 120, 120)) {
      ctx.save(); ctx.translate(a.px, a.py); ctx.rotate(a.ang); ctx.globalAlpha = 0.5; ctx.drawImage(cone(), 20, -45, 150, 90); ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const a of G.cops) {
      const on = Math.floor(now / 160) % 2;
      ctx.drawImage(glow(on ? '#ff1e3c' : '#2a5bff', 90), a.px - 90, a.py - 90);
    }
    if (G.estado !== 'transition') { const gg = glow(corAlvo, 160); ctx.globalAlpha = 0.5 + pulse * 0.4; ctx.drawImage(gg, an.x - 160, an.y - 160); ctx.globalAlpha = 1; }
    // partículas
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.smoke) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (2 - p.life / p.max), 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
      else { ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // rótulo flutuante sobre o alvo
    if (G.estado !== 'transition') {
      ctx.save(); ctx.font = '700 26px Rajdhani, sans-serif'; ctx.textAlign = 'center';
      const ly = an.y - 90 - pulse * 10;
      const txt = '▼ ' + alvo.nome.toUpperCase();
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(txt, an.x, ly);
      ctx.fillStyle = corAlvo; ctx.fillText(txt, an.x, ly); ctx.restore();
    }

    // ---- espaço de tela ----
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(vignette, 0, 0, W, H);
    // seta indicando o alvo fora da tela
    if (G.estado === 'play') {
      const sxA = (an.x - cam.x) * z + W / 2, syA = (an.y - cam.y) * z + H / 2;
      if (sxA < 30 || sxA > W - 30 || syA < 30 || syA > H - 30) {
        const ang = Math.atan2(syA - H / 2, sxA - W / 2);
        const m = 70, rx = Math.min(W / 2 - m, Math.abs(Math.cos(ang)) > 1e-3 ? (W / 2 - m) : 1e9), ry = H / 2 - m;
        const t = Math.min(rx / Math.abs(Math.cos(ang) || 1e-6), ry / Math.abs(Math.sin(ang) || 1e-6));
        const ax = W / 2 + Math.cos(ang) * t, ay = H / 2 + Math.sin(ang) * t;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = corAlvo; ctx.shadowColor = corAlvo; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -14); ctx.lineTo(-5, 0); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill();
        ctx.restore();
        const dist = Math.round(Math.hypot(an.x - c.x, an.y - c.y) / 10);
        ctx.font = '700 15px "Share Tech Mono", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.fillText(dist + ' m', ax - Math.cos(ang) * 34, ay - Math.sin(ang) * 34 + 5);
      }
    }
    renderMinimap(now);
  }

  // ---------- minimapa ----------
  let miniBg = null;
  const MS = () => mini.width / WORLD_W;
  function prepararMinimapa() {
    miniBg = document.createElement('canvas'); miniBg.width = mini.width; miniBg.height = mini.height;
    const m = miniBg.getContext('2d'), s = mini.width / WORLD_W, sy = mini.height / WORLD_H;
    m.fillStyle = '#2a2740'; m.fillRect(0, 0, mini.width, mini.height);
    m.fillStyle = '#3a2d42'; m.fillRect(SAND_X * s, 0, (WATER_X - SAND_X) * s, mini.height);
    m.fillStyle = '#0a2a5a'; m.fillRect(WATER_X * s, 0, mini.width, mini.height);
    m.fillStyle = '#5a4a3a'; for (const p of piers) m.fillRect(p.x * s, p.y * sy, p.w * s, p.h * sy);
    for (const b of blocks) {
      m.fillStyle = b.park ? '#164a2e' : (b.landmark ? '#5a3a7a' : '#121020');
      m.fillRect(b.x * s, b.y * sy, b.w * s, b.h * sy);
    }
  }
  function renderMinimap(now) {
    if (!miniBg) prepararMinimapa();
    const s = MS(), sy = mini.height / WORLD_H;
    mctx.drawImage(miniBg, 0, 0);
    const c = G.car, alvo = alvoAtual(), an = node(alvo.i, alvo.j);
    const cor = G.fuga ? '#00f0ff' : FASES[G.fase].cor;
    // GPS: caminho pelas ruas até o alvo (horizontal e depois vertical)
    const pi = Math.max(0, Math.min(NI - 1, Math.round((c.x - T / 2) / (BS * T))));
    const pj = Math.max(0, Math.min(NJ - 1, Math.round((c.y - T / 2) / (BS * T))));
    const p1 = node(pi, pj), p2 = node(alvo.i, pj);
    mctx.strokeStyle = cor; mctx.lineWidth = 3; mctx.setLineDash([5, 4]); mctx.lineDashOffset = -now / 60;
    mctx.beginPath(); mctx.moveTo(c.x * s, c.y * sy); mctx.lineTo(p1.x * s, p1.y * sy); mctx.lineTo(p2.x * s, p2.y * sy); mctx.lineTo(an.x * s, an.y * sy); mctx.stroke();
    mctx.setLineDash([]);
    // alvo
    const blink = Math.floor(now / 300) % 2;
    mctx.fillStyle = cor; mctx.beginPath(); mctx.arc(an.x * s, an.y * sy, blink ? 6 : 4, 0, 7); mctx.fill();
    // viaturas
    for (const a of G.cops) { mctx.fillStyle = blink ? '#ff1e3c' : '#2a5bff'; mctx.beginPath(); mctx.arc(a.px * s, a.py * sy, 3.5, 0, 7); mctx.fill(); }
    // jogador
    mctx.save(); mctx.translate(c.x * s, c.y * sy); mctx.rotate(c.ang);
    mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(7, 0); mctx.lineTo(-5, -5); mctx.lineTo(-5, 5); mctx.closePath(); mctx.fill();
    mctx.restore();
  }

  // =====================================================================
  // 6. PAINEL DA QUESTÃO (a "trava" de cada missão)
  // =====================================================================
  const panelWrap = $('panel-wrap'), panel = $('panel');
  const fmt = (n) => Number(n).toLocaleString('pt-BR');

  function gridSVG(g) {
    const cell = 52, pad = 34, w = g.w * cell + pad * 2, h = g.h * cell + pad * 2;
    const X = (x) => pad + x * cell, Y = (y) => pad + (g.h - y) * cell;
    let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="Rajdhani, sans-serif" font-weight="700">`;
    for (let x = 0; x < g.w; x++) for (let y = 0; y < g.h; y++) s += `<rect x="${X(x) + 7}" y="${Y(y + 1) + 7}" width="${cell - 14}" height="${cell - 14}" rx="4" fill="#2a2440"/>`;
    for (let x = 0; x <= g.w; x++) s += `<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(g.h)}" stroke="#00f0ff" stroke-opacity="0.55" stroke-width="3"/>`;
    for (let y = 0; y <= g.h; y++) s += `<line x1="${X(0)}" y1="${Y(y)}" x2="${X(g.w)}" y2="${Y(y)}" stroke="#00f0ff" stroke-opacity="0.55" stroke-width="3"/>`;
    for (const [x, y] of g.blocked || []) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="13" fill="#ff3355"/><text x="${X(x)}" y="${Y(y) + 6}" text-anchor="middle" font-size="18" fill="#fff">✖</text>`;
    for (const [x, y] of g.via || []) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="13" fill="#ffd23f"/><text x="${X(x)}" y="${Y(y) + 6}" text-anchor="middle" font-size="18" fill="#221">★</text>`;
    s += `<circle cx="${X(0)}" cy="${Y(0)}" r="15" fill="#39ff88"/><text x="${X(0)}" y="${Y(0) + 6}" text-anchor="middle" font-size="18" fill="#022">A</text>`;
    s += `<circle cx="${X(g.w)}" cy="${Y(g.h)}" r="15" fill="#ff2bd6"/><text x="${X(g.w)}" y="${Y(g.h) + 6}" text-anchor="middle" font-size="18" fill="#fff">B</text>`;
    s += `<text x="${X(g.w) + 4}" y="${Y(0) + 26}" font-size="13" fill="#9d93c4" text-anchor="end">LESTE →</text>`;
    s += `<text x="${X(0) - 22}" y="${Y(g.h) - 12}" font-size="13" fill="#9d93c4">↑ NORTE</text>`;
    return s + '</svg>';
  }

  function abrirMissao() {
    G.estado = 'question';
    keys.clear(); soltarToque();
    G.car.vx = 0; G.car.vy = 0;
    Som.motor(0, false); Som.abafar(true);
    if (!G.q || G.respondida) { G.q = sortearQuestao(G.fase); G.dicaUsada = false; G.respondida = false; }
    const f = FASES[G.fase];
    document.documentElement.style.setProperty('--accent', f.cor);
    panelWrap.classList.remove('hidden');
    montarQuestao();
  }

  function montarQuestao() {
    const f = FASES[G.fase], q = G.q, spot = alvoAtual();
    panel.innerHTML = `
      <div class="p-device"><span><span class="led"></span>${f.device}</span><span>MISSÃO ${G.fase + 1}/5 · ${f.nivel.toUpperCase()}</span></div>
      <div class="p-local">${spot.nome}</div>
      <div class="p-meta">TRAVA ${G.hitsFase + 1} DE ${f.need} · ACERTOS TOTAIS ${G.total}/${TOTAL_ACERTOS}</div>
      <div class="p-enun">${q.enunciado}</div>
      ${q.grid ? `<div class="p-grid">${gridSVG(q.grid)}</div>` : ''}
      <div id="p-hint-slot">${G.dicaUsada ? `<div class="p-hint">💡 ${q.resolucao[0]}</div>` : ''}</div>
      <div class="p-row" id="p-row">
        <div class="p-input-area">
          <input id="p-input" class="p-display" inputmode="${TOQUE ? 'none' : 'numeric'}" ${TOQUE ? 'readonly' : ''} autocomplete="off" spellcheck="false" placeholder="?" maxlength="12">
          <div class="keypad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button class="key" data-k="${d}">${d}</button>`).join('')}
            <button class="key del" data-k="del">⌫</button><button class="key" data-k="0">0</button><button class="key ok" data-k="ok">OK</button>
          </div>
        </div>
        <div class="p-side">
          <button class="btn btn-small" id="p-dica" ${G.dicaUsada ? 'disabled' : ''}>💡 DICA (−${PEN_DICA}s)</button>
          <button class="btn btn-small" id="p-sair">SAIR DA MISSÃO</button>
        </div>
      </div>
      <div class="p-feedback" id="p-feedback"></div>`;
    const inp = $('p-input');
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); Som.tick(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); responder(); } e.stopPropagation(); });
    panel.querySelectorAll('.key').forEach((b) => b.addEventListener('click', () => {
      Som.click();
      const k = b.dataset.k;
      if (k === 'ok') return responder();
      if (k === 'del') inp.value = inp.value.slice(0, -1);
      else if (inp.value.length < 12) inp.value += k;
      if (!TOQUE) inp.focus();
    }));
    $('p-dica').addEventListener('click', usarDica);
    $('p-sair').addEventListener('click', fecharPainel);
    if (!TOQUE) setTimeout(() => inp.focus(), 50);
  }

  function usarDica() {
    if (G.dicaUsada) return;
    G.dicaUsada = true; G.dicas++;
    G.tempo = Math.max(0, G.tempo - PEN_DICA);
    Som.dica(); toast(`DICA −${PEN_DICA}s`, '#ffd23f');
    $('p-hint-slot').innerHTML = `<div class="p-hint">💡 ${G.q.resolucao[0]}</div>`;
    $('p-dica').disabled = true;
    $('p-input').focus();
  }

  function fecharPainel() {
    panelWrap.classList.add('hidden');
    Som.abafar(false);
    if (G.estado === 'question') { G.estado = 'play'; G.spotCooldown = true; }
  }

  function resolucaoHTML(q) {
    return `<div class="resol"><h4>RESOLUÇÃO · ${q.conteudo.toUpperCase()}</h4><ol>${q.resolucao.map((p) => `<li>${p}</li>`).join('')}</ol></div>`;
  }

  function responder() {
    if (G.estado !== 'question' || G.respondida) return;
    const inp = $('p-input');
    const valor = inp.value.replace(/\D/g, '');
    if (!valor) { panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake'); return; }
    G.respondida = true;
    const q = G.q;
    $('p-row').classList.add('hidden');
    const fb = $('p-feedback');
    if (Number(valor) === q.resposta) {
      Som.acerto();
      // força bruta de verdade: o jogo enumera os casos para conferir a resposta
      const t0 = performance.now();
      const bruto = q.brute();
      const ms = Math.max(1, Math.round(performance.now() - t0));
      fb.innerHTML = `
        <div class="crack" id="crack">${'0'.repeat(String(q.resposta).length)}</div>
        <div class="status ok" id="st" style="visibility:hidden">✔ ACESSO LIBERADO</div>
        <div class="brute" id="bf" style="visibility:hidden">verificação por força bruta: ${fmt(bruto)} casos enumerados em ${ms} ms ${bruto === q.resposta ? '✔' : '✖'}</div>
        <div id="rs" style="display:none">${resolucaoHTML(q)}<br><button class="btn btn-primary btn-block" id="p-next">CONTINUAR ▶</button></div>`;
      animarQuebra(String(q.resposta), () => {
        if (!$('st')) return;
        $('st').style.visibility = 'visible'; $('bf').style.visibility = 'visible'; $('rs').style.display = 'block';
        const nx = $('p-next'); nx.focus(); nx.addEventListener('click', confirmarAcerto);
        confete();
      });
    } else {
      G.erros++;
      Som.erro(); flash('red'); cam.shake = 10;
      panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
      Som.setTensao(G.erros);
      const preso = G.erros >= MAX_ERROS;
      if (!preso) spawnViatura();
      atualizarHUD(true);
      fb.innerHTML = `
        <div class="crack bad">${valor}</div>
        <div class="status bad">✖ CÓDIGO INCORRETO · ALARME DISPARADO</div>
        <div class="brute">${preso ? 'Nível de procurado máximo — a cidade inteira está atrás de você.' : `+1 estrela · uma viatura saiu atrás de você! · resposta correta: <b>${fmt(q.resposta)}</b>`}</div>
        ${resolucaoHTML(q)}<br>
        <button class="btn btn-primary btn-block" id="p-next">${preso ? 'ENCARAR A POLÍCIA ▶' : 'PRÓXIMA TRAVA (MESMO NÍVEL) ▶'}</button>`;
      const nx = $('p-next'); nx.focus();
      nx.addEventListener('click', () => {
        if (preso) { fecharPainel(); fimDeJogo('preso'); return; }
        G.q = sortearQuestao(G.fase); G.dicaUsada = false; G.respondida = false;
        montarQuestao();
      });
    }
  }

  function animarQuebra(alvo, done) {
    const el = $('crack'), dur = 1100, t0 = performance.now();
    const passo = () => {
      if (!el.isConnected) return;
      const p = Math.min(1, (performance.now() - t0) / dur);
      const travados = Math.floor(p * alvo.length);
      el.textContent = alvo.split('').map((ch, i) => (i < travados ? ch : Math.floor(Math.random() * 10))).join('');
      Som.tick();
      if (p < 1) setTimeout(passo, 45); else { el.textContent = fmt(alvo); done(); }
    };
    passo();
  }

  function confete() {
    const c = G.car;
    for (let i = 0; i < 40; i++) particles.push({ x: c.x, y: c.y, vx: rnd2(-400, 400), vy: rnd2(-400, 400), life: 1.2, max: 1.2, color: NEONS[i % NEONS.length], size: 6 });
  }

  function confirmarAcerto() {
    if (G.estado !== 'question') return;
    panelWrap.classList.add('hidden');
    Som.abafar(false);
    G.hitsFase++; G.total++;
    G.q = null; G.respondida = false;
    G.estado = 'play';
    G.spotCooldown = true;
    atualizarHUD(true);
    const f = FASES[G.fase];
    if (G.hitsFase >= f.need) faseConcluida();
    else {
      const prox = f.spots[G.hitsFase];
      telefone('Madame Zero', `Boa, Ás! Falta${f.need - G.hitsFase > 1 ? 'm' : ''} ${f.need - G.hitsFase} trava${f.need - G.hitsFase > 1 ? 's' : ''} nessa missão. Próximo destino: ${prox.nome}.`);
    }
  }

  // =====================================================================
  // 7. TELAS, HUD, MENSAGENS E FLUXO
  // =====================================================================
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  async function banner(top, main, sub, cor, ms = 2300) {
    const b = $('banner');
    $('banner-top').textContent = top; $('banner-main').textContent = main; $('banner-sub').textContent = sub || '';
    $('banner-main').style.color = cor || 'var(--gold)';
    $('banner-main').style.textShadow = `0 0 22px ${cor || 'var(--gold)'}, 0 4px 0 #000`;
    b.classList.remove('hidden', 'out'); void b.offsetWidth;
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    await espera(ms);
    b.classList.add('out');
    await espera(380);
    b.classList.add('hidden');
  }

  let phoneTimer = null, typeTimer = null;
  function telefone(de, texto, ms = 8000) {
    const p = $('phone');
    $('phone-from').textContent = de;
    $('phone-avatar').textContent = de.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    p.classList.remove('hidden'); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
    const el = $('phone-text'); el.textContent = '';
    clearInterval(typeTimer); clearTimeout(phoneTimer);
    let i = 0;
    typeTimer = setInterval(() => { el.textContent = texto.slice(0, ++i); if (i >= texto.length) clearInterval(typeTimer); }, 18);
    phoneTimer = setTimeout(() => p.classList.add('hidden'), ms + texto.length * 18);
    Som.click();
  }

  function toast(txt, cor) {
    const t = $('toast'); t.textContent = txt; t.style.color = cor || 'var(--red)'; t.style.textShadow = `0 0 14px ${cor || 'var(--red)'}`;
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }
  function flash(tipo) { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = tipo; }

  async function iniciarFase() {
    const meu = token, f = FASES[G.fase];
    G.estado = 'transition';
    document.documentElement.style.setProperty('--accent', f.cor);
    atualizarHUD(true);
    // a câmera sobrevoa o destino enquanto o nome da missão aparece
    const s0 = f.spots[0];
    G.cine = { t0: performance.now(), i: s0.i, j: s0.j };
    await banner(`MISSÃO ${G.fase + 1}/5 · ${f.nivel.toUpperCase()}`, f.nome.toUpperCase(), `${f.need} trava${f.need > 1 ? 's' : ''} para abrir`, f.cor, 2800);
    if (meu !== token) return;
    G.cine = null;
    if (R3) R3.resetCamera(G);
    G.estado = 'play';
    telefone('Madame Zero', f.intro);
  }

  async function faseConcluida() {
    const meu = token, f = FASES[G.fase];
    G.estado = 'transition';
    Som.fase(); flash('gold');
    G.car.vx = 0; G.car.vy = 0;
    G.cine = { t0: performance.now(), player: true };
    await banner(`MISSÃO ${G.fase + 1}/5`, 'MISSÃO CONCLUÍDA', `${f.nome} · ${G.total}/${TOTAL_ACERTOS} acertos`, '#ffd23f', 2200);
    if (meu !== token) return;
    G.cine = null;
    if (G.fase === FASES.length - 1) return iniciarFuga();
    G.fase++; G.hitsFase = 0;
    iniciarFase();
  }

  async function iniciarFuga() {
    const meu = token;
    G.fuga = true;
    document.documentElement.style.setProperty('--accent', '#00f0ff');
    Som.setTensao(4); Som.sirene();
    atualizarHUD(true);
    G.cine = { t0: performance.now(), i: FUGA.i, j: FUGA.j };
    await banner('12/12 ACERTOS', 'O COFRE ABRIU!', 'Fuja até a Marina antes que o tempo acabe', '#00f0ff', 2800);
    if (meu !== token) return;
    G.cine = null;
    if (R3) R3.resetCamera(G);
    for (let k = 0; k < 2; k++) { const a = novoAgente('cop', G.car); a.speed = 400; G.cops.push(a); }
    G.estado = 'play';
    telefone('Madame Zero', 'O COFRE ABRIU! A cidade inteira tá atrás de você. Corre pra Marina — a lancha tá com o motor ligado!');
  }

  // ---------- Final: o carro entra no píer, a lancha parte rumo ao sol e sobem os créditos ----------
  const EQUIPE = ['EDUARDO MARCHIORI', 'EIJI HIRAHATA FELIX DE SA', 'LUCAS MATEUS GOMES MARTINS'];
  const PROFESSOR = 'ALIREZA MOHEBI ASHTIANI';
  const DURACAO_FINAL = 34000;
  let finalTimer = null;

  function iniciarCutscene() {
    if (G.estado === 'cutscene' || G.estado === 'end') return;
    G.estado = 'cutscene';
    G.cut = { t0: performance.now() };
    G.car.vx = 0; G.car.vy = 0;
    keys.clear();
    Som.motor(0, false); Som.pneu(0); Som.setTensao(0); Som.fase();
    $('hud').classList.add('hidden'); $('phone').classList.add('hidden'); $('banner').classList.add('hidden');
    const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const linha = (a, b) => `<div class="cr-row"><span>${a}</span><b>${b}</b></div>`;
    $('credits-roll').innerHTML = `
      <div class="cr-title">NEON BAY</div>
      <div class="cr-sub">O ÚLTIMO GOLPE</div>
      <div class="cr-block"><h3>O GOLPE EM NÚMEROS</h3>
        ${linha('Acertos', `${G.total}/${TOTAL_ACERTOS}`)}${linha('Erros', `${G.erros}/${MAX_ERROS}`)}
        ${linha('Dicas usadas', G.dicas)}${linha('Tempo restante', mm(G.tempo))}
        ${linha('Objetos destruídos', G.caos)}${linha('Pontuação', fmt(pontuacao()))}</div>
      <div class="cr-block"><h3>DESENVOLVIMENTO</h3>${EQUIPE.map((n) => `<p>${n}</p>`).join('')}</div>
      <div class="cr-block"><h3>ELENCO</h3>
        ${linha('Ás', 'você')}${linha('Madame Zero', 'a mente do plano')}${linha('Pixel', 'hacker')}
        ${linha('Tonho', 'dono do desmanche')}${linha('Lua e Rex', 'brigados até hoje')}</div>
      <div class="cr-block"><h3>MATEMÁTICA</h3>
        <p>Princípio Fundamental da Contagem</p><p>Permutação simples e com repetição</p>
        <p>Arranjo simples · Combinação simples</p><p>Problemas com restrições</p>
        <p class="cr-note">60 questões, todas conferidas por força bruta</p></div>
      <div class="cr-block"><h3>TECNOLOGIA</h3><p>JavaScript · Three.js · Web Audio API</p><p>Trilha sonora gerada por código</p></div>
      <div class="cr-block"><h3>DISCIPLINA</h3><p>Matemática Discreta</p><p>Ciência de Dados e Inteligência Artificial · UTFPR</p></div>
      <div class="cr-block"><h3>PROFESSOR</h3><p>${PROFESSOR}</p></div>
      <div class="cr-block"><h3>AGRADECIMENTOS ESPECIAIS</h3><p>Aos 4 960 PINs com pelo menos um algarismo repetido</p><p>Aos 20 160 anagramas de DINHEIRO</p><p>E a você, por jogar.</p></div>
      <div class="cr-end">FIM?</div>`;
    const cr = $('credits');
    cr.classList.remove('hidden');
    const roll = $('credits-roll');
    roll.style.animation = 'none'; void roll.offsetWidth; roll.style.animation = '';
    clearTimeout(finalTimer);
    finalTimer = setTimeout(terminarCutscene, DURACAO_FINAL);
    setTimeout(() => { if (G.estado === 'cutscene') { Som.turbo(); Som.buzina(); } }, 3600); // a lancha parte
  }

  function terminarCutscene() {
    if (!G || G.estado !== 'cutscene') return;
    clearTimeout(finalTimer);
    $('credits').classList.add('hidden');
    fimDeJogo('vitoria');
  }
  $('credits').addEventListener('click', terminarCutscene);

  function pontuacao() {
    return Math.max(0, G.total * 1000 + Math.round(G.tempo) * 5 - G.erros * 250 - G.dicas * 150);
  }
  function lerRecorde() { try { return Number(localStorage.getItem('neonbay-recorde')) || 0; } catch (e) { return 0; } }
  function salvarRecorde(v) { try { localStorage.setItem('neonbay-recorde', String(v)); } catch (e) { /* sem storage */ } }

  function fimDeJogo(tipo) {
    if (G.estado === 'end') return;
    G.estado = 'end';
    token++;
    panelWrap.classList.add('hidden'); $('phone').classList.add('hidden'); $('banner').classList.add('hidden');
    Som.motor(0, false); Som.abafar(false);
    const vit = tipo === 'vitoria';
    const score = pontuacao();
    const rec = lerRecorde();
    const novoRec = vit && score > rec;
    if (novoRec) salvarRecorde(score);
    vit ? Som.vitoria() : Som.derrota();
    const t = $('end-title');
    t.className = 'end-title ' + (vit ? 'win' : 'lose');
    t.textContent = vit ? 'VOCÊ ESCAPOU!' : (tipo === 'preso' ? 'PRESO!' : 'TEMPO ESGOTADO');
    $('end-sub').textContent = vit
      ? 'A lancha some no horizonte com o ouro do Banco Central. Neon Bay nunca vai esquecer o nome do Ás.'
      : tipo === 'preso'
        ? 'Cinco estrelas de procurado. As viaturas fecharam todas as ruas — o golpe acabou atrás das grades.'
        : 'Os bloqueios policiais fecharam a cidade. O plano da Madame Zero vai ter que esperar.';
    const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    $('end-stats').innerHTML = `
      <div>Missões concluídas</div><div class="v">${G.fuga ? 5 : G.fase}/5</div>
      <div>Acertos</div><div class="v">${G.total}/${TOTAL_ACERTOS}</div>
      <div>Erros</div><div class="v">${G.erros}/${MAX_ERROS}</div>
      <div>Dicas usadas</div><div class="v">${G.dicas}</div>
      <div>Tempo restante</div><div class="v">${mm(G.tempo)}</div>
      <div>Objetos destruídos</div><div class="v">${G.caos}</div>
      ${vit ? `<div class="score">Pontuação</div><div class="v score">${fmt(score)}${novoRec ? ' ★ NOVO RECORDE' : ''}</div>` : ''}`;
    $('hud').classList.add('hidden');
    $('screen-end').classList.remove('hidden');
  }

  // ---------- HUD ----------
  let hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function atualizarHUD(full) {
    if (!G) return;
    const f = FASES[G.fase];
    const tempo = Math.max(0, G.tempo);
    setText('hud-timer', `${String(Math.floor(tempo / 60)).padStart(2, '0')}:${String(Math.floor(tempo % 60)).padStart(2, '0')}`);
    $('hud-timer').classList.toggle('warn', tempo < 60);
    setText('hud-kmh', String(Math.round(Math.hypot(G.car.vx, G.car.vy) * 0.25)));
    const nw = Math.round(G.nitro * 100) + '%';
    if (hudCache.nitro !== nw) { hudCache.nitro = nw; $('hud-nitro-fill').style.width = nw; }
    if (!full) return;
    hudCache = {};
    setText('hud-fase', G.fuga ? '5' : String(G.fase + 1));
    setText('hud-nivel', G.fuga ? 'FUGA' : f.nivel);
    setText('hud-nome', G.fuga ? 'Fuga!' : f.nome);
    setText('hud-alvo', alvoAtual().nome);
    setText('hud-hits', String(G.total));
    setText('hud-err', String(G.erros));
    setText('hud-dicas', String(G.dicas));
    $('hud-phase-dots').innerHTML = G.fuga ? '' : Array.from({ length: f.need }, (_, i) => `<div class="pdot ${i < G.hitsFase ? 'on' : ''}"></div>`).join('');
    $('hud-stars').innerHTML = Array.from({ length: MAX_ERROS }, (_, i) => `<span class="star ${i < G.erros ? 'on' : ''}">★</span>`).join('');
    const marcos = [1, 3, 5, 8]; // separadores visuais entre fases (1,2,2,3,4)
    $('hud-bar').innerHTML = Array.from({ length: TOTAL_ACERTOS }, (_, i) => `<div class="seg ${i < G.total ? 'on' : ''} ${marcos.includes(i) ? 'sep' : ''}"></div>`).join('');
    $('hud-radio').textContent = '♫ ' + Som.estacao;
  }

  // ---------- laço principal ----------
  let last = performance.now(), lastDt = 0.016;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; lastDt = dt;
    if (G) {
      // celular em pé: o jogo fica parado até girar para a horizontal
      if ((G.estado === 'play' || G.estado === 'question') && !retrato()) {
        G.tempo -= dt;
        if (G.tempo <= 0) { G.tempo = 0; fimDeJogo('tempo'); }
      }
      if (G.estado !== 'play') { Som.pneu(0); Som.sireneProx(G.estado === 'question' ? 0 : Som.sireneAtual * 0.95); }
      if (G.estado === 'play' && !retrato()) {
        atualizarCarro(dt);
        for (const a of traffic) atualizarAgente(a, dt);
        for (const a of G.cops) atualizarAgente(a, dt);
        colisoesAgentes();
        // sons contínuos: pneu cantando e sirene mais alta quanto mais perto a viatura estiver
        Som.pneu(G.car.drift || 0);
        let dMin = Infinity;
        for (const a of G.cops) dMin = Math.min(dMin, Math.hypot(a.px - G.car.x, a.py - G.car.y));
        Som.sireneProx(Math.max(0, 1 - dMin / 1100));
        // chegou ao marcador?
        const alvo = alvoAtual(), an = node(alvo.i, alvo.j);
        const d = Math.hypot(G.car.x - an.x, G.car.y - an.y);
        if (G.spotCooldown && d > 150) G.spotCooldown = false;
        if (d < 70 && !G.spotCooldown && G.estado === 'play') {
          if (G.fuga) iniciarCutscene();
          else abrirMissao();
        }
      } else if (G.estado === 'attract') {
        // menu: câmera passeia pela cidade
        for (const a of traffic) atualizarAgente(a, dt);
        const tt = now / 9000;
        G.car.x = WORLD_W * 0.45 + Math.cos(tt) * 1300; G.car.y = WORLD_H * 0.5 + Math.sin(tt * 1.3) * 1200;
      } else if (G.estado === 'transition' || G.estado === 'cutscene') {
        for (const a of traffic) atualizarAgente(a, dt);
      }
      // câmera com antecipação do movimento
      const c = G.car, sp = Math.hypot(c.vx, c.vy);
      const tx = c.x + c.vx * 0.35, ty = c.y + c.vy * 0.35;
      const k = G.estado === 'attract' ? 1 : Math.min(1, dt * 4);
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
      const zAlvo = baseZoom() * (1 - Math.min(1, sp / CAR.max) * 0.2) * (G.estado === 'attract' ? 0.8 : 1);
      cam.zoom += (zAlvo - cam.zoom) * Math.min(1, dt * 2);
      cam.shake *= Math.pow(0.02, dt);
      for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt; }
      particles = particles.filter((p) => p.life > 0);
      if (G.estado !== 'attract') atualizarHUD(false);
    }
    render(now);
    requestAnimationFrame(loop);
  }

  // ---------- entrada ----------
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!G) return;
    if (G.estado === 'cutscene') { if (['Enter', 'Space', 'Escape'].includes(e.code)) terminarCutscene(); return; }
    if (G.estado === 'question') {
      if (e.code === 'Escape' && !G.respondida) fecharPainel();
      // Enter avança (se o foco já estiver num botão, o próprio navegador clica nele)
      if (e.key === 'Enter' && G.respondida && document.activeElement?.tagName !== 'BUTTON') { const nx = $('p-next'); if (nx) nx.click(); }
      return;
    }
    keys.add(e.code);
    if (e.code === 'KeyR' && G.estado !== 'attract') { Som.trocarEstacao(); $('hud-radio').textContent = '♫ ' + Som.estacao; toast('♫ ' + Som.estacao, '#ff2bd6'); }
    if (e.code === 'KeyM') { const m = Som.alternarMudo(); toast(m ? 'SOM DESLIGADO' : 'SOM LIGADO', '#00f0ff'); }
    if (e.code === 'KeyH' && G.estado === 'play') Som.buzina();
    if (e.code === 'KeyC' && R3) { const m = R3.alternarCamera(); toast(m === 'chase' ? 'CÂMERA: ATRÁS DO CARRO' : 'CÂMERA: DE CIMA', '#00f0ff'); }
    if (e.code === 'KeyG' && R3) { const q = R3.alternarQualidade(); toast(q ? 'GRÁFICOS: ALTO' : 'GRÁFICOS: LEVE', '#00f0ff'); }
    if ((e.code === 'KeyP' || e.code === 'Escape') && G.estado === 'play') pausar();
    else if ((e.code === 'KeyP' || e.code === 'Escape') && G.estado === 'pause') retomar();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); if (G && G.estado === 'play') pausar(); });
  window.addEventListener('resize', () => { resize(); });

  function pausar() { G.estado = 'pause'; Som.motor(0, false); $('screen-pause').classList.remove('hidden'); }
  function retomar() { G.estado = 'play'; keys.clear(); soltarToque(); $('screen-pause').classList.add('hidden'); }

  // ---------- controles de toque ----------
  function ligarToque() {
    document.querySelectorAll('#touch-ui [data-tecla]').forEach((btn) => {
      const code = btn.dataset.tecla;
      const on = (e) => {
        e.preventDefault();
        if (!G || G.estado !== 'play') return;
        keys.add(code); btn.classList.add('on');
        if (code === 'Turbo' && G.nitro > 0.02) Som.turbo();
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
      };
      const off = (e) => { e.preventDefault(); keys.delete(code); btn.classList.remove('on'); };
      btn.addEventListener('pointerdown', on);
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, off));
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    document.querySelectorAll('#touch-ui [data-acao]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!G) return;
        const a = btn.dataset.acao;
        if (a === 'pausa' && G.estado === 'play') pausar();
        if (a === 'camera' && R3) { const m = R3.alternarCamera(); toast(m === 'chase' ? 'CÂMERA: ATRÁS' : 'CÂMERA: DE CIMA', '#00f0ff'); }
        if (a === 'radio') { Som.trocarEstacao(); $('hud-radio').textContent = '♫ ' + Som.estacao; toast('♫ ' + Som.estacao, '#ff2bd6'); }
        if (a === 'mudo') { const m = Som.alternarMudo(); btn.textContent = m ? '🔇' : '🔊'; }
      });
    });
  }
  function soltarToque() { document.querySelectorAll('#touch-ui .on').forEach((b) => b.classList.remove('on')); }
  ligarToque();

  function telaCheia() {
    if (!TOQUE) return;
    try {
      const el = document.documentElement;
      const p = el.requestFullscreen ? el.requestFullscreen() : (el.webkitRequestFullscreen && el.webkitRequestFullscreen());
      if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* ok */ } }).catch(() => {});
    } catch (e) { /* navegador sem tela cheia (ex.: iPhone) */ }
  }

  function comecar() {
    Som.init();
    telaCheia();
    clearTimeout(finalTimer); $('credits').classList.add('hidden');
    $('screen-start').classList.add('hidden');
    $('screen-end').classList.add('hidden');
    $('screen-pause').classList.add('hidden');
    $('hud').classList.remove('hidden');
    panelWrap.classList.add('hidden');
    novoJogo();
    iniciarFase();
  }
  function irMenu() {
    token++;
    $('screen-end').classList.add('hidden'); $('screen-pause').classList.add('hidden');
    $('hud').classList.add('hidden'); $('phone').classList.add('hidden'); $('banner').classList.add('hidden');
    panelWrap.classList.add('hidden');
    Som.motor(0, false);
    novoJogo(); G.estado = 'attract';
    mostrarRecorde();
    $('screen-start').classList.remove('hidden');
  }
  function mostrarRecorde() {
    const r = lerRecorde();
    $('best-score').textContent = r ? `★ RECORDE: ${fmt(r)} pontos` : '';
  }

  $('btn-start').addEventListener('click', comecar);
  $('btn-restart').addEventListener('click', comecar);
  $('btn-menu').addEventListener('click', irMenu);
  $('btn-resume').addEventListener('click', retomar);
  $('btn-quit').addEventListener('click', irMenu);
  $('btn-howto').addEventListener('click', () => $('howto').classList.toggle('hidden'));

  // Modo de teste (abra index.html?debug): permite teletransportar o carro até o alvo
  if (location.search.includes('debug')) {
    window.NEON = {
      get G() { return G; },
      irAoAlvo() { const a = alvoAtual(), n = node(a.i, a.j); G.car.x = n.x; G.car.y = n.y + 40; G.spotCooldown = false; },
      resposta() { return G.q && G.q.resposta; },
      viatura() { spawnViatura(); },
      // pula direto para a missão n (1 a 5), com os acertos das anteriores já contados
      fase(n) {
        if (!G || G.estado === 'attract') { comecar(); }
        token++;
        G.fase = Math.max(0, Math.min(4, n - 1)); G.hitsFase = 0; G.q = null; G.respondida = false; G.fuga = false;
        G.total = FASES.slice(0, G.fase).reduce((s, f) => s + f.need, 0);
        panelWrap.classList.add('hidden');
        iniciarFase();
        return `Missão ${G.fase + 1}: ${FASES[G.fase].nome}`;
      },
      // pula direto para a fuga final (12/12 acertos), com o carro perto da Marina
      fuga() {
        if (!G || G.estado === 'attract') { comecar(); }
        token++;
        G.fase = 4; G.hitsFase = 4; G.total = TOTAL_ACERTOS; G.q = null; G.respondida = false;
        panelWrap.classList.add('hidden');
        const n = node(FUGA.i, FUGA.j - 1); G.car.x = n.x; G.car.y = n.y + 40; G.car.ang = Math.PI / 2; G.car.vx = G.car.vy = 0;
        if (R3) R3.resetCamera(G);
        iniciarFuga();
        return 'Fuga! Dirija até a Marina (ou use NEON.irAoAlvo()).';
      },
      // congela a cutscene final no segundo t (para revisar cada tomada); NEON.congelar() solta
      congelar(t) {
        if (!G || G.estado !== 'cutscene') return 'Rode NEON.final() primeiro.';
        clearTimeout(finalTimer);
        if (t === undefined) { G.cut.t0 = performance.now() - (G.cut.fixo || 0) * 1000; delete G.cut.fixo; finalTimer = setTimeout(terminarCutscene, 15000); return 'Solto.'; }
        G.cut.fixo = t; return `Congelado em ${t}s`;
      },
      // pula direto para a cutscene final
      final() { this.fuga(); setTimeout(() => { this.irAoAlvo(); }, 3200); return 'Rodando o final...'; },
    };
  }

  // ---------- 3D: liga o renderizador Three.js quando ele terminar de carregar ----------
  function ativar3D() {
    if (R3 || location.search.includes('2d') || !window.Render3D) return;
    try {
      window.Render3D.init({
        blocks, piers, boats, WORLD_W, WORLD_H, T, BS, NI, NJ, SAND_X, WATER_X, solido, node,
        onProp(vel) {
          if (!G || G.estado !== 'play') return;
          G.caos++;
          Som.batida(0.25 + Math.min(0.4, vel / 1500));
          G.car.vx *= 0.93; G.car.vy *= 0.93;
          cam.shake = Math.max(cam.shake, 4);
        },
        onQuality() { toast('GRÁFICOS AJUSTADOS (G alterna)', '#00f0ff'); },
      });
      R3 = window.Render3D;
      canvas.style.display = 'none';
      if (G) R3.resetCamera(G);
    } catch (err) {
      console.error('3D indisponível — usando o modo 2D.', err);
      R3 = null;
    }
  }
  window.addEventListener('render3d-ready', ativar3D);

  resize();
  novoJogo(); G.estado = 'attract';
  ativar3D();
  mostrarRecorde();
  requestAnimationFrame(loop);
})();
