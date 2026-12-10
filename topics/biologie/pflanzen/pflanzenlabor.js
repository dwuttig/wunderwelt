/* Unterthema: Biologie › Pflanzen › Pflanzenlabor
   Eine 2D-Werkbank: Samen, Licht, Wasser, Erde und Wärme aus dem Inventar auf die
   Werkbank ziehen und mit dem Zeitraffer zusehen, wie die Pflanze wächst – oder
   verkümmert. Die Rechnung steckt in js/engine/plant.js. */
(function (WW) {
  'use strict';
  const { node, kit, models } = WW;
  const P = WW.plant;
  const TAU = Math.PI * 2;

  /* ---------- Kachelbild: Keimling in Erde ---------- */
  function art(scene) {
    const g = scene.add(node());
    models.soil(g, -0.55, 1.0, 2.6);
    const path = [[0, -0.55, 0], [0.05, -0.05, 0], [-0.03, 0.45, 0], [0.04, 0.95, 0]];
    const stem = g.add(models.growTube(path, 0.07, models.stemMat()));
    const pairs = [0.45, 0.8].map((u, i) => [-1, 1].map((s) => {
      const at = models.along(path, u);
      return g.add(models.leaf({ pos: at, rot: [0, s > 0 ? 0 : Math.PI, 0.35], scale: 0.55 - i * 0.12 }));
    }));
    const sun = kit.ball(g, '#ffd75a', [-1.5, 1.2, 0], 0.28, 'solid');
    return (t) => {
      const grow = 0.55 + 0.45 * Math.sin(t * 0.9);
      stem.set(grow);
      pairs.forEach((pair, i) => pair.forEach((l) => { l.visible = grow > 0.45 + i * 0.35; }));
      sun.scale = [0.28 + Math.sin(t * 2) * 0.02, 0.28, 0.28];
      g.rot[1] = Math.sin(t * 0.3) * 0.4;
    };
  }

  /* ---------- Teile ---------- */
  /* group: Inventar-Abschnitt; one: je Gruppe nur eins (ersetzt das andere); levels: Stufen im Ringmenü */
  const PARTS = {
    bohne: { title: 'Bohne', group: 'Samen', one: 'samen' },
    kresse: { title: 'Kressesamen', group: 'Samen', one: 'samen' },
    sonnenblume: { title: 'Sonnenblumenkern', group: 'Samen', one: 'samen' },
    sonne: { title: 'Sonne', group: 'Licht', w: 110, h: 100, levels: { schattig: ['☁', 'Schattig', 0.5], hell: ['☀', 'Hell', 1] }, start: 'hell' },
    lampe: { title: 'Lampe', group: 'Licht', w: 70, h: 110, levels: { schwach: ['◐', 'Schwach', 0.3], hell: ['●', 'Hell', 0.75] }, start: 'hell' },
    kiste: { title: 'Dunkelkiste', group: 'Licht', w: 230, h: 260 },
    kanne: { title: 'Gießkanne', group: 'Wasser', w: 120, h: 90, levels: { wenig: ['💧', 'Wenig', 0.5], genug: ['💦', 'Genug', 1], viel: ['🌊', 'Viel', 2.5] }, start: 'genug' },
    sand: { title: 'Sand', group: 'Erde', one: 'soil' },
    erde: { title: 'Blumenerde', group: 'Erde', one: 'soil' },
    lehm: { title: 'Lehm', group: 'Erde', one: 'soil' },
    duenger: { title: 'Dünger', group: 'Nährstoffe', w: 100, h: 100, levels: { wenig: ['🌱', 'Wenig', 1], viel: ['🧂', 'Viel', 3] }, start: 'wenig' },
    heizung: { title: 'Heizung', group: 'Wärme', w: 100, h: 90, levels: { warm: ['♨', 'Warm', 28], heiss: ['🔥', 'Heiß', 40] }, start: 'warm' },
    eis: { title: 'Eis', group: 'Wärme', w: 90, h: 80, levels: { kuehl: ['❄', 'Kühl', 10], kalt: ['🧊', 'Kalt', 3] }, start: 'kuehl' },
  };
  /* Die Zahlen der Stufen stehen in plant.js (dort rechnet auch das Rätsel damit) */
  for (const [k, vals] of Object.entries(P.VALUES)) for (const [id, v] of Object.entries(vals)) PARTS[k].levels[id][2] = v;
  const GROUPS = ['Samen', 'Licht', 'Wasser', 'Erde', 'Nährstoffe', 'Wärme'];

  /* ---------- Texte ---------- */
  const INTRO = 'Ziehe <b>Samen</b>, <b>Licht</b>, <b>Wasser</b>, <b>Erde</b> und <b>Wärme</b> aus dem Inventar auf die Werkbank. Dann schiebe den <b>Zeitraffer</b>: Du siehst, wie die Pflanze wächst oder verkümmert.';
  const INFO = {
    topf: 'Im <b>Glastopf</b> siehst du auch die Wurzeln. Mit den Knöpfen wählst du eine andere <b>Erde</b>.',
    bohne: 'Die <b>Bohne</b> ist ein Samen. Drinnen schläft ein winziger Keimling mit einem Vorrat zum Essen. Mit <b>Wasser</b> und <b>Wärme</b> wacht er auf.',
    kresse: '<b>Kresse</b> ist schnell: Schon nach wenigen Tagen ist sie groß. Sie bleibt aber klein.',
    sonnenblume: 'Aus einem <b>Sonnenblumenkern</b> wird eine sehr große Pflanze. Sie braucht lange, viel Licht und viel Wasser.',
    sonne: 'Die <b>Sonne</b> schickt Licht. Das <b>Blattgrün</b> macht damit aus Wasser und CO₂ Zucker und Sauerstoff. Das nennt man <b>Photosynthese</b>. Vom Zucker wächst die Pflanze.',
    lampe: 'Auch das Licht einer <b>Lampe</b> kann die Pflanze nutzen. Es ist aber meistens schwächer als Sonnenlicht.',
    kiste: 'Unter der <b>Dunkelkiste</b> kommt kein Licht an. Ohne Licht gibt es keine Photosynthese. Die Pflanze kann nur ihren Vorrat aus dem Samen verbrauchen.',
    kanne: 'Pflanzen brauchen <b>Wasser</b>. Mit den Wurzeln nehmen sie es auf. Zu wenig lässt sie welken. <b>Zu viel</b> ist auch schlecht: Dann fehlt den Wurzeln die Luft zum Atmen.',
    sand: '<b>Sand</b> ist grob. Das Wasser läuft schnell durch, und es sind kaum Nährstoffe drin.',
    erde: '<b>Blumenerde</b> ist locker und hält Wasser fest. Sie hat viele Nährstoffe aus verrotteten Pflanzen.',
    lehm: '<b>Lehm</b> hält viel Wasser fest. Er ist aber schwer und fest. Die Wurzeln kommen schlecht voran.',
    duenger: '<b>Dünger</b> enthält Nährstoffe für die Wurzeln. Ein bisschen hilft besonders in magerer Erde. Aber <b>zu viel</b> Dünger „verbrennt“ die Wurzeln.',
    heizung: 'Die <b>Heizung</b> macht es warm. Warm läuft alles in der Pflanze schneller ab. Wird es zu heiß, schadet das den Zellen.',
    eis: 'Mit <b>Eis</b> wird es kalt. Bei Kälte läuft in der Pflanze alles sehr langsam. Samen warten dann einfach ab.',
  };
  const STAGE = {
    leer: 'Im Topf liegt noch kein Samen. Zieh einen hinein!',
    samen: 'Der Samen <b>schläft</b> noch in der Erde.',
    keimling: 'Der Samen ist <b>gekeimt</b>: Ein Keimling mit Wurzel und ersten Blättchen.',
    jung: 'Die Pflanze ist noch <b>jung</b> und wächst.',
    gross: 'Die Pflanze ist <b>groß</b> geworden.',
    bluete: 'Die Pflanze <b>blüht</b>. Daraus entstehen neue Samen.',
    dunkel: 'Der Keimling ist <b>lang, dünn und blass</b>. Er sucht nach Licht.',
    tot: 'Die Pflanze ist <b>verkümmert</b>.',
  };
  const REASON = {
    ok: 'Alles passt: Licht, Wasser, Wärme und Erde.',
    samenTrocken: 'Ohne <b>Wasser</b> keimt der Samen nicht.',
    samenNass: 'In so nasser Erde bekommt der Samen keine Luft und fault.',
    samenKalt: 'Es ist zu <b>kalt</b>. Der Samen wartet auf Wärme.',
    samenHeiss: 'Es ist zu <b>heiß</b> zum Keimen.',
    samenWartet: 'Er braucht noch ein paar Tage zum Keimen.',
    dunkel: 'Ohne Licht kann sie keinen Zucker machen. Sie lebt nur vom Vorrat im Samen.',
    dunkelLeer: 'Der Vorrat im Samen ist <b>aufgebraucht</b>. Ohne Licht kann sie nicht überleben.',
    dunkelTot: 'Ohne Licht war der Vorrat im Samen bald aufgebraucht. Sie ist <b>verhungert</b>.',
    schatten: 'Es ist zu <b>wenig Licht</b> da. Darum macht sie nur wenig Zucker und wächst langsam.',
    trocken: 'Es fehlt <b>Wasser</b>: Die Pflanze welkt.',
    nass: 'Es ist zu <b>nass</b>. Den Wurzeln fehlt die Luft zum Atmen, und sie faulen.',
    kalt: 'Es ist zu <b>kalt</b>. In der Pflanze läuft alles sehr langsam.',
    heiss: 'Es ist zu <b>heiß</b>. Das schadet den Zellen der Pflanze.',
    sand: 'Im <b>Sand</b> fehlen Nährstoffe, und das Wasser läuft durch.',
    duengerViel: 'Es ist <b>zu viel Dünger</b> da. Er verbrennt die Wurzeln.',
    lehm: 'Im <b>Lehm</b> kommen die Wurzeln schlecht voran.',
  };
  if (WW.speech) WW.speech.known('Pflanzenlabor', INTRO, Object.values(PARTS).map((p) => p.title), Object.values(INFO), Object.values(STAGE), Object.values(REASON),
    WW.lab.riddleTexts(P.LEVELS));

  /* ---------- Zeichnen ---------- */
  const mixColor = (a, b, f) => {
    const pa = a.match(/\w\w/g).map((x) => parseInt(x, 16)), pb = b.match(/\w\w/g).map((x) => parseInt(x, 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * f).toString(16).padStart(2, '0')).join('');
  };
  const SOIL_COLOR = { sand: '#dcc287', erde: '#6b4528', lehm: '#a8663c' };
  /* Streupunkte für Erdkörner, immer dieselben */
  const GRAINS = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 70 }, () => [r(), r(), r()]); })();

  function leafShape(ctx, x, y, ang, len, wid, color) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.85, 0); ctx.stroke();
    ctx.restore();
  }

  function seedShape(ctx, kind, s = 1) {
    ctx.save(); ctx.scale(s, s); ctx.lineWidth = 1.5;
    if (kind === 'bohne') {
      ctx.beginPath(); ctx.moveTo(-14, -2); ctx.bezierCurveTo(-14, -14, 10, -16, 15, -4); ctx.bezierCurveTo(18, 6, 4, 14, -8, 10); ctx.bezierCurveTo(-4, 6, -12, 4, -14, -2);
      ctx.fillStyle = '#c4785a'; ctx.fill(); ctx.strokeStyle = '#e8a888'; ctx.stroke();
      ctx.fillStyle = '#f4e4d0'; ctx.beginPath(); ctx.ellipse(1, -2, 4, 1.8, 0.3, 0, TAU); ctx.fill();
    } else if (kind === 'kresse') {
      ctx.fillStyle = '#8a4a24';
      for (const [x, y] of [[-9, 2], [-2, -6], [6, 3], [0, 8], [10, -5], [-10, -8]]) { ctx.beginPath(); ctx.ellipse(x, y, 3.4, 2.2, x * 0.2, 0, TAU); ctx.fill(); }
    } else {
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.bezierCurveTo(12, -8, 9, 12, 0, 17); ctx.bezierCurveTo(-9, 12, -12, -8, 0, -17);
      ctx.fillStyle = '#e8e8e0'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 3;
      for (const x of [-4, 4]) { ctx.beginPath(); ctx.moveTo(x * 0.5, -12); ctx.quadraticCurveTo(x * 1.6, 0, x * 0.5, 12); ctx.stroke(); }
    }
    ctx.restore();
  }

  /* Ein Teil an der Stelle (0,0) zeichnen. o.level: Stufe, o.time: Sekunden */
  function drawPart(ctx, kind, o = {}) {
    const lw = (w) => { ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; };
    ctx.save(); lw(2);
    const fillStroke = (f, s) => { ctx.fillStyle = f; ctx.fill(); if (s) { ctx.strokeStyle = s; ctx.stroke(); } };
    const t = o.time || 0;
    if (PARTS[kind].group === 'Samen') { seedShape(ctx, kind, 1.7); }
    else if (kind === 'sonne') {
      const dim = o.level === 'schattig';
      const spin = t * 0.25;
      ctx.strokeStyle = dim ? '#f0d878' : '#ffe27a'; lw(4);
      for (let i = 0; i < 12; i++) {
        const a = spin + i * TAU / 12, r0 = 32, r1 = dim ? 40 : 46 + Math.sin(t * 2 + i) * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); fillStroke('#ffd34a', '#fff0a0');
      if (dim) {
        ctx.fillStyle = 'rgba(170, 185, 210, 0.92)';
        for (const [x, y, r] of [[-14, 12, 17], [6, 8, 21], [24, 14, 15], [-2, 20, 18]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
      }
    } else if (kind === 'lampe') {
      ctx.strokeStyle = '#9aa0b0'; lw(3); ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, -30); ctx.stroke(); lw(2);
      ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(10, -30); ctx.lineTo(32, 0); ctx.lineTo(-32, 0); ctx.closePath(); fillStroke('#7d8aa8', '#b8c4e0');
      const strong = o.level !== 'schwach';
      ctx.beginPath(); ctx.arc(0, 8, 12, 0, TAU); fillStroke(strong ? '#fff0a0' : '#c8b878', '#fff8d0');
    } else if (kind === 'kiste') {
      ctx.beginPath(); ctx.roundRect(-34, -22, 68, 52, 5); fillStroke('#a4743c', '#d0a068');
      ctx.fillStyle = '#7a5428'; ctx.fillRect(-34, -22, 68, 12);
      ctx.fillStyle = '#ffe9b0'; ctx.font = '700 22px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('☾', 0, 14);
    } else if (kind === 'kanne') {
      ctx.rotate(o.pour ? 0.45 : 0);
      ctx.beginPath(); ctx.roundRect(-24, -20, 48, 40, 8); fillStroke('#5aa0d8', '#9ad0ff');
      ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(54, -22); ctx.lineTo(60, -16); ctx.lineTo(24, 16); ctx.closePath(); fillStroke('#5aa0d8', '#9ad0ff');
      ctx.beginPath(); ctx.arc(-28, -2, 16, -1.2, 1.2); ctx.strokeStyle = '#9ad0ff'; lw(5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(54, -24); ctx.lineTo(66, -26); ctx.lineTo(64, -12); ctx.closePath(); fillStroke('#7ab8e8');
    } else if (kind === 'sand' || kind === 'erde' || kind === 'lehm') {
      ctx.beginPath(); ctx.moveTo(-40, 24); ctx.quadraticCurveTo(-30, -26, 0, -28); ctx.quadraticCurveTo(30, -26, 40, 24); ctx.closePath();
      fillStroke(SOIL_COLOR[kind], mixColor(SOIL_COLOR[kind], 'ffffff', 0.35));
      ctx.fillStyle = mixColor(SOIL_COLOR[kind], kind === 'sand' ? 'ffffff' : '000000', 0.3);
      for (const [x, y] of [[-14, 8], [6, -8], [18, 12], [-2, 16], [-22, 18], [12, -16]]) { ctx.beginPath(); ctx.arc(x, y, kind === 'sand' ? 2 : 3, 0, TAU); ctx.fill(); }
    } else if (kind === 'duenger') {
      ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(26, -30); ctx.lineTo(32, 30); ctx.lineTo(-32, 30); ctx.closePath(); fillStroke('#7aa04a', '#c4e08a');
      ctx.fillStyle = '#e8f0d0'; ctx.beginPath(); ctx.roundRect(-18, -12, 36, 24, 4); ctx.fill();
      ctx.fillStyle = '#4a6a2a'; ctx.font = '700 16px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NPK', 0, 0);
      ctx.fillStyle = '#a8c870'; ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(-20, -38); ctx.lineTo(20, -38); ctx.lineTo(26, -30); ctx.closePath(); ctx.fill();
    } else if (kind === 'heizung') {
      const hot = o.level === 'heiss';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.roundRect(-36 + i * 16, -24, 11, 50, 5); fillStroke(hot ? '#ff6a3a' : '#e89a5a', hot ? '#ffd0a0' : '#ffd8b0'); }
      ctx.strokeStyle = hot ? '#ffb070' : '#ffc890'; lw(3);
      for (const x of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(x, -32 - Math.sin(t * 3 + x) * 3); ctx.bezierCurveTo(x + 8, -42, x - 8, -50, x, -58); ctx.stroke(); }
    } else if (kind === 'eis') {
      ctx.beginPath(); ctx.roundRect(-26, -24, 52, 48, 8); fillStroke('rgba(170, 225, 255, 0.85)', '#e8f8ff');
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.roundRect(-18, -16, 10, 22, 4); ctx.fill();
      ctx.fillStyle = '#e8f8ff'; ctx.font = '16px system-ui'; ctx.textAlign = 'center'; ctx.fillText('❄', 12, 14);
    }
    ctx.restore();
  }

  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(ratio * size / 120, ratio * size / 120);
    ctx.translate(60, 60);
    const fit = { sonne: 1.15, lampe: 0.85, kiste: 1.4, kanne: 0.95, duenger: 1.5, heizung: 1.2, eis: 1.4 }[kind] || 1.5;
    if (kind === 'lampe') ctx.translate(0, 18);
    if (kind === 'kanne') ctx.translate(-4, 0);
    ctx.scale(fit, fit);
    drawPart(ctx, kind, { level: PARTS[kind].start });
    return c;
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = { seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } };
    let day = 12, playing = false, selected = null, view = [0, 0, 1, 1], scale = 1, started = false;
    let sim = null, simKey = '', time = 0, last = performance.now();
    const G = { cx: 0, soilY: 0, floor: 0, potTop: 0, potW: 150, potH: 124, hmax: 240 };

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank mit Blumentopf zum Ausprobieren' });
    const ctx = canvas.getContext('2d');
    const slider = h('input', { type: 'range', min: '0', max: String(P.DAYS), step: '0.05', value: String(day), 'aria-label': 'Zeitraffer in Tagen' });
    const dayLabel = h('span', { class: 'daylabel' });
    const play$ = h('button', { class: 'ghost', type: 'button', onclick: () => { if (!playing && day >= P.DAYS - 0.01) setDay(0); playing = !playing; syncBar(); } }, '▶ Zeitraffer');
    const timebar = h('div', { class: 'timebar' }, play$, slider, dayLabel);
    slider.addEventListener('input', () => { playing = false; setDay(parseFloat(slider.value)); });
    const bench = h('div', { class: 'bench glass' }, canvas, timebar);

    const itemEls = {};
    const sections = [];
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Auf die Werkbank ziehen oder antippen'),
      ...GROUPS.map((name) => { const sec = h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...Object.entries(PARTS).filter(([, p]) => p.group === name).map(([id, p]) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: p.title }, icon(id), h('span', {}, p.title));
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(120 * scale)), drop: () => put(id),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) put(id); });
          itemEls[id] = b;
          return b;
        })));
        sections.push({ el: sec, ids: Object.keys(PARTS).filter((id) => PARTS[id].group === name) });
        return sec;
      }));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : title.textContent + '. ' + text.textContent + ' ' + status.textContent, read) }, '🔊 Vorlesen');
    const reset = h('button', { class: 'ghost', onclick: () => { if (rd.active) rd.start(rd.active.index); else startFree(); } }, '↺ Neu anfangen');
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (js/lab.js): feste Teile lassen sich nicht ändern, geprüft wird am Tag der Stufe */
    let fixed = new Set();
    const rd = WW.lab.riddles({
      h, id: 'pflanzenlabor', levels: P.LEVELS, bench, about,
      refresh: () => refresh(),
      load: (def) => {
        const built = def.make();
        Object.assign(state, { seed: built.seed, soil: built.soil, parts: { ...built.parts } });
        fixed = new Set(built.fixed);
        selected = null; playing = false; setDay(def.day); refresh();
        return built;
      },
      free: () => startFree(),
      check: (a) => {
        const r = outcome(a.def.day), done = !!state.seed && a.def.goal(r);
        const note = !done && (r.reason === 'ok' || r.reason === 'samenWartet') ? ' ' + a.def.texts[0] : '';
        return { done, status: report(r) + note };
      },
    });
    function startFree() {
      Object.assign(state, { seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } });
      fixed = new Set(); selected = null; playing = false; setDay(12); refresh();
    }
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el, about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, reset));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    /* ----- Zustand ----- */
    const cond = () => P.cond(state);
    const outcome = (d) => { const c = cond(), r = P.simulate(c, d); r.cond = c; r.reason = P.reason(r, c); return r; };
    function result() {
      const key = JSON.stringify(cond()) + '|' + day.toFixed(2);
      if (key !== simKey) { simKey = key; sim = outcome(day); }
      return sim;
    }
    const report = (r) => (r.reason === 'leer' ? STAGE.leer : STAGE[r.stage] + ' ' + REASON[r.reason]);
    function setDay(d) {
      day = WW.clamp(d, 0, P.DAYS);
      slider.value = String(day);
      syncBar();
      explain();
    }
    function syncBar() {
      const d = Math.round(day);
      dayLabel.textContent = d === 1 ? '1 Tag' : d + ' Tage';
      play$.textContent = playing ? '⏸ Anhalten' : '▶ Zeitraffer';
    }
    function put(kind) {
      const p = PARTS[kind];
      if (rd.active && !rd.limit(kind)) return;
      if (p.one === 'samen') state.seed = kind;
      else if (p.one === 'soil') state.soil = kind;
      else {
        if (kind === 'heizung') delete state.parts.eis;
        if (kind === 'eis') delete state.parts.heizung;
        state.parts[kind] = state.parts[kind] || p.start || 'an';
      }
      select(p.one ? 'topf' : kind);
    }
    function take(kind) {
      if (fixed.has(kind) || (rd.active && PARTS[kind].one)) return;
      const p = PARTS[kind];
      if (p.one === 'samen') state.seed = null; else delete state.parts[kind];
      select(null);
    }
    const select = (k) => { selected = k; refresh(); };

    function actions(sel) {
      if (fixed.has(sel)) return [];
      if (sel === 'topf') {
        const list = Object.entries(P.SOILS).filter(([id]) => !rd.active || id === state.soil || rd.limit(id)).map(([id, s]) => ({
          id: 'soil-' + id, icon: '●', label: s.title + ' einfüllen', short: s.title, color: SOIL_COLOR[id], on: state.soil === id,
          run: () => { state.soil = id; refresh(); },
        }));
        if (state.seed && !rd.active) list.push({ id: 'weg', icon: '🗑', label: 'Samen entfernen', short: 'Weg', run: () => take(state.seed) });
        return list;
      }
      const p = PARTS[sel], list = [];
      if (p.levels) for (const [id, [ic, short, v]] of Object.entries(p.levels)) {
        list.push({ id: 'lv-' + id, icon: ic, label: short, short, on: state.parts[sel] === id, run: () => { state.parts[sel] = id; refresh(); } });
      }
      list.push({ id: 'weg', icon: '🗑', label: 'Wegnehmen', short: 'Weg', run: () => take(sel) });
      return list;
    }

    function explain() {
      const out = report(result());
      if (status.innerHTML !== out) status.innerHTML = out;
    }
    function refresh() {
      const kind = selected;
      const name = !kind ? 'Pflanzenlabor' : kind === 'topf' ? 'Glastopf' : PARTS[kind].title;
      const info = !kind ? INTRO : INFO[kind];
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== info) text.innerHTML = info;
      syncBar();
      explain();
      rd.refresh();
      updateInventory();
      rd.judge();
    }
    /* Inventar: im Rätsel nur die erlaubten Teile; was schon liegt, ist grau */
    function updateInventory() {
      for (const { ids, el } of sections) {
        let any = false;
        for (const id of ids) {
          const b = itemEls[id], limit = rd.limit(id), p = PARTS[id];
          const placed = p.one === 'samen' ? state.seed === id : p.one === 'soil' ? state.soil === id : !!state.parts[id];
          b.hidden = limit === 0;
          b.disabled = !!rd.active && rd.full(id, placed ? 1 : 0);
          if (limit !== 0) any = true;
        }
        el.hidden = !any;
      }
    }

    /* ----- Orte ----- */
    function slot(kind) {
      const W = view[2], { cx, soilY, floor, potW } = G;
      switch (kind) {
        case 'sonne': return [96, 86];
        case 'lampe': return [W - 170, 92];
        case 'kiste': return [cx, soilY - G.hmax / 2 + 10];
        case 'kanne': return [cx - potW / 2 - 108, soilY - 54];
        case 'duenger': return [cx - potW / 2 - 100, floor - 50];
        case 'heizung': case 'eis': return [cx + potW / 2 + 104, floor - 50];
        default: return null;
      }
    }
    const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
    function hit(pt) {
      for (const k of ['kiste', 'sonne', 'lampe', 'kanne', 'duenger', 'heizung', 'eis']) {
        if (!state.parts[k]) continue;
        const [x, y] = slot(k), p = PARTS[k];
        if (Math.abs(pt[0] - x) <= p.w / 2 && Math.abs(pt[1] - y) <= p.h / 2) return k;
      }
      const { cx, potW, soilY, floor } = G;
      if (Math.abs(pt[0] - cx) <= potW / 2 + 30 && pt[1] > soilY - G.hmax - 10 && pt[1] < floor) return 'topf';
      return null;
    }
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const k = hit(toWorld(e));
      select(k);
      if (k && k !== 'topf' && !fixed.has(k)) { drag = { kind: k, id: e.pointerId, from: toWorld(e), moved: false, at: null }; canvas.setPointerCapture(e.pointerId); }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pt = toWorld(e);
      if (!drag.moved && Math.hypot(pt[0] - drag.from[0], pt[1] - drag.from[1]) > 8) drag.moved = true;
      if (drag.moved) { drag.at = pt; inventory.classList.toggle('target', WW.lab.over(inventory, e)); }
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const kind = drag.kind;
      const gone = drag.moved && e.type !== 'pointercancel' && WW.lab.over(inventory, e);
      drag = null;
      inventory.classList.remove('target');
      if (gone) take(kind);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        G.floor = view[3] - 62 / scale;
        G.cx = view[2] / 2;
        G.potTop = G.floor - G.potH;
        G.soilY = G.potTop + 14;
        G.hmax = Math.min(290, G.soilY - 36);
        if (!started) { started = true; refresh(); }
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    /* ----- Szene ----- */
    function wetness(r) {
      const c = r.cond;
      const a = c.water > 0 ? c.water : Math.max(0, 1 - day / 6) * 0.8;
      return a * P.SOILS[c.soil].water;
    }

    function drawLight(r) {
      const { cx, soilY } = G, c = r.cond, W = view[2];
      /* Nacht, wenn gar kein Licht da ist */
      if (c.light < 0.05) {
        ctx.fillStyle = 'rgba(6, 8, 30, 0.38)'; ctx.fillRect(0, 0, W, G.floor);
        ctx.fillStyle = '#e8ecff'; ctx.beginPath(); ctx.arc(96, 86, 22, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(6, 8, 30, 0.92)'; ctx.beginPath(); ctx.arc(106, 80, 20, 0, TAU); ctx.fill();
      }
      const beam = (x, y, spread, alpha) => {
        const g = ctx.createLinearGradient(x, y, cx, soilY - 40);
        g.addColorStop(0, `rgba(255, 236, 150, ${alpha})`); g.addColorStop(1, 'rgba(255, 236, 150, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6);
        ctx.lineTo(cx + spread, soilY - 10); ctx.lineTo(cx - spread, soilY - 100); ctx.closePath(); ctx.fill();
      };
      if (!state.parts.kiste) {
        if (state.parts.sonne) beam(...slot('sonne'), 90, (state.parts.sonne === 'hell' ? 0.3 : 0.14) * WW.glow.flat * 1.6);
        if (state.parts.lampe) { const [x, y] = slot('lampe'); beam(x, y + 20, 80, (state.parts.lampe === 'hell' ? 0.28 : 0.12) * WW.glow.flat * 1.6); }
      }
    }

    function drawParts() {
      for (const k of ['sonne', 'lampe', 'kanne', 'duenger', 'heizung', 'eis']) {
        if (!state.parts[k]) continue;
        const [x, y] = slot(k);
        ctx.save(); ctx.translate(x, y);
        if (drag && drag.moved && drag.kind === k) ctx.translate(drag.at[0] - x, drag.at[1] - y);
        const f = { sonne: 1.5, lampe: 1.2, kanne: 1.3, duenger: 1.1, heizung: 1.3, eis: 1.4 }[k];
        ctx.scale(f, f);
        drawPart(ctx, k, { level: state.parts[k], time, pour: k === 'kanne' });
        ctx.restore();
      }
    }

    function drawWater(r) {
      const k = state.parts.kanne;
      if (!k) return;
      const [x, y] = slot('kanne'), n = { wenig: 2, genug: 5, viel: 10 }[k];
      const sx = x + 1.3 * 62, sy = y - 8, tx = G.cx - 24;
      ctx.fillStyle = 'rgba(140, 205, 255, 0.9)';
      for (let i = 0; i < n; i++) {
        const f = calm ? (i + 0.5) / n : (time * 1.1 + i / n) % 1;
        const px = sx + (tx - sx) * f * 0.6 + i % 3 * 10 * f, py = sy + (G.soilY - sy) * f * f;
        ctx.beginPath(); ctx.ellipse(px, py, 3.2, 4.6, 0, 0, TAU); ctx.fill();
      }
    }

    function drawPot(r) {
      const { cx, potW, potH, potTop, soilY, floor } = G, L = cx - potW / 2, R = cx + potW / 2;
      const c = r.cond, wet = Math.min(1, wetness(r) / 1.3);
      /* Erde (hinter dem Glas) */
      ctx.save();
      ctx.beginPath(); ctx.rect(L, soilY, potW, floor - soilY); ctx.clip();
      ctx.fillStyle = SOIL_COLOR[c.soil]; ctx.fillRect(L, soilY, potW, floor - soilY);
      ctx.fillStyle = `rgba(20, 50, 110, ${0.1 + wet * 0.35})`; ctx.fillRect(L, soilY, potW, floor - soilY);
      const grain = c.soil === 'sand' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.28)';
      ctx.fillStyle = grain;
      for (const [a, b, s] of GRAINS) { ctx.beginPath(); ctx.arc(L + 6 + a * (potW - 12), soilY + 6 + b * (floor - soilY - 12), c.soil === 'sand' ? 1.8 + s * 1.2 : 2 + s * 3, 0, TAU); ctx.fill(); }
      if (c.dung > 0) { /* Düngerkörner auf der Erde */
        ctx.fillStyle = c.dung > 1.5 ? '#f4f0e0' : '#9ed06a';
        for (let i = 0; i < (c.dung > 1.5 ? 40 : 14); i++) { const [a, b] = GRAINS[i * 7 % GRAINS.length]; ctx.beginPath(); ctx.arc(L + 6 + a * (potW - 12), soilY + 3 + b * 14, 2.4, 0, TAU); ctx.fill(); }
      }
      if (wetness(r) > 1.8) { /* Staunässe: Wasser steht unten im Topf */
        const hh = Math.min(48, (wetness(r) - 1.5) * 34);
        ctx.fillStyle = 'rgba(70, 150, 230, 0.55)'; ctx.fillRect(L, floor - hh, potW, hh);
        ctx.fillStyle = 'rgba(160, 215, 255, 0.8)'; ctx.fillRect(L, floor - hh, potW, 2);
      }
      ctx.restore();
      void potH; void potTop;
    }
    function drawGlass() {
      const { cx, potW, potTop, floor } = G, L = cx - potW / 2, R = cx + potW / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(200, 236, 255, 0.12)'; ctx.strokeStyle = 'rgba(214, 244, 255, 0.8)'; ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(160, 220, 255, 0.6)'; ctx.shadowBlur = 10 * WW.glow.flat;
      ctx.beginPath(); ctx.roundRect(L - 6, potTop - 2, potW + 12, floor - potTop + 6, [6, 6, 12, 12]); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (selected === 'topf') {
        ctx.save(); ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(L - 16, potTop - 12, potW + 32, floor - potTop + 26, 14); ctx.stroke(); ctx.restore();
      }
    }

    function drawPlant(r) {
      if (!r.seed) return;
      const { cx, soilY, potH } = G, sd = P.SEEDS[r.seed], c = r.cond;
      if (!r.germinated) {
        ctx.save(); ctx.translate(cx, soilY + 36); ctx.rotate(0.3);
        seedShape(ctx, r.seed, 1.4);
        ctx.restore();
        return;
      }
      const sway = calm || r.dead ? 0 : Math.sin(time * 1.3) * 0.012;
      const health = r.health, droop = Math.pow(1 - health, 1.1);
      const grow = r.etio ? 0.12 + 0.2 * r.stretch : r.m;
      /* Wurzeln: im Topf sichtbar, bei Trockenheit länger */
      const rot = r.F.W < 0.5 && c.water > 1;
      const rootColor = rot ? '#7a6a52' : r.dead ? '#a89878' : '#f4e6c4';
      const depth = Math.min(potH - 28, (potH - 28) * (0.14 + 0.86 * Math.pow(grow, 0.7)) * (1 + 0.25 * (1 - r.F.W)));
      ctx.strokeStyle = rootColor; ctx.lineCap = 'round';
      ctx.lineWidth = 3 + grow * 2.5;
      ctx.beginPath(); ctx.moveTo(cx, soilY - 2); ctx.bezierCurveTo(cx - 8, soilY + depth * 0.4, cx + 8, soilY + depth * 0.7, cx + 2, soilY + depth); ctx.stroke();
      ctx.lineWidth = 1.8;
      const nSide = Math.min(6, Math.floor(grow * 9));
      for (let i = 0; i < nSide; i++) {
        const s = i % 2 ? 1 : -1, d0 = depth * (0.2 + 0.11 * i), len = Math.min(52, depth * 0.55) * (1 - i * 0.08);
        ctx.beginPath(); ctx.moveTo(cx + (s > 0 ? 2 : -2), soilY + d0);
        ctx.quadraticCurveTo(cx + s * len * 0.6, soilY + d0 + 4, cx + s * len, soilY + d0 + 16 + len * 0.15); ctx.stroke();
      }
      /* Stängel */
      const height = r.etio ? G.hmax * 0.85 * (0.18 + 0.82 * r.stretch) : G.hmax * (sd.size / 1.35) * (0.07 + 0.93 * r.m);
      const p0 = [cx, soilY], tip = [cx + droop * height * 0.6 + sway * height, soilY - height * (1 - 0.5 * droop)];
      const p1 = [cx + sway * height * 0.4, soilY - height * 0.65];
      const at = (u) => [(1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * tip[0], (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * tip[1]];
      const green = health > 0.6 ? mixColor('58c04a', 'c9c940', (1 - health) / 0.4 * 0.5) : health > 0.25 ? mixColor('c9c940', '8c6a3a', (0.6 - health) / 0.35) : '#7a5a34';
      const pale = r.etio ? '#ece8a8' : green;
      ctx.strokeStyle = r.etio ? '#f0ecb0' : mixColor(green, '2a6a28', 0.25);
      ctx.lineWidth = r.etio ? 3 : 4 + 5 * Math.min(1, r.m * (sd.size));
      ctx.beginPath(); ctx.moveTo(...p0); ctx.quadraticCurveTo(...p1, ...tip); ctx.stroke();
      /* Blätter */
      if (r.etio) {
        for (const s of [-1, 1]) leafShape(ctx, tip[0], tip[1], -Math.PI / 2 + s * 0.9, 10 + 6 * r.stretch, 4, '#e8d870');
      } else {
        const pairs = Math.min(8, 1 + Math.floor(r.m * 9));
        const base = (10 + 38 * Math.pow(r.m, 0.8)) * Math.pow(sd.size, 0.35) * (0.6 + 0.4 * Math.min(1, r.F.L + 0.2));
        for (let i = 0; i < pairs; i++) {
          const u = pairs === 1 ? 0.95 : 0.3 + 0.68 * i / (pairs - 1), [x, y] = at(u);
          const len = base * (1 - Math.abs(u - 0.55) * 0.5) * (i === pairs - 1 && pairs > 1 ? 0.7 : 1);
          for (const s of [-1, 1]) {
            const up = 0.5 - droop * 1.9;   /* hängen, wenn die Pflanze welkt */
            leafShape(ctx, x, y, s > 0 ? -up : Math.PI + up, len, len * 0.36, green);
          }
        }
        /* Blüte */
        if (r.flower > 0) {
          const f = r.flower, fs = (0.5 + sd.size * 0.5);
          const col = r.seed === 'sonnenblume' ? '#ffd23a' : r.seed === 'bohne' ? '#fff0f4' : '#ffffff';
          ctx.save(); ctx.translate(tip[0], tip[1]);
          const n = r.seed === 'kresse' ? 4 : 10, pl = (r.seed === 'kresse' ? 6 : 20) * fs * f;
          for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate(i * TAU / n); ctx.beginPath(); ctx.ellipse(pl * 0.9, 0, pl, pl * 0.38, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.restore(); }
          ctx.fillStyle = r.seed === 'sonnenblume' ? '#7a4a22' : '#ffcc3f'; ctx.beginPath(); ctx.arc(0, 0, (r.seed === 'kresse' ? 2.5 : 11) * fs * f, 0, TAU); ctx.fill();
          ctx.restore();
        }
        /* Photosynthese: Sauerstoffbläschen steigen auf */
        if (r.F.L > 0.3 && !r.dead && r.m > 0.1 && !calm) {
          ctx.font = '600 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          for (let i = 0; i < 3; i++) {
            const f = (time * 0.25 + i / 3) % 1, [x, y] = at(0.8 - i * 0.12);
            ctx.globalAlpha = Math.sin(f * Math.PI) * 0.8;
            ctx.strokeStyle = '#d8f4ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + (i - 1) * 30, y - 20 - f * 60, 9, 0, TAU); ctx.stroke();
            ctx.fillStyle = '#e8f8ff'; ctx.fillText('O₂', x + (i - 1) * 30, y - 20 - f * 60);
          }
          ctx.globalAlpha = 1;
        }
      }
      void pale;
    }

    function drawThermo(r) {
      const x = view[2] - 46, y0 = 120, y1 = G.floor - 24, T = r.cond.temp, f = WW.clamp(T / 45);
      ctx.save();
      ctx.strokeStyle = 'rgba(230, 240, 255, 0.8)'; ctx.fillStyle = 'rgba(200, 230, 255, 0.12)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(x - 8, y0, 16, y1 - y0, 8); ctx.fill(); ctx.stroke();
      const col = T <= 12 ? '#6ab8ff' : T >= 30 ? '#ff6a4a' : '#7adf6a';
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8 * WW.glow.flat;
      const top = y1 - 6 - (y1 - y0 - 12) * f;
      ctx.beginPath(); ctx.roundRect(x - 4, top, 8, y1 - 6 - top, 4); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y1 + 6, 11, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#eaf2ff'; ctx.font = '700 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(Math.round(T) + ' °C', x, y0 - 8);
      ctx.restore();
    }

    function drawClimate(r) {
      const T = r.cond.temp, { cx, soilY } = G;
      ctx.save(); ctx.textAlign = 'center';
      if (T >= 32 && !calm) {
        ctx.strokeStyle = `rgba(255, 150, 90, ${0.25 + (T - 32) / 40})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          for (let y = 0; y < 120; y += 6) ctx[y ? 'lineTo' : 'moveTo'](cx + i * 38 + Math.sin(y * 0.12 + time * 3 + i) * 6, soilY - 40 - y);
          ctx.stroke();
        }
      }
      if (T <= 10) {
        ctx.font = '18px system-ui'; ctx.fillStyle = 'rgba(220, 240, 255, 0.9)';
        for (let i = 0; i < 8; i++) {
          const f = calm ? i / 8 : (time * 0.12 + i / 8) % 1;
          ctx.fillText('❄', cx - 130 + ((i * 37) % 260), soilY - 190 + f * 190);
        }
      }
      ctx.restore();
    }

    function drawKiste(r) {
      if (!state.parts.kiste) return;
      const { cx, soilY } = G, w = 210, top = soilY - G.hmax - 26;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 12, 6, 0.55)'; ctx.strokeStyle = '#d0a068'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(cx - w / 2, top, w, soilY - top + 2, [10, 10, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe9b0'; ctx.font = '700 15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('☾ Dunkelkiste', cx, top + 22);
      if (selected === 'kiste') {
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(cx - w / 2 - 8, top - 8, w + 16, soilY - top + 16, 14); ctx.stroke();
      }
      ctx.restore();
    }

    function selectBox(k) {
      if (!k || k === 'topf' || k === 'kiste' || !state.parts[k]) return;
      const [x, y] = slot(k), p = PARTS[k];
      ctx.save(); ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(x - p.w / 2 - 6, y - p.h / 2 - 6, p.w + 12, p.h + 12, 12); ctx.stroke(); ctx.restore();
    }

    function frame(now) {
      if (!canvas.isConnected) return;
      /* Energie sparen: höchstens 30 Bilder pro Sekunde (beim Ziehen volle Rate) */
      if (!drag && now - last < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      time += dt; last = now;
      if (!resize()) return;
      if (playing) {
        setDay(day + dt * 2.2);
        if (day >= P.DAYS) { playing = false; syncBar(); }
      }
      const r = result();
      ctx.clearRect(0, 0, view[2], view[3]);
      const W = view[2];
      drawLight(r);
      /* Tisch */
      ctx.fillStyle = 'rgba(160, 205, 255, 0.14)'; ctx.fillRect(0, G.floor, W, view[3] - G.floor);
      ctx.fillStyle = 'rgba(200, 230, 255, 0.4)'; ctx.fillRect(0, G.floor, W, 2);
      drawPot(r);
      drawPlant(r);
      drawGlass();
      drawParts();
      drawWater(r);
      drawClimate(r);
      drawKiste(r);
      drawThermo(r);
      if (selected) selectBox(selected);

      const held = drag && drag.moved;
      if (selected && !held) {
        if (!actions(selected).length) ring.hide();
        else if (selected === 'topf') ring.show(actions('topf'), G.cx * scale, (G.soilY + 40) * scale, (G.potW / 2 + 52) * scale);
        else if (state.parts[selected]) {
          const [x, y] = slot(selected), p = PARTS[selected];
          ring.show(actions(selected), x * scale, y * scale, Math.max(p.w, p.h) / 2 * scale + 44, selected === 'kiste' ? 0 : undefined);
        } else ring.hide();
      } else ring.hide();
    }
    refresh();
    WW.lab.loop(canvas, frame, { busy: () => playing });

    return (key) => {
      if (selected && selected !== 'topf' && !fixed.has(selected) && (key === 'Delete' || key === 'Backspace')) take(selected);
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'pflanzenlabor',
    title: 'Pflanzenlabor',
    tagline: 'Was braucht eine Pflanze zum Wachsen?',
    art,
    view: { radius: 2.2, target: [0, 0.2, 0] },
    thumbView: { radius: 2.4, target: [0, 0.2, 0] },
    play,
  });
})(window.WW);
