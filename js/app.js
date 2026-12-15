/* Guitar Sound Hack · Navegación, transiciones y arranque */
(function (G) {
  'use strict';
  const tabs = ['circle', 'chords', 'neck', 'violin', 'drums', 'canto', 'help'];
  const ready = {};
  const inits = { circle: () => G.Circle.init(), chords: () => G.Chords.init(), neck: () => G.Neck.init(), violin: () => G.Violin.init(), drums: () => G.Drums.init(), canto: () => G.Canto.init(), help: () => { } };
  const STAG = '.toolbar,.stage,.panel,.ccard,.cgroup > h3,.ninfo,.neckwrap,.nbtn,.seg,.help > *,.chead';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = null, busy = null;
  const HERO = {
    circle: ['Círculo de Quintas', 'Descubre hacia dónde se resuelve cada acorde', ['Escucha', 'Explora', 'Resuelve', 'Crea']],
    chords: ['Biblioteca de Acordes', 'Cada forma de la guitarra, calculada por teoría', ['Toca', 'Compara', 'Memoriza', 'Varía']],
    neck: ['Mástil y Escalas', 'Cualquier escala o acorde, sobre todo el mástil', ['Elige', 'Visualiza', 'Escucha', 'Practica']],
    violin: ['Laboratorio de Violín', 'Afina, explora el diapasón, mantén el pulso y entrena el oído', ['Afina', 'Explora', 'Entrena', 'Practica']],
    canto: ['Laboratorio de Canto', 'Descubre tu rango, afina tu voz, practica armonías y encuentra tu tonalidad', ['Rango', 'Afina', 'Armoniza', 'Tonalidad']],
    drums: ['Laboratorio de Batería', 'Toca el kit, arma ritmos, practica rudimentos y mantén el pulso', ['Toca', 'Crea', 'Practica', 'Groove']],
    help: ['Cómo usarlo', 'Una guía rápida de cada sección', ['Explora', 'Prueba', 'Aprende', 'Comparte']]
  };
  function setHero(tab) {
    const h = document.getElementById('hero'); let d = HERO[tab]; if (!h || !d) return;
    if (tab === 'neck' && G.View && G.View.mode === 'piano') d = ['Teclado y Escalas', 'Cualquier escala o acorde, sobre todo el teclado', d[2]];
    h.querySelector('h1').textContent = d[0]; h.querySelector('p').textContent = d[1];
    h.querySelector('.kw').innerHTML = d[2].map(k => `<span>${k}</span>`).join('');
    h.classList.remove('swap'); void h.offsetWidth; h.classList.add('swap');
  }

  function moveGlow(btn) {
    const g = document.getElementById('navglow'), nav = document.getElementById('nav');
    if (!g || !btn) return;
    g.style.width = btn.offsetWidth + 'px';
    g.style.transform = `translateX(${btn.offsetLeft}px)`;
    if (btn.scrollIntoView) { const r = btn.offsetLeft - nav.clientWidth / 2 + btn.offsetWidth / 2; nav.scrollTo({ left: r, behavior: reduce ? 'auto' : 'smooth' }); }
  }
  function stagger(root) {
    let i = 0;
    root.querySelectorAll(STAG).forEach(e => { e.classList.add('stag'); e.style.setProperty('--i', Math.min(i++, 22)); });
  }
  function reveal(tab, dir, opts) {
    const next = document.getElementById('tab-' + tab);
    if (!ready[tab]) { ready[tab] = true; inits[tab](); }
    else if (tab === 'neck' && G.Neck.reset) G.Neck.reset();
    if (tab === 'chords' && opts) G.Chords.show(opts.root, opts.id);
    next.style.setProperty('--dx', (dir * 46) + 'px');
    stagger(next);
    next.classList.remove('out'); next.classList.add('active');
    if (!reduce) { next.classList.add('in'); setTimeout(() => next.classList.remove('in'), 1100); }
    current = tab; busy = null;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function go(tab, opts) {
    if (!tabs.includes(tab)) tab = 'circle';
    if (busy) return;
    if (tab === 'violin' || tab === 'drums' || tab === 'canto') document.body.dataset.inst = tab; else if (tab !== 'help') { document.body.dataset.inst = ''; G.lastTab = tab; }
    if (G.syncVsw) G.syncVsw();
    const btn = document.querySelector(`#nav button[data-tab="${tab}"]`);
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b === btn));
    moveGlow(btn);
    if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
    if (tab === current) { if (tab === 'chords' && opts) G.Chords.show(opts.root, opts.id); return; }
    const dir = current ? Math.sign(tabs.indexOf(tab) - tabs.indexOf(current)) : 0;
    const old = current ? document.getElementById('tab-' + current) : null;
    document.body.dataset.tab = tab; setHero(tab);
    if (old && !reduce) {
      busy = true;
      old.style.setProperty('--dx', (-dir * 34) + 'px');
      old.classList.add('out');
      setTimeout(() => { old.classList.remove('active', 'out'); reveal(tab, dir, opts); }, 190);
    } else {
      if (old) old.classList.remove('active');
      reveal(tab, dir, opts);
    }
  }
  G.app = { go };

  function setupInstrument() {
    const sel = document.getElementById('inst'), stat = document.getElementById('inststat');
    if (!sel) return;
    const A = G.Audio;
    const fill = () => { const f = G.View.mode === 'piano' ? 'piano' : 'guitar';
      sel.innerHTML = `<optgroup label="${A.FAMILY_LABEL[f]}">` + Object.keys(A.INSTRUMENTS).filter(k => A.INSTRUMENTS[k].fam === f).map(k => `<option value="${k}">${A.INSTRUMENTS[k].label}</option>`).join('') + '</optgroup>';
      sel.value = A.getInstrument(); };
    fill(); document.addEventListener('gsh-view', fill);
    sel.value = A.getInstrument();
    document.addEventListener('gsh-inst', () => { sel.value = A.getInstrument(); });
    sel.addEventListener('change', () => { const fam = A.INSTRUMENTS[sel.value].fam; if (fam !== G.View.mode) G.View.set(fam); });
    const vs = document.getElementById('vsw'), isV = () => ['violin', 'drums', 'canto'].includes(document.body.dataset.inst);
    const sync = () => vs.querySelectorAll('button').forEach(b => b.classList.toggle('on', isV() ? b.dataset.v === document.body.dataset.inst : b.dataset.v === G.View.mode));
    G.syncVsw = sync;
    vs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.init();
      if (b.dataset.v === 'violin' || b.dataset.v === 'drums' || b.dataset.v === 'canto') { go(b.dataset.v); return; }
      const wasV = isV(); document.body.dataset.inst = ''; G.View.set(b.dataset.v); sync();
      if (wasV) go(G.lastTab || 'neck'); });
    document.addEventListener('gsh-view', sync); sync();
    const navLab = () => { const nb = document.querySelector('#nav button[data-tab="neck"]'); if (nb) nb.textContent = G.View.mode === 'piano' ? 'Teclado y escalas' : 'Mástil y escalas';
      if (current === 'neck') setHero('neck'); };
    document.addEventListener('gsh-view', navLab); navLab();
    if (G.View.mode === 'piano' && A.INSTRUMENTS[A.getInstrument()].fam !== 'piano') A.setInstrument(A.lastFor('piano'));
    sel.value = A.getInstrument();
    sel.addEventListener('change', () => { A.init(); A.setInstrument(sel.value); });
    A.onStatus((s, msg) => {
      if (!stat) return;
      stat.textContent = s === 'loading' ? '⏳ cargando…' : s === 'ready' ? '● real' : s === 'failed' ? '⚠ sintética' : '';
      stat.title = msg; stat.dataset.s = s;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
    const vol = document.getElementById('vol');
    if (vol) vol.addEventListener('input', () => G.Audio.setVolume(+vol.value));
    setupInstrument();
    const unlock = () => { G.Audio.init(); document.removeEventListener('pointerdown', unlock); };
    document.addEventListener('pointerdown', unlock);
    window.addEventListener('resize', () => moveGlow(document.querySelector('#nav button.on')));
    go((location.hash || '#circle').slice(1));
    requestAnimationFrame(() => moveGlow(document.querySelector('#nav button.on')));
  });
})(window.GSH = window.GSH || {});
