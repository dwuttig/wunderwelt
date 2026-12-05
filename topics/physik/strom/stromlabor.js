/* Unterthema: Physik › Strom › Stromlabor
   Eine 2D-Werkbank: Batterie, Lampe und Schalter aus dem Inventar
   aufs Brett ziehen, dann Kabel von Anschlusspunkt zu Anschlusspunkt ziehen. Die Rechnung steckt in js/engine/circuit.js. */
(function (WW) {
  'use strict';
  const { node, geo, models, kit } = WW;
  const { skin, once } = models;

  /* ---------- Kachelbild: Glühbirne ---------- */
  function art(scene) {
    const g = scene.add(node());
    kit.ball(g, skin('#ffe6b0', '#fff4d8', 0.14, { noise: 0 }), [0, 0.4, 0], 0.95, 'glass');
    kit.lathe(g, [[0.001, -1.3], [0.26, -1.25], [0.42, -1.1], [0.44, -0.55], [0.34, -0.45], [0.001, -0.44]], '#8e9cac');
    for (const y of [-1.0, -0.8, -0.62]) g.add(node({ geo: once('phy-thread', () => geo.torus(0.45, 0.04, 48, 8)), mat: kit.paint('#d8e0e8'), pos: [0, y, 0] }));
    for (const s of [-1, 1]) kit.rod(g, [s * 0.16, -0.45, 0], [s * 0.3, 0.35, 0], 0.025, '#d8c8a8');
    kit.tube(g, [[-0.3, 0.35, 0], [-0.2, 0.55, 0], [-0.1, 0.35, 0], [0, 0.55, 0], [0.1, 0.35, 0], [0.2, 0.55, 0], [0.3, 0.35, 0]], 0.035, '#ffd060', 'flat');
    const halo = g.add(WW.cloud(1));
    return (t) => {
      halo.set(0, [0, 0.42, 0], 2.6, '#ffc860', 0.45 + 0.08 * Math.sin(t * 2.2));
      g.rot[1] = Math.sin(t * 0.35) * 0.5;
    };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Zieh <b>Batterie</b>, <b>Lampe</b> und <b>Schalter</b> aufs Brett. Zieh dann mit dem Finger von einem <b>Anschlusspunkt</b> (●) zum nächsten: So entsteht ein <b>Kabel</b>. Probier auch die <b>Rätsel</b> aus!',
    batterie: 'Die <b>Batterie</b> schiebt den Strom an. Sie hat einen <b>Pluspol (+)</b> und einen <b>Minuspol (−)</b>. Ohne Batterie fließt kein Strom.',
    lampe: 'Die <b>Lampe</b> leuchtet, wenn Strom durch sie fließt. Sie braucht einen Weg hin und einen Weg zurück zur Batterie.',
    schalter: 'Der <b>Schalter</b> macht den Weg auf oder zu. Tippe ihn an, dann geht er an oder aus.',
    ventilator: 'Der <b>Ventilator</b> dreht sich, wenn Strom durch ihn fließt. Er macht <b>Wind</b>. Auch er braucht einen Weg hin und zurück zur Batterie.',
    spule: 'Ein <b>Elektromagnet</b> ist ein Eisennagel mit einer <b>Spule</b> aus Draht darum. Fließt Strom hindurch, wird er zum <b>Magneten</b> mit Nordpol (N) und Südpol (S). Im <b>Magnetlabor</b> kannst du ausprobieren, was er anzieht.',
    klammer: 'Eine <b>Büroklammer</b> besteht aus Metall. Metall ist ein <b>Leiter</b>: Der Strom kommt durch.',
    gummi: 'Gummi ist ein <b>Nichtleiter</b>: Der Strom kommt nicht durch. Darum sind Kabel mit Gummi umhüllt.',
    muenze: 'Eine <b>Münze</b> besteht aus Metall. Metall ist ein <b>Leiter</b>: Der Strom kommt durch.',
    holz: '<b>Holz</b> ist ein <b>Nichtleiter</b>: Der Strom kommt nicht durch.',
    kabel: 'Ein <b>Kabel</b> leitet den Strom von einem Anschlusspunkt zum anderen. Zieh sein Ende woanders hin, oder räume es weg.',
  };
  const NAMES = { leer: 'Stromlabor', kabel: 'Kabel' };
  const MESSAGE = {
    keine: 'Du brauchst eine <b>Batterie</b>. Ohne sie fließt kein Strom.',
    start: 'Zieh ein Kabel: Berühre einen <b>Anschlusspunkt</b> (●) und zieh zu einem anderen Teil.',
    offen: 'Der Kreis ist noch <b>offen</b>: Der Strom braucht einen Weg im Kreis zurück zur Batterie, vom <b>Plus</b> zum <b>Minus</b>.',
    schalter: 'Der <b>Schalter</b> ist aus. Der Weg ist unterbrochen. Tippe den Schalter an!',
    gummi: '<b>Radiergummi</b> ist ein Nichtleiter. Der Strom kommt nicht durch.',
    holz: '<b>Holz</b> ist ein Nichtleiter. Der Strom kommt nicht durch.',
    gegeneinander: 'Die Batterien schieben <b>gegeneinander</b>. Schließ eine <b>andersherum</b> an, dann ziehen sie zusammen.',
    fliesst: 'Der Kreis ist <b>geschlossen</b>: Der Strom fließt!',
    schwach: ' Mehrere Teile teilen sich den Strom, darum leuchtet die Lampe schwächer.',
    langsam: ' Mehrere Teile teilen sich den Strom, darum dreht sich der Ventilator langsamer.',
    stark: ' Mit mehr Batterien leuchtet die Lampe heller.',
    magnet: ' Der <b>Elektromagnet</b> ist jetzt ein Magnet. Tausch die zwei Kabel am Magneten, dann tauschen Nordpol und Südpol die Plätze.',
    kurz: 'Ein Kreis nur aus Kabeln ist ein <b>Kurzschluss</b>. Das ist gefährlich! Bau immer eine Lampe ein.',
  };
  /* Für die vorab aufgenommene Vorlesestimme (tools/vorlesen.js) */
  if (WW.speech) WW.speech.known(Object.values(NAMES), Object.values(INFO), Object.values(MESSAGE), Object.values(WW.circuit.KINDS).map((k) => k.title),
    WW.lab.riddleTexts(WW.circuit.LEVELS));

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const WIRE = '#b07a48', LIVE = '#ffd27a';
  const BODY = 38;
  let animTime = 0;  /* Zeit für drehende Teile (Ventilator), wird im Bild gesetzt */  /* halbe Länge des Teils, danach folgt der Anschlussdraht */

  /* Kabel als Kurve von Punkt a (Richtung da) nach b (Richtung db oder frei) */
  function curve(a, da, b, db) {
    const C = WW.circuit, dist = Math.hypot(b[0] - a[0], b[1] - a[1]), k = WW.clamp(dist * 0.45, 30, 120);
    const c1 = [a[0] + C.DX[da] * k, a[1] + C.DY[da] * k];
    const c2 = db === null ? b : [b[0] + C.DX[db] * k, b[1] + C.DY[db] * k];
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, u = 1 - t;
      pts.push([
        u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
        u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
      ]);
    }
    return pts;
  }
  function wirePts(w) {
    const C = WW.circuit, [pa, ia] = w.a, [pb, ib] = w.b;
    return curve(C.pos(pa, ia), C.dir(pa, ia), C.pos(pb, ib), C.dir(pb, ib));
  }
  function strokeLine(ctx, pts, live) {
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 10; ctx.stroke();
    if (live) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = LIVE; ctx.globalAlpha = 0.25 * WW.glow.flat; ctx.lineWidth = 15; ctx.stroke(); ctx.restore(); }
    ctx.strokeStyle = live ? LIVE : WIRE; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.restore();
  }

  /* Ein Teil mittig bei (p.x, p.y), gedreht. live: Strom fließt, glow: Helligkeit der Lampe.
     ports: Anschlusspunkte mitzeichnen (nicht im Inventarbild). */
  function drawPart(ctx, p, live, glow, ports, hot) {
    const C = WW.circuit;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(((p.rot || 0) % 4) * Math.PI / 2);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = live ? LIVE : ((p.kind === 'klammer' || p.kind === 'muenze') ? '#c9d3dd' : WIRE); ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-C.REACH, 0); ctx.lineTo(C.REACH, 0); ctx.stroke();
    if (p.kind === 'batterie') {
      /* Minus links, Plus rechts */
      ctx.fillStyle = '#2f6f86'; ctx.beginPath(); ctx.roundRect(-34, -19, 38, 38, 7); ctx.fill();
      ctx.fillStyle = '#c8752c'; ctx.beginPath(); ctx.roundRect(4, -19, 30, 38, 7); ctx.fill();
      ctx.fillStyle = '#b8c4ce'; ctx.fillRect(34, -8, 6, 16); ctx.fillRect(-40, -6, 6, 12);
      ctx.strokeStyle = '#f2ead8'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(27, 0); ctx.moveTo(20, -7); ctx.lineTo(20, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(-13, 0); ctx.stroke();
    } else if (p.kind === 'lampe') {
      const b = glow || 0;
      if (b) {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 58 * Math.min(1.2, 0.7 + b * 0.5));
        g.addColorStop(0, `rgba(255, 220, 120, ${0.85 * Math.min(1, b)})`);
        g.addColorStop(1, 'rgba(255, 200, 80, 0)');
        ctx.fillStyle = g; ctx.fillRect(-70, -70, 140, 140);
      }
      ctx.fillStyle = b ? `rgba(255, 238, 170, ${0.45 + 0.4 * Math.min(1, b)})` : 'rgba(200, 236, 255, 0.28)';
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = b ? '#fff6c8' : '#9a8a60'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, 7); ctx.lineTo(-8, -8); ctx.lineTo(0, 7); ctx.lineTo(8, -8); ctx.lineTo(16, 7); ctx.stroke();
    } else if (p.kind === 'ventilator') {
      /* Gehäuse mit drei Flügeln; dreht sich mit der Stärke des Stroms */
      const spin = glow ? animTime * 9 * Math.min(1.5, glow) : 0.4;
      ctx.fillStyle = 'rgba(200, 236, 255, 0.18)'; ctx.strokeStyle = '#9fb4c6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(spin);
      ctx.fillStyle = glow ? '#bfe8ff' : '#8aa0b4';
      for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.ellipse(0, -13, 6.5, 13, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = '#4a4e5a'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
    } else if (p.kind === 'schalter') {
      ctx.fillStyle = '#4a4e5a'; ctx.beginPath(); ctx.roundRect(-30, 3, 60, 15, 5); ctx.fill();
      ctx.fillStyle = '#d8e0e8';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 24, -1, 5.5, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = p.on ? LIVE : '#e8eef4'; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(-24, -1); ctx.lineTo(p.on ? 24 : 17, p.on ? -1 : -24); ctx.stroke();
    } else if (p.kind === 'spule') {
      /* Eisennagel mit Windungen; mit Strom leuchten die Pole. pole: 1 = Nordpol rechts */
      const pole = live ? p.pole || 1 : 0;
      for (const s of [-1, 1]) if (pole) {
        ctx.fillStyle = s === pole ? '#d03a32' : '#2f9450';
        ctx.beginPath(); ctx.roundRect(s > 0 ? 26 : -38, -15, 12, 30, 4); ctx.fill();
      }
      ctx.fillStyle = '#aab6c2'; ctx.beginPath(); ctx.roundRect(-34, -6, 68, 12, 3); ctx.fill();
      ctx.strokeStyle = live ? LIVE : '#d08a4c'; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) { const x = -22 + i * 6.3; ctx.beginPath(); ctx.moveTo(x - 2.5, -12); ctx.lineTo(x + 2.5, 12); ctx.stroke(); }
      if (pole) {
        ctx.fillStyle = '#fff6e0'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (const s of [-1, 1]) {
          ctx.save(); ctx.translate(s * 32, -26); ctx.rotate(-((p.rot || 0) % 4) * Math.PI / 2);
          ctx.fillStyle = s === pole ? '#ff8a80' : '#7fd69a'; ctx.fillText(s === pole ? 'N' : 'S', 0, 0); ctx.restore();
        }
      }
    } else if (p.kind === 'gummi') {
      ctx.fillStyle = '#ee8fa8'; ctx.strokeStyle = '#ffd0dc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-30, -18, 60, 36, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5a6c9a'; ctx.beginPath(); ctx.roundRect(12, -18, 18, 36, [0, 9, 9, 0]); ctx.fill();
    } else if (p.kind === 'muenze') {
      ctx.fillStyle = '#d9dee4'; ctx.strokeStyle = '#f4f7fa'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2b84a'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#9a7a22'; ctx.lineWidth = 2; ctx.stroke();
    } else if (p.kind === 'holz') {
      ctx.fillStyle = '#b98a54'; ctx.strokeStyle = '#8a6236'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-30, -17, 60, 34, 5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a6236'; ctx.lineWidth = 1.6;
      for (const y of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(-24, y); ctx.quadraticCurveTo(-4, y - 4, 24, y + 1); ctx.stroke(); }
    } else if (p.kind === 'klammer') {
      ctx.strokeStyle = '#e4ecf4'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-28, -12, 56, 24, 12); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-18, -6, 40, 12, 6); ctx.stroke();
    }
    ctx.restore();
    if (ports) {
      for (const i of [0, 1]) {
        const [x, y] = C.pos(p, i), on = hot && hot.part === p && hot.idx === i;
        ctx.save();
        ctx.fillStyle = on ? '#ffffff' : '#ffc34d';
        ctx.strokeStyle = '#2c1a00'; ctx.lineWidth = 2.5;
        ctx.shadowColor = '#ffc34d'; ctx.shadowBlur = (on ? 22 : 10) * WW.glow.flat;
        ctx.beginPath(); ctx.arc(x, y, on ? 11 : 8.5, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }

  /* Wandernde Punkte zeigen die Stromrichtung (Plus nach Minus). */
  function drawFlow(ctx, res, time, calm) {
    const C = WW.circuit;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff2c0';
    for (const l of res.loops) {
      if (l.state !== 'fliesst') continue;
      /* Weg als Linienzug: Anschluss → Mitte → Anschluss → Kabel → … */
      const pts = [];
      l.path.forEach((s, i) => {
        pts.push(C.pos(s.part, s.entry), [s.part.x, s.part.y], C.pos(s.part, s.exit));
        if (s.wire) {
          const w = wirePts(s.wire), forward = s.wire.a[0] === s.part && s.wire.a[1] === s.exit;
          pts.push(...(forward ? w : w.slice().reverse()));
        }
      });
      const seg = [];
      let len = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d > 0) { seg.push([a, b, d, len]); len += d; }
      }
      if (!seg.length) continue;
      const gap = 46, dir = l.reversed ? -1 : 1, phase = calm ? 0 : ((time * 70 * dir) % gap + gap) % gap;
      for (let s = phase; s < len; s += gap) {
        const q = seg.find((e) => s < e[3] + e[2]) || seg[seg.length - 1], k = (s - q[3]) / q[2];
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(q[0][0] + (q[1][0] - q[0][0]) * k, q[0][1] + (q[1][1] - q[0][1]) * k, 3.4, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    const k = ratio * size / 120;
    ctx.scale(k, k);
    drawPart(ctx, { kind, x: 60, y: 60, rot: 0, on: kind === 'schalter' }, false, 0, false);
    return c;
  }

  /* Liegt der Punkt auf dem Teil? (Rechteck um die Mitte, mit dem Teil gedreht) */
  function onPart(p, pt) {
    const a = -((p.rot || 0) % 4) * Math.PI / 2, dx = pt[0] - p.x, dy = pt[1] - p.y;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(lx) <= BODY + 4 && Math.abs(ly) <= 32;
  }
  function nearPoly(pts, pt, r) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], ex = b[0] - a[0], ey = b[1] - a[1];
      const k = WW.clamp(((pt[0] - a[0]) * ex + (pt[1] - a[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1);
      if (Math.hypot(pt[0] - a[0] - ex * k, pt[1] - a[1] - ey * k) < r) return true;
    }
    return false;
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }, cfg = {}) {
    const C = WW.circuit;
    const LEVELS = cfg.levels || C.LEVELS;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parts = [], wires = [];
    let selected = null, view = [0, 0, 1, 1], scale = 1, hot = null;
    let res = { loops: [], live: new Map(), liveWires: new Set() }, dirty = true, started = false, fitted = '';

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank für den Stromkreis' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const groups = {};
    for (const [id, k] of Object.entries(C.KINDS)) if (!cfg.kinds || cfg.kinds.includes(id)) (groups[k.group] = groups[k.group] || []).push(id);
    const itemEls = {}, sections = [];
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Aufs Brett ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => { const el = h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: C.KINDS[id].title }, icon(id), h('span', {}, C.KINDS[id].title));
          itemEls[id] = b;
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
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (gemeinsamer Baustein js/lab.js, Stufen in js/engine/circuit-puzzles.js) */
    const rd = WW.lab.riddles({
      h, id: cfg.id || 'stromlabor', levels: LEVELS, bench, about,
      samples: [...Object.values(MESSAGE), MESSAGE.fliesst + MESSAGE.schwach + MESSAGE.magnet, ...LEVELS.flatMap((l) => l.texts || [])],
      refresh: () => refresh(),
      load: (def) => {
        fitBar();
        const built = def.make(view[2], view[3]);
        built.parts.forEach((p) => { p.locked = true; });
        built.wires.forEach((w) => { w.locked = true; });
        parts.splice(0, parts.length, ...built.parts);
        wires.splice(0, wires.length, ...built.wires);
        select(null); changed();
        return built;
      },
      free: () => startFree(),
      check: (a) => {
        const m = C.main(res), r = a.def.check({ parts, res, main: m });
        return { done: r.done, status: r.note || message() };
      },
    });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : [title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', onclick: () => { parts.splice(0, parts.length, ...parts.filter((p) => p.locked)); wires.splice(0, wires.length, ...wires.filter((w) => w.locked)); select(null); changed(); } }, '↺ Alles Löschen');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el,
      about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    const isWire = (o) => !!o && !!o.a;
    function actions(o) {
      /* Feste Teile eines Rätsels: nur der Schalter lässt sich bedienen */
      if (o.locked) return o.kind === 'schalter' ? [{ id: 'an', icon: o.on ? '⏻' : '⏼', label: o.on ? 'Ausschalten' : 'Einschalten', short: o.on ? 'Aus' : 'An', on: o.on, run: () => { o.on = !o.on; changed(); } }] : [];
      if (isWire(o)) return [{ id: 'weg', icon: '🗑', label: 'Kabel wegräumen', short: 'Weg', run: () => takeWire(o) }];
      const list = [
        { id: 'links', icon: '⟲', label: 'Nach links drehen', short: 'Links', run: () => turn(-1) },
        { id: 'rechts', icon: '⟳', label: 'Nach rechts drehen', short: 'Rechts', run: () => turn(1) },
      ];
      if (o.kind === 'schalter') list.push({ id: 'an', icon: o.on ? '⏻' : '⏼', label: o.on ? 'Ausschalten' : 'Einschalten', short: o.on ? 'Aus' : 'An', on: o.on, run: () => { o.on = !o.on; changed(); } });
      if (o.kind === 'batterie') list.push({ id: 'um', icon: '⇄', label: 'Plus und Minus tauschen', short: 'Umdrehen', run: () => turn(2) });
      list.push({ id: 'weg', icon: '🗑', label: 'Löschen', short: 'Weg', run: () => take(o) });
      return list;
    }

    function message() {
      const m = C.main(res);
      let s = '';
      if (!parts.some((p) => p.kind === 'batterie')) s = MESSAGE.keine;
      else if (!wires.length) s = MESSAGE.start;
      else if (!m || m.state === 'offen') s = MESSAGE.offen;
      else if (m.state === 'gegeneinander') s = MESSAGE.gegeneinander;
      else if (m.state === 'gesperrt') s = m.blockers.some((p) => p.kind === 'schalter') ? MESSAGE.schalter : m.blockers.some((p) => p.kind === 'holz') ? MESSAGE.holz : MESSAGE.gummi;
      else {
        s = MESSAGE.fliesst;
        if (!m.lamps.length) s = MESSAGE.kurz;
        else if (m.lamps.some((p) => p.kind === 'lampe')) s += m.brightness < 1 ? MESSAGE.schwach : m.brightness > 1 ? MESSAGE.stark : '';
        else if (m.lamps.some((p) => p.kind === 'ventilator')) s += m.brightness < 1 ? MESSAGE.langsam : '';
        if (m.lamps.some((p) => p.kind === 'spule')) s += MESSAGE.magnet;
      }
      return s;
    }
    function explain() {
      const s = message();
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      const kind = selected ? (isWire(selected) ? 'kabel' : selected.kind) : 'leer';
      const name = kind === 'leer' && cfg.name ? cfg.name : NAMES[kind] || C.KINDS[kind].title;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== INFO[kind]) text.innerHTML = INFO[kind];
      clear.hidden = !!selected || !(parts.some((p) => !p.locked) || wires.some((w) => !w.locked));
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
          const left = limit === null ? 1 : limit - parts.filter((o) => !o.locked && o.kind === id).length;
          b.hidden = limit === 0;
          b.disabled = left <= 0;
          const label = C.KINDS[id].title + (limit ? ' ×' + Math.max(0, left) : '');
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
        for (const k of Object.keys(INFO)) for (const m of longest) { title.textContent = k === 'leer' && cfg.name ? cfg.name : NAMES[k] || C.KINDS[k].title; text.innerHTML = INFO[k]; status.innerHTML = m; tall(); }
      }
      rd.measure(tall);
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }
    /* Freie Werkbank: Batterie und Lampe liegen schon bereit */
    function startFree() {
      refresh(); fitBar();
      parts.splice(0, parts.length, { kind: 'batterie', x: view[2] * 0.28, y: view[3] * 0.5, rot: 0 }, { kind: 'lampe', x: view[2] * 0.72, y: view[3] * 0.5, rot: 0 });
      wires.length = 0;
      select(null); changed();
    }
    function changed() { dirty = true; refresh(); }
    function select(o) { selected = o; refresh(); }
    function turn(n) { if (selected && !isWire(selected) && !selected.locked) { selected.rot = ((selected.rot || 0) + n + 4) % 4; changed(); } }
    function takeWire(w) { if (w.locked) return; wires.splice(wires.indexOf(w), 1); if (selected === w) select(null); changed(); }
    function take(o) {
      if (o.locked) return;
      parts.splice(parts.indexOf(o), 1);
      for (const w of wires.slice()) if (w.a[0] === o || w.b[0] === o) wires.splice(wires.indexOf(w), 1);
      if (selected === o) select(null);
      changed();
    }
    const keep = (o) => { o.x = WW.clamp(o.x, 70, view[2] - 70); o.y = WW.clamp(o.y, 60, view[3] - 60); };
    const wireAt = (p, i) => wires.find((w) => (w.a[0] === p && w.a[1] === i) || (w.b[0] === p && w.b[1] === i));

    /* Neues Teil aufs Brett legen. Ohne Ort: erster freier Platz. */
    function drop(kind, at) {
      if (rd.full(kind, parts.filter((x) => !x.locked && x.kind === kind).length)) return;
      const o = { kind, x: 0, y: 0, rot: 0, on: false };
      if (at) [o.x, o.y] = at;
      else {
        const spots = [];
        for (let y = view[3] / 2 - 120; y < view[3]; y += 130) for (let x = 120; x < view[2]; x += 170) spots.push([x, y]);
        const free = ([x, y]) => x > 70 && y > 60 && x < view[2] - 70 && y < view[3] - 60 && parts.every((b) => Math.hypot(b.x - x, b.y - y) > 120);
        [o.x, o.y] = spots.find(free) || [view[2] / 2, view[3] / 2];
      }
      keep(o);
      parts.push(o);
      select(o);
      changed();
    }
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    /* Anschlusspunkt nahe bei pt; frei = nur unbelegte, ohne = Teil überspringen */
    function portAt(pt, r, { free, without } = {}) {
      let best = null;
      for (const p of parts) {
        if (p === without) continue;
        for (const i of [0, 1]) {
          if (free && wireAt(p, i)) continue;
          const q = C.pos(p, i), d = Math.hypot(q[0] - pt[0], q[1] - pt[1]);
          if (d < r && (!best || d < best.d)) best = { part: p, idx: i, d };
        }
      }
      return best;
    }

    /* Auf der Werkbank: Kabel ziehen, Teile verschieben, antippen */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const pt = toWorld(e), id = e.pointerId;
      const port = portAt(pt, 26);
      if (port) {
        const old = wireAt(port.part, port.idx);
        if (old && old.locked) { drag = null; return; }
        let from = { part: port.part, idx: port.idx };
        /* Belegter Anschluss: das Kabel wird abgezogen, man hält das andere Ende */
        if (old) { from = old.a[0] === port.part && old.a[1] === port.idx ? { part: old.b[0], idx: old.b[1] } : { part: old.a[0], idx: old.a[1] }; wires.splice(wires.indexOf(old), 1); }
        drag = { mode: 'wire', from, id, at: pt };
        select(null);
        canvas.setPointerCapture(id);
        changed();
        return;
      }
      const o = [...parts].reverse().find((x) => onPart(x, pt));
      if (o && o.locked) {
        /* Fester Teil: nur der Schalter reagiert auf Antippen */
        select(o);
        if (o.kind === 'schalter') { o.on = !o.on; changed(); }
      } else if (o) {
        select(o);
        drag = { mode: 'move', obj: o, id, dx: o.x - pt[0], dy: o.y - pt[1], from: pt, moved: false };
        canvas.setPointerCapture(id);
      } else {
        select(wires.find((w) => !w.locked && nearPoly(wirePts(w), pt, 14)) || null);
      }
      dirty = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      const pt = toWorld(e);
      if (!drag || drag.id !== e.pointerId) {
        /* Zeiger über einem Anschlusspunkt: leuchtet */
        const p = !drag && e.pointerType === 'mouse' ? portAt(pt, 22) : null;
        if ((p && p.part) !== (hot && hot.part) || (p && hot && p.idx !== hot.idx)) hot = p;
        return;
      }
      drag.at = pt;
      if (drag.mode === 'wire') hot = portAt(pt, 36, { free: true, without: drag.from.part });
      else {
        if (!drag.moved && Math.hypot(pt[0] - drag.from[0], pt[1] - drag.from[1]) > 8) drag.moved = true;
        if (drag.moved) { drag.obj.x = pt[0] + drag.dx; drag.obj.y = pt[1] + drag.dy; keep(drag.obj); }
        inventory.classList.toggle('target', drag.moved && WW.lab.over(inventory, e));
      }
      dirty = true;
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const cancel = e.type === 'pointercancel';
      if (drag.mode === 'wire') {
        if (hot && !cancel) { const w = { a: [drag.from.part, drag.from.idx], b: [hot.part, hot.idx] }; wires.push(w); select(w); }
        hot = null;
      } else if (!drag.moved) {
        if (drag.obj.kind === 'schalter') drag.obj.on = !drag.obj.on;
      } else if (!cancel && WW.lab.over(inventory, e)) take(drag.obj);
      inventory.classList.remove('target');
      drag = null;
      changed();
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => { if (!drag) hot = null; });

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
        } else if (rd.active) {
          /* Rätsel: Bild wurde größer oder kleiner, alle Teile mitnehmen */
          parts.forEach((p) => { p.x *= view[2] / old[2]; p.y *= view[3] / old[3]; });
        }
        parts.forEach(keep);
        dirty = true;
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    let time = 0, last = performance.now();
    function frame(now) {
      if (!canvas.isConnected) return;
      requestAnimationFrame(frame);
      /* Energie sparen: höchstens 30 Bilder pro Sekunde (beim Ziehen volle Rate) */
      if (!drag && now - last < 30) return;
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!resize()) return;
      const moving = drag && drag.mode === 'move' && drag.moved ? drag.obj : null;
      if (dirty) { res = C.analyze(parts.filter((p) => p !== moving), wires); for (const [p, n] of res.poles) p.pole = n; explain(); dirty = false; rd.judge(); }
      ctx.clearRect(0, 0, view[2], view[3]);
      animTime = time;
      /* Punkteraster */
      ctx.fillStyle = 'rgba(160, 205, 255, 0.16)';
      for (let x = 25; x < view[2]; x += 50) for (let y = 25; y < view[3]; y += 50) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      if (cfg.decor) cfg.decor(ctx, { W: view[2], H: view[3], parts, res, time, calm });
      for (const w of wires) {
        const pts = wirePts(w);
        if (w === selected) { ctx.save(); ctx.strokeStyle = 'rgba(255, 195, 77, 0.9)'; ctx.setLineDash([2, 10]); ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.restore(); }
        strokeLine(ctx, pts, res.liveWires.has(w));
      }
      for (const p of parts) drawPart(ctx, p, res.live.has(p), res.live.get(p) || 0, true, hot);
      drawFlow(ctx, res, time, calm);
      if (drag && drag.mode === 'wire') {
        const f = drag.from, end = hot ? C.pos(hot.part, hot.idx) : drag.at;
        strokeLine(ctx, curve(C.pos(f.part, f.idx), C.dir(f.part, f.idx), end, hot ? C.dir(hot.part, hot.idx) : null), false);
        drawPart(ctx, f.part, res.live.has(f.part), res.live.get(f.part) || 0, true, hot || f);
      }
      if (selected && !isWire(selected)) {
        ctx.save();
        ctx.translate(selected.x, selected.y);
        ctx.rotate(((selected.rot || 0) % 4) * Math.PI / 2);
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(-BODY - 8, -38, 2 * BODY + 16, 76, 14); ctx.stroke();
        ctx.restore();
      }
      if (selected && !moving && !(drag && drag.mode === 'wire')) {
        if (isWire(selected)) {
          const pts = wirePts(selected), m = pts[Math.floor(pts.length / 2)];
          ring.show(actions(selected), m[0] * scale, m[1] * scale, 50);
        } else {
          const vertical = (selected.rot || 0) % 2 === 1;
          ring.show(actions(selected), selected.x * scale, selected.y * scale, (C.REACH + 6) * scale + 40, vertical ? 0 : -Math.PI / 2);
        }
      } else ring.hide();
    }
    refresh();
    requestAnimationFrame(frame);

    return (key) => {
      if (!selected) return;
      if (isWire(selected)) { if (key === 'Delete' || key === 'Backspace') takeWire(selected); return; }
      if (selected.locked) return;
      if (key === 'ArrowLeft') turn(-1);
      if (key === 'ArrowRight') turn(1);
      if (key === 'Delete' || key === 'Backspace') take(selected);
    };
  }

  WW.circuit.play = play;
  WW.addLesson({
    section: 'physik',
    topic: 'strom',
    id: 'stromlabor',
    title: 'Stromlabor',
    tagline: 'Baue einen Stromkreis',
    art,
    view: { radius: 1.7 },
    thumbView: { radius: 2.4 },
    play,
  });
})(window.WW);
