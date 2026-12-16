/* Guitar Sound Hack · Laboratorio de Canto (V1.4q): rango, afinador de voz, armonías, tonalidad, calentamiento */
(function (G) {
  'use strict';
  const A = G.Audio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], V = () => G.Violin;
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const nm = m => { m = Math.round(m); return NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  const S = Object.assign({ gdv: 0, sub: 'range', lo: null, hi: null, root: 0, mode: 'maj', prog: 0, pick: 0, style: 'up3', oct: 4, bpm: 80, mine: 0, mute: {}, wu: 0, sLo: 55, sHi: 69, sKey: 0, acc: 'worship', vv: .6, gd: 'vox', cmp: 0, mel: 0, deg: 2, hm: 7, nn: 'abc',  ai: { dr: 1, ba: 1, pi: 1, pd: 1 }, av: .8 }, load('gsh-cn', {}));
  if (!S.h3) { S.hm = 7; S.h3 = 1; }
  if (S.gdv < 3) { S.gd = (S.gd === 'vox' ? 'vox-f' : S.gd === 'both' ? 'both-f' : 'piano'); S.gdv = 3; }
  if (S.hear == null) S.hear = 0;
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
      if (mode === 'prog') { cur += (tgt - cur) * .22; if (Math.abs(tgt - cur) < .0005) cur = tgt; } else { cur += (tgt - cur) * .1; }
      const a = mode === 'prog' ? -135 + cur * 270 : cur / 50 * 135, d = a >= base ? arcD(base, a, 108) : arcD(a, base, 108); a1.setAttribute('d', d); a2.setAttribute('d', d);
      const [x, y] = P(a, 108); hd.setAttribute('transform', `translate(${(x - 120).toFixed(2)} ${(y - 120).toFixed(2)})`); hd.style.opacity = act ? 1 : .5; requestAnimationFrame(draw); };
    draw();
    const state = (ok, st) => { const u = `url(#${id}-g${ok ? 2 : 1})`; a1.setAttribute('stroke', u); a2.setAttribute('stroke', u); if (dl) dl.dataset.s = st; };
    return {
      mode, set(c) { if (c == null) { act = false; tgt = 0; state(false, 'idle'); if (mode === 'cents') { g('-n').textContent = '—'; g('-c').textContent = '— ¢'; g('-s').textContent = 'listo'; } return; } act = true; tgt = c; const ok = Math.abs(c) <= 15; state(ok, ok ? 'ok' : 'near'); },
      prog(p) { act = p > 0; tgt = Math.max(0, Math.min(1, p)); }
    };
  }
  function dialShow(id, sm, r, target) {
    if (!$('#' + id)) return; if (!r) { sm.h = []; sm.set(null); return; }
    sm.h = sm.h || []; let m = r.m, n = target != null ? target + 12 * Math.round((m - target) / 12) : Math.round(m), c = (m - n) * 100;
    /* suavizado: mediana de ~8 lecturas (≈0,25 s) para que el dial no salte con cada vibración de la voz */
    if (sm.h.length && Math.abs(sm.h[sm.h.length - 1].n - n) > 0) sm.h = []; sm.h.push({ n, c }); if (sm.h.length > 12) sm.h.shift();
    const sc = sm.h.map(x => x.c).sort((x, y) => x - y); c = sc.length > 2 ? sc.slice(1, -1).reduce((a, x) => a + x, 0) / (sc.length - 2) : sc[0];
    $('#' + id + '-n').textContent = target != null ? nm(target) : nm(n); $('#' + id + '-c').textContent = (c > 0 ? '+' : '') + Math.round(c) + ' ¢';
    $('#' + id + '-s').textContent = Math.abs(c) <= 15 ? '✔ AFINADO' : c > 0 ? '↓ BAJA' : '↑ SUBE'; sm.set(Math.max(-50, Math.min(50, c)));
  }

  /* ---- piano brillante ---- */
  function defsSvg() { return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="cn-gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8edff"/><stop offset="1" stop-color="#96a7ff"/></linearGradient>
    <linearGradient id="cn-gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232b7a"/><stop offset="1" stop-color="#05071f"/></linearGradient>
    <linearGradient id="cn-gon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8fbff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
    <linearGradient id="cn-gbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2d6ff"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
    <linearGradient id="cn-glive" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f9a8d4"/></linearGradient>
    <linearGradient id="cn-gext" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs></svg>`; }
  const kr = (lo, hi) => { const a = Math.max(24, Math.floor(((lo != null ? lo : 55) - 3) / 12) * 12), b = Math.min(96, Math.ceil(((hi != null ? hi : 69) + 3) / 12) * 12 + (((hi != null ? hi : 69) + 3) % 12 ? 0 : 0) - 1); return [a, Math.max(b, a + 23)]; };
  function keys(lo, hi, bars, id, names) {
    const a = Array.isArray(names) ? names[0] : names ? 48 : 36, b = Array.isArray(names) ? names[1] : 84, W = names ? Math.min(30, Math.max(19, Math.round(660 / (b - a + 1) * 1.7))) : 14, wk = []; for (let m = a; m <= b; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) wk.push(m);
    const xo = m => wk.indexOf(m) >= 0 ? wk.indexOf(m) * W : (wk.indexOf(m - 1) + .68) * W, inR = m => lo != null && hi != null && m >= lo && m <= hi, ex = m => (m === lo || m === hi) ? ' ext' : '';
    const mob = !!names, KH = names ? (mob ? Math.round(W * 3) : Math.round(wk.length * W / 6.8) - 12) : 70, BH = names ? Math.round(KH * .61) : 43, NL = S.nn === 'sol' ? SOL : NN, nl = m => NL[m % 12] + (m % 12 === 0 ? Math.floor(m / 12) - 1 : '');
    let s = `<svg viewBox="0 0 ${wk.length * W} ${bars ? 124 : KH + 12}" class="cn-keys${names ? ' named' : ''}" ${mob ? `style="width:${wk.length * (window.innerWidth <= 700 ? 46 : 62)}px;max-width:none"` : ''} ${id ? `id="${id}"` : ''}>`;
    wk.forEach(m => s += `<rect data-m="${m}" x="${xo(m)}" y="0" width="${W - 1}" height="${KH}" rx="2.5" class="kw${inR(m) ? ' kon' : ''}${ex(m)}"/>`);
    for (let m = a; m <= b; m++) if ([1, 3, 6, 8, 10].includes(m % 12)) s += `<rect data-m="${m}" x="${xo(m)}" y="0" width="${W * .62}" height="${BH}" rx="2" class="kb${inR(m) ? ' kbon' : ''}${ex(m)}"/>`;
    if (names) { wk.forEach(m => s += `<text x="${xo(m) + (W - 1) / 2}" y="${KH - 6}" class="kn">${nl(m)}</text>`); for (let m = a; m <= b; m++) if ([1, 3, 6, 8, 10].includes(m % 12)) s += `<text x="${xo(m) + W * .31}" y="${BH - 5}" class="kn kb2">${NL[m % 12]}</text>`; }
    else wk.filter(m => m % 12 === 0).forEach(m => s += `<text x="${xo(m) + 2}" y="79" class="kl">${nm(m)}</text>`);
    if (bars) VT.forEach((v, i) => { const x1 = xo(v[1]), x2 = xo(v[2]) + W, y = 88 + i * 6; s += `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="4" rx="2" fill="${v[3]}" opacity="${S.vt === v[0] ? 1 : .35}"/>`; });
    return mob ? '<div class="cn-kscroll">' + s + '</svg></div>' : s + '</svg>';
  }
  function kScroll(id, m) { const sv0 = $('#' + id), box = sv0 && sv0.parentElement; if (!box || !box.classList.contains('cn-kscroll')) return; const r = $('[data-m="' + m + '"]', sv0); if (!r) return; const a = r.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollTo({ left: box.scrollLeft + (a.left - b.left) - b.width / 2 + a.width / 2, behavior: 'smooth' }); }
  function kLive(id, m, cls) { cls = cls || 'live'; const s = $('#' + id); if (!s) return; $$('.' + cls, s).forEach(e => e.classList.remove(cls)); if (m != null) { const e = $('[data-m="' + m + '"]', s); if (e) e.classList.add(cls); } }
  function classify(lo, hi) {
    const sc = VT.map(v => { const ov = Math.max(0, Math.min(hi, v[2]) - Math.max(lo, v[1])), un = Math.max(hi, v[2]) - Math.min(lo, v[1]); return [v, ov / un]; }).sort((x, y) => y[1] - x[1]); return sc;
  }

  /* ---- sonido: pad de voces, acompañamiento y voz guía "ah" ---- */
  const pads = new Set(), pn = (m, t, v, d) => { try { if (A.INSTRUMENTS[A.getInstrument()].fam !== 'piano') A.setInstrument(A.lastFor('piano')); } catch (e) { } A.note(m, Math.max(0, t - A.getCtx().currentTime), v, d, 2.86); }, fq = m => 440 * Math.pow(2, (m - 69) / 12);
  function pad(m, t, dur, vol) {
    const ctx = A.getCtx(), f = fq(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = .5; const oc = [];
    [['triangle', -4, .6], ['sawtooth', 4, .22], ['sine', 0, .8]].forEach(([ty, dt, gg]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = ty; o.frequency.value = f; o.detune.value = dt; og.gain.value = gg; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .6); oc.push(o); });
    lp.connect(g); g.connect(A.getMaster()); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .12); g.gain.setValueAtTime(vol, t + Math.max(.15, dur - .1)); g.gain.linearRampToValueAtTime(0, t + dur + .35);
    const v = { g, oc }; pads.add(v); oc[0].onended = () => pads.delete(v);
  }
  const FMT = {
    f: { a: [850, 1220, 2810, 3500], e: [610, 2330, 2990, 3500], i: [310, 2790, 3310, 3600], o: [590, 920, 2710, 3400], u: [370, 950, 2670, 3400] },
    m: { a: [730, 1090, 2440, 3400], e: [530, 1840, 2480, 3500], i: [270, 2290, 3010, 3500], o: [570, 840, 2410, 3400], u: [300, 870, 2240, 3400] }
  };
  const FBW = [80, 95, 140, 200], FGN = [1, .55, .3, .14];
  let GLOT = null, NOI = null;
  function vox(m, t, dur, vw, o) {
    o = o || {}; if ((Voice.st === 'ready' && Voice.buf.aah) || pool(o.sex === 'm' ? 'm' : 'f').some(x => Math.abs(x.m - m) <= 7)) return voxReal(m, t, dur, vw, o);
    const ctx = A.getCtx(), f = fq(m), sex = o.sex === 'm' ? 'm' : 'f', vol = (o.vol || .4);
    if (!GLOT || GLOT.c !== ctx) { const N = 40, re = new Float32Array(N + 1), im = new Float32Array(N + 1); for (let n = 1; n <= N; n++) im[n] = Math.pow(n, -1.65) * (1 + .15 * Math.sin(n * 1.7)); GLOT = { c: ctx, w: ctx.createPeriodicWave(re, im) }; const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NOI = nb; }
    const out = ctx.createGain(), src = ctx.createGain(), len = dur + .45, oc = [];
    // dos cuerdas vocales ligeramente desafinadas = cuerpo y naturalidad
    [-5, 5].forEach(dt => { const os = ctx.createOscillator(); os.setPeriodicWave(GLOT.w); os.detune.value = dt; os.frequency.setValueAtTime(f * .985, t); os.frequency.linearRampToValueAtTime(f, t + .07);
      if (o.glide != null) { os.frequency.setValueAtTime(f, t + dur * .08); os.frequency.linearRampToValueAtTime(fq(o.glide), t + dur * .95); }
      // vibrato que aparece poco a poco + temblor natural
      const lf = ctx.createOscillator(), lg = ctx.createGain(); lf.frequency.value = 5.3 + (dt > 0 ? .15 : 0); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .18); lg.gain.linearRampToValueAtTime(f * (o.stac || o.trill ? .002 : .0085), t + .55); lf.connect(lg); lg.connect(os.frequency); lf.start(t); lf.stop(t + len);
      const jt = ctx.createOscillator(), jg = ctx.createGain(); jt.frequency.value = 9.1 + dt * .2; jg.gain.value = f * .0016; jt.connect(jg); jg.connect(os.frequency); jt.start(t); jt.stop(t + len);
      os.connect(src); os.start(t); os.stop(t + len); oc.push(os); });
    src.gain.value = .5;
    // aspiración (aire) que también pasa por las formantes
    const ns = ctx.createBufferSource(), ng = ctx.createGain(); ns.buffer = NOI; ns.loop = true; ng.gain.value = .09; ns.connect(ng); ns.start(t); ns.stop(t + len);
    const F = (FMT[sex][vw] || FMT[sex].a).slice(); if (f > F[0] * .75) F[0] = Math.min(1300, f * 1.04);
    F.forEach((fc, i) => { const bp = ctx.createBiquadFilter(), g2 = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = fc; bp.Q.value = fc / FBW[i]; g2.gain.value = FGN[i] * 2.3; src.connect(bp); ng.connect(bp); bp.connect(g2); g2.connect(out); });
    const ch = ctx.createBiquadFilter(); ch.type = 'lowpass'; ch.frequency.value = 700; src.connect(ch); const cg = ctx.createGain(); cg.gain.value = .55; ch.connect(cg); cg.connect(out); // pecho: fundamental
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = .4;
    let node = out; if (o.trill) { const tm = ctx.createGain(); tm.gain.value = .55; const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.type = 'square'; l2.frequency.value = 24; l2g.gain.value = .45; l2.connect(l2g); l2g.connect(tm.gain); l2.start(t); l2.stop(t + len); out.connect(tm); node = tm; }
    const att = o.stac ? .015 : .11, rel = o.stac ? .06 : .16, hold = o.stac ? Math.min(dur, .22) : dur; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol, t + att); out.gain.setValueAtTime(vol, t + Math.max(att, hold - rel)); out.gain.linearRampToValueAtTime(0, t + hold + .06);
    node.connect(lp); lp.connect(A.getMaster()); const v = { g: out, oc }; pads.add(v); oc[0].onended = () => pads.delete(v);
  }
  /* voz humana real: coro «ah» / «uu» (muestras MusyngKite). Hombre = muestra más aguda bajada (timbre más grave); mujer = muestra un poco más grave subida */
  const Voice = {
    st: 'idle', buf: {},
    msg() { const e = $('#wu-vs'); if (!e) return; e.textContent = this.st === 'loading' ? '⏳ Cargando voz humana…' : this.st === 'ready' ? '✔ Voz humana lista' : this.st === 'fail' ? '⚠ No se pudo cargar la voz humana (suena la sintética). Revisa tu conexión.' : ''; },
    async load() { if (this.st === 'loading' || this.st === 'ready') { this.msg(); return; } this.st = 'loading'; this.msg(); netLoad(); try { this.buf.aah = await A.sampleSet('choir_aahs', 36, 100); this.st = 'ready'; this.msg(); A.sampleSet('voice_oohs', 36, 100).then(b => { this.buf.ooh = b; }).catch(() => { }); } catch (e) { this.st = 'fail'; this.msg(); } }
  };
  /* grabaciones propias (opcional): se guardan en este navegador (IndexedDB) y se afinan al tono pedido */
  const Net = { m: [], st: 'idle' }; window.GSH = window.GSH || {}; GSH._net = Net;
  const  pool = sex => sex === 'm' ? Own.m.concat(Net.m) : Own.f.concat(Net.m.map(x => ({ m: x.m + 13, bm: x.m, buf: x.buf, v: 1 })));
  const NETF = ['D2', 'E2', 'F2', 'F#2', 'G#2', 'C3', 'C#3', 'D3', 'D#3', 'E3', 'F3', 'F#3', 'G3', 'G#3', 'A3', 'A#3', 'B3', 'A4', 'A#4'];
  async function netLoad() { if (Net.st !== 'idle') return; Net.st = 'loading'; A.init(); const base = 'https://raw.githubusercontent.com/vocobox/human-voice-dataset/master/data/voices/martin/notes/exports/mono/'; let n = 0;
    await Promise.all(NETF.map(async f => { try { const r = await fetch(base + encodeURIComponent(f) + '.wav'); if (!r.ok) return; const buf = await dec(await r.arrayBuffer()), m = hintMidi(f); if (m != null) { Net.m.push({ m, buf }); n++; } } catch (e) { } }));
    Net.st = n ? 'ready' : 'fail'; const e = $('#wu-vs'); if (e && n) e.textContent += ' · ✔ voz de hombre real (' + n + ' notas)'; }
  const Own = { f: [], m: [] }, ODB = () => new Promise((ok, no) => { try { const r = indexedDB.open('gsh-voice', 1); r.onupgradeneeded = () => r.result.createObjectStore('v', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
  const hintMidi = name => { const x = /([A-Ga-g])(#|b|s)?(-?\d)(?!\d)/.exec(name || ''); if (!x) return null; const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[x[1].toUpperCase()] + (x[2] === '#' || x[2] === 's' ? 1 : x[2] === 'b' ? -1 : 0); return 12 * (+x[3] + 1) + base; };
  function detectMidi(buf) {
    const d = buf.getChannelData(0), sr = buf.sampleRate, N = 4096, st = Math.max(0, (d.length >> 1) - (N >> 1)), mn = Math.floor(sr / 1100), mx = Math.floor(sr / 70); let best = 0, bl = 0, e0 = 0;
    for (let i = 0; i < N; i++) e0 += d[st + i] * d[st + i]; if (e0 < 1e-4) return null;
    const cor = new Float32Array(mx + 2); for (let l = mn; l <= mx; l++) { let c = 0; for (let i = 0; i < N - mx && st + i + l < d.length; i++) c += d[st + i] * d[st + i + l]; cor[l] = c; }
    for (let l = mn + 1; l < mx; l++) if (cor[l] > best && cor[l] >= cor[l - 1] && cor[l] >= cor[l + 1]) { best = cor[l]; bl = l; }
    if (!bl) return null; for (let l = mn + 1; l < bl; l++) if (cor[l] > best * .9 && cor[l] >= cor[l - 1] && cor[l] >= cor[l + 1]) { bl = l; break; }
    const a = cor[bl - 1], b = cor[bl], c = cor[bl + 1], sh = (a - c) / (2 * (a - 2 * b + c) || 1); return 69 + 12 * Math.log2(sr / (bl + sh) / 440);
  }
  const dec = ab => new Promise((r, j) => { const p = A.getCtx().decodeAudioData(ab.slice(0), r, j); if (p && p.catch) p.catch(j); });
  async function ownAdd(sex, files) {
    A.init(); let ok = 0; const db = await ODB().catch(() => null);
    for (const f of files) { try { const ab = await f.arrayBuffer(), buf = await dec(ab), mm = hintMidi(f.name), m = mm != null ? mm : detectMidi(buf); if (m == null) continue; Own[sex].push({ m: Math.round(m * 100) / 100, buf }); ok++;
      if (db) { const tx = db.transaction('v', 'readwrite'); tx.objectStore('v').add({ sex, name: f.name, ab }); } } catch (e) { } }
    return ok;
  }
  async function ownLoad() { if (Own.f.length || Own.m.length) return; const db = await ODB().catch(() => null); if (!db) return; A.init(); await new Promise(res => { const rq = db.transaction('v').objectStore('v').getAll(); rq.onsuccess = async () => { for (const r of rq.result || []) { try { const buf = await dec(r.ab), mm = hintMidi(r.name), m = mm != null ? mm : detectMidi(buf); if (m != null) Own[r.sex].push({ m, buf }); } catch (e) { } } res(); }; rq.onerror = () => res(); }); }
  async function ownClear() { Own.f = []; Own.m = []; const db = await ODB().catch(() => null); if (db) db.transaction('v', 'readwrite').objectStore('v').clear(); }
  const ownRange = sex => { const a = Own[sex].map(x => x.m); return a.length ? nm(Math.min(...a)) + '–' + nm(Math.max(...a)) : ''; };
  function voxReal(m, t, dur, vw, o) {
    const ctx = A.getCtx(), sex = o.sex === 'm' ? 'm' : 'f'; let buf, n, brighten = true, src0 = null;
    const own = pool(sex).reduce((b, x) => !b || Math.abs(x.m - m) < Math.abs(b.m - m) ? x : b, null);
    if (own && Math.abs(own.m - m) <= 7) { buf = own.buf; n = own.bm != null ? own.bm : own.m; brighten = !!own.v; if (dur * Math.pow(2, (m - n) / 12) > buf.duration * .9 && buf.duration > .8) { src0 = { s: buf.duration * .3, e: buf.duration * .85 }; } }
    else { const set = ((vw === 'o' || vw === 'u') && Voice.buf.ooh) || Voice.buf.aah, keys = Object.keys(set).map(Number), want = Math.round(m + (sex === 'm' ? 3 : -4)); n = keys.reduce((b, k) => Math.abs(k - want) < Math.abs(b - want) ? k : b, keys[0]); buf = set[n]; }
    const src = ctx.createBufferSource(), g = ctx.createGain(), vol = (o.vol || .4) * (brighten ? 1.5 : 1.2); src.buffer = buf; if (src0) { src.loop = true; src.loopStart = src0.s; src.loopEnd = src0.e; }
    src.playbackRate.setValueAtTime(Math.pow(2, (m - n) / 12), t); if (o.glide != null) { src.playbackRate.setValueAtTime(Math.pow(2, (m - n) / 12), t + dur * .08); src.playbackRate.linearRampToValueAtTime(Math.pow(2, (o.glide - n) / 12), t + dur * .95); }
    const att = o.stac ? .02 : .09, rel = o.stac ? .07 : .2, hold = o.stac ? Math.min(dur, .22) : dur; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att, hold - rel)); g.gain.linearRampToValueAtTime(0, t + hold + .06);
    let node = g; if (o.trill) { const tm = ctx.createGain(); tm.gain.value = .55; const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.type = 'square'; l2.frequency.value = 24; l2g.gain.value = .45; l2.connect(l2g); l2g.connect(tm.gain); l2.start(t); l2.stop(t + dur + .4); g.connect(tm); node = tm; }
    src.connect(g); let out = node; if (brighten) { const hs = ctx.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 2200; hs.gain.value = own && own.v ? 7 : sex === 'f' ? 8 : 4; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = own && own.v ? 200 : sex === 'f' ? 220 : 90; node.connect(hp); let last = hp; if (own && own.v) { [[700, 4, 1.2], [1100, 4, 1.2], [2900, 5, 1.2]].forEach(f => { const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = f[0]; pk.gain.value = f[1]; pk.Q.value = f[2]; last.connect(pk); last = pk; }); } last.connect(hs); out = hs; } out.connect(A.getMaster()); src.start(t); src.stop(t + dur + .35); const v = { g, oc: [src] }; pads.add(v); src.onended = () => pads.delete(v);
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
    if (S.tn == null) S.tn = S.lo != null ? S.lo + 4 : 60;
    body.innerHTML = hero('🎚', 'Afinador de voz', 'Toca una tecla del piano para oír la nota y trata de igualarla con tu voz: el dial te dice si vas alta o baja.') + `
      <div class="panel dr-frame stag" style="--i:1">${br}<div class="dr-kt"><small>ESCOGE LA NOTA EN EL PIANO (TOCA UNA TECLA)</small></div>${keys(null, null, false, 'tv-k', kr(S.lo, S.hi != null ? S.hi + 14 : 84))}
        <p class="muted" style="padding:0 14px;margin:6px 0 2px">Nota elegida: <b id="tv-nn" style="color:#67e8f9">${nm(S.tn)}</b> · cian = la nota que elegiste, rosa = tu voz.</p></div>
      <div class="panel stag" style="--i:2"><div class="dr-ctlrow"><button class="btn vn-go" id="tv-go">🎤 Escuchar mi voz</button><label class="ctl chk"><input type="checkbox" id="tv-cmp" ${S.cmp ? 'checked' : ''}> Medirme contra la nota elegida</label><button class="btn ghost" id="tv-hear">🔊 Oír la nota otra vez</button></div><p class="muted" id="tv-msg">Pulsa «Escuchar mi voz» y canta una nota larga. Sin marcar la casilla, el afinador te dice qué nota estás cantando.</p></div>
      <div class="panel vn-pend stag" style="--i:3">${dialHtml('tv-hud')}</div>` +
      info('¿CÓMO FUNCIONA EL AFINADOR?', ['El micrófono escucha tu voz y mide su frecuencia (Hz). La app la convierte en la nota musical más cercana: eso es el número grande del dial y la tecla rosa del piano.', 'El punto del dial muestra cuánto te desvías, en «cents» (100 cents = 1 semitono). A la derecha: estás un poco alta, baja. A la izquierda: estás baja, sube.', 'Cuando estás a ±12 cents el arco se pone verde: afinado.', 'Toca una tecla para oír esa nota y, con la casilla marcada, el dial mide si la cantas justa. Es la forma de practicar entonación.']);
    const sm = mkDial('tv-hud'); let miss = 0;
    const tg = () => $('#tv-cmp').checked ? S.tn : null;
    const sel = m => { S.tn = m; sv(); $('#tv-nn').textContent = nm(m); kLive('tv-k', m, 'gd'); kScroll('tv-k', m); };
    const hear = () => { A.init(); A.stop && A.stop(); pn(S.tn, A.getCtx().currentTime, .85, 2.6); };
    sel(S.tn);
    $('#tv-k').onclick = e => { const r = e.target.closest('[data-m]'); if (!r) return; sel(+r.dataset.m); hear(); if (!$('#tv-cmp').checked) { $('#tv-cmp').checked = true; S.cmp = 1; sv(); } };
    $('#tv-cmp').onchange = e => { S.cmp = e.target.checked ? 1 : 0; sv(); };
    $('#tv-hear').onclick = hear;
    $('#tv-go').onclick = async e => { if (Live.on) { Live.stop(); sm.set(null); kLive('tv-k', null); e.target.textContent = '🎤 Escuchar mi voz'; e.target.classList.remove('on'); return; }
      const ok = await Live.start(r => { kLive('tv-k', r ? Math.round(r.m) : null); if (!r) { if (++miss > 15) dialShow('tv-hud', sm, null); return; } miss = 0; dialShow('tv-hud', sm, r, tg()); });
      if (!ok) { $('#tv-msg').textContent = 'No pude usar el micrófono. Permítelo en el navegador.'; return; } e.target.textContent = '■ Detener'; e.target.classList.add('on'); $('#tv-msg').textContent = 'Escuchando…'; };
  }

  /* ---- Armonías (guiadas: elegir estilo → regla visual → practicar) ---- */
  const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
  const CHN = { maj: ['', 'm', 'm', '', '', 'm', '°'], min: ['m', '°', '', 'm', 'm', '', ''] };
  const scaleNote = (idx, root, mode) => { const sc = SC[mode], o = Math.floor(idx / 7), d = ((idx % 7) + 7) % 7; return root + sc[d] + 12 * o; };
  // [nombre, resumen, cuándo usarla, saltos en la escala para voz 2 (y voz 3)]
  const STY = {
    up3: ['3ª arriba (2 voces)', 'Voces por encima de la melodía, saltando notas de la escala.', 'Voz 2 = 3ª arriba, Voz 3 = 5ª arriba. Suena dulce y brillante.', [2, 4]],
    dn3: ['3ª abajo (2 voces)', 'La misma idea, pero por debajo de la melodía.', 'Voz 2 = 3ª abajo, Voz 3 = 5ª abajo. Va bien si la melodía ya es aguda.', [-2, -4]],
    dn6: ['6ª abajo + 3ª abajo', 'Más separada, como un coro abierto.', 'Voz 2 = 6ª abajo, Voz 3 = 3ª abajo. Suena amplia y suave, muy usada en alabanza.', [-5, -2]],
    tri: ['Acorde debajo (2 voces)', 'Dos voces por debajo de la melodía: forman un acorde.', 'Para tres cantantes: las dos voces van por debajo de la melodía.', [-2, -4]]
  };
  // melodías de práctica: 4 compases, 4 notas por compás (números = grado de la escala, 0 = nota base)
  const MEL = [
    { n: 'A · saltos suaves', prog: [0, 4, 5, 3], deg: [[2, 2, 4, 2], [1, 1, 4, 6], [5, 5, 7, 5], [3, 3, 5, 3]] },
    { n: 'B · sube y baja', prog: [0, 3, 4, 0], deg: [[0, 2, 4, 2], [3, 5, 7, 5], [4, 6, 8, 6], [7, 4, 2, 0]] },
    { n: 'C · la escala (Do Re Mi Fa Sol…)', prog: [0, 3, 4, 0], deg: [[0, 1, 2, 3], [4, 5, 6, 7], [7, 6, 5, 4], [3, 2, 1, 0]] }
  ];
  const SOL = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'], DEGN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const noteName = m => (S.nn === 'sol' ? SOL : NN)[((m % 12) + 12) % 12];
  const ivName = (n, semi) => n === 3 ? (semi === 3 ? 'tercera menor' : 'tercera mayor') : n === 5 ? (semi === 7 ? 'quinta justa' : 'quinta disminuida') : n === 6 ? (semi === 8 ? 'sexta menor' : 'sexta mayor') : 'intervalo';
  function build() {
    const M = MEL[Math.min(S.mel, MEL.length - 1)], t0 = 12 * (S.oct + 1) + S.root, offs = STY[S.style][3];
    const bars = M.deg.map((row, b) => ({ chord: NN[(S.root + SC[S.mode][M.prog[b]]) % 12] + CHN[S.mode][M.prog[b]], tri: [0, 2, 4].map(o => scaleNote(M.prog[b] + o, 48 + S.root, S.mode)), bass: scaleNote(M.prog[b], 36 + S.root, S.mode) }));
    const flat = [].concat(...M.deg);
    return { bars, voices: [flat.map(d => scaleNote(d, t0, S.mode))].concat(offs.map(o => flat.map(d => scaleNote(d + o, t0, S.mode)))) };
  }
  const bs = (m, t, dur, vol) => { const ctx = A.getCtx(), f = fq(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(), oc = []; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + .25); [['triangle', 0, 1], ['sine', 0, .8], ['sawtooth', 0, .18]].forEach(([ty, dt, gg]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = ty; o.frequency.value = f; og.gain.value = gg; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .15); oc.push(o); }); lp.connect(g); g.connect(A.getMaster()); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(Math.max(.001, vol * .5), t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur + .1); const v = { g, oc }; pads.add(v); oc[0].onended = () => pads.delete(v); };
  const ACC = {
    worship: { n: 'Worship (suave, creciendo)', kit: 'worship', pat: { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }, crash: 1,
      comp(s, c, t, sp, I) { if (s === 0) { if (I.pd) c.tri.forEach(m => I.pad(m, t, 16 * sp, .12)); if (I.ba) I.bs(c.bass, t, 6 * sp, .5); } if (s === 10 && I.ba) I.bs(c.bass, t, 2 * sp, .38); if (I.pi && s % 2 === 0) I.pn(c.tri[[0, 1, 2, 1][(s / 2) % 4]] + 12, t, .34, .8); } },
    rock: { n: 'Rock (marcado)', kit: 'rock', pat: { hhc: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }, crash: 1,
      comp(s, c, t, sp, I) { if (s % 2) return; if (I.ba) I.bs(c.bass, t, 1.8 * sp, .55); if (I.pi) { const v = s % 4 === 0 ? .55 : .38; I.pn(c.tri[0], t, v, .35); I.pn(c.tri[2], t, v, .35); } if (I.pd && s === 0) c.tri.forEach(m => I.pad(m, t, 16 * sp, .06)); } },
    balada: { n: 'Balada (tranquila)', kit: 'pop', pat: { hhc: 'x...x...x...x...', snare: '....x.......x...', kick: 'x.....x.x.......' }, crash: 0,
      comp(s, c, t, sp, I) { if (s === 0 && I.pd) c.tri.forEach(m => I.pad(m, t, 16 * sp, .1)); if ((s === 0 || s === 8) && I.ba) I.bs(c.bass, t, 7 * sp, .45); if (I.pi && s % 2 === 0) I.pn(c.tri[[0, 1, 2, 1][(s / 2) % 4]] + 12, t, .36, 1); } }
  };
  const VEL = { x: .75, X: 1, g: .35 };

  const Harm = {
    on: false, timers: [], tm: 0, cur: -1,
    stop() { this.on = false; clearInterval(this.tm); this.timers.forEach(clearTimeout); this.timers = []; this.cur = -1; $$('.cn-nt.now,.cn-lc.now').forEach(c => c.classList.remove('now')); Live.stop(); padsOff(); this.kind = ''; $$('.cn-pl').forEach(x => x.textContent = '▶'); const b = $('#hm-go'); if (b) { b.textContent = '▶ Reproducir'; b.classList.remove('on'); } const c = $('#hm-cnt'); if (c) c.textContent = ''; if (A.stop) A.stop(); },
    mark(t, fn) { this.timers.push(setTimeout(() => { if (this.on) fn(); }, Math.max(0, (t - A.getCtx().currentTime) * 1000))); },
    light(i) { this.cur = i; $$('.cn-nt.now').forEach(e => e.classList.remove('now')); $$('.cn-nt[data-i="' + i + '"]').forEach(e => e.classList.add('now')); },
    play(sm) {
      this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; this.kind = 'all'; const B = build(), ac = ACC[S.acc] || ACC.worship, total = B.bars.length * 16;
      const b = $('#hm-go'); if (b) { b.textContent = '■ Detener'; b.classList.add('on'); }
      let k = -16, t = ctx.currentTime + .2;
      const hit = (id, tt, v) => { if (S.ai.dr && G.Drums && G.Drums.hitK && ac.kit) G.Drums.hitK(ac.kit, id, tt, v * (.55 + S.av * .75)); };
      const sched = (k, t) => {
        const spb = 60 / S.bpm, sp = spb / 4, ag = Math.pow(S.av * 1.25, 1.3), I = Object.assign({}, S.ai, { pn: (m, tt, v, d) => pn(m, tt, v * ag, d), pad: (m, tt, d, v) => pad(m, tt, d, v * ag), bs: (m, tt, d, v) => bs(m, tt, d, v * ag) });
        if (k < 0) { if (k % 4 === 0) { if (S.ai.dr) hit('hhc', t, .9); else pn(76, t, .3, .1); } if (k % 4 === 0) this.mark(t, () => { const e = $('#hm-cnt'); if (e) e.textContent = 'Entrada: ' + (k / 4 + 5); }); return; }
        const bar = k >> 4, s = k & 15, c = B.bars[bar];
        if (s % 4 === 0) { const i = bar * 4 + s / 4; B.voices.forEach((arr, vi) => { if ((S.hm >> vi) & 1) pn(arr[i], t, .3 + .6 * S.vv, spb * .96); }); this.mark(t, () => { this.light(i); const e = $('#hm-cnt'); if (e) e.textContent = ''; }); }
        if (ac.pat) { for (const id in ac.pat) { const chr = ac.pat[id][s]; if (chr && chr !== '.') hit(id, t, VEL[chr]); } if (ac.crash && bar === 0 && s === 0) hit('crash', t, .8); }
        ac.comp(s, c, t, sp, I);
      };
      this.tm = setInterval(() => { if (!this.on) return; while (t < ctx.currentTime + .12) { sched(k, t); t += 60 / S.bpm / 4; k++; if (k >= total) k = 0; } }, 25);
      this.sm = sm; this.B = B; this.mic();
    },
    mic() { if (!this.on || this.kind !== 'all') return; Live.stop(); if (!S.mine) { dialShow('hm-hud', this.sm, null); return; } Live.start(r => { const arr = this.B.voices[S.mine - 1]; const tt = arr && this.cur >= 0 ? arr[this.cur] : null; dialShow('hm-hud', this.sm, r, tt); }); },
    solo(vi) {
      const same = this.on && this.kind === 'solo' + vi; this.stop(); if (same) return; A.init(); const ctx = A.getCtx(); this.on = true; this.kind = 'solo' + vi; const B = build(), arr = B.voices[vi]; if (!arr) { this.on = false; return; } const pb = $('.cn-pl[data-ex="' + vi + '"]'); if (pb) pb.textContent = '■'; const spb = 60 / S.bpm, t0 = ctx.currentTime + .1;
      arr.forEach((m, i) => { pn(m, t0 + i * spb, .55 + .3 * S.vv, spb * .98); this.mark(t0 + i * spb, () => this.light(i)); });
      this.timers.push(setTimeout(() => { if (this.on) this.stop(); }, (arr.length * spb + .6) * 1000));
    },
    count(d, offs, mid) {
      this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; this.kind = 'cnt'; const t0 = ctx.currentTime + .05, st = .42; let k = 0;
      offs.forEach((o, vi) => { const dir = Math.sign(o), n = Math.abs(o); if (vi === 0) for (let j = 0; j <= n; j++) { const i = d + dir * j, tt = t0 + k * st; pn(mid(i), tt, .8, st * .95); this.mark(tt, () => { $$('.cn-lc.now').forEach(e => e.classList.remove('now')); const e = $('.cn-lc[data-i="' + i + '"]'); if (e) e.classList.add('now'); }); k++; } });
      const tf = t0 + k * st + .1; [mid(d), ...offs.map(o => mid(d + o))].forEach(m => pn(m, tf, .85, 2.2));
      this.mark(tf, () => { $$('.cn-lc.now').forEach(e => e.classList.remove('now')); [d, ...offs.map(o => d + o)].forEach(i => { const e = $('.cn-lc[data-i="' + i + '"]'); if (e) e.classList.add('now'); }); });
      this.timers.push(setTimeout(() => { if (this.on) this.stop(); }, (tf - ctx.currentTime + 2.4) * 1000));
    },
    pair(ms, ids) {
      this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; ms.forEach(m => pn(m, ctx.currentTime + .05, .85, 2.4));
      ids.forEach(i => { const e = $('.cn-lc[data-i="' + i + '"]'); if (e) e.classList.add('now'); });
      this.timers.push(setTimeout(() => { if (this.on) this.stop(); }, 2600));
    }
  };
  function harm(body) {
    const opt = (id, cur, arr) => `<label class="ctl">${arr[0]} <select id="${id}">${arr[1]}</select></label>`;
    body.innerHTML = hero('🎼', 'Armonías', 'Aprende a encontrar tu 2ª y 3ª voz paso a paso: elige, mira la regla y practica con una melodía.') +
      info('¿CÓMO SE HACE UNA 2ª O UNA 3ª VOZ?', ['<b>Voz 1 = la melodía</b> (lo que canta casi todo el mundo). La 2ª y la 3ª voz son <b>otras notas de la misma escala</b> que suenan al mismo tiempo, siguiendo el mismo ritmo y las mismas palabras.', '<b>Truco para la 2ª voz:</b> desde cada nota de la melodía, <b>cuenta 3 notas de la escala</b> hacia arriba (tu nota cuenta como 1). Eso es una «tercera arriba». Si cuentas hacia abajo, es una tercera abajo.', '<b>Para la 3ª voz</b> añade otra tercera: cuenta 5 notas hacia abajo desde la melodía. Las tres voces juntas forman un acorde.', 'No tienes que decidir si es «mayor» o «menor»: <b>la escala lo decide por ti</b>. Si te quedas dentro de la escala, siempre suena bien.']) + `
      <div class="panel stag" style="--i:2"><div class="cn-step"><em>1</em><b>Elige tu tonalidad y el tipo de armonía</b></div>
        <div class="cn-ctls"><label class="ctl">Tonalidad <select id="hm-r">${keyOpts(S.root)}</select></label><label class="ctl">Modo <select id="hm-m"><option value="maj">Mayor</option><option value="min">Menor</option></select></label><label class="ctl">Nombres de notas <select id="hm-nn"><option value="abc">Letras (C D E F G A B)</option><option value="sol">Do Re Mi Fa Sol La Si</option></select></label><label class="ctl">Octava de la melodía <select id="hm-o"><option value="3">3 (grave)</option><option value="4">4 (media)</option><option value="5">5 (aguda)</option></select></label></div>
        <div class="cn-hopts" id="hm-opts">${Object.keys(STY).map(k => `<button data-s="${k}"><b>${STY[k][0]}</b><span>${STY[k][1]}</span><small>${STY[k][2]}</small></button>`).join('')}</div></div>
      <div class="panel stag" style="--i:3"><div class="cn-step"><em>2</em><b>Mira la regla: cuenta en la escala</b></div>
        <div class="cn-ctls" style="margin-bottom:10px"><label class="ctl">Tonalidad (la escala que se usa) <select id="hm-r2">${keyOpts(S.root)}</select></label></div><p class="muted" style="margin:0 0 8px">Elige una nota de la melodía (de la escala de arriba, empezando en la nota base):</p><div class="cn-degs" id="hm-deg"></div><p class="muted" id="hm-sc" style="margin:-4px 0 10px;font-size:12.5px"></p>
        <div class="cn-lad" id="hm-lad"></div><p class="cn-why" id="hm-why"></p>
        <div class="dr-ctlrow"><button class="btn vn-go" id="hm-both">▶ Contar y oír</button><button class="btn ghost" id="hm-all">Oír las voces juntas</button><button class="btn ghost" id="hm-one">Solo melodía</button><button class="btn ghost" id="hm-two">Solo armonía</button></div></div>
      <div class="cn-step" style="margin:14px 4px 8px"><em>3</em><b>Practica con una melodía completa</b></div>
      <div class="cn-hgrid"><div class="panel dr-frame stag" style="--i:4">${br}
        <div class="cn-ctls" style="padding:10px 14px 0"><label class="ctl">Canción de práctica <select id="hm-mel">${MEL.map((m, i) => `<option value="${i}">${m.n}</option>`).join('')}</select></label>
          <label class="ctl">Estilo del acompañamiento <select id="hm-a">${Object.keys(ACC).map(k => `<option value="${k}">${ACC[k].n}</option>`).join('')}</select></label>
          <label class="ctl">Volumen del acompañamiento <input type="range" id="hm-av" min="0" max="1" step=".05" value="${S.av}"></label>
          <label class="ctl">Tempo <input type="range" id="hm-b" min="50" max="140" value="${S.bpm}"></label>
          <label class="ctl">Volumen de las voces <input type="range" id="hm-vv" min="0" max="1" step=".05" value="${S.vv}"></label></div>
        <div class="cn-hear"><small>ACOMPAÑAR CON</small><div class="dr-kits" id="hm-acc"><button data-a="dr">🥁 Batería</button><button data-a="ba">🎸 Bajo</button><button data-a="pi">🎹 Piano</button><button data-a="pd">🌫 Pad</button></div>
          <div class="dr-ctlrow" style="margin:4px 0 6px"><button class="btn vn-go" id="hm-go">▶ Reproducir</button><span class="muted">Se repite hasta que pulses ■ Detener.</span></div></div><div class="cn-seq" id="hm-st"></div>
        <p class="muted" style="padding:0 14px">Cada voz es una capa: 🔊 la enciende o apaga (también mientras suena) y 🎤 Yo marca la que cantas tú. <span id="hm-cnt" style="color:#67e8f9"></span></p></div>
        <div class="panel vn-pend stag" style="--i:5">${dialHtml('hm-hud')}<p class="muted" style="text-align:center;margin:8px 0 0">Pulsa 🎤 Yo en la voz que cantas y Reproducir: el dial te dice si vas afinado.</p></div></div>`;
    $('#hm-m').value = S.mode; $('#hm-o').value = S.oct; $('#hm-nn').value = S.nn; $('#hm-a').value = S.acc; $('#hm-mel').value = S.mel;
    const t0 = () => 12 * (S.oct + 1) + S.root, mid = i => scaleNote(i, t0(), S.mode);
    const opts = () => $$('#hm-opts button').forEach(b => b.classList.toggle('on', b.dataset.s === S.style));
    const lad = () => {
      const d = Math.min(S.deg, 7), offs = STY[S.style][3]; let h = '';
      $('#hm-deg').innerHTML = Array.from({ length: 8 }, (_, i) => `<button data-d="${i}" class="${i === d ? 'on' : ''}">${noteName(mid(i))}<small>${S.nn === 'sol' ? 'grado ' + (i + 1) : (i === 7 ? 'Do (8)' : DEGN[i] + ' (' + (i + 1) + ')')}</small></button>`).join('');
      const dir = Math.sign(offs[0]), n1 = Math.abs(offs[0]) + 1;
      for (let i = d - 6; i <= d + 6; i++) {
        let cls = '', tag = '', cnt = '';
        if (i === d) { cls = 'm'; tag = 'V1'; } offs.forEach((o, k) => { if (i === d + o) { cls = 'h' + (k + 2); tag = 'V' + (k + 2); } });
        if ((i - d) * dir >= 0 && Math.abs(i - d) <= Math.abs(offs[0])) cnt = Math.abs(i - d) + 1;
        h += `<button class="cn-lc ${cls}" data-i="${i}" data-m="${mid(i)}"><u>${cnt}</u>${noteName(mid(i))}<small>${tag || (S.nn === 'sol' ? ((i % 7) + 7) % 7 + 1 : DEGN[((i % 7) + 7) % 7])}</small></button>`;
      }
      $('#hm-lad').innerHTML = h;
      const m0 = mid(d), why = offs.map((o, k) => { const m = mid(d + o), n = Math.abs(o) + 1; return `<b style="color:${k ? '#f9a8d4' : '#c4b5fd'}">Voz ${k + 2}</b>: cuenta ${n} notas ${o > 0 ? 'hacia arriba' : 'hacia abajo'} desde ${noteName(m0)} (la tuya es la 1) y llegas a <b>${noteName(m)}</b> — una ${ivName(n, Math.abs(m - m0))}.`; });
      $('#hm-sc').innerHTML = `Estás en la tonalidad de <b>${NN[S.root]} ${S.mode === 'maj' ? 'mayor' : 'menor'}</b>. Sus notas, en orden (Do Re Mi Fa Sol La Si de esta tonalidad): <b>${Array.from({ length: 7 }, (_, i) => (S.nn === 'sol' ? '' : DEGN[i] + ' = ') + noteName(mid(i))).join(' · ')}</b>. Si quieres Do-Re-Mi-Fa-Sol con las notas «de siempre», elige la tonalidad C (Do) en el menú de arriba.`;
      $('#hm-why').innerHTML = `Melodía: <b style="color:#67e8f9">${noteName(m0)}</b>. ` + why.join(' ');
    };
    const st = () => {
      const B = build(), lab = ['Voz 1', 'Voz 2', 'Voz 3'];
      $('#hm-st').innerHTML = `<div class="cn-sr hd"><span class="cn-hint">Capas</span>${B.bars.map(c => `<b>${c.chord}</b>`).join('')}</div>` + B.voices.map((arr, vi) => `<div class="cn-sr v${vi + 1} ${(S.hm >> vi) & 1 ? '' : 'mute'}" data-v="${vi + 1}"><span class="cn-lb"><button class="cn-tg ${(S.hm >> vi) & 1 ? 'on' : ''}" data-tg="${vi + 1}" title="Activar / desactivar esta voz">${(S.hm >> vi) & 1 ? '🔊' : '🔇'} ${lab[vi]}</button><button class="cn-mc ${S.mine === vi + 1 ? 'on' : ''}" data-mc="${vi + 1}" title="Yo canto esta voz: el dial me corrige">🎤 Yo</button></span>${arr.map((m, i) => `<i class="cn-nt" data-i="${i}" data-m="${m}">${noteName(m)}</i>`).join('')}</div>`).join('');
      if (S.mine > B.voices.length) S.mine = 0; const nv = B.voices.length, full = (1 << nv) - 1; if (S.hm > full || !S.hm) S.hm = full;
      $$('#hm-acc button').forEach(b => b.classList.toggle('on', !!S.ai[b.dataset.a]));
    };
    const all = () => { Harm.stop(); opts(); lad(); st(); sv(); };
    all(); const sm = mkDial('hm-hud');
    $('#hm-r').onchange = e => { S.root = +e.target.value; $('#hm-r2').value = S.root; all(); }; $('#hm-r2').onchange = e => { S.root = +e.target.value; $('#hm-r').value = S.root; all(); }; $('#hm-nn').onchange = e => { S.nn = e.target.value; all(); }; $('#hm-m').onchange = e => { S.mode = e.target.value; all(); }; $('#hm-o').onchange = e => { S.oct = +e.target.value; all(); };
    $('#hm-mel').onchange = e => { S.mel = +e.target.value; all(); };
    $('#hm-a').onchange = e => { S.acc = e.target.value; Harm.stop(); sv(); };
    $('#hm-b').oninput = e => { S.bpm = +e.target.value; sv(); }; $('#hm-vv').oninput = e => { S.vv = +e.target.value; sv(); };
    $('#hm-opts').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.style = b.dataset.s; S.hm = 7; all(); Harm.count(Math.min(S.deg, 7), STY[S.style][3], mid); };
    $('#hm-deg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.deg = +b.dataset.d; Harm.stop(); lad(); sv(); Harm.count(S.deg, STY[S.style][3], mid); };
    $('#hm-lad').onclick = e => { const c = e.target.closest('.cn-lc'); if (!c) return; Harm.stop(); A.init(); pn(+c.dataset.m, A.getCtx().currentTime + .02, .8, 1.6); c.classList.add('now'); setTimeout(() => c.classList.remove('now'), 1500); };
    const d0 = () => Math.min(S.deg, 7), offs0 = () => STY[S.style][3];
    $('#hm-both').onclick = () => { if (Harm.on && Harm.kind === 'cnt') Harm.stop(); else Harm.count(d0(), offs0(), mid); };
    $('#hm-all').onclick = () => Harm.pair([mid(d0()), ...offs0().map(o => mid(d0() + o))], [d0(), ...offs0().map(o => d0() + o)]);
    $('#hm-one').onclick = () => Harm.pair([mid(d0())], [d0()]);
    $('#hm-two').onclick = () => Harm.pair(offs0().map(o => mid(d0() + o)), offs0().map(o => d0() + o));
    $('#hm-st').onclick = e => {
      const tg = e.target.closest('[data-tg]'); if (tg) { const v = +tg.dataset.tg, full = (1 << STY[S.style][3].length + 1) - 1, nm2 = (S.hm ^ (1 << v - 1)) & full; if (nm2) S.hm = nm2; hearUp(); return; }
      const mc = e.target.closest('[data-mc]'); if (mc) { const v = +mc.dataset.mc; S.mine = S.mine === v ? 0 : v; hearUp(); Harm.mic(); return; }
      const c = e.target.closest('.cn-nt'); if (c) { Harm.stop(); A.init(); pn(+c.dataset.m, A.getCtx().currentTime + .02, .8, 1.4); c.classList.add('now'); setTimeout(() => c.classList.remove('now'), 1200); } };
    const hearUp = () => { sv(); $$('#hm-st .cn-sr[data-v]').forEach(r => { const v = +r.dataset.v, on = !!((S.hm >> (v - 1)) & 1); r.classList.toggle('mute', !on); const t = $('.cn-tg', r); t.classList.toggle('on', on); t.textContent = (on ? '🔊 ' : '🔇 ') + 'Voz ' + v; $('.cn-mc', r).classList.toggle('on', S.mine === v); }); };
    $('#hm-acc').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.a; S.ai[k] = S.ai[k] ? 0 : 1; b.classList.toggle('on', !!S.ai[k]); sv(); };
    $('#hm-av').oninput = e => { S.av = +e.target.value; sv(); };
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
    stop() { this.on = false; this.timers.forEach(clearTimeout); this.timers = []; Live.stop(); padsOff(); const ro0 = $('#wu-ro'); if (ro0) ro0.textContent = 'Pulsa Empezar: verás en el piano la nota de la guía y la tuya.'; $$('.cn-wn.now').forEach(c => c.classList.remove('now')); kLive('wu-k', null, 'gd'); kLive('wu-k', null); const b = $('#wu-go'); if (b) { b.textContent = '▶ Empezar'; b.classList.remove('on'); } if (A.stop) A.stop(); },
    start(sm) {
      if (S.gd !== 'piano' && Voice.st === 'loading') { const m = $('#wu-vs'); if (m) m.textContent = '⏳ Cargando voz humana… espera unos segundos y pulsa Empezar.'; return; }
      this.stop(); A.init(); const ctx = A.getCtx(); this.on = true; const b = $('#wu-go'); if (b) { b.textContent = '■ Detener'; b.classList.add('on'); }
      const w = WU[S.wu], pat = w.p, du = w.du || pat.map(() => 1), lo = S.lo != null ? S.lo + 2 : 55, hi = S.hi != null ? S.hi - 2 - Math.max(...pat) : 62, step = .6, reps = Math.min(Math.max(1, hi - lo + 1), 12), gd = S.gd;
      const tot = du.reduce((a, x) => a + x, 0) + 2; let cur = null; const t0 = ctx.currentTime + .6;
      for (let r = 0; r < reps; r++) { const bs = lo + r; let tt = t0 + r * tot * step;
        pat.forEach((o, i) => { const d = du[i] * step, m = bs + o, vw = (w.vs && w.vs[i]) || w.v || 'a', nxt = w.glide && i < pat.length - 1 ? bs + pat[i + 1] : null;
          if (gd !== 'piano') vox(m, tt, d, vw, { glide: nxt, stac: w.stac, trill: w.trill, vol: gd.indexOf('both') === 0 ? .26 : .4, sex: gd.slice(-1) }); if (gd.indexOf('vox') !== 0) pn(m, tt, .6, Math.max(.8, d * 1.8));
          const T = tt; this.timers.push(setTimeout(() => { if (!this.on) return; cur = m; $$('.cn-wn').forEach((e, k) => e.classList.toggle('now', k === i)); kLive('wu-k', m, 'gd'); kScroll('wu-k', m); $('#wu-info').textContent = `Repetición ${r + 1} de ${reps} · empieza en ${nm(bs)}`; }, Math.max(0, (T - ctx.currentTime) * 1000)));
          tt += d; }); }
      this.timers.push(setTimeout(() => { this.stop(); const e = $('#wu-info'); if (e) e.textContent = '¡Listo! Buen calentamiento.'; }, (t0 - ctx.currentTime + reps * tot * step) * 1000));
      Live.start(r => { kLive('wu-k', r ? Math.round(r.m) : null); const ro = $('#wu-ro'); if (!ro) return; if (!r) { ro.textContent = cur != null ? 'Guía: ' + nm(cur) + ' · te escucho…' : ''; return; } const n = Math.round(r.m), c = Math.round((r.m - n) * 100); ro.innerHTML = 'Guía: <b style="color:#67e8f9">' + (cur != null ? nm(cur) : '—') + '</b> · Tu voz: <b style="color:#f9a8d4">' + nm(n) + '</b> (' + (c > 0 ? '+' : '') + c + ' ¢)' + (cur != null ? (n === cur && Math.abs(c) <= 25 ? ' ✔' : n > cur ? ' ↓ baja' : n < cur ? ' ↑ sube' : '') : ''); });
    }
  };
  function warm(body) {
    body.innerHTML = hero('🔥', 'Calentamiento', 'Una voz guía canta el ejercicio y sube de semitono en semitono dentro de tu rango. Cántalo junto con ella y mira tu nota en el dial.') + `
      <div class="cn-wgrid"><div class="panel stag" style="--i:1"><div class="dr-kt"><small>EJERCICIO</small></div><div class="dr-kits" id="wu-l">${WU.map((w, i) => `<button data-i="${i}" class="${i === S.wu ? 'on' : ''}">${w.n}</button>`).join('')}</div>
          <p class="muted" id="wu-d"></p><div class="cn-wnotes" id="wu-n"></div><div class="dr-ctlrow"><label class="ctl">Guía <select id="wu-g"><option value="piano">Piano</option><option value="vox-f">Voz de mujer</option><option value="vox-m">Voz de hombre</option><option value="both-f">Piano + voz de mujer</option><option value="both-m">Piano + voz de hombre</option></select></label><span class="muted" id="wu-vs" style="font-size:12.5px"></span></div>
          <details class="cn-own"><summary>Usar mis propias grabaciones de voz (opcional, la mejor calidad)</summary><p class="muted">Sube grabaciones reales de una persona cantando «ah» (un archivo por nota, mejor si el nombre incluye la nota, p. ej. <b>ah_C4.wav</b>). Una mujer y/o un hombre. La app las afina a cada nota del ejercicio y las guarda en este navegador.</p><div class="dr-ctlrow"><button class="btn ghost" id="wu-of">📂 Cargar voz de mujer</button><button class="btn ghost" id="wu-om">📂 Cargar voz de hombre</button><button class="btn ghost" id="wu-oc">Borrar mis grabaciones</button><input type="file" id="wu-fi" accept="audio/*" multiple hidden></div><p class="muted" id="wu-os"></p></details>
          <p class="muted" id="wu-info">${S.lo != null ? 'Usará tu rango: ' + nm(S.lo) + ' – ' + nm(S.hi) + '.' : 'Mide tu rango en «Mi rango» para ajustar el ejercicio. Mientras tanto usa un rango medio.'}</p>
          <div class="dr-ctlrow"><button class="btn vn-go" id="wu-go">▶ Empezar</button></div></div>
        </div>
      <div class="panel dr-frame stag" style="--i:3">${br}<div class="dr-kt"><small>GUÍA (CIAN) Y TU VOZ (ROSA)</small></div>${keys(null, null, false, 'wu-k', kr(S.lo, S.hi != null ? S.hi + 12 : null))}<p class="muted" id="wu-ro" style="padding:0 14px;margin:6px 0 2px">Pulsa Empezar: verás en el piano la nota de la guía y la tuya.</p></div>`;
    const sm = null, dr = () => { const w = WU[S.wu]; $('#wu-d').textContent = w.d; $('#wu-n').innerHTML = w.p.map((o, i) => `<span class="cn-wn" style="margin-top:${(12 - o) * 3}px">${(w.ls && w.ls[i]) || w.l || '·'}</span>`).join(''); }; dr();
    $('#wu-g').value = S.gd; const gl = () => { if (S.gd !== 'piano') { A.init(); Voice.load(); } else $('#wu-vs').textContent = ''; Voice.msg && S.gd !== 'piano' && Voice.msg(); }; $('#wu-g').onchange = e => { S.gd = e.target.value; sv(); gl(); }; gl();
    let osex = 'f'; const os = () => { const a = Own.f.length ? 'mujer: ' + Own.f.length + ' (' + ownRange('f') + ')' : '', b2 = Own.m.length ? 'hombre: ' + Own.m.length + ' (' + ownRange('m') + ')' : ''; $('#wu-os').textContent = a || b2 ? 'Grabaciones propias → ' + [a, b2].filter(Boolean).join(' · ') : 'Aún no has cargado grabaciones.'; };
    ownLoad().then(os); os();
    $('#wu-of').onclick = () => { osex = 'f'; $('#wu-fi').click(); }; $('#wu-om').onclick = () => { osex = 'm'; $('#wu-fi').click(); };
    $('#wu-fi').onchange = async e => { const fl = [...e.target.files]; e.target.value = ''; $('#wu-os').textContent = 'Procesando ' + fl.length + ' archivo(s)…'; const n = await ownAdd(osex, fl); os(); $('#wu-os').textContent += n < fl.length ? ' · ' + (fl.length - n) + ' no se pudieron leer.' : ''; };
    $('#wu-oc').onclick = async () => { await ownClear(); os(); };
    $('#wu-l').onclick = e => { const b = e.target.closest('button'); if (!b) return; Warm.stop(); S.wu = +b.dataset.i; sv(); $$('#wu-l button').forEach(x => x.classList.toggle('on', x === b)); dr(); };
    $('#wu-go').onclick = () => { Warm.on ? Warm.stop() : Warm.start(sm); };
  }

  G.Canto = { init, stop: stopAll };
})(window.GSH = window.GSH || {});
