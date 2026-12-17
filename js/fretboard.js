/* Guitar Sound Hack · Dibujo SVG: mástil completo (anillos huecos, como en los videos) y diagramas de acorde */
(function (G) {
  'use strict';
  const T = G.T;
  const NS = 'http://www.w3.org/2000/svg';

  const COLORS = { r: '#ff4f86', two: '#b388ff', three: '#35d3ff', four: '#ffffff', five: '#f2d14b', six: '#2ee6b6', seven: '#c9a8ff', other: '#9aa4b8' };
  // 1 rosa · 2 violeta · 3 cian · 4 blanco · 5 amarillo · 6 menta · 7 lila
  const BY_NUM = [COLORS.r, COLORS.two, COLORS.three, COLORS.four, COLORS.five, COLORS.six, COLORS.seven];
  function degColor(d) {
    if (!d) return COLORS.other;
    if (d === '1') return COLORS.r;
    const n = ((parseInt(d.replace(/[b#]/g, ''), 10) - 1) % 7) + 1;
    return BY_NUM[n - 1];
  }
  const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
  const el = (n, a, txt) => {
    const e = document.createElementNS(NS, n);
    for (const k in a) e.setAttribute(k, a[k]);
    if (txt != null) e.textContent = txt;
    return e;
  };
  const pretty = d => String(d).replace('bb', '♭♭').replace('b', '♭').replace('#', '♯');

  function glowDefs(svg) {
    const defs = el('defs', {});
    const f = el('filter', { id: 'gshGlow', x: '-80%', y: '-80%', width: '260%', height: '260%' });
    f.appendChild(el('feGaussianBlur', { stdDeviation: 4, result: 'b' }));
    const m = el('feMerge', {}); m.appendChild(el('feMergeNode', { in: 'b' })); m.appendChild(el('feMergeNode', { in: 'SourceGraphic' })); f.appendChild(m);
    defs.appendChild(f); svg.appendChild(defs);
  }

  /**
   * Mástil horizontal.
   * opts: {fretMax, notes:[{s(0=cuerda 6 … 5=cuerda 1), f, label, color, ring, dim}], lines:[[{s,f},…]], onNote(n), style:'hollow'|'filled', title}
   * Devuelve el <svg>, con svg.flash(s, f, {color,label,hold}) para iluminar una nota al sonar.
   */
  function neck(container, opts) {
    const fretMax = opts.fretMax || 15, hollow = opts.style !== 'filled';
    const W = opts.W || 1000, padL = opts.padL || 64, padR = 14, padT = opts.title ? 40 : 22, padB = 30;
    const sp = 30, H = padT + sp * 5 + padB;
    const usable = W - padL - padR;
    const pos = []; for (let i = 0; i <= fretMax; i++) pos.push(1 - Math.pow(2, -i / 12));
    const lo = opts.fretMin > 1 ? opts.fretMin - 1 : 0;          // vista ampliada: solo desde el traste fretMin
    const total = pos[fretMax] - pos[lo];
    const fx = f => padL + ((pos[f] - pos[lo]) / total) * usable;
    const mid = f => f === 0 ? padL - 22 : (fx(f - 1) + fx(f)) / 2;
    const sy = s => padT + (5 - s) * sp;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'neck', role: 'img', 'aria-label': 'Mástil de guitarra' });
    glowDefs(svg);
    if (opts.title) svg.appendChild(el('text', { x: W / 2, y: 20, class: 'ntitle', 'text-anchor': 'middle', fill: opts.titleColor || '#ff4f86' }, opts.title));
    svg.appendChild(el('rect', { x: padL, y: padT - 8, width: usable, height: sp * 5 + 16, rx: 3, class: 'neck-wood' }));
    INLAYS.concat([12]).forEach(f => {
      if (f > fretMax || f <= lo) return;
      if (f === 12) { svg.appendChild(el('circle', { cx: mid(f), cy: padT + sp * 1.5, r: 5, class: 'inlay' })); svg.appendChild(el('circle', { cx: mid(f), cy: padT + sp * 3.5, r: 5, class: 'inlay' })); }
      else svg.appendChild(el('circle', { cx: mid(f), cy: padT + sp * 2.5, r: 5, class: 'inlay' }));
    });
    for (let f = lo; f <= fretMax; f++) svg.appendChild(el('line', { x1: fx(f), x2: fx(f), y1: padT - 4, y2: padT + sp * 5 + 4, class: f === 0 ? 'nut' : 'fret' }));
    for (let s = 0; s < 6; s++) svg.appendChild(el('line', { x1: padL - 4, x2: W - padR, y1: sy(s), y2: sy(s), class: 'string', 'stroke-width': 0.7 + (5 - s) * 0.32 }));
    for (let f = lo === 0 ? 0 : lo + 1; f <= fretMax; f++) if (fretMax <= 15 || lo > 0 || [0, 3, 5, 7, 9, 12, 15, 17, 19, 21].includes(f))
      svg.appendChild(el('text', { x: mid(f), y: H - 8, class: 'fretnum', 'text-anchor': 'middle' }, f));
    T.TUNING_NAMES.forEach((n, s) => svg.appendChild(el('text', { x: 12, y: sy(s) + 4, class: 'strname', 'text-anchor': 'middle' }, n)));

    (opts.lines || []).forEach(l => {
      for (let i = 0; i < l.length - 1; i++) {
        const q = { x1: mid(l[i].f), y1: sy(l[i].s), x2: mid(l[i + 1].f), y2: sy(l[i + 1].s) };
        svg.appendChild(el('line', Object.assign({ class: 'link linkdraw', pathLength: 1, style: `stroke-dasharray:1;animation-delay:${Math.min(i, 40) * 45}ms` }, q)));
        svg.appendChild(el('line', Object.assign({ class: 'linkflow', stroke: '#8be9ff', 'stroke-width': 2.6, style: `animation-delay:${(i % 7) * -160}ms` }, q)));
      }
    });
    if (opts.barre && opts.barre.f > lo && opts.barre.f <= fretMax) { const b = opts.barre, bx = mid(b.f);   // cejilla: barra redondeada sobre las cuerdas que cubre
      svg.appendChild(el('rect', { x: bx - 11, y: sy(b.s2) - 15, width: 22, height: sy(b.s1) - sy(b.s2) + 30, rx: 11, class: 'barre', style: 'fill:rgba(103,232,249,.28);stroke:#67e8f9;stroke-width:1.6px' }));
      svg.appendChild(el('text', { x: bx, y: sy(b.s2) - 20, 'text-anchor': 'middle', class: 'dotlabel', fill: '#67e8f9', 'font-size': 11 }, 'cejilla')); }
    (opts.muted || []).forEach(sx => { if (lo === 0) svg.appendChild(el('text', { x: padL - 22, y: sy(sx) + 5, 'text-anchor': 'middle', class: 'dotlabel', fill: '#ff6b81', 'font-size': 15 }, '×')); });
    (opts.notes || []).forEach(n => {
      if (n.f > fretMax || (lo > 0 && n.f <= lo)) return;
      const g = el('g', { class: 'dot' + (n.dim ? ' dim' : ''), tabindex: 0, 'data-s': n.s, 'data-f': n.f, 'data-midi': T.TUNING[n.s] + n.f });
      const c = n.color || COLORS.other, x = mid(n.f), y = sy(n.s);
      if (n.ring) g.appendChild(el('circle', { cx: x, cy: y, r: 16, fill: 'none', stroke: c, 'stroke-opacity': 0.35, 'stroke-width': 1.5 }));
      if (n.sq) {   // tónica relativa (mayor↔menor): cuadrado redondeado turquesa, como en los diagramas de referencia
        g.appendChild(el('rect', { x: x - 12, y: y - 12, width: 24, height: 24, rx: 7, fill: '#2dd4bf', stroke: '#99f6e4', 'stroke-width': 1.2 }));
        if (n.label != null) g.appendChild(el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'dotlabel', fill: '#04121a' }, n.label));
      } else {
        g.appendChild(el('circle', { cx: x, cy: y, r: 11.5, fill: hollow ? '#030409' : c, stroke: c, 'stroke-width': hollow ? (n.ring ? 3 : 2.2) : 1.4 }));
        if (n.label != null) g.appendChild(el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'dotlabel', fill: hollow ? c : '#0c0f16' }, n.label));
      }
      if (opts.onNote) { g.addEventListener('click', () => opts.onNote(n, svg)); g.style.cursor = 'pointer'; }
      svg.appendChild(g);
    });

    svg.flash = function (s, f, o) {
      o = o || {}; if (f > fretMax || (lo > 0 && f <= lo)) return;
      flashEl(svg, mid(f), sy(s), o.color || '#fff', o.hold || 700, o.label);
    };
    container.innerHTML = ''; container.appendChild(svg);
    return svg;
  }

  /** Destello (anillo que se expande + núcleo brillante) — el mismo que usa el mástil */
  function flashEl(svg, x, y, c, hold, label) {
    const g = el('g', { class: 'flash', style: `--hold:${hold}ms` });
    g.appendChild(el('circle', { cx: x, cy: y, r: 13, fill: 'none', stroke: c, 'stroke-width': 2.4, class: 'fl-ring' }));
    g.appendChild(el('circle', { cx: x, cy: y, r: 13, fill: c, class: 'fl-core', filter: 'url(#gshGlow)' }));
    if (label) g.appendChild(el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'dotlabel fl-txt', fill: '#050608' }, label));
    svg.appendChild(g);
    setTimeout(() => g.remove(), hold + 800);
  }

  /**
   * Diagrama de acorde con el mismo lenguaje del mástil: seis cuerdas con su nombre, trastes numerados,
   * anillos huecos de color con la letra de la nota (sistema americano C D E F G A B) y halo en la raíz.
   * opts.label: 'nota' (letras) · 'int' (intervalos) · 'none'
   */
  function chordBox(v, opts = {}) {
    const label = opts.label || 'nota';
    const hasOpen = v.strings.some(s => v.frets[s] === 0);
    const startF = hasOpen ? 1 : Math.max(1, v.minF);
    const endF = Math.max(startF + 3, v.maxF);
    const cols = endF - startF + 1;
    let barre = null;
    { const fr = v.strings.map(i => v.frets[i]).filter(f => f > 0), lo0 = fr.length ? Math.min(...fr) : 0, at = v.strings.filter(i => v.frets[i] === lo0);
      if (lo0 > 0 && v.strings.every(i => v.frets[i] > 0) && at.length >= 2 && Math.max(...at) - Math.min(...at) >= 2) barre = { f: lo0, s1: Math.min(...at), s2: Math.max(...at) }; }
    const lab = 24, openW = 34, cw = 38, rh = 28, padT = barre ? 26 : 16, padB = 28;
    const gx = lab + (hasOpen ? openW : 10), gw = cols * cw;
    const W = gx + gw + 10, H = padT + rh * 5 + padB + 10;
    const sy = s => padT + (5 - s) * rh;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cbox', role: 'img', 'aria-label': 'Diagrama de acorde' });
    glowDefs(svg);
    svg.appendChild(el('rect', { x: hasOpen ? lab + 4 : gx, y: padT - 9, width: gx + gw - (hasOpen ? lab + 4 : gx), height: rh * 5 + 18, rx: 3, class: 'neck-wood' }));
    [3, 5, 7, 9, 12, 15, 17].forEach(f => {
      if (f < startF || f > endF) return;
      const x = gx + (f - startF) * cw + cw / 2;
      if (f === 12) { svg.appendChild(el('circle', { cx: x, cy: padT + rh * 1.5, r: 4, class: 'inlay' })); svg.appendChild(el('circle', { cx: x, cy: padT + rh * 3.5, r: 4, class: 'inlay' })); }
      else svg.appendChild(el('circle', { cx: x, cy: padT + rh * 2.5, r: 4, class: 'inlay' }));
    });
    for (let c = 0; c <= cols; c++) svg.appendChild(el('line', { x1: gx + c * cw, x2: gx + c * cw, y1: padT - 5, y2: padT + rh * 5 + 5, class: c === 0 && (hasOpen || startF === 1) ? 'nut' : 'fret' }));
    for (let s = 0; s < 6; s++) svg.appendChild(el('line', { x1: hasOpen ? lab + 4 : gx, x2: gx + gw, y1: sy(s), y2: sy(s), class: 'string', 'stroke-width': 0.7 + (5 - s) * 0.32 }));
    T.TUNING_NAMES.forEach((n, s) => {
      const used = v.strings.includes(s);
      svg.appendChild(el('text', { x: 10, y: sy(s) + 4, class: 'strname', 'text-anchor': 'middle', 'fill-opacity': used ? 1 : 0.35 }, n));
      if (!used) svg.appendChild(el('text', { x: gx - (hasOpen ? 17 : 6), y: sy(s) + 4, class: 'cmutex', 'text-anchor': 'middle' }, '×'));
    });
    if (hasOpen) svg.appendChild(el('text', { x: gx - 17, y: H - 9, class: 'fretnum', 'text-anchor': 'middle' }, '0'));
    for (let c = 0; c < cols; c++) svg.appendChild(el('text', { x: gx + c * cw + cw / 2, y: H - 9, class: 'fretnum', 'text-anchor': 'middle' }, startF + c));
    if (barre) {
      const bx = gx + (barre.f - startF) * cw + cw / 2;
      svg.appendChild(el('rect', { x: bx - 11, y: sy(barre.s2) - 15, width: 22, height: sy(barre.s1) - sy(barre.s2) + 30, rx: 11, class: 'barre', style: 'fill:rgba(103,232,249,.28);stroke:#67e8f9;stroke-width:1.6' }));
      svg.appendChild(el('text', { x: bx, y: sy(barre.s2) - 19, class: 'dotlabel', 'text-anchor': 'middle', fill: '#67e8f9', 'font-size': 9.5 }, 'cejilla'));
    }
    v.strings.forEach((s, i) => {
      const f = v.frets[s], d = v.degs[i], col = degColor(d), root = d === '1';
      const cx = f === 0 ? gx - 17 : gx + (f - startF) * cw + cw / 2, cy = sy(s);
      const txt = label === 'nota' ? T.fmt(v.notes[i]) : label === 'int' ? (root ? 'R' : pretty(d)) : '';
      const g = el('g', { class: 'cdot', 'data-i': i, 'data-x': cx, 'data-y': cy, 'data-c': col, 'data-l': txt, style: `--c:${col};--k:${i}` });
      g.appendChild(el('title', {}, `${pretty(d === '1' ? 'R' : d)} · ${T.fmt(v.notes[i])}`));
      if (root) g.appendChild(el('circle', { cx, cy, r: 16, fill: 'none', stroke: col, 'stroke-opacity': 0.35, 'stroke-width': 1.5, class: 'chalo' }));
      g.appendChild(el('circle', { cx, cy, r: 11.5, fill: '#030409', stroke: col, 'stroke-width': root ? 3 : 2.2 }));
      if (txt) g.appendChild(el('text', { x: cx, y: cy + (txt.length > 1 ? 3.6 : 4), 'text-anchor': 'middle', class: 'dotlabel', fill: col, 'font-size': txt.length > 1 ? 9 : 11 }, txt));
      svg.appendChild(g);
    });
    return svg;
  }

  /** Ilumina las notas de un diagrama de acorde en orden (grave → agudo), igual que el mástil */
  function lightBox(svg, stepMs, holdMs) {
    const hold = holdMs || 800;
    [...svg.querySelectorAll('.cdot')].sort((a, b) => +a.dataset.i - +b.dataset.i).forEach((d, i) => setTimeout(() => {
      d.classList.remove('lit'); void d.getBoundingClientRect(); d.style.setProperty('--hold', hold + 'ms'); d.classList.add('lit');
      flashEl(svg, +d.dataset.x, +d.dataset.y, d.dataset.c, hold, d.dataset.l);
      setTimeout(() => d.classList.remove('lit'), hold + 50);
    }, i * stepMs));
  }

  G.Fret = { neck, chordBox, lightBox, degColor, COLORS };
})(window.GSH = window.GSH || {});
