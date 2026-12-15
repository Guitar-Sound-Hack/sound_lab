/* Guitar Sound Hack · Juegos: Sudoku de escalas, Reto de teoría y Encuentra la nota */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio;
  const $ = (s, r) => (r || document).querySelector(s);
  const ROOT_POOL = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  let host, timer = null, t0 = 0, buf = '', onAccept = null, mode = 'sudoku', strict = true;

  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  function startTimer() { stopTimer(); t0 = Date.now(); timer = setInterval(() => { const e = $('#g-timer'); if (e) e.textContent = mmss(Math.floor((Date.now() - t0) / 1000)); }, 500); }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  const elapsed = () => Math.floor((Date.now() - t0) / 1000);
  const same = (a, b, strictMode) => !!a && !!b && (strictMode ? a === b : T.pcOf(a) === T.pcOf(b));

  /* ---------- Teclado de notas ---------- */
  function keypadHTML() {
    return `<div class="keypad"><div class="kbuf" id="g-buf">–</div>
      <div class="krow">${['C', 'D', 'E', 'F', 'G', 'A', 'B'].map(l => `<button data-k="${l}">${l}</button>`).join('')}</div>
      <div class="krow"><button data-k="#">♯</button><button data-k="b">♭</button><button data-k="<">⌫</button><button class="go" data-k="ok">Aceptar</button></div></div>`;
  }
  function showBuf() { const e = $('#g-buf'); if (e) e.textContent = buf ? T.fmt(buf) : '–'; }
  function keyPress(k) {
    if (/^[A-G]$/.test(k)) buf = k;
    else if (k === '#') { if (buf && !buf.includes('b') && buf.length < 3) buf += '#'; }
    else if (k === 'b') { if (buf && !buf.includes('#') && buf.length < 3) buf += 'b'; }
    else if (k === '<') buf = buf.slice(0, -1);
    else if (k === 'ok') { if (buf && onAccept) { const v = buf; buf = ''; showBuf(); onAccept(v); return; } }
    showBuf();
  }
  function wireKeypad() {
    host.querySelectorAll('.keypad button').forEach(b => b.onclick = () => keyPress(b.dataset.k));
  }
  document.addEventListener('keydown', e => {
    const tab = $('#tab-games'); if (!tab || !tab.classList.contains('active') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[a-gA-G]$/.test(e.key)) { keyPress(e.key.toUpperCase()); e.preventDefault(); }
    else if (e.key === '#' || e.key === '+') keyPress('#');
    else if (e.key === '-' || e.key === '_') keyPress('b');
    else if (e.key === 'Backspace') keyPress('<');
    else if (e.key === 'Enter') keyPress('ok');
  });

  /* ======== 1. SUDOKU DE ESCALAS ======== */
  const sd = { scale: 'aeolian', diff: 'medio', rows: [], cells: [], sel: null, errors: 0, hints: 0, done: false };
  function sudokuNew() {
    const clean = r => !T.scaleNotes(r, sd.scale).some(n => /##|bb/.test(n));
    let roots = shuffle(ROOT_POOL.filter(clean)).slice(0, 7);
    if (roots.length < 7) roots = roots.concat(shuffle(['C', 'G', 'D', 'A', 'E', 'F', 'Bb'].filter(r => !roots.includes(r))).slice(0, 7 - roots.length));
    const blanks = { facil: 14, medio: 24, dificil: 34 }[sd.diff];
    sd.rows = roots;
    sd.cells = roots.map(r => T.scaleNotes(r, sd.scale).map(n => ({ ans: n, val: null, given: true })));
    shuffle([...Array(49).keys()]).slice(0, blanks).forEach(i => { const c = sd.cells[Math.floor(i / 7)][i % 7]; c.given = false; });
    sd.sel = null; sd.errors = 0; sd.hints = 0; sd.done = false;
    const first = sd.cells.flat().findIndex(c => !c.given); sd.sel = first >= 0 ? [Math.floor(first / 7), first % 7] : null;
    startTimer(); sudokuDraw();
  }
  function sudokuDraw() {
    const name = T.SCALES[sd.scale].name;
    const scaleOpts = ['major', 'aeolian', 'dorian', 'mixolydian', 'lydian', 'phrygian', 'harmonic-minor', 'melodic-minor']
      .map(id => `<option value="${id}" ${id === sd.scale ? 'selected' : ''}>${T.SCALES[id].name}</option>`).join('');
    const left = sd.cells.flat().filter(c => !c.given && c.val !== c.ans).length;
    let h = `<div class="gbar"><span class="gt">Sudoku de escalas</span><span class="gtimer" id="g-timer">00:00</span><span>Errores: <b>${sd.errors}</b></span><span>Pistas: <b>${sd.hints}</b></span><span>Faltan: <b>${left}</b></span></div>
      <div class="toolbar"><label class="ctl">Escala <select id="sd-scale">${scaleOpts}</select></label>
      <label class="ctl">Nivel <select id="sd-diff">${['facil', 'medio', 'dificil'].map(d => `<option value="${d}" ${d === sd.diff ? 'selected' : ''}>${{ facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' }[d]}</option>`).join('')}</select></label>
      <button class="btn ghost" id="sd-new">Nuevo juego</button><button class="btn ghost" id="sd-hint">Pista</button></div>
      <p class="muted">Completa las notas de cada escala (${name}) en cada tonalidad. Escribe la nota con el teclado y pulsa <b>Aceptar</b>. La ortografía cuenta: Re♭ no es lo mismo que Do♯.</p>
      <div class="sdwrap"><table class="sdtab"><thead><tr><th></th>${[1, 2, 3, 4, 5, 6, 7].map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>`;
    sd.cells.forEach((row, r) => {
      h += `<tr><th>${T.fmt(sd.rows[r])}</th>`;
      row.forEach((c, k) => {
        const isSel = sd.sel && sd.sel[0] === r && sd.sel[1] === k;
        const cls = c.given ? 'given' : c.val === c.ans ? 'ok' : c.hint ? 'hint' : '';
        h += `<td><button class="sdc ${cls} ${isSel ? 'sel' : ''}" data-r="${r}" data-k="${k}">${c.given || c.val === c.ans ? T.fmt(c.ans) : ''}</button></td>`;
      });
      h += '</tr>';
    });
    h += `</tbody></table></div>${sd.done ? `<div class="win">🎸 ¡Completado en ${mmss(sd.time)}! Errores: ${sd.errors} · Pistas: ${sd.hints}</div>` : keypadHTML()}`;
    host.innerHTML = h; wireKeypad(); showBuf();
    $('#sd-scale').onchange = e => { sd.scale = e.target.value; sudokuNew(); };
    $('#sd-diff').onchange = e => { sd.diff = e.target.value; sudokuNew(); };
    $('#sd-new').onclick = sudokuNew;
    $('#sd-hint').onclick = () => { if (!sd.sel || sd.done) return; const c = sd.cells[sd.sel[0]][sd.sel[1]]; if (!c.given && c.val !== c.ans) { c.val = c.ans; c.hint = true; sd.hints++; A.note(60 + T.pcOf(c.ans), 0, 0.5, 0.8); sudokuCheck(); sudokuDraw(); } };
    host.querySelectorAll('.sdc').forEach(b => b.onclick = () => { const r = +b.dataset.r, k = +b.dataset.k; if (!sd.cells[r][k].given) { sd.sel = [r, k]; sudokuDraw(); } });
    onAccept = v => {
      if (sd.done || !sd.sel) return;
      const c = sd.cells[sd.sel[0]][sd.sel[1]];
      if (c.given || c.val === c.ans) return;
      if (v === c.ans) { c.val = v; A.note(60 + T.pcOf(v), 0, 0.6, 0.9); sudokuCheck(); const nx = sd.cells.flat().findIndex(x => !x.given && x.val !== x.ans); if (nx >= 0) sd.sel = [Math.floor(nx / 7), nx % 7]; }
      else { sd.errors++; const el = host.querySelector('.sdc.sel'); if (el) { el.classList.add('bad'); } }
      sudokuDraw();
    };
  }
  function sudokuCheck() { if (sd.cells.flat().every(c => c.given || c.val === c.ans)) { sd.done = true; sd.time = elapsed(); stopTimer(); } }

  /* ======== 2. RETO DE TEORÍA (10 preguntas) ======== */
  const qz = { qs: [], i: 0, slots: [], cur: 0, score: 0, streak: 0, best: 0, checked: false, over: false, hintUsed: false };
  const CH_POOL = ['maj', 'm', '7', 'maj7', 'm7', 'm7b5', 'dim', 'aug', 'sus4', 'dim7', '6', 'add9'];
  const SC_POOL = ['major', 'aeolian', 'dorian', 'mixolydian', 'lydian', 'phrygian', 'harmonic-minor', 'melodic-minor', 'pent-major', 'pent-minor', 'blues-minor'];
  const hasDouble = q => q.ans.some(n => /##|bb/.test(n));
  function makeQ() {
    let q; do { q = makeQ0(); } while (hasDouble(q)); return q;
  }
  function makeQ0() {
    const t = pick(['spell', 'spell', 'degree', 'scale']);
    if (t === 'spell') {
      const r = pick(ROOT_POOL), id = pick(CH_POOL);
      return { prompt: `¿Qué notas forman <b>${T.chordName(r, id)}</b>?`, ans: T.chordNotes(r, id), hint: `Fórmula: ${T.CHORDS[id].degs.join(' ')}` };
    }
    if (t === 'degree') {
      const r = pick(ROOT_POOL), sc = pick(['major', 'aeolian']), d = T.diatonic(r, sc), c = pick(d.slice(1));
      const q = c.tri, qn = { maj: 'mayor', m: 'menor', dim: 'disminuido', aug: 'aumentado' }[q];
      return { prompt: `En <b>${T.fmt(r)} ${sc === 'major' ? 'mayor' : 'menor natural'}</b>, ¿qué nota es la raíz del acorde de grado <b>${c.roman}</b> (${qn})?`, ans: [c.root], hint: `Escala: ${T.scaleNotes(r, sc).map(T.fmt).join(' ')}` };
    }
    const r = pick(ROOT_POOL), id = pick(SC_POOL);
    return { prompt: `Escribe las notas de <b>${T.fmt(r)} ${T.SCALES[id].name}</b>.`, ans: T.scaleNotes(r, id), hint: `Fórmula: ${T.SCALES[id].degs.join(' ')}` };
  }
  function quizNew() {
    qz.qs = Array.from({ length: 10 }, makeQ); qz.i = 0; qz.score = 0; qz.streak = 0; qz.best = 0; qz.over = false;
    quizSetup(); startTimer(); quizDraw();
  }
  function quizSetup() { const q = qz.qs[qz.i]; qz.slots = q.ans.map(() => ''); qz.cur = 0; qz.checked = false; qz.hintUsed = false; }
  function quizDraw() {
    if (qz.over) {
      host.innerHTML = `<div class="gbar"><span class="gt">Reto de teoría</span></div><div class="win">🎯 Resultado: <b>${qz.score}</b> / 10 · Mejor racha: ${qz.best} · Tiempo ${mmss(qz.time)}</div><button class="btn" id="qz-new">Jugar otra vez</button>`;
      $('#qz-new').onclick = quizNew; return;
    }
    const q = qz.qs[qz.i];
    let h = `<div class="gbar"><span class="gt">Reto de teoría</span><span class="gtimer" id="g-timer">00:00</span><span>Pregunta <b>${qz.i + 1}</b>/10</span><span>Puntos: <b>${qz.score}</b></span><span>Racha: <b>${qz.streak}</b></span></div>
      <div class="qprompt">${q.prompt}</div><div class="slots">${qz.slots.map((s, i) => {
        let cls = i === qz.cur && !qz.checked ? 'sel' : '';
        if (qz.checked) cls = same(s, q.ans[i], strict) ? 'ok' : 'bad';
        return `<button class="slot ${cls}" data-i="${i}">${s ? T.fmt(s) : ''}</button>`;
      }).join('')}</div>`;
    if (qz.checked) {
      const all = qz.slots.every((s, i) => same(s, q.ans[i], strict));
      h += `<div class="fb ${all ? 'good' : 'wrong'}">${all ? '✓ ¡Correcto!' : '✗ Respuesta: <b>' + q.ans.map(T.fmt).join(' ') + '</b>'}</div><button class="btn" id="qz-next">${qz.i === 9 ? 'Ver resultado' : 'Siguiente'}</button>`;
    } else {
      h += `<div class="prow"><button class="btn ghost" id="qz-hint">Pista</button><label class="ctl"><input type="checkbox" id="qz-strict" ${strict ? 'checked' : ''}> Ortografía estricta</label></div>${qz.hintUsed ? `<p class="muted">${q.hint}</p>` : ''}${keypadHTML()}`;
    }
    host.innerHTML = h; wireKeypad(); showBuf();
    host.querySelectorAll('.slot').forEach(b => b.onclick = () => { if (!qz.checked) { qz.cur = +b.dataset.i; quizDraw(); } });
    const hb = $('#qz-hint'); if (hb) hb.onclick = () => { qz.hintUsed = true; quizDraw(); };
    const sb = $('#qz-strict'); if (sb) sb.onchange = e => { strict = e.target.checked; };
    const nb = $('#qz-next'); if (nb) nb.onclick = () => { if (qz.i === 9) { qz.over = true; qz.time = elapsed(); stopTimer(); } else { qz.i++; quizSetup(); } quizDraw(); };
    onAccept = v => {
      if (qz.checked) return;
      qz.slots[qz.cur] = v;
      const nxt = qz.slots.findIndex(s => !s);
      if (nxt >= 0) { qz.cur = nxt; quizDraw(); return; }
      qz.checked = true;
      const ok = qz.slots.every((s, i) => same(s, q.ans[i], strict));
      if (ok) { qz.score++; qz.streak++; qz.best = Math.max(qz.best, qz.streak); A.strum(q.ans.map((n, i) => 55 + ((T.pcOf(n) - 55 % 12 + 12) % 12) + 0), 0.05, 0.5); } else qz.streak = 0;
      quizDraw();
    };
  }

  /* ======== 3. ENCUENTRA LA NOTA ======== */
  const fn = { qs: [], i: 0, score: 0, checked: false, last: null, over: false };
  function findNew() {
    fn.qs = Array.from({ length: 10 }, () => ({ s: rnd(6), f: rnd(13) })); fn.i = 0; fn.score = 0; fn.checked = false; fn.over = false;
    startTimer(); findDraw();
  }
  function findDraw() {
    if (fn.over) { host.innerHTML = `<div class="gbar"><span class="gt">Encuentra la nota</span></div><div class="win">🎯 ${fn.score} / 10 · Tiempo ${mmss(fn.time)}</div><button class="btn" id="fn-new">Jugar otra vez</button>`; $('#fn-new').onclick = findNew; return; }
    const q = fn.qs[fn.i], midi = T.TUNING[q.s] + q.f, ans = T.NAMES_MIX[midi % 12];
    host.innerHTML = `<div class="gbar"><span class="gt">Encuentra la nota</span><span class="gtimer" id="g-timer">00:00</span><span>Pregunta <b>${fn.i + 1}</b>/10</span><span>Puntos: <b>${fn.score}</b></span></div>
      <div class="qprompt">¿Qué nota es? Cuerda <b>${6 - q.s}</b> (${T.TUNING_NAMES[q.s]}), traste <b>${q.f}</b>. <small>Acepta ♯ o ♭ equivalentes.</small></div><div id="fn-neck" class="neckwrap"></div>
      ${fn.checked ? `<div class="fb ${fn.ok ? 'good' : 'wrong'}">${fn.ok ? '✓ ¡Correcto!' : '✗ Era <b>' + T.fmt(ans) + '</b>'}</div><button class="btn" id="fn-next">${fn.i === 9 ? 'Ver resultado' : 'Siguiente'}</button>` : keypadHTML()}`;
    G.Fret.neck($('#fn-neck'), { fretMax: 12, notes: [{ s: q.s, f: q.f, color: '#ffd54a', ring: true, label: fn.checked ? T.fmt(ans) : '?' }] });
    wireKeypad(); showBuf();
    const nb = $('#fn-next'); if (nb) nb.onclick = () => { if (fn.i === 9) { fn.over = true; fn.time = elapsed(); stopTimer(); } else { fn.i++; fn.checked = false; } findDraw(); };
    onAccept = v => { if (fn.checked) return; fn.checked = true; fn.ok = T.pcOf(v) === midi % 12; if (fn.ok) fn.score++; A.note(midi, 0, 0.8); findDraw(); };
  }

  /* ---------- contenedor ---------- */
  function select(m) {
    mode = m; buf = ''; onAccept = null; stopTimer();
    document.querySelectorAll('#g-modes button').forEach(b => b.classList.toggle('on', b.dataset.g === m));
    if (m === 'sudoku') sudokuNew(); else if (m === 'quiz') quizNew(); else findNew();
  }
  function init() {
    const root = $('#tab-games');
    root.innerHTML = `<div class="seg" id="g-modes"><button data-g="sudoku" class="on">Sudoku de escalas</button><button data-g="quiz">Reto de teoría</button><button data-g="find">Encuentra la nota</button></div><div id="g-host"></div>`;
    host = $('#g-host');
    $('#g-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(b.dataset.g); });
    select('sudoku');
  }
  G.Games = { init };
})(window.GSH = window.GSH || {});
