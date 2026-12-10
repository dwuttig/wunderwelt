/* Unterthema: Physik › Kräfte › Magnetlabor
   Eine 2D-Werkbank: Magnete, Kompass und Dinge aus Eisen oder anderen Stoffen
   aus dem Inventar aufs Brett ziehen. Magnete ziehen an und stoßen ab,
   Feldlinien und Eisenspäne zeigen das Magnetfeld. Der Elektromagnet wird erst
   mit Strom aus seiner Batterie zum Magneten (wie im Stromlabor).
   Die Rechnung steckt in js/engine/magnet.js. */
(function (WW) {
  'use strict';
  const { node, kit, cloud } = WW;

  const NORTH = '#d03a32', SOUTH = '#2f9450', STEEL = '#c4d4e0';

  /* ---------- Kachelbild: Stabmagnet mit Feldlinien und Büroklammern ---------- */
  function art(scene) {
    const g = scene.add(node());
    for (const s of [-1, 1]) kit.box(g, [1.1, 0.5, 0.42], s > 0 ? NORTH : SOUTH, [s * 0.55, 0, 0], 'solid', 0.08);
    /* Feldlinien als Bögen von Pol zu Pol */
    for (const side of [-1, 1]) for (const hgt of [0.55, 0.95, 1.4]) {
      const pts = Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * Math.PI;
        return [Math.cos(a) * (0.95 + hgt * 0.55), side * (0.18 + Math.sin(a) * hgt), 0];
      });
      kit.tube(g, pts, 0.022, '#9fc8ff', 'flat');
    }
    const clips = [[1.65, 0.12, 0.6], [1.75, -0.22, -0.3]].map(([x, y, r]) => {
      const c = g.add(node({ pos: [x, y, 0.1], rot: [0, 0, r], scale: 0.7 }));
      kit.tube(c, [[0.1, 0.12, 0], [0.1, -0.2, 0], [0, -0.28, 0], [-0.1, -0.2, 0], [-0.1, 0.24, 0], [0.02, 0.34, 0], [0.16, 0.24, 0], [0.16, -0.26, 0]], 0.035, STEEL);
      return c;
    });
    const sparks = g.add(cloud(6));
    return (t) => {
      for (let i = 0; i < 6; i++) {
        const f = (t * 0.25 + i / 6) % 1, a = f * Math.PI, side = i % 2 ? 1 : -1, hgt = [0.55, 0.95, 1.4][i % 3];
        sparks.set(i, [Math.cos(a) * (0.95 + hgt * 0.55), side * (0.18 + Math.sin(a) * hgt), 0.05], 0.12, '#dcecff', Math.sin(a) * 0.8, 'bubble');
      }
      clips.forEach((c, i) => { c.rot[2] = [0.6, -0.3][i] + Math.sin(t * 1.4 + i * 2) * 0.12; });
      g.rot[1] = Math.sin(t * 0.35) * 0.45;
    };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Zieh <b>Magnete</b> und andere Dinge aus dem Inventar aufs Brett und schieb sie nah zusammen. Die blauen <b>Feldlinien</b> zeigen, wo der Magnet wirkt: Sie laufen vom <b>Nordpol</b> zum <b>Südpol</b>. Tippe ein Teil an, dann erscheinen Knöpfe zum <b>Drehen</b> und <b>Löschen</b>.',
    stabmagnet: 'Ein <b>Stabmagnet</b> hat zwei Enden, die <b>Pole</b>: den <b>Nordpol</b> (rot, N) und den <b>Südpol</b> (grün, S). An den Polen ist seine Kraft am stärksten. Verschiedene Pole ziehen sich <b>an</b>, gleiche Pole stoßen sich <b>ab</b>.',
    hufeisen: 'Ein <b>Hufeisenmagnet</b> ist ein gebogener Magnet. Seine beiden Pole liegen nah beieinander. Darum ist das Feld zwischen ihnen besonders <b>stark</b>.',
    elektromagnet: 'Ein <b>Elektromagnet</b> ist ein Eisennagel, um den viele Male ein Draht gewickelt ist. Das nennt man <b>Spule</b>. Fließt Strom aus der Batterie durch den Draht, wird er zum <b>Magneten</b>. Schaltest du aus, verliert er seine Kraft. Mehr <b>Windungen</b> machen ihn stärker. Tauschst du Plus und Minus, tauschen auch Nordpol und Südpol die Plätze. Den Stromkreis kennst du aus dem <b>Stromlabor</b>.',
    kompass: 'Im <b>Kompass</b> steckt eine kleine Magnetnadel. Ihre rote Spitze ist ein Nordpol. Ohne Magnet in der Nähe zeigt sie nach <b>Norden</b>, denn die Erde ist selbst wie ein riesiger Magnet. Schieb den Kompass an einen Magneten!',
    klammer: 'Eine <b>Büroklammer</b> ist aus Stahl, und Stahl besteht fast nur aus <b>Eisen</b>. Darum zieht der Magnet sie an.',
    nagel: 'Ein <b>Eisennagel</b> wird vom Magneten angezogen. Schau genau: Er dreht sich entlang der <b>Feldlinien</b>.',
    kupfer: 'Ein <b>Kupferdraht</b> ist aus Metall. Trotzdem zieht ihn der Magnet <b>nicht</b> an. Nur wenige Metalle werden angezogen, vor allem <b>Eisen</b>.',
    gummi: 'Ein <b>Radiergummi</b> wird vom Magneten nicht angezogen. Gummi ist <b>nicht magnetisch</b>.',
    holz: 'Ein <b>Holzklotz</b> wird nicht angezogen. Aber die Magnetkraft geht durch Holz <b>hindurch</b>. Leg ihn zwischen Magnet und Büroklammer!',
  };
  const NAMES = { leer: 'Magnetlabor' };
  const MESSAGE = {
    keine: 'Zieh einen <b>Magneten</b> aus dem Inventar aufs Brett.',
    probier: 'Schieb Dinge nah an einen Magneten. Was zieht er an?',
    an: '<b>Nordpol</b> und <b>Südpol</b> ziehen sich <b>an</b>!',
    abN: 'Zwei <b>Nordpole</b> stoßen sich <b>ab</b>!',
    abS: 'Zwei <b>Südpole</b> stoßen sich <b>ab</b>!',
    klammer: 'Die <b>Büroklammer</b> hängt am Magneten. Sie ist aus <b>Eisen</b>, und Eisen wird angezogen.',
    nagel: 'Der <b>Eisennagel</b> hängt am Magneten. Eisen wird angezogen.',
    elektromagnet: 'Der ausgeschaltete <b>Elektromagnet</b> hängt am Magneten: Sein Nagel ist aus <b>Eisen</b>.',
    kupfer: 'Der <b>Kupferdraht</b> bleibt liegen. Kupfer ist ein Metall, aber kein Eisen. Der Magnet zieht ihn <b>nicht</b> an.',
    gummi: 'Der <b>Radiergummi</b> bleibt liegen. Gummi wird <b>nicht</b> angezogen.',
    holz: 'Der <b>Holzklotz</b> bleibt liegen. Holz wird <b>nicht</b> angezogen.',
    aus: 'Der <b>Elektromagnet</b> ist aus. Ohne Strom ist er kein Magnet. Schalte ihn an!',
    kompass: 'Die rote Spitze der <b>Kompassnadel</b> zeigt entlang der <b>Feldlinien</b>: vom Nordpol weg und zum Südpol hin.',
    norden: 'Ohne Magnet in der Nähe zeigt die Kompassnadel nach <b>Norden</b> (oben).',
  };

  /* Für die vorab aufgenommene Vorlesestimme (tools/vorlesen-texte.js) */
  if (WW.speech) {
    WW.speech.known(Object.values(NAMES), Object.values(INFO), Object.values(MESSAGE), Object.values(WW.magnet.KINDS).map((k) => k.title),
      WW.lab.riddleTexts(WW.magnet.LEVELS, { maxTotal: 3 }));
  }

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const LIVE = '#ffd27a', COPPER = '#d08a4c';

  function letter(ctx, ch, x, y, angle, size = 18) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle);
    ctx.fillStyle = '#fff6e0';
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 1);
    ctx.restore();
  }
  function rect(ctx, x0, y0, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x0, y0, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function nail(ctx, half, thick) {
    const g = ctx.createLinearGradient(0, -thick, 0, thick);
    g.addColorStop(0, '#e6eef6'); g.addColorStop(1, '#7c8a98');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-half + 4, -thick); ctx.lineTo(half - 10, -thick); ctx.lineTo(half, 0); ctx.lineTo(half - 10, thick); ctx.lineTo(-half + 4, thick);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-half, -thick * 2, 5, thick * 4);
  }

  /* Ein Teil mittig bei (o.x, o.y), gedreht um o.angle */
  function drawPart(ctx, o) {
    const M = WW.magnet, a = o.angle || 0;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(a);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (o.kind === 'stabmagnet') {
      rect(ctx, 0, -17, 62, 34, [0, 7, 7, 0], NORTH);
      rect(ctx, -62, -17, 62, 34, [7, 0, 0, 7], SOUTH);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-58, -14, 116, 6);
      letter(ctx, 'N', 42, 0, a); letter(ctx, 'S', -42, 0, a);
    } else if (o.kind === 'hufeisen') {
      /* Öffnung nach rechts, Nordpol oben */
      ctx.lineWidth = 24; ctx.lineCap = 'butt';
      ctx.strokeStyle = NORTH;
      ctx.beginPath(); ctx.moveTo(44, -30); ctx.lineTo(-4, -30); ctx.arc(-4, 0, 30, -Math.PI / 2, -Math.PI, true); ctx.stroke();
      ctx.strokeStyle = SOUTH;
      ctx.beginPath(); ctx.arc(-4, 0, 30, Math.PI, Math.PI / 2, true); ctx.lineTo(44, 30); ctx.stroke();
      ctx.fillStyle = STEEL;
      ctx.fillRect(44, -42, 10, 24); ctx.fillRect(44, 18, 10, 24);
      letter(ctx, 'N', 24, -30, a, 16); letter(ctx, 'S', 24, 30, a, 16);
    } else if (o.kind === 'elektromagnet') {
      const live = !!o.on, n = [0, 6, 10, 14][o.turns || 2], s = M.strength(o);
      /* Pole leuchten nur, wenn Strom fließt */
      if (live) {
        for (const side of [-1, 1]) {
          const north = (side > 0) === (s > 0), c = north ? NORTH : SOUTH;
          rect(ctx, side > 0 ? 44 : -60, -15, 16, 30, 5, c);
          letter(ctx, north ? 'N' : 'S', side * 52, 0, a, 14);
        }
      }
      nail(ctx, 60, 6);
      if (live) for (const side of [-1, 1]) rect(ctx, side > 0 ? 44 : -60, -15, 16, 30, 5, null, (side > 0) === (s > 0) ? NORTH : SOUTH);
      /* Windungen */
      ctx.strokeStyle = live ? LIVE : COPPER; ctx.lineWidth = 3.2;
      for (let i = 0; i < n; i++) {
        const x = -38 + (76 * (i + 0.5)) / n;
        ctx.beginPath(); ctx.moveTo(x - 3, -13); ctx.lineTo(x + 3, 13); ctx.stroke();
      }
      /* Batterie unten, Kabel zur Spule. flip: Plus und Minus getauscht */
      const plus = o.flip ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(-38, 12); ctx.lineTo(-38, 44); ctx.lineTo(-30, 44);
      ctx.moveTo(38, 12); ctx.lineTo(38, 44); ctx.lineTo(30, 44);
      ctx.lineWidth = 3.5; ctx.stroke();
      rect(ctx, -30, 31, 30, 26, [6, 0, 0, 6], plus > 0 ? '#2f6f86' : '#c8752c');
      rect(ctx, 0, 31, 30, 26, [0, 6, 6, 0], plus > 0 ? '#c8752c' : '#2f6f86');
      letter(ctx, '+', plus * 15, 44, a, 18); letter(ctx, '−', -plus * 15, 44, a, 18);
      if (!live) { ctx.fillStyle = 'rgba(20, 10, 40, 0.55)'; ctx.beginPath(); ctx.roundRect(-30, 31, 60, 26, 6); ctx.fill(); }
    } else if (o.kind === 'kompass') {
      ctx.rotate(-a);
      ctx.fillStyle = '#3a4250'; ctx.beginPath(); ctx.arc(0, 0, 32, 0, TAU); ctx.fill();
      ctx.fillStyle = '#eef2f6'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5a6270'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('N', 0, -20); ctx.fillText('S', 0, 21); ctx.fillText('O', 21, 1); ctx.fillText('W', -21, 1);
      const n = o.needle === undefined ? -Math.PI / 2 : o.needle;
      ctx.rotate(n);
      ctx.fillStyle = '#e04a3a'; ctx.beginPath(); ctx.moveTo(23, 0); ctx.lineTo(0, -5); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa6b4'; ctx.beginPath(); ctx.moveTo(-23, 0); ctx.lineTo(0, -5); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a4250'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill();
    } else if (o.kind === 'klammer') {
      ctx.strokeStyle = '#e4ecf4'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-23, -8, 46, 16, 8); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-15, -3.5, 32, 7, 3.5); ctx.stroke();
    } else if (o.kind === 'nagel') {
      nail(ctx, 38, 3.5);
    } else if (o.kind === 'kupfer') {
      ctx.strokeStyle = COPPER; ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, x = -24 + 48 * t + Math.cos(t * TAU * 4) * 5, y = Math.sin(t * TAU * 4) * 10;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    } else if (o.kind === 'gummi') {
      rect(ctx, -26, -15, 52, 30, 8, '#ee8fa8', '#ffd0dc');
      ctx.fillStyle = '#5a6c9a'; ctx.beginPath(); ctx.roundRect(10, -15, 16, 30, [0, 8, 8, 0]); ctx.fill();
    } else if (o.kind === 'holz') {
      rect(ctx, -28, -20, 56, 40, 5, '#b07a48', '#d8a878');
      ctx.strokeStyle = 'rgba(80, 40, 10, 0.5)'; ctx.lineWidth = 1.5;
      for (const y of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(-24, y); ctx.bezierCurveTo(-8, y - 4, 8, y + 4, 24, y); ctx.stroke(); }
    }
    ctx.restore();
  }

  /* Gestrichelter Rahmen um das ausgewählte Teil */
  function drawSelection(ctx, o) {
    const rs = WW.magnet.KINDS[o.kind].rects;
    const x0 = Math.min(...rs.map((r) => r[0] - r[2])), x1 = Math.max(...rs.map((r) => r[0] + r[2]));
    const y0 = Math.min(...rs.map((r) => r[1] - r[3])), y1 = Math.max(...rs.map((r) => r[1] + r[3]));
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle || 0);
    ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x0 - 9, y0 - 9, x1 - x0 + 18, y1 - y0 + 18, 12); ctx.stroke();
    ctx.restore();
  }

  /* Feldlinien mit kleinen Pfeilen in Feldrichtung. Die Pfeile gleiten gleichmäßig
     mit der Zeit entlang der Linie (Punkte liegen 6 Bildpunkte auseinander). Der Linienzug wird
     einmal als Path2D gebaut und danach nur noch gezeichnet. */
  const STEP = 6;
  function buildLines(lines) {
    const path = new Path2D();
    for (const l of lines) {
      l.pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    }
    return path;
  }
  function drawLines(ctx, lines, path, time, calm) {
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(150, 200, 255, 0.55)'; ctx.lineWidth = 2;
    ctx.stroke(path);
    ctx.fillStyle = 'rgba(200, 228, 255, 0.85)';
    const gap = 90, shift = calm ? 0 : (time * 28) % gap;
    ctx.beginPath();
    for (const l of lines) {
      const n = l.pts.length;
      for (let s = shift + 30; s < (n - 2) * STEP; s += gap) {
        const i = Math.floor(s / STEP), f = s / STEP - i, p = l.pts[i], q = l.pts[i + 1];
        const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, d = Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(d), sn = Math.sin(d);
        ctx.moveTo(x + 6 * c, y + 6 * sn);
        ctx.lineTo(x - 4 * c + 5 * sn, y - 4 * sn - 5 * c);
        ctx.lineTo(x - 4 * c - 5 * sn, y - 4 * sn + 5 * c);
        ctx.closePath();
      }
    }
    ctx.fill();
    ctx.restore();
  }

  /* Eisenspäne: kurze Striche, die sich nach dem Feld ausrichten */
  function filings(objs, view) {
    const M = WW.magnet, out = [], step = 17;
    for (let y = step / 2; y < view[3]; y += step) for (let x = step / 2; x < view[2]; x += step) {
      /* leicht versetzt, damit es nicht nach Raster aussieht */
      const px = x + ((x * 7.3 + y * 3.1) % 6) - 3, py = y + ((x * 2.7 + y * 5.9) % 6) - 3;
      if (objs.some((o) => M.inside(o, [px, py], 3))) continue;
      const b = M.field(objs, [px, py]), m = Math.hypot(b[0], b[1]);
      if (m < 0.02) continue;
      out.push([px, py, b[0] / m, b[1] / m, Math.min(0.9, m * 2.2)]);
    }
    return out;
  }
  function drawFilings(ctx, list) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineWidth = 1.8; ctx.strokeStyle = '#d6dde6';
    for (const [x, y, dx, dy, k] of list) {
      ctx.globalAlpha = k;
      ctx.beginPath(); ctx.moveTo(x - dx * 5, y - dy * 5); ctx.lineTo(x + dx * 5, y + dy * 5); ctx.stroke();
    }
    ctx.restore();
  }

  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    const k = ratio * size / 150;
    ctx.scale(k, k);
    drawPart(ctx, { kind, x: 75, y: kind === 'elektromagnet' ? 55 : 75, angle: 0, on: true, turns: 2, needle: -Math.PI / 2 });
    return c;
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const M = WW.magnet;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const objs = [];
    let selected = null, view = [0, 0, 1, 1], scale = 1, started = false;
    let lastMessage = '', fitted = '';
    let showLines = true, showFilings = false, contacts = [], lines = [], linePath = null, dust = [], drawn = '';

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank mit Magneten' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const groups = {};
    for (const [id, k] of Object.entries(M.KINDS)) (groups[k.group] = groups[k.group] || []).push(id);
    const sections = [], itemEls = {};
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Aufs Brett ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => { const el = h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: M.KINDS[id].title }, icon(id), h('span', {}, M.KINDS[id].title));
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(150 * scale)),
            drop: (at) => drop(id, at && toWorld({ clientX: at[0], clientY: at[1] })),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) drop(id, null); });
          itemEls[id] = b;
          return b;
        }))); sections.push({ ids, el }); return el; }));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : title.textContent + '. ' + text.textContent + ' ' + status.textContent, read) }, '🔊 Vorlesen');
    const toggle = (label, get, set) => {
      const b = h('button', { class: 'ghost', 'aria-pressed': String(get()), onclick: () => { set(!get()); b.classList.toggle('active', get()); b.setAttribute('aria-pressed', String(get())); drawn = ''; } }, label);
      b.classList.toggle('active', get());
      return b;
    };
    const lineBtn = toggle('〰 Feldlinien', () => showLines, (v) => { showLines = v; });
    const dustBtn = toggle('∴ Eisenspäne', () => showFilings, (v) => { showFilings = v; });
    const clear = h('button', { class: 'ghost', onclick: () => { objs.splice(0, objs.length, ...objs.filter((o) => o.locked)); if (rd.active) rd.active.latched = false; select(null); } }, '↺ Alles Löschen');
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (gemeinsamer Baustein js/lab.js, Stufen in js/engine/magnet-puzzles.js) */
    const rd = WW.lab.riddles({
      h, id: 'magnetlabor', levels: M.LEVELS, bench, about,
      samples: [...Object.values(MESSAGE), ...M.LEVELS.flatMap((l) => l.texts || [])],
      refresh: () => refresh(),
      load: (def) => {
        fitBar();
        const built = def.make(view[2], view[3]);
        built.parts.forEach((p) => { p.locked = true; });
        objs.splice(0, objs.length, ...built.parts);
        select(null); drawn = '';
        return built;
      },
      free: () => startFree(),
      check: (a) => {
        const r = a.def.check({ objs });
        if (a.def.latch) { if (r.done) a.latched = true; r.done = !!a.latched; }
        return { done: r.done, ok: r.ok, total: r.total, status: r.note || lastMessage };
      },
    });
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el,
      about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, lineBtn, dustBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    const turnable = (o) => !M.KINDS[o.kind].compass && !o.locked;
    function actions(o) {
      const list = [];
      if (o.locked && o.kind !== 'elektromagnet') return list;
      if (o.kind === 'elektromagnet') {
        list.push({ id: 'an', icon: o.on ? '⏻' : '⏼', label: o.on ? 'Strom ausschalten' : 'Strom einschalten', short: o.on ? 'Aus' : 'An', on: o.on, run: () => { o.on = !o.on; refresh(); } });
        list.push({ id: 'um', icon: '⇄', label: 'Plus und Minus tauschen', short: 'Umpolen', run: () => { o.flip = !o.flip; refresh(); } });
        list.push({ id: 'spule', icon: ['', '①', '②', '③'][o.turns || 2], label: 'Mehr oder weniger Windungen', short: 'Windungen', run: () => { o.turns = (o.turns || 2) % 3 + 1; refresh(); } });
      }
      if (turnable(o) && !o.locked) {
        list.push({ id: 'links', icon: '⟲', label: 'Nach links drehen', short: 'Links', run: () => turn(-45) });
        list.push({ id: 'rechts', icon: '⟳', label: 'Nach rechts drehen', short: 'Rechts', run: () => turn(45) });
      }
      if ((o.kind === 'stabmagnet' || o.kind === 'hufeisen') && !o.locked) list.push({ id: 'umdrehen', icon: '↻', label: 'Umdrehen: Nordpol und Südpol tauschen die Seite', short: 'Umdrehen', run: () => turn(180) });
      if (!o.locked) list.push({ id: 'weg', icon: '🗑', label: 'Löschen', short: 'Weg', run: () => take(o) });
      return list;
    }

    /* Was gerade passiert, für die Zeile unter der Erklärung */
    function explain() {
      const magnets = objs.filter(M.active);
      let s = '';
      const coilOff = objs.find((o) => o.kind === 'elektromagnet' && !o.on);
      if (!objs.some((o) => M.KINDS[o.kind].magnet)) s = MESSAGE.keine;
      else {
        /* Zwei Magnete nah beieinander: anziehen oder abstoßen? */
        let best = null;
        for (let i = 0; i < magnets.length; i++) for (let j = i + 1; j < magnets.length; j++) {
          for (const p of M.poles(magnets[i])) for (const q of M.poles(magnets[j])) {
            const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
            if (d < 150 && (!best || d < best.d)) best = { d, like: Math.sign(p[2]) === Math.sign(q[2]), north: p[2] > 0 };
          }
        }
        const poleDist = (o) => Math.min(Infinity, ...magnets.filter((m) => m !== o).flatMap(M.poles).map((p) => Math.hypot(p[0] - o.x, p[1] - o.y)));
        const touching = (o) => contacts.some(([a, b]) => (a === o && M.active(b)) || (b === o && M.active(a)));
        const stuck = objs.find((o) => M.ferro(o) && touching(o));
        const idle = objs.find((o) => !M.KINDS[o.kind].magnet && !M.KINDS[o.kind].iron && !M.KINDS[o.kind].compass && (touching(o) || poleDist(o) < 110));
        const compass = objs.find((o) => M.KINDS[o.kind].compass);
        if (best) s = best.like ? (best.north ? MESSAGE.abN : MESSAGE.abS) : MESSAGE.an;
        else if (stuck) s = MESSAGE[stuck.kind];
        else if (idle) s = MESSAGE[idle.kind];
        else if (coilOff && !magnets.length) s = MESSAGE.aus;
        else if (compass) s = poleDist(compass) < 260 ? MESSAGE.kompass : MESSAGE.norden;
        else if (coilOff) s = MESSAGE.aus;
        else s = MESSAGE.probier;
      }
      lastMessage = s;
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      const kind = selected ? selected.kind : 'leer';
      const name = NAMES[kind] || M.KINDS[kind].title;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== INFO[kind]) text.innerHTML = INFO[kind];
      clear.hidden = !!selected || !objs.some((o) => !o.locked);
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles Löschen';
      rd.refresh();
      updateInventory();
    }
    /* Inventar: im Rätsel nur die erlaubten Teile, mit Rest-Anzahl */
    function updateInventory() {
      for (const { ids, el } of sections) {
        let any = false;
        for (const id of ids) {
          const b = itemEls[id], limit = rd.limit(id);
          const left = limit === null ? 1 : limit - objs.filter((o) => !o.locked && o.kind === id).length;
          b.hidden = limit === 0;
          b.disabled = left <= 0;
          const label = M.KINDS[id].title + (limit ? ' ×' + Math.max(0, left) : '');
          if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
          if (limit !== 0) any = true;
        }
        el.hidden = !any;
      }
    }
    /* Die Leiste bekommt die Höhe ihres längsten Textes, damit die festen Teile eines Rätsels nicht verrutschen */
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, status.innerHTML];
      let max = 0;
      const tall = () => { max = Math.max(max, bar.offsetHeight); };
      if (!rd.active) {
        const longest = Object.values(MESSAGE).sort((a, b) => b.length - a.length).slice(0, 3);
        for (const k of Object.keys(INFO)) for (const m of longest) { title.textContent = NAMES[k] || M.KINDS[k].title; text.innerHTML = INFO[k]; status.innerHTML = m; tall(); }
      }
      rd.measure(tall);
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }
    /* Freie Werkbank: Stabmagnet, Kompass und Büroklammer liegen schon bereit */
    function startFree() {
      objs.splice(0, objs.length,
        { kind: 'stabmagnet', x: view[2] * 0.32, y: view[3] * 0.5, angle: 0 },
        { kind: 'kompass', x: view[2] * 0.78, y: view[3] * 0.26, angle: 0 },
        { kind: 'klammer', x: view[2] * 0.78, y: view[3] * 0.72, angle: 0.4 },
      );
      select(null); drawn = '';
      refresh(); fitBar();
    }
    function select(o) { selected = o; refresh(); }
    function turn(deg) {
      if (!selected || !turnable(selected)) return;
      const step = Math.PI / 4;
      selected.angle = Math.round(((selected.angle || 0) + (deg * Math.PI) / 180) / (step / 3)) * (step / 3);
    }
    function take(o) { if (o.locked) return; objs.splice(objs.indexOf(o), 1); if (selected === o) select(null); refresh(); }
    const MARGIN = 40;
    const area = () => [MARGIN, MARGIN, view[2] - MARGIN, view[3] - MARGIN];
    const keep = (o) => { o.x = WW.clamp(o.x, MARGIN, view[2] - MARGIN); o.y = WW.clamp(o.y, MARGIN, view[3] - MARGIN); };

    /* Neues Teil aufs Brett legen. Ohne Ort: erster Platz weit weg von den anderen. */
    function drop(kind, at) {
      if (rd.full(kind, objs.filter((x) => !x.locked && x.kind === kind).length)) return;
      const o = { kind, x: 0, y: 0, angle: 0, vx: 0, vy: 0, on: true, turns: 2, flip: false };
      if (at) [o.x, o.y] = at;
      else {
        const spots = [];
        for (let y = 80; y < view[3] - 60; y += 110) for (let x = 110; x < view[2] - 80; x += 150) spots.push([x, y]);
        const room = ([x, y]) => Math.min(Infinity, ...objs.map((b) => Math.hypot(b.x - x, b.y - y)));
        [o.x, o.y] = spots.sort((p, q) => room(q) - room(p))[0] || [view[2] / 2, view[3] / 2];
      }
      keep(o);
      objs.push(o);
      select(o);
    }
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };

    /* Auf der Werkbank: verschieben, antippen, zurück ins Inventar legen */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const pt = toWorld(e);
      const o = [...objs].reverse().find((x) => M.inside(x, pt, 8));
      select(o || null);
      if (o && !o.locked) {
        drag = { obj: o, id: e.pointerId, dx: o.x - pt[0], dy: o.y - pt[1], from: pt, moved: false };
        canvas.setPointerCapture(e.pointerId);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pt = toWorld(e);
      if (!drag.moved && Math.hypot(pt[0] - drag.from[0], pt[1] - drag.from[1]) > 6) drag.moved = true;
      if (!drag.moved) return;
      drag.obj.x = pt[0] + drag.dx; drag.obj.y = pt[1] + drag.dy;
      keep(drag.obj);
      inventory.classList.toggle('target', WW.lab.over(inventory, e));
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.moved && e.type !== 'pointercancel' && WW.lab.over(inventory, e)) take(drag.obj);
      inventory.classList.remove('target');
      drag = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', (e) => {
      if (!selected || !turnable(selected)) return;
      e.preventDefault();
      selected.angle += Math.sign(e.deltaY) * (Math.PI / 36);
    }, { passive: false });

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      const key = Math.round(r.width) + 'x' + Math.round(window.innerHeight);
      if (fitted !== key && started) { fitted = key; fitBar(); }
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        const old = view;
        view = [0, 0, r.width / scale, r.height / scale];
        if (!started) {
          started = true;
          fitted = key;
          startFree();
          refresh();
        } else if (rd.active) {
          /* Rätsel: Bild wurde größer oder kleiner, alle Teile mitnehmen */
          objs.forEach((p) => { p.x *= view[2] / old[2]; p.y *= view[3] / old[3]; });
        }
        objs.forEach(keep);
        drawn = '';
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    let time = 0, last = performance.now();
    function frame(now) {
      if (!canvas.isConnected) return;
      /* Energie sparen: höchstens 30 Bilder pro Sekunde (beim Ziehen volle Rate) */
      if (!drag && now - last < 30) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      time += dt; last = now;
      if (!resize()) return;
      const held = drag && drag.moved ? drag.obj : null;
      const n = Math.max(1, Math.ceil(dt * 120));
      for (let i = 0; i < n; i++) contacts = M.step(objs, dt / n, held, area());
      explain();
      rd.judge();
      /* Feldlinien und Späne nur neu rechnen, wenn sich ein Magnet verändert hat */
      const key = objs.filter(M.active).map((o) => [o.x, o.y, o.angle, M.strength(o)].map((v) => Math.round(v)).join()).join('|') + showLines + showFilings + view[2] + view[3];
      if (key !== drawn) {
        drawn = key;
        lines = showLines ? M.lines(objs, view) : [];
        linePath = buildLines(lines);
        dust = showFilings ? filings(objs, view) : [];
      }
      ctx.clearRect(0, 0, view[2], view[3]);
      ctx.fillStyle = 'rgba(160, 205, 255, 0.16)';
      for (let x = 25; x < view[2]; x += 50) for (let y = 25; y < view[3]; y += 50) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      /* Himmelsrichtung für den Kompass */
      ctx.save();
      ctx.fillStyle = 'rgba(214, 228, 255, 0.6)'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('↑ Norden', view[2] - 14, 22);
      ctx.restore();
      if (showFilings) drawFilings(ctx, dust);
      if (showLines) drawLines(ctx, lines, linePath, time, calm);
      for (const o of objs) drawPart(ctx, o);
      if (selected) drawSelection(ctx, selected);
      if (selected && !held) {
        const rs = M.KINDS[selected.kind].rects, reach = Math.max(...rs.map((r) => Math.hypot(Math.abs(r[0]) + r[2], Math.abs(r[1]) + r[3])));
        ring.show(actions(selected), selected.x * scale, selected.y * scale, reach * scale + 40);
      } else ring.hide();
    }
    refresh();
    WW.lab.loop(canvas, frame, { busy: () => objs.some((o) => Math.hypot(o.vx || 0, o.vy || 0) > 4) });

    return (key) => {
      if (!selected) return;
      if (key === 'ArrowLeft') turn(-45);
      if (key === 'ArrowRight') turn(45);
      if (key === 'Delete' || key === 'Backspace') take(selected);
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'magnetlabor',
    title: 'Magnetlabor',
    tagline: 'Probier aus, was Magnete können',
    art,
    view: { radius: 2.3 },
    thumbView: { radius: 2.8 },
    play,
  });
})(window.WW);
