/* Guitar Sound Hack · Audio
   1) Muestras reales de guitarra (FluidR3: nylon, acero, eléctrica limpia). Se buscan primero en sounds/fluid/ (descarga local)
      y si no, en internet con una etiqueta <script> (no depende de CORS ni de file://).
   2) Mientras tanto —o sin conexión— suena una cuerda pulsada modelada, con timbre DISTINTO por instrumento:
      cuerdas dobles (batido y doble decaimiento), caja de resonancia propia, púa/dedo y micrófono/pastilla. */
(function (G) {
  'use strict';
  const INSTRUMENTS = {
    nylon: { file: 'acoustic_guitar_nylon', label: 'Nylon (clásica)', fam: 'guitar', syn: 'nylon' },
    steel: { file: 'acoustic_guitar_steel', label: 'Acero (acústica)', fam: 'guitar', syn: 'steel' },
    clean: { file: 'electric_guitar_clean', label: 'Eléctrica limpia', fam: 'guitar', syn: 'clean' },
    jazz: { file: 'electric_guitar_jazz', label: 'Eléctrica jazz', fam: 'guitar', syn: 'jazz' },
    overdrive: { file: 'overdriven_guitar', label: 'Eléctrica overdrive', fam: 'guitar', syn: 'overdrive' },
    distortion: { file: 'distortion_guitar', label: 'Eléctrica distorsión', fam: 'guitar', syn: 'distortion' },
    grand: { file: 'acoustic_grand_piano', label: 'Piano de cola', fam: 'piano', syn: 'grand' },
    bright: { file: 'bright_acoustic_piano', label: 'Piano brillante', fam: 'piano', syn: 'bright' },
    honky: { file: 'honkytonk_piano', label: 'Piano honky-tonk', fam: 'piano', syn: 'honky' },
    rhodes: { file: 'electric_piano_1', label: 'Piano eléctrico (Rhodes)', fam: 'piano', syn: 'rhodes', synthOnly: true },
    epiano: { file: 'electric_piano_2', label: 'Piano eléctrico (FM)', fam: 'piano', syn: 'epiano', synthOnly: true }
  };
  const FAMILY_LABEL = { guitar: 'Guitarras', piano: 'Pianos' };
  const click = (len, lp, amp) => ({ len, lp, amp });
  /* t60: segundos de caída en la nota 60 · exc: dureza del ataque (1 = ruido crudo) · b: amortiguación de agudos en la cuerda
     pick: posición de la púa · click: golpe de púa/dedo · sat: saturación · cab: filtros de amplificador (eléctricas) */
  const CAB = (hp, pf, pg, lp) => ({ hp, pf, pg, lp });
  const PROF = {
    nylon: { t60: 2.6, exc: 0.42, b: 0.5, pick: 0.16, click: click(0.012, 0.10, 0.34), vol: 0.95, body: [[96, 1, 0.11], [196, .8, .07], [262, .45, .05], [410, .32, .04], [640, .22, .03], [1050, .14, .02]], sat: 0, pickup: 0 },
    steel: { t60: 3.8, exc: 0.88, b: 0.44, pick: 0.12, click: click(0.004, 0.55, 0.26), vol: 0.8, body: [[100, 1, 0.12], [205, .85, .08], [390, .6, .06], [720, .42, .045], [1500, .36, .035], [2900, .3, .03], [4600, .15, .02]], sat: 0, pickup: 0 },
    clean: { t60: 5.2, exc: 0.7, b: 0.41, pick: 0.2, click: click(0.003, 0.4, 0.12), vol: 0.85, body: null, sat: 1.35, pickup: 0.19, cab: CAB(85, 2400, 2.5, 5200) },
    jazz: { t60: 4.2, exc: 0.5, b: 0.47, pick: 0.24, click: click(0.003, 0.2, 0.08), vol: 0.95, body: null, sat: 1.1, pickup: 0.23, cab: CAB(80, 1700, 1.5, 3300) },
    overdrive: { t60: 5.8, exc: 0.75, b: 0.41, pick: 0.18, click: click(0.003, 0.4, 0.1), vol: 0.62, body: null, sat: 3.4, pickup: 0.19, cab: CAB(110, 1500, 4, 4300) },
    distortion: { t60: 7, exc: 0.8, b: 0.4, pick: 0.17, click: click(0.003, 0.4, 0.1), vol: 0.5, body: null, sat: 11, pickup: 0.19, cab: CAB(130, 1300, 5, 3700) }
  };
  const PIANO = {   // piano modelado por síntesis aditiva (parciales ligeramente inarmónicos, dos cuerdas por nota, martillo)
    grand: { type: 'piano', B: 0.00011, bright: 1.0, det: 0.00016, vol: 0.9 },
    bright: { type: 'piano', B: 0.00009, bright: 1.7, det: 0.00018, vol: 0.8 },
    honky: { type: 'piano', B: 0.00012, bright: 1.15, det: 0.0016, vol: 0.9 },
    rhodes: { type: 'fm', idx: 1.7, ratio: 1, tau: 3.2, bell: 0.22, vol: 0.85 },
    epiano: { type: 'fm', idx: 3.4, ratio: 1, tau: 2.2, bell: 0.35, vol: 0.7 }
  };
  const CDN_MUSY = 'https://gleitz.github.io/midi-js-soundfonts/MusyngKite/', CDN = 'https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/';
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const nameOf = m => FLAT[m % 12] + (Math.floor(m / 12) - 1);

  let ctx = null, master = null;
  let inst = 'nylon', status = 'idle', statusCb = null, lastErr = '';
  const raw = {}, bufs = {}, synthCache = {}, loaded = {}, buses = {};
  const timers = [];
  try { const s = localStorage.getItem('gsh-inst'); if (s && INSTRUMENTS[s]) inst = s; } catch (e) { }

  function setStatus(s, msg) { status = s; if (statusCb) statusCb(s, msg || ''); }

  /* ---------- cadena de salida ---------- */
  function makeIR(sec, decay) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let seed = 1234 + c * 777, lp = 0;
      for (let i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        const n = (seed / 2147483647) * 2 - 1, t = i / sr;
        lp += (n - lp) * (0.55 - 0.4 * Math.min(1, t / sec));
        d[i] = lp * Math.exp(-t / decay) * (t < 0.012 ? t / 0.012 : 1);
      }
    }
    return ir;
  }
  /** Respuesta de caja: suma de resonancias amortiguadas (aire, tapa, aros…) + el sonido directo de la cuerda */
  function bodyIR(modes) {
    const sr = ctx.sampleRate, len = Math.floor(sr * 0.35), ir = ctx.createBuffer(1, len, sr), d = ir.getChannelData(0);
    d[0] = 0.55;
    modes.forEach(([f, a, tau], k) => {
      const ph = k * 0.7;
      for (let i = 1; i < len; i++) { const t = i / sr; d[i] += a * 0.05 * Math.exp(-t / tau) * Math.sin(2 * Math.PI * f * t + ph); }
    });
    return ir;
  }
  function busFor(id) {
    if (buses[id]) return buses[id];
    const def = INSTRUMENTS[id], input = ctx.createGain();
    if (def.fam === 'piano') {
      const ls = ctx.createBiquadFilter(); ls.type = 'lowshelf'; ls.frequency.value = 180; ls.gain.value = 1.5;
      const hs = ctx.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 7000; hs.gain.value = def.syn === 'bright' ? 1 : -2.5;
      input.connect(ls); ls.connect(hs); hs.connect(master);
      return (buses[id] = input);
    }
    const p = PROF[def.syn];
    if (p.body) {
      const cv = ctx.createConvolver(); cv.buffer = bodyIR(p.body); cv.normalize = true;
      const hs = ctx.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = def.syn === 'nylon' ? 3200 : 6500; hs.gain.value = def.syn === 'nylon' ? -7 : -3;
      input.connect(cv); cv.connect(hs); hs.connect(master);
    } else {
      const c = p.cab;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = c.hp;
      const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = c.pf; pk.gain.value = c.pg; pk.Q.value = 0.8;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = c.lp; lp.Q.value = 0.6;
      input.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(master);
    }
    return (buses[id] = input);
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.25;
    master = ctx.createGain(); master.gain.value = 0.8;
    const dry = ctx.createGain(); dry.gain.value = 0.9;
    const conv = ctx.createConvolver(); conv.buffer = makeIR(1.7, 0.42);
    const wet = ctx.createGain(); wet.gain.value = 0.18;
    master.connect(comp); comp.connect(dry); dry.connect(ctx.destination);
    comp.connect(conv); conv.connect(wet); wet.connect(ctx.destination);
    loadInstrument(inst);
    return ctx;
  }

  /* ---------- carga de muestras (etiqueta <script>, sin CORS) ---------- */
  function loadScript(src) {
    return new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = () => ok(); s.onerror = () => { s.remove(); no(new Error('no se pudo cargar ' + src)); };
      document.head.appendChild(s);
    });
  }
  async function getFont(file) {
    window.MIDI = window.MIDI || {}; MIDI.Soundfont = MIDI.Soundfont || {};
    if (MIDI.Soundfont[file]) return MIDI.Soundfont[file];
    const srcs = ['sounds/musy/' + file + '-mp3.js', CDN_MUSY + file + '-mp3.js', 'sounds/fluid/' + file + '-mp3.js', CDN + file + '-mp3.js'];
    let last = null;
    for (const s of srcs) {
      try { await loadScript(s); if (MIDI.Soundfont[file]) return MIDI.Soundfont[file]; } catch (e) { last = e; }
    }
    throw last || new Error('sin archivo de muestras');
  }
  const b64 = uri => { const s = atob(uri.slice(uri.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  const decode = ab => new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); });

  /** conjunto de muestras extra (p. ej. violín): { midi: AudioBuffer } */
  const extra = {};
  async function sampleSet(file, lo = 40, hi = 100) {
    if (extra[file]) return extra[file]; init();
    const raw0 = await getFont(file), out = {}, jobs = [];
    for (let m = lo; m <= hi; m++) { const uri = raw0[nameOf(m)]; if (uri) jobs.push(decode(b64(uri)).then(b => { out[m] = b; }).catch(() => { })); }
    await Promise.all(jobs); if (Object.keys(out).length < 10) throw new Error('sin muestras');
    extra[file] = out; return out;
  }
  async function loadInstrument(id) {
    const def = INSTRUMENTS[id]; if (!def) return;
    if (def.synthOnly) { setStatus('ready', 'Sonido modelado'); return; }
    if (loaded[id]) { setStatus('ready', 'Muestras reales'); return; }
    setStatus('loading', 'Cargando muestras reales… mientras tanto suena la versión sintética');
    try {
      if (!raw[id]) raw[id] = await getFont(def.file);
      bufs[id] = bufs[id] || {};
      const jobs = [];
      const lo = def.fam === 'piano' ? 24 : 40, hi = def.fam === 'piano' ? 108 : 88;
      for (let m = lo; m <= hi; m++) {
        const uri = raw[id][nameOf(m)]; if (!uri) continue;
        jobs.push(decode(b64(uri)).then(b => { bufs[id][m] = b; }).catch(e => { lastErr = String(e && e.message || e); }));
      }
      await Promise.all(jobs);
      loaded[id] = Object.keys(bufs[id]).length > 20;
      if (!loaded[id]) throw new Error(lastErr || 'no se pudieron decodificar las muestras');
      raw[id] = null;
      if (inst === id) setStatus('ready', 'Muestras reales');
    } catch (e) {
      if (inst === id) setStatus('failed', 'Sin muestras (' + (e && e.message || e) + '). Suena la versión sintética. Ejecuta Descargar-sonidos.bat para tenerlas locales.');
    }
  }

  /* ---------- guitarra modelada ---------- */
  function ks(sr, f, len, p, midi, seed0, gT60, detune) {
    const x = sr / (f * detune) + 0.5, N = Math.max(4, Math.floor(x)), frac = x - N, c = (1 - frac) / (1 + frac);
    const ring = new Float32Array(N); let seed = seed0;
    for (let i = 0; i < N; i++) { seed = (seed * 9301 + 49297) % 233280; ring[i] = seed / 233280 * 2 - 1; }
    // dureza del ataque (dedo/uña vs púa)
    let lp = 0; for (let i = 0; i < N; i++) { lp += (ring[i] - lp) * p.exc; ring[i] = lp; }
    // posición de pulsación: filtro peine
    const pk = Math.max(1, Math.floor(N * p.pick)), tmp = ring.slice();
    for (let i = 0; i < N; i++) ring[i] = tmp[i] - tmp[(i + pk) % N] * 0.85;
    for (let q = 0, passes = midi < 52 ? 2 : 1; q < passes; q++) for (let i = 0; i < N; i++) ring[i] = (ring[i] + ring[(i + 1) % N]) / 2;
    const g = Math.min(0.9996, Math.pow(10, -3 / (gT60 * f))), b = p.b - (midi < 50 ? 0.03 : 0);
    const out = new Float32Array(len); let idx = 0, apx = 0, apy = 0;
    for (let i = 0; i < len; i++) {
      const y0 = ring[idx], y1 = ring[(idx + 1) % N];
      const l = (y0 * (1 - b) + y1 * b) * g;
      const ap = c * l + apx - c * apy; apx = l; apy = ap;
      out[i] = y0; ring[idx] = ap; idx = (idx + 1) % N;
    }
    return out;
  }
  function pianoBuffer(midi, id) {
    const q = PIANO[INSTRUMENTS[id].syn], sr = ctx.sampleRate, f = 440 * Math.pow(2, (midi - 69) / 12);
    const dur = Math.min(5.5, 1.6 + 5 * Math.pow(0.5, (midi - 36) / 30)), len = Math.floor(sr * dur), d = new Float32Array(len);
    let seed = midi * 7919 + 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (q.type === 'fm') {
      const w = 2 * Math.PI * f / sr, idx0 = q.idx * (midi < 55 ? 1.2 : midi > 76 ? 0.6 : 1);
      for (let i = 0; i < len; i++) {
        const t = i / sr, I = idx0 * Math.exp(-t / 0.7) + 0.25, env = Math.exp(-t / (q.tau * (midi < 60 ? 1.3 : 0.8)));
        const bell = q.bell * Math.exp(-t / 0.09) * Math.sin(w * i * 7.0);
        d[i] = (Math.sin(w * i + I * Math.sin(w * i * q.ratio)) + 0.18 * Math.sin(2 * w * i)) * env + bell;
      }
    } else {
      const tau0 = 4.2 * Math.pow(0.5, (midi - 48) / 26) + 0.55, nMax = Math.min(40, Math.floor(0.42 * sr / f));
      for (let k = 1; k <= nMax; k++) {
        const fk = f * k * Math.sqrt(1 + q.B * k * k); if (fk > 17500) break;
        const hammer = 0.55 + 0.45 * Math.abs(Math.sin(Math.PI * k * 0.115));
        const amp = Math.pow(k, -0.7) * Math.exp(-k / (11 * q.bright * (midi < 48 ? 1.4 : midi > 78 ? 0.7 : 1))) * hammer;
        const tk = tau0 / (1 + 0.32 * (k - 1)), dec = Math.exp(-1 / (tk * sr)), dec2 = Math.exp(-1 / (tk * 3.2 * sr));
        for (let st = 0; st < 2; st++) {
          const w = 2 * Math.PI * fk * (1 + (st ? 1 : -1) * q.det * (1 + k * 0.15)) / sr, ph = rnd() * 6.28;
          let y1 = Math.sin(ph - w), y0 = Math.sin(ph), c = 2 * Math.cos(w), e1 = 1, e2 = 1;
          for (let i = 0; i < len; i++) {
            d[i] += (st ? 0.55 : 0.45) * amp * y0 * (0.62 * e1 + 0.38 * e2);
            const y = c * y0 - y1; y1 = y0; y0 = y; e1 *= dec; e2 *= dec2;
          }
        }
      }
      // golpe del martillo
      let lp = 0; const hn = Math.floor(sr * 0.012);
      for (let i = 0; i < hn; i++) { lp += (rnd() * 2 - 1 - lp) * 0.16; d[i] += lp * 0.5 * Math.exp(-i / (hn * 0.4)) * Math.pow(0.5, (midi - 40) / 40); }
    }
    let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
    const buf = ctx.createBuffer(1, len, sr), o = buf.getChannelData(0), att = Math.floor(sr * 0.0012), tail = Math.floor(sr * 0.3);
    for (let i = 0; i < len; i++) o[i] = d[i] / (peak || 1) * (i < att ? i / att : 1) * (i > len - tail ? (len - i) / tail : 1);
    return buf;
  }
  function synthBuffer(midi, id) {
    id = id || inst; const key = id + midi;
    if (synthCache[key]) return synthCache[key];
    if (INSTRUMENTS[id].fam === 'piano') return (synthCache[key] = pianoBuffer(midi, id));
    const p = PROF[INSTRUMENTS[id].syn], sr = ctx.sampleRate, f = 440 * Math.pow(2, (midi - 69) / 12);
    const t60 = p.t60 * Math.max(0.45, Math.min(1.7, Math.pow(2, -(midi - 60) / 30)));
    const dur = Math.min(4.2, 1.2 + t60 * 0.7), len = Math.floor(sr * dur);
    // dos polarizaciones de la cuerda: una decae rápido y otra lento, ligeramente desafinadas (batido natural)
    const a = ks(sr, f, len, p, midi, (midi * 9301 + 49297) % 233280, t60, 1);
    const c = ks(sr, f, len, p, midi, (midi * 7919 + 1013) % 233280, t60 * 2.1, 1.0007);
    const d = new Float32Array(len); for (let i = 0; i < len; i++) d[i] = a[i] + 0.42 * c[i];
    // pastilla: filtro peine por posición del captador
    if (p.pickup) { const D = Math.max(1, Math.round(sr / f * p.pickup)); for (let i = len - 1; i >= D; i--) d[i] = d[i] - 0.6 * d[i - D]; }
    // golpe de púa / dedo
    const cl = p.click, cn = Math.floor(sr * cl.len); let seed = midi * 131 + 7, clp = 0;
    let peak0 = 0; for (let i = 0; i < Math.min(len, 2000); i++) peak0 = Math.max(peak0, Math.abs(d[i]));
    for (let i = 0; i < cn && i < len; i++) { seed = (seed * 16807) % 2147483647; clp += ((seed / 2147483647) * 2 - 1 - clp) * cl.lp; d[i] += clp * cl.amp * peak0 * Math.exp(-i / (cn * 0.45)) * 2.2; }
    // saturación suave (eléctrica) + normalización + cierre del final
    let peak = 0;
    if (p.sat) for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * p.sat / (peak0 || 1)) ;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
    const buf = ctx.createBuffer(1, len, sr), o = buf.getChannelData(0), att = Math.floor(sr * 0.0015), tail = Math.floor(sr * 0.25);
    for (let i = 0; i < len; i++) o[i] = d[i] / (peak || 1) * (i < att ? i / att : 1) * (i > len - tail ? (len - i) / tail : 1);
    synthCache[key] = buf; return buf;
  }

  /* ---------- reproducción ---------- */
  const live = new Set();
  function silence() { if (!ctx) return; const t = ctx.currentTime; live.forEach(v => { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 0.07); v.src.stop(t + 0.09); } catch (e) { } }); live.clear(); }
  function note(midi, when, vel = 0.7, dur = 2.6, boost = 1) {
    if (!init()) return;
    const t = ctx.currentTime + (when || 0);
    const sb = (loaded[inst] && bufs[inst] && !INSTRUMENTS[inst].synthOnly) ? bufs[inst][midi] : null;
    if (INSTRUMENTS[inst].fam === 'piano') dur = Math.max(dur, 3.4);
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.detune.value = (Math.random() - 0.5) * 5;
    if (sb) {
      src.buffer = sb;
      const v = Math.min(1, vel * 1.05) * boost;
      g.gain.setValueAtTime(v, t);
      g.gain.setValueAtTime(v, t + Math.max(0.1, dur - 0.5));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.4);
      src.connect(g); g.connect(master);
      src.start(t); src.stop(t + dur + 0.5); const lv = { src, g }; live.add(lv); src.onended = () => live.delete(lv);
    } else {
      const sy = INSTRUMENTS[inst].syn, vol = (PROF[sy] || PIANO[sy]).vol;
      src.buffer = synthBuffer(midi, inst);
      g.gain.setValueAtTime(vel * vol * boost, t);
      g.gain.setValueAtTime(vel * vol * boost, t + Math.max(0.1, dur - 0.6));
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.7);
      src.connect(g); g.connect(busFor(inst));
      src.start(t); src.stop(t + dur + 0.8); const lv = { src, g }; live.add(lv); src.onended = () => live.delete(lv);
    }
  }
  /** Rasgueo hacia abajo, con pequeñas variaciones humanas */
  function strum(midis, spread = 0.06, vel = 0.7) {
    if (!init()) return;
    midis.forEach((m, i) => note(m, i * spread * (0.85 + Math.random() * 0.3), vel * (0.9 + Math.random() * 0.14) - i * 0.015, 2.8));
  }
  function seq(midis, step = 0.45, vel = 0.7) {
    if (!init()) return 0;
    midis.forEach((m, i) => note(m, i * step, vel * (0.92 + Math.random() * 0.1), 2.0));
    return midis.length * step;
  }
  function progression(chords, beat = 1.7, onStep) {
    if (!init()) return;
    stop();
    chords.forEach((c, i) => timers.push(setTimeout(() => { strum(c, 0.05, 0.7); if (onStep) onStep(i); }, i * beat * 1000)));
    timers.push(setTimeout(() => { if (onStep) onStep(-1); }, chords.length * beat * 1000));
  }
  function stop() { while (timers.length) clearTimeout(timers.pop()); silence(); }
  function setVolume(v) { init(); if (master) master.gain.value = v; }
  function setInstrument(id) {
    if (!INSTRUMENTS[id]) return; inst = id;
    try { localStorage.setItem('gsh-inst', id); localStorage.setItem('gsh-inst-' + INSTRUMENTS[id].fam, id); } catch (e) { }
    document.dispatchEvent(new CustomEvent('gsh-inst'));
    if (ctx) loadInstrument(id); else setStatus('idle', '');
  }
  function lastFor(fam) {
    let s = null; try { s = localStorage.getItem('gsh-inst-' + fam); } catch (e) { }
    return (s && INSTRUMENTS[s] && INSTRUMENTS[s].fam === fam) ? s : (fam === 'piano' ? 'grand' : 'nylon');
  }
  G.Audio = { sampleSet, liveCount: () => live.size, getCtx: () => (init(), ctx), getMaster: () => master, lastFor, FAMILY_LABEL, _synth: (m, id) => synthBuffer(m, id), init, note, strum, seq, progression, stop, setVolume, setInstrument, INSTRUMENTS,
    getInstrument: () => inst, getStatus: () => status, onStatus(cb) { statusCb = cb; } };
})(window.GSH = window.GSH || {});
