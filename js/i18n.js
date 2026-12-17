/* Guitar Sound Hack · selector de idioma (ES por defecto, EN, PT). Traductor en tiempo de ejecución sobre el DOM. */
(function () {
  'use strict';
  var G = window.GSH = window.GSH || {};
  var D = G.I18N_DICT || {};
  var LANGS = { es: 0, en: 1, pt: 2 };
  var lang = 'es';
  var norm = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };
  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  var TXT = new WeakMap();   // text node -> {es, set}
  var ATT = new WeakMap();   // element -> {attr:{es,set}}
  var busy = false;

  /* plantillas con números: "Ver 18 más" -> "Ver # más" */
  var TPL = {}, GLOS = [];
  Object.keys(D).forEach(function (k) {
    if (/\d/.test(k)) TPL[k.replace(/\d+/g, '#')] = D[k];
    var w = k.split(' ').length;
    if (w <= 3 && !/[\d·→▶●⚠]/.test(k) && k.length > 3 && D[k][0] !== k) GLOS.push(k);
  });
  GLOS.sort(function (a, b) { return b.length - a.length; });
  var GRE = null;
  function glosRe() {
    if (GRE) return GRE;
    GRE = GLOS.map(function (k) {
      return { k: k, re: new RegExp('(^|[^A-Za-zÀ-ÿ])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ÿ])', 'g') };
    });
    return GRE;
  }

  function look(key, li) {
    var e = D[key]; if (e) return e[li - 1];
    if (/\d/.test(key)) {
      var nums = key.match(/\d+/g), t = TPL[key.replace(/\d+/g, '#')];
      if (t) { var i = 0; return t[li - 1].replace(/\d+|#/g, function (m) { return nums[i++] || m; }); }
    }
    return null;
  }
  function tr(core, li) {
    var r = look(core, li); if (r != null) return r;
    if (core.indexOf(' · ') > 0) {
      var parts = core.split(' · '), ch = false;
      var o = parts.map(function (p) { var x = tr(p, li); if (x !== p) ch = true; return x; });
      if (ch) return o.join(' · ');
    }
    var m = core.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    if (m && m[1]) { var a = tr(m[1], li), b = tr(m[2], li); if (a !== m[1] || b !== m[2]) return a + ' (' + b + ')'; }
    var out = core, hit = false;
    glosRe().forEach(function (g) {
      g.re.lastIndex = 0;
      if (g.re.test(out)) { g.re.lastIndex = 0; hit = true; out = out.replace(g.re, function (_, p) { return p + D[g.k][li - 1]; }); }
    });
    return hit ? out : core;
  }
  function trStr(s, li) {
    var mm = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); if (!mm[2]) return s;
    var core = norm(mm[2]), r = tr(core, li);
    return r === core ? s : mm[1] + r + mm[3];
  }

  function skip(el) {
    for (; el && el.nodeType === 1; el = el.parentNode) {
      var t = el.nodeName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || t === 'CODE' || t === 'PRE') return true;
      if (el.hasAttribute && el.hasAttribute('data-i18n-skip')) return true;
    }
    return false;
  }
  function doText(n) {
    var rec = TXT.get(n), cur = n.data;
    if (!rec || cur !== rec.set) { rec = { es: cur, set: cur }; TXT.set(n, rec); }
    var li = LANGS[lang], nv = li ? trStr(rec.es, li) : rec.es;
    if (nv !== cur) n.data = nv;
    rec.set = n.data;
  }
  function doEl(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i]; if (!el.hasAttribute(a)) continue;
      var m = ATT.get(el); if (!m) { m = {}; ATT.set(el, m); }
      var cur = el.getAttribute(a), rec = m[a];
      if (!rec || cur !== rec.set) { rec = m[a] = { es: cur, set: cur }; }
      var li = LANGS[lang], nv = li ? trStr(rec.es, li) : rec.es;
      if (nv !== cur) el.setAttribute(a, nv);
      rec.set = nv;
    }
  }
  function walk(root) {
    if (!root || skip(root.nodeType === 1 ? root : root.parentNode)) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doEl(root);
    var w = document.createTreeWalker(root, 5, {
      acceptNode: function (n) {
        if (n.nodeType === 1) return (n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.nodeName === 'TEXTAREA' || n.hasAttribute('data-i18n-skip')) ? 2 : 1;
        return 1;
      }
    });
    var n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
  }

  var mo = null;
  function onMut(list) {
    if (busy) return;
    busy = true;
    try {
      list.forEach(function (r) {
        if (r.type === 'childList') r.addedNodes.forEach(function (n) { walk(n); });
        else if (r.type === 'characterData') { if (!skip(r.target.parentNode)) doText(r.target); }
        else if (r.type === 'attributes') { if (!skip(r.target)) doEl(r.target); }
      });
    } finally { busy = false; }
    mo.takeRecords();
  }
  function apply() {
    busy = true;
    try { walk(document.body); doEl(document.documentElement); translateHead(); }
    finally { busy = false; }
    if (mo) mo.takeRecords();
  }
  var HEAD = null;
  function translateHead() {
    if (!HEAD) {
      var md = document.querySelector('meta[name=description]');
      HEAD = { title: document.title, md: md, mdv: md ? md.content : '' };
    }
    var li = LANGS[lang];
    document.title = li ? trStr(HEAD.title, li) : HEAD.title;
    if (HEAD.md) HEAD.md.content = HEAD.mdv;
  }

  function flag(c) {
    var s = '<svg viewBox="0 0 30 20" width="24" height="16" aria-hidden="true" focusable="false">';
    if (c === 'es') s += '<rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/>';
    else if (c === 'en') { s += '<rect width="30" height="20" fill="#fff"/>'; for (var i = 0; i < 7; i++) s += '<rect y="' + (i * 20 / 7 * 2).toFixed(2) + '" width="30" height="' + (20 / 13).toFixed(2) + '" fill="#b22234"/>'; s += '<rect width="13" height="' + (20 * 7 / 13).toFixed(2) + '" fill="#3c3b6e"/>'; for (var r = 0; r < 4; r++) for (var q = 0; q < 5; q++) s += '<circle cx="' + (1.7 + q * 2.4 + (r % 2 ? 1.2 : 0)).toFixed(1) + '" cy="' + (1.6 + r * 2.4).toFixed(1) + '" r=".55" fill="#fff"/>'; }
    else s += '<rect width="30" height="20" fill="#009b3a"/><path d="M15 2.2L27.2 10L15 17.8L2.8 10Z" fill="#fedf00"/><circle cx="15" cy="10" r="4.4" fill="#002776"/><path d="M10.9 9.1Q15 8 19.1 11.2" stroke="#fff" stroke-width=".9" fill="none"/>';
    return s + '</svg>';
  }
  var NAMES = { es: 'Español', en: 'English (US)', pt: 'Português' };
  function buildSel() {
    var h = document.querySelector('header.top'); if (!h || document.getElementById('lsw')) return;
    var box = document.createElement('div');
    box.className = 'lsw'; box.id = 'lsw'; box.setAttribute('role', 'group'); box.setAttribute('data-i18n-skip', '');
    ['es', 'en', 'pt'].forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.l = c;
      b.title = NAMES[c]; b.setAttribute('aria-label', NAMES[c]); b.innerHTML = flag(c);
      b.addEventListener('click', function () { setLang(c); });
      box.appendChild(b);
    });
    h.appendChild(box);
  }
  function mark() {
    var b = document.querySelectorAll('#lsw button');
    for (var i = 0; i < b.length; i++) { var on = b[i].dataset.l === lang; b[i].classList.toggle('on', on); b[i].setAttribute('aria-pressed', on); }
  }
  function setLang(l) {
    if (!(l in LANGS)) l = 'es';
    lang = l;
    try { localStorage.setItem('gsh-lang', l); } catch (e) {}
    document.documentElement.lang = l;
    apply(); mark();
    try { document.dispatchEvent(new CustomEvent('gsh-lang', { detail: l })); } catch (e) {}
  }
  G.setLang = setLang; G.getLang = function () { return lang; };
  G.t = function (s) { var li = LANGS[lang]; return li ? trStr(s, li) : s; };

  function init() {
    buildSel();
    var saved = 'es'; try { saved = localStorage.getItem('gsh-lang') || 'es'; } catch (e) {}
    mo = new MutationObserver(onMut);
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    setLang(saved in LANGS ? saved : 'es');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})();
