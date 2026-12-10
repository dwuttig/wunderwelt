/* Unterthema: Physik › Kräfte › Schwerkraftlabor
   Eine 2D-Werkbank: Kugeln, Klotz und Feder fallen, rollen die Rampe hinunter oder
   hängen als Pendel. Masse, Neigung und Reibung sind einstellbar, die Schwerkraft
   ist wählbar (Erde oder Mond). Die Rechnung steckt in js/engine/motion.js. */
(function (WW) {
  'use strict';
  const { node, kit } = WW;

  /* ---------- Kachelbild: Kugel auf der Rampe, Pendel daneben ---------- */
  function art(scene) {
    const g = scene.add(node());
    const ramp = kit.box(g, [1.7, 0.14, 0.7], '#c08048', [-0.55, -0.45, 0], 'solid', 0.1);
    ramp.rot[2] = -0.38;
    kit.box(g, [3.2, 0.1, 0.8], '#6f86c8', [0, -0.95, 0], 'glass', 0.08);
    const ball = kit.ball(g, '#9aa2ac', [0, 0, 0], 0.2, 'solid');
    kit.box(g, [0.7, 0.06, 0.25], '#b4c2ce', [0.85, 0.92, 0], 'solid', 0.1);
    const swing = g.add(node({ pos: [0.85, 0.9, 0] }));
    kit.rod(swing, [0, 0, 0], [0, -1.2, 0], 0.012, '#d8e4f0');
    kit.ball(swing, '#e8a93a', [0, -1.2, 0], 0.17, 'solid');
    const d = [Math.cos(0.38), -Math.sin(0.38)], n = [Math.sin(0.38), Math.cos(0.38)];
    return (t) => {
      const s = -0.75 + ((t * 0.25) % 1) * 1.5;
      ball.pos = [-0.55 + d[0] * s + n[0] * 0.27, -0.45 + d[1] * s + n[1] * 0.27, 0];
      swing.rot[2] = Math.sin(t * 1.6) * 0.6;
      g.rot[1] = Math.sin(t * 0.35) * 0.35;
    };
  }

  /* ---------- Texte ---------- */
  const WORDS = { stahl: ['Die', 'Sie'], gummi: ['Der', 'Er'], tischtennis: ['Der', 'Er'], klotz: ['Der', 'Er'], feder: ['Die', 'Sie'] };
  const INFO = {
    leer: 'Zieh Dinge aus dem Inventar auf die Werkbank: Sie <b>fallen</b>, <b>rollen</b> die Rampe hinunter oder schwingen am <b>Pendel</b>. Tippe den <b>Boden</b> an, dann kannst du zwischen <b>Erde</b> und <b>Mond</b> wählen.',
    stahl: 'Eine <b>Stahlkugel</b> ist schwer und glatt. Sie rollt gut und springt kaum zurück.',
    gummi: 'Ein <b>Gummiball</b> federt. Er prallt vom Boden zurück und springt immer wieder, jedes Mal etwas niedriger.',
    tischtennis: 'Ein <b>Tischtennisball</b> ist hohl und sehr leicht. Die Luft bremst ihn ein wenig.',
    klotz: 'Ein <b>Klotz</b> rollt nicht, er <b>rutscht</b>. Ob er auf der Rampe liegen bleibt, hängt von der <b>Reibung</b> ab. Sein Gewicht ändert daran nichts.',
    feder: 'Eine <b>Feder</b> ist so leicht, dass die Luft sie stark bremst. Auf dem Mond gibt es keine Luft!',
    rampe: 'Die <b>Rampe</b> ist schräg. Je <b>steiler</b>, desto schneller geht es hinunter. Die <b>Reibung</b> hält die Dinge fest: Auf Eis rutscht alles, auf Gummi greift es gut.',
    pendel: 'Das <b>Pendel</b> schwingt hin und her. Zieh die Kugel zur Seite und lass sie los. Wie lange eine Schwingung dauert, hängt von der <b>Länge</b> ab und von der <b>Schwerkraft</b>, aber nicht vom Gewicht.',
    erde: 'Du bist auf der <b>Erde</b>. Die <b>Schwerkraft</b> zieht alles nach unten. Außerdem gibt es <b>Luft</b>, die leichte Dinge bremst.',
    mond: 'Du bist auf dem <b>Mond</b>. Dort ist die Schwerkraft nur etwa ein <b>Sechstel</b> so stark wie auf der Erde. Alles fällt langsamer und springt höher. Es gibt keine Luft.',
  };
  const NAMES = { leer: 'Schwerkraftlabor', rampe: 'Rampe', pendel: 'Pendel', erde: 'Erde', mond: 'Mond' };
  const STATUS = {
    leer: 'Zieh etwas auf die Werkbank. Tipp: Tippe im Inventar auf ein Ding, dann startet es oben auf der Rampe.',
    nichts: 'Tippe etwas an: Dann siehst du, was es gerade tut. Die Punkte zeigen den Weg.',
    still: 'Es liegt still.',
    haelt: 'Es bleibt liegen: Die <b>Reibung</b> hält es fest.',
    feder: 'Die Luft bremst die Feder stark.',
    federMond: 'Auf dem Mond fällt die Feder genauso schnell wie jede Kugel, denn dort gibt es keine Luft.',
    pendel: 'Zieh die Kugel zur Seite und lass sie los.',
    pendelMond: 'Auf dem Mond schwingt das Pendel viel langsamer.',
  };
  /* Für die vorab aufgenommene Vorlesestimme (tools/vorlesen-texte.js) */
  if (WW.speech) {
    const M = WW.motion;
    WW.speech.known(Object.values(NAMES), Object.values(INFO), Object.values(STATUS), Object.values(M.KINDS).map((k) => k.title),
      'Er fällt.', 'Sie fällt.', 'Er steigt.', 'Sie steigt.', 'Er rollt.', 'Sie rollt.', 'Er rutscht.', 'Sie rutscht.',
      'Er fliegt.', 'Sie fliegt.', 'Er rollt die Rampe hinunter.', 'Sie rollt die Rampe hinunter.',
      'Er rutscht die Rampe hinunter.', 'Sie rutscht die Rampe hinunter.',
      WW.lab.riddleTexts(M.LEVELS, { notes: Object.values(M.RIDDLE_STATUS) }));
  }

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const mfmt = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

  function drawThing(ctx, o, time) {
    const M = WW.motion, K = M.KINDS[o.kind], r = M.radius(o), hw = M.halfWidth(o);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (K.round) {
      ctx.rotate(o.ang || 0);
      const sets = {
        stahl: ['#e2e8ee', '#7a8592', '#2f3640', '#aab4c0'],
        gummi: ['#ff9a8a', '#d8433a', '#8a1f1c', '#ff7060'],
        tischtennis: ['#ffffff', '#f4f0e6', '#d9a55c', '#ffffff'],
      }[o.kind];
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
      g.addColorStop(0, sets[0]); g.addColorStop(0.5, sets[1]); g.addColorStop(1, sets[2]);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = sets[3]; ctx.lineWidth = 2; ctx.stroke();
      /* Drehmarke: sie zeigt, wie sich die Kugel dreht */
      ctx.strokeStyle = o.kind === 'tischtennis' ? '#d9822c' : 'rgba(20, 24, 40, 0.65)'; ctx.lineWidth = Math.max(3, r * 0.16);
      ctx.beginPath(); ctx.moveTo(-r * 0.78, 0); ctx.lineTo(r * 0.78, 0); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.4, r * 0.13, 0, TAU); ctx.fill();
      ctx.rotate(-(o.ang || 0));
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.42, r * 0.2, r * 0.3, -0.6, 0, TAU); ctx.fill();
    } else if (o.kind === 'klotz') {
      ctx.rotate(o.tilt || 0);
      ctx.beginPath(); ctx.roundRect(-hw, -r, hw * 2, r * 2, 6);
      ctx.fillStyle = '#d99a52'; ctx.fill(); ctx.strokeStyle = '#f2c488'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#a8692e'; ctx.lineWidth = 2;
      for (const y of [-r * 0.45, 0, r * 0.45]) { ctx.beginPath(); ctx.moveTo(-hw + 8, y); ctx.bezierCurveTo(-hw * 0.4, y - 4, hw * 0.4, y + 4, hw - 8, y); ctx.stroke(); }
    } else if (o.kind === 'feder') {
      ctx.rotate(o.sway || 0);
      ctx.strokeStyle = '#f3e8d0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-hw, 0); ctx.lineTo(hw, 0); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(6, 0, hw * 0.78, 11, 0, 0, TAU);
      ctx.fillStyle = 'rgba(255, 130, 150, 0.85)'; ctx.fill(); ctx.strokeStyle = '#ffd0d8'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 245, 245, 0.8)'; ctx.lineWidth = 1.2;
      for (let x = -hw * 0.6; x < hw * 0.8; x += 8) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 7, -9); ctx.moveTo(x, 0); ctx.lineTo(x + 7, 9); ctx.stroke(); }
    }
    ctx.restore();
  }

  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d'), K = WW.motion.KINDS[kind];
    const fit = Math.min(1, 100 / Math.max(K.hw * 2, K.r * 2 + 12));
    ctx.scale(ratio * size / 120, ratio * size / 120);
    ctx.translate(60, 60); ctx.scale(fit, fit); ctx.translate(-60, -60);
    drawThing(ctx, { kind, x: 60, y: 60, mass: 'mittel', ang: 0.4, tilt: 0 });
    return c;
  }

  function tag(ctx, text, x, y) {
    ctx.save();
    ctx.font = '600 15px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(12, 18, 40, 0.82)';
    ctx.strokeStyle = 'rgba(255, 195, 77, 0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 12, w, 24, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe2a0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  /* Sterne und Krater: immer gleich verteilt */
  const SKY = Array.from({ length: 46 }, (_, i) => [((i * 97) % 101) / 101, ((i * 57) % 89) / 89, 0.6 + ((i * 13) % 7) / 7]);

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const M = WW.motion;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = [];
    const world = { planet: 'erde', floorY: 400, width: 700, ramp: { foot: [330, 400], len: 290, angle: 25, surface: 'holz' } };
    const pend = M.newPendulum([490, 40]);
    const sky = { key: 'world' };  /* Sinnbild für „der Boden“ (Planet wählen) */
    let selected = null, view = [0, 0, 1, 1], scale = 1, started = false, slow = false, worldAt = 300, lastExplain = 0;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank mit Rampe und Pendel zum Ausprobieren' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const itemEls = {}, sections = [];
    const groups = {};
    for (const [id, k] of Object.entries(M.KINDS)) (groups[k.group] = groups[k.group] || []).push(id);
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Auf die Werkbank ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => { const el = h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = itemEls[id] = h('button', { class: 'item', 'data-kind': id, title: M.KINDS[id].title }, icon(id), h('span', {}, M.KINDS[id].title));
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(120 * scale)),
            drop: (at) => drop(id, at && toWorld({ clientX: at[0], clientY: at[1] })),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) drop(id, null); });
          return b;
        }))); sections.push({ ids, el }); return el; }));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : title.textContent + '. ' + text.textContent + ' ' + status.textContent, read) }, '🔊 Vorlesen');
    const lupe = h('button', { class: 'ghost', 'aria-pressed': 'false', onclick: () => { slow = !slow; lupe.setAttribute('aria-pressed', String(slow)); lupe.textContent = slow ? '🐢 Zeitlupe an' : '🐢 Zeitlupe'; } }, '🐢 Zeitlupe');
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (gemeinsamer Baustein js/lab.js, Stufen in js/engine/motion-puzzles.js) */
    const bm = { world, items, pend, ob: M.newWatch() };
    const rd = WW.lab.riddles({
      h, id: 'schwerkraftlabor', levels: M.LEVELS, bench, about,
      samples: Object.values(M.RIDDLE_STATUS),
      refresh: () => refresh(),
      load: (def) => { fitBar(); M.resetBench(bm, def.setup); select(null); refresh(); return def; },
      free: () => { fitBar(); M.resetBench(bm); select(null); refresh(); },
      /* einmal gelöst, bleibt gelöst, bis das Rätsel neu gestartet wird */
      check: (a) => (a.won ? { done: true } : a.def.check(bm)),
    });
    const clear = h('button', { class: 'ghost', onclick: () => { if (rd.active) { rd.start(rd.active.index); return; } items.length = 0; Object.assign(pend, { phi: 0, w: 0, trail: [], period: 0, lastCross: null }); select(null); refresh(); } }, '↺ Alles Löschen');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el,
      about,
      h('div', { class: 'tools' }, read, lupe, voice && voice(), rd.modeBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    /* ---------- Aktionen im Ringmenü ---------- */
    const massActions = (o) => Object.entries(M.MASSES).map(([id, m]) => ({
      id: 'm-' + id, icon: id === 'leicht' ? '🪶' : id === 'mittel' ? '⚖' : '🏋', label: m.title + ' (Masse)', short: m.title, on: (o.mass || 'mittel') === id,
      run: () => { o.mass = id; if (o !== pend) { fixPosition(o); o.still = false; } else { o.period = 0; o.lastCross = null; } refresh(); },
    }));
    function actions(o) {
      if (o === sky) {
        return Object.entries(M.PLANETS).map(([id, p]) => ({
          id: 'pl-' + id, icon: id === 'erde' ? '🌍' : '🌙', label: p.title + ' wählen', short: p.title, on: world.planet === id,
          run: () => { pend.w *= Math.sqrt(M.PLANETS[id].g / M.PLANETS[world.planet].g); world.planet = id; pend.trail.length = 0; pend.period = 0; pend.lastCross = null; for (const x of items) x.still = false; refresh(); },
        }));
      }
      if (o === world.ramp) {
        return [
          { id: 'steil', icon: '⬈', label: 'Steiler stellen', short: 'Steiler', run: () => tilt(5) },
          { id: 'flach', icon: '⬊', label: 'Flacher stellen', short: 'Flacher', run: () => tilt(-5) },
          ...Object.entries(M.SURFACES).map(([id, s]) => ({
            id: 'rb-' + id, icon: '●', label: s.title + ' (Reibung)', short: s.title, color: s.color, on: o.surface === id,
            run: () => { o.surface = id; for (const x of items) x.still = false; refresh(); },
          })),
        ];
      }
      if (o === pend) {
        return [
          ...massActions(o),
          { id: 'kurz', icon: '↥', label: 'Kurzer Faden', short: 'Kurz', on: o.len === M.LENGTHS.kurz, run: () => { o.len = M.LENGTHS.kurz; o.period = 0; o.lastCross = null; refresh(); } },
          { id: 'lang', icon: '↧', label: 'Langer Faden', short: 'Lang', on: o.len === M.LENGTHS.lang, run: () => { o.len = M.LENGTHS.lang; o.period = 0; o.lastCross = null; refresh(); } },
        ];
      }
      return [...massActions(o), { id: 'weg', icon: '🗑', label: 'Löschen', short: 'Weg', run: () => take(o) }];
    }
    function tilt(d) {
      const R = world.ramp;
      R.angle = WW.clamp(R.angle + d, 10, 50);
      for (const x of items) { x.still = false; fixPosition(x); }
      refresh();
    }

    /* ---------- Texte ---------- */
    function explain() {
      const speedOf = (o) => Math.hypot(o.vx, o.vy) / M.PX;
      let s;
      if (selected && selected !== pend && selected !== sky && selected !== world.ramp) {
        const o = selected, K = M.KINDS[o.kind], [, It] = WORDS[o.kind], v = speedOf(o);
        if (o.still) s = o.contact === 'rampe' ? STATUS.haelt : STATUS.still;
        else {
          let verb;
          if (!o.contact) verb = o.vy > 0 ? 'fällt' : 'steigt';
          else if (K.k && !o.slip) verb = 'rollt';
          else verb = 'rutscht';
          s = `${It} <b>${verb}</b>. Tempo: ${mfmt(v)} m/s.`;
        }
        if (o.kind === 'feder') s += ' ' + (world.planet === 'erde' ? STATUS.feder : STATUS.federMond);
      } else if (selected === pend) {
        s = pend.period ? `Eine Schwingung dauert <b>${mfmt(pend.period)} Sekunden</b>.` : STATUS.pendel;
        if (pend.period && world.planet === 'mond') s += ' ' + STATUS.pendelMond;
      } else if (!items.length) s = STATUS.leer;
      else s = STATUS.nichts;
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      let key = 'leer';
      if (selected === sky) key = world.planet;
      else if (selected === world.ramp) key = 'rampe';
      else if (selected === pend) key = 'pendel';
      else if (selected) key = selected.kind;
      let name = NAMES[key] || (M.KINDS[key] && M.KINDS[key].title) || '';
      if (selected === world.ramp) name = `Rampe: ${world.ramp.angle}°, ${M.SURFACES[world.ramp.surface].title}`;
      const info = INFO[key];
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== info) text.innerHTML = info;
      clear.hidden = !!selected || (!rd.active && !items.length && !pend.phi);
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles Löschen';
      rd.refresh();
      updateInventory();
      explain();
    }
    /* Inventar: im Rätsel nur die erlaubten Dinge, mit Rest-Anzahl */
    function updateInventory() {
      for (const { ids, el } of sections) {
        let any = false;
        for (const id of ids) {
          const b = itemEls[id], limit = rd.limit(id);
          const left = limit === null ? 1 : limit - items.filter((o) => o.kind === id).length;
          b.hidden = limit === 0;
          b.disabled = left <= 0;
          const label = M.KINDS[id].title + (limit ? ' ×' + Math.max(0, left) : '');
          if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
          if (limit !== 0) any = true;
        }
        el.hidden = !any;
      }
    }
    /* Die Leiste bekommt im Rätsel die Höhe ihres längsten Textes, damit die Werkbank nicht springt */
    let fitted = null;
    function fitBar() {
      bar.style.minHeight = '';
      if (!rd.active) return;
      let max = 0;
      rd.measure(() => { max = Math.max(max, bar.offsetHeight); });
      bar.style.minHeight = max + 'px';
    }
    function select(o) { selected = o; refresh(); }
    function take(o) { items.splice(items.indexOf(o), 1); if (selected === o) select(null); refresh(); }

    /* ---------- Orte ---------- */
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    /* In den Keil der Rampe hineingeraten? Dann auf die Rampe setzen. */
    function fixPosition(o) {
      const G = M.rampGeom(world.ramp), r = M.radius(o), hw = M.halfWidth(o);
      o.x = WW.clamp(o.x, hw, world.width - hw);
      o.y = WW.clamp(o.y, r, world.floorY - r);
      const px = o.x - G.T[0], py = o.y - G.T[1];
      const s = px * G.d[0] + py * G.d[1], dist = px * G.n[0] + py * G.n[1];
      if (s > 0 && s < world.ramp.len + r && dist < r) { o.x += G.n[0] * (r - dist); o.y += G.n[1] * (r - dist); }
      else if (o.x > G.T[0] - hw && o.x < G.T[0] && o.y + r > G.T[1]) o.x = G.T[0] - hw;
    }
    function drop(kind, at) {
      if (rd.full(kind, items.filter((o) => o.kind === kind).length)) return;
      const o = M.newThing(kind, 0, 0);
      const G = M.rampGeom(world.ramp), r = M.radius(o);
      if (at) [o.x, o.y] = at;
      else if (kind === 'feder') { o.x = world.width * 0.5; o.y = 50; }
      else {
        const stack = items.filter((b) => b.contact === 'rampe' && b.still === false).length;
        const sOff = r * 1.4 + 6 + stack * 2 * r;
        o.x = G.T[0] + G.d[0] * sOff + G.n[0] * (r + 3);
        o.y = G.T[1] + G.d[1] * sOff + G.n[1] * (r + 3);
      }
      fixPosition(o);
      items.push(o);
      select(o);
    }
    const bobXY = () => M.bobPos(pend);
    const hitThing = (o, pt) => Math.abs(pt[0] - o.x) <= M.halfWidth(o) + 6 && Math.abs(pt[1] - o.y) <= M.radius(o) + 6;
    const hitBob = (pt) => { const b = bobXY(); return Math.hypot(pt[0] - b[0], pt[1] - b[1]) <= M.bobRadius(pend) + 8; };
    const hitRamp = (pt) => {
      const G = M.rampGeom(world.ramp), px = pt[0] - G.T[0], py = pt[1] - G.T[1];
      const s = px * G.d[0] + py * G.d[1], dist = px * G.n[0] + py * G.n[1];
      return s >= -6 && s <= world.ramp.len + 6 && dist <= 6 && pt[1] <= world.floorY + 4 && pt[0] >= G.T[0] - 6;
    };

    /* ---------- Ziehen ---------- */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const pt = toWorld(e);
      const o = [...items].reverse().find((x) => hitThing(x, pt));
      if (o) {
        select(o);
        drag = { obj: o, id: e.pointerId, dx: o.x - pt[0], dy: o.y - pt[1], from: pt, moved: false, hist: [] };
      } else if (hitBob(pt)) {
        select(pend);
        drag = { obj: pend, id: e.pointerId, dx: 0, dy: 0, from: pt, moved: false, hist: [] };
      } else if (hitRamp(pt)) { select(world.ramp); return; }
      else if (pt[1] >= world.floorY - 6) { worldAt = WW.clamp(pt[0], 40, world.width - 40); select(sky); return; }
      else { select(null); return; }
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pt = toWorld(e), o = drag.obj;
      if (!drag.moved && Math.hypot(pt[0] - drag.from[0], pt[1] - drag.from[1]) > 8) drag.moved = true;
      if (!drag.moved) return;
      drag.hist.push([performance.now(), pt[0], pt[1]]);
      if (drag.hist.length > 8) drag.hist.shift();
      if (o === pend) {
        const lim = maxSwing();
        pend.phi = WW.clamp(Math.atan2(pt[0] - pend.pivot[0], pt[1] - pend.pivot[1]), -lim, lim);
        pend.w = 0; pend.trail.length = 0;
      } else {
        o.x = WW.clamp(pt[0] + drag.dx, M.halfWidth(o), world.width - M.halfWidth(o));
        o.y = WW.clamp(pt[1] + drag.dy, M.radius(o), world.floorY - M.radius(o));
        o.vx = o.vy = o.w = 0; o.still = false;
        inventory.classList.toggle('target', WW.lab.over(inventory, e));
      }
    });
    function maxSwing() {
      const reach = Math.min(pend.pivot[0] - M.bobRadius(pend) - 8, world.width - pend.pivot[0] - M.bobRadius(pend) - 8);
      return Math.min(1.2, Math.asin(Math.min(1, reach / pend.len)));
    }
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const o = drag.obj;
      if (drag.moved && o !== pend) {
        if (e.type !== 'pointercancel' && WW.lab.over(inventory, e)) take(o);
        else {
          /* Loslassen mit Schwung: so schnell wie die Hand zuletzt war */
          const hs = drag.hist, now = performance.now();
          if (hs.length > 1 && now - hs[hs.length - 1][0] < 80) {
            const a = hs[Math.max(0, hs.length - 4)], b = hs[hs.length - 1], dt = Math.max(0.016, (b[0] - a[0]) / 1000);
            const vx = (b[1] - a[1]) / dt, vy = (b[2] - a[2]) / dt, sp = Math.hypot(vx, vy), cap = Math.min(1, 1300 / (sp || 1));
            o.vx = vx * cap; o.vy = vy * cap;
          }
          fixPosition(o);
        }
      }
      inventory.classList.remove('target');
      drag = null;
      refresh();
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    /* ---------- Größe ---------- */
    function layout() {
      const old = world.floorY;
      M.layout(world, pend, view[2], view[3]);
      for (const o of items) { o.y += world.floorY - old; fixPosition(o); o.still = false; }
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

    /* ---------- Zeichnen ---------- */
    function drawWorld(time) {
      const W = view[2], H = view[3], F = world.floorY, mond = world.planet === 'mond';
      ctx.save();
      if (mond) {
        for (const [x, y, a] of SKY) { ctx.fillStyle = `rgba(255, 255, 255, ${0.25 * a})`; ctx.beginPath(); ctx.arc(x * W, y * (F - 40) + 10, 1.6 * a, 0, TAU); ctx.fill(); }
        const eg = ctx.createRadialGradient(W * 0.1 - 6, 56, 3, W * 0.1, 62, 24);
        eg.addColorStop(0, '#9ad2ff'); eg.addColorStop(0.6, '#3a82d0'); eg.addColorStop(1, '#1a3e86');
        ctx.globalAlpha = 0.85; ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(W * 0.1, 62, 24, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(190, 196, 208, 0.2)'; ctx.fillRect(0, F, W, H - F);
        ctx.fillStyle = 'rgba(120, 126, 140, 0.35)';
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(W * (0.12 + i * 0.17), F + 14 + (i % 2) * 8, 22 + (i % 3) * 6, 5, 0, 0, TAU); ctx.fill(); }
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        for (const [x, y, s] of [[0.2, 0.18, 1], [0.55, 0.1, 1.3], [0.82, 0.3, 0.9]]) {
          const cx = ((x * W + time * 6 * (calm ? 0 : 1)) % (W + 160)) - 60, cy = y * F * 0.8;
          ctx.beginPath(); ctx.ellipse(cx, cy, 46 * s, 14 * s, 0, 0, TAU); ctx.ellipse(cx + 24 * s, cy - 10 * s, 26 * s, 14 * s, 0, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = 'rgba(110, 210, 140, 0.16)'; ctx.fillRect(0, F, W, H - F);
      }
      ctx.fillStyle = mond ? 'rgba(220, 226, 240, 0.5)' : 'rgba(190, 255, 205, 0.5)';
      ctx.fillRect(0, F, W, 2);
      /* Meterleiste am rechten Rand */
      ctx.strokeStyle = 'rgba(214, 236, 255, 0.4)'; ctx.fillStyle = 'rgba(214, 236, 255, 0.7)'; ctx.lineWidth = 1.5;
      ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let m = 1; F - m * M.PX > 10; m++) {
        const y = F - m * M.PX;
        ctx.beginPath(); ctx.moveTo(W - 14, y); ctx.lineTo(W - 2, y); ctx.stroke();
        ctx.fillText(m + ' m', W - 18, y);
      }
      /* Schild: Planet */
      const p = M.PLANETS[world.planet];
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255, 226, 160, 0.9)'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(`${p.title}: Schwerkraft ${mfmt(p.g)}`, 10, H - 10);
      ctx.restore();
      if (selected === sky) {
        ctx.save(); ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(4, F + 5); ctx.lineTo(W - 4, F + 5); ctx.stroke(); ctx.restore();
      }
    }

    function drawRamp() {
      const R = world.ramp, G = M.rampGeom(R), S = M.SURFACES[R.surface], [T, F] = [G.T, G.F];
      ctx.save();
      ctx.beginPath(); ctx.moveTo(T[0], T[1]); ctx.lineTo(F[0], F[1]); ctx.lineTo(T[0], F[1]); ctx.closePath();
      ctx.fillStyle = 'rgba(120, 140, 200, 0.2)'; ctx.fill();
      ctx.strokeStyle = 'rgba(190, 210, 255, 0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
      /* Oberfläche: Streifen entlang der Schräge */
      const th = 11, n = G.n;
      ctx.beginPath();
      ctx.moveTo(T[0], T[1]); ctx.lineTo(F[0], F[1]); ctx.lineTo(F[0] - n[0] * th, F[1] - n[1] * th); ctx.lineTo(T[0] - n[0] * th, T[1] - n[1] * th); ctx.closePath();
      ctx.fillStyle = S.color; ctx.globalAlpha = R.surface === 'eis' ? 0.55 : 0.9; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(T[0], T[1]); ctx.lineTo(F[0], F[1]); ctx.stroke();
      /* Oberflächenmuster: Eis glänzt, Holz hat Maserung, Gummi hat Rillen */
      ctx.lineWidth = 2;
      for (let s = 12; s < R.len - 4; s += R.surface === 'gummi' ? 10 : R.surface === 'holz' ? 26 : 38) {
        const px = T[0] + G.d[0] * s, py = T[1] + G.d[1] * s;
        if (R.surface === 'gummi') { ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - n[0] * th, py - n[1] * th); ctx.stroke(); }
        else if (R.surface === 'holz') { ctx.strokeStyle = 'rgba(110, 60, 20, 0.55)'; ctx.beginPath(); ctx.moveTo(px - n[0] * 3, py - n[1] * 3); ctx.lineTo(px + G.d[0] * 14 - n[0] * 7, py + G.d[1] * 14 - n[1] * 7); ctx.stroke(); }
        else { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(px - n[0] * 3, py - n[1] * 3); ctx.lineTo(px + G.d[0] * 9 - n[0] * 3, py + G.d[1] * 9 - n[1] * 3); ctx.stroke(); }
      }
      /* Winkel */
      ctx.strokeStyle = 'rgba(255, 226, 160, 0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(F[0], F[1], 64, Math.PI, Math.PI + G.a); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 226, 160, 0.95)'; ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(R.angle + '°', F[0] - 70, F[1] - 8 - 20 * Math.sin(G.a / 2));
      if (selected === R) {
        ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(T[0] - 8, T[1] - 14); ctx.lineTo(F[0] + 8, F[1] - 8); ctx.lineTo(F[0] + 8, F[1] + 4); ctx.lineTo(T[0] - 8, F[1] + 4); ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
    }

    function drawPendulum() {
      const p = pend, b = bobXY(), br = M.bobRadius(p);
      ctx.save();
      ctx.fillStyle = 'rgba(160, 205, 255, 0.3)'; ctx.strokeStyle = 'rgba(214, 236, 255, 0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(p.pivot[0] - 60, p.pivot[1] - 16, 120, 12, 5); ctx.fill(); ctx.stroke();
      /* Spur */
      p.trail.forEach((t, i) => { ctx.fillStyle = `rgba(255, 195, 77, ${0.5 * (i + 1) / p.trail.length})`; ctx.beginPath(); ctx.arc(t[0], t[1], 4, 0, TAU); ctx.fill(); });
      /* Ruhelage */
      ctx.setLineDash([4, 7]); ctx.strokeStyle = 'rgba(214, 236, 255, 0.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(p.pivot[0], p.pivot[1] - 4); ctx.lineTo(p.pivot[0], p.pivot[1] + p.len + br); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#dce8f6'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(p.pivot[0], p.pivot[1] - 4); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const g = ctx.createRadialGradient(b[0] - br * 0.35, b[1] - br * 0.4, br * 0.1, b[0], b[1], br);
      g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.55, '#e8a93a'); g.addColorStop(1, '#8a5a12');
      ctx.fillStyle = g; ctx.strokeStyle = '#ffd88a'; ctx.beginPath(); ctx.arc(b[0], b[1], br, 0, TAU); ctx.fill(); ctx.stroke();
      if (selected === p) {
        ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(b[0], b[1], br + 9, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }

    function drawTrails() {
      for (const o of items) {
        o.trail.forEach((t, i) => {
          ctx.fillStyle = `rgba(255, 226, 160, ${0.55 * (i + 1) / o.trail.length})`;
          ctx.beginPath(); ctx.arc(t[0], t[1], 3.5, 0, TAU); ctx.fill();
        });
      }
    }

    /* Schilder im Rätsel: Schwingzeit, bestes Tempo, Fallzeiten */
    function drawBadges(show) {
      if (show === 'periode' && pend.period > 0) tag(ctx, `Schwingzeit: ${mfmt(pend.period)} s`, pend.pivot[0], pend.pivot[1] + pend.len + M.bobRadius(pend) + 34);
      else if (show === 'tempo') {
        const G = M.rampGeom(world.ramp);
        tag(ctx, `Bestes Tempo: ${mfmt(bm.ob.rampMax / M.PX)} m/s`, (G.T[0] + G.F[0]) / 2, G.T[1] - 26);
      } else if (show === 'fallzeit') {
        for (const o of items) {
          const f = bm.ob.falls[o.kind];
          if (f && o.fa == null) tag(ctx, `Fallzeit: ${mfmt(f.dur)} s`, WW.clamp(o.x, 70, view[2] - 70), Math.max(16, o.y - M.radius(o) - 22));
        }
      }
    }

    let time = 0, last = performance.now(), acc = 0;
    function frame(now) {
      if (!canvas.isConnected) return;
      /* Energie sparen: höchstens 30 Bilder pro Sekunde (beim Ziehen volle Rate) */
      if (!drag && now - last < 30) return;
      const dt = Math.min(0.05, (now - last) / 1000) * (slow ? 0.25 : 1);
      time += dt; last = now;
      if (!resize()) return;
      const held = drag && drag.moved ? drag.obj : null;
      for (acc += dt; acc > 1 / 240; acc -= 1 / 240) {
        M.step(world, items, 1 / 240, held);
        M.stepPendulum(world, pend, 1 / 240, held === pend);
        if (rd.active) M.watch(bm, 1 / 240, held);
      }
      if (rd.active) {
        const key = Math.round(view[2]);
        if (fitted !== key) { fitted = key; fitBar(); }
        rd.judge();
      }
      /* Spur: alle 0.08 s ein Punkt, solange sich etwas bewegt */
      const G = M.rampGeom(world.ramp);
      for (const o of items) {
        o.tt = (o.tt || 0) + dt;
        if (o.tt > 0.08) {
          o.tt = 0;
          if (Math.hypot(o.vx, o.vy) > 25 && o !== held) { o.trail.push([o.x, o.y]); if (o.trail.length > 28) o.trail.shift(); } else if (o.trail.length) o.trail.shift();
        }
        const goal = o.contact === 'rampe' ? G.a : 0;
        o.tilt = (o.tilt || 0) + (goal - (o.tilt || 0)) * Math.min(1, dt * 14);
        o.sway = o.kind === 'feder' ? (o.contact || world.planet === 'mond' ? 0 : Math.sin(time * 3.1 + o.x * 0.02) * 0.45) : 0;
        if (o === selected && o.contact && o.y > world.floorY + 1) fixPosition(o);
      }
      pend.tt += dt;
      if (pend.tt > 0.08) { pend.tt = 0; if (Math.abs(pend.w) > 0.05 && held !== pend) { pend.trail.push(bobXY()); if (pend.trail.length > 20) pend.trail.shift(); } else if (pend.trail.length) pend.trail.shift(); }
      if (now - lastExplain > 250) { lastExplain = now; explain(); }

      ctx.clearRect(0, 0, view[2], view[3]);
      drawWorld(time);
      drawRamp();
      drawPendulum();
      drawTrails();
      for (const o of items) drawThing(ctx, o, time);
      if (rd.active) drawBadges(rd.active.def.show);
      if (selected && selected !== sky && selected !== world.ramp && selected !== pend) {
        const o = selected, r = M.radius(o), hw = M.halfWidth(o), q = Math.max(r, hw);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(o.x - hw - 8, o.y - r - 8, hw * 2 + 16, r * 2 + 16, 12); ctx.stroke();
        ctx.restore();
      }
      const holding = held && held !== pend;
      if (selected === sky) ring.show(actions(sky), worldAt * scale, world.floorY * scale, 34);
      else if (selected === world.ramp) {
        const G2 = M.rampGeom(world.ramp);
        ring.show(actions(world.ramp), (G2.T[0] + G2.F[0]) / 2 * scale + 10, (G2.T[1] + G2.F[1]) / 2 * scale - 24, 56, -Math.PI / 2 - 0.4);
      } else if (selected === pend && !held) {
        const b = bobXY();
        ring.show(actions(pend), b[0] * scale, b[1] * scale, (M.bobRadius(pend) + 50) * scale);
      } else if (selected && selected !== pend && !holding) {
        ring.show(actions(selected), selected.x * scale, selected.y * scale, (Math.max(M.radius(selected), M.halfWidth(selected))) * scale + 50);
      } else ring.hide();
    }
    refresh();
    WW.lab.loop(canvas, frame, { busy: () => items.some((o) => Math.hypot(o.vx || 0, o.vy || 0) > 25) || Math.abs(pend.w) > 0.05 });

    return (key) => {
      if (selected && selected !== pend && selected !== sky && selected !== world.ramp && (key === 'Delete' || key === 'Backspace')) take(selected);
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'schwerkraftlabor',
    title: 'Schwerkraftlabor',
    tagline: 'Fallen, rollen, schwingen – auch auf dem Mond',
    art,
    view: { radius: 1.6 },
    thumbView: { radius: 2.0 },
    play,
  });
})(window.WW);
