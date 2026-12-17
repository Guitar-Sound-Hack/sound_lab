/* Guitar Sound Hack · Piano: teclado SVG (mismo lenguaje visual que el mástil), diagramas de acorde y vista Guitarra/Piano */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const oct = m => Math.floor(m / 12) - 1;

  function glow(svg) {
    const defs = el('defs', {}), f = el('filter', { id: 'gshGlow', x: '-80%', y: '-80%', width: '260%', height: '260%' });
    f.appendChild(el('feGaussianBlur', { stdDeviation: 4, result: 'b' }));
    const mg = el('feMerge', {}); mg.appendChild(el('feMergeNode', { in: 'b' })); mg.appendChild(el('feMergeNode', { in: 'SourceGraphic' })); f.appendChild(mg);
    defs.appendChild(f); svg.appendChild(defs);
  }

  /** geometría: cada tecla blanca ocupa ww; las negras se centran en la unión con la blanca anterior */
  function geom(lo, hi, W, H) {
    const whites = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
    const ww = W / whites.length, idx = {}; whites.forEach((m, i) => idx[m] = i);
    const bw = ww * 0.62, bh = H * 0.62, rect = {};
    for (let m = lo; m <= hi; m++) {
      if (!isBlack(m)) rect[m] = { x: idx[m] * ww, w: ww, h: H, cx: idx[m] * ww + ww / 2, dy: H - 22, black: false };
      else { const prev = idx[m - 1] != null ? idx[m - 1] : (idx[m + 1] != null ? idx[m + 1] - 1 : 0), cx = (prev + 1) * ww; rect[m] = { x: cx - bw / 2, w: bw, h: bh, cx, dy: bh - 19, black: true }; }
    }
    return { whites, ww, rect };
  }

  /**
   * Teclado. opts: {lo, hi, notes:[{midi,color,label,ring,sq,dim,name,deg}], onKey(midi,note), title, W, H}
   * Devuelve el <svg> con svg.flash(midi, {color,label,hold}) para iluminar una tecla al sonar.
   */
  function keyboard(container, opts) {
    const lo = opts.lo, hi = opts.hi, W = opts.W || 1000, H = opts.H || 150, pad = opts.title ? 30 : 8;
    const g = geom(lo, hi, W, H), svg = el('svg', { viewBox: `0 0 ${W} ${H + pad + 22}`, class: 'piano', role: 'img', 'aria-label': 'Teclado de piano' });
    glow(svg);
    if (opts.title) svg.appendChild(el('text', { x: W / 2, y: 20, class: 'ntitle', 'text-anchor': 'middle', fill: opts.titleColor || '#a78bfa' }, opts.title));
    const root = el('g', { transform: `translate(0,${pad})` }); svg.appendChild(root);
    const byMidi = {}; (opts.notes || []).forEach(n => byMidi[n.midi] = n);
    const draw = black => {
      for (let m = lo; m <= hi; m++) {
        if (isBlack(m) !== black) continue;
        const r = g.rect[m], n = byMidi[m];
        const k = el('rect', { x: r.x + (black ? 0 : 0.5), y: 0, width: r.w - (black ? 0 : 1), height: r.h, rx: black ? 3 : 4, class: 'pk ' + (black ? 'pk-b' : 'pk-w'), 'data-midi': m });
        if (opts.onKey) { k.style.cursor = 'pointer'; k.addEventListener('pointerdown', ev => { ev.preventDefault(); opts.onKey(m, n || null, svg); }); }
        root.appendChild(k);
        if (n && !n.dim) root.appendChild(el('rect', { x: r.x + (black ? 0 : 0.5), y: 0, width: r.w - (black ? 0 : 1), height: r.h, rx: black ? 3 : 4, class: 'pk-lit', fill: n.color, 'pointer-events': 'none' }));
      }
    };
    draw(false); draw(true);
    for (let m = lo; m <= hi; m++) if (m % 12 === 0) root.appendChild(el('text', { x: g.rect[m].cx, y: H + 16, class: 'fretnum', 'text-anchor': 'middle' }, 'C' + oct(m)));
    (opts.notes || []).forEach(n => {
      if (n.midi < lo || n.midi > hi) return;
      const r = g.rect[n.midi], x = r.cx, y = r.dy, rr = Math.min(11.5, r.w * 0.44);
      const d = el('g', { class: 'dot' + (n.dim ? ' dim' : ''), 'data-midi': n.midi, 'pointer-events': 'none' });
      if (n.ring) d.appendChild(el('circle', { cx: x, cy: y, r: rr + 4.5, fill: 'none', stroke: n.color, 'stroke-opacity': 0.4, 'stroke-width': 1.5 }));
      if (n.sq) d.appendChild(el('rect', { x: x - rr, y: y - rr, width: rr * 2, height: rr * 2, rx: 6, fill: '#2dd4bf', stroke: '#99f6e4', 'stroke-width': 1.2 }));
      else d.appendChild(el('circle', { cx: x, cy: y, r: rr, fill: '#030409', stroke: n.color, 'stroke-width': n.ring ? 3 : 2.2 }));
      if (n.label != null) d.appendChild(el('text', { x, y: y + 3.6, 'text-anchor': 'middle', class: 'dotlabel', fill: n.sq ? '#04121a' : n.color, 'font-size': String(n.label).length > 1 ? 9 : 11 }, n.label));
      root.appendChild(d);
    });
    svg.flash = function (midi, o) {
      o = o || {}; const r = g.rect[midi]; if (!r) return;
      const c = o.color || '#fff', hold = o.hold || 700;
      const f = el('g', { class: 'flash', style: `--hold:${hold}ms`, 'pointer-events': 'none' });
      f.appendChild(el('rect', { x: r.x, y: 0, width: r.w, height: r.h, rx: 4, fill: c, class: 'pk-flash' }));
      f.appendChild(el('circle', { cx: r.cx, cy: r.dy, r: 13, fill: 'none', stroke: c, 'stroke-width': 2.4, class: 'fl-ring' }));
      f.appendChild(el('circle', { cx: r.cx, cy: r.dy, r: 13, fill: c, class: 'fl-core', filter: 'url(#gshGlow)' }));
      if (o.label) f.appendChild(el('text', { x: r.cx, y: r.dy + 4, 'text-anchor': 'middle', class: 'dotlabel fl-txt', fill: '#050608' }, o.label));
      root.appendChild(f); setTimeout(() => f.remove(), hold + 800);
    };
    container.innerHTML = ''; container.appendChild(svg);
    /* en móvil el teclado es más ancho que la pantalla: centra la vista en las notas marcadas */
    const ns = (opts.notes || []).filter(n => n.midi >= lo && n.midi <= hi && g.rect[n.midi] && !n.dim);
    if (ns.length) requestAnimationFrame(() => {
      let sc = container; while (sc && sc.scrollWidth <= sc.clientWidth + 2) sc = sc.parentElement && sc.parentElement !== document.body ? sc.parentElement : null; if (!sc) return;
      const k = svg.getBoundingClientRect().width / W, x1 = Math.min(...ns.map(n => g.rect[n.midi].x)), x2 = Math.max(...ns.map(n => g.rect[n.midi].x + g.rect[n.midi].w));
      const off = svg.getBoundingClientRect().left - sc.getBoundingClientRect().left + sc.scrollLeft;
      sc.scrollLeft = Math.max(0, off + (x1 + x2) / 2 * k - sc.clientWidth / 2);
    });
    return svg;
  }

  /** Diagrama de acorde en teclado, compatible con Fret.lightBox (puntos .cdot ordenados de grave a agudo) */
  function chordBox(midis, names, degs, opts = {}) {
    const label = opts.label || 'nota';
    let lo = Math.min(...midis), hi = Math.max(...midis);
    while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    if (hi - lo < 11) hi = lo + 11 + (isBlack(lo + 11) ? 1 : 0);
    const ww = 26, H = 104, g = geom(lo, hi, 0, H), W0 = g.whites.length * ww;
    const gg = geom(lo, hi, W0, H), svg = el('svg', { viewBox: `0 0 ${W0} ${H + 8}`, class: 'cbox pbx', role: 'img', 'aria-label': 'Acorde en el piano' });
    glow(svg);
    const on = {}; midis.forEach((m, i) => on[m] = i);
    const key = black => { for (let m = lo; m <= hi; m++) { if (isBlack(m) !== black) continue; const r = gg.rect[m];
      svg.appendChild(el('rect', { x: r.x + (black ? 0 : 0.5), y: 2, width: r.w - (black ? 0 : 1), height: r.h, rx: black ? 2.5 : 3.5, class: 'pk ' + (black ? 'pk-b' : 'pk-w') }));
      if (on[m] != null) svg.appendChild(el('rect', { x: r.x + (black ? 0 : 0.5), y: 2, width: r.w - (black ? 0 : 1), height: r.h, rx: black ? 2.5 : 3.5, class: 'pk-lit', fill: G.Fret.degColor(degs[on[m]]) })); } };
    key(false); key(true);
    midis.forEach((m, i) => {
      const r = gg.rect[m], x = r.cx, y = r.dy + 2 - (r.black ? 2 : 0), col = G.Fret.degColor(degs[i]), root = degs[i] === '1';
      const txt = label === 'nota' ? T.fmt(names[i]) : label === 'int' ? (root ? 'R' : degs[i].replace('b', '♭').replace('#', '♯')) : '';
      const d = el('g', { class: 'cdot', 'data-i': i, 'data-x': x, 'data-y': y, 'data-c': col, 'data-l': txt, style: `--c:${col};--k:${i}` });
      if (root) d.appendChild(el('circle', { cx: x, cy: y, r: 14, fill: 'none', stroke: col, 'stroke-opacity': 0.35, 'stroke-width': 1.5, class: 'chalo' }));
      d.appendChild(el('circle', { cx: x, cy: y, r: 9.5, fill: '#030409', stroke: col, 'stroke-width': root ? 2.8 : 2 }));
      if (txt) d.appendChild(el('text', { x, y: y + 3.4, 'text-anchor': 'middle', class: 'dotlabel', fill: col, 'font-size': txt.length > 1 ? 8 : 10 }, txt));
      svg.appendChild(d);
    });
    return svg;
  }

  /* ---------- acordes en el piano ---------- */
  /** notas del acorde apiladas hacia arriba desde `base`, con la inversión inv (0 = fundamental) */
  function chordMidis(root, id, inv = 0, base = 48) {
    const names = T.chordNotes(root, id), degs = T.CHORDS[id].degs, n = names.length;
    const order = []; for (let i = 0; i < n; i++) order.push((i + inv) % n);
    let m = base + ((T.pcOf(names[order[0]]) - base % 12 + 12) % 12); if (m > base + 6) m -= 12;
    const out = [], nm = [], dg = [];
    order.forEach(k => { while (out.length && (m % 12 !== T.pcOf(names[k]) || m <= out[out.length - 1])) m++; out.push(m); nm.push(names[k]); dg.push(degs[k]); });
    return { midis: out, names: nm, degs: dg };
  }
  function voicings(root, id) {
    const n = T.chordNotes(root, id).length, res = [];
    const lab = ['Posición fundamental', '1ra inversión', '2da inversión', '3ra inversión', '4ta inversión', '5ta inversión', '6ta inversión'];
    for (let i = 0; i < n; i++) res.push(Object.assign(chordMidis(root, id, i, 48), { inv: i, kind: 'close', label: lab[i] }));
    for (let i = 0; i < Math.min(n, 4); i++) {   // con bajo: la raíz una octava abajo + el acorde arriba
      const c = chordMidis(root, id, i, 55), bass = c.midis.find(() => true) && chordMidis(root, id, 0, 36).midis[0];
      res.push({ midis: [bass].concat(c.midis), names: [T.chordNotes(root, id)[0]].concat(c.names), degs: ['1'].concat(c.degs), inv: i, kind: 'bass', label: 'Bajo + acorde · ' + lab[i].toLowerCase() });
    }
    return res;
  }

  /* ---------- vista Guitarra / Piano ---------- */
  const View = {
    mode: 'guitar', cbs: [],
    set(m) {
      if (m === this.mode) return; this.mode = m;
      try { localStorage.setItem('gsh-view', m); } catch (e) { }
      const fam = m === 'piano' ? 'piano' : 'guitar';
      if (A.INSTRUMENTS[A.getInstrument()].fam !== fam) A.setInstrument(A.lastFor(fam));
      document.body.dataset.view = m;
      document.dispatchEvent(new CustomEvent('gsh-view'));
      this.cbs.forEach(cb => { try { cb(m); } catch (e) { console.error(e); } });
    },
    onChange(cb) { this.cbs.push(cb); },
    /* Forma de guitarra: los acordes que no son "de posición abierta" (F, B♭, A♭…) se muestran con cejilla, no con cuerdas al aire */
    pick(root, id) {
      const v = T.bestVoicing(root, id); if (!v) return v;
      const r = String(root), openRoot = 'CDEGA'.includes(r[0]) && !/[#b♯♭]/.test(r.slice(1));
      if (openRoot || !v.strings.some(s => v.frets[s] === 0)) return v;
      const isBar = x => { const f = x.strings.map(i => x.frets[i]).filter(q => q > 0), lo = f.length ? Math.min(...f) : 0, at = x.strings.filter(i => x.frets[i] === lo); return lo > 0 && x.strings.every(i => x.frets[i] > 0) && at.length >= 2 && Math.max(...at) - Math.min(...at) >= 2; };
      const alt = T.voicings(root, id).filter(x => x.inv === 0 && x.strings.length >= 5 && x.minF <= 9 && isBar(x)).sort((a, b) => a.minF - b.minF || b.strings.length - a.strings.length)[0];
      return alt || v;
    },
    midis(root, id) {
      if (this.mode === 'piano') return chordMidis(root, id, 0, 48).midis;
      const v = this.pick(root, id); return v ? v.midis : T.stackMidis(root, id);
    },
    diagram(root, id, opts) {
      if (this.mode === 'piano') { const c = chordMidis(root, id, 0, 48); return chordBox(c.midis, c.names, c.degs, opts); }
      const v = this.pick(root, id); return v ? G.Fret.chordBox(v, opts) : document.createElementNS(NS, 'svg');
    }
  };
  try { const s = localStorage.getItem('gsh-view'); if (s === 'piano') View.mode = 'piano'; } catch (e) { }
  document.addEventListener('DOMContentLoaded', () => { document.body.dataset.view = View.mode; });

  G.Piano = { keyboard, chordBox, chordMidis, voicings, isBlack };
  G.View = View;
})(window.GSH = window.GSH || {});
