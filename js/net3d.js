/* Guitar Sound Hack · Red 3D de acordes (canvas 2D con proyección en perspectiva, sin librerías)
   Cada punto es una tríada mayor o menor; se unen las que comparten 2 de sus 3 notas. */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio;
  const $ = (s, r) => (r || document).querySelector(s);
  const C_MAJ = '#ff5c8a', C_MIN = '#4aa8ff', K1 = '#ffb347', K2 = '#37c8ff', DIM = '#2b3146';
  const SCALES = ['major', 'aeolian', 'harmonic-minor', 'melodic-minor', 'dorian', 'mixolydian', 'lydian', 'phrygian'];
  const st = { ry: 0.7, rx: -0.38, zoom: 1, auto: true, sel: null, keys: [{ tonic: 'C', scale: 'major' }, { tonic: 'Gb', scale: 'major' }], pulse: {} };
  let nodes = [], edges = [], canvas, ctx, wrap, panel, cap, raf = 0, drag = null, moved = false, built = false, W = 0, H = 0, dpr = 1;

  const pcName = pc => (G.Circle && G.Circle.pcName) ? G.Circle.pcName(pc) : T.NAMES_MIX[pc];
  const labelOf = n => pcName(n.pc) + (n.type === 'min' ? 'm' : '');
  const triPcs = (t, pc) => t === 'maj' ? [pc, (pc + 4) % 12, (pc + 7) % 12] : [pc, (pc + 3) % 12, (pc + 7) % 12];

  function build() {
    nodes = []; edges = [];
    ['maj', 'min'].forEach(type => { for (let pc = 0; pc < 12; pc++) nodes.push({ type, pc, idx: nodes.length, tri: triPcs(type, pc) }); });
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++)
      if (nodes[i].tri.filter(p => nodes[j].tri.includes(p)).length === 2) edges.push([i, j]);
    // distribución 3D por resortes (determinista)
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    nodes.forEach(n => { const u = rnd() * Math.PI * 2, v = Math.acos(2 * rnd() - 1); n.p = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]; n.v = [0, 0, 0]; });
    for (let it = 0; it < 900; it++) {
      nodes.forEach((a, i) => {
        const f = [0, 0, 0];
        nodes.forEach((b, j) => {
          if (i === j) return;
          const d = [a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]];
          const r2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 0.02, r = Math.sqrt(r2), k = 0.012 / (r2 * r);
          f[0] += d[0] * k; f[1] += d[1] * k; f[2] += d[2] * k;
        });
        for (let k = 0; k < 3; k++) f[k] -= a.p[k] * 0.012;
        a.f = f;
      });
      edges.forEach(([i, j]) => {
        const a = nodes[i], b = nodes[j], d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
        const r = Math.hypot(d[0], d[1], d[2]) + 1e-6, k = 0.06 * (r - 0.62) / r;
        for (let c = 0; c < 3; c++) { a.f[c] += d[c] * k; b.f[c] -= d[c] * k; }
      });
      nodes.forEach(n => { for (let c = 0; c < 3; c++) { n.v[c] = (n.v[c] + n.f[c]) * 0.82; n.p[c] += n.v[c]; } });
    }
    let mx = 0; nodes.forEach(n => { mx = Math.max(mx, Math.hypot(...n.p)); }); nodes.forEach(n => { n.p = n.p.map(c => c / mx); });
  }

  function keySet(k) {
    if (!k || !k.tonic) return null;
    const d = T.diatonic(k.tonic, k.scale); if (!d) return null;
    const s = new Set();
    d.forEach(c => { if (c.tri === 'maj' || c.tri === 'm') s.add((c.tri === 'maj' ? 0 : 12) + T.pcOf(c.root)); });
    return s;
  }

  function project(p, ry, rx) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
    const y1 = p[1] * cx - z1 * sx, z2 = p[1] * sx + z1 * cx;
    const D = 3.4, s = D / (D - z2), R = Math.min(W, H) * 0.34 * st.zoom;
    return { x: W / 2 + x1 * s * R, y: H * 0.47 + y1 * s * R, z: z2, s };
  }

  function size() {
    const r = wrap.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width) return false;
    if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    }
    W = canvas.width; H = canvas.height; return true;
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!canvas.offsetParent || !size()) return;
    if (st.auto && !drag && Date.now() > (st.hold || 0)) st.ry += 0.00175;
    ctx.clearRect(0, 0, W, H);

    // suelo en perspectiva (cámara fija)
    ctx.lineWidth = 1 * dpr;
    for (let i = -6; i <= 6; i++) {
      const a = project([i * 0.4, 1.35, -2.4], 0, st.rx), b = project([i * 0.4, 1.35, 2.4], 0, st.rx);
      ctx.strokeStyle = `rgba(80,120,255,${0.16 - Math.abs(i) * 0.02})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = project([-2.4, 1.35, i * 0.4], 0, st.rx), d = project([2.4, 1.35, i * 0.4], 0, st.rx);
      ctx.strokeStyle = `rgba(80,120,255,${0.16 - Math.abs(i) * 0.02})`; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }

    nodes.forEach(n => { n.q = project(n.p, st.ry, st.rx); });
    const s1 = keySet(st.keys[0]), s2 = keySet(st.keys[1]), has = !!(s1 || s2);
    const keyOf = i => (s1 && s1.has(i)) ? K1 : (s2 && s2.has(i)) ? K2 : null;
    const items = [];
    edges.forEach(([i, j]) => items.push({ z: (nodes[i].q.z + nodes[j].q.z) / 2 - 0.001, e: [i, j] }));
    nodes.forEach(n => items.push({ z: n.q.z, n }));
    items.sort((a, b) => a.z - b.z);

    items.forEach(it => {
      const dn = Math.max(0, Math.min(1, (it.z + 1) / 2)), base = 0.3 + 0.7 * dn;
      if (it.e) {
        const [i, j] = it.e, a = nodes[i], b = nodes[j];
        const ka = keyOf(i), kb = keyOf(j), both = ka && ka === kb;
        const isSel = st.sel != null && (st.sel === i || st.sel === j);
        let g;
        if (has) g = both ? null : null;
        ctx.lineCap = 'round';
        if (both) { ctx.strokeStyle = ka; ctx.lineWidth = 3 * dpr; ctx.globalAlpha = 0.55 + 0.45 * dn; ctx.shadowColor = ka; ctx.shadowBlur = 12 * dpr; }
        else if (has) { ctx.strokeStyle = '#1c2236'; ctx.lineWidth = 1.2 * dpr; ctx.globalAlpha = 0.35 + 0.4 * dn; ctx.shadowBlur = 0; }
        else {
          const gr = ctx.createLinearGradient(a.q.x, a.q.y, b.q.x, b.q.y);
          gr.addColorStop(0.5 - 0.0001, a.type === 'maj' ? C_MAJ : C_MIN); gr.addColorStop(0.5, b.type === 'maj' ? C_MAJ : C_MIN);
          ctx.strokeStyle = gr; ctx.lineWidth = 2.2 * dpr; ctx.globalAlpha = 0.3 + 0.6 * dn; ctx.shadowColor = '#8aa4ff'; ctx.shadowBlur = 6 * dpr;
        }
        if (isSel) { ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.5 + 0.5 * dn; ctx.lineWidth = 2.6 * dpr; ctx.shadowColor = '#fff'; ctx.shadowBlur = 10 * dpr; }
        ctx.beginPath(); ctx.moveTo(a.q.x, a.q.y); ctx.lineTo(b.q.x, b.q.y); ctx.stroke();
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      } else {
        const n = it.n, q = n.q, k = keyOf(n.idx);
        const col = has ? (k || DIM) : (n.type === 'maj' ? C_MAJ : C_MIN);
        const hl = !has || k, isSel = st.sel === n.idx;
        const nb = st.sel != null && edges.some(([i, j]) => (i === st.sel && j === n.idx) || (j === st.sel && i === n.idx));
        const r = (hl ? 6.5 : 4.6) * q.s * dpr * (0.8 + st.zoom * 0.2);
        ctx.globalAlpha = hl ? base : 0.4 + 0.3 * dn;
        ctx.shadowColor = col; ctx.shadowBlur = (hl ? 20 : 4) * dpr;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
        if (isSel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2 * dpr; ctx.beginPath(); ctx.arc(q.x, q.y, r + 5 * dpr, 0, 7); ctx.stroke(); }
        const pu = st.pulse[n.idx];
        if (pu) { const a = (t - pu) / 700; if (a > 1) delete st.pulse[n.idx]; else { ctx.globalAlpha = 1 - a; ctx.strokeStyle = col; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(q.x, q.y, r + a * 34 * dpr, 0, 7); ctx.stroke(); } }
        ctx.globalAlpha = (hl || isSel || nb) ? (0.55 + 0.45 * dn) : 0.3 + 0.2 * dn;
        ctx.fillStyle = '#fff'; ctx.font = `${Math.round((hl ? 12.5 : 11) * q.s * dpr)}px system-ui,sans-serif`;
        ctx.textBaseline = 'bottom'; ctx.fillText(T.fmt(labelOf(n)), q.x + r + 3 * dpr, q.y - r * 0.4);
        ctx.globalAlpha = 1;
      }
    });
  }

  function pick(ev) {
    const r = canvas.getBoundingClientRect(), mx = (ev.clientX - r.left) * dpr, my = (ev.clientY - r.top) * dpr;
    let best = null, bd = 28 * dpr;
    nodes.forEach(n => { const d = Math.hypot(n.q.x - mx, n.q.y - my) - n.q.z * 4; if (d < bd) { bd = d; best = n; } });
    return best;
  }

  function select(i, silent) {
    st.sel = i; st.pulse[i] = performance.now();
    const n = nodes[i];
    if (!silent) playChord(n);
    drawSel();
  }
  function chordOf(n) { return { root: pcName(n.pc), id: n.type === 'maj' ? 'maj' : 'm' }; }
  function playChord(n) { const c = chordOf(n); A.strum(G.View.midis(c.root, c.id)); }

  function caption() {
    const names = st.keys.filter(k => k && k.tonic).map((k, i) => `<b style="color:${i ? K2 : K1}">${T.fmt(k.tonic)} ${k.scale === 'major' ? 'mayor' : k.scale === 'aeolian' ? 'menor' : T.SCALES[k.scale].name.toLowerCase()}</b>`);
    cap.innerHTML = names.length ? `Los acordes de la tonalidad de<br>${names.join(' y ')}` : 'Todos los acordes mayores y menores conectados de tal forma<br>que los acordes cercanos comparten dos de tres notas entre sí';
  }

  function drawSel() {
    const box = $('#n3-sel', panel); if (!box) return;
    if (st.sel == null) { box.innerHTML = '<p class="muted">Toca un acorde de la red para oírlo y ver sus acordes cercanos.</p>'; return; }
    const n = nodes[st.sel], c = chordOf(n), ch = T.CHORDS[c.id], notes = T.chordNotes(c.root, c.id);
    const nbs = edges.filter(([i, j]) => i === st.sel || j === st.sel).map(([i, j]) => nodes[i === st.sel ? j : i]);
    const rel = o => n.type === 'maj' ? (o.pc === n.pc ? 'P · Paralelo' : o.pc === (n.pc + 9) % 12 ? 'R · Relativo' : 'L · Cambio de sensible') : (o.pc === n.pc ? 'P · Paralelo' : o.pc === (n.pc + 3) % 12 ? 'R · Relativo' : 'L · Cambio de sensible');
    box.innerHTML = `<h3 class="pname">${T.chordName(c.root, c.id)}</h3><div class="psub">${ch.name}</div>
      <div class="pnotes">${notes.map((x, i) => `<span class="chip" style="--c:${G.Fret.degColor(ch.degs[i])}"><b>${T.fmt(x)}</b><i>${ch.degs[i].replace('b', '♭').replace('#', '♯')}</i></span>`).join('')}</div>
      <div class="prow"><button class="btn" data-a="play">▶ Acorde</button><button class="btn" data-a="arp">▶ Arpegio</button><button class="btn ghost" data-a="open">Ver formas ›</button></div>
      <div class="pbox" id="n3-box"></div>
      <div class="plist"><h4>Acordes cercanos · comparten 2 de 3 notas</h4>${nbs.map(o => `<button class="li" data-i="${o.idx}"><span class="dot" style="background:${o.type === 'maj' ? C_MAJ : C_MIN}"></span>${T.fmt(labelOf(o))}<em>${rel(o)}</em></button>`).join('')}</div>`;
    $('#n3-box', box).appendChild(G.View.diagram(c.root, c.id, { label: 'nota' }));
  }

  function buildPanel() {
    const roots = T.ROOTS.map(r => `<option value="${r}">${T.fmt(r)}</option>`).join('');
    const sc = SCALES.map(s => `<option value="${s}">${T.SCALES[s].name}</option>`).join('');
    panel.innerHTML = `<h3 class="pname" style="font-size:20px">Red de acordes 3D</h3>
      <p class="muted" style="margin:4px 0 10px">Arrastra para girar · rueda para acercar · toca un acorde para oírlo.</p>
      <div class="kblock"><span class="kdot" style="background:${K1}"></span><select id="n3-t1">${roots}</select><select id="n3-s1">${sc}</select></div>
      <div class="kblock"><span class="kdot" style="background:${K2}"></span><select id="n3-t2"><option value="">— sin 2ª tonalidad —</option>${roots}</select><select id="n3-s2">${sc}</select></div>
      <div class="prow"><label class="ctl"><input type="checkbox" id="n3-auto" ${st.auto ? 'checked' : ''}> Girar solo</label><button class="btn ghost" id="n3-reset">Reiniciar vista</button><button class="btn ghost" id="n3-clear">Quitar resaltado</button></div>
      <div id="n3-sel"></div>`;
    $('#n3-t1', panel).value = st.keys[0].tonic; $('#n3-s1', panel).value = st.keys[0].scale;
    $('#n3-t2', panel).value = st.keys[1] ? st.keys[1].tonic : ''; $('#n3-s2', panel).value = st.keys[1] ? st.keys[1].scale : 'major';
    panel.onchange = e => {
      const t = e.target;
      if (t.id === 'n3-t1' || t.id === 's1' || t.id === 'n3-s1') st.keys[0] = { tonic: $('#n3-t1', panel).value, scale: $('#n3-s1', panel).value };
      if (t.id === 'n3-t2' || t.id === 'n3-s2') st.keys[1] = { tonic: $('#n3-t2', panel).value, scale: $('#n3-s2', panel).value };
      if (t.id === 'n3-auto') st.auto = t.checked;
      caption();
    };
    panel.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'n3-reset') { st.ry = 0.7; st.rx = -0.38; st.zoom = 1; return; }
      if (b.id === 'n3-clear') { st.keys = [null, null]; $('#n3-t1', panel).value = ''; $('#n3-t2', panel).value = ''; caption(); return; }
      if (b.dataset.i != null) { select(+b.dataset.i); return; }
      if (st.sel == null) return;
      const n = nodes[st.sel], c = chordOf(n), v = T.bestVoicing(c.root, c.id);
      if (b.dataset.a === 'play') { playChord(n); const bx = $('#n3-box svg', panel); if (bx) G.Fret.lightBox(bx, 70, 1100); }
      if (b.dataset.a === 'arp') { A.seq(G.View.midis(c.root, c.id), 0.45); const bx = $('#n3-box svg', panel); if (bx) G.Fret.lightBox(bx, 450, 800); }
      if (b.dataset.a === 'open' && G.app) G.app.go('chords', { root: c.root, id: c.id });
    };
    // la tonalidad 1 vacía = ninguna
    caption(); drawSel();
  }

  function attach() {
    const pts = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => { st.hold = Date.now() + 10000; canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY }; moved = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
    canvas.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) st.zoom = Math.max(0.5, Math.min(2.4, st.zoom * d / pinch)); pinch = d; moved = true; return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (moved) { st.ry += dx * 0.008; st.rx = Math.max(-1.4, Math.min(1.4, st.rx + dy * 0.008)); drag.x = e.clientX; drag.y = e.clientY; }
    });
    const up = e => { st.hold = Date.now() + 10000; pts.delete(e.pointerId); pinch = 0; if (!pts.size) { const was = moved; drag = null; if (!was) { const n = pick(e); if (n) select(n.idx); } } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; });
    canvas.addEventListener('wheel', e => { st.hold = Date.now() + 10000; e.preventDefault(); st.zoom = Math.max(0.5, Math.min(2.4, st.zoom * (e.deltaY > 0 ? 0.92 : 1.08))); }, { passive: false });
  }

  function show(stage, panelEl) {
    panel = panelEl;
    if (!built) {
      build(); built = true;
      wrap = document.createElement('div'); wrap.className = 'netwrap';
      canvas = document.createElement('canvas'); canvas.className = 'net3d'; canvas.setAttribute('aria-label', 'Red 3D de acordes mayores y menores');
      cap = document.createElement('div'); cap.className = 'netcap';
      wrap.appendChild(canvas); wrap.appendChild(cap); stage.appendChild(wrap);
      ctx = canvas.getContext('2d'); attach();
    }
    wrap.hidden = false; buildPanel();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function hide() { if (wrap) wrap.hidden = true; cancelAnimationFrame(raf); }
  function refresh() { if (panel && wrap && !wrap.hidden) { buildPanel(); } }

  G.Net3D = { show, hide, refresh };
})(window.GSH = window.GSH || {});
