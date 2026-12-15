/* Guitar Sound Hack · Círculo de quintas y mapa de acordes (resoluciones, campo armónico, cercanos) */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
  const $ = (s, r) => (r || document).querySelector(s);

  const RINGS = [
    { id: 'maj', chord: 'maj', name: 'Mayor', color: '#ff5c8a', align: 0, on: true, sfx: '' },
    { id: 'min', chord: 'm', name: 'Menor', color: '#3fd0ff', align: 9, on: true, sfx: 'm' },
    { id: 'dom', chord: '7', name: 'Dominante 7', color: '#ffa94d', align: 0, on: true, sfx: '7' },
    { id: 'dim', chord: 'dim7', name: 'Disminuido °7', color: '#b388ff', align: 11, on: true, sfx: '°' },
    { id: 'aug', chord: 'aug', name: 'Aumentado +', color: '#6be675', align: 7, on: false, sfx: '+' },
    { id: 'sus', chord: 'sus4', name: 'Suspendido sus4', color: '#ffd54a', align: 0, on: false, sfx: 'sus' }
  ];
  const RING_BY_ID = {}; RINGS.forEach(r => RING_BY_ID[r.id] = r);

  const KIND = {
    dom: { c: '#ff5c8a', n: 'Resolución fuerte' },
    plagal: { c: '#ffa94d', n: 'Movimiento plagal / subdominante' },
    rel: { c: '#3fd0ff', n: 'Relativo / paralelo' },
    dec: { c: '#6be675', n: 'Cadencia rota' },
    sub: { c: '#b388ff', n: 'Sustitución' },
    pass: { c: '#ffd54a', n: 'Acorde de paso' },
    sym: { c: '#8a93a8', n: 'Mismo acorde / simetría' }
  };

  const st = {
    names: 'mix', mode: 'diatonic', sel: { ring: 'maj', pc: 0 }, prog: [],
    tonic: 'C', scale: 'major', sevenths: false, allLinks: true,
    vb: { x: 0, y: 0, w: 1000, h: 1000 }, nodes: [], byKey: {}, rings: {}
  };
  RINGS.forEach(r => st.rings[r.id] = r.on);

  const pcName = pc => (st.names === 'sharp' ? T.NAMES_SHARP : st.names === 'flat' ? T.NAMES_FLAT : T.NAMES_MIX)[pc];
  const keyOf = (ring, pc) => ring + ':' + pc;

  function layout() {
    st.nodes = []; st.byKey = {};
    const vis = RINGS.filter(r => st.rings[r.id]);
    const step = vis.length > 1 ? Math.min(72, (430 - 70) / (vis.length - 1)) : 0;
    vis.forEach((ring, k) => {
      const R = 430 - k * step;
      for (let i = 0; i < 12; i++) {
        const pc = (i * 7 + ring.align) % 12;
        const a = (-90 + i * 30) * Math.PI / 180;
        const n = { ring: ring.id, pc, pos: i, x: 500 + R * Math.cos(a), y: 500 + R * Math.sin(a), root: pcName(pc) };
        n.label = ring.id === 'sus' ? n.root + 'sus' : n.root + ring.sfx;
        st.nodes.push(n); st.byKey[keyOf(ring.id, pc)] = n;
      }
    });
  }

  /* ----- reglas de resolución (aritmética de clases de nota) ----- */
  function edgesFrom(n) {
    const X = n.pc, m = k => (X + k) % 12, out = [];
    const add = (ring, pc, kind, text) => out.push({ from: n, ring, pc, kind, text });
    switch (n.ring) {
      case 'maj':
        add('maj', m(5), 'plagal', 'I → IV · subdominante');
        add('maj', m(7), 'dom', 'I → V · a la dominante');
        add('min', m(9), 'rel', 'I → vi · relativo menor');
        add('min', m(2), 'plagal', 'I → ii · prepara la dominante');
        add('min', m(4), 'plagal', 'I → iii · tónica débil');
        add('dom', X, 'pass', 'I → I7 · se vuelve dominante de IV');
        add('dim', m(1), 'pass', 'I → ♯i°7 · de paso hacia ii');
        break;
      case 'min':
        add('dom', m(5), 'dom', 'ii → V7 · prepara la resolución');
        add('maj', m(3), 'rel', 'Relativo mayor');
        add('maj', X, 'rel', 'Paralelo mayor (mismo nombre)');
        add('dom', m(7), 'dom', 'i → V7 · dominante de la menor armónica');
        add('min', m(5), 'plagal', 'i → iv · subdominante menor');
        add('maj', m(8), 'sub', 'i → ♭VI · intercambio modal');
        break;
      case 'dom':
        add('maj', m(5), 'dom', 'V7 → I · resolución perfecta (5ª abajo)');
        add('min', m(5), 'dom', 'V7 → i · resolución a menor');
        add('min', m(2), 'dec', 'V7 → vi · cadencia rota (engaño)');
        add('dom', m(6), 'sub', 'Sustitución tritonal (comparten el tritono)');
        add('dim', m(4), 'sym', '7♭9 sin fundamental = °7 sobre la 3ª');
        break;
      case 'dim':
        add('maj', m(1), 'dom', '°7 → semitono arriba (mayor)');
        add('min', m(1), 'dom', '°7 → semitono arriba (menor)');
        [3, 6, 9].forEach(k => add('dim', m(k), 'sym', 'Es el mismo acorde con otro nombre'));
        add('dom', m(8), 'sub', '≈ 7♭9 sin fundamental');
        break;
      case 'aug':
        add('maj', m(5), 'dom', 'V+ → I · la 5ª aumentada sube');
        add('min', m(5), 'dom', 'V+ → i');
        add('maj', X, 'pass', '+ → mayor · la 5ª aumentada baja');
        [4, 8].forEach(k => add('aug', m(k), 'sym', 'Simétrico: mismo acorde, otro nombre'));
        break;
      case 'sus':
        add('maj', X, 'dom', 'sus4 → mayor · la 4ª resuelve a la 3ª');
        add('min', X, 'dom', 'sus4 → menor');
        add('dom', X, 'pass', 'sus4 → 7');
        break;
    }
    return out.filter(e => st.byKey[keyOf(e.ring, e.pc)]).map(e => { e.to = st.byKey[keyOf(e.ring, e.pc)]; return e; });
  }
  function allEdges() { return st.nodes.flatMap(edgesFrom); }

  /* ----- vecinos: tríadas que comparten 2 notas ----- */
  const triPcs = (ring, pc) => ring === 'maj' ? [pc, (pc + 4) % 12, (pc + 7) % 12] : [pc, (pc + 3) % 12, (pc + 7) % 12];
  function neighborEdges(n) {
    if (n.ring !== 'maj' && n.ring !== 'min') return [];
    const a = triPcs(n.ring, n.pc), out = [];
    st.nodes.filter(o => (o.ring === 'maj' || o.ring === 'min') && o !== n).forEach(o => {
      const b = triPcs(o.ring, o.pc), shared = a.filter(p => b.includes(p)).length;
      if (shared === 2) {
        let rel = '';
        if (n.ring === 'maj') rel = o.ring === 'min' ? (o.pc === n.pc ? 'P · Paralelo' : (o.pc === (n.pc + 9) % 12 ? 'R · Relativo' : 'L · Cambio de sensible')) : '';
        else rel = o.ring === 'maj' ? (o.pc === n.pc ? 'P · Paralelo' : (o.pc === (n.pc + 3) % 12 ? 'R · Relativo' : 'L · Cambio de sensible')) : '';
        out.push({ from: n, to: o, kind: 'rel', text: rel + ' · comparten ' + a.filter(p => b.includes(p)).map(pcName).join(' y ') });
      }
    });
    return out;
  }

  /* ----- campo armónico ----- */
  function diatonicMap() {
    const d = T.diatonic(st.tonic, st.scale); if (!d) return [];
    const res = [];
    d.forEach(c => {
      const q = st.sevenths ? c.sev : c.tri;
      const ringOf = { maj: 'maj', maj7: 'maj', m: 'min', m7: 'min', '7': 'dom', dim: 'dim', dim7: 'dim', m7b5: 'dim', aug: 'aug', mmaj7: 'min', maj7s5: 'aug', aug7: 'aug' }[q];
      const pc = T.pcOf(c.root);
      const n = st.byKey[keyOf(ringOf, pc)];
      if (n) res.push({ node: n, roman: c.roman, chord: c, q });
    });
    return res;
  }
  const FUNC = { 1: 'T', 3: 'T', 6: 'T', 2: 'S', 4: 'S', 5: 'D', 7: 'D' };
  const FUNC_COL = { T: '#3fd0ff', S: '#ffa94d', D: '#ff5c8a' };

  /* ----- dibujo ----- */
  let svg, gEdges, gNodes, panel, innerOf = new Map();

  function curve(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const x1 = a.x + ux * 22, y1 = a.y + uy * 22, x2 = b.x - ux * 25, y2 = b.y - uy * 25;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const cx = mx + (500 - mx) * 0.22, cy = my + (500 - my) * 0.22;
    return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }

  /* ----- flechas vivas: crecen desde el acorde, viajan hasta el destino y el destino reacciona ----- */
  function arrive(node, color) {
    const inner = innerOf.get(node); if (!inner) return;
    inner.classList.remove('arrive'); void inner.getBoundingClientRect(); inner.classList.add('arrive');
    const r = el('circle', { r: 20, fill: 'none', stroke: color, 'stroke-width': 2.5, class: 'ripple' });
    inner.appendChild(r); setTimeout(() => { r.remove(); inner.classList.remove('arrive'); }, 900);
  }
  function stopAnim() { cancelAnimationFrame(st.raf); st.raf = 0; }
  function startAnim(list) {
    stopAnim();
    if (!list.length) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    list.forEach((it, i) => { it.L = it.p.getTotalLength(); it.delay = 140 + i * 120; it.dur = 650 + Math.min(500, it.L * 0.9); it.done = false;
      it.p.style.strokeDasharray = it.L; it.p.style.strokeDashoffset = reduce ? 0 : it.L; });
    const place = (p, pt, op, k) => { p.setAttribute('cx', pt.x); p.setAttribute('cy', pt.y); p.setAttribute('opacity', op); };
    const frame = now => {
      st.raf = requestAnimationFrame(frame);
      if (!svg.getClientRects().length) return;
      list.forEach(it => {
        const t = reduce ? 1 : (now - t0 - it.delay) / it.dur;
        if (t < 0) return;
        const e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(Math.PI * t) * 0.02;     // arranque rápido, frenada suave
        const len = it.L * Math.min(1, e);
        it.p.style.strokeDashoffset = it.L - len;
        if (it.head) {
          const a = it.p.getPointAtLength(Math.max(0, len - 0.5)), b = it.p.getPointAtLength(Math.min(it.L, len + 0.5));
          const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          it.head.setAttribute('transform', `translate(${b.x.toFixed(1)},${b.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
          it.head.setAttribute('opacity', Math.min(1, t * 8));
        }
        if (t >= 1 && !it.done) { it.done = true; arrive(it.e.to, KIND[it.e.kind].c); }
        if (t >= 1 && it.part) {                       // pulso de energía que recorre la flecha una y otra vez
          const ph = (((now - t0 - it.delay - it.dur) / 2300) + it.idx * 0.21) % 1, pt = it.p.getPointAtLength(it.L * ph);
          place(it.part, pt, Math.sin(Math.PI * ph) * 0.95);
        }
      });
    };
    st.raf = requestAnimationFrame(frame);
  }

  function currentNode() {
    let n = st.byKey[keyOf(st.sel.ring, st.sel.pc)];
    if (!n) { n = st.byKey[keyOf('maj', st.sel.pc)] || st.nodes[0]; st.sel = { ring: n.ring, pc: n.pc }; }
    return n;
  }

  function draw() {
    if (st.mode === 'web3d') { stopAnim(); return; }
    layout();
    const sel = currentNode();
    gEdges.innerHTML = ''; gNodes.innerHTML = '';
    let edges = [], hi = new Map();     // hi: node -> {color, tag}
    let diat = [];
    if (st.mode === 'resol') {
      edges = edgesFrom(sel);
      edges.forEach(e => hi.set(e.to, { color: KIND[e.kind].c }));
    } else if (st.mode === 'neighbors') {
      const base = (sel.ring === 'maj' || sel.ring === 'min') ? sel : st.byKey[keyOf('maj', sel.pc)];
      if (st.allLinks) {
        const seen = new Set();
        st.nodes.filter(o => o.ring === 'maj' || o.ring === 'min').forEach(o => neighborEdges(o).forEach(e => {
          const k = [keyOf(e.from.ring, e.from.pc), keyOf(e.to.ring, e.to.pc)].sort().join('|');
          if (!seen.has(k)) { seen.add(k); e.thin = e.from !== base && e.to !== base; edges.push(e); }
        }));
      } else edges = neighborEdges(base);
      edges.forEach(e => { if (e.from === base) hi.set(e.to, { color: KIND.rel.c }); if (e.to === base) hi.set(e.from, { color: KIND.rel.c }); });
    } else {
      diat = diatonicMap();
      diat.forEach(d => hi.set(d.node, { color: FUNC_COL[FUNC[d.chord.degree]], tag: d.roman }));
      const set = new Set(diat.map(d => d.node));
      edges = allEdges().filter(e => set.has(e.from) && set.has(e.to) && (e.kind === 'dom' || e.kind === 'plagal' || e.kind === 'dec'));
    }
    // defs / flechas
    let defs = svg.querySelector('defs'); if (defs) defs.remove();
    defs = el('defs', {});
    const gf = el('filter', { id: 'glow', x: '-60%', y: '-60%', width: '220%', height: '220%' });
    gf.appendChild(el('feGaussianBlur', { stdDeviation: 3.5, result: 'b' }));
    const gm = el('feMerge', {}); gm.appendChild(el('feMergeNode', { in: 'b' })); gm.appendChild(el('feMergeNode', { in: 'SourceGraphic' })); gf.appendChild(gm); defs.appendChild(gf);
    svg.insertBefore(defs, svg.firstChild);

    // anillos de guía
    const vis = RINGS.filter(r => st.rings[r.id]);
    const step = vis.length > 1 ? Math.min(72, 360 / (vis.length - 1)) : 0;
    vis.forEach((r, k) => gEdges.appendChild(el('circle', { cx: 500, cy: 500, r: 430 - k * step, class: 'ringline', stroke: r.color })));
    gEdges.appendChild(el('text', { x: 500, y: 506, class: 'plus', 'text-anchor': 'middle' }, '+'));

    const anim = [];
    edges.forEach((e, idx) => {
      const k = KIND[e.kind], sym = e.kind === 'sym';
      const p = el('path', { d: curve(e.from, e.to), class: 'edge' + (e.thin ? ' thin' : '') + (sym ? ' sym' : ''), stroke: k.c });
      p.appendChild(el('title', {}, e.text));
      gEdges.appendChild(p);
      if (e.thin || sym) return;
      const head = st.mode === 'neighbors' ? null : el('path', { d: 'M-13,-6.5 L0,0 L-13,6.5 Q-9,0 -13,-6.5 Z', fill: k.c, class: 'ahead', opacity: 0 });
      if (head) gEdges.appendChild(head);
      const part = el('circle', { r: 3.4, fill: '#fff', class: 'part', opacity: 0, style: `color:${k.c}` });
      gEdges.appendChild(part);
      anim.push({ p, head, part, e, idx });
    });
    startAnim(anim);

    innerOf = new Map();
    st.nodes.forEach(n => {
      const ring = RING_BY_ID[n.ring];
      const h = hi.get(n), isSel = n === sel;
      const dimmed = (st.mode === 'resol' || !st.allLinks) && !isSel && !h, soft = !dimmed && st.mode === 'diatonic' && !isSel && !h;
      const g = el('g', { class: 'cnode' + (isSel ? ' sel' : '') + (dimmed ? ' faded' : '') + (soft ? ' soft' : '') + (h ? ' hi' : ''), transform: `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`, tabindex: 0, role: 'button', 'aria-label': T.fmt(n.label) });
      const inner = el('g', { class: 'ninner', style: `--d:${n.pos * 16 + RINGS.findIndex(r => r.id === n.ring) * 70}ms` });
      if (isSel || h) inner.setAttribute('filter', 'url(#glow)');
      if (isSel) inner.appendChild(el('circle', { r: 20, fill: 'none', stroke: ring.color, 'stroke-width': 2, class: 'emit' }));
      inner.appendChild(el('circle', { r: 20, fill: isSel ? ring.color : '#0e1220', stroke: h ? h.color : ring.color, 'stroke-width': isSel ? 3 : h ? 3.2 : 1.6 }));
      inner.appendChild(el('text', { y: 4.5, 'text-anchor': 'middle', class: 'nlabel', fill: isSel ? '#0b0e17' : '#e9edf7', 'font-size': n.label.length > 3 ? 10.5 : 13 }, T.fmt(n.label)));
      if (h && h.tag) inner.appendChild(el('text', { y: -25, 'text-anchor': 'middle', class: 'ntag', fill: h.color }, h.tag));
      g.appendChild(inner); innerOf.set(n, inner);
      g.addEventListener('click', () => { if (moved) return; choose(n); });
      g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(n); } });
      gNodes.appendChild(g);
    });
    drawPanel(sel, edges, diat);
  }

  function chordOf(n) { const r = RING_BY_ID[n.ring]; return { root: n.root, id: r.chord }; }
  function midisFor(root, id) {
    return G.View.midis(root, id);
  }
  function playNode(n) { const c = chordOf(n); A.strum(midisFor(c.root, c.id)); setTimeout(() => { const bx = $('#pbox svg', panel); if (bx) G.Fret.lightBox(bx, 65, 1100); }, 60); }
  function choose(n) {
    if (st.mode === 'diatonic' && !diatonicMap().some(d => d.node === n)) {
      // acorde fuera de la tonalidad: la tonalidad pasa a ser la que lo contiene
      //  mayor → su escala mayor · menor → menor natural · dominante 7 (V7) → tonalidad 5ª abajo ·
      //  disminuido (vii°) → tonalidad un semitono arriba · sus4 → resuelve a su mayor · aumentado → menor armónica (III+)
      const pc = n.pc, R = {
        maj: [pc, 'major'], min: [pc, 'aeolian'], dom: [(pc + 5) % 12, 'major'], dim: [(pc + 1) % 12, 'major'],
        sus: [pc, 'major'], aug: [(pc + 8) % 12, 'harmonic-minor']
      }[n.ring];
      if (R) {
        st.tonic = pcName(R[0]); st.scale = R[1];
        const a = $('#c-tonic'), b = $('#c-scale'); if (a) a.value = st.tonic; if (b) b.value = st.scale;
      }
    }
    st.sel = { ring: n.ring, pc: n.pc };
    playNode(n);
    draw();
  }

  function drawPanel(sel, edges, diat) {
    const c = chordOf(sel), ch = T.CHORDS[c.id];
    const notes = T.chordNotes(c.root, c.id);
    const incoming = st.mode === 'resol' ? allEdges().filter(e => e.to === sel && e.kind !== 'sym') : [];
    let h = `<h3 class="pname">${T.chordName(c.root, c.id)}</h3><div class="psub">${ch.name}</div>`;
    h += `<div class="pnotes">${notes.map((n, i) => `<span class="chip" style="--c:${G.Fret.degColor(ch.degs[i])}"><b>${T.fmt(n)}</b><i>${ch.degs[i].replace('b', '♭').replace('#', '♯')}</i></span>`).join('')}</div>`;
    h += `<div class="prow"><button class="btn" data-a="play">▶ Acorde</button><button class="btn" data-a="arp">▶ Arpegio</button><button class="btn ghost" data-a="add">＋ Secuencia</button><button class="btn ghost" data-a="open">Ver formas ›</button></div>`;
    const v = T.bestVoicing(c.root, c.id);
    h += `<div class="pbox" id="pbox"></div>`;

    if (st.mode === 'diatonic') {
      const dd = T.diatonic(st.tonic, st.scale);
      const maj = T.spell(st.tonic, st.scale.startsWith('major') ? '1' : 'b3');
      const keyNotes = T.scaleNotes(st.scale === 'major' ? st.tonic : maj, 'major');
      const acc = keyNotes.filter(n => /[#b]/.test(n));
      const sh = acc.filter(n => n.includes('#')).length, fl = acc.filter(n => n.includes('b')).length;
      h += `<div class="pnote"><b>Armadura:</b> ${acc.length ? acc.length + (sh ? '♯' : '♭') + ' (' + acc.map(T.fmt).join(' ') + ')' : 'sin alteraciones'} · escala: ${T.scaleNotes(st.tonic, st.scale).map(T.fmt).join(' ')}</div>`;
      h += `<div class="plist"><h4>Acordes del campo armónico</h4>`;
      diat.forEach(d => {
        const id = st.sevenths ? d.q : d.chord.tri;
        h += `<button class="li" data-pc="${d.node.pc}" data-ring="${d.node.ring}"><span class="fn" style="background:${FUNC_COL[FUNC[d.chord.degree]]}">${d.roman}</span>${T.chordName(d.chord.root, id)}<em>${{ T: 'Tónica', S: 'Subdominante', D: 'Dominante' }[FUNC[d.chord.degree]]}</em></button>`;
      });
      h += `</div>`;
    } else if (st.mode === 'neighbors') {
      h += `<div class="plist"><h4>Acordes cercanos · comparten 2 de 3 notas</h4>`;
      neighborEdges((sel.ring === 'maj' || sel.ring === 'min') ? sel : st.byKey[keyOf('maj', sel.pc)] || sel).forEach(e => {
        h += `<button class="li" data-pc="${e.to.pc}" data-ring="${e.to.ring}"><span class="dot" style="background:${KIND.rel.c}"></span>${T.fmt(e.to.label)}<em>${e.text}</em></button>`;
      });
      h += `</div>`;
    } else {
      h += `<div class="plist"><h4>Se resuelve a →</h4>`;
      if (!edges.length) h += `<p class="muted">Activa más anillos para ver destinos.</p>`;
      edges.forEach(e => h += `<button class="li" data-pc="${e.to.pc}" data-ring="${e.to.ring}"><span class="dot" style="background:${KIND[e.kind].c}"></span>${T.fmt(e.to.label)}<em>${e.text}</em></button>`);
      h += `</div>`;
      if (incoming.length) {
        h += `<div class="plist"><h4>← Llega desde</h4>`;
        incoming.slice(0, 8).forEach(e => h += `<button class="li" data-pc="${e.from.pc}" data-ring="${e.from.ring}"><span class="dot" style="background:${KIND[e.kind].c}"></span>${T.fmt(e.from.label)}<em>${e.text}</em></button>`);
        h += `</div>`;
      }
    }
    h += `<div class="plist"><h4>Tu secuencia</h4><div class="seq">${st.prog.length ? st.prog.map((p, i) => `<span class="seqchip" id="sq${i}">${T.chordName(p.root, p.id)}</span>`).join('<i>→</i>') : '<span class="muted">Pulsa “＋ Secuencia” para ir armando una progresión.</span>'}</div>
      <div class="prow"><button class="btn" data-a="pplay" ${st.prog.length ? '' : 'disabled'}>▶ Reproducir</button><button class="btn ghost" data-a="pclear" ${st.prog.length ? '' : 'disabled'}>Borrar</button></div></div>`;
    panel.innerHTML = h;
    $('#pbox', panel).appendChild(G.View.diagram(c.root, c.id, { label: 'nota' }));
    panel.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.pc != null) { const n = st.byKey[keyOf(b.dataset.ring, +b.dataset.pc)]; if (n) choose(n); return; }
      const a = b.dataset.a;
      if (a === 'play') { playNode(sel); const bx = $('#pbox svg', panel); if (bx) G.Fret.lightBox(bx, 70, 1100); }
      if (a === 'arp') { A.seq(midisFor(c.root, c.id), 0.45); const bx = $('#pbox svg', panel); if (bx) G.Fret.lightBox(bx, 450, 800); }
      if (a === 'add') { st.prog.push(c); drawPanel(sel, edges, diat); }
      if (a === 'open' && G.app) G.app.go('chords', { root: c.root, id: c.id });
      if (a === 'pclear') { st.prog = []; A.stop(); drawPanel(sel, edges, diat); }
      if (a === 'pplay') A.progression(st.prog.map(p => midisFor(p.root, p.id)), 1.7, i => {
        panel.querySelectorAll('.seqchip').forEach((e, k) => e.classList.toggle('now', k === i));
      });
    };
  }

  /* ----- zoom y desplazamiento ----- */
  let moved = false;
  function applyVB() { const v = st.vb; svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`); }
  function zoomAt(f, cx, cy) {
    const v = st.vb, nw = Math.min(2000, Math.max(160, v.w * f)), k = nw / v.w;
    v.x = cx - (cx - v.x) * k; v.y = cy - (cy - v.y) * k; v.w = nw; v.h = nw; applyVB();
  }
  function toSvg(ev) {
    const r = svg.getBoundingClientRect(), v = st.vb, s = Math.min(r.width, r.height);
    const ox = (r.width - s) / 2, oy = (r.height - s) / 2;
    return { x: v.x + (ev.clientX - r.left - ox) / s * v.w, y: v.y + (ev.clientY - r.top - oy) / s * v.h, s };
  }
  function attachPanZoom() {
    const pts = new Map(); let last = null, startPinch = 0;
    svg.addEventListener('wheel', ev => { ev.preventDefault(); const p = toSvg(ev); zoomAt(ev.deltaY > 0 ? 1.12 : 0.89, p.x, p.y); }, { passive: false });
    svg.addEventListener('pointerdown', ev => { pts.set(ev.pointerId, ev); moved = false; last = { x: ev.clientX, y: ev.clientY }; if (pts.size === 2) { const [a, b] = [...pts.values()]; startPinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
    svg.addEventListener('pointermove', ev => {
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, ev);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (startPinch) { const mid = toSvg({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); zoomAt(startPinch / d, mid.x, mid.y); startPinch = d; moved = true; }
        return;
      }
      const dx = ev.clientX - last.x, dy = ev.clientY - last.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (moved) { const s = toSvg(ev).s, v = st.vb; v.x -= dx / s * v.w; v.y -= dy / s * v.h; applyVB(); last = { x: ev.clientX, y: ev.clientY }; }
    });
    const up = ev => { pts.delete(ev.pointerId); startPinch = 0; setTimeout(() => moved = false, 0); };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); svg.addEventListener('pointerleave', up);
  }

  function applyMode(tb) {
    const is3d = st.mode === 'web3d';
    tb = tb || $('#circ-toolbar');
    tb.querySelectorAll('.only2d').forEach(x => x.hidden = is3d);
    tb.querySelectorAll('.diat').forEach(x => x.hidden = st.mode !== 'diatonic');
    tb.querySelectorAll('.neigh').forEach(x => x.hidden = st.mode !== 'neighbors' && st.mode !== 'diatonic');
    tb.querySelectorAll('#c-mode button').forEach(x => x.classList.toggle('on', x.dataset.m === st.mode));
    svg.style.display = is3d ? 'none' : '';
    $('.zoombtns').hidden = is3d; $('#c-legend').hidden = is3d;
    if (is3d) { stopAnim(); G.Net3D.show($('.stage', $('#tab-circle')), panel); }
    else { G.Net3D.hide(); intro(); draw(); }
  }
  function intro() { svg.classList.add('intro'); clearTimeout(intro.t); intro.t = setTimeout(() => svg.classList.remove('intro'), 1600); }

  function toolbar(tb) {
    const roots = T.ROOTS.map(r => `<option value="${r}">${T.fmt(r)}</option>`).join('');
    const scales = [['major', 'Mayor'], ['aeolian', 'Menor natural'], ['harmonic-minor', 'Menor armónica'], ['melodic-minor', 'Menor melódica'], ['dorian', 'Dórica'], ['mixolydian', 'Mixolidia'], ['lydian', 'Lidia'], ['phrygian', 'Frigia']].map(s => `<option value="${s[0]}">${s[1]}</option>`).join('');
    tb.innerHTML = `
      <div class="seg" id="c-mode">
        <button data-m="diatonic" class="on">Campo armónico</button><button data-m="resol">Resoluciones</button><button data-m="neighbors">Cercanos</button><button data-m="web3d">Red 3D</button>
      </div>
      <label class="ctl diat" hidden>Tonalidad <select id="c-tonic">${roots}</select></label>
      <label class="ctl diat" hidden>Escala <select id="c-scale">${scales}</select></label>
      <label class="ctl diat" hidden><input type="checkbox" id="c-sev"> Séptimas</label>
      <label class="ctl neigh" hidden><input type="checkbox" id="c-all" checked> Ver toda la red</label>
      <label class="ctl only2d">Nombres <select id="c-names"><option value="mix">Mixto</option><option value="sharp">Sostenidos ♯</option><option value="flat">Bemoles ♭</option></select></label>
      <div class="rings only2d" id="c-rings">${RINGS.map(r => `<label class="rchip" style="--c:${r.color}"><input type="checkbox" data-r="${r.id}" ${r.on ? 'checked' : ''}><span>${r.name}</span></label>`).join('')}</div>`;
    tb.addEventListener('change', ev => {
      const t = ev.target;
      if (t.id === 'c-tonic') { st.tonic = t.value; const pc = T.pcOf(t.value); st.sel = { ring: st.scale === 'major' ? 'maj' : 'min', pc }; }
      else if (t.id === 'c-scale') { st.scale = t.value; }
      else if (t.id === 'c-sev') st.sevenths = t.checked;
      else if (t.id === 'c-all') st.allLinks = t.checked;
      else if (t.id === 'c-names') st.names = t.value;
      else if (t.dataset.r) st.rings[t.dataset.r] = t.checked;
      if (st.mode === 'web3d') { G.Net3D.refresh(); return; }
      draw();
    });
    $('#c-mode', tb).addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      st.mode = b.dataset.m;
      tb.querySelectorAll('#c-mode button').forEach(x => x.classList.toggle('on', x === b));
      tb.querySelectorAll('.diat').forEach(x => x.hidden = st.mode !== 'diatonic');
      tb.querySelectorAll('.neigh').forEach(x => x.hidden = st.mode !== 'neighbors' && st.mode !== 'diatonic');
      if (st.mode === 'diatonic') enterDiatonic(tb);
      applyMode(tb);
    });
    document.addEventListener('gsh-view', () => { if (st.mode === 'web3d') G.Net3D.refresh(); else draw(); });
  }
  function enterDiatonic(tb) {
    st.sel = { ring: st.scale === 'major' ? 'maj' : 'min', pc: T.pcOf(st.tonic) };
    if (diatonicMap().length < 7) { ['dim', 'dom'].forEach(id => { st.rings[id] = true; const cb = tb.querySelector('[data-r="' + id + '"]'); if (cb) cb.checked = true; }); }
  }

  function init() {
    const root = $('#tab-circle');
    root.innerHTML = `<div class="toolbar" id="circ-toolbar"></div>
      <div class="circ-layout"><div class="stage"><svg id="circ-svg" aria-label="Círculo de quintas"><g id="gE"></g><g id="gN"></g></svg>
      <div class="zoombtns"><button id="z-in" aria-label="Acercar">＋</button><button id="z-out" aria-label="Alejar">－</button><button id="z-reset" aria-label="Restablecer">⟲</button></div>
      <div class="legend" id="c-legend"></div></div><aside id="circ-panel" class="panel"></aside></div>`;
    svg = $('#circ-svg'); gEdges = $('#gE'); gNodes = $('#gN'); panel = $('#circ-panel');
    toolbar($('#circ-toolbar'));
    $('#c-legend').innerHTML = Object.keys(KIND).map(k => `<span><i style="background:${KIND[k].c}"></i>${KIND[k].n}</span>`).join('');
    attachPanZoom(); applyVB();
    $('#z-in').onclick = () => zoomAt(0.8, st.vb.x + st.vb.w / 2, st.vb.y + st.vb.h / 2);
    $('#z-out').onclick = () => zoomAt(1.25, st.vb.x + st.vb.w / 2, st.vb.y + st.vb.h / 2);
    $('#z-reset').onclick = () => { st.vb = { x: 0, y: 0, w: 1000, h: 1000 }; applyVB(); };
    enterDiatonic($('#circ-toolbar')); applyMode($('#circ-toolbar'));
  }
  G.Circle = { init, pcName,  select(root, ring) { st.sel = { ring: ring || 'maj', pc: T.pcOf(root) }; draw(); } };
})(window.GSH = window.GSH || {});
