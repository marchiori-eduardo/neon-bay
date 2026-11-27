/*
 * render3d.js — renderizador 3D de Neon Bay (Three.js).
 *
 * Toda a lógica do jogo (física, missões, questões, polícia) continua em game.js,
 * que trabalha num plano 2D (x, y em pixels de mundo). Este módulo apenas
 * DESENHA esse mundo em 3D: o plano (x, y) vira o chão (X, Z) e S converte
 * pixels de mundo em unidades 3D.
 *
 * Se este arquivo não carregar (ex.: sem internet para baixar o Three.js),
 * o jogo continua funcionando com o renderizador 2D de game.js.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const S = 1 / 24;                 // 24 px de mundo = 1 unidade 3D
// celular/tablet: começa com gráficos leves (sem bloom, resolução menor, textura menor)
const MOVEL = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || location.search.includes('toque');
let W_ = null;                    // dados do mundo vindos de game.js
let renderer, scene, camera, composer, bloomPass, canvas3d;
let player, headSpot, headTarget, underglow;
const agentMeshes = new Map();
let marker, markerLabel, markerLabelTxt = '', markerColor = '';
let arrow, sun;
const boatMeshes = [];
const sprites = [];
const props = [];
let camMode = 'chase', camAng = -Math.PI / 2;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let bloomOn = true, perfFrames = 0, perfTime = 0, perfChecked = false, lastFwd = 0;

const v3 = (x, y, h = 0) => new THREE.Vector3(x * S, h, y * S);
const lerpAng = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
const rand = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------------
// Texturas geradas em canvas
// ---------------------------------------------------------------------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const dotTex = () => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
let DOT;

function textSprite(text, color, scale = 1) {
  const fs = 64;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = `700 ${fs}px Rajdhani, Arial, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 60;
  c.width = w; c.height = fs + 40;
  g.font = `700 ${fs}px Rajdhani, Arial, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(5,3,15,0.65)';
  g.beginPath(); g.roundRect(4, 4, w - 8, c.height - 8, 16); g.fill();
  g.strokeStyle = color; g.lineWidth = 4; g.stroke();
  g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color;
  g.fillText(text, w / 2, c.height / 2 + 2);
  g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.85; g.fillText(text, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set((w / c.height) * 2.2 * scale, 2.2 * scale, 1);
  return sp;
}

// ---------------------------------------------------------------------
// Construção da cena
// ---------------------------------------------------------------------
function buildSky() {
  scene.background = canvasTex(4, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#04020a'); gr.addColorStop(0.45, '#120726'); gr.addColorStop(0.62, '#2a0c3d'); gr.addColorStop(0.75, '#1a0b2e'); gr.addColorStop(1, '#0d0618');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.FogExp2(0x1a0b2e, 0.0075);

  // estrelas
  const n = 900, pos = new Float32Array(n * 3);
  const cx = W_.WORLD_W * S / 2, cz = W_.WORLD_H * S / 2;
  for (let i = 0; i < n; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.42;
    const r = 900;
    pos[i * 3] = cx + r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = 60 + r * Math.cos(ph); pos[i * 3 + 2] = cz + r * Math.sin(ph) * Math.sin(th);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })));

  // sol synthwave no horizonte, sobre o mar
  const sunTex = canvasTex(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#ffe66d'); gr.addColorStop(0.5, '#ff7a3d'); gr.addColorStop(1, '#ff2bd6');
    g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 9; k++) { const y = 290 + k * 26, h = 4 + k * 2.2; g.fillRect(0, y, 512, h); }
  });
  sun = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false }));
  sun.position.set(W_.WORLD_W * S + 650, 60, W_.WORLD_H * S / 2);
  sun.rotation.y = -Math.PI / 2;
  scene.add(sun);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xff3ca0, transparent: true, opacity: 0.55, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(700, 700, 1); halo.position.copy(sun.position).add(new THREE.Vector3(20, 0, 0));
  scene.add(halo);
}

// Mapa de ambiente: uma "sala" escura com painéis neon. Tudo que é liso/metálico
// (carros, vidros, asfalto molhado) passa a refletir rosa, ciano e laranja.
function buildEnv() {
  const es = new THREE.Scene();
  es.background = new THREE.Color(0x07040f);
  const painel = (cor, w, h, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); es.add(m);
  };
  painel(new THREE.Color(2.2, 0.25, 1.6), 7, 2, [12, 2, 2]);
  painel(new THREE.Color(0.1, 1.6, 2.1), 7, 2, [-12, 2.5, -3]);
  painel(new THREE.Color(2.0, 0.8, 0.15), 8, 1.6, [2, 2, -12]);
  painel(new THREE.Color(0.8, 0.25, 1.9), 8, 2, [-3, 2, 12]);
  painel(new THREE.Color(0.08, 0.04, 0.16), 40, 40, [0, 14, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.04).texture;
  pm.dispose();
}

function buildLights() {
  scene.add(new THREE.HemisphereLight(0x8c6cff, 0x1a0b22, 1.1));
  scene.add(new THREE.AmbientLight(0x3a2a55, 0.6));
  const moon = new THREE.DirectionalLight(0x9fb4ff, 0.9);
  moon.position.set(1, 2, -0.6); scene.add(moon);
}

function buildGround() {
  const { WORLD_W, WORLD_H, SAND_X, WATER_X, T, BS, NI, NJ, blocks } = W_;
  const N = MOVEL ? 2048 : 4096;
  const tex = canvasTex(N, N, (g) => {
    g.scale(N / WORLD_W, N / WORLD_H);
    g.fillStyle = '#1a1824'; g.fillRect(0, 0, WORLD_W, WORLD_H);
    // textura do asfalto
    for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)'; g.fillRect(Math.random() * WORLD_W, Math.random() * WORLD_H, 3, 3); }
    // areia
    g.fillStyle = '#3d2f44'; g.fillRect(SAND_X, 0, WORLD_W - SAND_X, WORLD_H);
    for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(255,200,230,0.06)'; g.fillRect(SAND_X + Math.random() * (WATER_X - SAND_X), Math.random() * WORLD_H, 4, 4); }
    // poças de luz dos postes
    g.globalCompositeOperation = 'lighter';
    const cores = ['255,43,214', '255,159,28', '0,240,255'];
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
      const x = i * BS * T + T / 2, y = j * BS * T + T / 2, c = cores[(i + j) % 3];
      const gr = g.createRadialGradient(x, y, 0, x, y, 230);
      gr.addColorStop(0, `rgba(${c},0.32)`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x - 230, y - 230, 460, 460);
    }
    g.globalCompositeOperation = 'source-over';
    // quarteirões
    for (const b of blocks) {
      g.fillStyle = '#34304a'; g.fillRect(b.x, b.y, b.w, b.h);
      g.strokeStyle = '#4c4766'; g.lineWidth = 6; g.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
      if (b.park) {
        g.fillStyle = '#0f3320'; g.fillRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);
        for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(57,255,136,0.07)'; g.fillRect(b.x + 12 + Math.random() * (b.w - 24), b.y + 12 + Math.random() * (b.h - 24), 4, 4); }
        g.fillStyle = '#3b3550'; g.fillRect(b.x + 12, b.y + b.h / 2 - 9, b.w - 24, 18); g.fillRect(b.x + b.w / 2 - 9, b.y + 12, 18, b.h - 24);
      }
    }
    // faixas centrais
    g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.setLineDash([30, 26]);
    g.beginPath();
    for (let j = 0; j < NJ; j++) { const y = j * BS * T + T / 2; g.moveTo(0, y); g.lineTo(SAND_X - T / 2, y); }
    for (let i = 0; i < NI; i++) { const x = i * BS * T + T / 2; g.moveTo(x, 0); g.lineTo(x, WORLD_H); }
    g.stroke(); g.setLineDash([]);
    // faixas de pedestre
    g.fillStyle = 'rgba(240,240,255,0.55)';
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
      const x = i * BS * T, y = j * BS * T;
      for (let k = 0; k < 6; k++) {
        const o = 10 + k * 14;
        if (j > 0) g.fillRect(x + o, y - 26, 8, 22);
        if (j < NJ - 1) g.fillRect(x + o, y + T + 4, 8, 22);
        if (i > 0) g.fillRect(x - 26, y + o, 22, 8);
        if (i < NI - 1) g.fillRect(x + T + 4, y + o, 22, 8);
      }
    }
  });
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const geo = new THREE.PlaneGeometry(WORLD_W * S, WORLD_H * S); geo.rotateX(-Math.PI / 2);
  // asfalto "molhado": um pouco metálico e liso, reflete o ambiente neon
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.9 }));
  ground.position.set(WORLD_W * S / 2, 0, WORLD_H * S / 2);
  scene.add(ground);
  // chão escuro fora da cidade
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x120f1a }));
  outer.position.set(WORLD_W * S / 2, -0.05, WORLD_H * S / 2); scene.add(outer);
}

let waterTex;
function buildWater() {
  const { WORLD_W, WORLD_H, WATER_X, piers, boats } = W_;
  waterTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(0,240,255,0.5)'; g.lineWidth = 2;
    for (let y = 8; y < 256; y += 32) { g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 256 * Math.PI * 4) * 5); g.stroke(); }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(60, 60);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 3000).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x07173d, roughness: 0.2, metalness: 0.7, emissive: 0x00f0ff, emissiveMap: waterTex, emissiveIntensity: 0.35 }));
  water.position.set(WATER_X * S + 1200, 0.04, WORLD_H * S / 2);
  scene.add(water);
  // espuma da beira-mar
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.6, WORLD_H * S + 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.6 }));
  foam.position.set(WATER_X * S, 0.06, WORLD_H * S / 2); scene.add(foam);
  // píeres
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.9 });
  for (const p of piers) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(p.w * S, 0.3, p.h * S), wood);
    m.position.set((p.x + p.w / 2) * S, 0.12, (p.y + p.h / 2) * S); scene.add(m);
    for (let x = p.x + 20; x < p.x + p.w; x += 120) for (const yy of [p.y, p.y + p.h]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 6), wood); post.position.set(x * S, 0.4, yy * S); scene.add(post);
    }
  }
  // barcos
  for (const b of boats) {
    const g = new THREE.Group();
    g.add(makeLancha(b.c, b.fuga));
    g.position.set(b.x * S, 0, b.y * S); g.rotation.y = -b.a;
    if (b.fuga) {
      // rastro de espuma (aparece quando a lancha parte no final)
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: DOT, color: 0xcff6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      wake.position.set(-9.5, 0.08, 0); g.add(wake); g.userData.wake = wake;
    }
    scene.add(g); boatMeshes.push({ g, b });
  }
}

// Lancha: casco com proa levantada e afinada, faixa neon, para-brisa, console,
// motor de popa e (na lancha da fuga) barras de ouro no convés.
function makeLancha(cor, fuga) {
  const lancha = new THREE.Group();
  const afinarProa = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      if (x > 0.4) { const k = Math.min(1, (x - 0.4) / 2.9); p.setZ(i, p.getZ(i) * (1 - k * k * 0.92)); }
    }
    geo.computeVertexNormals(); return geo;
  };
  const casco = afinarProa(extrude([[-3.0, -0.3], [1.6, -0.3], [3.3, 0.55], [3.25, 0.75], [-3.0, 0.75]], 2.1, 0.08));
  lancha.add(new THREE.Mesh(casco, new THREE.MeshStandardMaterial({ color: 0xf2f2f8, metalness: 0.25, roughness: 0.3 })));
  // faixa neon no costado (levemente maior que o casco)
  const faixa = afinarProa(extrude([[-3.02, 0.22], [2.2, 0.22], [2.75, 0.5], [-3.02, 0.5]], 2.16, 0.02));
  lancha.add(new THREE.Mesh(faixa, new THREE.MeshBasicMaterial({ color: cor, toneMapped: false })));
  // casco inferior escuro (linha d'água)
  const fundo = afinarProa(extrude([[-3.0, -0.3], [1.6, -0.3], [2.2, 0.0], [-3.0, 0.0]], 2.14, 0.02));
  lancha.add(new THREE.Mesh(fundo, new THREE.MeshStandardMaterial({ color: 0x1a1430, roughness: 0.6 })));
  // convés de madeira na popa
  const conves = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.85), new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 }));
  conves.position.set(-1.2, 0.78, 0); lancha.add(conves);
  // para-brisa inclinado
  const vidro = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 1.7), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.45 }));
  vidro.position.set(0.75, 1.02, 0); vidro.rotation.z = -0.55; lancha.add(vidro);
  // console do piloto e bancos
  const escuro = new THREE.MeshStandardMaterial({ color: 0x15121f, roughness: 0.5 });
  const consol = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.8), escuro); consol.position.set(0.15, 1.02, 0.35); lancha.add(consol);
  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 1.6), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6 }));
  banco.position.set(-0.9, 0.95, 0); lancha.add(banco);
  // motor de popa
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.42), escuro); motor.position.set(-3.2, 0.7, 0); lancha.add(motor);
  const tampa = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.44), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }));
  tampa.position.set(-3.2, 1.1, 0); lancha.add(tampa);
  // luz de navegação na proa
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), toneMapped: false }));
  luz.position.set(3.1, 0.85, 0); lancha.add(luz);
  if (fuga) { // o ouro do Banco Central
    const ouro = new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 1, roughness: 0.2, emissive: 0x8a6400, emissiveIntensity: 0.6 });
    [[-2.1, 0.88, -0.4], [-2.1, 0.88, 0.05], [-2.1, 0.88, 0.5], [-2.1, 1.02, -0.18], [-2.1, 1.02, 0.28]].forEach(([x, y, z]) => {
      const barra = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.38), ouro); barra.position.set(x, y, z); lancha.add(barra);
    });
  }
  lancha.position.y = -0.12; // casco um pouco afundado na água
  return lancha;
}

function windowTextures(tint, seed) {
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const lit = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) lit.push(r() < 0.38 ? (r() < 0.25 ? '#ffd9a0' : tint) : null);
  const draw = (emissive) => (g) => {
    g.fillStyle = emissive ? '#000' : '#16121f'; g.fillRect(0, 0, 128, 256);
    lit.forEach((c, i) => {
      const x = (i % 8) * 16, y = Math.floor(i / 8) * 16;
      g.fillStyle = c ? c : (emissive ? '#000' : '#0b0a12');
      g.fillRect(x + 4, y + 4, 8, 9);
    });
  };
  const map = canvasTex(128, 256, draw(false)), emi = canvasTex(128, 256, draw(true));
  for (const t of [map, emi]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return { map, emi };
}

// Outdoors com trocadilhos de Análise Combinatória (aparecem nos telhados da cidade)
const ANUNCIOS = [
  ['PIZZARIA FATORIAL', '5! = 120 sabores', '#ff9f1c'],
  ['n! BURGER', 'cada pedido, uma permutação', '#ff2bd6'],
  ['COMBINAÇÕES & CIA', 'aqui a ordem não importa', '#00f0ff'],
  ['ARRANJOS FLORAIS', 'aqui a ordem importa!', '#39ff88'],
  ['PFC FITNESS', 'multiplique seus resultados', '#ffd23f'],
  ['TÁXI PASCAL', 'C(n,k) corridas por dia', '#ffe066'],
  ['HOTEL ANAGRAMA', 'LETOH · THELO · HOTEL', '#8a5cff'],
  ['CAFÉ BINOMIAL', '(a+b)ⁿ xícaras servidas', '#ff7a59'],
  ['LAVA-JATO 2ⁿ', 'todos os subconjuntos limpos', '#4de8ff'],
  ['NEON FM 88.1', 'a rádio da cidade', '#ff2bd6'],
  ['PERMUTA MOTORS', 'troque a ordem, troque o carro', '#00f0ff'],
  ['BANCO CENTRAL', 'seu dinheiro em boas mãos?', '#ffd23f'],
];
function texturaAnuncio([titulo, sub, cor]) {
  return canvasTex(512, 224, (g) => {
    const gr = g.createLinearGradient(0, 0, 512, 224);
    gr.addColorStop(0, '#0d0820'); gr.addColorStop(1, '#22103a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 224);
    g.strokeStyle = cor; g.lineWidth = 10; g.strokeRect(8, 8, 496, 208);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = cor; g.shadowBlur = 22; g.fillStyle = cor;
    let fs = 64; g.font = `700 ${fs}px Rajdhani, Arial, sans-serif`;
    while (g.measureText(titulo).width > 460 && fs > 30) { fs -= 4; g.font = `700 ${fs}px Rajdhani, Arial, sans-serif`; }
    g.fillText(titulo, 256, 88);
    g.shadowBlur = 8; g.fillStyle = '#ffffff'; g.font = '600 32px Rajdhani, Arial, sans-serif';
    g.fillText(sub, 256, 160);
  });
}

function buildBuildings() {
  let seed = 4242;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tints = ['#ff5ad9', '#4de8ff', '#a98bff', '#ffb347'];
  const mats = tints.map((tint, i) => {
    const { map, emi } = windowTextures(tint, 1234 + i * 777);
    return new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.8, metalness: 0.15, envMapIntensity: 0.35 });
  });
  const roof = new THREE.MeshStandardMaterial({ color: 0x1f1b2e, roughness: 0.95 });
  // Para desenhar rápido, tudo que usa o mesmo material vira UMA malha só.
  const porMaterial = mats.map(() => []), arestasPorCor = {}, faixasPorCor = {}, telhados = [];

  const caixa = (w, h, d, cx, y0, cz, matIdx, neon) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], null, null, [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      if (dims[f]) uv.setXY(i, uv.getX(i) * dims[f][0] / 9, uv.getY(i) * dims[f][1] / 18);
      else uv.setXY(i, 0.015, 0.985); // telhado: pega um ponto da parede (sem janela)
    }
    geo.clearGroups();
    geo.translate(cx, y0 + h / 2, cz);
    porMaterial[matIdx].push(geo);
    (arestasPorCor[neon] = arestasPorCor[neon] || []).push(new THREE.EdgesGeometry(geo));
  };
  const faixa = (w, d, cx, y, cz, cor) => {
    (faixasPorCor[cor] = faixasPorCor[cor] || []).push(new THREE.BoxGeometry(w + 0.14, 0.16, d + 0.14).translate(cx, y, cz));
  };

  const candidatosOutdoor = [];
  let idx = 0;
  for (const b of W_.blocks) {
    for (const bd of b.buildings) {
      const w = bd.w * S, d = bd.h * S, m = idx++ % mats.length;
      const banco = bd.sign === 'BANCO CENTRAL';
      const h = banco ? 30 : 7 + Math.min(1.6, Math.max(0, (bd.h3 - 0.07) / 0.13)) * 24;
      const cx = (bd.x + bd.w / 2) * S, cz = (bd.y + bd.h / 2) * S;
      caixa(w, h, d, cx, 0, cz, m, bd.neon);
      let topo = h;
      // recuo escalonado (prédio em "degraus")
      if ((banco || r() < 0.38) && w > 5 && d > 5) {
        const h2 = banco ? 14 : h * rand(0.3, 0.6);
        caixa(w * 0.62, h2, d * 0.62, cx, h, cz, m, bd.neon);
        topo = h + h2;
        if (r() < 0.5 && !banco) { const h3 = h2 * 0.5; caixa(w * 0.32, h3, d * 0.32, cx, topo, cz, m, bd.neon); topo += h3; }
      } else if (!bd.sign && w > 4 && d > 4) candidatosOutdoor.push({ bd, cx, cz, w, d, h });
      // faixas de neon contornando o prédio
      if (banco || r() < 0.4) {
        const n = 1 + Math.floor(r() * 2);
        for (let k = 1; k <= n; k++) faixa(w, d, cx, (h * k) / (n + 1), cz, bd.neon);
      }
      // antena nos prédios mais altos
      if (topo > 24) {
        telhados.push(new THREE.CylinderGeometry(0.07, 0.12, 6, 5).translate(cx, topo + 3, cz));
        const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xff2040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        beacon.scale.set(2.5, 2.5, 1); beacon.position.set(cx, topo + 6.2, cz);
        beacon.userData.blink = Math.random() * 6; scene.add(beacon); beacons.push(beacon);
      }
      for (const [dx, dy, dw, dh] of bd.details.slice(0, 2)) {
        if (topo === h) telhados.push(new THREE.BoxGeometry(dw * S, 0.8, dh * S).translate((bd.x + dx + dw / 2) * S, h + 0.4, (bd.y + dy + dh / 2) * S));
      }
      if (bd.sign) {
        const sp = textSprite(bd.sign, bd.neon, bd.sign.length > 14 ? 1.6 : 2);
        sp.position.set(cx, topo + 4.5, cz);
        scene.add(sp);
      }
    }
  }

  // outdoors nos telhados
  candidatosOutdoor.sort(() => r() - 0.5);
  candidatosOutdoor.slice(0, ANUNCIOS.length).forEach(({ cx, cz, w, d, h }, i) => {
    const tex = texturaAnuncio(ANUNCIOS[i]);
    const largura = Math.min(9, Math.max(w, d) * 0.9), altura = largura * 224 / 512;
    const painel = new THREE.Mesh(new THREE.PlaneGeometry(largura, altura), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xd8d8d8 }));
    const ang = [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(r() * 4)];
    const y = h + 1.4 + altura / 2;
    painel.position.set(cx, y, cz); painel.rotation.y = ang;
    scene.add(painel);
    // fundo e pés do outdoor
    const fundo = new THREE.BoxGeometry(largura + 0.2, altura + 0.2, 0.15).translate(0, 0, -0.1);
    const pe1 = new THREE.BoxGeometry(0.15, 1.5, 0.15).translate(-largura / 3, -altura / 2 - 0.7, -0.12);
    const pe2 = new THREE.BoxGeometry(0.15, 1.5, 0.15).translate(largura / 3, -altura / 2 - 0.7, -0.12);
    const mtx = new THREE.Matrix4().makeRotationY(ang).setPosition(cx, y, cz);
    for (const g of [fundo, pe1, pe2]) telhados.push(g.applyMatrix4(mtx));
  });

  porMaterial.forEach((geos, i) => { if (geos.length) scene.add(new THREE.Mesh(mergeGeometries(geos), mats[i])); });
  for (const [cor, geos] of Object.entries(arestasPorCor)) scene.add(new THREE.LineSegments(mergeGeometries(geos), new THREE.LineBasicMaterial({ color: cor })));
  for (const [cor, geos] of Object.entries(faixasPorCor)) scene.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false })));
  if (telhados.length) scene.add(new THREE.Mesh(mergeGeometries(telhados.map(ni)), roof));

  // horizonte: prédios distantes ao redor da cidade (oeste, norte e sul)
  const longe = [], WW = W_.WORLD_W * S, HH = W_.WORLD_H * S;
  for (let k = 0; k < 140; k++) {
    let x, z;
    const lado = r();
    if (lado < 0.4) { x = -rand(25, 160); z = rand(-150, HH + 150); }
    else if (lado < 0.7) { x = rand(-150, WW - 20); z = -rand(25, 150); }
    else { x = rand(-150, WW - 20); z = HH + rand(25, 150); }
    const w = rand(8, 20), dd = rand(8, 20), hh = rand(15, 75);
    const g = new THREE.BoxGeometry(w, hh, dd);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 9, uv.getY(i) * hh / 18);
    g.clearGroups(); g.translate(x, hh / 2, z); longe.push(g);
  }
  const matLonge = mats[2].clone(); matLonge.emissiveIntensity = 0.45;
  scene.add(new THREE.Mesh(mergeGeometries(longe), matLonge));
}
const beacons = [];

function buildPalmsAndLamps() {
  const palms = W_.blocks.flatMap((b) => b.palms);
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 4.2, 6); trunkGeo.translate(0, 2.1, 0);
  const crownGeo = new THREE.ConeGeometry(1.7, 0.9, 7); crownGeo.translate(0, 4.4, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x6b4630, roughness: 1 }), palms.length);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0x1fae66, emissive: 0x0b5a33, emissiveIntensity: 0.6, roughness: 0.8 }), palms.length);
  const m = new THREE.Matrix4();
  palms.forEach((p, i) => {
    const s = p.r / 28;
    m.makeRotationY(p.rot).scale(new THREE.Vector3(s, s, s)).setPosition(p.x * S, 0, p.y * S);
    trunks.setMatrixAt(i, m); crowns.setMatrixAt(i, m);
  });
  scene.add(trunks, crowns);

  // postes nas esquinas
  const { NI, NJ, BS, T } = W_;
  const n = NI * NJ;
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 5, 6); poleGeo.translate(0, 2.5, 0);
  const poles = new THREE.InstancedMesh(poleGeo, new THREE.MeshStandardMaterial({ color: 0x2a2838 }), n);
  const cores = [new THREE.Color(0xff2bd6), new THREE.Color(0xff9f1c), new THREE.Color(0x00f0ff)];
  const lp = new Float32Array(n * 3), lc = new Float32Array(n * 3);
  let k = 0;
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
    const x = i * BS * T + T + 6, y = j * BS * T + T + 6;
    m.makeTranslation(x * S, 0, y * S); poles.setMatrixAt(k, m);
    lp.set([x * S, 5.1, y * S], k * 3); const c = cores[(i + j) % 3]; lc.set([c.r, c.g, c.b], k * 3);
    k++;
  }
  scene.add(poles);
  // brilho das lâmpadas: um único objeto de pontos
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  scene.add(new THREE.Points(lg, new THREE.PointsMaterial({ map: DOT, size: 2.6, vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
}

// ---------------------------------------------------------------------
// Carros: carroceria esculpida (perfil lateral extrudado), vidros, rodas com aro e luzes.
// As peças de mesmo material são fundidas → poucas chamadas de desenho por carro.
// ---------------------------------------------------------------------
const MATS = {};
function mat(key, make) { return MATS[key] || (MATS[key] = make()); }

const PERFIS = {
  esporte: {
    corpo: [[-1.0, 0.2], [1.0, 0.2], [1.05, 0.3], [1.0, 0.43], [0.42, 0.55], [-0.62, 0.57], [-0.98, 0.6], [-1.03, 0.42]],
    cabine: [[0.48, 0.54], [0.06, 0.84], [-0.42, 0.84], [-0.82, 0.57]],
    largCab: 0.8,
  },
  sedan: {
    corpo: [[-1.0, 0.2], [1.0, 0.2], [1.03, 0.34], [0.98, 0.5], [0.5, 0.56], [-0.62, 0.57], [-1.0, 0.58], [-1.03, 0.36]],
    cabine: [[0.5, 0.55], [0.18, 0.9], [-0.48, 0.9], [-0.74, 0.56]],
    largCab: 0.86,
  },
};
const PARTES = {};
function shapeDe(pts) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  s.closePath(); return s;
}
function extrude(pts, larg, bevel = 0.04) {
  const g = new THREE.ExtrudeGeometry(shapeDe(pts), { depth: larg - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1, curveSegments: 1 });
  g.translate(0, 0, -(larg - bevel * 2) / 2);
  return g;
}
const ni = (g) => { const n = g.index ? g.toNonIndexed() : g; n.clearGroups(); return n; };
function colorir(geo, r, g, b) {
  const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([r, g, b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return geo;
}
const RODAS = [[0.64, 0.47], [0.64, -0.47], [-0.64, 0.47], [-0.64, -0.47]];
function partesCarro(tipo) {
  if (PARTES[tipo]) return PARTES[tipo];
  const P = PERFIS[tipo], p = {};
  const extras = tipo === 'esporte' ? [ // aerofólio
    ni(new THREE.BoxGeometry(0.24, 0.04, 0.98).translate(-0.9, 0.8, 0)),
    ni(new THREE.BoxGeometry(0.06, 0.2, 0.05).translate(-0.88, 0.68, 0.32)),
    ni(new THREE.BoxGeometry(0.06, 0.2, 0.05).translate(-0.88, 0.68, -0.32)),
  ] : [];
  p.pintura = mergeGeometries([ni(extrude(P.corpo, 1.0)), ...extras]);
  p.vidro = ni(extrude(P.cabine, P.largCab, 0.03));
  p.pneu = ni(new THREE.CylinderGeometry(0.23, 0.23, 0.2, 14).rotateX(Math.PI / 2));
  p.aro = ni(new THREE.CylinderGeometry(0.13, 0.13, 0.21, 8).rotateX(Math.PI / 2));
  p.pneus = mergeGeometries(RODAS.map(([x, z]) => p.pneu.clone().translate(x, 0.23, z)));
  p.aros = mergeGeometries(RODAS.map(([x, z]) => p.aro.clone().translate(x, 0.23, z)));
  p.luzes = mergeGeometries([
    colorir(ni(new THREE.BoxGeometry(0.05, 0.07, 0.26).translate(1.02, 0.4, 0.3)), 3, 2.8, 2.3),
    colorir(ni(new THREE.BoxGeometry(0.05, 0.07, 0.26).translate(1.02, 0.4, -0.3)), 3, 2.8, 2.3),
    colorir(ni(new THREE.BoxGeometry(0.05, 0.06, 0.86).translate(-1.04, 0.5, 0)), 3, 0.12, 0.35),
  ]);
  return (PARTES[tipo] = p);
}
const matPintura = (color, brilho = 0.05) => mat('paint' + color + brilho, () => new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.3, envMapIntensity: 0.9, emissive: color, emissiveIntensity: brilho }));
const matVidro = () => mat('glass', () => new THREE.MeshStandardMaterial({ color: 0x05060f, metalness: 0.9, roughness: 0.12, envMapIntensity: 0.9 }));
const matPneu = () => mat('tire', () => new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.9 }));
const matAro = () => mat('rim', () => new THREE.MeshStandardMaterial({ color: 0xc8ccdc, metalness: 1, roughness: 0.25, envMapIntensity: 1.5 }));
const matLuz = () => mat('lights', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

function makeCarFast(color, tipo, cop) {
  const P = partesCarro(tipo);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(P.pintura, matPintura(color)));
  g.add(new THREE.Mesh(P.vidro, matVidro()));
  g.add(new THREE.Mesh(P.pneus, matPneu()));
  g.add(new THREE.Mesh(P.aros, matAro()));
  g.add(new THREE.Mesh(P.luzes, matLuz()));
  if (cop) {
    const branco = mat('copwhite', () => new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.35, metalness: 0.3 }));
    g.add(new THREE.Mesh(mat('copdoorgeo', () => new THREE.BoxGeometry(0.72, 0.24, 1.03).translate(-0.05, 0.4, 0)), branco));
    const barGeo = mat('copbargeo', () => new THREE.BoxGeometry(0.22, 0.1, 0.36));
    const red = new THREE.MeshBasicMaterial({ color: 0xff1e3c, toneMapped: false });
    const blue = new THREE.MeshBasicMaterial({ color: 0x2a5bff, toneMapped: false });
    const r = new THREE.Mesh(barGeo, red); r.position.set(-0.15, 0.96, 0.2); g.add(r);
    const b = new THREE.Mesh(barGeo, blue); b.position.set(-0.15, 0.96, -0.2); g.add(b);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xff1e3c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.set(5, 5, 1); glow.position.set(-0.15, 1.25, 0); g.add(glow);
    g.userData.cop = { red, blue, glow };
  }
  return g;
}

function buildPlayer() {
  const P = partesCarro('esporte');
  player = new THREE.Group();
  const corpo = new THREE.Group();
  corpo.add(new THREE.Mesh(P.pintura, matPintura(0xff2bd6, 0.14)));
  corpo.add(new THREE.Mesh(P.vidro, matVidro()));
  corpo.add(new THREE.Mesh(P.luzes, matLuz()));
  // faixas neon laterais e luz de freio
  const faixa = new THREE.MeshBasicMaterial({ color: 0x00f0ff, toneMapped: false });
  for (const z of [0.505, -0.505]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.01), faixa); f.position.set(0, 0.36, z); corpo.add(f); }
  const freio = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.15, 0.4), toneMapped: false }));
  freio.position.set(-1.06, 0.5, 0); freio.visible = false; corpo.add(freio);
  player.add(corpo);
  const wheels = RODAS.map(([x, z]) => {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(P.pneu, matPneu()), new THREE.Mesh(P.aro, matAro()));
    w.position.set(x, 0.23, z); player.add(w); return w;
  });
  // luz neon embaixo do carro
  underglow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: DOT, color: 0xff2bd6, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  underglow.position.y = 0.05; player.add(underglow);
  // faróis de verdade (iluminam a rua)
  headSpot = new THREE.SpotLight(0xfff1d0, 90, 45, 0.55, 0.55, 1.2);
  headSpot.position.set(0.9, 0.6, 0);
  headTarget = new THREE.Object3D(); headTarget.position.set(12, 0, 0);
  player.add(headSpot, headTarget); headSpot.target = headTarget;
  // chamas do turbo
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0x40c8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  flame.scale.set(1.6, 1.6, 1); flame.position.set(-1.25, 0.35, 0); flame.visible = false; player.add(flame);
  player.userData = { corpo, wheels, freio, flame };
  scene.add(player);
}

// ---------------------------------------------------------------------
// Marcador de missão, seta e partículas
// ---------------------------------------------------------------------
function buildMarker() {
  marker = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 40, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  beam.position.y = 20; marker.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.9, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.y = 0.08; marker.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: DOT, color: 0x39ff88, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  disc.position.y = 0.07; marker.add(disc);
  marker.userData = { beam, ring, disc };
  scene.add(marker);

  // seta de GPS: uma flecha achatada flutuando acima do carro, apontando para o alvo
  arrow = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(0.75, 0); sh.lineTo(-0.35, 0.5); sh.lineTo(-0.1, 0); sh.lineTo(-0.35, -0.5); sh.closePath();
  const flecha = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  arrow.add(flecha);
  scene.add(arrow);
}

function buildParticles() {
  for (let i = 0; i < 180; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.visible = false; scene.add(sp); sprites.push(sp);
  }
}

// ---------------------------------------------------------------------
// Objetos destrutíveis: cones e hidrantes nas bordas das ruas
// ---------------------------------------------------------------------
function buildProps() {
  const { NI, NJ, BS, T } = W_;
  const coneGeo = new THREE.ConeGeometry(0.24, 0.7, 10); coneGeo.translate(0, 0.35, 0);
  const hydGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.6, 8); hydGeo.translate(0, 0.3, 0);
  const boxGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55); boxGeo.translate(0, 0.28, 0);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.5 });
  const hydMat = new THREE.MeshStandardMaterial({ color: 0xd01836, roughness: 0.5 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.9 });
  for (let n = 0; n < 70; n++) {
    const horiz = Math.random() < 0.5;
    let x, y;
    if (horiz) { const j = Math.floor(Math.random() * NJ), i = Math.floor(Math.random() * (NI - 1)); x = i * BS * T + T + rand(40, BS * T - T - 40); y = j * BS * T + T / 2 + (Math.random() < 0.5 ? -40 : 40); }
    else { const i = Math.floor(Math.random() * NI), j = Math.floor(Math.random() * (NJ - 1)); y = j * BS * T + T + rand(40, BS * T - T - 40); x = i * BS * T + T / 2 + (Math.random() < 0.5 ? -40 : 40); }
    const tipo = Math.random();
    const mesh = new THREE.Mesh(tipo < 0.55 ? coneGeo : tipo < 0.8 ? hydGeo : boxGeo, tipo < 0.55 ? coneMat : tipo < 0.8 ? hydMat : boxMat);
    mesh.position.set(x * S, 0, y * S); scene.add(mesh);
    props.push({ mesh, hx: x, hy: y, x, y, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, ax: new THREE.Vector3(), voando: false, t: 0 });
  }
}

// ---------------------------------------------------------------------
// Pedestres nas calçadas (pulam para longe quando um carro chega rápido)
// e marcas de pneu no asfalto
// ---------------------------------------------------------------------
const peds = [];
let pedBody, pedHead, skidMesh, skidRef = null, skidLen = -1;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function buildPeds() {
  const quarteiroes = W_.blocks.filter((b) => !b.park);
  const n = MOVEL ? 80 : 150;
  const bodyGeo = new THREE.CapsuleGeometry(0.15, 0.42, 3, 6).translate(0, 0.38, 0);
  const headGeo = new THREE.SphereGeometry(0.13, 8, 6).translate(0, 0.86, 0);
  pedBody = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
  pedHead = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  const roupas = [0xff2bd6, 0x00f0ff, 0xffd23f, 0x39ff88, 0x8a5cff, 0xff7a59, 0xf0f0ff, 0x222233];
  const peles = [0xf1c27d, 0xc68642, 0x8d5524, 0xe0ac69, 0x5c3a21];
  const cor = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const b = quarteiroes[Math.floor(Math.random() * quarteiroes.length)];
    const lado = b.w - 14;
    peds.push({ x0: b.x + 7, y0: b.y + 7, lado, L: lado * 4, s: Math.random() * lado * 4, dir: Math.random() < 0.5 ? 1 : -1, vel: rand(28, 48), pulo: 0, susto: 0, fase: Math.random() * 6 });
    pedBody.setColorAt(i, cor.setHex(roupas[i % roupas.length]));
    pedHead.setColorAt(i, cor.setHex(peles[i % peles.length]));
  }
  pedBody.frustumCulled = pedHead.frustumCulled = false;
  scene.add(pedBody, pedHead);

  skidMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }), 700);
  skidMesh.count = 0; skidMesh.frustumCulled = false;
  scene.add(skidMesh);
}
function posPed(p, s) {
  const L = p.L, l = p.lado; s = ((s % L) + L) % L;
  const lado = Math.floor(s / l), t = s - lado * l;
  if (lado === 0) return [p.x0 + t, p.y0];
  if (lado === 1) return [p.x0 + l, p.y0 + t];
  if (lado === 2) return [p.x0 + l - t, p.y0 + l];
  return [p.x0, p.y0 + l - t];
}
function updatePeds(G, dt, now) {
  const c = G.car, sp = Math.hypot(c.vx, c.vy);
  peds.forEach((p, i) => {
    const [x, y] = posPed(p, p.s);
    const d = Math.hypot(x - c.x, y - c.y);
    if (p.susto <= 0 && d < 110 && sp > 140 && G.estado === 'play') {
      p.susto = 2.2; p.pulo = 0.55;
      const [xa, ya] = posPed(p, p.s + 10), [xb, yb] = posPed(p, p.s - 10);
      p.dir = Math.hypot(xa - c.x, ya - c.y) > Math.hypot(xb - c.x, yb - c.y) ? 1 : -1;
    }
    const corre = p.susto > 0 ? 4.5 : 1;
    p.s += p.dir * p.vel * corre * dt;
    p.susto -= dt; p.pulo = Math.max(0, p.pulo - dt);
    const [nx, ny] = posPed(p, p.s), [fx, fy] = posPed(p, p.s + p.dir * 4);
    const h = p.pulo > 0 ? Math.sin((1 - p.pulo / 0.55) * Math.PI) * 0.7 : Math.abs(Math.sin(now / 120 + p.fase)) * 0.05 * corre;
    _q.setFromAxisAngle(_up, -Math.atan2(fy - ny, fx - nx));
    _m.compose(_p.set(nx * S, h, ny * S), _q, _s.set(1, 1, 1));
    pedBody.setMatrixAt(i, _m); pedHead.setMatrixAt(i, _m);
  });
  pedBody.instanceMatrix.needsUpdate = true; pedHead.instanceMatrix.needsUpdate = true;
}
function updateSkids(skids) {
  if (!skids) return;
  const ultimo = skids[skids.length - 1];
  if (ultimo === skidRef && skids.length === skidLen) return;
  skidRef = ultimo; skidLen = skids.length;
  const n = Math.min(700, skids.length);
  for (let i = 0; i < n; i++) {
    const [x1, y1, x2, y2] = skids[skids.length - n + i];
    const len = Math.hypot(x2 - x1, y2 - y1) * S + 0.05;
    _q.setFromAxisAngle(_up, -Math.atan2(y2 - y1, x2 - x1));
    _m.compose(_p.set((x1 + x2) / 2 * S, 0.03, (y1 + y2) / 2 * S), _q, _s.set(len, 1, 0.16));
    skidMesh.setMatrixAt(i, _m);
  }
  skidMesh.count = n; skidMesh.instanceMatrix.needsUpdate = true;
}

function updateProps(G, dt) {
  const c = G.car;
  const sp = Math.hypot(c.vx, c.vy);
  for (const p of props) {
    if (!p.voando && G.estado === 'play' && sp > 60 && Math.abs(p.x - c.x) < 30 && Math.abs(p.y - c.y) < 30) {
      p.voando = true; p.t = 0;
      p.vx = c.vx * 1.1 + rand(-120, 120); p.vy = c.vy * 1.1 + rand(-120, 120); p.vz = 4 + sp * 0.014;
      p.spin = rand(6, 14); p.ax.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      if (W_.onProp) W_.onProp(sp);
    }
    if (!p.voando) continue;
    p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 26 * dt;
    if (p.z <= 0) { p.z = 0; p.vz = Math.abs(p.vz) > 2 ? -p.vz * 0.35 : 0; p.vx *= 0.7; p.vy *= 0.7; p.spin *= 0.6; }
    p.mesh.position.set(p.x * S, p.z, p.y * S);
    p.mesh.rotateOnAxis(p.ax, p.spin * dt);
    // volta para o lugar depois de um tempo, longe do jogador
    if (p.t > 14 && Math.hypot(p.hx - c.x, p.hy - c.y) > 900) {
      p.voando = false; p.x = p.hx; p.y = p.hy; p.z = 0; p.mesh.position.set(p.x * S, 0, p.y * S); p.mesh.rotation.set(0, 0, 0);
    }
  }
}

// ---------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------
function init(world) {
  W_ = world;
  canvas3d = document.createElement('canvas');
  canvas3d.id = 'game3d';
  canvas3d.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block;';
  document.body.insertBefore(canvas3d, document.body.firstChild);
  renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(64, 1, 0.3, 1600);
  DOT = dotTex();

  buildEnv(); buildSky(); buildLights(); buildGround(); buildWater(); buildBuildings(); buildPalmsAndLamps();
  buildPlayer(); buildMarker(); buildParticles(); buildProps(); buildPeds();

  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.7, 0.5, 0.72);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  if (MOVEL) { setBloom(false); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1)); perfChecked = true; }
  resize();
  window.addEventListener('resize', resize);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

function setBloom(on) { bloomOn = on; bloomPass.enabled = on; }

function syncAgents(lista, now) {
  const vivos = new Set(lista);
  for (const [a, m] of agentMeshes) if (!vivos.has(a)) { scene.remove(m); agentMeshes.delete(a); }
  const blink = Math.floor(now / 160) % 2;
  for (const a of lista) {
    let m = agentMeshes.get(a);
    if (!m) {
      const cop = a.kind === 'cop';
      m = makeCarFast(cop ? 0x15151c : new THREE.Color(a.color).getHex(), cop || Math.random() < 0.55 ? 'sedan' : 'esporte', cop);
      scene.add(m); agentMeshes.set(a, m);
    }
    m.position.set(a.px * S, 0, a.py * S);
    m.rotation.y = -a.ang;
    if (m.userData.cop) {
      const c = m.userData.cop;
      c.red.color.setHex(blink ? 0xff1e3c : 0x300008); c.blue.color.setHex(blink ? 0x000830 : 0x2a5bff);
      c.glow.material.color.setHex(blink ? 0xff1e3c : 0x2a5bff);
    }
  }
}

// ---------------------------------------------------------------------
// Cutscene final: o carro entra no píer, a lancha parte rumo ao sol
// ---------------------------------------------------------------------
const TOPO_PIER = 0.28;
function alturaPier(x, y) {
  for (const p of W_.piers) {
    if (x > p.x - 30 && x < p.x + p.w && y > p.y - 6 && y < p.y + p.h + 6) return TOPO_PIER * Math.min(1, Math.max(0, (x - (p.x - 30)) / 50));
  }
  return 0;
}
const CARRO_ATE = 3.2, LANCHA_SAI = 3.6;
const easeIO = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
function lanchaFuga() { return boatMeshes.find((o) => o.b.fuga); }
const tempoFinal = (G, now) => (G.cut.fixo !== undefined ? G.cut.fixo : (now - G.cut.t0) / 1000);
function atualizarFinal(G, now) {
  if (G.estado !== 'cutscene' || !G.cut) return;
  const t = tempoFinal(G, now);
  const L = lanchaFuga();
  if (G.cut.x0 === undefined) {
    G.cut.x0 = G.car.x; G.cut.y0 = G.car.y;
    const bx = L.b.x * S, bz = L.b.y * S;
    const dx = sun.position.x - bx, dz = sun.position.z - bz, d = Math.hypot(dx, dz);
    G.cut.dir = [dx / d, dz / d];
  }
  // 1) o carro percorre o píer até a lancha
  const pierY = 25 * W_.T + W_.T / 2, fimX = 40.6 * W_.T;
  if (t < CARRO_ATE) {
    const k = easeIO(Math.min(1, t / CARRO_ATE));
    const x = G.cut.x0 + (fimX - G.cut.x0) * k, y = G.cut.y0 + (pierY - G.cut.y0) * Math.min(1, k * 2.5);
    player.position.set(x * S, alturaPier(x, y), y * S);
    // vira suavemente para o leste (direção do píer)
    if (G.cut.rot === undefined) G.cut.rot = Math.atan2(Math.sin(-G.car.ang), Math.cos(-G.car.ang));
    G.cut.rot *= 0.9;
    player.rotation.y = G.cut.rot;
    player.visible = true;
    for (const w of player.userData.wheels) w.rotation.z -= 0.35;
  } else {
    player.position.set(fimX * S, TOPO_PIER, pierY * S);
    player.rotation.y = 0;
    player.visible = t < CARRO_ATE + 0.25; // "embarca" na lancha
  }
  // 2) a lancha acelera rumo ao sol, deixando rastro
  const bt = Math.max(0, t - LANCHA_SAI);
  const dist = Math.min(520, 0.5 * 1.7 * bt * bt + 2.5 * bt);
  const [ux, uz] = G.cut.dir;
  L.g.position.x = L.b.x * S + ux * dist;
  L.g.position.z = L.b.y * S + uz * dist;
  const alvoRot = -Math.atan2(uz, ux);
  L.g.rotation.y += (alvoRot - L.g.rotation.y) * 0.05;
  L.g.rotation.z = bt > 0 ? -0.06 : 0;
  L.g.userData.wake.material.opacity = Math.min(0.85, bt * 0.6);
}
function cameraFinal(G, dt, now) {
  const t = tempoFinal(G, now), L = lanchaFuga();
  const car = player.position, boat = L.g.position, [ux, uz] = G.cut.dir || [1, 0];
  let pos, look, shot;
  if (t < CARRO_ATE) { shot = 0; pos = car.clone().add(new THREE.Vector3(-3.4, 1.7, 4.2)); look = car.clone().add(new THREE.Vector3(1.5, 0.6, 0)); }
  else if (t < 9.5) { shot = 1; pos = boat.clone().add(new THREE.Vector3(-ux * 4 - uz * 8, 2.6, -uz * 4 + ux * 8)); look = boat.clone().add(new THREE.Vector3(ux * 2, 0.9, uz * 2)); }
  else {
    shot = 2;
    // câmera segue atrás da lancha, mais devagar que ela: o barco vai se afastando rumo ao sol
    const percorrido = Math.hypot(boat.x - L.b.x * S, boat.z - L.b.y * S);
    const atras = 10 + Math.min(55, (t - 9.5) * 1.6);
    const base = Math.max(0, percorrido - atras);
    pos = new THREE.Vector3(L.b.x * S + ux * base - ux * 2, 3.2, L.b.y * S + uz * base - uz * 2);
    look = boat.clone().add(new THREE.Vector3(ux * 6, 1.5, uz * 6));
  }
  if (shot !== G.cut.shot) { camPos.copy(pos); camLook.copy(look); G.cut.shot = shot; }
  else { camPos.lerp(pos, Math.min(1, dt * 5)); camLook.lerp(look, Math.min(1, dt * 6)); }
  camera.fov = shot === 2 ? 46 : 55;
  camera.position.copy(camPos); camera.lookAt(camLook); camera.updateProjectionMatrix();
}

function updateCamera(G, dt, shake, now) {
  if (G.estado === 'cutscene' && G.cut && G.cut.dir) { cameraFinal(G, dt, now); return; }
  const c = G.car, sp = Math.hypot(c.vx, c.vy), r = Math.min(1.4, sp / 640);
  if (G.estado === 'attract') {
    const t = now / 14000, cx = W_.WORLD_W * S * 0.45, cz = W_.WORLD_H * S * 0.5;
    camera.position.set(cx + Math.cos(t) * 95, 48, cz + Math.sin(t) * 95);
    camera.lookAt(cx, 4, cz);
    camera.fov = 60; camera.updateProjectionMatrix();
    return;
  }
  // câmera cinematográfica: mostra o próximo destino ou gira em volta do carro
  if (G.cine) {
    const tc = (now - G.cine.t0) / 1000;
    let alvo, raio, alt;
    if (G.cine.player) { alvo = new THREE.Vector3(c.x * S, 0.8, c.y * S); raio = 7; alt = 2.6; }
    else { const n = W_.node(G.cine.i, G.cine.j); alvo = new THREE.Vector3(n.x * S, 3, n.y * S); raio = 30; alt = 48 - tc * 3; }
    const a = (G.cine.a0 ?? (G.cine.a0 = camAng + Math.PI)) + tc * 0.4;
    const desired = new THREE.Vector3(alvo.x + Math.cos(a) * raio, alt, alvo.z + Math.sin(a) * raio);
    if (!G.cine.iniciou && !G.cine.player) { camPos.copy(desired); camLook.copy(alvo); camera.fov = 55; } // corte seco
    G.cine.iniciou = true;
    camPos.lerp(desired, Math.min(1, dt * 4));
    camLook.lerp(alvo, Math.min(1, dt * 4));
    camera.fov += (55 - camera.fov) * Math.min(1, dt * 3);
    camera.position.copy(camPos); camera.lookAt(camLook); camera.updateProjectionMatrix();
    return;
  }
  if (camMode === 'chase') {
    camAng = lerpAng(camAng, c.ang, Math.min(1, dt * 3.2));
    const dist = 6.2 + r * 1.6, alt = 2.4 + r * 0.6;
    // afasta a câmera de paredes: anda do carro até a posição desejada e para antes de um prédio
    let dd = dist;
    for (let k = 1; k <= 8; k++) {
      const t = (dist * k) / 8;
      if (W_.solido(c.x - Math.cos(camAng) * t / S, c.y - Math.sin(camAng) * t / S, 6)) { dd = Math.max(2.2, t - dist / 8); break; }
    }
    const desired = new THREE.Vector3(c.x * S - Math.cos(camAng) * dd, alt + (dist - dd) * 0.35, c.y * S - Math.sin(camAng) * dd);
    camPos.lerp(desired, Math.min(1, dt * 9));
    camLook.lerp(new THREE.Vector3(c.x * S + Math.cos(camAng) * 3.5, 0.9, c.y * S + Math.sin(camAng) * 3.5), Math.min(1, dt * 12));
    camera.fov += (62 + r * 12 + (c.nitroOn ? 8 : 0) - camera.fov) * Math.min(1, dt * 5);
  } else {
    const desired = new THREE.Vector3(c.x * S, 85, c.y * S + 26);
    camPos.lerp(desired, Math.min(1, dt * 6));
    camLook.lerp(new THREE.Vector3(c.x * S, 0, c.y * S), Math.min(1, dt * 10));
    camera.fov = 48;
  }
  camera.position.copy(camPos);
  if (shake > 0.5) camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(shake * 0.012));
  camera.lookAt(camLook);
  camera.updateProjectionMatrix();
}

function frame(st) {
  const { G, traffic, particles, now, dt, shake, alvo, alvoNode, corAlvo, mostrarAlvo } = st;
  const c = G.car;

  // jogador (sobe no píer, com uma pequena rampa na entrada)
  player.position.set(c.x * S, alturaPier(c.x, c.y), c.y * S);
  player.rotation.y = -c.ang;
  const fx = Math.cos(c.ang), fy = Math.sin(c.ang);
  const fwd = c.vx * fx + c.vy * fy, lat = -c.vx * fy + c.vy * fx;
  // a carroceria inclina nas curvas e "agacha" ao acelerar/frear
  const acel = dt > 0 ? (fwd - lastFwd) / dt : 0; lastFwd = fwd;
  const corpo = player.userData.corpo;
  corpo.rotation.x += (THREE.MathUtils.clamp(-lat * 0.0007, -0.13, 0.13) - corpo.rotation.x) * Math.min(1, dt * 10);
  corpo.rotation.z += (THREE.MathUtils.clamp(-acel * 0.00006, -0.06, 0.06) - corpo.rotation.z) * Math.min(1, dt * 6);
  const wh = player.userData.wheels;
  // no 3D o ângulo do carro é invertido (rotation.y = -ang), então o esterço também
  wh[0].rotation.y = wh[1].rotation.y = -(c.steer || 0) * 0.45;
  for (const w of wh) w.rotation.z -= (fwd * S / 0.23) * dt;
  player.userData.freio.visible = !!c.braking;
  player.userData.flame.visible = !!c.nitroOn;
  if (c.nitroOn) { const s = 1.2 + Math.random() * 0.9; player.userData.flame.scale.set(s, s, 1); }
  player.visible = !(c.invul > 0 && Math.floor(now / 100) % 2);
  underglow.material.opacity = 0.7 + Math.sin(now / 300) * 0.2;

  syncAgents(traffic.concat(G.cops), now);

  // marcador
  marker.visible = mostrarAlvo;
  if (mostrarAlvo) {
    marker.position.set(alvoNode.x * S, 0, alvoNode.y * S);
    if (markerColor !== corAlvo) {
      markerColor = corAlvo;
      for (const k of ['beam', 'ring', 'disc']) marker.userData[k].material.color.set(corAlvo);
      arrow.children[0].material.color.set(corAlvo);
    }
    const pulse = (Math.sin(now / 250) + 1) / 2;
    marker.userData.ring.rotation.y = now / 600;
    marker.userData.ring.scale.setScalar(1 + pulse * 0.12);
    marker.userData.beam.material.opacity = 0.15 + pulse * 0.12;
    const txt = alvo.nome.toUpperCase();
    if (txt !== markerLabelTxt || !markerLabel || markerLabel.userData.cor !== corAlvo) {
      if (markerLabel) scene.remove(markerLabel);
      markerLabel = textSprite('▼ ' + txt, corAlvo, 1.5); markerLabel.userData.cor = corAlvo; markerLabelTxt = txt;
      markerLabel.material.fog = false;
      scene.add(markerLabel);
    }
    markerLabel.visible = true;
    markerLabel.position.set(alvoNode.x * S, 9 + pulse * 0.6, alvoNode.y * S);
  } else if (markerLabel) markerLabel.visible = false;

  // seta flutuante apontando para o alvo
  const dx = alvoNode.x - c.x, dy = alvoNode.y - c.y, dist = Math.hypot(dx, dy);
  arrow.visible = mostrarAlvo && G.estado === 'play' && dist > 260 && !G.cine;
  arrow.position.set(c.x * S, 1.55 + Math.sin(now / 200) * 0.08, c.y * S);
  arrow.rotation.set(0, -Math.atan2(dy, dx), 0);

  // água, barcos, sinais
  waterTex.offset.x = (now / 40000) % 1; waterTex.offset.y = (now / 90000) % 1;
  for (const { g, b } of boatMeshes) {
    g.position.y = Math.sin(now / 600 + b.x) * 0.12; g.rotation.z = Math.sin(now / 900 + b.y) * 0.04;
    if (b.fuga && G.estado !== 'cutscene') { g.position.x = b.x * S; g.position.z = b.y * S; g.rotation.y = -b.a; g.userData.wake.material.opacity = 0; }
  }
  atualizarFinal(G, now);
  for (const bc of beacons) bc.visible = Math.floor(now / 700 + bc.userData.blink) % 3 === 0;

  updateProps(G, dt);
  updatePeds(G, dt, now);
  updateSkids(st.skids);

  // partículas (vêm da simulação 2D)
  for (let i = 0; i < sprites.length; i++) {
    const sp = sprites[i], p = particles[i];
    if (!p) { sp.visible = false; continue; }
    sp.visible = true;
    const k = Math.max(0, p.life / p.max);
    sp.position.set(p.x * S, p.smoke ? 0.3 + (1 - k) * 0.8 : 0.4 + (1 - k) * 1.5, p.y * S);
    const s = (p.smoke ? p.size * (2 - k) : p.size * 1.5) * S * 2.2;
    sp.scale.set(s, s, 1);
    sp.material.color.set(p.smoke ? '#9a94b0' : p.color);
    sp.material.blending = p.smoke ? THREE.NormalBlending : THREE.AdditiveBlending;
    sp.material.opacity = p.smoke ? k * 0.35 : k;
  }

  updateCamera(G, dt, shake, now);

  // ajuste automático de qualidade em PCs fracos
  if (!perfChecked && G.estado === 'play') {
    perfFrames++; perfTime += dt;
    if (perfTime > 4) {
      perfChecked = true;
      const fps = perfFrames / perfTime;
      if (fps < 38) { setBloom(false); renderer.setPixelRatio(1); resize(); if (W_.onQuality) W_.onQuality(false); }
    }
  }

  if (bloomOn) composer.render(); else renderer.render(scene, camera);
}

window.Render3D = {
  init, frame,
  alternarCamera() { camMode = camMode === 'chase' ? 'top' : 'chase'; return camMode; },
  alternarQualidade() { setBloom(!bloomOn); renderer.setPixelRatio(bloomOn ? Math.min(window.devicePixelRatio || 1, 1.5) : 1); resize(); return bloomOn; },
  info() { return { ...renderer.info.render, bloom: bloomOn, pr: renderer.getPixelRatio(), peds: peds.length, ped0: peds[0] && posPed(peds[0], peds[0].s), pedVis: pedBody && pedBody.visible, pedCount: pedBody && pedBody.count }; },
  mostrar(on) { if (canvas3d) canvas3d.style.display = on ? 'block' : 'none'; },
  resetCamera(G) {
    camAng = G.car.ang;
    camPos.set(G.car.x * S - Math.cos(camAng) * 7, 3, G.car.y * S - Math.sin(camAng) * 7);
    camLook.set(G.car.x * S, 0.9, G.car.y * S);
  },
};
window.dispatchEvent(new Event('render3d-ready'));
