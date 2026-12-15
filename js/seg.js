/* Selector deslizante animado para todos los grupos .seg (Guitarra/Piano/Violín, sub-secciones, etc.) */
(function () {
  let q = 0;
  function sync() {
    q = 0;
    document.querySelectorAll('.seg, .vsw').forEach(seg => {
      let g = seg.querySelector(':scope > .seg-glow');
      const on = seg.querySelector(':scope > button.on');
      if (!on || !seg.offsetWidth) { if (g) g.style.opacity = 0; return; }
      if (!g) { g = document.createElement('span'); g.className = 'seg-glow'; seg.prepend(g); seg.classList.add('sl'); seg.style.position = 'relative'; }
      const first = !g.dataset.r;
      if (first) g.style.transition = 'none';
      g.style.opacity = 1; g.style.width = on.offsetWidth + 'px'; g.style.height = on.offsetHeight + 'px';
      g.style.transform = `translate(${on.offsetLeft}px,${on.offsetTop}px)`;
      if (first) { void g.offsetWidth; g.style.transition = ''; g.dataset.r = 1; }
    });
  }
  const sched = () => { if (!q) q = requestAnimationFrame(sync); };
  new MutationObserver(sched).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  addEventListener('resize', sched); addEventListener('load', sched); sched();
})();
