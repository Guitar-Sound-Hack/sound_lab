/* Guitar Sound Hack · Mástil: cualquier escala, arpegio o acorde sobre todo el diapasón */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio, F = G.Fret;
  const $ = (s, r) => (r || document).querySelector(s);
  let refreshVcFn = null, vcFind = () => null, vlabFn = () => '';
  const st = { root: 'A', kind: 'scale', scale: 'pent-minor', chord: 'maj', vc: '', label: 'nota', pos: '0', frets: 15, lo: 36, hi: 84, lines: false, cover: 'full', highlight: null };

  let neckSvg = null, lastDots = [], lightTimers = [];
  const clearLights = () => { lightTimers.forEach(clearTimeout); lightTimers = []; };

  const pian = () => G.View && G.View.mode === 'piano';
  const current = () => st.kind === 'scale'
    ? { name: T.SCALES[st.scale].name, degs: T.SCALES[st.scale].degs }
    : { name: T.CHORDS[st.chord].name, degs: T.CHORDS[st.chord].degs };

  /** Todas las notas del patrón en el mástil */
  function collect(max) {
    const { degs } = current();
    const names = T.spellAll(st.root, degs), pcs = names.map(T.pcOf);
    const res = [];
    for (let s = 0; s < 6; s++) for (let f = 0; f <= max; f++) {
      const pc = (T.TUNING[s] + f) % 12, i = pcs.indexOf(pc);
      if (i >= 0) res.push({ s, f, deg: degs[i], name: names[i], idx: i, midi: T.TUNING[s] + f });
    }
    return res;
  }

  /** Posiciones tipo "caja": ventana de ~5 trastes que empieza en cada nota de la cuerda 6 */
  function positions(all, n) {
    const low = all.filter(x => x.s === 0).sort((a, b) => a.f - b.f);
    const starts = []; // primera aparición de cada grado en la cuerda 6 (ciclo de 12 trastes)
    low.forEach(x => { if (x.f <= 12 && !starts.some(y => y.idx === x.idx)) starts.push(x); });
    starts.sort((a, b) => a.f - b.f);
    return starts.map((s0, i) => {
      const a = s0.f === 0 ? 0 : s0.f - 1, b = a + (n > 6 ? 5 : 4);
      const notes = all.filter(x => x.f >= a && x.f <= b || (a === 0 && x.f === 0));
      return { label: 'Pos. ' + (i + 1) + ' · desde ' + T.fmt(s0.name) + ' (traste ' + s0.f + ')', a, b, notes };
    });
  }

  /**
   * Posiciones reales del mástil: se reparten las notas de la escala en orden ascendente, m notas por cuerda
   * (2 en pentatónicas y hexatónicas → las "cajas"; 3 en escalas de 7 notas). Cada posición empieza en una nota distinta de la 6ª cuerda.
   * Numeración de las cajas: Caja 1 = la que arranca en la tónica de la pentatónica MENOR (la del traste 5 para Am), como en los diagramas.
   */
  const BOX0 = { 'pent-minor': 0, 'pent-major': 4 };
  function boxPositions(root, scaleId, degs) {
    const names = T.spellAll(root, degs), pcs = names.map(T.pcOf), n = pcs.length;
    const m = n <= 6 ? 2 : n === 7 ? 3 : n <= 9 ? 2 : 0;
    if (!m) return null;
    const pitches = [];
    for (let p = 40; p <= 40 + 12 * 5; p++) { const i = pcs.indexOf(p % 12); if (i >= 0) pitches.push({ midi: p, idx: i }); }
    const out = [];
    for (let j = 0; j < n; j++) {
      let f0 = (pcs[j] - 4 + 12) % 12; if (f0 === 0) f0 = 12;
      const k = pitches.findIndex(x => x.midi === 40 + f0), notes = [];
      for (let s = 0; s < 6; s++) for (let q = 0; q < m; q++) {
        const x = pitches[k + s * m + q]; if (!x) continue;
        notes.push({ s, f: x.midi - T.TUNING[s], deg: degs[x.idx], name: names[x.idx], idx: x.idx, midi: x.midi });
      }
      const fr = notes.map(x => x.f);
      const num = scaleId in BOX0 ? ((j - BOX0[scaleId]) % 5 + 5) % 5 + 1 : null;
      out.push({ j, f0, num, a: Math.min(...fr), b: Math.max(...fr), notes });
    }
    out.sort((x, y) => num2(x, y));
    out.forEach((p, i) => { p.label = p.num ? `Caja ${p.num} · ${T.fmt(names[p.j])} en la 6ª cuerda (traste ${p.f0})` : `Pos. ${i + 1} · desde ${T.fmt(names[p.j])} (traste ${p.f0})`; });
    return out;
  }
  const num2 = (x, y) => (x.num && y.num) ? x.num - y.num : x.f0 - y.f0;
  const MINORS = [['F', 'Ab'], ['F#', 'A'], ['G', 'Bb'], ['G#', 'B'], ['A', 'C'], ['Bb', 'Db'], ['B', 'D'], ['C', 'Eb'], ['C#', 'E'], ['D', 'F'], ['Eb', 'Gb'], ['E', 'G']];

  function init() {
    const root = $('#tab-neck');
    const sg = T.SCALE_GROUPS.map(g => `<optgroup label="${g[0]}">${g[1].map(s => `<option value="${s[0]}">${s[1]}</option>`).join('')}</optgroup>`).join('');
    const cg = T.CHORD_GROUPS.map(g => `<optgroup label="${g[0]}">${g[1].map(c => `<option value="${c[0]}">${c[2]}</option>`).join('')}</optgroup>`).join('');
    root.innerHTML = `<div class="toolbar">
      <label class="ctl">Raíz <select id="s-root">${T.ROOTS.map(r => `<option value="${r}">${T.fmt(r)}</option>`).join('')}</select></label>
      <div class="seg" id="s-kind"><button data-k="scale" class="on">Escala</button><button data-k="chord">Acorde / arpegio</button></div>
      <label class="ctl" id="s-sc-wrap">Escala <select id="s-scale">${sg}</select></label>
      <label class="ctl" id="s-ch-wrap" hidden>Acorde <select id="s-chord">${cg}</select></label>
      <label class="ctl">Etiquetas <select id="s-label"><option value="nota">Notas</option><option value="deg">Grados</option><option value="none">Ninguna</option></select></label>
      <label class="ctl gonly">Posición <select id="s-pos"></select></label>
      <label class="ctl gonly" id="s-vc-wrap" hidden>Forma del acorde <select id="s-vc"></select><button class="btn ghost" id="s-vp" title="Forma anterior">◀</button><button class="btn ghost" id="s-vn" title="Forma siguiente">▶</button></label>
      <label class="ctl ponly" hidden>Rango <select id="s-range"><option value="36-84">C2 – C6</option><option value="48-84">C3 – C6</option><option value="48-96">C3 – C7</option><option value="24-96">C1 – C7</option></select></label>
      <label class="ctl gonly">Trastes <select id="s-frets"><option value="12">0–12</option><option value="15" selected>0–15</option><option value="19">0–19</option><option value="22">0–22</option></select></label>
      <label class="ctl gonly"><input type="checkbox" id="s-lines"> Unir con líneas</label>
    </div>
    <div class="neckwrap" id="s-neck"></div>
    <div class="nbtn"><button class="btn" id="s-play">▶ Subir</button><button class="btn" id="s-playud">▶ Subir y bajar</button><button class="btn ghost" id="s-chordplay">▶ Acorde</button><button class="btn ghost" id="s-arp">▶ Arpegio</button>
      <label class="ctl">Velocidad <input type="range" id="s-speed" min="1" max="5" value="3"></label></div>
    <div class="ngrid"><div class="ninfo" id="s-info"></div><div class="ninfo" id="s-diat"></div></div>
    <div id="s-gallery"></div><div id="s-modes"></div>`;
    $('#s-root').value = st.root; $('#s-scale').value = st.scale; $('#s-chord').value = st.chord; $('#s-label').value = st.label;
    root.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 's-root') st.root = t.value;
      if (t.id === 's-scale') { st.scale = t.value; st.pos = (t.value in BOX0) ? '0' : 'all'; }
      if (t.id === 's-chord') { st.chord = t.value; st.pos = 'all'; }
      if (t.id === 's-label') st.label = t.value;
      if (t.id === 's-vc') st.vc = t.value;
      if (t.id === 's-root' || t.id === 's-chord') st.vc = '';
      if (t.id === 's-pos') st.pos = t.value;
      if (t.id === 's-frets') st.frets = +t.value;
      if (t.id === 's-range') { const r = t.value.split('-'); st.lo = +r[0]; st.hi = +r[1]; }
      if (t.id === 's-lines') st.lines = t.checked;
      render();
    });
    $('#s-kind').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      st.kind = b.dataset.k; st.pos = 'all'; st.highlight = null;
      root.querySelectorAll('#s-kind button').forEach(x => x.classList.toggle('on', x === b));
      $('#s-sc-wrap').hidden = st.kind !== 'scale'; $('#s-ch-wrap').hidden = st.kind !== 'chord';
      render();
    });
    const seqOf = (updown) => {
      const { degs } = current();
      const names = T.spellAll(st.root, degs), pcs = names.map(T.pcOf);
      let m = pian() ? 48 + T.pcOf(st.root) : 40 + ((T.pcOf(st.root) - 4 + 12) % 12), up = [m];
      const target = pcs.concat([pcs[0]]);
      for (let i = 1; i < target.length; i++) { let n = up[up.length - 1] + 1; while (n % 12 !== target[i]) n++; up.push(n); }
      return updown ? up.concat(up.slice(0, -1).reverse()) : up;
    };
    /** dónde está esta altura en el mástil que se ve (prefiere las notas visibles) */
    const locate = midi => {
      const all = [];
      for (let s = 0; s < 6; s++) { const f = midi - T.TUNING[s]; if (f >= 0 && f <= st.frets) all.push({ s, f }); }
      const vis = new Set(lastDots.map(d => d.s + ',' + d.f)), inVis = all.filter(p => vis.has(p.s + ',' + p.f));
      return inVis.length ? inVis : all;
    };
    const info = midi => {
      const { degs } = current(), names = T.spellAll(st.root, degs), i = names.findIndex(n => T.pcOf(n) === midi % 12);
      return { color: F.degColor(i >= 0 ? degs[i] : null), label: st.label === 'nota' ? T.fmt(names[i]) : st.label === 'deg' ? degs[i].replace('b', '♭').replace('#', '♯') : null };
    };
    /** items: [{midi, pos?}] → ilumina cada nota en el mástil en el instante en que suena */
    const lightSeq = (items, stepSec, hold) => {
      clearLights();
      items.forEach((it, i) => lightTimers.push(setTimeout(() => {
        if (!neckSvg) return;
        const inf = info(it.midi);
        if (pian()) { neckSvg.flash(it.midi, { color: inf.color, label: inf.label, hold }); return; }
        (it.pos || locate(it.midi)).forEach(p => neckSvg.flash(p.s, p.f, { color: inf.color, label: inf.label, hold }));
      }, i * stepSec * 1000)));
    };
    /** con una posición elegida: exactamente las notas de esa caja, de grave a agudo */
    const posItems = () => {
      if (pian() || st.pos === 'all' || !lastDots.length) return null;
      const seen = new Set();
      return lastDots.slice().sort((a, b) => a.midi - b.midi || a.s - b.s).filter(d => !seen.has(d.midi) && seen.add(d.midi)).map(d => ({ midi: d.midi, pos: [{ s: d.s, f: d.f }] }));
    };
    const play = ud => {
      const sp = [0.7, 0.55, 0.42, 0.3, 0.2][+$('#s-speed').value - 1];
      let items = posItems();
      if (!items) items = seqOf(ud).map(m => ({ midi: m }));
      else if (ud) items = items.concat(items.slice(0, -1).reverse());
      A.seq(items.map(x => x.midi), sp); lightSeq(items, sp, Math.max(450, sp * 1400));
    };
    /** notas del acorde a tocar: voicing real en modo acorde; en modo escala, la tríada 1-3-5 de la escala */
    /* todas las formas del acorde en el mástil (cejilla en el traste 1, traste 5, 8…), de grave a agudo */
    const isBar = v => { const f = v.strings.map(i => v.frets[i]).filter(x => x > 0), lo = f.length ? Math.min(...f) : 0, at = v.strings.filter(i => v.frets[i] === lo); return +(lo > 0 && v.strings.every(i => v.frets[i] > 0) && at.length >= 2 && Math.max(...at) - Math.min(...at) >= 2); };
    const vlab = v => (v.minF === 0 ? 'Acorde abierto' : isBar(v) ? 'Acorde con cejilla' : 'Acorde sin cejilla') + ' · trastes ' + v.minF + '–' + v.maxF;
    const vcList = () => { const seen = new Set(); return T.voicings(st.root, st.chord).filter(v => v.strings.length >= 4 && v.inv === 0).sort((a, b) => a.minF - b.minF || isBar(b) - isBar(a) || b.strings.length - a.strings.length).filter(v => { const k = v.frets.join(','), k2 = v.midis.join(',') + '|' + v.strings.join(','); if (seen.has(k) || seen.has(k2) || seen.has(v.midis.join(','))) return false; seen.add(k2); seen.add(v.midis.join(',')); seen.add(k); v.key = k; return true; }); };
    const refreshVc = () => { const w = $('#s-vc-wrap'); if (!w) return; const on = st.kind === 'chord' && !pian(); w.hidden = !on; { const pw = $('#s-pos'); if (pw && pw.parentElement) pw.parentElement.style.display = on && st.vc !== 'all' ? 'none' : ''; } if (!on) return;
      const l = vcList(), best = T.bestVoicing(st.root, st.chord); if (st.vc !== 'all' && !l.some(x => x.key === st.vc)) st.vc = l.length ? l[0].key : 'all';
      const lab = v => vlab(v) + ' · cuerdas ' + (6 - v.strings[0]) + '→' + (6 - v.strings[v.strings.length - 1]);
      $('#s-vc').innerHTML = (() => { const cnt = {}, tot = {}; l.forEach(v => { const t = lab(v); tot[t] = (tot[t] || 0) + 1; }); return l.map(v => { const t = lab(v); cnt[t] = (cnt[t] || 0) + 1; return `<option value="${v.key}">${t}${tot[t] > 1 ? ' · variante ' + cnt[t] : ''}</option>`; }).join('') + '<option value="all">Ver todas las notas en el mástil</option>'; })(); $('#s-vc').value = st.vc; };
    refreshVcFn = refreshVc; vlabFn = vlab; vcFind = () => vcList().find(x => x.key === st.vc) || null;
    const chordItems = () => {
      if (st.kind === 'chord' && pian()) return G.Piano.chordMidis(st.root, st.chord, 0, 48).midis.map(m => ({ midi: m }));
      if (st.kind === 'chord') {
        const v = vcList().find(x => x.key === st.vc) || T.bestVoicing(st.root, st.chord);
        if (v) return v.strings.map((s, i) => ({ midi: v.midis[i], pos: [{ s, f: v.frets[s] }] }));
      }
      const names = T.scaleNotes(st.root, st.scale), pick = [names[0], names[2] || names[1], names[4] || names[names.length - 1]];
      const out = []; let prev = 47;
      pick.forEach(n => { let m = prev + 1; while (m % 12 !== T.pcOf(n)) m++; out.push({ midi: m }); prev = m; });
      return out;
    };
    $('#s-play').onclick = () => play(false);
    $('#s-playud').onclick = () => play(true);
    const stepVc = d => { const l = vcList(); if (!l.length) return; let i = l.findIndex(x => x.key === st.vc); i = i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length; st.vc = l[i].key; render(); const it = chordItems(); A.strum(it.map(x => x.midi)); lightSeq(it, 0.06, 1600); };
    $('#s-vp').onclick = () => stepVc(-1); $('#s-vn').onclick = () => stepVc(1);
    $('#s-vc').addEventListener('change', () => setTimeout(() => { const it = chordItems(); A.strum(it.map(x => x.midi)); lightSeq(it, 0.06, 1600); }, 0));
    $('#s-chordplay').onclick = () => { const it = chordItems(); A.strum(it.map(x => x.midi)); lightSeq(it, 0.06, 1600); };
    $('#s-arp').onclick = () => { const it = chordItems(); A.seq(it.map(x => x.midi), 0.5); lightSeq(it, 0.5, 1000); };
    render();
  }

  function pianoView(degs, names, relDeg, ttl) {
    const pcs = names.map(T.pcOf), notes = [];
    for (let m = st.lo; m <= st.hi; m++) {
      const i = pcs.indexOf(m % 12); if (i < 0) continue;
      notes.push({ midi: m, color: F.degColor(degs[i]), ring: i === 0, sq: !!relDeg && degs[i] === relDeg, dim: !!st.highlight && !st.highlight.includes(names[i]),
        label: st.label === 'nota' ? T.fmt(names[i]) : st.label === 'deg' ? degs[i].replace('b', '♭').replace('#', '♯') : null });
    }
    lastDots = notes;
    return G.Piano.keyboard($('#s-neck'), { lo: st.lo, hi: st.hi, notes, title: `${T.fmt(st.root)} ${current().name} · piano`, titleColor: '#a78bfa', W: 1000, H: 150,
      onKey: (m, n, svg) => { const i = pcs.indexOf(m % 12); A.note(m, 0, 1.4, 0.9); svg.flash(m, { color: i >= 0 ? F.degColor(degs[i]) : '#fff', label: n ? n.label : null, hold: 800 }); } });
  }

  function render() {
    const { name, degs } = current();
    document.querySelectorAll('#tab-neck .gonly').forEach(x => { if (x.id !== 's-vc-wrap') x.hidden = pian(); }); if (refreshVcFn) refreshVcFn();
    document.querySelectorAll('#tab-neck .ponly').forEach(x => x.hidden = !pian());
    $('#s-range').value = st.lo + '-' + st.hi;
    const names = T.spellAll(st.root, degs);
    let all = collect(st.frets);
    const poses = (st.kind === 'scale' && boxPositions(st.root, st.scale, degs)) || positions(collect(24), degs.length);
    const posSel = $('#s-pos');
    posSel.innerHTML = '<option value="all">Todo el mástil</option>' + poses.map((p, i) => `<option value="${i}">${p.label}</option>`).join('');
    posSel.value = st.pos;

    let shown = all, lines = [], zoom = null, ttl = null, barre = null, muted = null;
    const vsel = (st.kind === 'chord' && !pian() && st.vc !== 'all') ? vcFind() : null;
    if (vsel) { shown = all.filter(x => vsel.strings.includes(x.s) && vsel.frets[x.s] === x.f); muted = [0, 1, 2, 3, 4, 5].filter(i => !vsel.strings.includes(i));
      const fr = vsel.strings.map(i => vsel.frets[i]).filter(f => f > 0), lo0 = fr.length ? Math.min(...fr) : 0, at = vsel.strings.filter(i => vsel.frets[i] === lo0);
      if (lo0 > 0 && vsel.strings.every(i => vsel.frets[i] > 0) && at.length >= 2 && Math.max(...at) - Math.min(...at) >= 2) barre = { f: lo0, s1: Math.min(...at), s2: Math.max(...at) };
      zoom = { lo: Math.max(0, vsel.minF - 1), hi: Math.max(vsel.maxF + 1, 5) }; ttl = `${T.fmt(st.root)} ${name} · ${vlabFn(vsel).toLowerCase()}`; }
    if (!vsel && st.pos !== 'all' && poses[+st.pos]) {
      const p = poses[+st.pos];
      shown = p.notes.some(x => x.s != null) && p.num !== undefined ? p.notes : all.filter(x => x.f >= p.a && x.f <= p.b);
      zoom = { lo: Math.max(0, p.a - 1), hi: p.b + 1 }; ttl = `${T.fmt(st.root)} ${name} · ${p.label.split(' · ')[0]}${p.f0 ? ' · trastes ' + p.a + '–' + p.b : ''}`;
      if (st.lines) {
        // ordenar de grave a agudo y unir
        const sorted = shown.slice().sort((a, b) => a.midi - b.midi || a.s - b.s);
        lines = [sorted];
      }
    } else if (st.lines) {
      // una línea por cuerda para ver la serie completa
      for (let s = 0; s < 6; s++) { const row = all.filter(x => x.s === s).sort((a, b) => a.f - b.f); if (row.length > 1) lines.push(row); }
    }
    const REL = { 'pent-minor': 'b3', 'pent-major': '6' }, relDeg = st.kind === 'scale' ? REL[st.scale] : null;
    const dots = shown.map(x => ({
      s: x.s, f: x.f, color: F.degColor(x.deg), ring: x.idx === 0, sq: !!relDeg && x.deg === relDeg,
      label: st.label === 'nota' ? T.fmt(x.name) : st.label === 'deg' ? x.deg.replace('b', '♭').replace('#', '♯') : null,
      dim: st.highlight && !st.highlight.includes(x.name), on: false, name: x.name, midi: x.midi
    }));
    clearLights(); lastDots = dots;
    $('#s-neck').classList.toggle('zoomed', !!zoom);
    if (pian()) { $('#s-neck').classList.remove('zoomed'); neckSvg = pianoView(degs, names, relDeg, ttl); } else
    neckSvg = F.neck($('#s-neck'), { fretMax: zoom ? Math.max(zoom.hi, 5) : st.frets, fretMin: zoom ? zoom.lo : 0, title: ttl, titleColor: '#a78bfa', W: zoom ? 660 : 1000, notes: dots, lines, barre, muted, onNote: (n, svg) => { A.note(n.midi, 0, 0.85); svg.flash(n.s, n.f, { color: n.color, label: n.label, hold: 600 }); } });

    const ints = degs.map(d => d.replace('b', '♭').replace('#', '♯'));
    const pcs = names.map(T.pcOf);
    const steps = pcs.map((p, i) => (pcs[(i + 1) % pcs.length] - p + 12) % 12);
    const stepTxt = steps.map(s => s === 1 ? 'S' : s === 2 ? 'T' : s === 3 ? 'T½' : s === 4 ? '2T' : s).join(' ');
    $('#s-info').innerHTML = `<h3>${T.fmt(st.root)} ${name}</h3>
      <div class="pnotes">${names.map((n, i) => `<span class="chip" style="--c:${F.degColor(degs[i])}"><b>${T.fmt(n)}</b><i>${ints[i]}</i></span>`).join('')}</div>
      <p class="muted">${st.kind === 'scale' ? `${degs.length} notas · pasos: ${stepTxt} <small>(T = tono, S = semitono)</small>` : 'Toca cualquier punto del mástil para escucharlo.'}</p>
      ${relDeg ? `<p class="muted"><span class="sqk"></span> Tónica ${st.scale === 'pent-minor' ? 'mayor' : 'menor'} relativa (${T.fmt(names[degs.indexOf(relDeg)])}): las mismas 5 notas y las mismas 5 cajas sirven para ${T.fmt(st.root)} ${st.scale === 'pent-minor' ? 'menor y ' + T.fmt(names[degs.indexOf(relDeg)]) + ' mayor' : 'mayor y ' + T.fmt(names[degs.indexOf(relDeg)]) + ' menor'}. Solo cambia dónde “descansa” el oído.</p>` : ''}`;
    gallery(); modes();

    const dEl = $('#s-diat');
    if (st.kind === 'scale' && degs.length === 7) {
      const d = T.diatonic(st.root, st.scale);
      dEl.innerHTML = `<h3>Acordes de la escala</h3><div class="dgrid">${d.map((c, i) => `<button class="dch" data-i="${i}"><span class="fn">${c.roman}</span><b>${T.chordName(c.root, c.tri || 'maj')}</b><em>${c.sev ? T.chordName(c.root, c.sev) : ''}</em></button>`).join('')}</div><p class="muted">Pulsa un acorde: suena y se resaltan sus notas en el mástil.</p>`;
      dEl.querySelectorAll('.dch').forEach(b => b.onclick = () => {
        const c = d[+b.dataset.i], id = c.sev || c.tri;
        st.highlight = c.sevNotes; render();
        A.strum(G.View.midis(c.root, id));
      });
      if (st.highlight) dEl.insertAdjacentHTML('beforeend', '<button class="btn ghost" id="s-clr">Quitar resaltado</button>'), $('#s-clr').onclick = () => { st.highlight = null; render(); };
    } else dEl.innerHTML = st.kind === 'scale' ? `<h3>Acordes de la escala</h3><p class="muted">Esta escala tiene ${degs.length} notas, así que no se apilan terceras de forma directa. Elige “Acorde / arpegio” para ver cualquier acorde sobre el mástil.</p>` : '<h3>Consejo</h3><p class="muted">Cambia a “Posición” para ver el arpegio por zonas y “Unir con líneas” para ver su forma.</p>';
  }
  /** "Los 12 tonos": una posición/caja de la escala elegida en cada tonalidad (se puede cambiar de posición) */
  st.gbox = 0;
  let cardT = [];
  function playCard(svg, items, step, mk) {
    A.stop(); cardT.forEach(clearTimeout); cardT = []; A.init();
    A.seq(items.map(x => x.midi), step);
    items.forEach((x, k) => cardT.push(setTimeout(() => { if (svg && svg.flash) mk(svg, x); }, k * step * 1000)));
  }
  function gallery() {
    const host = $('#s-gallery'); if (!host) return;
    const degs = st.kind === 'scale' ? T.SCALES[st.scale].degs : null;
    if (pian() || st.kind !== 'scale' || !boxPositions('C', st.scale, degs)) { host.innerHTML = ''; return; }
    const isPent = st.scale in BOX0, n = boxPositions('C', st.scale, degs).length, nm = T.SCALES[st.scale].name;
    if (st.gbox >= n) st.gbox = 0;
    const lab = k => isPent ? 'Caja ' + (k + 1) : 'Posición ' + (k + 1);
    host.innerHTML = `<div class="gtop"><h3 class="gtitle">${isPent ? 'Pentatónica' : nm} · ${lab(st.gbox)} en los 12 tonos</h3>
      <div class="seg" id="g-box">${Array.from({ length: n }, (_, k) => `<button data-k="${k}" class="${k === st.gbox ? 'on' : ''}">${k + 1}</button>`).join('')}</div></div>
      <p class="muted">Elige el número de ${isPent ? 'caja' : 'posición'} y pulsa una tarjeta para escucharla y verla animarse.${isPent ? ' ■ = tónica mayor relativa.' : ''} Para otra escala, cámbiala arriba y esta galería se adapta.</p><div class="ggrid"></div>`;
    $('#g-box', host).onclick = e => { const b = e.target.closest('button'); if (!b) return; st.gbox = +b.dataset.k; gallery(); };
    const grid = $('.ggrid', host);
    const pairs = isPent ? MINORS.map(([mn, mj]) => ({ root: st.scale === 'pent-minor' ? mn : mj, title: T.fmt(mn) + 'm / ' + T.fmt(mj), pr: mn })) : T.ROOTS.map(r => ({ root: r, title: T.fmt(r) + ' ' + nm, pr: r }));
    pairs.forEach(o => {
      const sc = isPent ? 'pent-minor' : st.scale, ds = T.SCALES[sc].degs;
      const list = boxPositions(o.pr, sc, ds), p = isPent ? list.find(x => x.num === st.gbox + 1) : list[st.gbox]; if (!p) return;
      const card = document.createElement('button'); card.className = 'gcard';
      card.innerHTML = `<div class="ghead"><b>${o.title}</b><span>traste ${p.a}–${p.b}</span></div><div class="gneck"></div>`;
      grid.appendChild(card);
      const dots = p.notes.map(x => ({ s: x.s, f: x.f, color: F.degColor(x.deg), label: T.fmt(x.name), sq: isPent && x.deg === 'b3', ring: x.deg === '1' || x.idx === 0 }));
      F.neck($('.gneck', card), { fretMax: p.b + 1, fretMin: Math.max(1, p.a), notes: dots, W: 400, padL: 30 });
      const srt = p.notes.slice().sort((a, b) => a.midi - b.midi || a.s - b.s), seen = new Set(), u = srt.filter(x => !seen.has(x.midi) && seen.add(x.midi));
      card.onclick = () => playCard($('.gneck svg', card), u, 0.3, (svg, x) => svg.flash(x.s, x.f, { color: F.degColor(x.deg), label: T.fmt(x.name), hold: 500 }));
    });
  }

  /* ---------- Los 7 modos de la escala mayor ---------- */
  const MODES = [
    ['Jónica', 'major', 'I', '1 2 3 4 5 6 7', 'Mayor: estable y brillante.'],
    ['Dórica', 'dorian', 'ii', '1 2 ♭3 4 5 6 ♭7', 'Menor con 6ª mayor: jazz, funk, soul.'],
    ['Frigia', 'phrygian', 'iii', '1 ♭2 ♭3 4 5 ♭6 ♭7', 'Oscura y española: flamenco, metal.'],
    ['Lidia', 'lydian', 'IV', '1 2 3 ♯4 5 6 7', 'Mayor etérea y soñadora (♯4).'],
    ['Mixolidia', 'mixolydian', 'V', '1 2 3 4 5 6 ♭7', 'Mayor con ♭7: rock, blues, dominante.'],
    ['Eolia', 'aeolian', 'vi', '1 2 ♭3 4 5 ♭6 ♭7', 'Menor natural: triste y directa.'],
    ['Locria', 'locrian', 'vii', '1 ♭2 ♭3 4 ♭5 ♭6 ♭7', 'Inestable y tensa (♭5).']
  ];
  st.mroot = 'C'; st.mpos = 0; st.mmode = 'parent';
  function modes() {
    const host = $('#s-modes'); if (!host) return;
    const parent = T.spellAll(st.mroot, T.SCALES['major'].degs), pdegs = T.SCALES['major'].degs;
    const pcs = parent.map(T.pcOf), guitar = !pian();
    const roots = T.ROOTS.map(r => `<option value="${r}" ${r === st.mroot ? 'selected' : ''}>${T.fmt(r)}</option>`).join('');
    host.innerHTML = `<div class="gtop"><h3 class="gtitle">Los 7 modos de la escala mayor</h3></div>
      <div class="toolbar mtool">
        <label class="ctl">Tonalidad madre <select id="m-root">${roots}</select></label>
        <div class="seg" id="m-kind"><button data-k="parent" class="${st.mmode === 'parent' ? 'on' : ''}">Mismas notas</button><button data-k="tonic" class="${st.mmode === 'tonic' ? 'on' : ''}">Misma tónica</button></div>
        ${guitar ? `<div class="seg" id="m-pos">${Array.from({ length: 7 }, (_, k) => `<button data-k="${k}" class="${k === st.mpos ? 'on' : ''}">${k + 1}</button>`).join('')}</div><span class="muted">Posición</span>` : ''}
      </div>
      <p class="muted">${st.mmode === 'parent' ? `Las mismas 7 notas de ${T.fmt(st.mroot)} mayor (${parent.map(T.fmt).join(' ')}); cada modo cambia cuál nota es su “casa” (marcada con anillo).` : `Los 7 modos empezando todos en ${T.fmt(st.mroot)}: se ve cómo cambian las notas.`} Pulsa una tarjeta para escucharlo.</p><div class="ggrid"></div>`;
    $('#m-root', host).onchange = e => { st.mroot = e.target.value; modes(); };
    $('#m-kind', host).onclick = e => { const b = e.target.closest('button'); if (b) { st.mmode = b.dataset.k; modes(); } };
    const mp = $('#m-pos', host); if (mp) mp.onclick = e => { const b = e.target.closest('button'); if (b) { st.mpos = +b.dataset.k; modes(); } };
    const grid = $('.ggrid', host);
    MODES.forEach((m, i) => {
      const rootName = st.mmode === 'parent' ? parent[i] : st.mroot;
      const mdegs = T.SCALES[m[1]].degs, mnames = T.spellAll(rootName, mdegs), mpcs = mnames.map(T.pcOf);
      const card = document.createElement('button'); card.className = 'gcard';
      card.innerHTML = `<div class="ghead"><b>${T.fmt(rootName)} ${m[0]}</b><span>${m[2]}</span></div><div class="gneck"></div><div class="mfoot"><em>${m[3]}</em><small>${m[4]}</small></div>`;
      grid.appendChild(card);
      let seqMidis = [], seqNotes = [];
      if (guitar) {
        const base = st.mmode === 'parent' ? boxPositions(st.mroot, 'major', pdegs) : boxPositions(st.mroot, m[1], mdegs);
        const p = base && base[st.mpos % base.length]; if (!p) return;
        const dots = p.notes.map(x => { const ix = mpcs.indexOf(x.midi % 12); return { s: x.s, f: x.f, color: F.degColor(mdegs[ix]), ring: ix === 0, label: T.fmt(mnames[ix]) }; });
        F.neck($('.gneck', card), { fretMax: p.b + 1, fretMin: Math.max(1, p.a), notes: dots, W: 400, padL: 30 });
        const sorted = p.notes.slice().sort((a, b) => a.midi - b.midi || a.s - b.s), seen = new Set();
        const u = sorted.filter(x => !seen.has(x.midi) && seen.add(x.midi)), s0 = u.findIndex(x => x.midi % 12 === mpcs[0]);
        let e = u.findIndex((x, k) => k > s0 + 5 && x.midi % 12 === mpcs[0]); if (e < 0) e = u.length - 1;
        seqNotes = u.slice(Math.max(0, s0), e + 1); seqMidis = seqNotes.map(x => x.midi);
        card.onclick = () => playCard($('.gneck svg', card), seqNotes, 0.38, (svg, x) => { const ix = mpcs.indexOf(x.midi % 12); svg.flash(x.s, x.f, { color: F.degColor(mdegs[ix]), label: T.fmt(mnames[ix]), hold: 600 }); });
      } else {
        const lo = 60, hi = 84, notes = [];
        for (let mi = lo; mi <= hi; mi++) { const ix = mpcs.indexOf(mi % 12); if (ix >= 0) notes.push({ midi: mi, deg: mdegs[ix], color: F.degColor(mdegs[ix]), ring: ix === 0, label: T.fmt(mnames[ix]) }); }
        const kb = G.Piano.keyboard($('.gneck', card), { lo, hi, notes, W: 700, H: 110 });
        let m0 = notes.find(n => n.ring).midi; seqMidis = []; for (let k = 0; k < 8; k++) { const t = notes.filter(n => n.midi >= m0); seqMidis.push(t[0].midi); m0 = t[1] ? t[1].midi : m0; if (k === 7) break; }
        const up = notes.filter(n => n.midi >= notes.find(n => n.ring).midi).slice(0, 8); seqMidis = up.map(n => n.midi);
        card.onclick = () => { A.stop(); cardT.forEach(clearTimeout); cardT = []; A.seq(seqMidis, 0.38); up.forEach((n, k) => cardT.push(setTimeout(() => kb.flash(n.midi, { color: n.color, label: n.label, hold: 600 }), k * 380))); };
      }
    });
  }
  G.Neck = { init, set(o) { Object.assign(st, o); },
    reset() { st.scale = 'pent-minor'; st.kind = 'scale'; st.pos = '0'; st.highlight = null; st.chord = 'maj'; st.vc = ''; const sc = document.getElementById('s-chord'); if (sc) sc.value = 'maj'; const r = document.getElementById('tab-neck');
      r.querySelectorAll('#s-kind button').forEach(x => x.classList.toggle('on', x.dataset.k === 'scale')); $('#s-sc-wrap').hidden = false; $('#s-ch-wrap').hidden = true; $('#s-scale').value = 'pent-minor'; render(); },
    refresh() { clearLights(); render(); } };
  document.addEventListener('gsh-view', () => { if (neckSvg) G.Neck.refresh(); });
})(window.GSH = window.GSH || {});
