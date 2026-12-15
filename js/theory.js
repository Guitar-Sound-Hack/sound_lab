/* Guitar Sound Hack · Motor de teoría musical (sin dependencias) */
(function (G) {
  'use strict';
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  const DEG = {
    '1': 0, 'b2': 1, '2': 2, '#2': 3, 'b3': 3, '3': 4, 'b4': 4, '4': 5, '#4': 6, 'b5': 6, '5': 7,
    '#5': 8, 'b6': 8, '6': 9, 'bb7': 9, 'b7': 10, '7': 11,
    'b9': 13, '9': 14, '#9': 15, '11': 17, '#11': 18, 'b13': 20, '13': 21
  };
  const ROOTS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];

  function parseNote(n) {
    const m = /^([A-Ga-g])(##|bb|#|b)?$/.exec(String(n).trim());
    if (!m) return null;
    const letter = m[1].toUpperCase();
    const acc = m[2] || '';
    const off = acc === '#' ? 1 : acc === '##' ? 2 : acc === 'b' ? -1 : acc === 'bb' ? -2 : 0;
    return { letter, acc, pc: (LETTER_PC[LETTERS.indexOf(letter)] + off + 12) % 12 };
  }
  const pcOf = n => parseNote(n).pc;
  function degNum(d) { const n = parseInt(d.replace(/[b#]/g, ''), 10); return ((n - 1) % 7) + 1; }

  /** Nombra la nota que está a `deg` de `root` con la letra correcta (Db, F#, E#, …) */
  function spell(root, deg) {
    const r = parseNote(root);
    const li = (LETTERS.indexOf(r.letter) + degNum(deg) - 1) % 7;
    const target = (r.pc + DEG[deg]) % 12;
    let diff = (target - LETTER_PC[li] + 12) % 12;
    if (diff > 6) diff -= 12;
    return LETTERS[li] + (diff > 0 ? '#'.repeat(diff) : diff < 0 ? 'b'.repeat(-diff) : '');
  }
  const spellAll = (root, degs) => degs.map(d => spell(root, d));

  /** Para mostrar: ♯ ♭ en lugar de # b */
  function fmt(n) {
    if (!n) return '';
    return String(n).replace(/^([A-G])(.*)$/, (_, l, rest) =>
      l + rest.replace(/##/g, '𝄪').replace(/bb/g, '♭♭').replace(/#/g, '♯').replace(/b/g, '♭'));
  }

  const SCALE_GROUPS = [
    ['Mayor y sus modos', [
      ['major', 'Mayor (Jónica)', ['1', '2', '3', '4', '5', '6', '7']],
      ['dorian', 'Dórica', ['1', '2', 'b3', '4', '5', '6', 'b7']],
      ['phrygian', 'Frigia', ['1', 'b2', 'b3', '4', '5', 'b6', 'b7']],
      ['lydian', 'Lidia', ['1', '2', '3', '#4', '5', '6', '7']],
      ['mixolydian', 'Mixolidia', ['1', '2', '3', '4', '5', '6', 'b7']],
      ['aeolian', 'Menor natural (Eolia)', ['1', '2', 'b3', '4', '5', 'b6', 'b7']],
      ['locrian', 'Locria', ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7']]
    ]],
    ['Menor armónica y sus modos', [
      ['harmonic-minor', 'Menor armónica', ['1', '2', 'b3', '4', '5', 'b6', '7']],
      ['phrygian-dominant', 'Frigia dominante', ['1', 'b2', '3', '4', '5', 'b6', 'b7']],
      ['locrian-13', 'Locria ♮6', ['1', 'b2', 'b3', '4', 'b5', '6', 'b7']],
      ['ionian-aug', 'Jónica aumentada', ['1', '2', '3', '4', '#5', '6', '7']],
      ['dorian-s4', 'Dórica ♯4', ['1', '2', 'b3', '#4', '5', '6', 'b7']]
    ]],
    ['Menor melódica y sus modos', [
      ['melodic-minor', 'Menor melódica', ['1', '2', 'b3', '4', '5', '6', '7']],
      ['dorian-b2', 'Dórica ♭2', ['1', 'b2', 'b3', '4', '5', '6', 'b7']],
      ['lydian-aug', 'Lidia aumentada', ['1', '2', '3', '#4', '#5', '6', '7']],
      ['lydian-dom', 'Lidia dominante', ['1', '2', '3', '#4', '5', '6', 'b7']],
      ['mixo-b6', 'Mixolidia ♭6', ['1', '2', '3', '4', '5', 'b6', 'b7']],
      ['locrian-s2', 'Locria ♯2', ['1', '2', 'b3', '4', 'b5', 'b6', 'b7']],
      ['altered', 'Alterada (Super locria)', ['1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7']]
    ]],
    ['Pentatónicas y blues', [
      ['pent-major', 'Pentatónica mayor', ['1', '2', '3', '5', '6']],
      ['pent-minor', 'Pentatónica menor', ['1', 'b3', '4', '5', 'b7']],
      ['pent-dorian', 'Pentatónica dórica', ['1', '2', 'b3', '5', '6']],
      ['pent-lydian', 'Pentatónica lidia', ['1', '2', '3', '#4', '6']],
      ['pent-mixo', 'Pentatónica mixolidia', ['1', '2', '3', '5', 'b7']],
      ['blues-minor', 'Blues menor', ['1', 'b3', '4', 'b5', '5', 'b7']],
      ['blues-major', 'Blues mayor', ['1', '2', 'b3', '3', '5', '6']]
    ]],
    ['Simétricas y de paso', [
      ['whole-tone', 'Tonos enteros', ['1', '2', '3', '#4', '#5', 'b7']],
      ['dim-wh', 'Disminuida (tono-semitono)', ['1', '2', 'b3', '4', 'b5', 'b6', '6', '7']],
      ['dim-hw', 'Disminuida (semitono-tono)', ['1', 'b2', 'b3', '3', '#4', '5', '6', 'b7']],
      ['bebop-dom', 'Bebop dominante', ['1', '2', '3', '4', '5', '6', 'b7', '7']],
      ['bebop-maj', 'Bebop mayor', ['1', '2', '3', '4', '5', 'b6', '6', '7']]
    ]],
    ['Otras', [
      ['harmonic-major', 'Mayor armónica', ['1', '2', '3', '4', '5', 'b6', '7']],
      ['double-harmonic', 'Doble armónica (bizantina)', ['1', 'b2', '3', '4', '5', 'b6', '7']],
      ['hungarian-minor', 'Menor húngara', ['1', '2', 'b3', '#4', '5', 'b6', '7']]
    ]]
  ];
  const SCALES = {};
  SCALE_GROUPS.forEach(g => g[1].forEach(s => { SCALES[s[0]] = { id: s[0], name: s[1], degs: s[2] }; }));

  // opt = tonos que se pueden omitir al armar voicings
  const CHORD_GROUPS = [
    ['Tríadas', [
      ['maj', '', 'Mayor', ['1', '3', '5'], []],
      ['m', 'm', 'Menor', ['1', 'b3', '5'], []],
      ['dim', '°', 'Disminuido', ['1', 'b3', 'b5'], []],
      ['aug', '+', 'Aumentado', ['1', '3', '#5'], []],
      ['sus2', 'sus2', 'Suspendido 2', ['1', '2', '5'], []],
      ['sus4', 'sus4', 'Suspendido 4', ['1', '4', '5'], []],
      ['5', '5', 'Power chord (5)', ['1', '5'], []]
    ]],
    ['Sextas y añadidos', [
      ['6', '6', 'Sexta', ['1', '3', '5', '6'], ['5']],
      ['m6', 'm6', 'Menor con sexta', ['1', 'b3', '5', '6'], ['5']],
      ['69', '6/9', 'Sexta con novena', ['1', '3', '5', '6', '9'], ['5']],
      ['add9', 'add9', 'Add9', ['1', '3', '5', '9'], ['5']],
      ['madd9', 'm(add9)', 'Menor add9', ['1', 'b3', '5', '9'], ['5']]
    ]],
    ['Séptimas', [
      ['7', '7', 'Dominante 7', ['1', '3', '5', 'b7'], ['5']],
      ['maj7', 'maj7', 'Mayor 7', ['1', '3', '5', '7'], ['5']],
      ['m7', 'm7', 'Menor 7', ['1', 'b3', '5', 'b7'], ['5']],
      ['m7b5', 'm7♭5', 'Semidisminuido', ['1', 'b3', 'b5', 'b7'], []],
      ['dim7', '°7', 'Disminuido 7', ['1', 'b3', 'b5', 'bb7'], []],
      ['mmaj7', 'm(maj7)', 'Menor con 7ª mayor', ['1', 'b3', '5', '7'], ['5']],
      ['7sus4', '7sus4', 'Dominante sus4', ['1', '4', '5', 'b7'], ['5']],
      ['aug7', '7♯5', 'Dominante aumentado', ['1', '3', '#5', 'b7'], []],
      ['7b5', '7♭5', 'Dominante ♭5', ['1', '3', 'b5', 'b7'], []],
      ['maj7s5', 'maj7♯5', 'Mayor 7 aumentado', ['1', '3', '#5', '7'], []]
    ]],
    ['Extensiones y alterados', [
      ['9', '9', 'Dominante 9', ['1', '3', '5', 'b7', '9'], ['5']],
      ['maj9', 'maj9', 'Mayor 9', ['1', '3', '5', '7', '9'], ['5']],
      ['m9', 'm9', 'Menor 9', ['1', 'b3', '5', 'b7', '9'], ['5']],
      ['11', 'm11', 'Menor 11', ['1', 'b3', '5', 'b7', '9', '11'], ['5', '9']],
      ['13', '13', 'Dominante 13', ['1', '3', '5', 'b7', '9', '13'], ['5', '9']],
      ['7b9', '7♭9', 'Dominante ♭9', ['1', '3', '5', 'b7', 'b9'], ['5']],
      ['7s9', '7♯9', 'Dominante ♯9', ['1', '3', '5', 'b7', '#9'], ['5']],
      ['7s11', '7♯11', 'Dominante ♯11', ['1', '3', '5', 'b7', '#11'], ['5']],
      ['7b13', '7♭13', 'Dominante ♭13', ['1', '3', '5', 'b7', 'b13'], ['5']],
      ['7b9b13', '7(♭9 ♭13)', 'Dominante ♭9 ♭13', ['1', '3', 'b7', 'b9', 'b13'], []],
      ['maj7s11', 'maj7♯11', 'Mayor 7 ♯11', ['1', '3', '5', '7', '#11'], ['5']]
    ]]
  ];
  const CHORDS = {};
  CHORD_GROUPS.forEach(g => g[1].forEach(c => { CHORDS[c[0]] = { id: c[0], sym: c[1], name: c[2], degs: c[3], opt: c[4] }; }));

  const TUNING = [40, 45, 50, 55, 59, 64];          // E A D G B E (cuerda 6 → 1)
  const TUNING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'];
  const NAMES_MIX = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

  const chordName = (root, id) => fmt(root) + CHORDS[id].sym;
  const chordNotes = (root, id) => spellAll(root, CHORDS[id].degs);
  const scaleNotes = (root, id) => spellAll(root, SCALES[id].degs);

  /** Armonía diatónica por terceras apiladas (escalas de 7 notas) */
  function diatonic(root, scaleId) {
    const degs = SCALES[scaleId].degs;
    if (degs.length !== 7) return null;
    const notes = scaleNotes(root, scaleId);
    const pcs = notes.map(pcOf);
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    const out = [];
    for (let i = 0; i < 7; i++) {
      const tri = [0, 2, 4].map(k => pcs[(i + k) % 7]);
      const sev = [0, 2, 4, 6].map(k => pcs[(i + k) % 7]);
      const iv = a => a.map(p => (p - a[0] + 12) % 12).join(',');
      const triMap = { '0,4,7': 'maj', '0,3,7': 'm', '0,3,6': 'dim', '0,4,8': 'aug' };
      const sevMap = {
        '0,4,7,11': 'maj7', '0,3,7,10': 'm7', '0,4,7,10': '7', '0,3,6,10': 'm7b5',
        '0,3,6,9': 'dim7', '0,3,7,11': 'mmaj7', '0,4,8,11': 'maj7s5', '0,4,8,10': 'aug7'
      };
      const t = triMap[iv(tri)] || null, s = sevMap[iv(sev)] || null;
      let rn = romans[i];
      const minorish = t === 'm' || t === 'dim';
      if (minorish) rn = rn.toLowerCase();
      if (t === 'dim') rn += '°'; if (t === 'aug') rn += '+';
      out.push({ degree: i + 1, root: notes[i], roman: rn, tri: t, sev: s,
        triNotes: [0, 2, 4].map(k => notes[(i + k) % 7]),
        sevNotes: [0, 2, 4, 6].map(k => notes[(i + k) % 7]) });
    }
    return out;
  }

  /* ---------- Voicings de guitarra (generados, no tabulados) ---------- */
  const _vcache = {};
  function voicings(root, chordId) {
    const key = root + '|' + chordId;
    if (_vcache[key]) return _vcache[key];
    const ch = CHORDS[chordId];
    const names = spellAll(root, ch.degs);
    const pcs = names.map(pcOf);
    const rootPc = pcs[0];
    const degByPc = {}; ch.degs.forEach((d, i) => { degByPc[pcs[i]] = d; });
    const required = ch.degs.filter(d => !ch.opt.includes(d)).map(d => pcs[ch.degs.indexOf(d)]);
    const minStrings = ch.degs.length === 2 ? 2 : Math.min(ch.degs.length, 4) > 3 ? 4 : 3;
    const found = new Map();

    for (let w = 0; w <= 12; w++) {
      const lo = Math.max(w, 1), hi = w + 4;
      const opts = [];
      for (let s = 0; s < 6; s++) {
        const o = [-1];
        if (w <= 2 && degByPc[TUNING[s] % 12] !== undefined) o.push(0);
        for (let f = lo; f <= hi; f++) if (degByPc[(TUNING[s] + f) % 12] !== undefined) o.push(f);
        opts.push(o);
      }
      const cur = new Array(6).fill(-1);
      (function dfs(s) {
        if (s === 6) {
          const played = cur.map((f, i) => f >= 0 ? i : -1).filter(i => i >= 0);
          if (played.length < minStrings) return;
          if (played[played.length - 1] - played[0] + 1 !== played.length) return; // sin mudas internas
          const have = new Set(played.map(i => (TUNING[i] + cur[i]) % 12));
          if (!required.every(p => have.has(p))) return;
          const fretted = played.map(i => cur[i]).filter(f => f > 0);
          const minF = fretted.length ? Math.min(...fretted) : 0;
          const maxF = fretted.length ? Math.max(...fretted) : 0;
          if (maxF - minF > 3) return;
          if (maxF > 4 && cur.some(f => f === 0)) return; // cuerdas al aire solo en posición baja
          const k = cur.join(',');
          if (found.has(k)) return;
          const bassPc = (TUNING[played[0]] + cur[played[0]]) % 12;
          const bassDeg = degByPc[bassPc];
          const inv = ch.degs.indexOf(bassDeg);
          found.set(k, {
            frets: cur.slice(), strings: played, minF, maxF, span: maxF - minF,
            bassDeg, inv: inv < 0 ? 9 : inv, root, chordId,
            midis: played.map(i => TUNING[i] + cur[i]),
            degs: played.map(i => degByPc[(TUNING[i] + cur[i]) % 12]),
            notes: played.map(i => names[ch.degs.indexOf(degByPc[(TUNING[i] + cur[i]) % 12])]),
            score: 0
          });
          return;
        }
        for (const f of opts[s]) { cur[s] = f; dfs(s + 1); }
        cur[s] = -1;
      })(0);
    }
    const all = [...found.values()];
    all.forEach(v => {
      const open = v.frets.filter(f => f === 0).length;
      v.score = v.strings.length * 2 + new Set(v.degs).size * 2.5 - v.span * 1.5 - v.minF * 0.45 + (v.inv === 0 ? 2 : 0) + open * 0.6;
    });
    all.sort((a, b) => b.score - a.score || a.minF - b.minF);
    _vcache[key] = all;
    return all;
  }
  /** Mejor voicing para sonar el acorde */
  function bestVoicing(root, chordId) {
    const v = voicings(root, chordId);
    const rp = v.filter(x => x.inv === 0 && x.minF <= 7);
    return (rp[0] || v[0] || null);
  }

  /** Voicing de respaldo: apila notas desde la octava 3 */
  function stackMidis(root, chordId, base = 48) {
    const pcs = chordNotes(root, chordId).map(pcOf);
    const out = []; let prev = base - 1;
    pcs.forEach(pc => { let m = prev + 1; while (m % 12 !== pc) m++; out.push(m); prev = m; });
    return out;
  }

  const midiName = (m, names = NAMES_MIX) => names[m % 12] + (Math.floor(m / 12) - 1);

  G.T = { LETTERS, ROOTS, DEG, parseNote, pcOf, spell, spellAll, fmt, SCALE_GROUPS, SCALES, CHORD_GROUPS, CHORDS,
    TUNING, TUNING_NAMES, NAMES_MIX, NAMES_SHARP, NAMES_FLAT, chordName, chordNotes, scaleNotes, diatonic,
    voicings, bestVoicing, stackMidis, midiName };
  if (typeof module !== 'undefined') module.exports = G.T;
})(typeof window !== 'undefined' ? (window.GSH = window.GSH || {}) : (global.GSH = {}));
