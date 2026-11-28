/* Unterthema: Physik › Licht › Lichtlabor
   Eine 2D-Werkbank zum Ausprobieren: Die Lampe schickt einen Strahl los,
   aus dem Inventar links kommen Linsen, Spiegel und Prismen dazu.
   Die Rechnung steckt in js/engine/optics.js. */
(function (WW) {
  'use strict';
  const { node, geo, models } = WW;
  const { skin, once, beam } = models;

  /* ---------- Kachelbild: Sammellinse bündelt drei Strahlen ---------- */
  function art(scene) {
    const g = scene.add(node());
    g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: skin('#a9d6e6', '#ffffff', 0.14, { noise: 0 }), scale: [0.26, 1.15, 1.15] }));
    const rows = [-0.6, 0, 0.6];
    const inc = rows.map(() => g.add(beam('#fff4e0', 0.05)));
    const out = rows.map(() => g.add(beam('#fff4e0', 0.05)));
    return (t) => {
      rows.forEach((y, i) => {
        inc[i].set([-2.7, y, 0], [-0.05, y, 0], 1, 1, t);
        out[i].set([0.05, y, 0], [2.7, -y * 1.2 / 1.45, 0], 1, 1, t);
      });
      g.rot[1] = Math.sin(t * 0.3) * 0.35;
    };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Zieh eine <b>Linse</b>, einen <b>Spiegel</b> oder ein <b>Prisma</b> aus dem Inventar in den Lichtstrahl. Tippe ein Teil an: Rundherum erscheinen Knöpfe zum <b>Drehen</b> und <b>Löschen</b>. Probier auch die <b>Rätsel</b> aus!',
    lampe: 'Die <b>Lampe</b> schickt Licht los. Licht läuft immer <b>geradeaus</b>, bis es auf etwas trifft. Weißes Licht ist eine Mischung aus allen Regenbogenfarben.',
    sammellinse: 'Eine <b>Sammellinse</b> ist in der Mitte dick. Sie lenkt die Strahlen zueinander hin. Wo sie sich treffen, liegt der <b>Brennpunkt</b>. Tipp: Stell die Lampe auf „Viele Strahlen“.',
    zerstreuungslinse: 'Eine <b>Zerstreuungslinse</b> ist in der Mitte dünn. Sie lenkt die Strahlen <b>auseinander</b>. Tipp: Stell die Lampe auf „Viele Strahlen“.',
    spiegel: 'Ein <b>Spiegel</b> wirft das Licht zurück. Der Strahl prallt im <b>gleichen Winkel</b> ab, in dem er ankommt, wie ein Ball an der Wand.',
    hohlspiegel: 'Ein <b>Hohlspiegel</b> ist nach innen gewölbt, wie ein Löffel. Er wirft gerade Strahlen so zurück, dass sie sich im <b>Brennpunkt</b> treffen.',
    prisma: 'Ein <b>Prisma</b> ist ein Glaskörper mit drei Kanten. Im Glas wird Licht langsamer, darum knickt es ab. Man sagt: Es wird <b>gebrochen</b>. Jede Farbe knickt verschieden stark ab, <b>Violett</b> am meisten und <b>Rot</b> am wenigsten. So wird aus weißem Licht ein Regenbogen. Tipp: Probier mal rotes Licht.',
  };
  const ADJ = { rot: 'rotes', orange: 'oranges', gelb: 'gelbes', gruen: 'grünes', blau: 'blaues', violett: 'violettes' };
  for (const k of ['weiss', ...WW.optics.TARGET_KEYS]) {
    INFO['ziel-' + k] = k === 'weiss'
      ? 'Dieses <b>Ziel</b> nimmt nur <b>weißes</b> Licht auf. Wenn es getroffen ist, leuchtet es und zeigt ein Häkchen. Farbiges Licht zählt nicht.'
      : `Dieses <b>Ziel</b> nimmt nur <b>${ADJ[k]}</b> Licht auf. Wenn es getroffen ist, leuchtet es und zeigt ein Häkchen. Bei einer anderen Farbe zeigt es ein ✕.`;
  }
  const NAMES = { leer: 'Lichtlabor', lampe: 'Lampe' };
  /* Für die vorab aufgenommene Vorlesestimme (tools/vorlesen.js) */
  if (WW.speech) WW.speech.known(Object.values(NAMES), Object.values(INFO), Object.values(WW.optics.KINDS).map((k) => k.title));

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  function path(ctx, pts, closed) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    if (closed) ctx.closePath();
  }

  function drawObject(ctx, obj, selected, status) {
    const { optics } = WW, kind = optics.KINDS[obj.kind], sh = optics.shape(obj.kind);
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.rotate(obj.angle || 0);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (obj.kind === 'lampe') {
      const light = optics.LIGHTS[obj.light] || optics.LIGHTS.weiss;
      const glow = ctx.createRadialGradient(30, 0, 2, 30, 0, 46);
      glow.addColorStop(0, light.color + 'aa');
      glow.addColorStop(1, light.color + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(-16, -46, 92, 92);
      const body = ctx.createLinearGradient(0, -20, 0, 20);
      body.addColorStop(0, '#8a78c8');
      body.addColorStop(0.5, '#4a3a86');
      body.addColorStop(1, '#241a4a');
      ctx.fillStyle = body;
      ctx.strokeStyle = '#d6c8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-38, -16, 52, 32, 8);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -16); ctx.lineTo(26, -21); ctx.lineTo(26, 21); ctx.lineTo(14, 16); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = light.color;
      ctx.fillRect(24, -18, 4, 36);
      ctx.fillStyle = '#d6c8ff';
      ctx.beginPath(); ctx.arc(-14, 0, 4, 0, TAU); ctx.fill();
    } else if (kind.optic === 'target') {
      const half = (obj.len || 96) / 2, st = status || 'offen', line = () => { ctx.beginPath(); ctx.moveTo(0, -half); ctx.lineTo(0, half); ctx.stroke(); };
      ctx.strokeStyle = '#120a2a'; ctx.lineWidth = 20; line();
      ctx.strokeStyle = kind.color; ctx.lineWidth = 13;
      ctx.globalAlpha = st === 'ok' ? 1 : 0.5; line(); ctx.globalAlpha = 1;
      if (st === 'ok') { ctx.shadowColor = kind.color; ctx.shadowBlur = 26 * WW.glow.flat; line(); ctx.shadowBlur = 0; }
    } else if (kind.optic === 'glass') {
      path(ctx, sh.outline, true);
      const fill = ctx.createLinearGradient(-60, -80, 60, 80);
      fill.addColorStop(0, 'rgba(200, 236, 255, 0.34)');
      fill.addColorStop(1, 'rgba(120, 180, 230, 0.16)');
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
      /* Glanzlicht */
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-30, -60); ctx.lineTo(-6, -84); ctx.stroke();
      ctx.restore();
    } else {
      path(ctx, sh.outline, false);
      ctx.strokeStyle = 'rgba(120, 140, 190, 0.9)';
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = '#eef4ff';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#b8d4ff';
      ctx.shadowBlur = 12 * WW.glow.flat;
      ctx.stroke();
    }
    ctx.restore();
    if (kind.optic === 'target') {
      /* Zeichen in der Mitte, nicht mitgedreht: offen, getroffen oder falsche Farbe */
      const st = status || 'offen', r = Math.max(8, Math.min(15, (obj.len || 96) * 0.4));
      ctx.save();
      ctx.fillStyle = '#1c1040'; ctx.strokeStyle = st === 'falsch' ? '#ff7a7a' : st === 'ok' ? '#7dffa0' : kind.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(obj.x, obj.y, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(r * 1.2)}px sans-serif`;
      if (st === 'offen') { ctx.beginPath(); ctx.arc(obj.x, obj.y, r * 0.3, 0, TAU); ctx.fill(); }
      else ctx.fillText(st === 'ok' ? '✓' : '✕', obj.x, obj.y + 1);
      ctx.restore();
    }
    if (selected && !obj.locked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 168, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.arc(obj.x, obj.y, HANDLE, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      const [hx, hy] = handlePos(obj);
      ctx.fillStyle = '#d6a8ff';
      ctx.shadowColor = '#d6a8ff';
      ctx.shadowBlur = 14 * WW.glow.flat;
      ctx.beginPath(); ctx.arc(hx, hy, 13, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#1a0a38';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hx, hy, 6, -2.4, 1.6); ctx.stroke();
      ctx.restore();
    }
  }

  function drawRays(ctx, rays, time, calm) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const r of rays) {
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 0.16 * WW.glow.flat;
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(r.a[0], r.a[1]); ctx.lineTo(r.b[0], r.b[1]); ctx.stroke();
      ctx.globalAlpha = r.white ? 0.95 : 0.85;
      ctx.lineWidth = r.white ? 3 : 2.4;
      ctx.stroke();
    }
    /* Wandernde Lichtpunkte zeigen, in welche Richtung das Licht läuft. */
    if (!calm) {
      const gap = 70, phase = (time * 90) % gap;
      for (const r of rays) {
        const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
        ctx.fillStyle = r.color;
        ctx.globalAlpha = 0.9;
        for (let s = ((phase - r.dist) % gap + gap) % gap; s < len; s += gap) {
          const k = s / len;
          ctx.beginPath();
          ctx.arc(r.a[0] + (r.b[0] - r.a[0]) * k, r.a[1] + (r.b[1] - r.a[1]) * k, 3.2, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /* ---------- Treffer und Griff ---------- */
  const HANDLE = 105;
  const handlePos = (o) => [o.x + Math.cos(o.angle) * HANDLE, o.y + Math.sin(o.angle) * HANDLE];

  function inside(p, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function nearLine(p, pts, r) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], e = [b[0] - a[0], b[1] - a[1]];
      const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] * e[0] + e[1] * e[1] || 1)));
      if (Math.hypot(p[0] - a[0] - e[0] * k, p[1] - a[1] - e[1] * k) < r) return true;
    }
    return false;
  }
  function hits(obj, p) {
    const pts = WW.optics.outline(obj), closed = WW.optics.shape(obj.kind).closed;
    return (closed && inside(p, pts)) || nearLine(p, closed ? pts.concat([pts[0]]) : pts, closed ? 10 : 20);
  }

  /* Kleines Bild für das Inventar */
  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(ratio * size / 200, ratio * size / 200);
    drawObject(ctx, { kind, x: 100, y: 100, angle: 0 }, false);
    return c;
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const { optics } = WW;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const objects = [];
    let started = false;
    let lamp = null, selected = null, dirty = true, rays = [], view = [0, 0, 1, 1], scale = 1;
    /* Rätselmodus: puzzle = { index, def, built } oder null (frei ausprobieren) */
    let puzzle = null, hintShown = false;
    const SAVE = 'wunderwelt-lichtlabor-raetsel';
    const loadSolved = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || []; } catch (e) { return []; } };
    const solvedIds = new Set(loadSolved());
    const saveSolved = (id) => { solvedIds.add(id); try { localStorage.setItem(SAVE, JSON.stringify([...solvedIds])); } catch (e) { /* ohne Speicher geht es auch */ } };

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank mit Lampe und Lichtstrahl' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    /* Inventar */
    const groups = {};
    for (const [id, k] of Object.entries(optics.KINDS)) if (k.group) (groups[k.group] = groups[k.group] || []).push(id);
    const itemEls = {}, sections = [];
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Ins Bild ziehen oder antippen'),
      ...Object.entries(groups).map(([title, ids]) => sections.push({ ids, el: h('section', {},
        h('h3', {}, title),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: optics.KINDS[id].title }, icon(id), h('span', {}, optics.KINDS[id].title));
          itemEls[id] = b;
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench,
            /* So groß, wie das Teil gleich auf der Werkbank liegt */
            picture: icon(id, Math.round(200 * scale)),
            drop: (at) => drop(id, at && toWorld({ clientX: at[0], clientY: at[1] })),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) drop(id, null); });
          return b;
        }))) }) && sections[sections.length - 1].el));

    /* Leiste unten: was das Teil macht. Die Aktionen sitzen im Ring am Teil. */
    const title = h('h2', {});
    const text = h('p', {});
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(puzzle ? [rTitle.textContent, rText.textContent, rStatus.textContent] : [title.textContent, text.textContent], read) }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', onclick: () => { objects.splice(0, objects.length, ...objects.filter((o) => o.locked || (!puzzle && o === lamp))); select(null); changed(); } }, '↺ Alles Löschen');
    const modeBtn = h('button', { class: 'ghost', onclick: () => (puzzle ? startFree() : startLevel(Math.max(0, WW.puzzles.LEVELS.findIndex((l) => !solvedIds.has(l.id))))) }, '🧩 Rätsel');

    /* Rätsel: Aufgabe, Stand und die Stufen */
    const rTitle = h('h2', {});
    const rText = h('p', {});
    const rStatus = h('p', { class: 'status' });
    const hintBtn = h('button', { class: 'ghost', onclick: () => { hintShown = true; refresh(); } }, '💡 Tipp');
    const nextBtn = h('button', { class: 'primary', onclick: () => startLevel(puzzle.index + 1) }, 'Nächstes Rätsel ➜');
    const levelBtns = WW.puzzles.LEVELS.map((l, i) => h('button', { class: 'ghost', title: l.title, 'aria-label': 'Rätsel ' + (i + 1) + ': ' + l.title, onclick: () => startLevel(i) }, String(i + 1)));
    const riddle = h('div', { class: 'riddle' },
      h('div', { class: 'levels', role: 'group', 'aria-label': 'Rätsel wählen' }, ...levelBtns),
      h('div', { class: 'task' }, rTitle, rText, rStatus),
      h('div', { class: 'tools' }, hintBtn, nextBtn));
    riddle.hidden = true;
    const about = h('div', { class: 'about' }, title, text);
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      riddle,
      about,
      h('div', { class: 'tools' }, read, voice && voice(), modeBtn, clear));
    const ring = WW.lab.ring(bench, h);

    /* Was man mit dem ausgewählten Teil tun kann */
    function actions(o) {
      if (o.locked) return [];
      const list = [
        { id: 'links', icon: '⟲', label: 'Nach links drehen', short: 'Links', run: () => turn(-15) },
        { id: 'rechts', icon: '⟳', label: 'Nach rechts drehen', short: 'Rechts', run: () => turn(15) },
      ];
      if (o === lamp) {
        list.push({ id: 'buendel', icon: o.bundle ? '│' : '☰', label: o.bundle ? 'Ein Strahl' : 'Viele Strahlen', short: o.bundle ? 'Ein Strahl' : 'Viele', run: () => { lamp.bundle = !lamp.bundle; changed(); } });
        for (const [id, l] of Object.entries(optics.LIGHTS)) {
          list.push({ id: 'licht-' + id, icon: '●', label: 'Licht ' + l.title, short: l.title, color: l.color, on: (lamp.light || 'weiss') === id, run: () => { lamp.light = id; changed(); } });
        }
      } else {
        list.push({ id: 'weg', icon: '🗑', label: 'Löschen', run: () => take(o) });
      }
      return list;
    }

    root.append(inventory, bench, bar);

    function changed() { dirty = true; refresh(); }
    function refresh() {
      const kind = selected ? selected.kind : 'leer';
      const name = NAMES[kind] || optics.KINDS[kind].title;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== INFO[kind]) text.innerHTML = INFO[kind];
      const mine = objects.filter((o) => !o.locked && o !== lamp).length;
      clear.hidden = !!selected || mine < 1;
      clear.textContent = puzzle ? '↺ Neu starten' : '↺ Alles Löschen';
      modeBtn.textContent = puzzle ? '🔬 Frei ausprobieren' : '🧩 Rätsel';
      riddle.hidden = !puzzle;
      about.hidden = !!puzzle;
      if (puzzle) {
        rTitle.textContent = 'Rätsel ' + (puzzle.index + 1) + ': ' + puzzle.def.title;
        const t = puzzle.def.task + (hintShown ? ' <i>Tipp:</i> ' + puzzle.def.hint : '');
        if (rText.innerHTML !== t) rText.innerHTML = t;
        hintBtn.hidden = hintShown;
        levelBtns.forEach((b, i) => {
          b.classList.toggle('on', i === puzzle.index);
          b.classList.toggle('done', solvedIds.has(WW.puzzles.LEVELS[i].id));
        });
      }
      bench.classList.toggle('won', !!puzzle && !!puzzle.won);
      updateInventory();
    }
    /* Inventar: im Rätsel nur die erlaubten Teile, mit Rest-Anzahl */
    function updateInventory() {
      for (const { ids, el } of sections) {
        let any = false;
        for (const id of ids) {
          const b = itemEls[id], limit = puzzle ? puzzle.def.allowed[id] || 0 : null;
          const left = limit === null ? 1 : limit - objects.filter((o) => !o.locked && o.kind === id).length;
          b.hidden = limit === 0;
          b.disabled = left <= 0;
          const label = optics.KINDS[id].title + (limit ? ' ×' + Math.max(0, left) : '');
          if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
          if (limit !== 0) any = true;
        }
        el.hidden = !any;
      }
    }

    /* Die Leiste unten bekommt die Höhe ihres längsten Textes. Sonst wächst und schrumpft
       die Werkbank bei jedem Antippen, und die festen Rätsel-Ziele würden verrutschen. */
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, rText.innerHTML, rStatus.innerHTML];
      let max = 0;
      const tall = () => { max = Math.max(max, bar.offsetHeight); };
      if (!puzzle) for (const k of Object.keys(INFO)) { title.textContent = NAMES[k] || optics.KINDS[k].title; text.innerHTML = INFO[k]; tall(); }
      if (puzzle) {
        rStatus.innerHTML = 'Getroffen: <b>3</b> von <b>6</b>. Ein Ziel bekommt noch die <b>falsche Farbe</b>.';
        for (const l of WW.puzzles.LEVELS) { rText.innerHTML = l.task + ' <i>Tipp:</i> ' + l.hint; tall(); }
      }
      [title.textContent, text.innerHTML, rText.innerHTML, rStatus.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }
    function measureView() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      scale = Math.min(1, r.width / 700, r.height / 480);
      view = [0, 0, r.width / scale, r.height / scale];
      return true;
    }
    let fitted = '';
    const onResize = () => { fitted = ''; };
    window.addEventListener('resize', onResize);

    function startFree() {
      puzzle = null; hintShown = false;
      refresh(); fitBar(); measureView();
      lamp = { kind: 'lampe', x: 70, y: view[3] / 2, angle: 0, light: 'weiss', bundle: false };
      objects.splice(0, objects.length, lamp);
      select(null); changed();
    }
    function startLevel(i) {
      const def = WW.puzzles.LEVELS[i];
      if (!def) return;
      puzzle = { index: i, def, built: null, won: false, last: i === WW.puzzles.LEVELS.length - 1 };
      hintShown = false;
      refresh(); fitBar(); measureView();
      const built = puzzle.built = WW.puzzles.build(def, view[2], view[3]);
      lamp = built.lamp;
      objects.splice(0, objects.length, lamp, ...built.targets);
      select(null); changed();
    }
    /* Prüft nach jeder Änderung, wie viele Ziele getroffen sind */
    function judge() {
      if (!puzzle) return;
      const t = puzzle.built.targets, st = (x) => rays.targets.get(x);
      const ok = t.filter((x) => st(x) === 'ok').length, wrong = t.filter((x) => st(x) === 'falsch').length;
      puzzle.won = ok === t.length;
      let msg;
      if (puzzle.won) {
        if (!solvedIds.has(puzzle.def.id)) saveSolved(puzzle.def.id);
        msg = puzzle.last ? '🏆 Super! Du hast <b>alle Rätsel</b> gelöst!' : '⭐ Geschafft! Jedes Ziel bekommt sein Licht.';
      } else {
        msg = `Getroffen: <b>${ok}</b> von <b>${t.length}</b>.` + (wrong ? ' Ein Ziel bekommt noch die <b>falsche Farbe</b>.' : '');
      }
      if (rStatus.innerHTML !== msg) rStatus.innerHTML = msg;
      nextBtn.hidden = !puzzle.won || puzzle.last;
      bench.classList.toggle('won', puzzle.won);
      levelBtns[puzzle.index].classList.toggle('done', solvedIds.has(puzzle.def.id));
    }
    function select(o) { selected = o; refresh(); }
    function turn(deg) { if (!selected || selected.locked) return; selected.angle += (deg * Math.PI) / 180; changed(); }
    function take(o) { if (o.locked) return; objects.splice(objects.indexOf(o), 1); if (selected === o) select(null); changed(); }
    const keep = (o) => {
      o.x = WW.clamp(o.x, 30, view[2] - 30);
      o.y = WW.clamp(o.y, 30, view[3] - 30);
    };

    /* Neues Teil auf die Werkbank legen. Ohne Ort: in den Strahl vor die Lampe. */
    function drop(kind, at) {
      if (puzzle && objects.filter((x) => !x.locked && x.kind === kind).length >= (puzzle.def.allowed[kind] || 0)) return;
      const o = { kind, x: 0, y: 0, angle: kind === 'prisma' ? 0.3 : 0 };
      if (at) [o.x, o.y] = at;
      else if (puzzle) {
        /* Im Rätsel nicht gleich in den Strahl, sondern an den Rand: Das Kind muss selbst zielen */
        const spots = [];
        for (let y = view[3] - 90; y > 60; y -= 120) for (let x = view[2] - 110; x > 120; x -= 130) spots.push([x, y]);
        const free = ([x, y]) => objects.every((b) => Math.hypot(b.x - x, b.y - y) > 110);
        [o.x, o.y] = spots.find(free) || [view[2] - 110, view[3] - 90];
      } else {
        /* Erster freier Platz im Strahl, sonst irgendwo frei auf der Werkbank */
        const d = optics.rot([1, 0], lamp.angle);
        const spots = [];
        for (let s = 190; s < 2000; s += 150) spots.push([lamp.x + d[0] * s, lamp.y + d[1] * s + (kind === 'prisma' ? 20 : 0)]);
        for (let y = 110; y < view[3]; y += 160) for (let x = 190; x < view[2]; x += 160) spots.push([x, y]);
        const free = ([x, y]) => x > 60 && x < view[2] - 60 && y > 60 && y < view[3] - 60 && objects.every((b) => Math.hypot(b.x - x, b.y - y) > 140);
        [o.x, o.y] = spots.find(free) || [view[2] / 2, view[3] / 2];
      }
      keep(o);
      objects.push(o);
      select(o);
      changed();
    }

    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    const over = WW.lab.over;

    /* Auf der Werkbank: verschieben, am Griff drehen, zurück ins Inventar legen */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const p = toWorld(e);
      if (selected && !selected.locked) {
        const [hx, hy] = handlePos(selected);
        if (Math.hypot(p[0] - hx, p[1] - hy) < 24) {
          drag = { mode: 'turn', obj: selected, id: e.pointerId };
          canvas.setPointerCapture(e.pointerId);
          return;
        }
      }
      const o = [...objects].reverse().find((x) => hits(x, p));
      select(o || null);
      if (o && !o.locked) {
        drag = { mode: 'move', obj: o, id: e.pointerId, dx: o.x - p[0], dy: o.y - p[1] };
        canvas.setPointerCapture(e.pointerId);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const p = toWorld(e), o = drag.obj;
      if (drag.mode === 'turn') {
        o.angle = Math.atan2(p[1] - o.y, p[0] - o.x);
        /* Gerade Lagen rasten leicht ein */
        const snap = Math.round(o.angle / (Math.PI / 4)) * (Math.PI / 4);
        if (Math.abs(o.angle - snap) < 0.05) o.angle = snap;
      } else {
        o.x = p[0] + drag.dx;
        o.y = p[1] + drag.dy;
        keep(o);
        inventory.classList.toggle('target', over(inventory, e));
      }
      dirty = true;
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.mode === 'move' && over(inventory, e)) take(drag.obj);
      inventory.classList.remove('target');
      drag = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', (e) => {
      if (!selected || selected.locked) return;
      e.preventDefault();
      selected.angle += Math.sign(e.deltaY) * (Math.PI / 72);
      dirty = true;
    }, { passive: false });

    /* Größe: Die Werkbank ist mindestens 700 × 480 Punkte groß gedacht. */
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      const key = Math.round(r.width) + 'x' + Math.round(window.innerHeight);
      if (fitted !== key && started) { fitted = key; fitBar(); }
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        started = true;
        if (!lamp) startFree();
        objects.forEach(keep);
        dirty = true;
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    let time = 0, last = performance.now();
    function frame(now) {
      if (!canvas.isConnected) { window.removeEventListener('resize', onResize); return; }
      requestAnimationFrame(frame);
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!resize()) return;
      if (dirty) { rays = optics.trace(objects, view); dirty = false; judge(); }
      ctx.clearRect(0, 0, view[2], view[3]);
      /* Punkteraster */
      ctx.fillStyle = 'rgba(214, 190, 255, 0.16)';
      for (let x = 25; x < view[2]; x += 50) for (let y = 25; y < view[3]; y += 50) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      objects.forEach((o) => o !== lamp && optics.KINDS[o.kind].optic === 'glass' && drawObject(ctx, o, false));
      drawRays(ctx, rays, time, calm);
      objects.forEach((o) => (o === lamp || optics.KINDS[o.kind].optic !== 'glass') && drawObject(ctx, o, false, rays.targets && rays.targets.get(o)));
      if (selected) drawObject(ctx, selected, true, rays.targets && rays.targets.get(selected));
      /* Ring am Teil, außer während man es zieht oder dreht */
      if (selected && !drag && !selected.locked) ring.show(actions(selected), selected.x * scale, selected.y * scale, (HANDLE + 13) * scale + 40);
      else ring.hide();
    }
    refresh();
    requestAnimationFrame(frame);

    return (key) => {
      if (!selected) return;
      if (key === 'ArrowLeft') turn(-5);
      if (key === 'ArrowRight') turn(5);
      if ((key === 'Delete' || key === 'Backspace') && selected !== lamp) take(selected);
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'licht',
    id: 'lichtlabor',
    title: 'Lichtlabor',
    tagline: 'Lenke den Lichtstrahl',
    art,
    view: { radius: 2.2 },
    thumbView: { radius: 2.9 },
    play,
  });
})(window.WW);
