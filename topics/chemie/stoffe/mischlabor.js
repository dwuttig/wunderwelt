/* Unterthema: Chemie › Stoffe › Mischlabor
   Eine 2D-Werkbank: Haushaltsstoffe aus dem Inventar in drei Gläser ziehen und zusehen,
   was passiert: Farben ändern sich, es sprudelt, Öl bildet eine Schicht.
   Rotkohlsaft zeigt mit seiner Farbe, ob etwas sauer oder eine Base ist.
   Die Rechnung steckt in js/engine/mixing.js. Alles ist harmlos, aber nur ein Modell. */
(function (WW) {
  'use strict';
  const { node, kit } = WW;

  /* ---------- Kachelbild: drei Gläser in den Farben der Skala ---------- */
  function art(scene) {
    const g = scene.add(node());
    const cup = (x, color) => {
      kit.lathe(g, [[0.001, -0.8], [0.5, -0.8], [0.58, 0.7]], '#bfe6ff', [x, 0, 0], 'ghost');
      return kit.lathe(g, [[0.001, -0.75], [0.46, -0.75], [0.52, 0.2]], color, [x, 0, 0], 'glass');
    };
    cup(-1.4, '#e8407a'); cup(0, '#8a58d8'); cup(1.4, '#4a7ae6');
    const bubbles = g.add(WW.cloud(6));
    return (t) => {
      for (let i = 0; i < 6; i++) {
        const f = (t * 0.4 + i / 6) % 1;
        bubbles.set(i, [-1.4 + Math.sin(i * 2.3) * 0.3, -0.7 + f * 0.9, 0.2], 0.09, '#fff0f4', Math.sin(f * Math.PI) * 0.9, 'bubble');
      }
      g.rot[1] = Math.sin(t * 0.35) * 0.35;
    };
  }

  /* ---------- Texte ---------- */
  const M = WW.mixing;
  const INFO = {
    leer: 'Zieh Stoffe aus dem Inventar in die <b>Gläser</b> und schau, was passiert. Zu Hause mischst du nur mit einem Erwachsenen, und nichts davon wird gegessen oder getrunken.',
    wasser: '<b>Wasser</b> ist neutral: Es ist weder sauer noch eine Base. In Wasser lösen sich viele Stoffe.',
    saft: '<b>Himbeersaft</b> ist rot und schmeckt fruchtig. Er hat ein bisschen Fruchtsäure, aber nur wenig.',
    essig: '<b>Essig</b> enthält eine <b>Säure</b>. Man schmeckt sie: sauer! Mit Rotkohlsaft wird er rosa bis rot.',
    zitrone: '<b>Zitronensaft</b> ist eine <b>Säure</b> und schmeckt sehr sauer.',
    seife: '<b>Seife</b> (Spülmittel) macht Wasser „glitschig“. Sie kann Gasblasen einfangen und festhalten. So entsteht <b>Schaum</b>.',
    oel: '<b>Öl</b> mischt sich nicht mit Wasser. Es ist leichter und schwimmt oben.',
    natron: '<b>Natron</b> ist ein weißes Pulver aus der Küche. In Flüssigkeit gelöst ist es eine schwache <b>Base</b>. Eine Base ist so etwas wie das Gegenteil einer Säure.',
    salz: '<b>Salz</b> löst sich in Wasser auf. Man sieht es nicht mehr, aber es ist noch da.',
    flamme: 'Die <b>Zündflamme</b> ist ein kleines Feuer. Mit ihr zündest du Stoffe an, die brennen können. Feuer ist gefährlich: <b>Nicht nachmachen!</b>',
    kmno4: '<b>Kaliumpermanganat</b> sind dunkelviolette Kristalle. Sie färben Wasser schon in winzigen Mengen kräftig violett. Sie können andere Stoffe in Brand setzen. <b>Nicht nachmachen!</b>',
    glycerin: '<b>Glycerin</b> ist eine dickflüssige, süßlich schmeckende Flüssigkeit. Es steckt in Cremes und Seifen. Es brennt nicht so leicht.',
    schwefel: '<b>Schwefel</b> ist ein gelbes Pulver. Man findet ihn zum Beispiel an Vulkanen. Wenn er brennt, riecht es stechend. <b>Nicht nachmachen!</b>',
    magnesium: '<b>Magnesium</b> ist ein silbriges Leichtmetall. Es brennt mit grellweißem Licht. Früher benutzte man es für Fotoblitze. <b>Nicht nachmachen!</b>',
    natrium: '<b>Natrium</b> ist ein weiches Metall, man kann es mit dem Messer schneiden. Es reagiert heftig mit Wasser, darum bewahrt man es in Öl auf. <b>Nicht nachmachen!</b>',
    cola: '<b>Cola</b> enthält viel gelöstes Kohlenstoffdioxid. Das prickelt. Außerdem hat sie eine Säure. Darum wird Rotkohlsaft darin rosa.',
    mentos: 'Die <b>Minzbonbons</b> haben eine raue Oberfläche. An ihr sammeln sich blitzschnell viele Gasblasen.',
    peroxid: '<b>Wasserstoffperoxid</b> besteht aus Wasserstoff und Sauerstoff. Eine milde Lösung bleicht Haare. Eine starke Lösung ätzt. <b>Nicht nachmachen!</b>',
    hefe: '<b>Hefe</b> besteht aus winzigen Pilzen. Aus ihr wird Brotteig luftig. Sie kann auch Wasserstoffperoxid zerlegen.',
    kohl: '<b>Rotkohlsaft</b> ist ein <b>Anzeiger</b>: Er ändert seine Farbe. In Säure wird er rot bis rosa, bei neutral bleibt er violett, in einer Base wird er blau.',
  };
  const GROUP_NOTE = {
    'Feuer und Funken': 'Das gibt es nur am Bildschirm. Nicht nachmachen!',
    'Wilde Stoffe': 'Das gibt es nur am Bildschirm. Nicht nachmachen!',
  };
  const NAMES = ['Glas 1', 'Glas 2', 'Glas 3'];
  const SCALE_WORDS = ['sauer', 'neutral', 'Base'];
  const TIP = {
    zuweit: 'Lass den Stoff über einem Glas los!',
    voll: M.MSG.voll,
    pulver: M.MSG.pulverVoll,
    warten: 'Warte kurz, bis die Reaktion vorbei ist.',
    tippen: 'Tippe ein Glas an, dann erfährst du, was darin passiert.',
  };

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const rgba = (c, a = 1) => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
  const EMOJI = { wasser: '💧', saft: '🍓', zitrone: '🍋', seife: '🫧', oel: '🌻', glycerin: '🍯', cola: '🥤', peroxid: '🧪' };
  /* Pulverdosen der Spektakulär-Stoffe: Deckelfarbe und Zeichen */
  const TINS = { kmno4: ['#7a2f9a', '💜'], schwefel: ['#d8b81c', '🌋'], magnesium: ['#9aa4b8', '⚡'], natrium: ['#7c8aa0', '🛢️'], mentos: ['#34b8a0', '🍬'], hefe: ['#c8a064', '🍞'] };

  function drawItem(ctx, id) {
    const s = M.SUBS[id];
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    const shape = (fill, edge) => { ctx.fillStyle = fill; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke(); } };
    if (id === 'flamme') {
      ctx.beginPath(); ctx.roundRect(50, 62, 20, 38, 5); shape('#e8eef6', '#fff');
      ctx.beginPath(); ctx.moveTo(60, 14); ctx.bezierCurveTo(84, 36, 82, 52, 60, 64); ctx.bezierCurveTo(38, 52, 40, 36, 60, 14); shape('#ff9a2e', '#ffd070');
      ctx.beginPath(); ctx.moveTo(60, 34); ctx.bezierCurveTo(72, 46, 70, 54, 60, 62); ctx.bezierCurveTo(50, 54, 48, 46, 60, 34); shape('#ffe27a');
    } else if (TINS[id]) {
      const [lid, mark] = TINS[id];
      ctx.beginPath(); ctx.roundRect(30, 40, 60, 58, 9); shape('rgba(190, 225, 245, 0.35)', 'rgba(214, 244, 255, 0.9)');
      ctx.beginPath(); ctx.roundRect(33, 62, 54, 33, 6); shape(rgba(s.color));
      ctx.beginPath(); ctx.roundRect(27, 26, 66, 16, 5); shape(lid, 'rgba(255, 255, 255, 0.6)');
      ctx.font = '20px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
      ctx.fillText(mark, 60, 76);
    } else if (s.kind !== 'powder' && id !== 'kohl') {
      const wide = id === 'wasser';
      ctx.beginPath(); ctx.roundRect(wide ? 30 : 36, 36, wide ? 60 : 48, 60, 14); shape(rgba(s.color, 0.8), rgba(s.color.map((v) => v + 50), 1));
      ctx.beginPath(); ctx.roundRect(50, 20, 20, 20, 4); shape(rgba(s.color, 0.6), rgba(s.color.map((v) => v + 50), 1));
      ctx.beginPath(); ctx.roundRect(47, 10, 26, 12, 3); shape('#e8eef6', '#fff');
      ctx.beginPath(); ctx.roundRect(wide ? 36 : 40, 56, wide ? 48 : 40, 26, 5); shape('rgba(255, 255, 255, 0.88)');
      if (EMOJI[id]) {
        ctx.font = '20px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
        ctx.fillText(EMOJI[id], 60, 70);
      } else {
        ctx.strokeStyle = rgba(s.color.map((v) => v * 0.7), 1); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(48, 69); ctx.lineTo(72, 69); ctx.stroke();
      }
    } else if (id === 'natron') {
      ctx.beginPath(); ctx.roundRect(30, 40, 60, 58, 9); shape('rgba(190, 225, 245, 0.35)', 'rgba(214, 244, 255, 0.9)');
      ctx.beginPath(); ctx.roundRect(33, 62, 54, 33, 6); shape('#f4f4ef');
      ctx.beginPath(); ctx.roundRect(27, 26, 66, 16, 5); shape('#3a8fd8', '#7cc4f0');
    } else if (id === 'salz') {
      ctx.beginPath(); ctx.roundRect(36, 42, 48, 56, 12); shape('rgba(190, 225, 245, 0.35)', 'rgba(214, 244, 255, 0.9)');
      ctx.beginPath(); ctx.roundRect(38, 64, 44, 31, 8); shape('#fafaff');
      ctx.beginPath(); ctx.ellipse(60, 40, 24, 16, 0, Math.PI, TAU); ctx.lineTo(84, 42); ctx.lineTo(36, 42); ctx.closePath(); shape('#b8c4d4', '#e6edf6');
      ctx.fillStyle = '#4a5666';
      for (const [x, y] of [[50, 33], [60, 29], [70, 33], [55, 38], [66, 38]]) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill(); }
    } else if (id === 'kohl') {
      const gr = ctx.createRadialGradient(50, 50, 4, 60, 60, 38);
      gr.addColorStop(0, '#c68ae0'); gr.addColorStop(0.6, '#8c3cae'); gr.addColorStop(1, '#4f1a72');
      ctx.beginPath(); ctx.arc(60, 62, 36, 0, TAU); shape(gr, '#d2a0ec');
      ctx.strokeStyle = 'rgba(240, 210, 250, 0.7)'; ctx.lineWidth = 2;
      for (const k of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(60 + k * 1.5, 28); ctx.bezierCurveTo(60 + k * 0.2, 48, 60 + k * 0.2, 76, 60 + k * 1.4, 96); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(60, 62, 20, 0.5, 2.6); ctx.stroke();
    }
    ctx.restore();
  }

  function icon(id, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(ratio * size / 120, ratio * size / 120);
    drawItem(ctx, id);
    return c;
  }

  /* ---------- Die Werkbank ---------- */
  const GW = 130, GWB = 112, GH = 210;       /* Glas: Breite oben, unten, Höhe */
  const UNIT = (GH - 26) / M.CAP;             /* Höhe einer Portion */
  const lerp = (a, b, f) => a + (b - a) * f;

  function play(root, { h, speak, voice }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glasses = NAMES.map((name, i) => ({
      name, n: i + 1, x: 0, cont: {}, last: null, fizz: 0, stir: 0, spoon: 0, pour: null, bub: [], show: null, seen: [], hint: null,
      s: { aq: 0, oil: 0, foam: 0, sedN: 0, sedS: 0, pl: {}, col: [96, 184, 240], alpha: 0.3 },
    }));
    let floor = 0, selected = null, view = [0, 0, 1, 1], scale = 1, started = false, notice = null;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Drei Gläser zum Mischen' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const groups = {};
    for (const [id, s] of Object.entries(M.SUBS)) if (!s.hidden) (groups[s.group] = groups[s.group] || []).push(id);
    const itemEls = {}, itemSections = [];
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'In ein Glas ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => { const sec = h('section', {},
        h('h3', {}, name),
        GROUP_NOTE[name] && h('p', { class: 'note' }, GROUP_NOTE[name]),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: M.SUBS[id].title }, icon(id), h('span', {}, M.SUBS[id].title));
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(120 * scale)),
            drop: (at) => pour(id, at && toWorld({ clientX: at[0], clientY: at[1] })),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) pour(id, null); });
          itemEls[id] = b;
          return b;
        }))); itemSections.push({ ids, el: sec }); return sec; }));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (gemeinsamer Baustein js/lab.js, Stufen in js/engine/mixing-puzzles.js) */
    const rd = WW.lab.riddles({
      h, id: 'mischlabor', levels: M.LEVELS, bench, about,
      samples: [...Object.values(M.MSG), ...Object.values(TIP), ...M.LEVELS.flatMap((l) => l.texts || [])],
      refresh: () => refresh(),
      load: (def) => { fitBar(); startGlasses(def.start); selected = null; notice = null; refresh(); return { start: def.start || {} }; },
      free: () => { startGlasses(null); selected = null; notice = null; refresh(); },
      check: (a) => { const r = a.def.check(glasses); return { done: r.done, status: notice || r.note || statusText() }; },
    });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : [title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', onclick: () => { startGlasses(rd.active ? rd.active.def.start : null); notice = null; refresh(); } }, '↺ Alles leeren');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el,
      about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    function actions(g) {
      return [
        { id: 'ruehren', icon: '🥄', label: 'Umrühren', short: 'Rühren', run: () => stir(g) },
        { id: 'leeren', icon: '🗑', label: 'Glas leeren', short: 'Leeren', run: () => { empty(g); refresh(); changed(); } },
      ];
    }
    /* Glas leeren; im Rätsel bleibt, was die Stufe vorgibt */
    function empty(g) {
      const start = rd.active && rd.active.def.start && rd.active.def.start[g.n - 1];
      g.cont = { ...(start || {}) }; g.last = null; g.fizz = 0; g.stir = 0; g.bub.length = 0; g.show = null; g.seen = []; g.hint = null;
    }
    function startGlasses(start) {
      for (const g of glasses) { g.cont = { ...((start && start[g.n - 1]) || {}) }; g.last = null; g.fizz = 0; g.stir = 0; g.spoon = 0; g.bub.length = 0; g.show = null; g.seen = []; g.hint = null; }
    }
    /* Wie viele Portionen eines Stoffs hat das Kind schon eingefüllt? */
    function used(id) {
      const start = (rd.active && rd.active.def.start) || {};
      return glasses.reduce((n, g) => n + Math.max(0, (g.cont[id] || 0) - ((start[g.n - 1] || {})[id] || 0)), 0);
    }
    const left = (id) => { const l = rd.limit(id); return l === null ? Infinity : l - used(id); };
    const changed = () => { if (rd.active) rd.judge(); };
    function stir(g) { g.spoon = 1.4; if (M.analyse(g).oil && M.analyse(g).V) g.stir = 5; }

    /* Eine Portion in ein Glas geben (at: Stelle auf der Werkbank oder null) */
    function pour(id, at) {
      let g = null;
      if (left(id) <= 0) return;
      if (at) {
        g = glasses.reduce((best, c) => (!best || Math.abs(c.x - at[0]) < Math.abs(best.x - at[0]) ? c : best), null);
        if (Math.abs(g.x - at[0]) > spacing() / 2 || at[1] < 70) { notice = TIP.zuweit; refresh(); return; }
      } else g = selected || glasses.find((c) => M.canAdd(c, id)) || glasses[0];
      if (g.show) { notice = TIP.warten; selected = g; refresh(); return; }
      const gain = M.add(g, id);
      if (gain === null) { notice = M.SUBS[id].kind === 'powder' ? TIP.pulver : TIP.voll; selected = g; refresh(); return; }
      notice = null;
      g.last = id;
      g.pour = id === 'flamme' ? null : { t: 0.55, id };
      if (id === 'flamme') g.torch = 1.2;
      if (gain > 0.01) g.fizz = Math.min(7, g.fizz + 3.2 * gain);
      selected = g;
      refresh();
      changed();
    }

    function keys(g) {
      const k = M.describe(g, g.fizz > 0);
      if (g.stir > 0 && !k.includes('ruehren')) k.splice(1, 0, 'ruehren');
      return k;
    }
    function statusText() {
      if (notice) return notice;
      const g = selected || glasses.find((c) => Object.keys(c.cont).length);
      if (!g) return M.MSG.leer;
      return selected ? keys(g).map((k) => M.MSG[k]).join(' ') : TIP.tippen;
    }
    function explain() {
      const s = statusText();
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      const id = selected && selected.last;
      const name = selected ? selected.name : 'Mischlabor';
      const info = id ? INFO[id] : INFO.leer;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== info) text.innerHTML = info;
      const start = (rd.active && rd.active.def.start) || {};
      clear.hidden = !glasses.some((g) => Object.entries(g.cont).some(([id, n]) => n !== ((start[g.n - 1] || {})[id] || 0)));
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles leeren';
      explain();
      rd.refresh();
      updateInventory();
    }
    /* Inventar: im Rätsel nur die erlaubten Stoffe, mit Rest-Anzahl */
    function updateInventory() {
      for (const { ids, el } of itemSections) {
        let some = false;
        for (const id of ids) {
          const b = itemEls[id], limit = rd.limit(id), n = left(id);
          b.hidden = limit === 0;
          b.disabled = n <= 0;
          const label = M.SUBS[id].title + (limit ? ' ×' + Math.max(0, n) : '');
          if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
          if (limit !== 0) some = true;
        }
        el.hidden = !some;
      }
    }
    /* Die Leiste bekommt die Höhe ihres längsten Textes, damit die Werkbank nicht springt */
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, status.innerHTML];
      let max = 0;
      const tall = () => { max = Math.max(max, bar.offsetHeight); };
      if (!rd.active) {
        const longest = Object.values(M.MSG).sort((a, b) => b.length - a.length).slice(0, 3);
        for (const t of Object.values(INFO)) for (const m of longest) { title.textContent = 'Glas 1'; text.innerHTML = t; status.innerHTML = m; tall(); }
      }
      rd.measure(tall);
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }

    const spacing = () => Math.min(230, view[2] / 3.1);
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    canvas.addEventListener('pointerdown', (e) => {
      const pt = toWorld(e);
      const g = glasses.find((c) => Math.abs(pt[0] - c.x) <= GW / 2 + 8 && pt[1] >= floor - GH - 10 && pt[1] <= floor + 4);
      selected = g || null;
      notice = null;
      refresh();
    });

    function layout() {
      floor = view[3] - 36;
      glasses.forEach((g, i) => { g.x = Math.round(view[2] / 2 + (i - 1) * spacing()); });
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        layout();
        if (!started) { started = true; refresh(); }
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    /* Umriss des Glases; Rand oben offen */
    function outline(g, path) {
      const x = g.x, top = floor - GH, bot = floor - 2;
      path.moveTo(x - GW / 2, top);
      path.lineTo(x - GWB / 2, bot - 14);
      path.quadraticCurveTo(x - GWB / 2 + 2, bot, x - GWB / 2 + 16, bot);
      path.lineTo(x + GWB / 2 - 16, bot);
      path.quadraticCurveTo(x + GWB / 2 - 2, bot, x + GWB / 2, bot - 14);
      path.lineTo(x + GW / 2, top);
    }
    const halfWidth = (y) => lerp(GWB, GW, (y - (floor - 2)) / (-(GH - 2)) ) / 2;

    const id_is_white = (s) => s.color[0] + s.color[1] + s.color[2] > 690;

    /* ---------- Spektakuläre Reaktionen (nur ein Bild, kein Rezept) ---------- */
    const hash = (i, j = 0) => Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
    function flame(x, y, w, hgt, time, seed, colors) {
      /* Eine Flamme aus drei ineinander liegenden Zungen */
      colors.forEach((c, k) => {
        const f = 1 - k * 0.3, flick = 1 + 0.12 * Math.sin(time * 14 + seed + k) + 0.08 * Math.sin(time * 23 + seed * 2);
        const hh = hgt * f * flick, ww = w * f, lean = Math.sin(time * 5 + seed) * 5 * f;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(x - ww, y);
        ctx.bezierCurveTo(x - ww * 1.1, y - hh * 0.5, x + lean - ww * 0.3, y - hh * 0.7, x + lean, y - hh);
        ctx.bezierCurveTo(x + lean + ww * 0.3, y - hh * 0.7, x + ww * 1.1, y - hh * 0.5, x + ww, y);
        ctx.closePath(); ctx.fill();
      });
    }
    function puffs(x, y, n, time, rise, spread, rgb, alpha, seed) {
      /* Rauch: weiche Wolken, die aufsteigen und größer werden */
      for (let i = 0; i < n; i++) {
        const f = (time * 0.35 + hash(i, seed)) % 1, r = 8 + f * 26;
        const px = x + (hash(i, seed + 1) - 0.5) * spread + Math.sin(time * 1.4 + i) * 10 * f, py = y - f * rise;
        const gr = ctx.createRadialGradient(px, py, 0, px, py, r);
        gr.addColorStop(0, `rgba(${rgb}, ${alpha * (1 - f)})`); gr.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      }
    }
    function sparks(x, y, n, time, speed, up, colorOf, seed) {
      for (let i = 0; i < n; i++) {
        const life = 0.9 + hash(i, seed) * 0.8, f = ((time * 0.9 + hash(i, seed + 3)) % life) / life;
        const ang = -Math.PI / 2 + (hash(i, seed + 5) - 0.5) * 2.2, v = speed * (0.5 + hash(i, seed + 7));
        const px = x + Math.cos(ang) * v * f, py = y + Math.sin(ang) * v * f * up + 90 * f * f;
        ctx.fillStyle = colorOf(1 - f);
        ctx.beginPath(); ctx.arc(px, py, 2.2 * (1 - f) + 0.6, 0, TAU); ctx.fill();
      }
    }
    /* Alles, was über dem Glas passiert; p = Fortschritt 0…1 der Reaktion */
    function drawShow(g, time) {
      const sh = g.show, x = g.x, top = floor - GH, bot = floor - 8;
      if (!sh) return;
      const p = sh.t / sh.dur, pw = Math.min(1.6, 0.8 + sh.power * 0.25);
      const fade = Math.min(1, Math.min(p * 8, (1 - p) * 4));
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      if (sh.kind === 'permanganat') {
        /* erst zischt und raucht es, dann zündet es */
        const lit = Math.max(0, Math.min(1, (sh.t - 1.8) / 0.6));
        puffs(x, bot - 20, 7, time, 150 + lit * 90, 40, '200, 190, 210', 0.5 + 0.3 * lit, 1);
        if (lit > 0) {
          ctx.globalAlpha = Math.max(0, fade) * lit;
          const gl = ctx.createRadialGradient(x, bot - 40, 4, x, bot - 40, 120);
          gl.addColorStop(0, 'rgba(255, 190, 90, 0.55)'); gl.addColorStop(1, 'rgba(255, 140, 40, 0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, bot - 40, 120, 0, TAU); ctx.fill();
          flame(x, bot - 6, 30 * pw, 130 * pw, time, 1, ['rgba(255, 110, 30, 0.9)', 'rgba(255, 190, 70, 0.95)', 'rgba(255, 244, 190, 0.95)']);
          if (!calm) sparks(x, bot - 60, 22, time, 80, 1.4, (a) => `rgba(${196 + a * 40}, ${90 + a * 120}, ${220 - a * 100}, ${a})`, 2);
          puffs(x, bot - 120, 6, time * 0.8, 120, 60, '140, 70, 170', 0.55, 9);
        }
      } else if (sh.kind === 'schwefel') {
        const gl = ctx.createRadialGradient(x, bot - 30, 2, x, bot - 30, 90);
        gl.addColorStop(0, 'rgba(90, 140, 255, 0.4)'); gl.addColorStop(1, 'rgba(90, 140, 255, 0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, bot - 30, 90, 0, TAU); ctx.fill();
        for (const dx of [-22, 0, 22]) {
          flame(x + dx * pw, bot - 6, 12 * pw, (dx ? 50 : 80) * pw, time, dx, ['rgba(40, 90, 255, 0.85)', 'rgba(110, 170, 255, 0.9)', 'rgba(210, 232, 255, 0.9)']);
        }
        puffs(x, bot - 90, 6, time, 140, 40, '210, 200, 230', 0.4, 4);
      } else if (sh.kind === 'magnesium') {
        /* gleißend hell, aber ohne Blitzen: das Licht schwillt nur sanft an und ab */
        const pulse = calm ? 1 : 0.9 + 0.1 * Math.sin(time * 6);
        const r = (110 + 40 * pw) * pulse;
        const gl = ctx.createRadialGradient(x, bot - 40, 2, x, bot - 40, r);
        gl.addColorStop(0, 'rgba(255, 255, 255, 0.98)'); gl.addColorStop(0.3, 'rgba(255, 255, 245, 0.7)'); gl.addColorStop(1, 'rgba(255, 255, 240, 0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, bot - 40, r, 0, TAU); ctx.fill();
        if (!calm) sparks(x, bot - 40, 24, time, 70, 1.2, (a) => `rgba(255, 255, 230, ${a})`, 6);
        puffs(x, bot - 60, 4, time, 120, 40, '240, 240, 240', 0.35, 8);
      } else if (sh.kind === 'natrium') {
        /* Das Natriumstück flitzt auf dem Wasser, zischt und brennt gelb */
        const st = g.s.aq > 0.1 ? floor - 8 - g.s.aq * UNIT : bot - 20, run = Math.min(1, p * 1.4);
        const bx = x + Math.sin(time * 3.1 + 1) * 34 * (1 - p * 0.5), by = st - 4;
        const size = 9 * (1 - 0.7 * run) * pw ** 0.5 + 2;
        for (let i = 0; i < 10; i++) {
          const f = (time * 0.9 + hash(i)) % 1;
          ctx.fillStyle = `rgba(235, 245, 255, ${0.6 * (1 - f)})`;
          ctx.beginPath(); ctx.arc(bx + (hash(i, 2) - 0.5) * 40, by - f * 70, 3 + f * 8, 0, TAU); ctx.fill();
        }
        if (!calm) sparks(bx, by, 10, time, 40, 1, (a) => `rgba(255, ${190 + a * 40}, 80, ${a})`, 11);
        flame(bx, by - size * 0.5, size * 1.2, 26 * pw, time, 3, ['rgba(255, 170, 30, 0.9)', 'rgba(255, 220, 90, 0.95)']);
        ctx.fillStyle = '#d6dbe4'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(bx, by, size, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (sh.kind === 'fontaene') {
        /* Fontäne: Tropfen schießen hoch und fallen als Schaum zurück */
        const n = 46, height = 170 + 40 * pw;
        for (let i = 0; i < n; i++) {
          const life = 1.2 + hash(i) * 0.6, f = ((time * 1.1 + hash(i, 4)) % life) / life;
          const dx = (hash(i, 8) - 0.5) * 70 * f * 1.6, py = top + 24 - Math.sin(f * Math.PI) * height * (0.55 + 0.45 * hash(i, 6));
          ctx.fillStyle = hash(i, 9) > 0.45 ? 'rgba(255, 244, 226, 0.95)' : 'rgba(104, 62, 36, 0.9)';
          ctx.beginPath(); ctx.arc(x + dx, py, 3 + hash(i, 2) * 5, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255, 244, 226, 0.95)';
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x - 44 + i * 11, top + 6 - hash(i) * 10, 8 + hash(i, 1) * 5, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
      /* Die Zündflamme selbst, kurz über dem Glas */
    }
    function drawTorch(g, time) {
      if (!(g.torch > 0)) return;
      const f = Math.min(1, g.torch / 0.4), x = g.x - 50 * (1 - f), y = floor - GH - 18 + 14 * (1 - f);
      ctx.save();
      ctx.globalAlpha = f;
      ctx.fillStyle = '#e8eef6'; ctx.beginPath(); ctx.roundRect(x - 5, y + 6, 10, 38, 3); ctx.fill();
      flame(x, y + 8, 9, 30, time, 5, ['rgba(255, 140, 40, 0.95)', 'rgba(255, 220, 110, 0.95)']);
      ctx.restore();
    }

    function drawGlass(g, a, time, dt) {
      const x = g.x, bot = floor - 2, inner = bot - 6;
      const k = 1 - Math.exp(-dt * 5);
      g.s.aq = lerp(g.s.aq, a.V, k); g.s.oil = lerp(g.s.oil, a.oil, k);
      g.s.foam = lerp(g.s.foam, a.foam, 1 - Math.exp(-dt * (a.foam > g.s.foam ? 1.6 : 6)));
      g.s.sedN = lerp(g.s.sedN, a.sedNatron, k); g.s.sedS = lerp(g.s.sedS, a.sedSalz, k);
      g.s.col = g.s.col.map((v, i) => lerp(v, a.color[i], k)); g.s.alpha = lerp(g.s.alpha, a.alpha, k);
      const emu = a.V > 0 ? Math.min(1, g.stir / 3.5) : 0;
      const aqTop = inner - g.s.aq * UNIT, oilH = g.s.oil * UNIT * (1 - emu), oilTop = aqTop - oilH;

      /* Rückwand */
      const wall = new Path2D(); outline(g, wall); wall.closePath();
      ctx.save();
      ctx.fillStyle = 'rgba(200, 236, 255, 0.10)'; ctx.fill(wall);
      ctx.clip(wall);
      /* Pulver am Boden */
      const pile = (amount, color, shift) => {
        if (amount < 0.02) return;
        const hh = Math.min(30, 4 + amount * 7);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(x - 60, inner + 8);
        for (let i = 0; i <= 12; i++) { const f = i / 12; ctx.lineTo(x - 54 + f * 108, inner - hh * (0.55 + 0.45 * Math.sin(f * Math.PI)) * (0.88 + 0.12 * Math.sin(i * 5 + shift))); }
        ctx.lineTo(x + 60, inner + 8); ctx.closePath(); ctx.fill();
      };
      /* Flüssigkeit */
      if (g.s.aq > 0.02) {
        const gr = ctx.createLinearGradient(0, aqTop, 0, inner);
        gr.addColorStop(0, rgba(g.s.col, g.s.alpha * 0.8)); gr.addColorStop(1, rgba(g.s.col, Math.min(0.95, g.s.alpha + 0.15)));
        ctx.fillStyle = gr;
        ctx.fillRect(x - GW, aqTop, GW * 2, inner - aqTop + 10);
      }
      if (oilH > 0.5) {
        ctx.fillStyle = 'rgba(236, 190, 40, 0.62)';
        ctx.fillRect(x - GW, oilTop, GW * 2, oilH);
        ctx.fillStyle = 'rgba(255, 244, 190, 0.5)';
        ctx.fillRect(x - GW, oilTop, GW * 2, 2);
      }
      /* Ölträpfchen nach dem Umrühren */
      if (emu > 0 && a.oil) {
        const n = Math.round(a.oil * emu * 16), span = Math.max(10, inner - aqTop - 6);
        ctx.fillStyle = 'rgba(244, 204, 70, 0.85)';
        for (let i = 0; i < n; i++) {
          const fx = (Math.sin(i * 12.99) * 43758.5453) % 1, fy = (Math.sin(i * 78.23) * 12345.678) % 1;
          const px = x + (Math.abs(fx) - 0.5) * 84 + Math.sin(time * 2 + i) * 4;
          const py = aqTop + 4 + ((Math.abs(fy) + time * 0.06 * (1 - emu * 0.5)) % 1) * span;
          ctx.beginPath(); ctx.arc(px, py, 2.5 + (i % 3), 0, TAU); ctx.fill();
        }
      }
      pile(g.s.sedN, 'rgba(244, 244, 238, 0.95)', 1);
      pile(g.s.sedS, 'rgba(255, 255, 255, 0.95)', 4);
      /* Pulver der Spektakulär-Stoffe und Reste: liegen am Boden (Kaliumpermanganat nur, soweit es sich nicht löst) */
      let shift = 7;
      for (const id of Object.keys(g.cont)) {
        if (id === 'natron' || id === 'salz' || id === 'natrium' || !M.SOLID(id)) continue;
        const want = id === 'kmno4' ? a.sedKm : id === 'lauge' ? 0 : g.cont[id];
        g.s.pl[id] = lerp(g.s.pl[id] || 0, want, k);
        pile(g.s.pl[id], rgba(M.SUBS[id].color, 0.95), shift++);
      }
      for (const id of Object.keys(g.s.pl)) if (!(id in g.cont)) { g.s.pl[id] = lerp(g.s.pl[id], 0, k); pile(g.s.pl[id], rgba(M.SUBS[id].color, 0.95), 3); }
      /* Sprudeln: Blasen steigen auf, oben liegt Schaum */
      if (g.fizz > 0 && g.s.aq > 0.1) {
        if (!calm) {
          for (let i = Math.round(Math.min(1, g.fizz / 2) * 55 * dt + Math.random()); i > 0; i--) {
            g.bub.push({ x: x + (Math.random() - 0.5) * 80, y: inner - 2, r: 1.8 + Math.random() * 3.6, v: 40 + Math.random() * 60, w: Math.random() * TAU });
          }
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        const foam = Math.min(1, g.fizz / 1.5);
        for (let i = 0; i < 16; i++) {
          const fx = x - 54 + i * 7.2, r = (4 + (i * 7 % 5)) * foam;
          ctx.beginPath(); ctx.arc(fx, aqTop - 1 - (i % 3) * 1.5 * foam, r, 0, TAU); ctx.fill();
        }
      }
      for (let i = g.bub.length - 1; i >= 0; i--) {
        const b = g.bub[i];
        b.y -= b.v * dt; b.x += Math.sin(time * 6 + b.w) * 0.4;
        if (b.y < aqTop || g.s.aq < 0.1) { g.bub.splice(i, 1); continue; }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); ctx.stroke();
      }
      /* Löffel */
      if (g.spoon > 0) {
        const sx = x + Math.sin(time * 9) * 22;
        ctx.strokeStyle = '#d8b27a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx + 22, floor - GH - 34); ctx.lineTo(sx, inner - 22); ctx.stroke();
        ctx.fillStyle = '#d8b27a'; ctx.beginPath(); ctx.ellipse(sx - 1, inner - 18, 8, 12, 0.15, 0, TAU); ctx.fill();
      }
      /* Einfüllen: Strahl oder Pulverkörner */
      if (g.pour) {
        const s = M.SUBS[g.pour.id], f = g.pour.t / 0.55, stop = Math.min(inner, Math.min(aqTop, oilTop) + 4);
        if (s.kind === 'powder') {
          ctx.fillStyle = id_is_white(s) ? 'rgba(255, 255, 255, 0.95)' : rgba(s.color, 0.95);
          for (let i = 0; i < 14; i++) {
            const p = ((1 - f) * 2 + i * 0.13) % 1;
            ctx.beginPath(); ctx.arc(x + Math.sin(i * 3.1) * 7, lerp(floor - GH - 30, stop, p), 2, 0, TAU); ctx.fill();
          }
        } else {
          ctx.fillStyle = rgba(s.color, 0.9);
          ctx.fillRect(x - 3, floor - GH - 30, 6, stop - (floor - GH - 30));
        }
      }
      ctx.restore();

      /* Schaum: steht auf der Flüssigkeit, wächst nach oben und quillt über den Rand */
      if (g.s.foam > 0.03 && g.s.aq > 0.1) {
        const top = floor - GH, base = oilH > 0.5 ? oilTop : aqTop, fh = g.s.foam * UNIT, bumpy = (i, j) => Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
        ctx.save();
        ctx.lineWidth = 1.2;
        for (let j = 0, rows = Math.ceil(fh / 6); j <= rows; j++) {
          const y = base - Math.min(fh, j * 6) + 2;
          const reach = y >= top ? halfWidth(y) : GW / 2 + Math.min(10, (top - y) * 0.25);
          for (let i = 0, n = Math.ceil(reach * 2 / 12); i < n; i++) {
            const r = 5 + bumpy(i, j) * 5, px = x - reach + r + (i + (j % 2) * 0.5) * (reach * 2 - 2 * r) / Math.max(1, n - 1) + Math.sin(time * 1.3 + i * 2 + j) * (calm ? 0 : 0.8);
            if (px > x + reach - r + 1) continue;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'; ctx.strokeStyle = 'rgba(190, 214, 245, 0.8)';
            ctx.beginPath(); ctx.arc(px, y - (j === rows ? 2 : 0), r, 0, TAU); ctx.fill(); ctx.stroke();
          }
        }
        /* Überlauf: Schaum rutscht außen am Glas hinunter */
        const over = top - (base - fh);
        if (over > 4) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'; ctx.strokeStyle = 'rgba(190, 214, 245, 0.8)';
          for (const side of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
              const len = Math.min(70, over * (0.8 + 0.5 * bumpy(i, side))), cx = x + side * (GW / 2 + 5 + (i % 2) * 3);
              for (let d = 0; d <= len; d += 9) {
                ctx.beginPath(); ctx.arc(cx, top + 4 + d * (0.55 + 0.1 * i), 5.5 - d / 25, 0, TAU); ctx.fill(); ctx.stroke();
              }
            }
          }
        }
        ctx.restore();
      }

      /* Glaswand */
      ctx.save();
      const edge = new Path2D(); outline(g, edge);
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.8)'; ctx.lineWidth = 2.5; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(160, 220, 255, 0.6)'; ctx.shadowBlur = 10 * WW.glow.flat;
      ctx.stroke(edge);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - GW / 2 + 12, floor - GH + 20); ctx.lineTo(x - GWB / 2 + 10, floor - 40); ctx.stroke();
      /* Striche für jede Portion */
      ctx.strokeStyle = 'rgba(214, 236, 255, 0.5)'; ctx.lineWidth = 1.5;
      for (let i = 1; i <= M.CAP; i++) {
        const y = inner - i * UNIT, hw = halfWidth(y);
        ctx.beginPath(); ctx.moveTo(x + hw, y); ctx.lineTo(x + hw - (i % 2 ? 9 : 16), y); ctx.stroke();
      }
      ctx.restore();

      drawShow(g, time);
      drawTorch(g, time);
      /* Name und Auswahl */
      ctx.save();
      ctx.fillStyle = 'rgba(255, 226, 160, 0.95)'; ctx.font = '600 14px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(g.name, x, floor + 18);
      if (selected === g) {
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(x - GW / 2 - 12, floor - GH - 14, GW + 24, GH + 22, 14); ctx.stroke();
      }
      ctx.restore();
    }

    /* Farbskala des Rotkohlsafts mit Zeigern für Gläser, die Rotkohlsaft enthalten */
    function drawScale(analyses) {
      const bw = Math.min(view[2] - 80, 560), x0 = (view[2] - bw) / 2, y0 = 40, hh = 16;
      const at = (ph) => x0 + (ph - M.PH_MIN) / (M.PH_MAX - M.PH_MIN) * bw;
      const gr = ctx.createLinearGradient(x0, 0, x0 + bw, 0);
      M.SCALE.forEach(([ph, c]) => gr.addColorStop((ph - M.PH_MIN) / (M.PH_MAX - M.PH_MIN), rgba(c)));
      ctx.save();
      ctx.fillStyle = gr;
      ctx.shadowColor = 'rgba(255, 255, 255, 0.3)'; ctx.shadowBlur = 8 * WW.glow.flat;
      ctx.beginPath(); ctx.roundRect(x0, y0, bw, hh, 8); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = 'rgba(230, 242, 255, 0.85)'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textBaseline = 'top';
      ctx.textAlign = 'left'; ctx.fillText(SCALE_WORDS[0], x0, y0 + hh + 5);
      ctx.textAlign = 'center'; ctx.fillText(SCALE_WORDS[1], at(7), y0 + hh + 5);
      ctx.textAlign = 'right'; ctx.fillText(SCALE_WORDS[2], x0 + bw, y0 + hh + 5);
      ctx.fillStyle = 'rgba(255, 226, 160, 0.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('Farben des Rotkohlsafts', view[2] / 2, y0 - 22);
      /* Zeiger */
      glasses.forEach((g, i) => {
        const a = analyses[i];
        if (!a.kohl || a.ph === null) return;
        const px = at(Math.min(M.PH_MAX, Math.max(M.PH_MIN, a.ph)));
        ctx.fillStyle = '#ffe2a0';
        ctx.beginPath(); ctx.moveTo(px - 7, y0 - 9); ctx.lineTo(px + 7, y0 - 9); ctx.lineTo(px, y0 + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(12, 18, 40, 0.88)'; ctx.strokeStyle = '#ffc34d'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px, y0 - 20, 10, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe2a0'; ctx.font = '700 12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
        ctx.fillText(String(g.n), px, y0 - 19);
      });
      ctx.restore();
    }

    let time = 0, last = performance.now(), lastKeys = '';
    function frame(now) {
      if (!canvas.isConnected) return;
      /* Energie sparen: höchstens 30 Bilder pro Sekunde */
      if (now - last < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      time += dt; last = now;
      if (!resize()) return;
      for (const g of glasses) {
        if (g.show) { g.show.t += dt; if (g.show.t >= g.show.dur) { M.finish(g); refresh(); changed(); } }
        g.torch = Math.max(0, (g.torch || 0) - dt);
        g.fizz = Math.max(0, g.fizz - dt); g.stir = Math.max(0, g.stir - dt); g.spoon = Math.max(0, g.spoon - dt);
        if (g.pour && (g.pour.t -= dt) <= 0) g.pour = null;
      }
      const analyses = glasses.map((g) => M.analyse(g));
      ctx.clearRect(0, 0, view[2], view[3]);
      ctx.fillStyle = 'rgba(160, 205, 255, 0.14)';
      ctx.fillRect(0, floor, view[2], view[3] - floor);
      ctx.fillStyle = 'rgba(200, 230, 255, 0.4)';
      ctx.fillRect(0, floor, view[2], 2);
      drawScale(analyses);
      glasses.forEach((g, i) => drawGlass(g, analyses[i], time, dt));
      /* Sätze nur neu schreiben, wenn sich etwas ändert */
      const k = selected ? keys(selected).join() : '';
      if (k !== lastKeys) { lastKeys = k; explain(); }
      if (rd.active) rd.judge();
      if (selected) ring.show(actions(selected), selected.x * scale, (floor - GH) * scale, 40);
      else ring.hide();
    }
    refresh();
    fitBar();
    WW.lab.loop(canvas, frame);

    return (key) => {
      if (selected && (key === 'Delete' || key === 'Backspace')) { empty(selected); refresh(); changed(); }
    };
  }

  if (WW.speech) {
    WW.speech.known(Object.values(NAMES), Object.values(INFO), Object.values(M.MSG), Object.values(TIP), Object.values(SCALE_WORDS),
      Object.values(M.SUBS).map((s) => s.title), 'Mischlabor', 'Farben des Rotkohlsafts',
      Object.values(GROUP_NOTE), WW.lab.riddleTexts(M.LEVELS));
  }

  WW.addLesson({
    section: 'chemie',
    topic: 'stoffe',
    id: 'mischlabor',
    title: 'Mischlabor',
    tagline: 'Was passiert, wenn man mischt?',
    art,
    view: { radius: 2.4 },
    thumbView: { radius: 2.8 },
    play,
  });
})(window.WW);
