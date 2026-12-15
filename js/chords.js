/* Guitar Sound Hack · Biblioteca de acordes (voicings generados por teoría) */
(function (G) {
  'use strict';
  const T = G.T, A = G.Audio;
  const $ = (s, r) => (r || document).querySelector(s);
  const st = { root: 'C', id: 'maj', label: 'nota', inv: 'all', strs: 'all', limit: 12 };
  const INV_NAMES = ['Posición fundamental', '1ra inversión', '2da inversión', '3ra inversión', '4ta inversión', 'Otras'];
  const STR_NAMES = ['6', '5', '4', '3', '2', '1'];

  function chordSelect() {
    return T.CHORD_GROUPS.map(g => `<optgroup label="${g[0]}">${g[1].map(c => `<option value="${c[0]}">${T.fmt('')}${c[2]} (${c[1] || 'mayor'})</option>`).join('')}</optgroup>`).join('');
  }

  function init() {
    const root = $('#tab-chords');
    root.innerHTML = `<div class="toolbar">
        <label class="ctl">Raíz <select id="k-root">${T.ROOTS.map(r => `<option>${r}</option>`).join('')}</select></label>
        <label class="ctl">Tipo <select id="k-type">${chordSelect()}</select></label>
        <label class="ctl">Etiquetas <select id="k-label"><option value="nota">Notas (C D E…)</option><option value="int">Intervalos</option><option value="none">Ninguna</option></select></label>
        <label class="ctl">Inversión <select id="k-inv"><option value="all">Todas</option><option value="0">Fundamental</option><option value="1">1ra</option><option value="2">2da</option><option value="3">3ra</option></select></label>
        <label class="ctl">Cuerdas <select id="k-strs"><option value="all">Todas</option><option value="3">3</option><option value="4">4</option><option value="5">5</option><option value="6">6</option></select></label>
      </div>
      <div class="chead" id="k-head"></div><div id="k-out"></div>`;
    const sync = () => { $('#k-root').value = st.root; $('#k-type').value = st.id; };
    root.querySelector('.toolbar').addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'k-root') st.root = t.value;
      if (t.id === 'k-type') st.id = t.value;
      if (t.id === 'k-label') st.label = t.value;
      if (t.id === 'k-inv') st.inv = t.value;
      if (t.id === 'k-strs') st.strs = t.value;
      st.limit = 12; render();
    });
    sync(); render();
  }

  function render() {
    const ch = T.CHORDS[st.id], notes = T.chordNotes(st.root, st.id);
    $('#k-head').innerHTML = `<h2>${T.chordName(st.root, st.id)} <small>${ch.name}</small></h2>
      <div class="pnotes">${notes.map((n, i) => `<span class="chip" style="--c:${G.Fret.degColor(ch.degs[i])}"><b>${T.fmt(n)}</b><i>${ch.degs[i].replace('b', '♭').replace('#', '♯')}</i></span>`).join('')}</div>
      <p class="muted">Fórmula: ${ch.degs.map(d => d.replace('b', '♭').replace('#', '♯')).join(' · ')}${ch.opt.length ? ' — se permite omitir ' + ch.opt.map(d => d.replace('b', '♭').replace('#', '♯')).join(', ') : ''}. Toca una tarjeta para escucharla.</p>`;
    const pn = G.View.mode === 'piano';
    $('#k-strs').closest('label').hidden = pn;
    if (pn) return renderPiano(ch);
    let all = T.voicings(st.root, st.id);
    if (st.inv !== 'all') all = all.filter(v => v.inv === +st.inv);
    if (st.strs !== 'all') all = all.filter(v => v.strings.length === +st.strs);
    const out = $('#k-out'); out.innerHTML = '';
    if (!all.length) { out.innerHTML = '<p class="muted">No hay formas con esos filtros. Prueba con otra inversión o número de cuerdas.</p>'; return; }
    const groups = {};
    all.forEach(v => { (groups[Math.min(v.inv, 5)] = groups[Math.min(v.inv, 5)] || []).push(v); });
    let shown = 0;
    Object.keys(groups).sort().forEach(k => {
      const list = groups[k];
      const sec = document.createElement('section'); sec.className = 'cgroup';
      sec.innerHTML = `<h3>${INV_NAMES[k]} <span>${list.length}</span></h3><div class="cgrid"></div>`;
      const grid = sec.querySelector('.cgrid');
      const cap = st.inv === 'all' ? 6 : st.limit;
      list.slice(0, cap).forEach((v, i) => {
        const card = document.createElement('button'); card.className = 'ccard';
        const first = v.strings[0], last = v.strings[v.strings.length - 1];
        const invTag = ['', ' · 1ra inv.', ' · 2da inv.', ' · 3ra inv.'][Math.min(v.inv, 3)] || '';
        card.innerHTML = `<div class="chd"><span class="cnum">${i + 1}</span><b>${T.chordName(st.root, st.id)}</b><small>${invTag.replace(' · ', '')}</small></div><div class="cmeta">Cuerdas ${STR_NAMES[first]}–${STR_NAMES[last]}${v.minF ? ' · traste ' + v.minF : ' · al aire'}</div>`;
        const box = G.Fret.chordBox(v, { label: st.label });
        card.insertBefore(box, card.querySelector('.cmeta'));
        card.style.setProperty('--i', Math.min(shown, 18));
        card.title = v.notes.map(T.fmt).join(' ');
        card.onclick = () => { A.strum(v.midis); G.Fret.lightBox(box, 65, 1100); card.classList.add('ring'); setTimeout(() => card.classList.remove('ring'), 700); };
        grid.appendChild(card); shown++;
      });
      if (st.inv === 'all' && list.length > 6) {
        const more = document.createElement('button'); more.className = 'btn ghost more'; more.textContent = `Ver ${list.length - 6} más`;
        more.onclick = () => { st.inv = String(k); $('#k-inv').value = st.inv; render(); };
        sec.appendChild(more);
      }
      out.appendChild(sec);
    });
  }
  function renderPiano(ch) {
    const out = $('#k-out'); out.innerHTML = '';
    let all = G.Piano.voicings(st.root, st.id);
    if (st.inv !== 'all') all = all.filter(v => v.kind === 'close' && v.inv === +st.inv);
    const groups = [['close', 'Acorde cerrado (por inversión)'], ['bass', 'Bajo + acorde (más abierto)']];
    groups.forEach(([kind, title]) => {
      const list = all.filter(v => v.kind === kind); if (!list.length) return;
      const sec = document.createElement('section'); sec.className = 'cgroup';
      sec.innerHTML = `<h3>${title} <span>${list.length}</span></h3><div class="cgrid"></div>`;
      list.forEach((v, i) => {
        const card = document.createElement('button'); card.className = 'ccard';
        card.innerHTML = `<div class="chd"><span class="cnum">${i + 1}</span><b>${T.chordName(st.root, st.id)}</b><small>${v.label}</small></div><div class="cmeta">${v.names.map(T.fmt).join(' · ')}</div>`;
        const box = G.Piano.chordBox(v.midis, v.names, v.degs, { label: st.label });
        card.insertBefore(box, card.querySelector('.cmeta'));
        card.style.setProperty('--i', Math.min(i, 18));
        card.onclick = () => { A.strum(v.midis); G.Fret.lightBox(box, 65, 1100); card.classList.add('ring'); setTimeout(() => card.classList.remove('ring'), 700); };
        sec.querySelector('.cgrid').appendChild(card);
      });
      out.appendChild(sec);
    });
  }
  document.addEventListener('gsh-view', () => { if ($('#k-out')) render(); });
  G.Chords = { init, show(r, id) { st.root = r; st.id = id; st.limit = 12; const a = $('#k-root'); if (a) { a.value = r; $('#k-type').value = id; } render(); } };
})(window.GSH = window.GSH || {});
