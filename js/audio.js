/*
 * audio.js — trilha sonora e efeitos gerados 100% em código (Web Audio API).
 * Nenhum arquivo de áudio externo: sem problema de direitos autorais.
 *
 * Rádio do carro com 2 estações procedurais (synthwave) + efeitos sonoros.
 */
const Som = (() => {
  let ctx = null, master, musicBus, sfxBus, musicFilter, noiseBuf;
  let engOsc, engOsc2, engGain, engFilter;
  let muted = false, station = 0, step = 0, nextTime = 0, timerId = null, tension = 0;
  let squealGain = null, sirenGain = null, sirenLevel = 0;

  const ESTACOES = [
    {
      nome: 'NEON FM 88.1', bpm: 104,
      // Am – F – C – G (graus em MIDI)
      acordes: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      baixo: [45, 41, 48, 43],
      bassPat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      arpType: 'square',
    },
    {
      nome: 'RÁDIO QUEBRADA 97.3', bpm: 126,
      // Dm – Bb – F – C
      acordes: [[62, 65, 69], [58, 62, 65], [53, 57, 60], [60, 64, 67]],
      baixo: [38, 34, 41, 36],
      bassPat: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0],
      kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      arpType: 'sawtooth',
    },
    { nome: 'RÁDIO DESLIGADO' },
  ];

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    musicFilter = ctx.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 9000;
    musicBus = ctx.createGain(); musicBus.gain.value = 0.32;
    musicBus.connect(musicFilter); musicFilter.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Motor: duas ondas dente-de-serra levemente desafinadas + filtro
    engFilter = ctx.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 400;
    engGain = ctx.createGain(); engGain.gain.value = 0;
    engOsc = ctx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 45;
    engOsc2 = ctx.createOscillator(); engOsc2.type = 'square'; engOsc2.frequency.value = 22.6;
    engOsc.connect(engFilter); engOsc2.connect(engFilter); engFilter.connect(engGain); engGain.connect(sfxBus);
    engOsc.start(); engOsc2.start();

    // Pneu cantando: ruído contínuo filtrado, volume controlado pela derrapagem
    const sq = ctx.createBufferSource(); sq.buffer = noiseBuf; sq.loop = true;
    const sqF = ctx.createBiquadFilter(); sqF.type = 'bandpass'; sqF.frequency.value = 2400; sqF.Q.value = 6;
    squealGain = ctx.createGain(); squealGain.gain.value = 0;
    sq.connect(sqF); sqF.connect(squealGain); squealGain.connect(sfxBus); sq.start();

    // Sirene contínua: oscilador com frequência modulada (sobe e desce)
    const so = ctx.createOscillator(); so.type = 'square'; so.frequency.value = 820;
    const lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 0.55;
    const lfoG = ctx.createGain(); lfoG.gain.value = 230;
    lfo.connect(lfoG); lfoG.connect(so.frequency);
    const soF = ctx.createBiquadFilter(); soF.type = 'lowpass'; soF.frequency.value = 2200;
    sirenGain = ctx.createGain(); sirenGain.gain.value = 0;
    so.connect(soF); soF.connect(sirenGain); sirenGain.connect(sfxBus); so.start(); lfo.start();

    nextTime = ctx.currentTime + 0.1;
    timerId = setInterval(schedule, 25);
  }

  // ---------- Instrumentos ----------
  function tone(freq, t, dur, type = 'sine', vol = 0.2, bus = musicBus, glideTo = null) {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, freq, type = 'highpass', vol = 0.2, bus = musicBus) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.05);
  }
  const kick = (t) => tone(150, t, 0.25, 'sine', 0.9, musicBus, 40);
  const snare = (t) => { noise(t, 0.18, 1800, 'bandpass', 0.5); tone(200, t, 0.08, 'triangle', 0.25); };
  const hat = (t, v = 0.12) => noise(t, 0.04, 7000, 'highpass', v);

  function schedule() {
    if (!ctx) return;
    const st = ESTACOES[station];
    if (!st.bpm) { nextTime = ctx.currentTime + 0.1; return; }
    const sixteenth = 60 / st.bpm / 4;
    while (nextTime < ctx.currentTime + 0.12) {
      const s = step % 16, bar = Math.floor(step / 16) % 4;
      const t = nextTime;
      if (st.kick[s]) kick(t);
      if (st.snare[s]) snare(t);
      if (st.hat[s] || (tension >= 3 && s % 2 === 1)) hat(t, s % 4 === 2 ? 0.16 : 0.09);
      if (st.bassPat[s]) {
        const oct = (s % 8 === 6) ? 12 : 0;
        tone(mtof(st.baixo[bar] + oct), t, sixteenth * 1.8, 'sawtooth', 0.22);
      }
      const ac = st.acordes[bar];
      const arpNote = ac[s % 3] + ((Math.floor(s / 3) % 2) ? 12 : 0);
      tone(mtof(arpNote), t, sixteenth * 0.9, st.arpType, 0.045);
      if (s === 0) ac.forEach((n) => tone(mtof(n - 12), t, sixteenth * 15, 'triangle', 0.05));
      if (tension >= 1 && s % 8 === 4) tone(mtof(ac[0] + 24), t, sixteenth * 2, 'sine', 0.04);
      nextTime += sixteenth;
      step++;
    }
  }

  // ---------- Efeitos ----------
  const now = () => ctx.currentTime;
  const api = {
    init,
    get estacao() { return ESTACOES[station].nome; },
    trocarEstacao() { station = (station + 1) % ESTACOES.length; step = 0; if (ctx) nextTime = ctx.currentTime + 0.05; return ESTACOES[station].nome; },
    alternarMudo() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, now(), 0.05); return muted; },
    get mudo() { return muted; },
    setTensao(n) {
      tension = n;
      if (musicFilter) musicFilter.frequency.setTargetAtTime(n >= 4 ? 2500 : 9000, now(), 0.4);
    },
    abafar(on) { if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.12 : 0.32, now(), 0.2); },
    motor(ratio, ativo) {
      if (!ctx) return;
      const r = Math.min(1, Math.abs(ratio));
      engOsc.frequency.setTargetAtTime(42 + r * 120, now(), 0.05);
      engOsc2.frequency.setTargetAtTime(21 + r * 60, now(), 0.05);
      engFilter.frequency.setTargetAtTime(300 + r * 900, now(), 0.05);
      engGain.gain.setTargetAtTime(ativo ? 0.05 + r * 0.06 : 0, now(), 0.08);
    },
    click() { if (ctx) tone(1400, now(), 0.04, 'square', 0.08, sfxBus); },
    tick() { if (ctx) tone(2200 + Math.random() * 800, now(), 0.02, 'square', 0.03, sfxBus); },
    acerto() {
      if (!ctx) return;
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, now() + i * 0.07, 0.25, 'square', 0.12, sfxBus));
    },
    erro() {
      if (!ctx) return;
      tone(160, now(), 0.35, 'sawtooth', 0.25, sfxBus, 70);
      tone(110, now() + 0.12, 0.4, 'sawtooth', 0.25, sfxBus, 50);
    },
    batida(intensidade = 1) {
      if (!ctx) return;
      noise(now(), 0.25, 900, 'lowpass', 0.5 * intensidade, sfxBus);
      tone(90, now(), 0.15, 'sine', 0.4 * intensidade, sfxBus, 40);
    },
    sirene() {
      if (!ctx) return;
      const t = now();
      for (let i = 0; i < 3; i++) {
        tone(720, t + i * 0.5, 0.25, 'square', 0.07, sfxBus, 960);
        tone(960, t + i * 0.5 + 0.25, 0.25, 'square', 0.07, sfxBus, 720);
      }
    },
    fase() {
      if (!ctx) return;
      const t = now();
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.52], [1047, 0.64]].forEach(([f, d]) => {
        tone(f, t + d, 0.35, 'sawtooth', 0.09, sfxBus); tone(f / 2, t + d, 0.35, 'triangle', 0.12, sfxBus);
      });
      kick(t); kick(t + 0.36);
    },
    vitoria() {
      if (!ctx) return;
      const t = now();
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.1, 0.6, 'square', 0.08, sfxBus));
    },
    derrota() {
      if (!ctx) return;
      const t = now();
      [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * 0.25, 0.4, 'sawtooth', 0.15, sfxBus));
    },
    dica() { if (ctx) tone(880, now(), 0.3, 'sine', 0.12, sfxBus, 1320); },
    pneu(v) { if (squealGain) squealGain.gain.setTargetAtTime(Math.min(1, v) * 0.16, now(), 0.05); },
    sireneProx(v) { sirenLevel = v; if (sirenGain) sirenGain.gain.setTargetAtTime(Math.min(1, v) * 0.05, now(), 0.15); },
    get sireneAtual() { return sirenLevel; },
    buzina() {
      if (!ctx) return;
      tone(392, now(), 0.45, 'square', 0.1, sfxBus); tone(494, now(), 0.45, 'square', 0.08, sfxBus);
    },
    turbo() {
      if (!ctx) return;
      noise(now(), 0.6, 1200, 'bandpass', 0.35, sfxBus);
      tone(120, now(), 0.5, 'sawtooth', 0.12, sfxBus, 420);
    },
  };
  return api;
})();
