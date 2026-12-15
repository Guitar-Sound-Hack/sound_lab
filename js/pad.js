/* Guitar Sound Hack · PAD de fondo (ambiente para worship): acorde sostenido con ataque lento, filtro movido por LFO y reverb larga */
(function (G) {
  'use strict';
  const A = G.Audio, T = G.T;
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const TYPES = {
    ambient: { name: 'Ambiente · shimmer', wave: 'sawtooth', det: [-7, 7], lp: 1500, lfo: 0.07, lfoDepth: 500, atk: 4, rel: 5, oct: [0.5, 0.18, 0.1], rev: 0.62, vol: 0.5 },
    warm:    { name: 'Cuerdas cálidas', wave: 'sawtooth', det: [-9, 0, 9], lp: 900, lfo: 0.11, lfoDepth: 250, atk: 2.8, rel: 3.5, oct: [0.35, 0, 0], rev: 0.38, vol: 0.5 },
    choir:   { name: 'Coral · aah', wave: 'sawtooth', det: [-5, 5], formants: [[700, 6], [1150, 8], [2600, 10]], lp: 3000, lfo: 0.2, lfoDepth: 0, vib: 5, atk: 3, rel: 4, oct: [0.4, 0, 0], rev: 0.55, vol: 0.9 },
    deep:    { name: 'Profundo · oscuro', wave: 'triangle', det: [-4, 4], lp: 520, lfo: 0.05, lfoDepth: 150, atk: 4.5, rel: 5, oct: [0.6, 0, 0], rev: 0.5, vol: 0.7, low: true },
    glass:   { name: 'Cristal · etéreo', wave: 'sine', det: [-3, 3], lp: 5000, lfo: 0.09, lfoDepth: 0, trem: 0.18, atk: 4, rel: 6, oct: [0.7, 0.45, 0.3], rev: 0.8, vol: 0.55 }
  };
  const CHORDS = { fifth: ['Quinta (1-5-8)', [0, 7, 12]], maj: ['Mayor (1-3-5)', [0, 4, 7, 12]], min: ['Menor (1-♭3-5)', [0, 3, 7, 12]], sus2: ['Sus2 (1-2-5)', [0, 2, 7, 12]] };
  const st = { on: false, key: 9, type: 'warm', chord: 'fifth', vol: 0.6 };
  let ctx, bus, wet, rev, voices = [];
  try { Object.assign(st, JSON.parse(localStorage.getItem('gsh-pad2') || '{}'), { on: false }); } catch (e) { }
  const save = () => { try { localStorage.setItem('gsh-pad2', JSON.stringify(st)); } catch (e) { } };

  function chain() {
    if (bus) return;
    ctx = A.getCtx(); if (!ctx) return;
    bus = ctx.createGain(); bus.gain.value = st.vol;
    const dry = ctx.createGain(); dry.gain.value = 0.6; wet = ctx.createGain();
    rev = ctx.createConvolver();
    const sr = ctx.sampleRate, len = Math.floor(sr * 7), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let seed = 99 + c * 31, lp = 0; for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; const n = (seed / 2147483647) * 2 - 1; lp += (n - lp) * (0.5 * Math.exp(-i / (sr * 1.6)) + 0.04); d[i] = lp * Math.pow(1 - i / len, 2.2) * 1.6; } }
    rev.buffer = ir; bus.connect(dry); bus.connect(rev); rev.connect(wet);
    dry.connect(A.getMaster()); wet.connect(A.getMaster());
  }
  function freq(semi) { return 440 * Math.pow(2, (semi - 69) / 12); }

  function startVoices() {
    chain(); if (!ctx) return;
    const P = TYPES[st.type], t = ctx.currentTime, base = 48 + st.key;   // C3 hacia arriba (A = 57)
    wet.gain.setTargetAtTime(P.rev, t, 0.5);
    const out = ctx.createGain(); out.gain.value = 0; out.connect(bus);
    out.gain.setTargetAtTime(P.vol, t, P.atk / 3.2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = P.lp; lp.Q.value = 0.5;
    let tail = lp;
    if (P.formants) {   // vocal "aah": tres filtros de formante en paralelo
      const sum = ctx.createGain(); sum.gain.value = 1.4;
      P.formants.forEach(([f, q]) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; lp.connect(b); b.connect(sum); });
      tail = sum;
    } else lp.connect(out);
    if (P.formants) tail.connect(out);
    const lfo = ctx.createOscillator(); lfo.frequency.value = P.lfo; const ld = ctx.createGain(); ld.gain.value = P.lfoDepth; lfo.connect(ld); if (P.lfoDepth) ld.connect(lp.frequency); lfo.start(t);
    const nodes = [lfo];
    if (P.trem) { const tg = ctx.createGain(); tg.gain.value = P.trem * P.vol; const to = ctx.createOscillator(); to.frequency.value = 0.23; to.connect(tg); tg.connect(out.gain); to.start(t); nodes.push(to); }
    const semis = CHORDS[st.chord][1], bassOct = P.low ? -12 : 0;
    semis.forEach((s, k) => {
      const per = P.det.length, g = ctx.createGain(); g.gain.value = (k === semis.length - 1 ? 0.5 : 0.8) / Math.sqrt(semis.length * per);
      g.connect(lp);
      P.det.forEach(dc => {
        const o = ctx.createOscillator(); o.type = P.wave; o.frequency.value = freq(base + s + bassOct); o.detune.value = dc + (Math.random() - 0.5) * 4;
        if (P.vib) { const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = P.vib + Math.random(); vg.gain.value = 9; v.connect(vg); vg.connect(o.detune); v.start(t); nodes.push(v); }
        o.connect(g); o.start(t); nodes.push(o);
      });
    });
    // capas de octava (shimmer): seno una y dos octavas arriba
    P.oct.forEach((lv, k) => { if (!lv) return; const g = ctx.createGain(); g.gain.value = lv * 0.22; g.connect(lp);
      [0, 7].forEach(s => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq(base + s + 12 * (k + 1)); o.detune.value = (Math.random() - 0.5) * 8; o.connect(g); o.start(t); nodes.push(o); }); });
    const v = { out, nodes, rel: P.rel };
    voices.push(v); return v;
  }
  function release(v, fast) {
    const t = ctx.currentTime, r = fast ? 2.2 : v.rel;
    v.out.gain.cancelScheduledValues(t); v.out.gain.setValueAtTime(v.out.gain.value, t); v.out.gain.setTargetAtTime(0, t, r / 3);
    setTimeout(() => { v.nodes.forEach(n => { try { n.stop(); } catch (e) { } }); try { v.out.disconnect(); } catch (e) { } }, r * 1000 + 300);
    voices = voices.filter(x => x !== v);
  }
  function apply() {
    voices.slice().forEach(v => release(v, true));
    if (st.on) startVoices();
    sync();
  }
  function setOn(on) { st.on = on; A.init(); apply(); save(); }

  /* ---------- interfaz ---------- */
  let pop, anchor = null;
  const btns = () => [...document.querySelectorAll('.padbtn')];
  function sync() {
    btns().forEach(b => { b.classList.toggle('on', st.on); const t = st.on ? NAMES[st.key] : '', k = b.querySelector('b'), g = b.querySelector('.padgo'), gt = st.on ? '■' : '▶'; if (k.textContent !== t) k.textContent = t; if (g && g.textContent !== gt) g.textContent = gt; });
    if (!pop) return;
    pop.querySelector('#pad-onoff').textContent = st.on ? '■ Detener pad' : '▶ Iniciar pad';
    pop.querySelector('#pad-onoff').classList.toggle('stop', st.on);
    pop.querySelectorAll('.pad-key').forEach(b => b.classList.toggle('on', +b.dataset.k === st.key));
    pop.querySelector('#pad-type').value = st.type; pop.querySelector('#pad-chord').value = st.chord; pop.querySelector('#pad-vol').value = st.vol;
  }
  /** un botón PAD junto a los menús de cada sección */
  function ensure() {
    let added = false;
    document.querySelectorAll('#tab-circle .toolbar, #tab-chords .toolbar, #tab-neck .toolbar:not(.mtool)').forEach(tb => {
      if (tb.querySelector('.padbtn')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'padbtn'; b.title = 'Pad de fondo'; b.setAttribute('aria-label', 'Pad de fondo');
      b.innerHTML = '〰 PAD <b></b><i class="padgo" title="Iniciar / detener" role="button" aria-label="Iniciar o detener el pad">▶</i>'; tb.appendChild(b); added = true;
    });
    if (added) sync();
  }
  function build() {
    pop = document.createElement('div'); pop.className = 'padpop'; pop.hidden = true;
    pop.innerHTML = `<h4>PAD de fondo</h4><p class="muted">Un colchón sonoro sostenido para tocar encima. Elige el tono y el ambiente.</p>
      <button class="btn" id="pad-onoff">▶ Iniciar pad</button>
      <div class="padlab">Tono</div><div class="padkeys">${NAMES.map((n, i) => `<button class="pad-key" data-k="${i}">${n}</button>`).join('')}</div>
      <label class="ctl">Sonido <select id="pad-type">${Object.keys(TYPES).map(k => `<option value="${k}">${TYPES[k].name}</option>`).join('')}</select></label>
      <label class="ctl">Acorde <select id="pad-chord">${Object.keys(CHORDS).map(k => `<option value="${k}">${CHORDS[k][0]}</option>`).join('')}</select></label>
      <label class="ctl">Volumen <input type="range" id="pad-vol" min="0" max="1" step="0.05"></label>`;
    document.body.appendChild(pop);
    let lastT = 0;   // se abre al presionar (no al soltar): así no se pierde si el encabezado cambia de tamaño al cargar el audio
    const toggle = b => { anchor = b; pop.hidden = !pop.hidden;
      if (!pop.hidden) place(); };
    const place = () => { if (!anchor) return; const r = anchor.getBoundingClientRect(), w = Math.min(330, innerWidth - 16);
      pop.style.width = w + 'px'; pop.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
      pop.style.maxHeight = (innerHeight - 16) + 'px'; pop.style.overflowY = 'auto'; const ph = Math.min(pop.scrollHeight, innerHeight - 16); pop.style.top = Math.max(8, Math.min(r.bottom + 8, innerHeight - ph - 8)) + 'px'; };
    window.addEventListener('resize', () => { if (!pop.hidden) place(); });
    document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.padbtn'); if (!b) return; e.preventDefault(); lastT = Date.now();
      if (e.target.closest('.padgo')) { e.stopPropagation(); setOn(!st.on); return; } toggle(b); }, true);
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.padbtn'); if (b && !e.target.closest('.padgo') && Date.now() - lastT > 600) toggle(b); });
    document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.padbtn') && !e.target.closest('.dd-list')) pop.hidden = true; });
    window.addEventListener('scroll', () => { if (!pop.hidden) place(); }, true);
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'pad-onoff') setOn(!st.on);
      if (b.classList.contains('pad-key')) { st.key = +b.dataset.k; save(); if (!st.on) { setOn(true); } else apply(); }
    });
    pop.addEventListener('change', e => {
      if (e.target.id === 'pad-type') { st.type = e.target.value; apply(); save(); }
      if (e.target.id === 'pad-chord') { st.chord = e.target.value; apply(); save(); }
    });
    pop.querySelector('#pad-vol').addEventListener('input', e => { st.vol = +e.target.value; if (bus) bus.gain.value = st.vol; save(); });
    ensure(); new MutationObserver(ensure).observe(document.querySelector('main'), { childList: true, subtree: true });
  }
  document.addEventListener('DOMContentLoaded', build);
  G.Pad = { st, setOn, TYPES };
})(window.GSH = window.GSH || {});
