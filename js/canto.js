/* Guitar Sound Hack · Laboratorio de Canto (V1.4q): rango, afinador de voz, armonías, tonalidad, calentamiento */
(function (G) {
  'use strict';
  const A = G.Audio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], V = () => G.Violin;
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const nm = m => { m = Math.round(m); return NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  const S = Object.assign({ gdv: 0, sub: 'range', lo: null, hi: null, root: 0, mode: 'maj', prog: 0, pick: 0, style: 'up3', oct: 4, bpm: 80, mine: 0, mute: {}, wu: 0, sLo: 55, sHi: 69, sKey: 0, acc: 'worship', vv: .6, gd: 'vox', cmp: 0 }, load('gsh-cn', {}));
  if (S.gdv !== 2) { S.gd = 'piano'; S.gdv = 2; }
  const sv = () => save('gsh-cn', S);
  const VT = [['Soprano', 60, 81, '#f9a8d4'], ['Mezzosoprano', 57, 77, '#c4b5fd'], ['Contralto', 53, 74, '#a78bfa'], ['Tenor', 47, 67, '#67e8f9'], ['Barítono', 43, 64, '#38bdf8'], ['Bajo', 40, 60, '#818cf8']];
  const MAXS = 5;
  const hero = (ico, t, sub) => `<div class="vn-hero stag" style="--i:0"><span class="vn-hico">${ico}</span><div><h2>${t}</h2><p>${sub}</p></div><i class="vn-hwave"></i></div>`;
  const br = '<i class="dr-br a"></i><i class="dr-br b"></i><i class="dr-br c"></i><i class="dr-br d"></i>';
  const noteOpts = (sel, lo = 36, hi = 88) => { let s = ''; for (let m = lo; m <= hi; m++) s += `<option value="${m}" ${m === sel ? 'selected' : ''}>${nm(m)}</option>`; return s; };
  const keyOpts = sel => NN.map((n, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${n}</option>`).join('');

  /* ---- micrófono (se pide una sola vez y se reutiliza) ---- */
  const Live = {
    cb: null, on: false, idle: 0,
    async start(fn) { clearTimeout(this.idle); const ok = await V().Mic.start(70); if (!ok) return false; this.detach(); this.cb = r => fn(r && r.f >= 70 && r.f <= 1100 ? r : null); V().Mic.cbs.add(this.cb); this.on = true; return true; },
    detach() { if (this.cb) { V().Mic.cbs.delete(this.cb); this.cb = null; } this.on = false; },
    stop() { this.detach(); clearTimeout(this.idle); this.idle = setTimeout(() => this.release(), 90000); },
    release() { clearTimeout(this.idle); this.detach(); V().Mic.stop(); }
  };

  /* ---- dial estilo termostato (referencia del usuario): disco oscuro con relieve, anillo de marcas, arco morado con punto luminoso ---- */
  const P = (a, r) => { const t = a * Math.PI / 180; return [120 + r * Math.sin(t), 120 - r * Math.cos(t)]; };
  const arcD = (a1, a2, r) => { if (Math.abs(a2 - a1) < .4) return ''; const [x1, y1] = P(a1, r), [x2, y2] = P(a2, r); return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
  function dialHtml(id, mode) {
    let ticks = ''; for (let i = 0; i < 120; i++) { const a = i * 3, mj = i % 5 === 0, [x1, y1] = P(a, mj ? 79 : 82), [x2, y2] = P(a, 88); ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${mj ? '#a8aed6' : '#6b7094'}" stroke-width="${mj ? 1.1 : .8}" opacity="${mj ? .85 : .55}"/>`; }
    const lab = mode === 'prog' ? [['0 s', 52], ['' + MAXS + ' s', 188]] : [['−50', 52], ['+50', 188]];
    return `<div class="cn-dial" id="${id}"><svg viewBox="0 0 240 236" role="img" aria-label="dial">
      <defs>
        <radialGradient id="${id}-dk" cx=".35" cy=".25" r=".95"><stop offset="0" stop-color="#31354f"/><stop offset=".5" stop-color="#1b1e35"/><stop offset="1" stop-color="#0c0e1e"/></radialGradient>
        <radialGradient id="${id}-kn" cx=".5" cy=".28" r=".9"><stop offset="0" stop-color="#202441"/><stop offset=".7" stop-color="#0f1226"/><stop offset="1" stop-color="#080a18"/></radialGradient>
        <linearGradient id="${id}-rm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
        <linearGradient id="${id}-ir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset=".5" stop-color="#7c5cff"/><stop offset="1" stop-color="#7c5cff" stop-opacity=".15"/></linearGradient>
        <linearGradient id="${id}-g1" gradientUnits="userSpaceOnUse" x1="25" y1="0" x2="215" y2="0"><stop offset="0" stop-color="#5b3df5"/><stop offset=".55" stop-color="#8b6cff"/><stop offset="1" stop-color="#d9ceff"/></linearGradient>
        <linearGradient id="${id}-g2" gradientUnits="userSpaceOnUse" x1="25" y1="0" x2="215" y2="0"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#b7f7c5"/></linearGradient>
        <filter id="${id}-sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="9" stdDeviation="8" flood-color="#000" flood-opacity=".75"/></filter>
        <filter id="${id}-sk" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".7"/></filter>
        <filter id="${id}-gl" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>
      <path d="${arcD(-135, 135, 108)}" fill="none" stroke="#14172b" stroke-width="7" stroke-linecap="round"/>
      <path id="${id}-a2" fill="none" stroke="url(#${id}-g1)" stroke-width="9" stroke-linecap="round" filter="url(#${id}-gl)" opacity=".9"/>
      <path id="${id}-a1" fill="none" stroke="url(#${id}-g1)" stroke-width="6" stroke-linecap="round"/>
      <circle cx="120" cy="120" r="100" fill="url(#${id}-dk)" filter="url(#${id}-sh)"/>
      <circle cx="120" cy="120" r="99" fill="none" stroke="url(#${id}-rm)" stroke-width="1.4"/>
      <circle cx="120" cy="120" r="93" fill="none" stroke="#090b17" stroke-width="3"/><circle cx="120" cy="120" r="94.8" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1"/>
      ${ticks}
      <circle cx="120" cy="120" r="70" fill="url(#${id}-kn)" filter="url(#${id}-sk)"/>
      <circle cx="120" cy="120" r="69.5" fill="none" stroke="url(#${id}-rm)" stroke-width="1.6"/>
      <circle cx="120" cy="120" r="63" fill="none" stroke="url(#${id}-ir)" stroke-width="3" filter="url(#${id}-gl)" opacity=".7"/>
      <circle cx="120" cy="120" r="63" fill="none" stroke="url(#${id}-ir)" stroke-width="1.6"/>
      <g id="${id}-hd"><circle cx="120" cy="120" r="14" fill="#8b6cff" opacity=".5" filter="url(#${id}-gl)"/><circle cx="120" cy="120" r="8" fill="#0c0e1e" stroke="#fff" stroke-width="3.2"/></g>
      <text id="${id}-n" x="120" y="132" text-anchor="middle" class="cn-dn">—</text>
      <text id="${id}-c" x="120" y="153" text-anchor="middle" class="cn-dc">${mode === 'prog' ? '' : '— ¢'}</text>
      <text id="${id}-s" x="120" y="171" text-anchor="middle" class="cn-ds">listo</text>
      ${lab.map(l => `<text x="${l[1]}" y="228" text-anchor="middle" class="cn-dl">${l[0]}</text>`).join('')}</svg></div>`;
  }
  function mkDial(id, mode) {
    mode = mode || 'cents'; const dl = document.getElementById(id), g = s => document.getElementById(id + s), hd = g('-hd'), a1 = g('-a1'), a2 = g('-a2'), base = mode === 'prog' ? -135 : 0;
    let cur = 0, tgt = 0, act = false;
    const draw = () => { if (!hd || !document.body.contains(hd)) return;
      if (mode === 'prog') { cur += (tgt - cur) * .22; if (Math.abs(tgt - cur) < .0005) cur = tgt; } else { const d = tgt - cur; cur += Math.max(-.32, Math.min(.32, d * .03)); }
      const a = mode === 'prog' ? -135 + cur * 270 : cur / 50 * 135, d = a >= base ? arcD(base, a, 108) : arcD(a, base, 108); a1.setAttribute('d', d); a2.setAttribute('d', d);
      const [x, y] = P(a, 108); hd.setAttribute('transform', `translate(${(x - 120).toFixed(2)} ${(y - 120).toFixed(2)})`); hd.style.opacity = act ? 1 : .5; requestAnimationFrame(draw); };
    draw();
    const state = (ok, st) => { const u = `url(#${id}-g${ok ? 2 : 1})`; a1.setAttribute('stroke', u); a2.setAttribute('stroke', u); if (dl) dl.dataset.s = st; };
    return {
      mode, set(c) { if (c == null) { act = false; tgt = 0; state(false, 'idle'); if (mode === 'cents') { g('-n').textContent = '—'; g('-c').textContent = '— ¢'; g('-s').textContent = 'listo'; } return; } act = true; tgt = c; const ok = Math.abs(c) <= 12; state(ok, ok ? 'ok' : 'near'); },
      prog(p) { act = p > 0; tgt = Math.max(0, Math.min(1, p)); }
    };
  }
  function dialShow(id, sm, r, target) {
    if (!$('#' + id)) return; if (!r) { sm.set(null); return; }
    let m = r.m, n = target != null ? target + 12 * Math.round((m - target) / 12) : Math.round(m), c = (m - n) * 100;
    $('#' + id + '-n').textContent = target != null ? nm(target) : nm(n); $('#' + id + '-c').textContent = (c > 0 ? '+' : '') + Math.round(c) + ' ¢';
    $('#' + id + '-s').textContent = Math.abs(c) <= 12 ? '✔ AFINADO' : c > 0 ? '↓ BAJA UN POCO' : '↑ SUBE UN POCO'; sm.set(Math.max(-50, Math.min(50, c)));
  }

  /* ---- piano brillante ---- */
  function defsSvg() { return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="cn-gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8edff"/><stop offset="1" stop-color="#96a7ff"/></linearGradient>
    <linearGradient id="cn-gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232b7a"/><stop offset="1" stop-color="#05071f"/></linearGradient>
    <linearGradient id="cn-gon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8fbff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
    <linearGradient id="cn-gbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2d6ff"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
    <linearGradient id="cn-glive" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f9a8d4"/></linearGradient>
    <linearGradient id="cn-gext" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs></svg>`; }
  function keys(lo, hi, bars, id) {
    const a = 36, b = 84, W = 14, wk = []; for (let m = a; m <= b; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) wk.push(m);
    const xo = m => wk.indexOf(m) >= 0 ? wk.indexOf(m) * W : (wk.indexOf(m - 1) + .68) * W, inR = m => lo != null && hi != null && m >= lo && m <= hi, ex = m => (m === lo || m === hi) ? ' ext' : '';
    let s = `<svg viewBox="0 0 ${wk.length * W} ${bars ? 124 : 82}" class="cn-keys" ${id ? `id="${id}"` : ''}>`;
    wk.forEach(m => s += `<rect data-m="${m}" x="${xo(m)}" y="0" width="${W - 1}" height="70" rx="2.5" class="kw${inR(m) ? ' kon' : ''}${ex(m)}"/>`);
    for (let m = a; m <= b; m++) if ([1, 3, 6, 8, 10].includes(m % 12)) s += `<rect data-m="${m}" x="${xo(m)}" y="0" width="${W * .62}" height="43" rx="2" class="kb${inR(m) ? ' kbon' : ''}${ex(m)}"/>`;
    wk.filter(m => m % 12 === 0).forEach(m => s += `<text x="${xo(m) + 2}" y="79" class="kl">${nm(m)}</text>`);
    if (bars) VT.forEach((v, i) => { const x1 = xo(v[1]), x2 = xo(v[2]) + W, y = 88 + i * 6; s += `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="4" rx="2" fill="${v[3]}" opacity="${S.vt === v[0] ? 1 : .35}"/>`; });
    return s + '</svg>';
  }
  function kLive(id, m, cls) { cls = cls || 'live'; const s = $('#' + id); if (!s) return; $$('.' + cls, s).forEach(e => e.classList.remove(cls)); if (m != null) { const e = $('[data-m="' + m + '"]', s); if (e) e.classList.add(cls); } }
  function classify(lo, hi) {
    const sc = VT.map(v => { const ov = Math.max(0, Math.min(hi, v[2]) - Math.max(lo, v[1])), un = Math.max(hi, v[2]) - Math.min(lo, v[1]); return [v, ov / un]; }).sort((x, y) => y[1] - x[1]); return sc;
  }

  /* ---- sonido: pad de voces, acompañamiento y voz guía "ah" ---- */
  const pads = new Set(), pn = (m, t, v, d) => A.note(m, Math.max(0, t - A.getCtx().currentTime), v, d), fq = m => 440 * Math.pow(2, (m - 69) / 12);
  function pad(m, t, dur, vol) {
    const ctx = A.getCtx(), f = fq(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = .5; const oc = [];
    [['triangle', -4, .6], ['sawtooth', 4, .22], ['sine', 0, .8]].forEach(([ty, dt, gg]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = ty; o.frequency.value = f; o.detune.value = dt; og.gain.value = gg; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .6); oc.push(o); });
    lp.connect(g); g.connect(A.getMaster()); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .12); g.gain.setValueAtTime(vol, t + Math.max(.15, dur - .1)); g.gain.linearRampToValueAtTime(0, t + dur + .35);
    const v = { g, oc }; pads.add(v); oc[0].onended = () => pads.delete(v);
  }
  const FM = { a: [[800, 1], [1150, .5], [2800, .18]], e: [[400, 1], [2000, .4], [2800, .2]], i: [[290, 1], [2300, .35], [3000, .2]], o: [[450, 1], [800, .55], [2830, .12]], u: [[325, 1], [700, .4], [2700, .1]] };
  function vox(m, t, dur, vw, o) {
    o = o || {}; const ctx = A.getCtx(), f = fq(m), osc = ctx.createOscillator(), out = ctx.createGain(), vol = (o.vol || .5);
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f, t);
    if (o.glide != null) { osc.frequency.setValueAtTime(f, t + dur * .08); osc.frequency.linearRampToValueAtTime(fq(o.glide), t + dur * .95); }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.3; lg.gain.value = f * .007; lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + dur + .4);
    (FM[vw] || FM.a).forEach(([fc, gg]) => { const bp = ctx.createBiquadFilter(), g2 = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = fc; bp.Q.value = 5; g2.gain.value = gg * 2.2; osc.connect(bp); bp.connect(g2); g2.connect(out); });
    let node = out; if (o.trill) { const tm = ctx.createGain(); tm.gain.value = .55; const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.type = 'square'; l2.frequency.value = 24; l2g.gain.value = .45; l2.connect(l2g); l2g.connect(tm.gain); l2.start(t); l2.stop(t + dur + .4); out.connect(tm); node = tm; }
    const att = o.stac ? .01 : .07, rel = o.stac ? .05 : .12, hold = o.stac ? Math.min(dur, .2) : dur; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol, t + att); out.gain.setValueAtTime(vol, t + Math.max(att, hold - rel)); out.gain.linearRampToValueAtTime(0, t + hold + .05);
    node.connect(A.getMaster()); osc.start(t); osc.stop(t + dur + .4); const v = { g: out, oc: [osc] }; pads.add(v); osc.onended = () => pads.delete(v);
  }
  function padsOff() { if (!pads.size) return; const ctx = A.getCtx(); pads.forEach(v => { try { v.g.gain.cancelScheduledValues(0); v.g.gain.setTargetAtTime(0, ctx.currentTime, .03); v.oc.forEach(o => o.stop(ctx.currentTime + .25)); } catch (e) { } }); pads.clear(); }

  /* ---- UI base ---- */
  const SUBS = [['range', '🎯 Mi rango'], ['tuner', '🎚 Afinador'], ['harm', '🎼 Armonías'], ['key', '🔑 Tonalidad'], ['warm', '🔥 Calentamiento']];
  let root;
  function init() {
    root = $('#tab-canto'); root.innerHTML = defsSvg() + `<div class="toolbar"><div class="seg" id="cn-sub">${SUBS.map(s => `<button data-s="${s[0]}">${s[1]}</button>`).join('')}</div></div><div id="cn-body"></div>`;
    $('#cn-sub').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.s); };
    show(S.sub);
    let prevI = null; const enter = () => { try { const cur = A.getInstrument(); if (A.INSTRUMENTS[cur].fam !== 'piano') { prevI = cur; A.setInstrument(A.lastFor('piano')); } } catch (e) { } }, leave = () => { if (prevI) { try { A.setInstrument(prevI); } catch (e) { } prevI = null; } };
    enter();
    let prev = document.body.dataset.tab; new MutationObserver(() => { const t = document.body.dataset.tab; if (prev === 'canto' && t !== 'canto') { stopAll(); leave(); } if (prev !== 'canto' && t === 'canto') enter(); prev = t; }).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
  }
  function halt() { Harm.stop(); Warm.stop(); Cap.stop(); Live.stop(); padsOff(); if (A.stop) A.stop(); }
  function stopAll() { halt(); Live.release(); }
  function show(s) { if (s !== S.sub) halt(); S.sub = s; sv(); $$('#cn-sub button').forEach(b => b.classList.toggle('on', b.dataset.s === s)); const b = $('#cn-body'); b.innerHTML = ''; ({ range, tuner, harm, key, warm }[s])(b); b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); }
  const info = (t, items) => `<div class="panel cn-info stag" style="--i:1"><div class="dr-kt"><small>${t}</small></div><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></div>`;

  /* ---- Mi rango ---- */
  const Cap = { k: null, vals: [], t0: 0, timer: 0, held: false, pend: false, sm: null, stop() { clearInterval(this.timer); this.k = null; this.held = false; this.pend = false; Live.stop(); } };
  function range(body) {
    body.innerHTML = hero('🎯', 'Mi rango vocal', 'Mantén pulsado el botón y canta tu nota más grave; luego haz lo mismo con la más aguda. Voz de pecho, sin falsete.') + `
      <div class="dr-bgrid"><div class="panel vn-pend stag" style="--i:1">${dialHtml('cr-hud', 'prog')}</div>
        <div class="panel stag" style="--i:2"><div class="dr-kt"><small>PRUEBA DE RANGO · MANTÉN PULSADO HASTA ${MAXS} s</small></div>
          <div class="cn-caps"><div class="cn-cap" id="cr-lo"><small>NOTA MÁS GRAVE</small><b id="cr-lov">${S.lo != null ? nm(S.lo) : '—'}</b><div class="cn-hrow"><button class="cn-hold" data-k="lo">🎤 Mantén y canta grave</button><i class="cn-pie" id="cr-pie-lo" style="--p:0deg"><b>0</b></i></div></div>
            <div class="cn-cap" id="cr-hi"><small>NOTA MÁS AGUDA</small><b id="cr-hiv">${S.hi != null ? nm(S.hi) : '—'}</b><div class="cn-hrow"><button class="cn-hold" data-k="hi">🎤 Mantén y canta aguda</button><i class="cn-pie" id="cr-pie-hi" style="--p:0deg"><b>0</b></i></div></div></div>
          <p class="muted" id="cr-msg">Mantén pulsado el botón mientras cantas. Suéltalo cuando termines, o espera los ${MAXS} segundos. El micrófono se pide solo la primera vez.</p>
          <div class="dr-ctlrow"><label class="ctl">Grave <select id="cr-sl">${noteOpts(S.lo || 48, 30, 76)}</select></label><label class="ctl">Aguda <select id="cr-sh">${noteOpts(S.hi || 72, 40, 90)}</select></label><button class="btn ghost" id="cr-set">Ajustar a mano</button><button class="btn ghost" id="cr-clr">Borrar</button></div></div></div>
      <div class="panel dr-frame stag" style="--i:3">${br}<div class="dr-kt"><small>TU RANGO · EL PIANO SE ILUMINA MIENTRAS CANTAS</small></div><div id="cr-res"></div></div>`;
    const sm = mkDial('cr-hud', 'prog'); Cap.sm = sm; res();
    const msg = t => { const e = $('#cr-msg'); if (e) e.textContent = t; }, rst = () => { $$('.cn-cap').forEach(c => c.classList.remove('rec')); ['lo', 'hi'].forEach(k => { const p = $('#cr-pie-' + k); if (p) { p.style.setProperty('--p', '0deg'); p.firstChild.textContent = '0'; } }); sm.prog(0); $('#cr-hud-n').textContent = '—'; $('#cr-hud-c').textContent = ''; $('#cr-hud-s').textContent = 'listo'; kLive('cr-k', null); kLive('cr-k', null, 'ext2'); };
    const onPitch = r => { if (!$('#cr-hud')) return; $('#cr-hud-n').textContent = r ? nm(r.m) : '—'; kLive('cr-k', r ? Math.round(r.m) : null);
      if (r && Cap.k) { Cap.vals.push(Math.round(r.m)); if (Cap.vals.length > 6) { const v = Cap.vals.slice().sort((x, y) => x - y); kLive('cr-k', Cap.k === 'lo' ? v[Math.floor(v.length * .1)] : v[Math.floor(v.length * .9)], 'ext2'); } } };
    async function begin(k) {
      if (Cap.k || Cap.pend) return; Cap.pend = true; Cap.held = true; msg('Preparando el micrófono…');
      const ok = await Live.start(onPitch); Cap.pend = false;
      if (!ok) { Cap.held = false; msg('No pude usar el micrófono. Permítelo en el navegador y vuelve a intentarlo.'); return; }
      if (!Cap.held) { Live.stop(); msg('Micrófono listo. Ahora mantén pulsado el botón mientras cantas.'); return; }
      Cap.k = k; Cap.vals = []; Cap.t0 = performance.now(); rst(); $('#cr-' + k).classList.add('rec'); msg(k === 'lo' ? 'Canta tu nota más grave y mantén pulsado…' : 'Canta tu nota más aguda y mantén pulsado…');
      Cap.timer = setInterval(() => { const t = (performance.now() - Cap.t0) / 1000, p = $('#cr-pie-' + k); if (!p) { Cap.stop(); return; } p.style.setProperty('--p', Math.min(360, t / MAXS * 360) + 'deg'); p.firstChild.textContent = Math.min(MAXS, Math.floor(t)); sm.prog(t / MAXS); $('#cr-hud-c').textContent = Math.min(MAXS, Math.floor(t)) + ' s'; $('#cr-hud-s').textContent = 'CANTANDO'; if (t >= MAXS) finish(); }, 80);
    }
    function finish() {
      const k = Cap.k; if (!k) return; clearInterval(Cap.timer); Cap.k = null; Live.stop(); const v = Cap.vals.slice().sort((x, y) => x - y); rst();
      if (v.length < 8) { msg('No te escuché. Mantén pulsado mientras cantas, cerca del micrófono.'); return; }
      const pick = k === 'lo' ? v[Math.floor(v.length * .1)] : v[Math.floor(v.length * .9)]; S[k] = pick; if (S.lo != null && S.hi != null && S.lo > S.hi) { const t = S.lo; S.lo = S.hi; S.hi = t; } sv();
      $('#cr-lov').textContent = S.lo != null ? nm(S.lo) : '—'; $('#cr-hiv').textContent = S.hi != null ? nm(S.hi) : '—'; msg('Listo: ' + (k === 'lo' ? 'nota grave ' : 'nota aguda ') + nm(pick) + '. ' + (S.lo == null || S.hi == null ? 'Ahora haz la otra.' : '')); res();
    }
    $$('.cn-hold').forEach(b => { const k = b.dataset.k, up = () => { Cap.held = false; if (Cap.k === k) finish(); };
      b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } begin(k); }; b.onpointerup = up; b.onpointercancel = up; b.oncontextmenu = e => e.preventDefault();
      b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(k); } }; b.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') up(); }; });
    $('#cr-set').onclick = () => { S.lo = +$('#cr-sl').value; S.hi = +$('#cr-sh').value; if (S.lo > S.hi) { const t = S.lo; S.lo = S.hi; S.hi = t; } sv(); $('#cr-lov').textContent = nm(S.lo); $('#cr-hiv').textContent = nm(S.hi); res(); };
    $('#cr-clr').onclick = () => { S.lo = S.hi = null; S.vt = null; sv(); $('#cr-lov').textContent = $('#cr-hiv').textContent = '—'; res(); };
  }
  function res() {
    const h = $('#cr-res'); if (!h) return;
    if (S.lo == null || S.hi == null) { h.innerHTML = keys(null, null, true, 'cr-k') + '<p class="muted">Canta tus dos notas extremas para ver tu tipo de voz.</p>'; return; }
    const sc = classify(S.lo, S.hi), best = sc[0][0], sec = sc[1]; S.vt = best[0]; sv(); const oct = ((S.hi - S.lo) / 12).toFixed(1);
    h.innerHTML = `<div class="cn-vt"><div><small>TIPO DE VOZ MÁS PROBABLE</small><b style="color:${best[3]};text-shadow:0 0 20px ${best[3]}">${best[0]}</b></div><div><small>RANGO</small><b>${nm(S.lo)} – ${nm(S.hi)}</b></div><div><small>EXTENSIÓN</small><b>${oct} octavas</b></div></div>` + keys(S.lo, S.hi, true, 'cr-k') +
      `<p class="muted">También cercano: <b>${sec[0][0]}</b>. Las voces se solapan y los rangos son aproximados; lo que importa es el rango donde cantas cómodo.</p>`;
  }

  /* ---- Afinador de voz ---- */
  function tuner(body) {
    body.innerHTML = hero('🎚', 'Afinador de voz', 'Canta una nota larga: el dial te dice qué nota es y si vas alta o baja.') + `
      <div class="dr-bgrid"><div class="panel vn-pend stag" style="--i:1">${dialHtml('tv-hud')}</div>
        <div class="panel stag" style="--i:2"><div class="dr-kt"><small>NOTA DE REFERENCIA</small></div>
          <div class="dr-ctlrow"><label class="ctl">Nota <select id="tv-n">${noteOpts(S.lo != null ? S.lo + 4 : 60, 36, 88)}</select></label><button class="btn ghost" id="tv-hear">🔊 Oír nota</button><label class="ctl chk"><input type="checkbox" id="tv-cmp" ${S.cmp ? 'checked' : ''}> Medirme contra esta nota</label></div>
          <div class="dr-ctlrow"><button class="btn vn-go" id="tv-go">🎤 Escuchar mi voz</button></div><p class="muted" id="tv-msg">Pulsa «Escuchar mi voz» y canta una nota larga.</p></div></div>
      <div class="panel dr-frame stag" style="--i:3">${br}<div class="dr-kt"><small>TU NOTA EN EL PIANO</small></div>${keys(null, null, false, 'tv-k')}</div>` +
      info('¿CÓMO FUNCIONA EL AFINADOR?', ['El micrófono escucha tu voz y mide su frecuencia (Hz). La app la convierte en la nota musical más cercana: eso es el número grande del centro y la tecla que se enciende.', 'El punto del dial muestra cuánto te desvías de esa nota, en «cents» (100 cents = 1 semitono). Punto a la derecha: estás un poco alta, hay que bajar. A la izquierda: estás baja, hay que subir.', 'Cuando estás a ±12 cents el arco se pone verde: afinado.', 'Si activas «Medirme contra esta nota», eliges una nota (por ejemplo la que te da el piano con «Oír nota») y el dial te dice si la estás cantando justa. Es la forma de practicar entonación.']);
    const sm = mkDial('tv-hud'); let miss = 0;
    const tg = () => $('#tv-cmp').checked ? +$('#tv-n').value : null;
    $('#tv-cmp').onchange = e => { S.cmp = e.target.checked ? 1 : 0; sv(); };
    $('#tv-hear').onclick = () => { A.init(); A.stop && A.stop(); const m = +$('#tv-n').value; A.note(m, 0, .8, 2.6); kLive('tv-k', m, 'gd'); setTimeout(() => kLive('tv-k', null, 'gd'), 2600); };
    $('#tv-go').onclick = async e => { if (Live.on) { Live.stop(); sm.set(null); kLive('tv-k', null); e.target.textContent = '🎤 Escuchar mi voz'; e.target.classList.remove('on'); return; }
      const ok = await Live.start(r => { kLive('tv-k', r ? Math.round(r.m) : null); if (!r) { if (++miss > 15) dialShow('tv-hud', sm, null); return; } miss = 0; dialShow('tv-hud', sm, r, tg()); });
      if (!ok) { $('#tv-msg').textContent = 'No pude usar el micrófono. Permítelo en el navegador.'; return; } e.target.textContent = '■ Detener'; e.target.classList.add('on'); $('#tv-msg').textContent = 'Escuchando…'; };
  }

  /* ---- Armonías ---- */
  const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
  const PROGS = { maj: [['I – V – vi – IV', [0, 4, 5, 3]], ['I – IV – V – I', [0, 3, 4, 0]], ['I – vi – IV – V', [0, 5, 3, 4]], ['ii – V – I – vi', [1, 4, 0, 5]], ['I – IV – vi – V', [0, 3, 5, 4]]], min: [['i – VI – III – VII', [0, 5, 2, 6]], ['i – iv – v – i', [0, 3, 4, 0]], ['i – VII – VI – VII', [0, 6, 5, 6]], ['i – iv – VII – III', [0, 3, 6, 2]]] };
  const CHN = { maj: ['', 'm', 'm', '', '', 'm', '°'], min: ['m', '°', '', 'm', 'm', '', ''] };
  const scaleNote = (idx, root, mode) => { const sc = SC[mode], o = Math.floor(idx / 7), d = ((idx % 7) + 7) % 7; return root + sc[d] + 12 * o; };
  const STY = { up3: ['Tercera arriba', [[0, 1], [2, 2]]], dn3: ['Tercera abajo', [[0, 1], [-2, 2]]], dn6: ['Sexta abajo', [[0, 1], [-5, 2]]], tri: ['Tríada (3 voces)', [[0, 1], [-2, 2], [-4, 3]]] };
  function build() {
    const sc = SC[S.mode], r = S.root, prog = PROGS[S.mode][Math.min(S.prog, PROGS[S.mode].length - 1)][1], t0 = 12 * (S.oct + 1) + r;
    return prog.map(d => {
      const idx = d + [0, 2, 4][S.pick]; let m0 = scaleNote(idx, t0, S.mode); while (m0 > t0 + 11) m0 -= 12; while (m0 < t0 - 1) m0 += 12;
      const notes = STY[S.style][1].map(([off, v]) => ({ v, m: m0 + scaleNote(idx + off, 0, S.mode) - scaleNote(idx, 0, S.mode) }));
      return { chord: NN[(r + sc[d]) % 12] + CHN[S.mode][d], notes, tri: [0, 2, 4].map(o => scaleNote(d + o, 48 + r, S.mode)), bass: scaleNote(d, 36 + r, S.mode) };
    });
  }
  const ACC = {
    worship: { n: 'Worship (percusión suave)', kit: 'worship', vol: .6, pat: { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }, crash: 1,
      comp(s, c, t, sp) { if (s === 0) { c.tri.forEach(m => pad(m, t, 16 * sp, .11)); pn(c.bass, t, .55, 3); } if (s % 2 === 0) pn(c.tri[[0, 1, 2, 1][(s / 2) % 4]] + 12, t, .3, .8); } },
    rock: { n: 'Rock', kit: 'rock', vol: .6, pat: { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }, crash: 1,
      comp(s, c, t) { if (s % 2) return; const v = s % 4 === 0 ? .6 : .42; pn(c.tri[0], t, v, .35); pn(c.tri[2], t, v, .35); pn(c.bass, t, .55, .35); } },
    balada: { n: 'Balada', kit: 'pop', vol: .5, pat: { hhc: 'x...x...x...x...', snare: '....x.......x...', kick: 'x.....x.x.......' }, crash: 0,
      comp(s, c, t, sp) { if (s === 0) { c.tri.forEach(m => pad(m, t, 16 * sp, .09)); } if (s === 0 || s === 8) pn(c.bass, t, .5, 2); if (s % 2 === 0) pn(c.tri[[0, 1, 2, 1][(s / 2) % 4]] + 12, t, .34, 1); } },
    piano: { n: 'Solo piano (sin percusión)', comp(s, c, t) { if (s === 0 || s === 8) { c.tri.forEach(m => pn(m, t, s ? .35 : .5, 2.6)); pn(c.bass, t, .5, 2.6); } } },
    none: { n: 'Solo voces guía', comp() { } }
  };
  const VEL = { x: .75, X: 1, g: .35 };
  const Harm = {
    on: false, timers: [], tm: 0, idx: -1,
    stop() { this.on = false; clearInterval(this.tm); this.timers.forEach(clearTimeout); this.timers = []; this.idx = -1; $$('.cn-col.now').forEach(c => c.classList.remove('now')); Live.stop(); padsOff(); const b = $('#hm-go'); if (b) { b.textContent = '▶ Escuchar con acompañamiento'; b.classList.remove('on'); } if (A.stop) A.stop(); },
    mark(t, fn) { this.timers.push(setTimeout(() => { if (this.on) fn(); }, Math.max(0, (t - A.getCtx().currentTime) * 1000))); },
    play(sm) {
      this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; const ch = build(), spb = 60 / S.bpm, sp = spb / 4, ac = ACC[S.acc] || ACC.worship, total = ch.length * 16, vv = S.vv;
      const b = $('#hm-go'); if (b) { b.textContent = '■ Detener'; b.classList.add('on'); }
      let k = -16, t = ctx.currentTime + .2;
      const hit = (id, tt, v) => { if (G.Drums && G.Drums.hitK && ac.kit) G.Drums.hitK(ac.kit, id, tt, v * (ac.vol || 1)); };
      const sched = (k, t) => {
        if (k < 0) { if (ac.kit && k % 4 === 0) hit('hhc', t, .9); if (k % 4 === 0) this.mark(t, () => { const e = $('#hm-cnt'); if (e) e.textContent = 'Entrada: ' + (k / 4 + 5) ; }); return; }
        const bar = k >> 4, s = k & 15, c = ch[bar];
        if (s === 0) { c.notes.forEach(n => { if (!S.mute[n.v]) pad(n.m, t, 16 * sp * .97, .42 * vv); }); this.mark(t, () => { this.idx = bar; $$('.cn-col.now').forEach(e => e.classList.remove('now')); $$('.cn-row').forEach(r => { const e = r.children[bar + 1]; if (e) e.classList.add('now'); }); const e = $('#hm-cnt'); if (e) e.textContent = ''; }); }
        if (ac.pat) { for (const id in ac.pat) { const chr = ac.pat[id][s]; if (chr && chr !== '.') hit(id, t, VEL[chr]); } if (ac.crash && bar === 0 && s === 0) hit('crash', t, .8); }
        ac.comp(s, c, t, sp);
      };
      this.tm = setInterval(() => { if (!this.on) return; while (t < ctx.currentTime + .12) { sched(k, t); t += sp; k++; if (k >= total) k = 0; } }, 25);
      if (S.mine) Live.start(r => { const c = ch[this.idx]; if (!c) return; const tt = c.notes.find(n => n.v === S.mine); dialShow('hm-hud', sm, r, tt ? tt.m : null); });
    },
    example(v) {
      v = +v; this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; const ch = build(), dur = Math.min(60 / S.bpm * 4, 2.2), t0 = ctx.currentTime + .1;
      ch.forEach((c, i) => { const n = c.notes.find(x => x.v === v); if (!n) return; pad(n.m, t0 + i * dur, dur * .97, .5); this.mark(t0 + i * dur, () => { $$('.cn-col.now').forEach(e => e.classList.remove('now')); const r = $('.cn-row[data-v="' + v + '"]'); if (r && r.children[i + 1]) r.children[i + 1].classList.add('now'); }); });
      this.timers.push(setTimeout(() => { if (this.on) this.stop(); }, (ch.length * dur + .5) * 1000));
    }
  };
  function harm(body) {
    body.innerHTML = hero('🎼', 'Armonías', 'Elige tonalidad, progresión y estilo. Oye cada voz sola (▶), luego con el acompañamiento, y canta la tuya.') + `
      <div class="panel stag" style="--i:1"><div class="cn-ctls">
        <label class="ctl">Tonalidad <select id="hm-r">${keyOpts(S.root)}</select></label>
        <label class="ctl">Modo <select id="hm-m"><option value="maj">Mayor</option><option value="min">Menor</option></select></label>
        <label class="ctl">Progresión <select id="hm-p"></select></label>
        <label class="ctl">Melodía canta <select id="hm-k"><option value="0">la raíz</option><option value="1">la tercera</option><option value="2">la quinta</option></select></label>
        <label class="ctl">Armonía <select id="hm-s">${Object.keys(STY).map(k => `<option value="${k}">${STY[k][0]}</option>`).join('')}</select></label>
        <label class="ctl">Octava <select id="hm-o"><option value="3">3 (grave)</option><option value="4">4 (media)</option><option value="5">5 (aguda)</option></select></label>
        <label class="ctl">Acompañamiento <select id="hm-a">${Object.keys(ACC).map(k => `<option value="${k}">${ACC[k].n}</option>`).join('')}</select></label>
        <label class="ctl">Tempo <input type="range" id="hm-b" min="50" max="140" value="${S.bpm}"></label>
        <label class="ctl">Volumen de las voces <input type="range" id="hm-vv" min="0" max="1" step=".05" value="${S.vv}"></label>
        <label class="ctl">Yo canto la <select id="hm-me"><option value="0">ninguna</option><option value="1">voz 1</option><option value="2">voz 2</option><option value="3">voz 3</option></select></label></div></div>
      <div class="cn-hgrid"><div class="panel dr-frame stag" style="--i:2">${br}<div class="cn-lanes" id="hm-st"></div><p class="muted"><b>▶</b> oye esa voz sola como un pad (para saber cómo suena). Toca una nota para oírla. Toca el nombre «Voz N» para silenciarla y cantarla tú. <span id="hm-cnt" style="color:#67e8f9"></span></p></div>
        <div class="panel vn-pend stag" style="--i:3">${dialHtml('hm-hud')}<div class="dr-ctlrow" style="margin-top:10px"><button class="btn vn-go" id="hm-go">▶ Escuchar con acompañamiento</button></div></div></div>`;
    $('#hm-m').value = S.mode; $('#hm-k').value = S.pick; $('#hm-s').value = S.style; $('#hm-o').value = S.oct; $('#hm-me').value = S.mine; $('#hm-a').value = S.acc;
    const pl = () => { $('#hm-p').innerHTML = PROGS[S.mode].map((p, i) => `<option value="${i}" ${i === S.prog ? 'selected' : ''}>${p[0]}</option>`).join(''); };
    const st = () => { const ch = build(), nv = STY[S.style][1].length; const lanes = ['1', '2', '3'].slice(0, nv);
      $('#hm-st').innerHTML = `<div class="cn-row"><span></span>${ch.map(c => `<div class="cn-col"><b>${c.chord}</b></div>`).join('')}</div>` + lanes.map((v, i) => `<div class="cn-row v${v} ${S.mute[v] ? 'mute' : ''}" data-v="${v}"><span class="cn-lb"><u>Voz ${v}</u><button class="cn-pl" data-ex="${v}" title="Oír esta voz sola">▶</button></span>${ch.map(c => `<div class="cn-col" data-m="${c.notes[i].m}"><i>${nm(c.notes[i].m)}</i></div>`).join('')}</div>`).join(''); };
    pl(); st(); const sm = mkDial('hm-hud');
    const ch = () => { Harm.stop(); S.prog = Math.min(S.prog, PROGS[S.mode].length - 1); sv(); st(); };
    $('#hm-r').onchange = e => { S.root = +e.target.value; ch(); }; $('#hm-m').onchange = e => { S.mode = e.target.value; S.prog = 0; pl(); ch(); }; $('#hm-p').onchange = e => { S.prog = +e.target.value; ch(); };
    $('#hm-k').onchange = e => { S.pick = +e.target.value; ch(); }; $('#hm-s').onchange = e => { S.style = e.target.value; ch(); }; $('#hm-o').onchange = e => { S.oct = +e.target.value; ch(); };
    $('#hm-a').onchange = e => { S.acc = e.target.value; Harm.stop(); sv(); };
    $('#hm-b').oninput = e => { S.bpm = +e.target.value; sv(); }; $('#hm-vv').oninput = e => { S.vv = +e.target.value; sv(); }; $('#hm-me').onchange = e => { S.mine = +e.target.value; sv(); };
    $('#hm-st').onclick = e => {
      const ex = e.target.closest('[data-ex]'); if (ex) { Harm.example(ex.dataset.ex); return; }
      const lb = e.target.closest('.cn-lb u'); if (lb) { const r = lb.closest('.cn-row'), v = r.dataset.v; S.mute[v] = !S.mute[v]; r.classList.toggle('mute', S.mute[v]); sv(); return; }
      const c = e.target.closest('.cn-col[data-m]'); if (c) { Harm.stop(); A.init(); pad(+c.dataset.m, A.getCtx().currentTime + .02, 1.6, .5); c.classList.add('now'); setTimeout(() => c.classList.remove('now'), 1500); } };
    $('#hm-go').onclick = () => { Harm.on ? Harm.stop() : Harm.play(sm); };
  }

  /* ---- Tonalidad ---- */
  function key(body) {
    body.innerHTML = hero('🔑', 'Tonalidad para tu voz', 'Descubre en qué tonalidad te queda cómoda una canción, sin forzar la voz.') +
      info('¿PARA QUÉ SIRVE ESTA SECCIÓN?', ['Cada canción tiene una nota grave y una aguda en su melodía. Si la aguda te queda por encima de tu rango, la cantas forzada; si la grave queda por debajo, no la alcanzas.', 'Aquí pones tu rango (viene de «Mi rango») y el de la canción. La app busca la tonalidad en la que la melodía cabe completa en tu voz y te dice cuántos semitonos subir o bajar.', 'Con ese resultado, el guitarrista o pianista toca la canción en esa tonalidad (con cejilla en guitarra o transportando en el piano) y tú cantas cómodo. Es lo que se hace antes de ensayar un tema nuevo.']) + `
      <div class="dr-bgrid"><div class="panel stag" style="--i:1"><div class="dr-kt"><small>TU RANGO CÓMODO</small></div>
        <div class="dr-ctlrow"><label class="ctl">Grave <select id="ky-ml">${noteOpts(S.lo || 48, 30, 76)}</select></label><label class="ctl">Aguda <select id="ky-mh">${noteOpts(S.hi || 69, 40, 90)}</select></label></div>
        <div class="dr-kt"><small>LA CANCIÓN (MELODÍA)</small></div>
        <div class="dr-ctlrow"><label class="ctl">Nota grave <select id="ky-sl">${noteOpts(S.sLo, 36, 84)}</select></label><label class="ctl">Nota aguda <select id="ky-sh">${noteOpts(S.sHi, 40, 90)}</select></label><label class="ctl">Tonalidad original <select id="ky-k">${keyOpts(S.sKey)}</select></label></div>
        <p class="muted">Si no sabes tu rango, mídelo en «Mi rango». Deja 1 o 2 semitonos libres en los extremos para cantar con comodidad.</p></div>
        <div class="panel dr-frame stag" style="--i:2">${br}<div id="ky-out"></div></div></div>`;
    const go = () => {
      const ml = +$('#ky-ml').value, mh = +$('#ky-mh').value, sl = +$('#ky-sl').value, sh = +$('#ky-sh').value, k = +$('#ky-k').value; S.sLo = sl; S.sHi = sh; S.sKey = k; sv();
      const out = []; for (let s = -7; s <= 7; s++) { const lo = sl + s, hi = sh + s; if (lo >= ml && hi <= mh) { const margin = Math.min(lo - ml, mh - hi), center = Math.abs((lo + hi) / 2 - (ml + mh) / 2); out.push({ s, margin, center, key: (k + s + 120) % 12, lo, hi }); } }
      out.sort((a, b) => a.center - b.center || Math.abs(a.s) - Math.abs(b.s));
      const o = $('#ky-out'); if (sh - sl > mh - ml) { o.innerHTML = `<div class="cn-vt"><div><small>RESULTADO</small><b style="color:#f9a8d4">La melodía es más ancha que tu rango</b></div></div><p class="muted">La canción abarca ${sh - sl} semitonos y tu rango ${mh - ml}. Prueba una versión con melodía más estrecha o canta las notas extremas una octava más cerca.</p>`; return; }
      if (!out.length) { o.innerHTML = '<div class="cn-vt"><div><small>RESULTADO</small><b style="color:#f9a8d4">Ninguna tonalidad cabe entre −7 y +7</b></div></div>'; return; }
      const b = out[0], sign = b.s > 0 ? '+' + b.s : '' + b.s;
      o.innerHTML = `<div class="cn-vt"><div><small>MEJOR TONALIDAD</small><b style="color:#67e8f9;text-shadow:0 0 20px #22d3ee">${NN[b.key]}</b></div><div><small>CAMBIO</small><b>${b.s === 0 ? 'la original' : sign + ' semitonos'}</b></div><div><small>MARGEN</small><b>${b.margin} semitonos</b></div></div>` + keys(b.lo, b.hi, false, 'ky-k2') +
        `<p class="muted">En ${NN[b.key]} cantarías de <b>${nm(b.lo)}</b> a <b>${nm(b.hi)}</b>.</p><div class="dr-kits">${out.slice(1, 7).map(x => `<button class="on" style="pointer-events:none">${NN[x.key]} (${x.s > 0 ? '+' : ''}${x.s})</button>`).join('')}</div><p class="muted">Otras tonalidades que también caben, entre paréntesis el cambio en semitonos.${b.s > 0 ? ' Con cejilla en el traste ' + b.s + ' tocas las formas de la tonalidad original.' : ''}</p>`;
    };
    $$('#tab-canto select').forEach(s => { if (s.id.startsWith('ky')) s.onchange = go; }); go();
  }

  /* ---- Calentamiento (con voz guía) ---- */
  const WU = [
    { n: 'Escala de 5 notas', p: [0, 2, 4, 5, 7, 5, 4, 2, 0], v: 'a', l: 'ah', d: 'Sube y baja cinco notas diciendo «ah» en cada una. Boca abierta, mandíbula relajada.' },
    { n: 'Do-re-mi', p: [0, 2, 4, 5, 7, 9, 11, 12], vs: ['o', 'e', 'i', 'a', 'o', 'a', 'i', 'o'], ls: ['do', 're', 'mi', 'fa', 'sol', 'la', 'si', 'do'], d: 'La escala completa cantando el nombre de las notas.' },
    { n: 'Arpegio', p: [0, 4, 7, 12, 7, 4, 0], v: 'o', l: 'oh', d: 'Las notas del acorde, ligadas y suaves, con «oh».' },
    { n: 'Sirena', p: [0, 12, 0], du: [2, 2, 1], glide: 1, v: 'u', l: 'uu', d: 'Desliza la voz hacia arriba y hacia abajo como una sirena, sin saltos.' },
    { n: 'Staccato', p: [0, 0, 0, 0, 7, 7, 7, 7, 0], stac: 1, v: 'a', l: 'ja', d: 'Notas cortas y rebotadas, «ja ja ja ja», empujadas desde el abdomen.' },
    { n: 'Trino de labios', p: [0, 2, 4, 2, 0], du: [2, 2, 2, 2, 2], trill: 1, v: 'u', l: 'brr', d: 'Vibra los labios («brrr») mientras subes y bajas despacio: relaja la voz.' }];
  const Warm = {
    on: false, timers: [],
    stop() { this.on = false; this.timers.forEach(clearTimeout); this.timers = []; Live.stop(); padsOff(); $$('.cn-wn.now').forEach(c => c.classList.remove('now')); kLive('wu-k', null, 'gd'); kLive('wu-k', null); const b = $('#wu-go'); if (b) { b.textContent = '▶ Empezar'; b.classList.remove('on'); } if (A.stop) A.stop(); },
    start(sm) {
      this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; const b = $('#wu-go'); if (b) { b.textContent = '■ Detener'; b.classList.add('on'); }
      const w = WU[S.wu], pat = w.p, du = w.du || pat.map(() => 1), lo = S.lo != null ? S.lo + 2 : 55, hi = S.hi != null ? S.hi - 2 - Math.max(...pat) : 62, step = .6, reps = Math.min(Math.max(1, hi - lo + 1), 12), gd = S.gd;
      const tot = du.reduce((a, x) => a + x, 0) + 2; let cur = null; const t0 = ctx.currentTime + .6;
      for (let r = 0; r < reps; r++) { const bs = lo + r; let tt = t0 + r * tot * step;
        pat.forEach((o, i) => { const d = du[i] * step, m = bs + o, vw = (w.vs && w.vs[i]) || w.v || 'a', nxt = w.glide && i < pat.length - 1 ? bs + pat[i + 1] : null;
          if (gd !== 'piano') vox(m, tt, d, vw, { glide: nxt, stac: w.stac, trill: w.trill, vol: .32 }); if (gd !== 'vox') pn(m, tt, .6, Math.max(.8, d * 1.8));
          const T = tt; this.timers.push(setTimeout(() => { if (!this.on) return; cur = m; $$('.cn-wn').forEach((e, k) => e.classList.toggle('now', k === i)); kLive('wu-k', m, 'gd'); $('#wu-info').textContent = `Repetición ${r + 1} de ${reps} · empieza en ${nm(bs)}`; }, Math.max(0, (T - ctx.currentTime) * 1000)));
          tt += d; }); }
      this.timers.push(setTimeout(() => { this.stop(); const e = $('#wu-info'); if (e) e.textContent = '¡Listo! Buen calentamiento.'; }, (t0 - ctx.currentTime + reps * tot * step) * 1000));
      Live.start(r => { kLive('wu-k', r ? Math.round(r.m) : null); dialShow('wu-hud', sm, r, cur); });
    }
  };
  function warm(body) {
    body.innerHTML = hero('🔥', 'Calentamiento', 'Una voz guía canta el ejercicio y sube de semitono en semitono dentro de tu rango. Cántalo junto con ella y mira tu nota en el dial.') + `
      <div class="cn-wgrid"><div class="panel stag" style="--i:1"><div class="dr-kt"><small>EJERCICIO</small></div><div class="dr-kits" id="wu-l">${WU.map((w, i) => `<button data-i="${i}" class="${i === S.wu ? 'on' : ''}">${w.n}</button>`).join('')}</div>
          <p class="muted" id="wu-d"></p><div class="cn-wnotes" id="wu-n"></div><div class="dr-ctlrow"><label class="ctl">Guía <select id="wu-g"><option value="piano">Piano</option><option value="vox">Voz sintética (experimental)</option><option value="both">Piano y voz sintética</option></select></label></div>
          <p class="muted" id="wu-info">${S.lo != null ? 'Usará tu rango: ' + nm(S.lo) + ' – ' + nm(S.hi) + '.' : 'Mide tu rango en «Mi rango» para ajustar el ejercicio. Mientras tanto usa un rango medio.'}</p>
          <div class="dr-ctlrow"><button class="btn vn-go" id="wu-go">▶ Empezar</button></div></div>
        <div class="panel vn-pend stag" style="--i:2">${dialHtml('wu-hud')}</div></div>
      <div class="panel dr-frame stag" style="--i:3">${br}<div class="dr-kt"><small>GUÍA (CIAN) Y TU VOZ (ROSA)</small></div>${keys(null, null, false, 'wu-k')}</div>`;
    const sm = mkDial('wu-hud'), dr = () => { const w = WU[S.wu]; $('#wu-d').textContent = w.d; $('#wu-n').innerHTML = w.p.map((o, i) => `<span class="cn-wn" style="margin-top:${(12 - o) * 3}px">${(w.ls && w.ls[i]) || w.l || '·'}</span>`).join(''); }; dr();
    $('#wu-g').value = S.gd; $('#wu-g').onchange = e => { S.gd = e.target.value; sv(); };
    $('#wu-l').onclick = e => { const b = e.target.closest('button'); if (!b) return; Warm.stop(); S.wu = +b.dataset.i; sv(); $$('#wu-l button').forEach(x => x.classList.toggle('on', x === b)); dr(); };
    $('#wu-go').onclick = () => { Warm.on ? Warm.stop() : Warm.start(sm); };
  }

  G.Canto = { init, stop: stopAll };
})(window.GSH = window.GSH || {});
