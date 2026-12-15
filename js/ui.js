/* Guitar Sound Hack · Menús desplegables propios (cristal oscuro) que reemplazan a los <select> nativos */
(function () {
  'use strict';
  let open = null;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function close() { if (!open) return; open.list.classList.remove('on'); open.btn.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!open || !open.list.classList.contains('on')) { } }, 0); const l = open.list; setTimeout(() => l.remove(), 160); open = null; }
  function enhance(sel) {
    if (sel.dataset.dd) return; sel.dataset.dd = '1'; sel.classList.add('dd-native');
    const wrap = mk('span', 'dd'), btn = mk('button', 'dd-btn'); btn.type = 'button'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const lab = mk('span', 'dd-lab'), car = mk('i', 'dd-car'); btn.append(lab, car); wrap.append(btn);
    sel.after(wrap); wrap.append(sel);
    const sync = () => { const o = sel.options[sel.selectedIndex]; lab.textContent = o ? o.textContent : ''; };
    const items = () => [...sel.querySelectorAll('option')];
    function openList() {
      if (open) close();
      const list = mk('div', 'dd-list'); list.setAttribute('role', 'listbox'); let cur = null;
      const add = (o, par) => { const b = mk('button', 'dd-opt' + (o.selected ? ' sel' : '') + (o.disabled ? ' dis' : ''), o.textContent); b.type = 'button'; b.setAttribute('role', 'option'); b.dataset.i = o.index;
        if (o.selected) { cur = b; b.prepend(mk('i', 'dd-chk', '✓')); }
        b.addEventListener('click', () => { if (o.disabled) return; sel.selectedIndex = o.index; sel.dispatchEvent(new Event('change', { bubbles: true })); sync(); close(); btn.focus(); }); par.appendChild(b); };
      [...sel.children].forEach(ch => {
        if (ch.tagName === 'OPTGROUP') { list.appendChild(mk('div', 'dd-grp', ch.label)); [...ch.children].forEach(o => add(o, list)); } else add(ch, list);
      });
      document.body.appendChild(list);
      const r = btn.getBoundingClientRect(), vh = innerHeight;
      list.style.minWidth = Math.max(r.width, 150) + 'px';
      const lh = Math.min(list.scrollHeight, vh * 0.55); list.style.maxHeight = (vh * 0.55) + 'px';
      let top = r.bottom + 6; if (top + lh > vh - 8) top = Math.max(8, r.top - lh - 6);
      list.style.top = top + 'px'; list.style.left = Math.min(r.left, innerWidth - list.offsetWidth - 8) + 'px';
      requestAnimationFrame(() => list.classList.add('on')); if (cur) cur.scrollIntoView({ block: 'nearest' });
      btn.setAttribute('aria-expanded', 'true'); open = { list, btn, sel };
    }
    btn.addEventListener('click', e => { e.stopPropagation(); open && open.btn === btn ? close() : openList(); });
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) { openList(); return; } }
      if (open && open.btn === btn) {
        const opts = [...open.list.querySelectorAll('.dd-opt:not(.dis)')]; let k = opts.findIndex(x => x.classList.contains('hot')); if (k < 0) k = opts.findIndex(x => x.classList.contains('sel'));
        if (e.key === 'ArrowDown') k = Math.min(opts.length - 1, k + 1); else if (e.key === 'ArrowUp') k = Math.max(0, k - 1); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (opts[k]) opts[k].click(); return; } else if (e.key === 'Escape') { close(); return; } else return;
        e.preventDefault(); opts.forEach(x => x.classList.remove('hot')); opts[k].classList.add('hot'); opts[k].scrollIntoView({ block: 'nearest' });
      }
    });
    sel.addEventListener('change', sync);
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true });
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(sel, 'value', { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); sync(); }, configurable: true });
    sel.disabled && wrap.classList.add('off'); sync();
  }
  function scan(root) { (root || document).querySelectorAll('select:not([data-dd])').forEach(enhance); }
  document.addEventListener('pointerdown', e => { if (open && !open.list.contains(e.target) && !open.btn.contains(e.target)) close(); }, true);
  window.addEventListener('resize', close); window.addEventListener('scroll', e => { if (open && !open.list.contains(e.target)) close(); }, true);
  document.addEventListener('DOMContentLoaded', () => {
    scan(); new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.tagName === 'SELECT') enhance(n); else if (n.querySelector) scan(n); } }); }).observe(document.body, { childList: true, subtree: true });
  });
})();
