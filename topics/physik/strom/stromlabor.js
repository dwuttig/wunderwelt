/* Unterthema: Physik › Strom › Stromlabor
   Eine 2D-Werkbank: Batterie, Lampe, Schalter und Kabel aus dem Inventar
   aufs Gitter ziehen. Die Rechnung steckt in js/engine/circuit.js. */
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
    leer: 'Zieh <b>Batterie</b>, <b>Lampe</b> und <b>Kabel</b> aus dem Inventar aufs Gitter. Tippe ein Teil an: Rundherum erscheinen Knöpfe zum <b>Drehen</b> und <b>Wegräumen</b>.',
    batterie: 'Die <b>Batterie</b> schiebt den Strom an. Sie hat einen <b>Pluspol (+)</b> und einen <b>Minuspol (−)</b>. Ohne Batterie fließt kein Strom.',
    lampe: 'Die <b>Lampe</b> leuchtet, wenn Strom durch sie fließt. Sie braucht einen Weg hin und einen Weg zurück zur Batterie.',
    schalter: 'Der <b>Schalter</b> macht den Weg auf oder zu. Tippe ihn an, dann geht er an oder aus.',
    kabel: 'Ein <b>Kabel</b> leitet den Strom weiter. Dreh es, bis es zum nächsten Teil passt.',
    ecke: 'Die <b>Kabel-Ecke</b> führt den Strom um die Ecke. Dreh sie, bis sie passt.',
    klammer: 'Eine <b>Büroklammer</b> besteht aus Metall. Metall ist ein <b>Leiter</b>: Der Strom kommt durch.',
    gummi: 'Gummi ist ein <b>Nichtleiter</b>: Der Strom kommt nicht durch. Darum sind Kabel mit Gummi umhüllt.',
  };
  const NAMES = { leer: 'Stromlabor' };
  const MESSAGE = {
    keine: 'Du brauchst eine <b>Batterie</b>. Ohne sie fließt kein Strom.',
    offen: 'Der Kreis ist noch <b>offen</b>: Irgendwo fehlt ein Stück. Der Strom braucht einen Weg im Kreis zurück zur Batterie.',
    schalter: 'Der <b>Schalter</b> ist aus. Der Weg ist unterbrochen. Tippe den Schalter an!',
    gummi: '<b>Radiergummi</b> ist ein Nichtleiter. Der Strom kommt nicht durch.',
    gegeneinander: 'Die Batterien schieben <b>gegeneinander</b>. Dreh eine um, dann ziehen sie zusammen.',
    fliesst: 'Der Kreis ist <b>geschlossen</b>: Der Strom fließt!',
    schwach: ' Mehrere Lampen teilen sich den Strom, darum leuchten sie schwächer.',
    stark: ' Mit mehr Batterien leuchtet die Lampe heller.',
    kurz: 'Ein Kreis nur aus Kabeln ist ein <b>Kurzschluss</b>. Das ist gefährlich! Bau immer eine Lampe ein.',
  };

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const CELL = 90;
  const WIRE = '#b07a48', LIVE = '#ffd27a';

  /* Ein Teil mittig bei (x, y). live: Strom fließt, glow: Helligkeit der Lampe */
  function drawPart(ctx, p, x, y, live, glow, size = CELL) {
    const C = WW.circuit, kind = C.KINDS[p.kind], t = C.terms(p), half = size / 2;
    const edge = (d) => [x + C.DX[d] * half, y + C.DY[d] * half];
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    /* Draht durch das Teil */
    ctx.beginPath();
    ctx.moveTo(...edge(t[0])); ctx.lineTo(x, y); ctx.lineTo(...edge(t[1]));
    const wire = p.kind === 'klammer' ? '#c9d3dd' : WIRE;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 11; ctx.stroke();
    if (live) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = LIVE; ctx.globalAlpha = 0.25; ctx.lineWidth = 16; ctx.stroke(); ctx.restore(); }
    ctx.strokeStyle = live ? LIVE : wire; ctx.lineWidth = 6; ctx.stroke();
    if (kind.shape === 'ecke') { ctx.restore(); return; }
    ctx.translate(x, y);
    ctx.rotate(((p.rot || 0) % 4) * Math.PI / 2);
    if (p.kind === 'batterie') {
      /* Minus links, Plus rechts */
      ctx.fillStyle = '#2f6f86'; ctx.beginPath(); ctx.roundRect(-30, -17, 34, 34, 6); ctx.fill();
      ctx.fillStyle = '#c8752c'; ctx.beginPath(); ctx.roundRect(4, -17, 26, 34, 6); ctx.fill();
      ctx.fillStyle = '#b8c4ce'; ctx.fillRect(30, -7, 6, 14); ctx.fillRect(-36, -5, 6, 10);
      ctx.strokeStyle = '#f2ead8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(24, 0); ctx.moveTo(18, -6); ctx.lineTo(18, 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-12, 0); ctx.stroke();
    } else if (p.kind === 'lampe') {
      const b = glow || 0;
      if (b) {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 52 * Math.min(1.2, 0.7 + b * 0.5));
        g.addColorStop(0, `rgba(255, 220, 120, ${0.85 * Math.min(1, b)})`);
        g.addColorStop(1, 'rgba(255, 200, 80, 0)');
        ctx.fillStyle = g; ctx.fillRect(-60, -60, 120, 120);
      }
      ctx.fillStyle = b ? `rgba(255, 238, 170, ${0.45 + 0.4 * Math.min(1, b)})` : 'rgba(200, 236, 255, 0.28)';
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 23, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = b ? '#fff6c8' : '#9a8a60'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-7, -7); ctx.lineTo(0, 6); ctx.lineTo(7, -7); ctx.lineTo(14, 6); ctx.stroke();
    } else if (p.kind === 'schalter') {
      ctx.fillStyle = '#4a4e5a'; ctx.beginPath(); ctx.roundRect(-26, 2, 52, 14, 5); ctx.fill();
      ctx.fillStyle = '#d8e0e8';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 20, -2, 5, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = p.on ? '#ffd27a' : '#e8eef4'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-20, -2); ctx.lineTo(p.on ? 20 : 14, p.on ? -2 : -22); ctx.stroke();
    } else if (p.kind === 'gummi') {
      ctx.fillStyle = '#ee8fa8'; ctx.strokeStyle = '#ffd0dc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-26, -16, 52, 32, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5a6c9a'; ctx.beginPath(); ctx.roundRect(10, -16, 16, 32, [0, 8, 8, 0]); ctx.fill();
    } else if (p.kind === 'klammer') {
      ctx.strokeStyle = '#e4ecf4'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(-24, -11, 48, 22, 11); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-16, -5, 34, 10, 5); ctx.stroke();
    }
    ctx.restore();
  }

  /* Wandernde Punkte zeigen die Stromrichtung (Plus nach Minus). */
  function drawFlow(ctx, res, time, calm) {
    const C = WW.circuit;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff2c0';
    for (const l of res.loops) {
      if (l.state !== 'fliesst' || !l.cells) continue;
      const pts = l.cells;
      let len = 0;
      const seg = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        seg.push([a, b, d, len]); len += d;
      }
      const gap = 44, dir = l.reversed ? -1 : 1, phase = calm ? 0 : (time * 70 * dir % gap + gap) % gap;
      for (let s = phase; s < len; s += gap) {
        const q = seg.find((e) => s < e[3] + e[2]) || seg[seg.length - 1], k = (s - q[3]) / (q[2] || 1);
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
    const k = ratio * size / 110;
    ctx.scale(k, k);
    drawPart(ctx, { kind, rot: 0, on: kind === 'schalter' }, 55, 55, false, 0, 100);
    return c;
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const C = WW.circuit;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parts = [];
    let selected = null, view = [0, 0, 1, 1], scale = 1, grid = { cols: 7, rows: 5, ox: 0, oy: 0 };
    let res = { loops: [], live: new Map() }, dirty = true, started = false;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank für den Stromkreis' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const groups = {};
    for (const [id, k] of Object.entries(C.KINDS)) (groups[k.group] = groups[k.group] || []).push(id);
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Ins Gitter ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: C.KINDS[id].title }, icon(id), h('span', {}, C.KINDS[id].title));
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(CELL * scale)),
            drop: (at) => drop(id, at && toWorld({ clientX: at[0], clientY: at[1] })),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) drop(id, null); });
          return b;
        })))));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak([title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', onclick: () => { parts.length = 0; select(null); changed(); } }, '↺ Alles wegräumen');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      h('div', { class: 'about' }, title, text, status),
      h('div', { class: 'tools' }, read, voice && voice(), clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    function actions(o) {
      const list = [
        { id: 'links', icon: '⟲', label: 'Nach links drehen', short: 'Links', run: () => turn(-1) },
        { id: 'rechts', icon: '⟳', label: 'Nach rechts drehen', short: 'Rechts', run: () => turn(1) },
      ];
      if (o.kind === 'schalter') list.push({ id: 'an', icon: o.on ? '⏻' : '⏼', label: o.on ? 'Ausschalten' : 'Einschalten', short: o.on ? 'Aus' : 'An', on: o.on, run: () => { o.on = !o.on; changed(); } });
      if (o.kind === 'batterie') list.push({ id: 'um', icon: '⇄', label: 'Plus und Minus tauschen', short: 'Umdrehen', run: () => turn(2) });
      list.push({ id: 'weg', icon: '🗑', label: 'Wegräumen', short: 'Weg', run: () => take(o) });
      return list;
    }

    function explain() {
      const m = C.main(res);
      const hasBattery = parts.some((p) => p.kind === 'batterie');
      let s = '';
      if (!hasBattery) s = MESSAGE.keine;
      else if (!m || m.state === 'offen') s = MESSAGE.offen;
      else if (m.state === 'gegeneinander') s = MESSAGE.gegeneinander;
      else if (m.state === 'gesperrt') s = m.blockers.some((p) => p.kind === 'schalter') ? MESSAGE.schalter : MESSAGE.gummi;
      else {
        s = MESSAGE.fliesst;
        if (!m.lamps.length) s = MESSAGE.kurz;
        else if (m.brightness < 1) s += MESSAGE.schwach;
        else if (m.brightness > 1) s += MESSAGE.stark;
      }
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      const kind = selected ? selected.kind : 'leer';
      const name = NAMES[kind] || C.KINDS[kind].title;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== INFO[kind]) text.innerHTML = INFO[kind];
      clear.hidden = !!selected || parts.length < 1;
    }
    function changed() { dirty = true; refresh(); }
    function select(o) { selected = o; refresh(); }
    function turn(n) { if (selected) { selected.rot = ((selected.rot || 0) + n + 4) % 4; changed(); } }
    function take(o) { parts.splice(parts.indexOf(o), 1); if (selected === o) select(null); changed(); }

    /* Gitter */
    const cellAt = (p) => [Math.floor((p[0] - grid.ox) / CELL), Math.floor((p[1] - grid.oy) / CELL)];
    const centre = (c, r) => [grid.ox + (c + 0.5) * CELL, grid.oy + (r + 0.5) * CELL];
    const find = (c, r, skip) => parts.find((p) => p !== skip && p.col === c && p.row === r);
    /* Nächstes freies Feld zu (c, r) */
    function nearestFree(c, r, skip) {
      let best = null;
      for (let rr = 0; rr < grid.rows; rr++) for (let cc = 0; cc < grid.cols; cc++) {
        if (find(cc, rr, skip)) continue;
        const d = Math.hypot(cc - c, rr - r);
        if (!best || d < best[0]) best = [d, cc, rr];
      }
      return best && [best[1], best[2]];
    }
    function drop(kind, at) {
      const o = { kind, col: 0, row: 0, rot: 0, on: false };
      const [c, r] = at ? cellAt(at) : [Math.floor(grid.cols / 2), Math.floor(grid.rows / 2)];
      const spot = nearestFree(WW.clamp(c, 0, grid.cols - 1), WW.clamp(r, 0, grid.rows - 1), null);
      if (!spot) return;
      [o.col, o.row] = spot;
      parts.push(o);
      select(o);
      changed();
    }
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };

    /* Auf der Werkbank: antippen, verschieben, ins Inventar legen */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const [c, r] = cellAt(toWorld(e));
      const o = find(c, r, null);
      select(o || null);
      if (o) {
        drag = { obj: o, id: e.pointerId, from: toWorld(e), at: toWorld(e), moved: false };
        canvas.setPointerCapture(e.pointerId);
      }
      dirty = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      drag.at = toWorld(e);
      if (!drag.moved && Math.hypot(drag.at[0] - drag.from[0], drag.at[1] - drag.from[1]) > 8) drag.moved = true;
      inventory.classList.toggle('target', drag.moved && WW.lab.over(inventory, e));
      dirty = true;
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const o = drag.obj;
      if (!drag.moved) { if (o.kind === 'schalter') o.on = !o.on; }
      else if (e.type !== 'pointercancel' && WW.lab.over(inventory, e)) take(o);
      else if (e.type !== 'pointercancel') {
        const [c, r] = cellAt(drag.at);
        const spot = nearestFree(WW.clamp(c, 0, grid.cols - 1), WW.clamp(r, 0, grid.rows - 1), o);
        if (spot) [o.col, o.row] = spot;
      }
      inventory.classList.remove('target');
      drag = null;
      changed();
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        const cols = Math.max(3, Math.floor(view[2] / CELL)), rows = Math.max(3, Math.floor(view[3] / CELL));
        grid = { cols, rows, ox: (view[2] - cols * CELL) / 2, oy: (view[3] - rows * CELL) / 2 };
        if (!started) {
          started = true;
          const mid = Math.floor(rows / 2), c0 = Math.max(0, Math.floor(cols / 2) - 2);
          parts.push({ kind: 'batterie', col: c0, row: mid, rot: 0 }, { kind: 'lampe', col: c0 + 3, row: mid, rot: 0 });
          refresh();
        }
        /* Teile, die nicht mehr aufs Gitter passen, rücken ein */
        for (const p of parts) {
          if (p.col >= cols || p.row >= rows) {
            const s = nearestFree(Math.min(p.col, cols - 1), Math.min(p.row, rows - 1), p);
            if (s) [p.col, p.row] = s;
          }
        }
        dirty = true;
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    /* Mittelpunkte der Felder entlang eines Kreises, für die laufenden Punkte */
    function addCells() {
      for (const l of res.loops) {
        if (l.state !== 'fliesst') continue;
        const pts = [];
        for (const s of l.path) {
          const [cx, cy] = centre(s.part.col, s.part.row);
          pts.push([cx + C.DX[s.entry] * CELL / 2, cy + C.DY[s.entry] * CELL / 2], [cx, cy]);
        }
        l.cells = pts;
      }
    }

    let time = 0, last = performance.now();
    function frame(now) {
      if (!canvas.isConnected) return;
      requestAnimationFrame(frame);
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!resize()) return;
      if (dirty) {
        res = C.analyze(parts.filter((p) => !(drag && drag.moved && p === drag.obj)));
        addCells();
        explain();
        dirty = false;
      }
      ctx.clearRect(0, 0, view[2], view[3]);
      /* Gitter */
      ctx.strokeStyle = 'rgba(160, 205, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= grid.cols; c++) { ctx.beginPath(); ctx.moveTo(grid.ox + c * CELL, grid.oy); ctx.lineTo(grid.ox + c * CELL, grid.oy + grid.rows * CELL); ctx.stroke(); }
      for (let r = 0; r <= grid.rows; r++) { ctx.beginPath(); ctx.moveTo(grid.ox, grid.oy + r * CELL); ctx.lineTo(grid.ox + grid.cols * CELL, grid.oy + r * CELL); ctx.stroke(); }
      const moving = drag && drag.moved ? drag.obj : null;
      for (const p of parts) if (p !== moving) { const [x, y] = centre(p.col, p.row); drawPart(ctx, p, x, y, res.live.has(p), res.live.get(p) || 0); }
      drawFlow(ctx, res, time, calm);
      if (moving) {
        const [c, r] = cellAt(drag.at), spot = nearestFree(WW.clamp(c, 0, grid.cols - 1), WW.clamp(r, 0, grid.rows - 1), moving);
        if (spot) {
          const [x, y] = centre(spot[0], spot[1]);
          ctx.strokeStyle = 'rgba(255, 195, 77, 0.9)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
          ctx.strokeRect(x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6); ctx.setLineDash([]);
        }
        ctx.globalAlpha = 0.9;
        drawPart(ctx, moving, drag.at[0], drag.at[1], false, 0);
        ctx.globalAlpha = 1;
      } else if (selected) {
        const [x, y] = centre(selected.col, selected.row);
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.strokeRect(x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6); ctx.setLineDash([]);
      }
      if (selected && !moving && !drag) {
        const [x, y] = centre(selected.col, selected.row);
        ring.show(actions(selected), x * scale, y * scale, CELL * scale / 2 + 46);
      } else ring.hide();
    }
    refresh();
    requestAnimationFrame(frame);

    return (key) => {
      if (!selected) return;
      if (key === 'ArrowLeft') turn(-1);
      if (key === 'ArrowRight') turn(1);
      if (key === 'Delete' || key === 'Backspace') take(selected);
    };
  }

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
