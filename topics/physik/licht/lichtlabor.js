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
    leer: 'Zieh eine <b>Linse</b>, einen <b>Spiegel</b> oder ein <b>Prisma</b> aus dem Inventar in den Lichtstrahl. Tippe ein Teil an, um es zu drehen.',
    lampe: 'Die <b>Lampe</b> schickt Licht los. Licht läuft immer <b>geradeaus</b>, bis es auf etwas trifft. Weißes Licht ist eine Mischung aus allen Regenbogenfarben.',
    sammellinse: 'Eine <b>Sammellinse</b> ist in der Mitte dick. Sie lenkt die Strahlen zueinander hin. Wo sie sich treffen, liegt der <b>Brennpunkt</b>. Tipp: Stell die Lampe auf „Viele Strahlen“.',
    zerstreuungslinse: 'Eine <b>Zerstreuungslinse</b> ist in der Mitte dünn. Sie lenkt die Strahlen <b>auseinander</b>. Tipp: Stell die Lampe auf „Viele Strahlen“.',
    spiegel: 'Ein <b>Spiegel</b> wirft das Licht zurück. Der Strahl prallt im <b>gleichen Winkel</b> ab, in dem er ankommt, wie ein Ball an der Wand.',
    hohlspiegel: 'Ein <b>Hohlspiegel</b> ist nach innen gewölbt, wie ein Löffel. Er wirft gerade Strahlen so zurück, dass sie sich im <b>Brennpunkt</b> treffen.',
    prisma: 'Ein <b>Prisma</b> ist ein Glaskörper mit drei Kanten. Im Glas wird Licht langsamer, darum knickt es ab. Man sagt: Es wird <b>gebrochen</b>. Jede Farbe knickt verschieden stark ab, <b>Violett</b> am meisten und <b>Rot</b> am wenigsten. So wird aus weißem Licht ein Regenbogen. Tipp: Probier mal rotes Licht.',
  };
  const NAMES = { leer: 'Lichtlabor', lampe: 'Lampe' };

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  function path(ctx, pts, closed) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    if (closed) ctx.closePath();
  }

  function drawObject(ctx, obj, selected) {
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
      ctx.shadowBlur = 12;
      ctx.stroke();
    }
    ctx.restore();
    if (selected) {
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 168, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.arc(obj.x, obj.y, HANDLE, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      const [hx, hy] = handlePos(obj);
      ctx.fillStyle = '#d6a8ff';
      ctx.shadowColor = '#d6a8ff';
      ctx.shadowBlur = 14;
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
      ctx.globalAlpha = 0.16;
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
    let lamp = null, selected = null, dirty = true, rays = [], view = [0, 0, 1, 1], scale = 1;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Werkbank mit Lampe und Lichtstrahl' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    /* Inventar */
    const groups = {};
    for (const [id, k] of Object.entries(optics.KINDS)) if (k.group) (groups[k.group] = groups[k.group] || []).push(id);
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Ins Bild ziehen oder antippen'),
      ...Object.entries(groups).map(([title, ids]) => h('section', {},
        h('h3', {}, title),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: optics.KINDS[id].title }, icon(id), h('span', {}, optics.KINDS[id].title));
          b.addEventListener('pointerdown', (e) => pickUp(e, id, b));
          b.addEventListener('click', (e) => { if (e.detail === 0) drop(id, null); });
          return b;
        })))));

    /* Leiste unten: was das Teil macht und was man damit tun kann */
    const title = h('h2', {});
    const text = h('p', {});
    const read = speak && h('button', { class: 'ghost', onclick: () => speak([title.textContent, text.textContent], read) }, '🔊 Vorlesen');
    const turnL = h('button', { class: 'ghost', 'aria-label': 'Nach links drehen', onclick: () => turn(-15) }, '⟲ Drehen');
    const turnR = h('button', { class: 'ghost', 'aria-label': 'Nach rechts drehen', onclick: () => turn(15) }, 'Drehen ⟳');
    const remove = h('button', { class: 'ghost', onclick: () => { if (selected && selected !== lamp) take(selected); } }, '✕ Wegräumen');
    const lights = h('div', { class: 'chips', role: 'group', 'aria-label': 'Farbe des Lichts' },
      ...Object.entries(optics.LIGHTS).map(([id, l]) => h('button', { 'data-light': id, style: `--chip: ${l.color}`, onclick: () => { lamp.light = id; changed(); } }, l.title)));
    const bundle = h('button', { class: 'ghost', onclick: () => { lamp.bundle = !lamp.bundle; changed(); } });
    const clear = h('button', { class: 'ghost', onclick: () => { objects.splice(0, objects.length, lamp); select(null); changed(); } }, '↺ Alles wegräumen');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      h('div', { class: 'about' }, title, text),
      h('div', { class: 'tools' }, turnL, turnR, remove, lights, bundle, read, voice && voice(), clear));

    root.append(inventory, bench, bar);

    function changed() { dirty = true; refresh(); }
    function refresh() {
      const kind = selected ? selected.kind : 'leer';
      const name = NAMES[kind] || optics.KINDS[kind].title;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== INFO[kind]) text.innerHTML = INFO[kind];
      const isLamp = selected === lamp;
      turnL.hidden = turnR.hidden = !selected;
      remove.hidden = !selected || isLamp;
      lights.hidden = bundle.hidden = !isLamp;
      clear.hidden = !!selected || objects.length < 2;
      bundle.textContent = lamp && lamp.bundle ? 'Ein Strahl' : 'Viele Strahlen';
      [...lights.children].forEach((b) => b.classList.toggle('on', lamp && b.dataset.light === (lamp.light || 'weiss')));
    }
    function select(o) { selected = o; refresh(); }
    function turn(deg) { if (!selected) return; selected.angle += (deg * Math.PI) / 180; changed(); }
    function take(o) { objects.splice(objects.indexOf(o), 1); if (selected === o) select(null); changed(); }
    const keep = (o) => {
      o.x = WW.clamp(o.x, 30, view[2] - 30);
      o.y = WW.clamp(o.y, 30, view[3] - 30);
    };

    /* Neues Teil auf die Werkbank legen. Ohne Ort: in den Strahl vor die Lampe. */
    function drop(kind, at) {
      const o = { kind, x: 0, y: 0, angle: kind === 'prisma' ? 0.3 : 0 };
      if (at) [o.x, o.y] = at;
      else {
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
    const over = (el, e) => {
      const r = el.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };

    /* Aus dem Inventar ziehen: ein schwebendes Bild folgt dem Finger. */
    function pickUp(e, kind, button) {
      if (e.button) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      const start = [e.clientX, e.clientY];
      /* So groß, wie das Teil gleich auf der Werkbank liegt */
      const size = Math.round(200 * scale);
      const ghost = h('div', { class: 'ghost-item' }, icon(kind, size));
      let moved = false;
      const move = (ev) => {
        if (!moved && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 6) { moved = true; root.append(ghost); }
        ghost.style.transform = `translate(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px)`;
        bench.classList.toggle('target', moved && over(bench, ev));
      };
      const up = (ev) => {
        button.removeEventListener('pointermove', move);
        button.removeEventListener('pointerup', up);
        button.removeEventListener('pointercancel', up);
        ghost.remove();
        bench.classList.remove('target');
        if (ev.type === 'pointercancel') return;
        if (!moved) drop(kind, null);
        else if (over(bench, ev)) drop(kind, toWorld(ev));
      };
      button.addEventListener('pointermove', move);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      move(e);
    }

    /* Auf der Werkbank: verschieben, am Griff drehen, zurück ins Inventar legen */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const p = toWorld(e);
      if (selected) {
        const [hx, hy] = handlePos(selected);
        if (Math.hypot(p[0] - hx, p[1] - hy) < 24) {
          drag = { mode: 'turn', obj: selected, id: e.pointerId };
          canvas.setPointerCapture(e.pointerId);
          return;
        }
      }
      const o = [...objects].reverse().find((x) => hits(x, p));
      select(o || null);
      if (o) {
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
        inventory.classList.toggle('target', o !== lamp && over(inventory, e));
      }
      dirty = true;
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.mode === 'move' && drag.obj !== lamp && over(inventory, e)) take(drag.obj);
      inventory.classList.remove('target');
      drag = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', (e) => {
      if (!selected) return;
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
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        if (!lamp) {
          lamp = { kind: 'lampe', x: 70, y: view[3] / 2, angle: 0, light: 'weiss', bundle: false };
          objects.push(lamp);
          refresh();
        }
        objects.forEach(keep);
        dirty = true;
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    let time = 0, last = performance.now();
    function frame(now) {
      if (!canvas.isConnected) return;
      requestAnimationFrame(frame);
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!resize()) return;
      if (dirty) { rays = optics.trace(objects, view); dirty = false; }
      ctx.clearRect(0, 0, view[2], view[3]);
      /* Punkteraster */
      ctx.fillStyle = 'rgba(214, 190, 255, 0.16)';
      for (let x = 25; x < view[2]; x += 50) for (let y = 25; y < view[3]; y += 50) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      objects.forEach((o) => o !== lamp && optics.KINDS[o.kind].optic === 'glass' && drawObject(ctx, o, false));
      drawRays(ctx, rays, time, calm);
      objects.forEach((o) => (o === lamp || optics.KINDS[o.kind].optic !== 'glass') && drawObject(ctx, o, false));
      if (selected) drawObject(ctx, selected, true);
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
