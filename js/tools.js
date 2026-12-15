/* Guitar Sound Hack · Metrónomo y Afinador de guitarra como paneles flotantes junto al PAD */
(function (G) {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NM = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], nameOf = m => NM[((Math.round(m) % 12) + 12) % 12], octOf = m => Math.floor(Math.round(m) / 12) - 1;
  const TUNINGS = [
    ['Estándar (E A D G B E)', [40, 45, 50, 55, 59, 64]],
    ['Drop D', [38, 45, 50, 55, 59, 64]], ['Double Drop D', [38, 45, 50, 55, 59, 62]], ['Drop C', [36, 43, 48, 53, 57, 62]], ['Drop B', [35, 42, 47, 52, 56, 61]], ['Drop A', [33, 40, 45, 50, 54, 59]],
    ['Medio tono abajo (E♭)', [39, 44, 49, 54, 58, 63]], ['Un tono abajo (D)', [38, 43, 48, 53, 57, 62]], ['Dos tonos abajo (C)', [36, 41, 46, 51, 55, 60]],
    ['DADGAD', [38, 45, 50, 55, 57, 62]], ['Open G (D G D G B D)', [38, 43, 50, 55, 59, 62]], ['Open D (D A D F♯ A D)', [38, 45, 50, 54, 57, 62]], ['Open E (E B E G♯ B E)', [40, 47, 52, 56, 59, 64]], ['Open A (E A E A C♯ E)', [40, 45, 52, 57, 61, 64]], ['Open C (C G C G C E)', [36, 43, 48, 55, 60, 64]],
    ['Bajo 4 cuerdas (E A D G)', [28, 33, 38, 43]], ['Bajo 5 cuerdas (B E A D G)', [23, 28, 33, 38, 43]], ['Ukulele (G C E A)', [67, 60, 64, 69]]
  ];
  const S = { tun: +(localStorage.getItem('gsh-tun') || 0) };
  let pop, anchor, kind = null, tsm = null, mr = 0;
  const V = () => G.Violin;

  function metHTML() {
    return `<h4>Metrónomo</h4>${V().hudWrap('x-mh', '<div class="vn-bignote" id="x-bpm">80</div><b id="x-name"></b><span>BPM</span>')}
      <div class="x-row"><button class="btn ghost" data-d="-1">−</button><input type="range" id="x-range" min="30" max="240" class="vn-wide"><button class="btn ghost" data-d="1">+</button></div>
      <div class="x-row"><button class="btn vn-go" id="x-go">▶ Iniciar</button><button class="btn ghost" id="x-tap">👆 Tap</button></div>
      <div class="x-row"><label class="ctl">Pulsos <select id="x-beats">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 12].map(n => `<option>${n}</option>`).join('')}</select></label>
      <label class="ctl">Subdiv. <select id="x-sub"><option value="1">♩</option><option value="2">♪♪</option><option value="3">tresillo</option><option value="4">♬♬</option></select></label></div>`;
  }
  function tunHTML() {
    return `<h4>Afinador de guitarra</h4>
      <div class="x-row"><button class="btn vn-micbtn" id="x-mic">🎤 Activar micrófono</button></div>
      <label class="ctl">Afinación <select id="x-tuning">${TUNINGS.map((t, i) => `<option value="${i}">${t[0]}</option>`).join('')}</select></label>
      ${V().hudWrap('x-th', '<div class="vn-bignote" id="x-tn">–</div><b id="x-tc">— ¢</b><span id="x-hz">— Hz</span><em id="x-hint"></em>')}
      <div class="vn-strings" id="x-strs"></div><p class="muted" id="x-note">Toca una cuerda al aire. Pulsa una cuerda de abajo para oír su nota de referencia.</p>`;
  }
  function strs() { const T = TUNINGS[S.tun][1]; $('#x-strs').innerHTML = T.map((m, i) => `<span data-m="${m}" role="button"><i class="vn-sline"></i><b>${nameOf(m)}</b><small>${nameOf(m)}${octOf(m)}</small></span>`).join(''); }

  /* ---- metrónomo ---- */
  function metUI() {
    if (kind !== 'met' || !$('#x-bpm')) return; const M = V().Met, v = V();
    $('#x-bpm').textContent = M.bpm; $('#x-name').textContent = v.tName(M.bpm); $('#x-range').value = M.bpm; $('#x-range').style.setProperty('--p', ((M.bpm - 30) / 210 * 100) + '%');
    $('#x-go').textContent = M.on ? '■ Detener' : '▶ Iniciar'; $('#x-go').classList.toggle('on', M.on);
    v.paintSegs('x-mh', 0, Math.round((M.bpm - 30) / 210 * 44), i => `hsl(${190 + i * 2.6},90%,66%)`);
    const arm = $('#x-arm'); if (arm && !M.on) { arm.style.transition = 'transform .5s'; arm.style.transform = 'rotate(0deg)'; }
    $$('#x-leds .mled').forEach(l => l.classList.remove('now'));
  }
  function leds() { const M = V().Met, g = $('#x-leds'); if (!g) return; while (M.acc.length < M.beats) M.acc.push(1); M.acc.length = M.beats; g.innerHTML = M.acc.map((a, i) => { const q = V().hpt(i * 360 / M.beats, 72); return `<circle class="mled a${a}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${M.beats > 8 ? 4 : 5.5}"/>`; }).join(''); }
  let side = 1;
  document.addEventListener('gsh-met-ui', metUI);
  document.addEventListener('gsh-met', e => {
    if (kind !== 'met' || !$('#x-arm')) return; const { beat, muted } = e.detail, M = V().Met, arm = $('#x-arm');
    $$('#x-leds .mled').forEach((l, i) => l.classList.toggle('now', i === beat && !muted));
    if (beat < 0) { arm.style.transition = 'transform .5s'; arm.style.transform = 'rotate(0deg)'; return; }
    side = -side; arm.style.transition = `transform ${60 / M.bpm}s cubic-bezier(.37,0,.63,1)`; arm.style.transform = `rotate(${side * 28}deg)`;
    const f = $('#x-mh-fl'); if (f) { f.classList.remove('go'); void f.getBoundingClientRect(); f.classList.add('go'); f.dataset.a = M.acc[beat] === 2 ? 1 : 0; }
  });
  function openMet() {
    const v = V(), M = v.Met; pop.innerHTML = metHTML();
    v.buildHud('x-mh', { n: 45, sweep: 270, start: -135, labels: [[0, '30'], [.25, '82'], [.5, '135'], [.75, '187'], [1, '240']], l2: '<g id="x-leds"></g><g id="x-arm" style="transform-origin:200px 200px"><rect x="196" y="86" width="8" height="26" rx="4" fill="#67e8f9" style="filter:drop-shadow(0 0 8px #67e8f9)"/></g>' });
    $('#x-beats').value = M.beats; $('#x-sub').value = M.sub; leds(); metUI();
    pop.onclick = e => {
      const d = e.target.closest('[data-d]'); if (d) { M.bpm = Math.max(30, Math.min(240, M.bpm + +d.dataset.d)); metUI(); try { localStorage.setItem('gsh-vn-bpm', JSON.stringify(M.bpm)); } catch (x) { } return; }
      if (e.target.closest('#x-go')) { M.on ? M.stop() : M.start(); metUI(); }
      if (e.target.closest('#x-tap')) { const n = performance.now(); M.taps = (M.taps || []).filter(t => n - t < 2500); M.taps.push(n); if (M.taps.length > 1) { const iv = []; for (let i = 1; i < M.taps.length; i++) iv.push(M.taps[i] - M.taps[i - 1]); M.bpm = Math.max(30, Math.min(240, Math.round(60000 / (iv.reduce((a, b) => a + b, 0) / iv.length)))); metUI(); } }
    };
    $('#x-range').oninput = e => { M.bpm = +e.target.value; metUI(); };
    $('#x-beats').onchange = e => { M.beats = +e.target.value; M.acc = Array.from({ length: M.beats }, (_, i) => i === 0 ? 2 : 1); leds(); };
    $('#x-sub').onchange = e => { M.sub = +e.target.value; };
  }

  /* ---- afinador ---- */
  function nearest(m) { const T = TUNINGS[S.tun][1]; return T.reduce((b, x) => Math.abs(x - m) < Math.abs(b - m) ? x : b, T[0]); }
  function tunCb(r) {
    if (kind !== 'tun' || !$('#x-th')) return; let target = null, cents = null;
    if (r) { target = nearest(r.m); cents = (r.m - target) * 100; }
    $('#x-tn').textContent = target == null ? '–' : nameOf(target) + octOf(target);
    $('#x-tc').textContent = cents == null ? '— ¢' : (cents > 0 ? '+' : '') + cents.toFixed(0) + ' ¢';
    $('#x-hz').textContent = r ? r.f.toFixed(1) + ' Hz' : '— Hz';
    const ok = cents != null && Math.abs(cents) <= 5; $('#x-hint').textContent = cents == null ? '' : ok ? '✓ afinada' : cents > 0 ? '↓ baja un poco' : '↑ sube un poco'; $('#x-hint').className = ok ? 'ok' : '';
    $$('#x-strs span').forEach(s => s.classList.toggle('on', target != null && +s.dataset.m === target));
    tsm.set(cents == null ? null : Math.max(-50, Math.min(50, cents)));
  }
  function openTun() {
    const v = V(); pop.innerHTML = tunHTML(); v.buildHud('x-th', { n: v.TSEG, sweep: 270, start: -135, labels: v.TUNLAB, leds: 36, l1: v.needleL1('x-th') });
    tsm = v.makeTunerSm('x-th'); tsm.set(null); $('#x-tuning').value = S.tun; strs();
    $('#x-tuning').onchange = e => { S.tun = +e.target.value; try { localStorage.setItem('gsh-tun', S.tun); } catch (x) { } strs(); };
    $('#x-strs').onclick = e => { const b = e.target.closest('span[data-m]'); if (b && G.Audio) { G.Audio.init(); G.Audio.note(+b.dataset.m, 0, .8, 2.6); } };
    const btn = $('#x-mic'); btn.classList.toggle('on', v.Mic.on); btn.textContent = v.Mic.on ? '■ Apagar micrófono' : '🎤 Activar micrófono';
    btn.onclick = async () => { if (v.Mic.on) v.Mic.stop(); else { const ok = await v.Mic.start(55); if (!ok) $('#x-note').textContent = '⚠ No pude usar el micrófono. Permite el acceso en el navegador.'; else { v.Mic.cbs.add(tunCb); } } btn.classList.toggle('on', v.Mic.on); btn.textContent = v.Mic.on ? '■ Apagar micrófono' : '🎤 Activar micrófono'; };
    if (v.Mic.on) { v.Mic.fmin = 55; v.Mic.cbs.add(tunCb); }
  }
  function closeAll() { const v = V(); if (kind === 'tun') { v.Mic.cbs.delete(tunCb); if (v.Mic.on) v.Mic.stop(); } kind = null; }   // el metrónomo sigue sonando al cerrar el panel
  function place() {
    if (!anchor) return; const r = anchor.getBoundingClientRect(), w = Math.min(340, innerWidth - 16);
    pop.style.width = w + 'px'; pop.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px'; pop.style.maxHeight = (innerHeight - 16) + 'px'; pop.style.overflowY = 'auto';
    const ph = Math.min(pop.scrollHeight, innerHeight - 16); pop.style.top = Math.max(8, Math.min(r.bottom + 8, innerHeight - ph - 8)) + 'px';
  }
  function toggle(b) {
    const k = b.dataset.t; if (!pop.hidden && kind === k && anchor === b) { pop.hidden = true; closeAll(); sync(); return; }
    closeAll(); anchor = b; kind = k; pop.hidden = false; (k === 'met' ? openMet : openTun)(); place(); sync();
  }
  function sync() { $$('.toolbtn').forEach(b => b.classList.toggle('on', (b.dataset.t === 'met' && V() && V().Met.on) || (!pop.hidden && kind === b.dataset.t && anchor === b))); }
  function ensure() {
    $$('#tab-circle .toolbar, #tab-chords .toolbar, #tab-neck .toolbar:not(.mtool)').forEach(tb => {
      const pad = tb.querySelector('.padbtn'); if (!pad || tb.querySelector('.toolbtn')) return;
      [['met', '⏱ Metrónomo'], ['tun', '🎸 Afinador']].forEach(([t, label]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'toolbtn'; b.dataset.t = t; b.textContent = label; tb.insertBefore(b, pad); });
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    pop = document.createElement('div'); pop.className = 'padpop toolpop'; pop.hidden = true; document.body.appendChild(pop);
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.toolbtn'); if (b) toggle(b); });
    document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.toolbtn') && !e.target.closest('.dd-list')) { pop.hidden = true; closeAll(); sync(); } });
    window.addEventListener('resize', () => { if (!pop.hidden) place(); }); window.addEventListener('scroll', () => { if (!pop.hidden) place(); }, true);
    new MutationObserver(() => { if (document.body.dataset.tab === 'violin' && !pop.hidden) { pop.hidden = true; closeAll(); } }).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
    ensure(); new MutationObserver(ensure).observe(document.querySelector('main'), { childList: true, subtree: true }); setInterval(sync, 700);
  });
})(window.GSH = window.GSH || {});
