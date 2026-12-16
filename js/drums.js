/* Guitar Sound Hack · Laboratorio de Batería (V1.4l): kit HUD, kits por estilo, beat machine, 40 rudimentos, metrónomo, afinador */
(function (G) {
  'use strict';
  const A = G.Audio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, txt) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; };
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const V = () => G.Violin;

  /* ---------- piezas ---------- */
  const P = {
    hhc: { n: 'HH cerrado', c: '#ec4899', x: 125, y: 255, r: 88, cym: 1, key: 'C' },
    hho: { n: 'HH abierto', c: '#a78bfa', x: 205, y: 385, r: 76, cym: 1, key: 'V' },
    crash: { n: 'Crash', c: '#f97316', x: 310, y: 160, r: 108, cym: 1, key: 'B' },
    t1: { n: 'Tom 1', c: '#22d3ee', x: 505, y: 150, r: 74, key: 'A' },
    t2: { n: 'Tom 2', c: '#3b82f6', x: 655, y: 150, r: 74, key: 'S' },
    ride: { n: 'Ride', c: '#ef4444', x: 850, y: 195, r: 118, cym: 1, key: 'N' },
    snare: { n: 'Caja', c: '#facc15', x: 400, y: 385, r: 96, key: 'X' },
    kick: { n: 'Bombo', c: '#4ade80', x: 575, y: 450, r: 78, key: 'Z', kick: 1 },
    t3: { n: 'Tom 3', c: '#818cf8', x: 760, y: 410, r: 92, key: 'D' }
  };
  const ROWS = ['crash', 'ride', 'hhc', 'hho', 't1', 't2', 't3', 'snare', 'kick'];

  /* ---------- kits de sonido por estilo ---------- */
  const KITS = {
    rock: { n: 'Rock', ico: '🤘', k: [58, 135, .42, .55], s: [195, .24, 1, .8], t: [215, 165, 118], td: .5, h: [7000, .045, .55], cr: [2, 1.3], room: .2 },
    reggae: { n: 'Reggae roots', ico: '🇯🇲', k: [50, 95, .3, .2], s: [265, .13, .55, 1], t: [170, 125, 88], td: .32, h: [6200, .05, .5], cr: [1.3, 1], room: .1 },
    pop: { n: 'Pop', ico: '🎤', k: [64, 125, .3, .6], s: [215, .17, .9, .9], t: [235, 175, 125], td: .34, h: [8000, .04, .45], cr: [1.5, 1.1], room: .09 },
    ska: { n: 'Ska', ico: '🎺', k: [66, 140, .26, .65], s: [290, .14, .8, 1.15], t: [260, 200, 150], td: .3, h: [8500, .035, .35], cr: [1.3, 1], room: .07 },
    jazz: { n: 'Jazz', ico: '🎷', k: [72, 118, .22, .15], s: [245, .2, .4, .5], t: [300, 235, 180], td: .6, h: [6000, .05, .65], cr: [1.8, 2], room: .22 },
    funk: { n: 'Funk', ico: '🕺', k: [60, 120, .24, .55], s: [225, .15, .9, 1.1], t: [220, 170, 125], td: .4, h: [7500, .04, .45], cr: [1.5, 1.1], room: .1 },
    blues: { n: 'Blues', ico: '🎸', k: [55, 110, .46, .3], s: [180, .27, .8, .7], t: [190, 140, 100], td: .58, h: [6500, .05, .6], cr: [2, 1.5], room: .24 },
    metal: { n: 'Metal', ico: '⚡', k: [56, 150, .22, 1], s: [215, .24, 1.1, 1.2], t: [190, 140, 95], td: .62, h: [8000, .04, .5], cr: [2.4, 1.5], room: .14 },
    worship: { n: 'Worship', ico: '🙏', k: [58, 110, .4, .25], s: [200, .3, .7, .6], t: [200, 150, 108], td: .65, h: [6800, .05, .6], cr: [2.4, 1.6], room: .32 }
  };
  const KEYS = Object.keys(KITS);

  /* ---------- motor de sonido ---------- */
  let ctx, out, nbuf, wet, openV = null;
  const S = { sub: 'kit', bpm: 100, swing: 0, n: 16, rows: {}, mute: {}, preset: 'rock', rud: 'para', rcat: 'Rolls', kit: 'rock', tp: 'snare', tune: {} };
  Object.assign(S, load('gsh-dr', {}));
  if (!KITS[S.kit]) S.kit = 'rock';
  const K = () => KITS[S.kit];
  function init() {
    A.init(); ctx = A.getCtx(); if (!ctx || out) return;
    out = ctx.createGain(); out.gain.value = .9; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = .004; out.connect(comp); comp.connect(A.getMaster());
    nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const L = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2) * (i < 300 ? i / 300 : 1); }
    const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); out.connect(cv); cv.connect(wet); wet.connect(A.getMaster());
  }
  function bus(vel, pan) { const g = ctx.createGain(); g.gain.value = vel; let n = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; } n.connect(out); return g; }
  function noise(t, dur, g, type, f, q) { const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7; s.connect(fl); fl.connect(g); s.start(t, Math.random()); s.stop(t + dur + .05); }
  function nz(t, dur, peak, type, f, q, d) { const g = ctx.createGain(); env(g, t, .001, peak, dur); g.connect(d); noise(t, dur, g, type, f, q); }
  function env(g, t, a, peak, dur) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); }
  function tone(t, type, f0, f1, dur, peak, dest, drop) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + Math.min(drop || .15, dur)); env(g, t, .002, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05); }
  const MET = [205.3, 304.4, 369.6, 522.7, 540.1, 800.2];
  function metal(t, dur, peak, hp, mult, dest, q) { const g = ctx.createGain(); env(g, t, .001, peak, dur); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; f.Q.value = q || .8; g.connect(f); f.connect(dest); MET.forEach(m => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = m * mult * (1 + (Math.random() - .5) * .01); const og = ctx.createGain(); og.gain.value = .1; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + .05); }); }
  /* ---------- muestras reales del usuario (IndexedDB) ---------- */
  const SM = {}, rr = {};
  const idb = () => new Promise((ok, no) => { const q = indexedDB.open('gsh-drums', 1); q.onupgradeneeded = () => q.result.createObjectStore('s', { autoIncrement: true }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const dbAll = async () => { const d = await idb(); return new Promise(ok => { const r = d.transaction('s').objectStore('s').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); }); };
  const dbPut = async (o) => { const d = await idb(); return new Promise(ok => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').add(o); t.oncomplete = ok; t.onerror = ok; }); };
  const dbClear = async () => { const d = await idb(); return new Promise(ok => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').clear(); t.oncomplete = ok; t.onerror = ok; }); };
  function pieceOf(name) {
    const n = name.toLowerCase();
    if (/kick|bombo|\bbd\b|\bkd\b|bassdrum/.test(n)) return 'kick'; if (/snare|caja|\bsn\b|\bsd\b/.test(n)) return 'snare';
    if (/(open|\bop\b|ohh|hho)/.test(n) && /(hat|hh|hho|ohh)/.test(n)) return 'hho'; if (/hat|hh|hihat/.test(n)) return 'hhc';
    if (/crash/.test(n)) return 'crash'; if (/ride/.test(n)) return 'ride';
    if (/tom|floor/.test(n)) { if (/floor|low|piso|\b3\b|tom.?3/.test(n)) return 't3'; if (/mid|\b2\b|tom.?2/.test(n)) return 't2'; return 't1'; }
    return null;
  }
  async function useSamples(list) { init(); let c = 0; for (const o of list) { try { const b = await ctx.decodeAudioData(o.data.slice(0)); (SM[o.id] = SM[o.id] || []).push(b); c++; } catch (e) { } } return c; }
  async function loadSaved() { try { const l = await dbAll(); if (l.length) { init(); await useSamples(l); } } catch (e) { } smStatus(); }
  const smCount = () => Object.keys(SM).filter(k => SM[k].length).length;
  function smStatus() { const e = $('#dr-smst'); if (e) e.textContent = smCount() ? `Usando muestras reales en ${smCount()} de 9 piezas (${Object.keys(SM).filter(k => SM[k].length).map(k => P[k].n).join(', ')}). Lo que falte suena sintetizado.` : 'Ahora suenan sintetizados. Carga tus muestras de batería real para sonido acústico.'; }
  async function pickFiles(files) { const list = []; for (const f of files) { const id = pieceOf(f.name); if (!id) continue; list.push({ id, data: await f.arrayBuffer(), name: f.name }); } if (!list.length) { const e = $('#dr-smst'); if (e) e.textContent = 'No reconocí ningún nombre de archivo (usa kick, snare, hihat, open hat, crash, ride, tom1, tom2, floor tom).'; return; } for (const o of list) await dbPut(o); await useSamples(list); smStatus(); }
  function playS(id, t, d) {
    const arr = SM[id]; if (!arr || !arr.length) return false; const b = arr[(rr[id] = (rr[id] || 0) + 1) % arr.length], sr = ctx.createBufferSource(), g = ctx.createGain();
    sr.buffer = b; sr.playbackRate.value = 1 + (Math.random() - .5) * .01; sr.connect(g); g.connect(d);
    if (id === 'hhc' && openV) { try { openV.gain.setTargetAtTime(0, t, .012); } catch (e) { } openV = null; } if (id === 'hho') { if (openV) { try { openV.gain.setTargetAtTime(0, t, .012); } catch (e) { } } openV = g; }
    sr.start(t); return true;
  }
  function hit(id, t, vel, pan) {
    init(); if (!ctx) return; const k = K(); wet.gain.value = k.room; t = Math.max(t || 0, ctx.currentTime); vel = (vel == null ? .85 : vel) * (0.94 + Math.random() * .12);
    const d = bus(vel, pan), r = 1 + (Math.random() - .5) * .006;
    if (playS(id, t, d)) return;
    switch (id) {
      case 'kick': { const [f, f0, dec, clk] = k.k; tone(t, 'sine', f0 * r, f * r, dec, 1.05, d, .07); tone(t, 'triangle', f * 2, f * 1.3, dec * .35, .22, d, .05); nz(t, .014, .5 * clk, 'bandpass', 3200, 1.2, d); nz(t, .07, .35, 'lowpass', 200, .7, d); } break;
      case 'snare': { const [f, dec, wire, snap] = k.s, gh = vel < .5 ? .6 : 1; tone(t, 'sine', f * 1.25 * r, f * r, .14, .6, d, .03); tone(t, 'triangle', f * 1.9 * r, f * 1.7, .08, .22, d, .03); tone(t, 'sine', f * 2.6, f * 2.5, .05, .1, d, .02);
        nz(t, dec, .55 * wire * gh, 'bandpass', 4800, .5, d); nz(t, dec * .7, .28 * wire * gh, 'bandpass', 2200, .6, d); nz(t, .014, .42 * snap, 'highpass', 3000, .7, d); } break;
      case 'hhc': { const [hp, dc] = k.h; if (openV) { try { openV.gain.setTargetAtTime(0, t, .01); } catch (e) { } openV = null; } metal(t, dc + .015, .32, hp, 2.2, d); nz(t, dc, .3, 'bandpass', hp * 1.35, .9, d); nz(t, .008, .2, 'highpass', 9000, .7, d); } break;
      case 'hho': { const [hp, , od] = k.h; metal(t, .35 + od, .3, hp, 2.2, d); nz(t, .3 + od, .26, 'bandpass', hp * 1.35, .8, d); const g = ctx.createGain(); g.gain.value = 1; openV = g; } break;
      case 'crash': metal(t, k.cr[0] * .9, .38, 3000, 1.4, d, .5); nz(t, k.cr[0], .42, 'bandpass', 6500, .4, d); nz(t, .03, .3, 'highpass', 5000, .6, d); break;
      case 'ride': metal(t, k.cr[1] * .8, .26, 5200, 1.9, d, 1); tone(t, 'sine', 3400, 3300, .45, .09, d); nz(t, .12, .12, 'highpass', 9000, .7, d); nz(t, .02, .2, 'bandpass', 4500, 1, d); break;
      case 't1': case 't2': case 't3': { const f = k.t[+id[1] - 1] * r, dec = k.td; [[1, 1, 1], [1.58, .3, .55], [2.3, .15, .35], [3.1, .07, .22]].forEach(([m, a, dd]) => tone(t, 'sine', f * m * 1.22, f * m, dec * dd, a * .8, d, .07));
        tone(t, 'triangle', f * .5, f * .48, dec * .5, .25, d, .08); nz(t, .018, .38, 'bandpass', 1900, .8, d); nz(t, .05, .22, 'lowpass', 500, .7, d); nz(t, dec * .25, .08, 'bandpass', 3000, .6, d); } break;
    }
  }

  /* ---------- ritmos y secuenciador ---------- */
  const rowOf = (s, n) => { const a = []; for (let i = 0; i < n; i++) { const c = s[i] || '.'; a.push(c === 'x' ? 1 : c === 'X' ? 2 : c === 'g' ? 3 : 0); } return a; };
  const PRE = {
    rock: ['Rock · básico', 16, 100, 'rock', { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }],
    rock16: ['Rock · 16avos', 16, 90, 'rock', { hhc: 'xxxxxxxxxxxxxxxx', snare: '....x.......x...', kick: 'x.....x...x.....', crash: 'X...............' }],
    pop: ['Pop · disco', 16, 118, 'pop', { hhc: 'x...x...x...x...', hho: '..x...x...x...x.', snare: '....x.......x...', kick: 'x...x...x...x...' }],
    worship: ['Worship · suave', 16, 72, 'worship', { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....', crash: 'X...............' }],
    worship2: ['Worship · crescendo', 16, 78, 'worship', { ride: 'x.x.x.x.x.x.x.x.', snare: '....X.......X...', kick: 'x.x.....x.x.....', t3: '..............x.' }],
    blues: ['Blues · shuffle', 12, 96, 'blues', { hhc: 'x.xx.xx.xx.x', snare: '...x.....x..', kick: 'x.....x.....' }],
    slow: ['Blues · lento 12/8', 12, 60, 'blues', { hhc: 'xxxxxxxxxxxx', snare: '...x.....x..', kick: 'x.....x.....', crash: 'X...........' }],
    funk: ['Funk', 16, 100, 'funk', { hhc: 'xxxxxxxxxxxxxxxx', snare: '....X..g.g..X..g', kick: 'x..x..x...x.x...' }],
    reggae: ['Reggae · one drop', 16, 76, 'reggae', { hhc: 'x.x.x.x.x.x.x.x.', snare: '........x.......', kick: '........x.......' }],
    reggae2: ['Reggae · rockers', 16, 80, 'reggae', { hhc: 'x.x.x.x.x.x.x.x.', snare: '........x.......', kick: 'x.......x.......' }],
    ska: ['Ska', 16, 150, 'ska', { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x...x...x...x...' }],
    jazz: ['Jazz · swing', 12, 120, 'jazz', { ride: 'x..x.xx..x.x', hhc: '...x.....x..', kick: 'g..g..g..g..', snare: '..g.........' }],
    bossa: ['Bossa nova', 16, 110, 'jazz', { hhc: 'x.x.x.x.x.x.x.x.', snare: 'x..x..x...x..x..', kick: 'x..x.x..x..x.x..' }],
    hiphop: ['Hip-hop', 16, 88, 'pop', { hhc: 'x.x.x.x.x.x.xxx.', snare: '....x.......x...', kick: 'x.....x...x.....' }],
    metal: ['Metal · doble bombo', 16, 140, 'metal', { hhc: 'x...x...x...x...', snare: '....x.......x...', kick: 'xxxxxxxxxxxxxxxx', crash: 'X...............' }]
  };
  function loadPreset(k) { const p = PRE[k]; S.preset = k; S.n = p[1]; S.bpm = p[2]; S.kit = p[3]; S.rows = {}; ROWS.forEach(r => S.rows[r] = rowOf(p[4][r] || '', p[1])); S.mute = {}; }
  if (!S.rows || ROWS.some(r => !S.rows[r])) loadPreset('rock');
  const Seq = { on: false, timer: 0, next: 0, step: 0 };
  const VEL = { 1: .8, 2: 1.12, 3: .32 };
  function seqStart() { init(); if (!ctx || Seq.on) return; Seq.on = true; Seq.next = ctx.currentTime + .08; Seq.step = 0; Seq.timer = setInterval(sched, 25); sync(); }
  function seqStop() { if (!Seq.on) return; Seq.on = false; clearInterval(Seq.timer); $$('.dr-c.now,.dr-nums i.now').forEach(c => c.classList.remove('now')); const b = $('#b-hud'); if (b) b.dataset.p = 0; const ph = $('#dr-ph'); if (ph) ph.style.opacity = 0; $$('#b-leds .mled').forEach(x => x.classList.remove('now')); sync(); }
  function sched() {
    const dur = 60 / S.bpm / (S.n === 12 ? 3 : 4);
    while (Seq.next < ctx.currentTime + .12) {
      const i = Seq.step % S.n, t = Seq.next + (S.n === 16 && i % 2 ? S.swing * dur : 0), wait = Math.max(0, (t - ctx.currentTime) * 1000);
      ROWS.forEach(r => { const v = S.rows[r][i]; if (v && !S.mute[r]) { hit(r, t, VEL[v]); setTimeout(() => flash(r, VEL[v]), wait); } });
      setTimeout(() => { if (Seq.on) mark(i); }, wait);
      Seq.next += dur; Seq.step++;
    }
  }
  function mark(i) {
    $$('.dr-c.now,.dr-nums i.now').forEach(c => c.classList.remove('now')); $$(`.dr-c[data-i="${i}"],.dr-nums i[data-i="${i}"]`).forEach(c => c.classList.add('now')); const ni = $(`.dr-nums i[data-i="${i}"]`), ph = $('#dr-ph'); if (ni && ph) { ph.style.opacity = 1; const gr = ph.parentElement.getBoundingClientRect(), nr = ni.getBoundingClientRect(); ph.style.left = (nr.left - gr.left - 3) + 'px'; ph.style.width = (nr.width + 6) + 'px'; }
    $$('#b-leds .mled').forEach((d, k) => d.classList.toggle('now', k === i)); const f = $('#b-hud-fl'); if (f && i % (S.n === 12 ? 3 : 4) === 0) { f.classList.remove('go'); void f.getBoundingClientRect(); f.classList.add('go'); f.dataset.a = i === 0 ? 1 : 0; }
  }
  function sync() { const b = $('#dr-go'); if (b) { b.textContent = Seq.on ? '■ Detener' : '▶ Reproducir'; b.classList.toggle('on', Seq.on); } }

  /* ---------- efectos visuales del kit ---------- */
  let hits = 0;
  function flash(id, vel) {
    const g = $('#dr-kit [data-p="' + id + '"]'); if (!g) return; g.classList.remove('hit'); void g.getBoundingClientRect(); g.classList.add('hit');
    const p = P[id], fx = $('#dr-fx'); if (fx) {
      const rp = el('circle', { cx: p.x, cy: p.y, r: p.kick ? 70 : p.r * .8, class: 'rip', style: `--c:${p.c}` }); fx.appendChild(rp); setTimeout(() => rp.remove(), 800);
      for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, d = 60 + Math.random() * 90, s = el('circle', { cx: p.x, cy: p.y, r: 2 + Math.random() * 2.5, class: 'spk', style: `--c:${p.c};--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px` }); fx.appendChild(s); setTimeout(() => s.remove(), 700); }
    }
    const ln = $('#dr-last'); if (ln) { ln.textContent = p.n; ln.style.color = p.c; ln.style.textShadow = `0 0 18px ${p.c}`; hits++; $('#dr-cnt').textContent = hits; }
    const m = $(`#dr-mt [data-p="${id}"]`); if (m) { m.style.transition = 'none'; m.style.setProperty('--lv', Math.min(1, .55 + (vel || .8) * .45)); void m.offsetWidth; m.style.transition = ''; m.style.setProperty('--lv', 0); }
  }

  /* ---------- UI general ---------- */
  const SUBS = [['kit', '🥁 Kit'], ['beats', '🎛 Beat machine'], ['rud', '🥢 Rudimentos'], ['metro', '⏱ Metrónomo'], ['tune', '🎚 Afinador']];
  const hero = (ico, t, sub) => `<div class="vn-hero stag" style="--i:0"><span class="vn-hico">${ico}</span><div><h2>${t}</h2><p>${sub}</p></div><i class="vn-hwave"></i></div>`;
  const kitChips = (id) => `<div class="dr-kits" id="${id}">${KEYS.map(k => `<button data-k="${k}" class="${k === S.kit ? 'on' : ''}"><i>${KITS[k].ico}</i>${KITS[k].n}</button>`).join('')}</div>`;
  function bindKit(id, after) { const h = $('#' + id); if (!h) return; h.onclick = e => { const b = e.target.closest('button'); if (!b) return; S.kit = b.dataset.k; save('gsh-dr', S); $$('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b)); init(); if (ctx) wet.gain.value = K().room; const kn = $('#dr-kn'); if (kn) kn.textContent = K().n; const busy = Seq.on || Rud.on || (V() && V().Met.on); if (!busy) { hit('snare', 0, .8); flash('snare', .8); hit('kick', ctx ? ctx.currentTime + .22 : 0, .9); setTimeout(() => flash('kick', .9), 220); } save('gsh-dr', S); after && after(); }; }
  function ring(id, n, r, cls) { const g = $('#' + id); if (!g) return; const hp = V().hpt; g.innerHTML = Array.from({ length: n }, (_, i) => { const q = hp(i * 360 / n, r); return `<circle class="mled ${cls || ''}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${n > 16 ? 3.6 : 5}"/>`; }).join(''); }
  let root;
  function initUI() {
    root = $('#tab-drums'); root.innerHTML = `<div class="toolbar"><div class="seg" id="dr-sub">${SUBS.map(s => `<button data-s="${s[0]}">${s[1]}</button>`).join('')}</div></div><div id="dr-body"></div>`;
    $('#dr-sub').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.s); };
    show(S.sub); loadSaved();
    let prev = document.body.dataset.tab; new MutationObserver(() => { const t = document.body.dataset.tab; if (prev === 'drums' && t !== 'drums') stopAll(); prev = t; }).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
    document.addEventListener('keydown', e => { if (document.body.dataset.tab !== 'drums' || S.sub !== 'kit' || e.repeat || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; const k = e.key.toUpperCase(), id = Object.keys(P).find(x => P[x].key === k) || (e.code === 'Space' ? 'kick' : null); if (id) { e.preventDefault(); hit(id, 0, .9); flash(id, .9); } });
  }
  function stopAll() { seqStop(); Rud.stop(); tun.stop(); if (V()) V().Met.stop(); }
  function show(s) {
    if (s !== S.sub) stopAll();
    S.sub = s; save('gsh-dr', S); $$('#dr-sub button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
    const b = $('#dr-body'); b.innerHTML = ''; b.className = 'dr-' + s; ({ kit, beats, rud, metro: m => V().metro(m), tune: tuner }[s])(b);
    b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap');
  }

  /* ---- Kit táctil HUD ---- */
  function floorSvg(svg) {
    svg.appendChild(el('defs', {})); const gx = 500, gy = 280;
    for (let x = 0; x <= 1000; x += 50) svg.appendChild(el('line', { x1: x, y1: 0, x2: x, y2: 560, stroke: 'rgba(120,135,230,.06)' }));
    for (let y = 0; y <= 560; y += 50) svg.appendChild(el('line', { x1: 0, y1: y, x2: 1000, y2: y, stroke: 'rgba(120,135,230,.06)' }));
    [90, 170, 250, 330, 410].forEach((r, i) => svg.appendChild(el('circle', { cx: gx, cy: gy, r, fill: 'none', stroke: i % 2 ? 'rgba(103,232,249,.10)' : 'rgba(167,139,250,.13)', 'stroke-width': 1.2, 'stroke-dasharray': i % 2 ? '2 8' : 'none' })));
    svg.appendChild(el('line', { x1: gx, y1: 0, x2: gx, y2: 560, stroke: 'rgba(103,232,249,.10)', 'stroke-dasharray': '4 8' })); svg.appendChild(el('line', { x1: 0, y1: gy, x2: 1000, y2: gy, stroke: 'rgba(103,232,249,.10)', 'stroke-dasharray': '4 8' }));
    svg.appendChild(el('circle', { cx: gx, cy: gy, r: 5, fill: 'rgba(103,232,249,.35)' }));
  }
  function drawPiece(svg, id) {
    const p = P[id], g = el('g', { class: 'pc', 'data-p': id, style: `--c:${p.c}` });
    const tickRing = (r, n) => { const tg = el('g', { class: 'tkr' }); let s = ''; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, big = i % 4 === 0; s += `<line x1="${p.x + Math.cos(a) * (r - (big ? 9 : 5))}" y1="${p.y + Math.sin(a) * (r - (big ? 9 : 5))}" x2="${p.x + Math.cos(a) * r}" y2="${p.y + Math.sin(a) * r}"/>`; } tg.innerHTML = s; return tg; };
    if (p.cym) {
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r + 10, fill: 'none', class: 'halo' }));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r, class: 'cy-body' }));
      [.86, .7, .54].forEach(k => g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r * k, fill: 'none', stroke: 'rgba(255,255,255,.06)', 'stroke-width': 1.5 })));
      g.appendChild(tickRing(p.r - 4, 36));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r, class: 'ring', fill: 'none', 'stroke-width': 3 }));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r * .3, class: 'bell' }));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: 7, fill: '#0b0e26', stroke: 'rgba(255,255,255,.4)' }));
    } else if (p.kick) {
      g.appendChild(el('rect', { x: p.x - 100, y: p.y - 72, width: 200, height: 144, rx: 34, class: 'halo', fill: 'none' }));
      g.appendChild(el('rect', { x: p.x - 92, y: p.y - 66, width: 184, height: 132, rx: 30, class: 'dm-body' }));
      g.appendChild(el('rect', { x: p.x - 82, y: p.y - 56, width: 164, height: 112, rx: 24, class: 'ring', fill: 'none', 'stroke-width': 4 }));
      g.appendChild(el('rect', { x: p.x - 22, y: p.y + 44, width: 44, height: 50, rx: 10, class: 'pedal' }));
    } else {
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r + 10, fill: 'none', class: 'halo' }));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r, class: 'dm-body' }));
      g.appendChild(tickRing(p.r - 2, 32));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r * .82, class: 'ring', fill: 'none', 'stroke-width': 5 }));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r * .55, class: 'head' }));
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r * .55, fill: 'none', stroke: 'rgba(255,255,255,.12)', 'stroke-dasharray': '2 5' }));
    }
    g.appendChild(el('text', { x: p.x, y: p.y + 4, 'text-anchor': 'middle', class: 'pl' }, p.n.toUpperCase()));
    g.appendChild(el('text', { x: p.x, y: p.y + 22, 'text-anchor': 'middle', class: 'pk' }, p.key));
    g.addEventListener('pointerdown', e => { e.preventDefault(); const v = .72 + .28 * Math.random(); hit(id, 0, v); flash(id, v); });
    svg.appendChild(g);
  }
  function drFs(on) {
    const w = $('#dr-stagew'); if (!w) { document.body.classList.remove('dr-fsb'); return; }
    w.classList.toggle('dr-full', on); document.body.classList.toggle('dr-fsb', on);
    if (on) { try { const r = w.requestFullscreen ? w.requestFullscreen() : null; if (r && r.catch) r.catch(() => { }); } catch (e) { } try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } window.scrollTo(0, 0); }
    else { try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { } try { screen.orientation.unlock(); } catch (e) { } }
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('dr-fsb')) drFs(false); });
  function kit(body) {
    body.innerHTML = hero('🥁', 'Kit de batería', 'Toca las piezas con el dedo o el mouse; también con el teclado (Z bombo, X caja, C/V hi-hat, B crash, N ride, A/S/D toms). Elige el sonido del kit según el estilo.') +
      `<div class="panel stag" style="--i:1"><div class="dr-kt"><small>SONIDO DEL KIT</small></div>${kitChips('dr-kits')}</div>
      <div class="panel stag dr-sm" style="--i:1"><div class="dr-kt"><small>SONIDOS REALES</small></div><div class="dr-ctlrow"><button class="btn ghost" id="dr-smload">📂 Cargar mis muestras</button><button class="btn ghost" id="dr-smclr">Quitar muestras</button><input type="file" id="dr-smf" accept="audio/*" multiple hidden></div><p class="muted" id="dr-smst"></p></div>
      <button class="btn vn-go dr-fsbtn" id="dr-fs">⛶ Tocar en pantalla completa</button>
      <div class="panel dr-stagewrap stag" id="dr-stagew" style="--i:2"><button class="dr-x" id="dr-x" aria-label="Salir de pantalla completa">✕</button><i class="dr-br a"></i><i class="dr-br b"></i><i class="dr-br c"></i><i class="dr-br d"></i>
        <div class="dr-hudbar"><div><small>KIT</small><b id="dr-kn">${K().n}</b></div><div class="mid"><small>ÚLTIMO GOLPE</small><b id="dr-last">—</b></div><div><small>GOLPES</small><b id="dr-cnt">0</b></div></div>
        <div class="dr-persp" id="dr-persp"><div class="dr-tilt" id="dr-tilt"><svg id="dr-floor" viewBox="0 0 1000 560" class="dr-svg dr-l0"></svg><svg id="dr-kit" viewBox="0 0 1000 560" class="dr-svg dr-l1"></svg><svg id="dr-fx" viewBox="0 0 1000 560" class="dr-svg dr-l2"></svg></div></div>
        <div class="dr-meters" id="dr-mt">${ROWS.map(r => `<span data-p="${r}" style="--c:${P[r].c}"><i></i><em>${P[r].n}</em></span>`).join('')}</div></div>`;
    drFs(false); $('#dr-fs').onclick = () => drFs(true); $('#dr-x').onclick = () => drFs(false);
    floorSvg($('#dr-floor')); const svg = $('#dr-kit'); ['crash', 'ride', 'hhc', 'hho', 'kick', 't3', 'snare', 't1', 't2'].forEach(id => drawPiece(svg, id));
    const pe = $('#dr-persp'), tl = $('#dr-tilt');
    pe.addEventListener('pointermove', e => { const r = pe.getBoundingClientRect(); tl.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); tl.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    pe.addEventListener('pointerleave', () => { tl.style.setProperty('--px', 0); tl.style.setProperty('--py', 0); });
    bindKit('dr-kits'); init(); smStatus();
    $('#dr-smload').onclick = () => $('#dr-smf').click(); $('#dr-smf').onchange = e => { pickFiles([...e.target.files]); e.target.value = ''; };
    $('#dr-smclr').onclick = async () => { await dbClear(); Object.keys(SM).forEach(k => delete SM[k]); smStatus(); };
  }

  /* ---- Beat machine HUD ---- */
  function grid() {
    const n = S.n, host = $('#dr-grid'); if (!host) return; const q = n === 12 ? 3 : 4; host.style.setProperty('--n', n);
    host.innerHTML = ROWS.map(r => `<div class="dr-row" style="--c:${P[r].c}"><button class="dr-lab ${S.mute[r] ? 'mute' : ''}" data-m="${r}" title="Silenciar">${P[r].n}</button>${S.rows[r].slice(0, n).map((v, i) => `<button class="dr-c v${v} ${i % q === 0 ? 'bt' : ''}" data-r="${r}" data-i="${i}"></button>`).join('')}</div>`).join('') +
      `<div class="dr-row dr-nums"><span></span>${Array.from({ length: n }, (_, i) => `<i data-i="${i}" class="${i % q === 0 ? 'bt' : ''}">${i % q === 0 ? i / q + 1 : '·'}</i>`).join('')}</div>`;
    host.insertAdjacentHTML('afterbegin', '<div class="dr-ph" id="dr-ph"></div>');
  }
  function beats(body) {
    body.innerHTML = hero('🎛', 'Beat machine', 'Elige un ritmo listo o arma el tuyo: toca los cuadros (normal, acento, nota fantasma) y reprodúcelo a tu tempo.') + `
      <div class="dr-bgrid">
        <div class="panel vn-pend stag" style="--i:1">${V().hudWrap('b-hud', '<div class="vn-bignote" id="dr-bpm">100</div><b id="dr-pn"></b><span>BPM</span>')}</div>
        <div class="panel dr-ctl stag" style="--i:2">
          <div class="dr-kt"><small>RITMO</small></div>
          <select id="dr-pre" class="dr-sel">${Object.keys(PRE).map(k => `<option value="${k}">${PRE[k][0]}</option>`).join('')}</select>
          <div class="dr-kt"><small>SONIDO DEL KIT</small></div>${kitChips('dr-kits2')}
          <div class="dr-ctlrow"><button class="btn ghost" data-d="-1">−</button><input type="range" id="dr-rng" min="40" max="220" value="${S.bpm}" class="vn-wide" style="flex:1;min-width:120px"><button class="btn ghost" data-d="1">+</button></div>
          <div class="dr-ctlrow"><button class="btn vn-go" id="dr-go">▶ Reproducir</button><button class="btn ghost" id="dr-clear">Limpiar</button><label class="ctl">Swing <input type="range" id="dr-sw" min="0" max="0.5" step="0.05" value="${S.swing}"></label></div>
        </div>
      </div>
      <div class="panel dr-gridwrap dr-frame stag" style="--i:3"><i class="dr-br a"></i><i class="dr-br b"></i><i class="dr-br c"></i><i class="dr-br d"></i><div class="dr-grid" id="dr-grid"></div>
        <p class="muted">Toca un cuadro para cambiarlo: <b>normal</b> → <b style="color:#fff">acento</b> → <i>fantasma</i> → vacío. Toca el nombre de la pieza para silenciarla.</p></div>`;
    V().buildHud('b-hud', { n: 45, sweep: 270, start: -135, labels: [[0, '40'], [.25, '85'], [.5, '130'], [.75, '175'], [1, '220']], l2: '<g id="b-leds"></g>' });
    const rebuild = () => { grid(); ring('b-leds', S.n, 74); upd(); };
    const upd = () => { $('#dr-bpm').textContent = S.bpm; $('#dr-pn').textContent = ''; $('#dr-rng').value = S.bpm; $('#dr-rng').style.setProperty('--p', ((S.bpm - 40) / 180 * 100) + '%'); V().paintSegs('b-hud', 0, Math.round((S.bpm - 40) / 180 * 44), i => `hsl(${190 + i * 2.6},90%,66%)`); save('gsh-dr', S); };
    $('#dr-pre').value = S.preset; rebuild();
    $('#dr-pre').onchange = e => { loadPreset(e.target.value); $$('#dr-kits2 button').forEach(x => x.classList.toggle('on', x.dataset.k === S.kit)); rebuild(); };
    bindKit('dr-kits2');
    $('#dr-go').onclick = () => { Seq.on ? seqStop() : seqStart(); }; sync();
    $('#dr-clear').onclick = () => { ROWS.forEach(r => S.rows[r] = new Array(S.n).fill(0)); grid(); save('gsh-dr', S); };
    $('#dr-rng').oninput = e => { S.bpm = +e.target.value; upd(); };
    $('#dr-sw').oninput = e => { S.swing = +e.target.value; save('gsh-dr', S); };
    body.onclick = e => {
      const d = e.target.closest('[data-d]'); if (d) { S.bpm = Math.max(40, Math.min(220, S.bpm + +d.dataset.d)); upd(); return; }
      const m = e.target.closest('[data-m]'); if (m) { S.mute[m.dataset.m] = !S.mute[m.dataset.m]; m.classList.toggle('mute', S.mute[m.dataset.m]); return; }
      const c = e.target.closest('.dr-c'); if (c) { const r = c.dataset.r, i = +c.dataset.i, v = (S.rows[r][i] + 1) % 4; S.rows[r][i] = v; c.className = c.className.replace(/v\d/, 'v' + v); save('gsh-dr', S); if (v) hit(r, 0, VEL[v]); }
    };
  }

  /* ---- Rudimentos (40 PAS, por categorías) ---- */
  // [nombre, patrón (mayúscula=golpe, minúscula=nota de adorno, '-'=silencio), subdivisión por pulso, descripción, espejo?]
  const RC = {
    Rolls: ['Rolls', 'Redobles: golpes alternados, dobles o múltiples para sostener el sonido.'],
    Diddles: ['Diddles', 'Paradiddles: mezclan golpes sencillos y dobles para cambiar de mano.'],
    Flams: ['Flams', 'Una nota de adorno suave justo antes del golpe principal.'],
    Drags: ['Drags', 'Dos notas de adorno antes del golpe principal (ruff, ratamacue).']
  };
  const RUD = {
    Rolls: [
      ['Single stroke roll', 'RLRL', 4, 'Golpes alternados. La base de todo.', 0], ['Single stroke four', 'RLRL----', 4, 'Cuatro golpes alternados y pausa.'], ['Single stroke seven', 'RLRLRLR-', 4, 'Siete golpes alternados.'],
      ['Multiple bounce roll', 'RRRRRRRR', 8, 'Redoble cerrado: la baqueta rebota varias veces.'], ['Triple stroke roll', 'RRRLLL', 6, 'Tres golpes por mano.', 0], ['Double stroke open roll', 'RRLL', 8, 'Dos golpes por mano; el segundo rebota.', 0],
      ['5-stroke roll', 'RRLLR---', 8, 'Dos dobles y un golpe final.'], ['6-stroke roll', 'RLLRRL--', 4, 'Acento al inicio y al final.'], ['7-stroke roll', 'RRLLRRL-', 8, 'Tres dobles y golpe final.'],
      ['9-stroke roll', 'RRLLRRLLR---', 8, 'Cuatro dobles y golpe final.'], ['10-stroke roll', 'RRLLRRLLRL--', 8, ''], ['11-stroke roll', 'RRLLRRLLRRL-', 8, ''],
      ['13-stroke roll', 'RRLLRRLLRRLLR---', 8, ''], ['15-stroke roll', 'RRLLRRLLRRLLRRL-', 8, ''], ['17-stroke roll', 'RRLLRRLLRRLLRRLLR---', 8, '']
    ],
    Diddles: [
      ['Single paradiddle', 'RLRR', 4, 'Alterna la mano que empieza. Muy usado en grooves y fills.'], ['Double paradiddle', 'RLRLRR', 6, 'Dos alternados antes del doble.'], ['Triple paradiddle', 'RLRLRLRR', 4, 'Tres alternados antes del doble.'],
      ['Paradiddle-diddle', 'RLRRLL', 6, 'Seis golpes: ideal para ritmos en 6/8.', 0]
    ],
    Flams: [
      ['Flam', 'lR--', 4, 'Nota suave y golpe principal casi a la vez.'], ['Flam accent', 'lRLR', 3, 'Flam y dos golpes en tresillo.'], ['Flam tap', 'lRR', 4, 'Flam seguido de un golpe de la misma mano.'],
      ['Flamacue', 'lRLRL', 4, 'Flam con acento en el segundo golpe.'], ['Flam paradiddle', 'lRLRR', 4, 'Un paradiddle con flam al inicio.'], ['Single flammed mill', 'lRRLR', 4, ''],
      ['Flam paradiddle-diddle', 'lRLRRLL', 6, '', 0], ['Pataflafla', 'lRLrLR', 4, ''], ['Swiss army triplet', 'lRRL', 3, 'Tresillo con flam al inicio.'], ['Inverted flam tap', 'lRL', 4, 'Flam invertido: la nota suave va de la otra mano.'], ['Flam drag', 'lRLllR', 4, '']
    ],
    Drags: [
      ['Drag (ruff)', 'llR-', 4, 'Dos notas suaves antes del golpe.'], ['Single drag tap', 'llRL', 4, ''], ['Double drag tap', 'llRllL', 4, '', 0], ['Lesson 25', 'llRLR', 4, ''], ['Single dragadiddle', 'llRLRR', 4, ''],
      ['Drag paradiddle #1', 'RllRLRR', 4, ''], ['Drag paradiddle #2', 'RllRLRllR', 4, ''], ['Single ratamacue', 'llLRLR', 4, 'Drag y tres golpes alternados.'], ['Double ratamacue', 'llLllLRLR', 4, ''], ['Triple ratamacue', 'llLllLllLRLR', 4, '']
    ]
  };
  const RALL = []; Object.keys(RUD).forEach(c => RUD[c].forEach((r, i) => RALL.push({ id: c + i, cat: c, n: i + 1, name: r[0], pat: r[1], sub: r[2], d: r[3] || RC[c][1], mir: r[4] !== 0 })));
  const swap = s => s.replace(/[RLrl]/g, c => ({ R: 'L', L: 'R', r: 'l', l: 'r' }[c]));
  const rudOf = id => RALL.find(x => x.id === id) || RALL[0];
  const Rud = {
    on: false, timer: 0, next: 0, i: 0, seq: [],
    parse(r) { const s = r.mir ? r.pat + swap(r.pat) : r.pat; return s.split('').map(ch => ch === '-' ? { rest: 1 } : { h: ch.toUpperCase(), g: ch === ch.toLowerCase() }); },
    start(id) { init(); if (!ctx) return; this.stop(); this.seq = this.parse(rudOf(id)); this.sub = rudOf(id).sub; this.i = 0; this.on = true; this.next = ctx.currentTime + .08; this.timer = setInterval(() => this.sched(), 25); const b = $('#ru-go'); if (b) { b.textContent = '■ Detener'; b.classList.add('on'); } },
    stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); $$('.dr-st.now,.dr-st.hl').forEach(x => x.classList.remove('now', 'hl')); $$('#ru-leds .mled').forEach(x => x.classList.remove('now')); const b = $('#ru-go'); if (b) { b.textContent = '▶ Reproducir'; b.classList.remove('on'); } },
    sched() {
      const dur = 60 / S.bpm / this.sub, mains = this.seq.filter(x => !x.g && !x.rest).length;
      while (this.next < ctx.currentTime + .12) {
        const idx = this.i % this.seq.length, s = this.seq[idx], t = this.next, pan = s.h === 'L' ? -.35 : .35, wait = Math.max(0, (t - ctx.currentTime) * 1000);
        if (!s.rest) { if (s.g) hit('snare', t - .03, .22, pan); else hit('snare', t, .85, pan); }
        setTimeout(() => { if (!Rud.on) return; $$('.dr-st.now').forEach(x => x.classList.remove('now')); const e = $$('.dr-st')[idx]; if (e) { e.classList.add('now'); e.classList.remove('hl'); void e.offsetWidth; e.classList.add('hl'); } if (!s.rest && !s.g) { flash('snare', .8); const m = this.seq.slice(0, idx).filter(x => !x.g && !x.rest).length, ln = $$('#ru-leds .mled').length; $$('#ru-leds .mled').forEach((d, k) => d.classList.toggle('now', k === Math.floor(m * ln / Math.max(1, mains)))); } }, wait);
        if (!s.g) this.next += dur; this.i++;
      }
    }
  };
  function rud(body) {
    const cat = S.rcat;
    body.innerHTML = hero('🥢', 'Rudimentos', `Los 40 rudimentos de la PAS, por categoría. Elige uno, ajusta el tempo y toca junto con el sonido.`) + `
      <div class="toolbar stag" style="--i:1"><div class="seg" id="ru-cat">${Object.keys(RC).map(c => `<button data-c="${c}" class="${c === cat ? 'on' : ''}">${RC[c][0]} <small>${RUD[c].length}</small></button>`).join('')}</div></div>
      <div class="dr-rgrid stag" style="--i:2" id="ru-grid"></div>
      <div class="dr-bgrid">
        <div class="panel vn-pend stag" style="--i:3">${V().hudWrap('r-hud', '<div class="vn-bignote" id="ru-bpm">100</div><b id="ru-nm"></b><span>BPM</span>')}</div>
        <div class="panel stag" style="--i:4"><h4 id="ru-title"></h4><p class="muted" id="ru-desc"></p><div class="dr-strokes" id="ru-st"></div>
          <div class="dr-ctlrow"><button class="btn vn-go" id="ru-go">▶ Reproducir</button><button class="btn ghost" data-d="-5">−</button><button class="btn ghost" data-d="5">+</button><b class="ru-bp" id="ru-bp2">100 BPM</b><input type="range" id="ru-rng" min="40" max="200" value="${S.bpm}" class="vn-wide" style="flex:1;min-width:120px"></div>
          <p class="muted"><b style="color:#67e8f9">R</b> = derecha, <b style="color:#f9a8d4">L</b> = izquierda; las pequeñas con borde punteado son notas de adorno muy suaves. Empieza lento y sube poco a poco.</p></div>
      </div>`;
    V().buildHud('r-hud', { n: 45, sweep: 270, start: -135, labels: [[0, '40'], [.25, '80'], [.5, '120'], [.75, '160'], [1, '200']], l2: '<g id="ru-leds"></g>' });
    const draw = () => {
      const r = rudOf(S.rud); $('#ru-title').textContent = r.n + '. ' + r.name; $('#ru-desc').textContent = r.d; $('#ru-nm').textContent = '';
      $('#ru-st').innerHTML = Rud.parse(r).map(s => s.rest ? '<span class="dr-st rest"></span>' : `<span class="dr-st ${s.h} ${s.g ? 'g' : ''}">${s.h}</span>`).join('');
      ring('ru-leds', Math.min(24, Rud.parse(r).filter(x => !x.g && !x.rest).length), 74); $$('.dr-rcard').forEach(c => c.classList.toggle('on', c.dataset.k === S.rud));
    };
    const grd = () => { $('#ru-grid').innerHTML = RALL.filter(r => r.cat === S.rcat).map(r => `<button class="dr-rcard ${r.id === S.rud ? 'on' : ''}" data-k="${r.id}"><em>${r.n}</em><b>${r.name}</b><span>${r.pat.replace(/-+/g, '·').replace(/[rl]+/g, m => '(' + m.toUpperCase() + ')')}</span></button>`).join(''); };
    const upd = () => { $('#ru-bpm').textContent = S.bpm; $('#ru-bp2').textContent = S.bpm + ' BPM'; $('#ru-rng').value = S.bpm; $('#ru-rng').style.setProperty('--p', ((S.bpm - 40) / 160 * 100) + '%'); V().paintSegs('r-hud', 0, Math.round((S.bpm - 40) / 160 * 44), i => `hsl(${190 + i * 2.6},90%,66%)`); save('gsh-dr', S); };
    if (rudOf(S.rud).cat !== S.rcat) S.rud = RALL.find(r => r.cat === S.rcat).id;
    grd(); draw(); upd();
    body.onclick = e => {
      const ct = e.target.closest('#ru-cat button'); if (ct) { Rud.stop(); S.rcat = ct.dataset.c; S.rud = RALL.find(r => r.cat === S.rcat).id; $$('#ru-cat button').forEach(x => x.classList.toggle('on', x === ct)); grd(); draw(); save('gsh-dr', S); return; }
      const c = e.target.closest('.dr-rcard'); if (c) { const was = Rud.on; Rud.stop(); S.rud = c.dataset.k; save('gsh-dr', S); draw(); if (was) Rud.start(S.rud); return; }
      const d = e.target.closest('[data-d]'); if (d) { S.bpm = Math.max(40, Math.min(200, S.bpm + +d.dataset.d)); upd(); return; }
      if (e.target.closest('#ru-go')) { Rud.on ? Rud.stop() : Rud.start(S.rud); }
    };
    $('#ru-rng').oninput = e => { S.bpm = +e.target.value; upd(); };
  }

  /* ---- Afinador de parches ---- */
  const TUNE = { kick: ['Bombo', 'kick'], snare: ['Caja (parche superior)', 'snare'], t1: ['Tom 1', 't1'], t2: ['Tom 2', 't2'], t3: ['Tom 3 (piso)', 't3'] };
  const target = id => { const o = S.tune[S.kit + id]; if (o) return o; const k = K(); return Math.round(id === 'kick' ? k.k[0] * 1.5 : id === 'snare' ? k.s[0] : k.t[+id[1] - 1]); };
  const tun = {
    on: false, cb: null, sm: null, f: null, osc: null,
    async start() { const v = V(); if (!v) return; const ok = await v.Mic.start(50); const m = $('#tu-msg'); if (!ok) { if (m) m.textContent = 'No pude usar el micrófono. Permítelo en el navegador.'; return; } this.on = true; this.sm = v.makeTunerSm('tu-hud', 12); this.sm.set(null); let miss = 0, buf = [];
      this.cb = r => { if (!$('#tu-hud')) return; if (!r || r.f < 45 || r.f > 600) { if (++miss > 18) { this.sm.set(null); $('#tu-hz').textContent = '— Hz'; } return; } miss = 0; buf.push(r.f); if (buf.length > 4) buf.shift(); const f = buf.slice().sort((a, b) => a - b)[buf.length >> 1], tg = target(S.tp), c = 1200 * Math.log2(f / tg); this.f = f; $('#tu-hz').textContent = f.toFixed(1) + ' Hz'; $('#tu-c').textContent = (c > 0 ? '+' : '') + Math.round(c) + ' ¢'; $('#tu-adv').textContent = Math.abs(c) <= 12 ? '✔ afinado' : c > 0 ? '↓ afloja el parche' : '↑ aprieta el parche'; this.sm.set(Math.max(-50, Math.min(50, c))); };
      v.Mic.cbs.add(this.cb); const b = $('#tu-go'); if (b) { b.textContent = '■ Detener micrófono'; b.classList.add('on'); } if (m) m.textContent = 'Escuchando… golpea el parche y deja que suene.'; },
    stop() { if (V() && this.cb) { V().Mic.cbs.delete(this.cb); V().Mic.stop(); } this.cb = null; this.on = false; this.ref(false); const b = $('#tu-go'); if (b) { b.textContent = '🎤 Escuchar parche'; b.classList.remove('on'); } },
    ref(on) { if (this.osc) { try { this.osc.g.gain.setTargetAtTime(0, ctx.currentTime, .05); this.osc.o.stop(ctx.currentTime + .3); } catch (e) { } this.osc = null; } if (on) { init(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = target(S.tp); g.gain.value = .0001; g.gain.setTargetAtTime(.35, ctx.currentTime, .03); o.connect(g); g.connect(A.getMaster()); o.start(); this.osc = { o, g }; } }
  };
  function tuner(body) {
    body.innerHTML = hero('🎚', 'Afinador de parches', 'Golpea el parche con el dedo cerca del borde y la app te dice si el tono está alto o bajo respecto al objetivo del estilo. Es una guía aproximada.') + `
      <div class="panel stag" style="--i:1"><div class="dr-kt"><small>ESTILO (OBJETIVO DE AFINACIÓN)</small></div>${kitChips('dr-kits3')}<div class="dr-kt"><small>PIEZA</small></div><div class="dr-kits" id="tu-p">${Object.keys(TUNE).map(k => `<button data-p="${k}" class="${k === S.tp ? 'on' : ''}">${TUNE[k][0]}</button>`).join('')}</div></div>
      <div class="dr-bgrid">
        <div class="panel vn-pend stag" style="--i:2">${V().hudWrap('tu-hud', '<div class="vn-bignote" id="tu-hz">— Hz</div><b id="tu-c">— ¢</b><span id="tu-adv">listo</span>')}</div>
        <div class="panel stag" style="--i:3"><div class="dr-kt"><small>TONO OBJETIVO</small></div>
          <div class="dr-ctlrow"><button class="btn ghost" id="tu-m">−</button><div class="dr-tg"><input type="number" id="tu-t" min="40" max="500" value="${target(S.tp)}"><small>Hz</small></div><button class="btn ghost" id="tu-p1">+</button><button class="btn ghost" id="tu-ref">🔊 Oír tono</button></div>
          <div class="dr-ctlrow"><button class="btn vn-go" id="tu-go">🎤 Escuchar parche</button></div><p class="muted" id="tu-msg">Pulsa «Escuchar parche», golpea y deja sonar.</p>
          <p class="muted dr-tun-tip"><b>Consejos:</b> afina cada tornillo golpeando 2–3 cm junto a él hasta que todos suenen igual. Luego sube o baja todos a la vez hasta el tono objetivo. Las notas objetivo son editables: cada batería y cada parche son distintos.</p></div>
      </div>`;
    V().buildHud('tu-hud', { n: V().TSEG, sweep: 270, start: -135, labels: V().TUNLAB, leds: 36, l1: V().needleL1('tu-hud') });
    const sm = V().makeTunerSm('tu-hud', 12); sm.set(null);
    const setT = n => { S.tune[S.kit + S.tp] = Math.max(40, Math.min(500, n)); $('#tu-t').value = S.tune[S.kit + S.tp]; save('gsh-dr', S); if (tun.osc) tun.osc.o.frequency.value = target(S.tp); };
    bindKit('dr-kits3', () => { $('#tu-t').value = target(S.tp); });
    $('#tu-p').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.tp = b.dataset.p; $$('#tu-p button').forEach(x => x.classList.toggle('on', x === b)); $('#tu-t').value = target(S.tp); save('gsh-dr', S); };
    $('#tu-t').onchange = e => setT(+e.target.value); $('#tu-m').onclick = () => setT(target(S.tp) - 1); $('#tu-p1').onclick = () => setT(target(S.tp) + 1);
    $('#tu-ref').onclick = e => { const on = !tun.osc; tun.ref(on); e.target.textContent = on ? '■ Parar tono' : '🔊 Oír tono'; };
    $('#tu-go').onclick = () => { tun.on ? tun.stop() : tun.start(); };
  }

  G.Drums = { init: initUI, hit, hitK: (kit, id, t, v, pan) => { const o = S.kit; if (KITS[kit]) S.kit = kit; try { hit(id, t, v, pan); } finally { S.kit = o; } }, stop: stopAll };
})(window.GSH = window.GSH || {});
