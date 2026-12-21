/* Guitar Sound Hack · Violín: afinador con bordón, diapasón, metrónomo, entrenador de afinación y registro de práctica */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STR = [{ n: 'G', m: 55 }, { n: 'D', m: 62 }, { n: 'A', m: 69 }, { n: 'E', m: 76 }];      // de grave a aguda
  const NM = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const nameOf = m => NM[((m % 12) + 12) % 12], octOf = m => Math.floor(m / 12) - 1;
  const st = { art: 'arco', a4: 440, sub: 'tuner', tmode: 'chrom', root: 'C', scale: 'major', pos: '1', lab: 'note', trainRoot: 'D', trainScale: 'major', trainPos: '1', tol: 20, dronePlus5: false };
  const freq = m => st.a4 * Math.pow(2, (m - 69) / 12);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const svgNS = 'http://www.w3.org/2000/svg';
  const el = (n, a, t) => { const e = document.createElementNS(svgNS, n); for (const k in (a || {})) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };

  /* ---------- voz de violín (sierra + vibrato + resonancias del cuerpo) ---------- */
  const live = new Set();
  const Samp = { arco: null, pizz: null, status: 'idle' };
  function loadSamples() {
    if (Samp.status === 'loading') return; Samp.status = 'loading'; setSampStatus();
    A.sampleSet('violin', 52, 100).then(b => { Samp.arco = b; Samp.status = 'ready'; setSampStatus(); }).catch(() => { Samp.status = 'failed'; setSampStatus(); });
    A.sampleSet('pizzicato_strings', 52, 100).then(b => { Samp.pizz = b; setSampStatus(); }).catch(() => { });
  }
  function setSampStatus() { const e = $('#vn-samp'); if (!e) return; e.textContent = Samp.status === 'ready' ? '● violín real · ' + (st.art === 'pizz' ? 'pizzicato' : 'arco') : Samp.status === 'loading' ? '⏳ cargando violín…' : Samp.status === 'failed' ? '⚠ sintético' : ''; e.dataset.s = Samp.status; }
  function sampleVoice(set, m, o) {
    A.init(); const ctx = A.getCtx(), t = ctx.currentTime + (o.when || 0), vel = o.vel || 0.6;
    let best = null, bd = 99; for (const k in set) { const d = Math.abs(k - m); if (d < bd) { bd = d; best = +k; } }
    const src = ctx.createBufferSource(), out = ctx.createGain(), buf = set[best]; src.buffer = buf;
    src.playbackRate.value = Math.pow(2, (m - best) / 12) * (st.a4 / 440);
    if (!buf._pk) { const d = buf.getChannelData(0); let mx = 0.001; for (let i = 0; i < d.length; i += 3) { const x = Math.abs(d[i]); if (x > mx) mx = x; } buf._pk = Math.min(60, 0.9 / mx); }   // las grabaciones vienen muy bajas: se normalizan
    const pz = st.art === 'pizz' && !o.hold, lv = vel * buf._pk * (pz ? 1.7 : 0.75), d = o.dur || 1.2;
    src.connect(out); out.connect(A.getMaster()); const extra = [];
    if (pz) {   // pizzicato: golpe de cuerda, ataque inmediato y caída rápida (nunca se sostiene)
      out.gain.setValueAtTime(lv, t); out.gain.exponentialRampToValueAtTime(lv * 0.3, t + 0.14); out.gain.exponentialRampToValueAtTime(0.0005, t + 0.8);
      src.start(t); src.stop(t + 0.9);
    } else {    // arco: el sonido crece con el arco, se sostiene con vibrato y se suelta al final
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.25); lg.gain.linearRampToValueAtTime(9, t + 0.7); lfo.connect(lg); lg.connect(src.detune); lfo.start(t); extra.push(lfo);
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(lv, t + (o.hold ? 0.5 : 0.16));
      if (o.hold) { src.loop = true; src.loopStart = Math.min(0.7, buf.duration * 0.25); src.loopEnd = Math.max(src.loopStart + 0.5, buf.duration - 0.25); src.start(t); }
      else { out.gain.setValueAtTime(lv, t + Math.max(0.2, d - 0.05)); out.gain.linearRampToValueAtTime(0, t + d + 0.3); src.start(t); src.stop(t + d + 0.4); lfo.stop(t + d + 0.45); }
    }
    const v = { out, oscs: [src].concat(extra), stop(fast) { const n = ctx.currentTime, r = fast ? 0.05 : 0.4; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); out.gain.linearRampToValueAtTime(0, n + r); v.oscs.forEach(x => { try { x.stop(n + r + 0.05); } catch (e) { } }); live.delete(v); } };
    src.onended = () => live.delete(v); live.add(v); return v;
  }
  function voice(m, o = {}) {
    const set = st.art === 'pizz' && !o.hold ? Samp.pizz : Samp.arco;
    if (set) return sampleVoice(set, m, o);
    return synthVoice(m, o);
  }
  function synthVoice(m, o = {}) {
    A.init(); const ctx = A.getCtx(), t = ctx.currentTime + (o.when || 0), vel = o.vel || 0.6, f = freq(m);
    const out = ctx.createGain(); out.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, f * 6 + 900); lp.Q.value = 0.6;
    const pk = [[480, 5, 1.3], [1450, 4, 1.6], [3000, 3, 1.2]].map(([fq, g, q]) => { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = fq; b.gain.value = g; b.Q.value = q; return b; });
    lp.connect(pk[0]); pk[0].connect(pk[1]); pk[1].connect(pk[2]); pk[2].connect(out); out.connect(A.getMaster());
    const oscs = [], lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.3 + Math.random() * 0.4; lfo.connect(lg);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.22); lg.gain.linearRampToValueAtTime(9, t + 0.8);
    [[0, 'sawtooth', 1], [6, 'sawtooth', 0.8], [-5, 'sawtooth', 0.7], [0, 'triangle', 0.5]].forEach(([dt, type, lv]) => {
      const o2 = ctx.createOscillator(), g = ctx.createGain(); o2.type = type; o2.frequency.value = f; o2.detune.value = dt; g.gain.value = lv * 0.25;
      lg.connect(o2.detune); o2.connect(g); g.connect(lp); o2.start(t); oscs.push(o2);
    });
    lfo.start(t); oscs.push(lfo);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vel * 0.5, t + 0.1);
    const v = { out, oscs, stop(fast) { const n = ctx.currentTime, r = fast ? 0.06 : 0.35; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); out.gain.linearRampToValueAtTime(0, n + r); oscs.forEach(x => { try { x.stop(n + r + 0.05); } catch (e) { } }); live.delete(v); } };
    if (!o.hold) { const d = o.dur || 1.2; out.gain.setValueAtTime(vel * 0.5, t + d); out.gain.linearRampToValueAtTime(0, t + d + 0.3); oscs.forEach(x => x.stop(t + d + 0.4)); setTimeout(() => live.delete(v), (d + 0.6 + (o.when || 0)) * 1000); }
    live.add(v); return v;
  }
  let vT = [];
  function stopPlay() { vT.forEach(clearTimeout); vT = []; [...live].forEach(v => { if (!v.drone) v.stop(true); }); }
  function stopAllSound() { stopPlay(); drones.forEach(v => v.stop(true)); drones.clear(); [...live].forEach(v => v.stop(true)); Met.stop(); Mic.stop(); }

  /* ---------- micrófono + detección de altura (YIN) ---------- */
  function yin(buf, sr, fmin) {
    const N = buf.length, W = N >> 1; let rms = 0; for (let i = 0; i < N; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / N);
    if (rms < 0.008) return null;
    const tMin = Math.max(2, Math.floor(sr / 1500)), tMax = Math.min(W - 1, Math.floor(sr / (fmin || 170))), d = new Float32Array(tMax + 2);
    for (let tau = 1; tau <= tMax; tau++) { let s = 0; for (let j = 0; j < W; j++) { const x = buf[j] - buf[j + tau]; s += x * x; } d[tau] = s; }
    let run = 0; for (let tau = 1; tau <= tMax; tau++) { run += d[tau]; d[tau] = run ? d[tau] * tau / run : 1; }
    let tau = -1; for (let i = tMin; i <= tMax; i++) if (d[i] < 0.13) { while (i + 1 <= tMax && d[i + 1] < d[i]) i++; tau = i; break; }
    if (tau < 0) { let mn = 1, mi = -1; for (let i = tMin; i <= tMax; i++) if (d[i] < mn) { mn = d[i]; mi = i; } if (mn < 0.3) tau = mi; }
    if (tau < 0) return null;
    const a = d[tau - 1] || d[tau], b = d[tau], c = d[tau + 1] || d[tau], den = a + c - 2 * b, sh = den ? (a - c) / (2 * den) : 0;
    return { f: sr / (tau + sh), clarity: 1 - d[tau], rms };
  }
  const Mic = {
    on: false, cbs: new Set(), raf: 0, last: 0,
    async start(fmin) {
      this.fmin = fmin || 170; if (this.on) return true;
      try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
      catch (e) { return false; }
      A.init(); const ctx = A.getCtx(); this.src = ctx.createMediaStreamSource(this.stream); this.an = ctx.createAnalyser(); this.an.fftSize = 4096; this.src.connect(this.an);
      this.buf = new Float32Array(this.an.fftSize); this.on = true; this.hist = [];
      const loop = ts => { if (!this.on) return; this.raf = requestAnimationFrame(loop); if (ts - this.last < 33) return; this.last = ts;
        this.an.getFloatTimeDomainData(this.buf); let r = yin(this.buf, ctx.sampleRate, this.fmin);
        if (r) { const m = 69 + 12 * Math.log2(r.f / st.a4); r.m = m; this.hist.push(m); if (this.hist.length > 3) this.hist.shift(); const s = this.hist.slice().sort((x, y) => x - y); r.m = s[s.length >> 1]; r.f = st.a4 * Math.pow(2, (r.m - 69) / 12); } else this.hist.length = 0;
        this.cbs.forEach(cb => cb(r)); };
      loop(0); return true;
    },
    stop() { if (!this.on) return; this.on = false; cancelAnimationFrame(this.raf); try { this.src.disconnect(); } catch (e) { } if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.cbs.forEach(cb => cb(null)); document.dispatchEvent(new CustomEvent('vn-mic')); }
  };

  /* ---------- bordón ---------- */
  const drones = new Map();
  function toggleDrone(m) {
    if (drones.has(m)) { drones.get(m).forEach(v => v.stop()); drones.delete(m); }
    else { const vs = [voice(m, { hold: true, vel: 0.55 })]; if (st.dronePlus5) vs.push(voice(m + 7, { hold: true, vel: 0.35 })); vs.forEach(v => v.drone = true); drones.set(m, vs); }
    syncDrones();
  }
  drones.forEach = function (f) { Map.prototype.forEach.call(this, (vs, k) => (Array.isArray(vs) ? vs : [vs]).forEach(v => f(v, k))); };
  function syncDrones() { $$('.vn-str').forEach(b => b.classList.toggle('on', drones.has(+b.dataset.m))); const fb = $('#vn-free'); if (fb) fb.classList.toggle('on', drones.has(freeMidi())); }
  const freeMidi = () => { const n = $('#vn-fnote'), o = $('#vn-foct'); return n && o ? 12 * (+o.value + 1) + +n.value : 57; };

  /* ---------- UI base ---------- */
  let root;
  const TABS = [['tuner', '🎻 Afinador y bordón'], ['board', '🎼 Diapasón'], ['metro', '⏱ Metrónomo'], ['train', '🎯 Entrenador'], ['log', '📈 Práctica']];
  function init() {
    root = document.getElementById('tab-violin');
    root.innerHTML = `<div class="toolbar"><div class="seg" id="vn-sub">${TABS.map(t => `<button data-s="${t[0]}">${t[1]}</button>`).join('')}</div>
      <div class="seg" id="vn-art"><button data-a="arco" class="on">Arco</button><button data-a="pizz">Pizzicato</button></div><span id="vn-samp" class="vn-samp"></span></div><div id="vn-body"></div>`;
    $('#vn-sub').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.s); };
    $('#vn-art').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.art = b.dataset.a; $$('#vn-art button').forEach(x => x.classList.toggle('on', x === b)); stopAllSound(); syncDrones(); setSampStatus(); setTimeout(() => voice(69, { dur: 1.3, vel: 0.7 }), 90); };
    show(st.sub); setSampStatus(); A.init(); loadSamples();
    let prevTab = document.body.dataset.tab; new MutationObserver(() => { const t = document.body.dataset.tab; if (prevTab === 'violin' && t !== 'violin') stopAllSound(); prevTab = t; }).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
  }
  function show(s) {
    if (s !== st.sub) { stopAllSound(); trn.running = false; }
    const art = $('#vn-art'); if (art) { if (s !== 'board') { st.art = 'arco'; $$('#vn-art button').forEach(x => x.classList.toggle('on', x.dataset.a === 'arco')); } art.hidden = s !== 'board'; }
    st.sub = s; $$('#vn-sub button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
    const body = $('#vn-body'); body.innerHTML = ''; body.className = 'vn-' + s; ({ tuner, board, metro, train, log }[s])(body);
    body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap');
  }
  const hero = (ico, t, sub) => `<div class="vn-hero stag" style="--i:0"><span class="vn-hico">${ico}</span><div><h2>${t}</h2><p>${sub}</p></div><i class="vn-hwave"></i></div>`;
  const optNotes = sel => T.ROOTS.map(r => `<option value="${r}" ${r === sel ? 'selected' : ''}>${T.fmt(r)}</option>`).join('');
  const optScales = sel => T.SCALE_GROUPS.map(g => `<optgroup label="${g[0]}">${g[1].map(s => `<option value="${s[0]}" ${s[0] === sel ? 'selected' : ''}>${s[1]}</option>`).join('')}</optgroup>`).join('');
  const micBtnLabel = () => Mic.on ? '■ Apagar micrófono' : '🎤 Activar micrófono';
  async function toggleMic(btn, note) {
    if (Mic.on) { Mic.stop(); } else { const ok = await Mic.start(); if (!ok && note) note.textContent = '⚠ No pude usar el micrófono. Permite el acceso en el navegador (en GitHub Pages funciona sin problema; si abres el archivo local, algunos navegadores lo bloquean).'; }
    btn.textContent = micBtnLabel(); btn.classList.toggle('on', Mic.on);
  }

  /* ---------- 1 · Afinador + bordón ---------- */
  function tuner(body) {
    body.innerHTML = hero('🎻', 'Afinador y bordón', 'Escucha tu violín en vivo y te dice cuántos cents te faltan; o deja sonar una nota de fondo para afinar de oído.') + `
      <div class="vn-grid">
        <div class="panel vn-tun stag" style="--i:1">
          <div class="vn-top"><button class="btn vn-micbtn" id="vn-mic">${micBtnLabel()}</button>
            <div class="seg" id="vn-tm"><button data-k="chrom" class="${st.tmode === 'chrom' ? 'on' : ''}">Cromático</button><button data-k="str" class="${st.tmode === 'str' ? 'on' : ''}">Cuerdas</button></div>
            <label class="ctl">La = <select id="vn-a4">${[415, 430, 432, 435, 438, 440, 442, 444].map(v => `<option ${v === st.a4 ? 'selected' : ''}>${v}</option>`).join('')}</select> Hz</label></div>
          <p class="muted" id="vn-note">Activa el micrófono y toca una cuerda al aire. Usa audífonos si también suena el bordón.</p>
          <div class="vn-dial" id="vn-dial"><div class="vn-tilt" id="vn-tilt"><div id="vn-gauge" class="vn-hud"></div>
            <div class="vn-dialtxt"><div class="vn-bignote" id="vn-name">–</div><b id="vn-cents">— ¢</b><span id="vn-hz">— Hz</span><em id="vn-hint"></em></div></div></div>
          <div class="vn-tlabel"><span>Registro de afinación en vivo</span><i>● dentro ±5 ¢ &nbsp; ● cerca &nbsp; ● lejos</i></div>
          <canvas id="vn-trace" width="800" height="240" class="vn-trace"></canvas>
          <div class="vn-strings" id="vn-sl">${STR.map(s => `<span data-m="${s.m}"><i class="vn-sline"></i><b>${s.n}</b><small>${nameOf(s.m)}${octOf(s.m)}</small></span>`).join('')}</div>
        </div>
        <div class="panel vn-drone stag" style="--i:2">
          <h4>BORDÓN · nota sostenida</h4>
          <p class="muted">Toca la cuerda en el violín y afina de oído contra la nota de fondo. Pulsa de nuevo para detenerla.</p>
          <div class="vn-strbtns">${STR.map(s => `<button class="vn-str" data-m="${s.m}"><i class="vn-rings"></i><i class="vn-eq"><u></u><u></u><u></u><u></u></i><b>${s.n}</b><small>${freq(s.m).toFixed(1)} Hz</small></button>`).join('')}</div>
          <label class="ctl vn-chk"><input type="checkbox" id="vn-p5" ${st.dronePlus5 ? 'checked' : ''}> Añadir quinta (1 – 5)</label>
          <h4>Bordón libre</h4>
          <div class="vn-free"><select id="vn-fnote">${NM.map((n, i) => `<option value="${i}" ${i === 9 ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <select id="vn-foct">${[2, 3, 4, 5].map(o => `<option ${o === 3 ? 'selected' : ''}>${o}</option>`).join('')}</select><button class="btn" id="vn-free">♪ Bordón</button></div>
          <button class="btn ghost vn-stop" id="vn-dstop">■ Detener todos</button>
        </div>
      </div>`;
    const note = $('#vn-note'); $('#vn-mic').onclick = e => toggleMic(e.currentTarget, note);
    $('#vn-tm').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.tmode = b.dataset.k; $$('#vn-tm button').forEach(x => x.classList.toggle('on', x === b)); };
    $('#vn-a4').onchange = e => { st.a4 = +e.target.value; $$('.vn-str small').forEach((s, i) => s.textContent = freq(STR[i].m).toFixed(1) + ' Hz'); };
    $('#vn-p5').onchange = e => { st.dronePlus5 = e.target.checked; };
    $$('.vn-str').forEach(b => b.onclick = () => toggleDrone(+b.dataset.m));
    $('#vn-free').onclick = () => toggleDrone(freeMidi());
    $('#vn-dstop').onclick = () => { drones.forEach(v => v.stop()); drones.clear(); syncDrones(); };
    syncDrones(); drawGauge(null);
    const cv = $('#vn-trace'), hist = [];
    const cb = r => {
      if (!document.body.contains(cv)) { Mic.cbs.delete(cb); return; }
      let m = null; if (r) m = r.m;
      hist.push(m); if (hist.length > 180) hist.shift();
      let target = null, cents = null;
      if (m != null) {
        if (st.tmode === 'str') target = STR.reduce((b, s) => Math.abs(s.m - m) < Math.abs(b.m - m) ? s : b, STR[0]).m; else target = Math.round(m);
        cents = (m - target) * 100;
      }
      $('#vn-name').textContent = target == null ? '–' : nameOf(target) + octOf(target);
      $('#vn-cents').textContent = cents == null ? '— ¢' : (cents > 0 ? '+' : '') + cents.toFixed(0) + ' ¢';
      $('#vn-hz').textContent = r ? r.f.toFixed(1) + ' Hz' : '— Hz';
      const ok = cents != null && Math.abs(cents) <= 5;
      $('#vn-hint').textContent = cents == null ? '' : ok ? '✓ afinada' : cents > 0 ? '↓ baja un poco' : '↑ sube un poco';
      $('#vn-hint').className = ok ? 'ok' : '';
      $$('#vn-sl span').forEach(s => s.classList.toggle('on', target != null && +s.dataset.m === target));
      drawGauge(cents); drawTrace(cv, hist, target);
    };
    Mic.cbs.add(cb); cb(null);
    document.addEventListener('vn-mic', () => { const b = $('#vn-mic'); if (b) { b.textContent = micBtnLabel(); b.classList.toggle('on', Mic.on); } }, { once: true });
    if (Mic.on) { $('#vn-mic').classList.add('on'); }
  }
  /* ---------- HUD 3D genérico ---------- */
  const hudWrap = (id, txt) => `<div class="vn-dial" id="${id}"><div class="vn-tilt"><div class="vn-hud"></div><div class="vn-dialtxt">${txt}</div></div></div>`;
  const hpt = (deg, r) => [200 + r * Math.sin(deg * Math.PI / 180), 200 - r * Math.cos(deg * Math.PI / 180)];
  const harc = (a, b, r) => { const p = hpt(a, r), q = hpt(b, r); return `M${p[0].toFixed(2)},${p[1].toFixed(2)} A${r},${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} 1 ${q[0].toFixed(2)},${q[1].toFixed(2)}`; };
  const hwedge = (a0, a1, ri, ro) => { const p = hpt(a0, ri), q = hpt(a0, ro), r = hpt(a1, ro), t = hpt(a1, ri); return `M${p[0].toFixed(2)},${p[1].toFixed(2)} L${q[0].toFixed(2)},${q[1].toFixed(2)} A${ro},${ro} 0 0 1 ${r[0].toFixed(2)},${r[1].toFixed(2)} L${t[0].toFixed(2)},${t[1].toFixed(2)} A${ri},${ri} 0 0 0 ${p[0].toFixed(2)},${p[1].toFixed(2)}Z`; };
  function buildHud(id, o) {
    const dl = $('#' + id); if (!dl) return; const h = dl.querySelector('.vn-hud'); if (h.dataset.b) return; h.dataset.b = 1;
    const n = o.n || 45, sweep = o.sweep || 270, start = o.start == null ? -135 : o.start, step = sweep / n, dN = o.dotsN || 72;
    const layer = (z, inner, cls) => `<svg viewBox="0 0 400 400" class="vn-ly ${cls || ''}" style="transform:translateZ(${z}px)">${inner}</svg>`;
    let ticks = ''; for (let i = 0; i < 120; i++) { const a = i * 3, big = i % 10 === 0, p = hpt(a, big ? 168 : 173), q = hpt(a, 180); ticks += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${big ? '#a78bfa' : '#5a68b8'}" stroke-width="${big ? 2 : 1}" opacity="${big ? .9 : .6}"/>`; }
    let dots = ''; for (let i = 0; i < dN; i++) { const q = hpt(i * 360 / dN, 188); dots += `<circle class="sd" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.3" fill="#67e8f9" opacity=".5"/>`; }
    const L0 = `<circle id="${id}-fl" class="vn-flash" cx="200" cy="200" r="190" fill="none"/><circle cx="200" cy="200" r="196" fill="none" stroke="rgba(180,190,255,.55)" stroke-width="1.5"/><circle cx="200" cy="200" r="193" fill="none" stroke="rgba(103,232,249,.18)" stroke-width="5"/><g class="vn-spin">${ticks}</g>${dots}`;
    let segs = ''; for (let i = 0; i < n; i++) { const a0 = start + i * step + .45, a1 = a0 + step - .9; segs += `<path class="sg" data-i="${i}" d="${hwedge(a0, a1, 128, 158)}"/>`; }
    let labs = ''; (o.labels || []).forEach(([f, t, c]) => { const p = hpt(start + f * sweep, 172); labs += `<text x="${p[0].toFixed(1)}" y="${(p[1] + 3).toFixed(1)}" text-anchor="middle" fill="${c || '#9aa6d6'}" font-size="10" letter-spacing=".05em">${t}</text>`; });
    const L1 = `<defs><filter id="${id}-gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${segs}${sweep < 360 ? `<path d="${harc(start, start + sweep, 164)}" fill="none" stroke="rgba(150,165,255,.35)" stroke-width="1"/><path d="${harc(start, start + sweep, 123)}" fill="none" stroke="rgba(150,165,255,.25)" stroke-width="1"/>` : `<circle cx="200" cy="200" r="164" fill="none" stroke="rgba(150,165,255,.35)"/><circle cx="200" cy="200" r="123" fill="none" stroke="rgba(150,165,255,.25)"/>`}${o.l1 || ''}${labs}`;
    let fine = ''; const fn = Math.round(sweep / 5); for (let i = 0; i <= fn; i++) { const a = start + i * 5, big = i % 9 === 0, p = hpt(a, big ? 100 : 104), q = hpt(a, 110); fine += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#9aa6d6" stroke-width="${big ? 1.8 : 1}" opacity="${big ? .9 : .5}"/>`; }
    let leds = ''; for (let i = 0; i < (o.leds || 0); i++) { const q = hpt(i * 360 / o.leds, 86); leds += `<circle class="led" style="transition-delay:${i * 14}ms" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.6"/>`; }
    const L2 = `<defs><radialGradient id="${id}-d" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#1a2260"/><stop offset=".7" stop-color="#090d30"/><stop offset="1" stop-color="#04061a"/></radialGradient><pattern id="${id}-p" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#6d7bd8" opacity=".35"/></pattern></defs>
      <circle cx="200" cy="200" r="118" fill="url(#${id}-d)" stroke="rgba(167,139,250,.6)" stroke-width="2"/><circle cx="200" cy="200" r="112" fill="url(#${id}-p)"/><circle class="okg" cx="200" cy="200" r="116" fill="none" stroke="#6be675" stroke-width="3"/>${fine}
      <g class="vn-spin r"><path d="${harc(15, 115, 96)}" fill="none" stroke="#22d3ee" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><path d="${harc(195, 295, 96)}" fill="none" stroke="#a78bfa" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><path d="${harc(130, 170, 90)}" fill="none" stroke="#67e8f9" stroke-width="1.2" stroke-dasharray="2 4" opacity=".7"/><path d="${harc(310, 350, 90)}" fill="none" stroke="#67e8f9" stroke-width="1.2" stroke-dasharray="2 4" opacity=".7"/></g>${leds}${o.l2 || ''}`;
    h.innerHTML = layer(-40, L0, 'l0') + layer(0, L1, 'l1') + layer(30, L2, 'l2');
    const tl = dl.querySelector('.vn-tilt');
    dl.addEventListener('pointermove', e => { const r = dl.getBoundingClientRect(); tl.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); tl.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    dl.addEventListener('pointerleave', () => { tl.style.setProperty('--px', 0); tl.style.setProperty('--py', 0); });
  }
  function paintSegs(id, lo, hi, colFn, mid) {
    const dl = $('#' + id); if (!dl) return;
    dl.querySelectorAll('.sg').forEach(sg => { const i = +sg.dataset.i, on = i >= lo && i <= hi, c = on ? colFn(i) : null; sg.style.fill = on ? c : (i === mid ? 'rgba(107,230,117,.45)' : 'rgba(120,135,230,.17)'); sg.style.filter = on ? `drop-shadow(0 0 6px ${c})` : 'none'; });
  }
  const setOk = (id, ok, state) => { const d = $('#' + id); if (!d) return; d.dataset.s = state; d.querySelectorAll('.led').forEach(l => l.classList.toggle('on', ok)); };
  /* suavizado lento de la aguja, como un afinador real */
  function smoother(step) {
    const S = { tgt: null, dv: 0, raf: 0, run() { if (!S.raf) S.raf = requestAnimationFrame(S.tick); }, set(t) { S.tgt = t; S.run(); },
      tick() { S.raf = 0; const goal = S.tgt == null ? 0 : Math.max(-50, Math.min(50, S.tgt)), d = goal - S.dv; S.dv += Math.max(-.32, Math.min(.32, d * .03)); if (!step(S.dv, S.tgt)) return; if (Math.abs(goal - S.dv) > .03) S.raf = requestAnimationFrame(S.tick); } };
    return S;
  }
  const TSEG = 45, TMID = 22, cCol = (c, tol) => Math.abs(c) <= tol ? '#6be675' : Math.abs(c) <= tol * 4 ? '#ffd54a' : '#ff5c8a';
  const TUNLAB = [[0, '−50'], [.25, '−25'], [.5, '0', '#6be675'], [.75, '+25'], [1, '+50']].map(x => [x[0], x[1], x[2]]);
  const needleL1 = (id) => `<g id="${id}-nd" style="transform-origin:200px 200px"><path id="${id}-ndl" d="M193,30 L207,30 L200,48 Z"/></g>`;
  const makeTunerSm = (id, tol) => smoother((dv, tgt) => {
    if (!$('#' + id)) return false;
    const T5 = tol || 5, col = tgt == null ? '#5a68b8' : cCol(dv, T5), idx = Math.round(dv / 50 * 22) + TMID, lo = Math.min(TMID, idx), hi = Math.max(TMID, idx);
    paintSegs(id, lo, hi, () => col, TMID);
    if (tgt == null) $$('#' + id + ' .sg').forEach(sg => { if (+sg.dataset.i !== TMID) { sg.style.fill = 'rgba(120,135,230,.17)'; sg.style.filter = 'none'; } });
    const nd = $('#' + id + '-nd'); nd.style.transform = `rotate(${dv * 2.7}deg)`; nd.style.opacity = tgt == null ? .3 : 1; $('#' + id + '-ndl').setAttribute('fill', col);
    const ok = tgt != null && Math.abs(dv) <= T5 && Math.abs(tgt) <= T5; setOk(id, ok, tgt == null ? 'idle' : ok ? 'ok' : Math.abs(dv) <= T5 * 4 ? 'near' : 'far');
    return true;
  });
  const tunerSm = makeTunerSm('vn-dial');
  function drawGauge(c) { buildHud('vn-dial', { n: TSEG, sweep: 270, start: -135, labels: TUNLAB, leds: 36, l1: needleL1('vn-dial') }); tunerSm.set(c); }
  function drawTrace(cv, hist, target) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
    const vals = hist.filter(x => x != null); const cen = target != null ? target : vals.length ? Math.round(vals[vals.length - 1]) : 69, span = 1.6;
    const y = m => H / 2 - (m - cen) / span * (H / 2 - 6);
    const gr = c.createLinearGradient(0, y(cen + 0.05), 0, y(cen - 0.05)); gr.addColorStop(0, 'rgba(107,230,117,0)'); gr.addColorStop(.5, 'rgba(107,230,117,.28)'); gr.addColorStop(1, 'rgba(107,230,117,0)');
    c.fillStyle = gr; c.fillRect(0, y(cen + 0.28), W, y(cen - 0.28) - y(cen + 0.28));
    c.font = '18px system-ui'; c.textBaseline = 'middle';
    for (let k = Math.ceil(cen - span); k <= Math.floor(cen + span); k++) { const yy = y(k); c.strokeStyle = k === cen ? 'rgba(107,230,117,.85)' : 'rgba(140,160,255,.2)'; c.lineWidth = k === cen ? 2 : 1; c.setLineDash(k === cen ? [] : [4, 6]); c.beginPath(); c.moveTo(56, yy); c.lineTo(W, yy); c.stroke(); c.setLineDash([]); c.fillStyle = k === cen ? '#6be675' : '#8f9ab5'; c.fillText(nameOf(k) + octOf(k), 6, yy); }
    const X = i => 60 + (W - 70) * i / 180, Y = m => Math.max(4, Math.min(H - 4, y(m))), col = m => { const d = Math.abs(m - Math.round(m)) * 100; return d <= 5 ? '#6be675' : d <= 20 ? '#ffd54a' : '#ff5c8a'; };
    for (let i = 1; i < hist.length; i++) { const m = hist[i], p = hist[i - 1]; if (m == null || p == null || Math.abs(m - p) > .8) continue; c.strokeStyle = col(m); c.globalAlpha = .15 + .85 * i / hist.length; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(i - 1), Y(p)); c.lineTo(X(i), Y(m)); c.stroke(); }
    c.globalAlpha = 1;
    for (let i = hist.length - 1; i >= 0; i--) if (hist[i] != null) { const m = hist[i]; c.shadowColor = col(m); c.shadowBlur = 16; c.fillStyle = col(m); c.beginPath(); c.arc(X(i), Y(m), 6, 0, 7); c.fill(); c.shadowBlur = 0; break; }
  }

  /* ---------- 2 · Diapasón ---------- */
  const F1 = [2, 4, 5, 7, 9, 10, 12];                           // semitonos de la 1.ª posición… 7.ª (dedo 1)
  const FINGER = { '-1': 1, '0': 1, '1': 2, '2': 2, '3': 3, '4': 3, '5': 4, '6': 4 };
  function boardNotes(root, scaleId, pos) {
    const sc = T.SCALES[scaleId], names = T.spellAll(root, sc.degs), pcs = names.map(T.pcOf), out = [];
    STR.forEach((s, si) => {
      for (let n = 0; n <= 19; n++) {
        const m = s.m + n, ix = pcs.indexOf(m % 12); if (ix < 0) continue;
        if (pos !== 'all') { const f1 = F1[+pos - 1], d = n - f1; if (n === 0) { if (+pos > 1) continue; } else if (d < -1 || d > 6) continue; }
        const d = n - F1[(pos === 'all' ? 1 : +pos) - 1];
        out.push({ si, n, m, ix, name: names[ix], deg: sc.degs[ix], finger: n === 0 ? 0 : (pos === 'all' ? null : FINGER[d]) });
      }
    });
    return { notes: out, names, pcs, degs: sc.degs };
  }
  function board(body) {
    const sc = [['major', 'Mayor'], ['minor', 'Menor natural']];
    body.innerHTML = hero('🎼', 'Diapasón', 'Mira dónde cae cada dedo en las 4 cuerdas, en cualquier escala y posición. Toca una nota o escucha la escala completa.') + `
      <div class="toolbar vn-tb stag" style="--i:1">
        <label class="ctl">Tónica <select id="b-root">${optNotes(st.root)}</select></label>
        <label class="ctl">Escala <select id="b-scale">${optScales(st.scale)}</select></label>
        <label class="ctl">Posición <select id="b-pos"><option value="all">Todas</option>${[1, 2, 3, 4, 5, 6, 7].map(p => `<option value="${p}" ${String(p) === st.pos ? 'selected' : ''}>${p}.ª posición</option>`).join('')}</select></label>
        <label class="ctl">Etiquetas <select id="b-lab"><option value="note">Notas</option><option value="finger">Dedos</option><option value="deg">Grados</option></select></label>
        <button class="btn" id="b-up">▶ Subir</button><button class="btn" id="b-ud">▶ Subir y bajar</button>
        <label class="ctl">Velocidad <input type="range" id="b-sp" min="0.2" max="0.8" step="0.05" value="0.45"></label>
      </div>
      <div class="panel vn-boardwrap stag" style="--i:2"><div id="vn-neck"></div><p class="muted" id="vn-binfo"></p></div>
      <div class="panel vn-tip"><h4>Cómo leerlo</h4><p class="muted">Las 4 cuerdas aparecen como en un mástil (E arriba, G abajo). El violín no tiene trastes: cada círculo marca dónde cae el dedo, medido sobre la longitud real de la cuerda, por eso las notas se acercan hacia el puente. “0” es cuerda al aire. Con una posición elegida, la franja gris muestra el alcance de la mano; el 1.er dedo en la 1.ª posición toca el 2.º semitono (si baja, es “1 bajo”). En posiciones altas se puede usar el mismo dedo con distinto bajado según la escala.</p>
        <p class="muted"><b style="color:#ff5c8a">●</b> tónica · pulsa cualquier nota para oírla.</p></div>`;
    const g = id => $('#' + id);
    g('b-lab').value = st.lab;
    const redraw = () => drawBoard();
    ['b-root', 'b-scale', 'b-pos', 'b-lab'].forEach(id => g(id).onchange = e => { const v = e.target.value; if (id === 'b-root') st.root = v; if (id === 'b-scale') st.scale = v; if (id === 'b-pos') st.pos = v; if (id === 'b-lab') st.lab = v; stopPlay(); redraw(); });
    g('b-up').onclick = () => playScale(false); g('b-ud').onclick = () => playScale(true);
    drawBoard();
  }
  let boardSvg = null, boardNotesCur = null;
  function drawBoard() {
    const host = $('#vn-neck'); if (!host) return;
    const data = boardNotes(st.root, st.scale, st.pos); boardNotesCur = data;
    const W = 1000, padL = 62, padR = 20, padT = 34, sp = 44, H = padT + sp * 3 + 46, maxN = 19;
    const pos = n => 1 - Math.pow(2, -n / 12), full = pos(maxN + 0.6), X = n => padL + (W - padL - padR) * pos(n) / full;
    const sy = si => padT + (3 - si) * sp;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'vn-svg', role: 'img', 'aria-label': 'Diapasón de violín' });
    svg.appendChild(el('rect', { x: padL - 6, y: padT - 20, width: W - padL - padR + 6, height: sp * 3 + 40, rx: 8, class: 'neck-wood' }));
    if (st.pos !== 'all') { const f1 = F1[+st.pos - 1]; svg.appendChild(el('rect', { x: X(f1 - 1.5), y: padT - 20, width: X(f1 + 6.5) - X(f1 - 1.5), height: sp * 3 + 40, fill: 'rgba(139,92,246,.18)', stroke: 'rgba(179,136,255,.5)', 'stroke-dasharray': '5 4', rx: 6 })); svg.appendChild(el('text', { x: (X(f1 - 1.5) + X(f1 + 6.5)) / 2, y: padT - 26, 'text-anchor': 'middle', fill: '#b388ff', 'font-size': 13, 'letter-spacing': '.12em' }, st.pos + '.ª POSICIÓN')); }
    svg.appendChild(el('line', { x1: padL, x2: padL, y1: padT - 20, y2: padT + sp * 3 + 20, stroke: '#e9edf7', 'stroke-width': 5, opacity: .8 }));
    STR.forEach((s, si) => { svg.appendChild(el('line', { x1: padL - 4, x2: W - padR, y1: sy(si), y2: sy(si), class: 'string', 'stroke-width': 1 + (3 - si) * 0.5 })); svg.appendChild(el('text', { x: 14, y: sy(si) + 5, class: 'strname', 'text-anchor': 'middle', 'font-size': 15 }, s.n)); });
    [3, 5, 7, 9, 12, 15, 17].forEach(n => svg.appendChild(el('text', { x: X(n), y: H - 10, 'text-anchor': 'middle', class: 'fretnum' }, n)));
    svg.appendChild(el('text', { x: padL - 20, y: H - 10, 'text-anchor': 'middle', class: 'fretnum' }, '0'));
    data.notes.forEach(o => {
      const x = o.n === 0 ? padL - 22 : X(o.n), y = sy(o.si), c = G.Fret.degColor(o.deg), root = o.ix === 0;
      const g = el('g', { class: 'dot', style: 'cursor:pointer', 'data-m': o.m, 'data-si': o.si, 'data-n': o.n });
      if (root) g.appendChild(el('circle', { cx: x, cy: y, r: 18, fill: 'none', stroke: c, 'stroke-opacity': .35, 'stroke-width': 1.5 }));
      g.appendChild(el('circle', { cx: x, cy: y, r: 13, fill: '#030409', stroke: c, 'stroke-width': root ? 3 : 2.2 }));
      const lab = st.lab === 'finger' ? (o.finger == null ? '' : o.finger) : st.lab === 'deg' ? o.deg.replace('b', '♭').replace('#', '♯') : T.fmt(o.name);
      g.appendChild(el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'dotlabel', fill: c, 'font-size': 12 }, lab));
      g.onclick = () => { stopPlay(); voice(o.m, { dur: 1.1 }); flash(svg, x, y, c, T.fmt(o.name)); };
      svg.appendChild(g);
    });
    host.innerHTML = ''; host.appendChild(svg); boardSvg = svg; svg._X = X; svg._sy = sy; svg._padL = padL;
    const names = data.names.map(T.fmt).join('  '); $('#vn-binfo').textContent = `${T.fmt(st.root)} ${T.SCALES[st.scale].name}: ${names} · los números de abajo son semitonos desde la cuerda al aire`;
  }
  function flash(svg, x, y, c, label) {
    const g = el('g', { class: 'vn-fl' });
    g.appendChild(el('circle', { cx: x, cy: y, r: 13, fill: 'none', stroke: c, 'stroke-width': 2.6, class: 'fl-ring' }));
    g.appendChild(el('circle', { cx: x, cy: y, r: 13, fill: c, class: 'fl-core' }));
    if (label) g.appendChild(el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'dotlabel', fill: '#050608', 'font-size': 12 }, label));
    svg.appendChild(g); setTimeout(() => g.remove(), 1100);
  }
  function scaleSeq(data) {
    const seen = new Set(), u = data.notes.slice().sort((a, b) => a.m - b.m || a.si - b.si).filter(o => !seen.has(o.m) && seen.add(o.m));
    const s0 = u.findIndex(o => o.ix === 0); if (s0 < 0) return u;
    let e = -1; u.forEach((o, k) => { if (k > s0 && o.ix === 0 && o.m <= u[s0].m + 12) e = k; });
    return u.slice(s0, e < 0 ? u.length : e + 1);
  }
  function playScale(updown) {
    stopPlay(); if (!boardNotesCur) return; const step = +$('#b-sp').value, base = scaleSeq(boardNotesCur), seq = updown ? base.concat(base.slice(0, -1).reverse()) : base, svg = boardSvg;
    seq.forEach((o, k) => {
      const f = () => { const x = o.n === 0 ? svg._padL - 22 : svg._X(o.n); voice(o.m, { dur: step * 1.15, vel: .55 }); flash(svg, x, svg._sy(o.si), G.Fret.degColor(o.deg), T.fmt(o.name)); };
      vT.push(setTimeout(f, k * step * 1000));
    });
  }

  /* ---------- 3 · Metrónomo ---------- */
  const Met = {
    on: false, bpm: load('gsh-vn-bpm', 80), beats: 4, cmp: 0, feel: 6, byE: false, sub: 1, acc: [2, 1, 1, 1], timer: 0, nextT: 0, idx: 0, bar: 0, gm: 0, gP: 3, gM: 1, gR: 30, quiet: false, trainer: false, tEvery: 4, tStep: 4, tMax: 140, taps: [],
    start() { if (this.on) return; A.init(); this.ctx = A.getCtx(); this.on = true; this.nextT = this.ctx.currentTime + 0.08; this.idx = 0; this.bar = 0; this.timer = setInterval(() => this.sched(), 25); ui(); },
    stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); ui(); },
    click(t, level, sub) {
      if (!level) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = sub ? 760 : level === 2 ? 1760 : 1180;
      o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((sub ? .09 : level === 2 ? .38 : .24), t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; o.connect(g); g.connect(lp); lp.connect(A.getMaster()); o.start(t); o.stop(t + 0.08);
    },
    silent(bar) { if (this.gm === 1) return bar % (this.gP + this.gM) >= this.gP; if (this.gm === 2) { if (this._rb !== bar) { this._rb = bar; this._rm = bar >= 1 && Math.random() * 100 < this.gR; } return this._rm; } return false; },
    sched() {
      const c = this.ctx; while (this.nextT < c.currentTime + 0.12) {
        const sub = this.idx % this.sub, beat = Math.floor(this.idx / this.sub) % this.beats, newBar = beat === 0 && sub === 0;
        if (newBar && this.idx > 0) { this.bar++; if (this.trainer && this.bar % this.tEvery === 0 && this.bpm < this.tMax) { this.bpm = Math.min(this.tMax, this.bpm + this.tStep); setTimeout(ui, 0); } }
        const muted = this.silent(this.bar), lvl = sub === 0 ? (this.acc[beat] || 0) : 1;
        if (!muted) this.click(this.nextT, sub === 0 ? lvl : (this.acc[beat] ? 1 : 0), sub > 0);
        const when = Math.max(0, (this.nextT - c.currentTime) * 1000); if (sub === 0) setTimeout(() => { if (this.on) pulse(beat, muted); }, when);
        this.nextT += 60 / this.bpm / (this.cmp && !this.byE ? 3 : 1) / this.sub; this.idx++;
      }
    }
  };
  const TEMPO = [[40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [999, 'Prestissimo']];
  const tName = b => TEMPO.find(t => b < t[0])[1];
  const TMARK = [[50, 'Largo'], [70, 'Adagio'], [92, 'Andante'], [112, 'Moderato'], [132, 'Allegro'], [176, 'Presto']];
  function pulse(beat, muted) {
    document.dispatchEvent(new CustomEvent('gsh-met', { detail: { beat, muted } }));
    $$('.vn-bd').forEach((d, i) => { d.classList.toggle('now', i === beat); d.classList.toggle('mute', !!muted && i === beat); });
    $$('#m-leds .mled').forEach((d, i) => { d.classList.toggle('now', i === beat && !muted); });
    const arm = $('#m-arm'); if (!arm) return;
    if (beat < 0) { arm.style.transition = 'transform .5s ease-out'; arm.style.transform = 'rotate(0deg)'; Met.side = 1; return; }
    Met.side = -Met.side || 1; const dur = 60 / Met.bpm / (Met.cmp && !Met.byE ? 3 : 1);
    arm.style.transition = `transform ${dur}s cubic-bezier(.37,0,.63,1)`; arm.style.transform = `rotate(${Met.side * 28}deg)`;
    const f = $('#m-hud-fl'); if (f) { f.classList.remove('go'); void f.getBoundingClientRect(); f.classList.add('go'); f.dataset.a = Met.acc[beat] === 2 ? 1 : 0; }
  }
  function ui() {
    document.dispatchEvent(new Event('gsh-met-ui'));
    const b = $('#m-bpm'); if (!b) return; b.textContent = Met.bpm; $('#m-name').textContent = tName(Met.bpm); $('#m-range').value = Met.bpm; $('#m-go').textContent = Met.on ? '■ Detener' : '▶ Iniciar'; $('#m-go').classList.toggle('on', Met.on); save('gsh-vn-bpm', Met.bpm);
    const r = $('#m-range'); r.style.setProperty('--p', ((Met.bpm - 30) / 210 * 100) + '%');
    paintSegs('m-hud', 0, Math.round((Met.bpm - 30) / 210 * 44), i => `hsl(${190 + i * 2.6},90%,66%)`);
    const nm = tName(Met.bpm); $$('.vn-tm').forEach(t => t.classList.toggle('on', t.dataset.n === nm || (nm === 'Prestissimo' && t.dataset.n === 'Presto')));
    if (!Met.on) pulse(-1);
    if (Met.onEq && $('#m-eq')) Met.onEq();
  }
  function dots() {
    while (Met.acc.length < Met.beats) Met.acc.push(1); Met.acc.length = Met.beats;
    const lg = $('#m-leds'); if (lg) lg.innerHTML = Met.acc.map((a, i) => { const q = hpt(i * 360 / Met.beats, 72); return `<circle class="mled a${a}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${Met.beats > 8 ? 4 : 5.5}"/>`; }).join('');
    $('#m-dots').innerHTML = Met.acc.map((a, i) => `<button class="vn-bd a${a}" data-i="${i}" title="Pulsa para cambiar: fuerte / normal / silencio"><span>${i + 1}</span></button>`).join('');
  }
  function metro(body) {
    body.innerHTML = hero('⏱', 'Metrónomo', 'Pulso claro con péndulo, acentos que tú eliges, subdivisiones y entrenador de tempo para subir la velocidad poco a poco.') + `
      <div class="vn-metgrid">
        <div class="panel vn-pend stag" style="--i:1">${hudWrap('m-hud', '<div class="vn-bignote" id="m-bpm">80</div><b id="m-name"></b><span>BPM</span>')}</div>
        <div class="panel vn-met stag" style="--i:2">
          <div class="vn-bpm"><button class="btn ghost" data-d="-1">−</button><div><small>AJUSTA EL TEMPO</small></div><button class="btn ghost" data-d="1">+</button></div>
          <input type="range" id="m-range" min="30" max="240" value="${Met.bpm}" class="vn-wide">
          <div class="vn-tmarks">${TMARK.map(t => `<button class="vn-tm" data-bpm="${t[0]}" data-n="${t[1]}"><b>${t[0]}</b><small>${t[1]}</small></button>`).join('')}</div>
          <div class="vn-dots" id="m-dots"></div>
          <div class="vn-actions"><button class="btn vn-go" id="m-go">▶ Iniciar</button><button class="btn ghost" id="m-tap">👆 Tap tempo</button></div>
        </div>
      </div>
      <div class="panel vn-metopts stag" style="--i:3">
        <div class="vn-ctlgrid">
          <label class="ctl">Pulsos <select id="m-beats">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 12].map(n => `<option ${n === Met.beats ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="ctl">Subdivisión <select id="m-sub"><option value="1">♩ negras</option><option value="2">♪ corcheas</option><option value="3">tresillos</option><option value="4">semicorcheas</option></select></label>
          <div class="ctl vn-comp">Compás <div class="seg" id="m-comp">${['2/4','3/4','4/4','6/8','12/8'].map(c => `<button data-c="${c}">${c}</button>`).join('')}</div></div>
          <div class="ctl vn-comp" id="m-feelw" style="display:none">Sensación <div class="seg" id="m-feel"><button data-f="6">En 6</button><button data-f="2">En 2</button><button data-f="3">Hemiola</button></div><small id="m-eq" class="muted"></small></div>
          <div class="ctl vn-comp" id="m-byw" style="display:none">El tempo cuenta <div class="seg" id="m-by"><button data-b="0">Pulsos grandes ♩.</button><button data-b="1">Corcheas ♪</button></div></div>
        </div>
        <div class="vn-ctlgrid vn-gap"><label class="ctl">Compases en silencio <select id="m-gm"><option value="0">Ninguno</option><option value="1">Alternar (toca X, calla Y)</option><option value="2">Al azar</option></select></label>
          <span class="vn-gopt" id="m-g1">suena <input type="number" id="m-gp" min="1" max="16" value="${Met.gP}"> compases · calla <input type="number" id="m-gq" min="1" max="8" value="${Met.gM}"></span>
          <span class="vn-gopt" id="m-g2">probabilidad de silencio <input type="number" id="m-gr" min="5" max="90" step="5" value="${Met.gR}"> %</span></div>
        <label class="ctl vn-chk vn-opts"><input type="checkbox" id="m-tr"> Entrenador de tempo: +<input type="number" id="m-ts" value="${Met.tStep}" min="1" max="20"> BPM cada <input type="number" id="m-te" value="${Met.tEvery}" min="1" max="32"> compases hasta <input type="number" id="m-tm" value="${Met.tMax}" min="40" max="240"></label>
        <p class="muted">Pulsa los números para cambiar el acento: <b>fuerte</b> / normal / silencio. Útil para practicar escalas a tempo creciente.</p>
      </div>`;
    buildHud('m-hud', { n: 45, sweep: 270, start: -135, labels: [[0, '30'], [.25, '82'], [.5, '135'], [.75, '187'], [1, '240']], l2: '<g id="m-leds"></g><g id="m-arm" style="transform-origin:200px 200px"><rect x="196" y="86" width="8" height="26" rx="4" fill="#67e8f9" style="filter:drop-shadow(0 0 8px #67e8f9)"/></g>' });
    $('#m-sub').value = Met.sub; $('#m-gm').value = Met.gm; const gsh = () => { $('#m-g1').style.display = Met.gm === 1 ? '' : 'none'; $('#m-g2').style.display = Met.gm === 2 ? '' : 'none'; }; gsh(); $('#m-tr').checked = Met.trainer;
    dots(); ui();
    body.onclick = e => {
      const tm = e.target.closest('[data-bpm]'); if (tm) { Met.bpm = +tm.dataset.bpm; ui(); return; }
      const d = e.target.closest('[data-d]'); if (d) { Met.bpm = Math.max(30, Math.min(240, Met.bpm + +d.dataset.d)); ui(); return; }
      const bd = e.target.closest('.vn-bd'); if (bd) { const i = +bd.dataset.i; Met.acc[i] = Met.acc[i] === 2 ? 1 : Met.acc[i] === 1 ? 0 : 2; dots(); return; }
      if (e.target.id === 'm-go') { Met.on ? Met.stop() : Met.start(); }
      if (e.target.id === 'm-tap') { const n = performance.now(); Met.taps = Met.taps.filter(t => n - t < 2500); Met.taps.push(n); if (Met.taps.length > 1) { const iv = []; for (let i = 1; i < Met.taps.length; i++) iv.push(Met.taps[i] - Met.taps[i - 1]); Met.bpm = Math.max(30, Math.min(240, Math.round(60000 / (iv.reduce((a, b) => a + b, 0) / iv.length)))); ui(); } }
    };
    $('#m-range').oninput = e => { Met.bpm = +e.target.value; ui(); };
    $('#m-beats').onchange = e => { Met.beats = +e.target.value; Met.cmp = 0; Met.acc = Array.from({ length: Met.beats }, (_, i) => i === 0 ? 2 : 1); dots(); compUi(); };
    $('#m-sub').onchange = e => { Met.sub = +e.target.value; };
    const accFor = () => Array.from({ length: Met.beats }, (_, i) => { if (!Met.cmp) return i === 0 ? 2 : 1; if (Met.feel === 3) return i % 2 === 0 ? 2 : 1; const g = i % 3 === 0; return g ? 2 : (Met.feel === 2 ? 0 : 1); });
    const compUi = () => { const k = Met.beats + '/' + (Met.cmp ? 8 : 4); $$('#m-comp button').forEach(b => b.classList.toggle('on', b.dataset.c === k)); $('#m-feelw').style.display = $('#m-byw').style.display = Met.cmp ? '' : 'none'; $$('#m-by button').forEach(b => b.classList.toggle('on', (+b.dataset.b === 1) === Met.byE)); $$('#m-feel button').forEach(b => b.classList.toggle('on', +b.dataset.f === Met.feel)); const e = $('#m-eq'); if (e) e.textContent = !Met.cmp ? '' : Met.byE ? '♪ = ' + Met.bpm + ' · ♩. = ' + (Math.round(Met.bpm / 3 * 10) / 10) : '♩. = ' + Met.bpm + ' · ' + (Met.bpm * 3) + ' ♪'; };
    Met.onEq = compUi;
    $('#m-comp').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [n, d] = b.dataset.c.split('/').map(Number); Met.beats = n; Met.cmp = d === 8 ? 1 : 0; Met.feel = 6; Met.acc = accFor(); $('#m-beats').value = n; dots(); compUi(); };
    $('#m-by').onclick = e => { const b = e.target.closest('button'); if (!b) return; Met.byE = b.dataset.b === '1'; compUi(); };
    $('#m-feel').onclick = e => { const b = e.target.closest('button'); if (!b) return; Met.feel = +b.dataset.f; Met.acc = accFor(); dots(); compUi(); };
    compUi();
    $('#m-gm').onchange = e => { Met.gm = +e.target.value; gsh(); };
    $('#m-gp').onchange = e => { Met.gP = Math.max(1, +e.target.value); }; $('#m-gq').onchange = e => { Met.gM = Math.max(1, +e.target.value); }; $('#m-gr').onchange = e => { Met.gR = Math.max(5, Math.min(90, +e.target.value)); };
    $('#m-tr').onchange = e => { Met.trainer = e.target.checked; };
    ['m-ts', 'm-te', 'm-tm'].forEach(id => $('#' + id).onchange = e => { const k = { 'm-ts': 'tStep', 'm-te': 'tEvery', 'm-tm': 'tMax' }[id]; Met[k] = +e.target.value; });
  }

  /* ---------- 4 · Entrenador de afinación ---------- */
  const trn = { seq: [], i: 0, res: [], ok: 0, running: false };
  function train(body) {
    body.innerHTML = hero('🎯', 'Entrenador de afinación', 'Toca la escala nota por nota y la app te escucha: te dice si estás alta o baja. También puedes entrenar el oído con intervalos.') + `
      <div class="toolbar stag" style="--i:1"><div class="seg" id="t-mode"><button data-k="mic" class="on">🎤 Escala con micrófono</button><button data-k="ear">👂 Intervalos de oído</button></div></div>
      <div id="t-body"></div>`;
    $('#t-mode').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('#t-mode button').forEach(x => x.classList.toggle('on', x === b)); stopPlay(); if (b.dataset.k === 'ear') { Mic.stop(); trn.running = false; ear($('#t-body')); } else trainMic($('#t-body')); };
    trainMic($('#t-body'));
  }
  function trainSeq() { const d = boardNotes(st.trainRoot, st.trainScale, st.trainPos); return scaleSeq(d); }
  function trainMic(host) {
    host.innerHTML = `
      <div class="panel vn-trn stag" style="--i:2">
        <div class="toolbar">
          <label class="ctl">Tónica <select id="t-root">${optNotes(st.trainRoot)}</select></label>
          <label class="ctl">Escala <select id="t-scale">${optScales(st.trainScale)}</select></label>
          <label class="ctl">Posición <select id="t-pos">${[1, 2, 3, 4, 5, 6, 7].map(p => `<option value="${p}" ${String(p) === st.trainPos ? 'selected' : ''}>${p}.ª</option>`).join('')}</select></label>
          <label class="ctl">Tolerancia <select id="t-tol"><option value="10">Estricta ±10 ¢</option><option value="20">Normal ±20 ¢</option><option value="30">Relajada ±30 ¢</option></select></label>
        </div>
        <div class="toolbar"><button class="btn" id="t-go">🎤 Empezar</button><button class="btn ghost" id="t-hear">▶ Escuchar la nota</button><button class="btn ghost" id="t-all">▶ Escuchar la escala</button></div>
        <p class="muted" id="t-msg">Toca la escala en el violín, nota por nota. La app escucha, te dice si estás alta o baja y avanza cuando la nota queda afinada. Al final verás qué notas fallaron.</p>
        <div class="vn-tstage"><div class="vn-tlab">NOTA OBJETIVO</div>${hudWrap('t-hud', '<div class="vn-bignote" id="t-target">—</div><b id="t-cv">— ¢</b><span>objetivo</span>')}</div>
        <div class="vn-chips" id="t-chips"></div>
        <div id="t-res"></div>
      </div>`;
    $('#t-tol').value = st.tol;
    buildHud('t-hud', { n: TSEG, sweep: 270, start: -135, labels: TUNLAB, leds: 36, l1: needleL1('t-hud') });
    const TS = smoother((dv, tgt) => { if (!$('#t-hud')) return false; const col = tgt == null ? '#5a68b8' : cCol(dv, st.tol), idx = Math.round(dv / 50 * 22) + TMID; paintSegs('t-hud', Math.min(TMID, idx), Math.max(TMID, idx), () => col, TMID); if (tgt == null) $$('#t-hud .sg').forEach(sg => { if (+sg.dataset.i !== TMID) { sg.style.fill = 'rgba(120,135,230,.17)'; sg.style.filter = 'none'; } }); const nd = $('#t-hud-nd'); nd.style.transform = `rotate(${dv * 2.7}deg)`; nd.style.opacity = tgt == null ? .3 : 1; $('#t-hud-ndl').setAttribute('fill', col); const ok = tgt != null && Math.abs(dv) <= st.tol && Math.abs(tgt) <= st.tol; setOk('t-hud', ok, tgt == null ? 'idle' : ok ? 'ok' : Math.abs(dv) <= st.tol * 2 ? 'near' : 'far'); return true; });
    TS.set(null);
    const rebuild = () => { trn.seq = trainSeq(); trn.i = 0; trn.res = []; trn.ok = 0; chips(); $('#t-res').innerHTML = ''; $('#t-target').textContent = trn.seq.length ? T.fmt(trn.seq[0].name) + ' ' + octOf(trn.seq[0].m) : '—'; };
    $('#t-root').onchange = e => { st.trainRoot = e.target.value; rebuild(); };
    $('#t-scale').onchange = e => { st.trainScale = e.target.value; rebuild(); };
    $('#t-pos').onchange = e => { st.trainPos = e.target.value; rebuild(); };
    $('#t-tol').onchange = e => { st.tol = +e.target.value; };
    $('#t-hear').onclick = () => { const o = trn.seq[trn.i] || trn.seq[0]; if (o) { stopPlay(); voice(o.m, { dur: 1.4 }); } };
    $('#t-all').onclick = () => { stopPlay(); trn.seq.forEach((o, k) => vT.push(setTimeout(() => { voice(o.m, { dur: .55 }); $$('.vn-chip')[k] && flashChip(k); }, k * 480))); };
    const msg = $('#t-msg'); let stable = 0, errs = [];
    const cb = r => {
      if (!document.body.contains($('#t-hud'))) { Mic.cbs.delete(cb); return; }
      if (!trn.running || !trn.seq[trn.i]) return; const tg = trn.seq[trn.i];
      if (!r) { stable = 0; TS.set(null); $('#t-cv').textContent = '— ¢'; return; }
      const cents = (r.m - tg.m) * 100, cl = Math.max(-60, Math.min(60, cents));
      TS.set(cl); $('#t-cv').textContent = (cents > 0 ? '+' : '') + cents.toFixed(0) + ' ¢';
      if (Math.abs(cents) <= st.tol) { stable++; errs.push(cents); msg.textContent = '✓ ¡Afinada! Mantén…'; if (stable >= 7) { const mean = errs.reduce((a, b) => a + b, 0) / errs.length; trn.res[trn.i] = mean; trn.i++; stable = 0; errs = []; chips(); if (trn.i >= trn.seq.length) finish(); else $('#t-target').textContent = T.fmt(trn.seq[trn.i].name) + ' ' + octOf(trn.seq[trn.i].m); } }
      else { stable = 0; errs = []; const mm = Math.round(r.m); msg.textContent = Math.abs(cents) < 50 ? (cents > 0 ? '↓ Estás alta ' : '↑ Estás baja ') + Math.abs(cents).toFixed(0) + ' ¢' : `Oigo ${nameOf(mm)}${octOf(mm)}; busca ${T.fmt(tg.name)}${octOf(tg.m)}`; }
    };
    const finish = () => {
      trn.running = false; Mic.stop(); $('#t-go').textContent = '🎤 Empezar'; msg.textContent = '¡Escala completa!';
      const abs = trn.res.map(Math.abs), avg = abs.reduce((a, b) => a + b, 0) / abs.length, worst = abs.indexOf(Math.max(...abs));
      $('#t-res').innerHTML = `<div class="vn-sum"><b>Promedio de error: ${avg.toFixed(1)} ¢</b><span>Nota a trabajar: <b>${T.fmt(trn.seq[worst].name)}${octOf(trn.seq[worst].m)}</b> (${trn.res[worst] > 0 ? 'alta' : 'baja'} ${abs[worst].toFixed(0)} ¢)</span></div>`;
      const lg = load('gsh-vn-train', []); lg.push({ d: Date.now(), s: T.fmt(st.trainRoot) + ' ' + T.SCALES[st.trainScale].name, avg: +avg.toFixed(1) }); save('gsh-vn-train', lg.slice(-50));
    };
    $('#t-go').onclick = async () => {
      if (trn.running) { trn.running = false; Mic.stop(); $('#t-go').textContent = '🎤 Empezar'; return; }
      rebuild(); const ok = await Mic.start(); if (!ok) { msg.textContent = '⚠ No pude usar el micrófono. Permite el acceso en el navegador.'; return; }
      Mic.cbs.add(cb); trn.running = true; stable = 0; errs = []; $('#t-go').textContent = '■ Detener'; msg.textContent = 'Toca la primera nota…'; const o = trn.seq[0]; voice(o.m, { dur: 1.2 });
    };
    rebuild();
  }
  function chips() {
    const h = $('#t-chips'); if (!h) return;
    h.innerHTML = trn.seq.map((o, k) => { const r = trn.res[k], c = G.Fret.degColor(o.deg), cls = r == null ? (k === trn.i ? 'cur' : '') : Math.abs(r) <= st.tol / 2 ? 'good' : Math.abs(r) <= st.tol ? 'ok' : 'bad';
      return `<span class="vn-chip ${cls}" style="--c:${c}"><b>${T.fmt(o.name)}</b>${r == null ? '' : `<i>${r > 0 ? '+' : ''}${r.toFixed(0)}¢</i>`}</span>`; }).join('');
  }
  function flashChip(k) { const c = $$('.vn-chip')[k]; if (c) { c.classList.add('pl'); setTimeout(() => c.classList.remove('pl'), 400); } }
  const INT = [[1, '2.ª menor'], [2, '2.ª mayor'], [3, '3.ª menor'], [4, '3.ª mayor'], [5, '4.ª justa'], [6, 'Tritono'], [7, '5.ª justa'], [8, '6.ª menor'], [9, '6.ª mayor'], [10, '7.ª menor'], [11, '7.ª mayor'], [12, '8.ª']];
  const earSt = { lvl: 'basic', q: null, sc: 0, n: 0, streak: 0, ans: false };
  function ear(host) {
    host.innerHTML = `
      <div class="panel vn-ear stag" style="--i:2">
        <div class="toolbar"><div class="seg" id="e-lvl"><button data-k="basic" class="${earSt.lvl === 'basic' ? 'on' : ''}">Básico</button><button data-k="all" class="${earSt.lvl === 'all' ? 'on' : ''}">Todos los intervalos</button></div>
        <span class="vn-score" id="e-score"></span></div>
        <p class="muted">Escucha las dos notas (suenan una tras otra) e identifica el intervalo. Entrenar el oído es la base de tocar afinado en un instrumento sin trastes.</p>
        <div class="toolbar"><button class="btn" id="e-play">▶ Escuchar</button><button class="btn ghost" id="e-again">↺ Repetir</button><button class="btn ghost" id="e-next">Siguiente ➜</button></div>
        <div class="vn-opts2" id="e-opts"></div><p id="e-fb" class="vn-fb"></p>
      </div>`;
    const set = () => INT.filter(i => earSt.lvl === 'all' || [3, 4, 5, 7, 12].includes(i[0]));
    const score = () => $('#e-score').textContent = `Aciertos: ${earSt.sc}/${earSt.n} · racha ${earSt.streak}`;
    const opts = () => { $('#e-opts').innerHTML = set().map(i => `<button class="btn ghost" data-i="${i[0]}">${i[1]}</button>`).join(''); };
    const nq = () => { const s = set(), it = s[Math.floor(Math.random() * s.length)], low = 55 + Math.floor(Math.random() * 14); earSt.q = { a: low, b: low + it[0], i: it[0] }; earSt.ans = false; $('#e-fb').textContent = ''; $$('#e-opts button').forEach(b => b.className = 'btn ghost'); playQ(); };
    const playQ = () => { stopPlay(); const q = earSt.q; if (!q) return; voice(q.a, { dur: .9 }); voice(q.b, { dur: 1.2, when: 1.0 }); };
    $('#e-lvl').onclick = e => { const b = e.target.closest('button'); if (!b) return; earSt.lvl = b.dataset.k; $$('#e-lvl button').forEach(x => x.classList.toggle('on', x === b)); opts(); nq(); };
    $('#e-play').onclick = () => { if (!earSt.q) nq(); else playQ(); }; $('#e-again').onclick = playQ; $('#e-next').onclick = nq;
    $('#e-opts').onclick = e => {
      const b = e.target.closest('button'); if (!b || !earSt.q || earSt.ans) return; earSt.ans = true; earSt.n++; const ok = +b.dataset.i === earSt.q.i;
      if (ok) { earSt.sc++; earSt.streak++; b.classList.add('good'); $('#e-fb').textContent = '✓ ¡Correcto!'; } else { earSt.streak = 0; b.classList.add('bad'); $$('#e-opts button').forEach(x => { if (+x.dataset.i === earSt.q.i) x.classList.add('good'); }); $('#e-fb').textContent = `Era ${INT.find(i => i[0] === earSt.q.i)[1]}: ${nameOf(earSt.q.a)} → ${nameOf(earSt.q.b)}`; }
      score(); playQ();
    };
    opts(); score();
  }

  /* ---------- 5 · Práctica (registro, racha y meta diaria) ---------- */
  const Prac = { t0: 0, run: false, tm: 0 };
  const CATICO = ['🎼', '🎵', '🖐', '🏹', '👂', '💪', '✨'];
  const CATS = ['Escalas', 'Piezas', 'Cambios de posición', 'Golpes de arco', 'Afinación y oído', 'Técnica / etudes', 'Otro'];
  const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function log(body) {
    const goal = load('gsh-vn-goal', 20);
    body.innerHTML = hero('📈', 'Práctica', 'Cronometra tu estudio, anota en qué trabajaste y mira tu constancia: la racha y la meta diaria te mantienen en marcha.') + `
      <div class="vn-grid vn-logg">
        <div class="panel vn-timer stag" style="--i:1"><h4>SESIÓN DE PRÁCTICA</h4>
          <div id="p-cw" class="vn-clockwrap">${hudWrap('p-hud', '<div class="vn-clock" id="p-clock">00:00</div><small id="p-sub">de la meta de hoy</small>')}</div>
          <input type="hidden" id="p-cat" value="${CATS[0]}">
          <div class="vn-cats" id="p-cats">${CATS.map((c, i) => `<button class="${i === 0 ? 'on' : ''}" data-c="${c}">${CATICO[i]} ${c}</button>`).join('')}</div>
          <input id="p-note" class="vn-input" placeholder="Nota opcional: pieza, compás, qué mejorar…">
          <div class="vn-actions"><button class="btn vn-go" id="p-go">▶ Iniciar</button><button class="btn ghost" id="p-save">💾 Guardar sesión</button></div>
        </div>
        <div class="panel vn-stats stag" style="--i:2"><h4>TU PROGRESO</h4><div id="p-stats"></div>
          <label class="ctl">Meta diaria <input type="number" id="p-goal" min="5" max="240" value="${goal}"> min</label></div>
      </div>
      <div class="panel stag" style="--i:3"><h4>HISTORIAL</h4><div id="p-list"></div></div>`;
    buildHud('p-hud', { n: 60, sweep: 360, start: 0, dotsN: 60, leds: 24 });
    $('#p-cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#p-cat').value = b.dataset.c; $$('#p-cats button').forEach(x => x.classList.toggle('on', x === b)); };
    $('#p-go').onclick = () => { if (Prac.run) { Prac.acc = (Prac.acc || 0) + (Date.now() - Prac.t0); Prac.run = false; clearInterval(Prac.tm); $('#p-go').textContent = '▶ Continuar'; } else { Prac.t0 = Date.now(); Prac.run = true; Prac.tm = setInterval(clock, 500); $('#p-go').textContent = '❚❚ Pausa'; } clock(); };
    $('#p-save').onclick = () => { const ms = (Prac.acc || 0) + (Prac.run ? Date.now() - Prac.t0 : 0); if (ms < 5000) return; const L = load('gsh-vn-log', []); L.push({ d: Date.now(), ms, cat: $('#p-cat').value, note: $('#p-note').value.trim() }); save('gsh-vn-log', L.slice(-300)); Prac.acc = 0; Prac.run = false; clearInterval(Prac.tm); $('#p-go').textContent = '▶ Iniciar'; $('#p-note').value = ''; clock(); stats(); };
    $('#p-goal').onchange = e => { save('gsh-vn-goal', Math.max(5, +e.target.value || 20)); stats(); };
    $('#p-list').onclick = e => { const b = e.target.closest('[data-del]'); if (!b) return; const L = load('gsh-vn-log', []); L.splice(+b.dataset.del, 1); save('gsh-vn-log', L); stats(); };
    clock(); stats();
  }
  function clock() {
    const c = $('#p-clock'); if (!c) { clearInterval(Prac.tm); return; }
    const ms = (Prac.acc || 0) + (Prac.run ? Date.now() - Prac.t0 : 0), s = Math.floor(ms / 1000);
    c.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    const goal = load('gsh-vn-goal', 20), today = load('gsh-vn-log', []).filter(x => dayKey(x.d) === dayKey(Date.now())).reduce((a, b) => a + b.ms, 0), pr = Math.min(1, (today + ms) / (goal * 60000));
    const sb = $('#p-sub'); if (sb) sb.textContent = Math.round(pr * 100) + '% de tu meta de ' + goal + ' min';
    paintSegs('p-hud', 0, Math.round(pr * 59) - (pr > 0 ? 0 : 1), i => `hsl(${190 + i * 1.7},90%,66%)`);
    $$('#p-hud .sd').forEach((d, i) => { d.setAttribute('opacity', i === s % 60 && Prac.run ? 1 : .4); d.setAttribute('r', i === s % 60 && Prac.run ? 3 : 1.3); });
    const w = $('#p-cw'); if (w) w.classList.toggle('run', Prac.run);
    setOk('p-hud', Prac.run, Prac.run ? 'ok' : 'idle');
  }
  function stats() {
    const L = load('gsh-vn-log', []), goal = load('gsh-vn-goal', 20), today = dayKey(Date.now()), byDay = {};
    L.forEach(x => { const k = dayKey(x.d); byDay[k] = (byDay[k] || 0) + x.ms; });
    const tMin = Math.round((byDay[today] || 0) / 60000); let streak = 0, d = new Date(); if (!byDay[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (byDay[dayKey(d)] >= 60000) { streak++; d.setDate(d.getDate() - 1); }
    const wk = L.filter(x => Date.now() - x.d < 7 * 864e5).reduce((a, b) => a + b.ms, 0) / 60000, tot = L.reduce((a, b) => a + b.ms, 0) / 60000, pct = Math.min(100, Math.round(tMin / goal * 100));
    const pts = Math.round(tot) + streak * 10;
    const sh = $('#p-stats'); if (!sh) return; clock();
    const days = [], DN = ['D', 'L', 'M', 'X', 'J', 'V', 'S']; for (let i = 6; i >= 0; i--) { const dd = new Date(); dd.setDate(dd.getDate() - i); days.push({ n: DN[dd.getDay()], v: (byDay[dayKey(dd)] || 0) / 60000, t: i === 0 }); }
    const mx = Math.max(goal, ...days.map(x => x.v), 1), bars = days.map((x, i) => { const h = Math.max(3, x.v / mx * 100), gy = 100 - goal / mx * 100; return `<g><rect x="${i * 46 + 8}" y="${110 - h}" width="30" height="${h}" rx="8" fill="${x.v >= goal ? 'url(#vnBr)' : 'url(#vnBp)'}" opacity="${x.v ? 1 : .35}"${x.t ? ' stroke="#67e8f9" stroke-width="1.5"' : ''}/><text x="${i * 46 + 23}" y="128" text-anchor="middle" fill="${x.t ? '#67e8f9' : '#8f9ab5'}" font-size="11">${x.n}</text>${x.v ? `<text x="${i * 46 + 23}" y="${104 - h}" text-anchor="middle" fill="#cfd6ff" font-size="10">${Math.round(x.v)}</text>` : ''}</g>`; }).join('');
    const gl = 110 - goal / mx * 100;
    sh.innerHTML = `<div class="vn-kpis"><div class="k1"><span class="flame">${streak ? '🔥' : '🕯'}</span><b>${streak}</b><small>días seguidos</small></div><div class="k2"><b>${tMin}<em>/${goal}</em></b><small>min hoy</small></div><div class="k3"><b>${Math.round(wk)}</b><small>min esta semana</small></div><div class="k4"><span>⭐</span><b>${pts}</b><small>puntos</small></div></div>
      <svg viewBox="0 0 322 138" class="vn-week"><defs><linearGradient id="vnBp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b82f6"/></linearGradient><linearGradient id="vnBr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6be675"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
        <line x1="0" x2="322" y1="${gl}" y2="${gl}" stroke="#ffd54a" stroke-dasharray="4 5" opacity=".6"/><text x="320" y="${gl - 4}" text-anchor="end" fill="#ffd54a" font-size="9">meta ${goal}′</text>${bars}</svg>
      <p class="muted">${pct >= 100 ? '¡Meta del día cumplida! 🎉' : 'Cada día cuenta: la constancia mejora la afinación más que sesiones largas y raras.'}</p>`;
    $('#p-list').innerHTML = L.length ? L.slice().reverse().map((x, i) => { const ci = Math.max(0, CATS.indexOf(x.cat)); return `<div class="vn-row" style="--c:hsl(${ci * 48 + 200},85%,68%)"><span class="vn-rdate">${new Date(x.d).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</span><b>${CATICO[ci]} ${x.cat}</b><span class="vn-rmin">${Math.round(x.ms / 60000) || '<1'} min</span><em>${x.note || ''}</em><button class="btn ghost" data-del="${L.length - 1 - i}" title="Borrar">✕</button></div>`; }).join('') : '<p class="muted">Aún no hay sesiones. Inicia el cronómetro, practica y guarda la sesión.</p>';
  }

  G.Violin = { init, voice, metro, stop: stopAllSound, Met, Mic, hudWrap, buildHud, paintSegs, makeTunerSm, needleL1, TSEG, TUNLAB, hpt, tName, TMARK };
})(window.GSH = window.GSH || {});
