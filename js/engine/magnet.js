/* Wunderwelt – Rechnung für das Magnetlabor.
   Jedes Teil { kind, x, y, angle, vx, vy, on, flip, turns, needle, locked } liegt auf der Werkbank.
   Ein Magnet hat Pole: Nordpol (q > 0) und Südpol (q < 0). Das Feld eines Pols
   zeigt vom Nordpol weg und zum Südpol hin und wird mit dem Abstand schnell schwächer.
   Eisen wird dorthin gezogen, wo das Feld stärker ist. Gleiche Pole stoßen sich ab,
   verschiedene ziehen sich an. Die Kompassnadel dreht sich in Richtung des Feldes;
   ohne Magnet zeigt sie nach Norden (oben), wie im Erdmagnetfeld. */
(function (WW) {
  'use strict';

  /* Stärke eines Pols, Erdfeld (nach oben = Norden), Weichheit nahe am Pol */
  const K = 4000, EARTH = 0.04, SOFT = 100;
  /* Bewegung: Umrechnung Kraft → Beschleunigung, Haftreibung, Gleitreibung, Höchsttempo */
  const PUSH = 4000, STICK = 150, SLIDE = 7, FAST = 900, IRON = 1.2;

  /* rects: Rechtecke [x, y, halbe Breite, halbe Höhe] im Teil; poles: [x, y, q] */
  const KINDS = {
    stabmagnet: { title: 'Stabmagnet', group: 'Magnete', magnet: true, mass: 2, rects: [[0, 0, 62, 17]], poles: [[48, 0, 1], [-48, 0, -1]] },
    hufeisen: {
      title: 'Hufeisenmagnet', group: 'Magnete', magnet: true, mass: 2,
      rects: [[-34, 0, 12, 42], [16, -30, 38, 12], [16, 30, 38, 12]], poles: [[44, -30, 1], [44, 30, -1]],
    },
    elektromagnet: {
      title: 'Elektromagnet', group: 'Magnete', magnet: true, coil: true, mass: 2.5,
      rects: [[0, 0, 60, 15], [0, 44, 30, 13]], poles: [[48, 0, 1], [-48, 0, -1]],
    },
    kompass: { title: 'Kompass', group: 'Messen', compass: true, mass: 2, rects: [[0, 0, 32, 32]] },
    klammer: { title: 'Büroklammer', group: 'Zum Testen', iron: true, mass: 0.5, rects: [[0, 0, 24, 9]] },
    nagel: { title: 'Eisennagel', group: 'Zum Testen', iron: true, mass: 0.8, rects: [[0, 0, 38, 7]] },
    kupfer: { title: 'Kupferdraht', group: 'Zum Testen', mass: 1, rects: [[0, 0, 26, 13]] },
    gummi: { title: 'Radiergummi', group: 'Zum Testen', mass: 1, rects: [[0, 0, 26, 15]] },
    holz: { title: 'Holzklotz', group: 'Zum Testen', mass: 1.5, rects: [[0, 0, 28, 20]] },
  };

  /* Stärke der Spule: mehr Windungen, stärkerer Magnet */
  const TURNS = [0, 0.45, 0.75, 1.05];
  const strength = (o) => {
    const k = KINDS[o.kind];
    if (!k.magnet) return 0;
    if (k.coil) return o.on ? TURNS[o.turns || 2] * (o.flip ? -1 : 1) : 0;
    return 1;
  };
  /* Wirkt das Teil gerade als Magnet? */
  const active = (o) => strength(o) !== 0;
  /* Wird es von Magneten angezogen? (Elektromagnet aus: der Eisenkern) */
  const ferro = (o) => !!KINDS[o.kind].iron || (!!KINDS[o.kind].coil && !o.on);

  const cos = Math.cos, sin = Math.sin;
  const toWorld = (o, x, y) => [o.x + x * cos(o.angle || 0) - y * sin(o.angle || 0), o.y + x * sin(o.angle || 0) + y * cos(o.angle || 0)];
  const toLocal = (o, p) => {
    const dx = p[0] - o.x, dy = p[1] - o.y, a = o.angle || 0;
    return [dx * cos(a) + dy * sin(a), -dx * sin(a) + dy * cos(a)];
  };

  /* Pole eines Teils in Bildpunkten der Werkbank: [x, y, q] */
  function poles(o) {
    const s = strength(o);
    if (!s) return [];
    return KINDS[o.kind].poles.map(([x, y, q]) => [...toWorld(o, x, y), q * s]);
  }
  function allPoles(objs) {
    const list = [];
    for (const o of objs) for (const p of poles(o)) list.push({ o, p });
    return list;
  }

  /* Feld am Punkt pt; ohne = Teil, dessen eigene Pole nicht zählen */
  function field(objs, pt, without, list) {
    let bx = 0, by = 0;
    for (const { o, p } of list || allPoles(objs)) {
      if (o === without) continue;
      const dx = pt[0] - p[0], dy = pt[1] - p[1], r2 = dx * dx + dy * dy + SOFT;
      const f = (K * p[2]) / (r2 * Math.sqrt(r2));
      bx += dx * f; by += dy * f;
    }
    return [bx, by];
  }
  /* Feld mit Erdfeld, für den Kompass */
  const compassField = (objs, pt, list) => { const b = field(objs, pt, null, list); return [b[0], b[1] - EARTH]; };

  /* Liegt der Punkt im Teil? */
  function inside(o, pt, pad = 0) {
    const [lx, ly] = toLocal(o, pt);
    return KINDS[o.kind].rects.some(([x, y, w, h]) => Math.abs(lx - x) <= w + pad && Math.abs(ly - y) <= h + pad);
  }

  /* Ecken und Achsen eines Rechtecks in der Welt */
  function box(o, [x, y, w, h], pad = 0) {
    const a = o.angle || 0, ux = [cos(a), sin(a)], uy = [-sin(a), cos(a)];
    const c = toWorld(o, x, y);
    return { c, ux, uy, w: w + pad, h: h + pad };
  }
  /* Trennende Achsen: kleinste Verschiebung, die b aus a herausschiebt (oder null) */
  function overlap(A, B) {
    let best = null;
    const d = [B.c[0] - A.c[0], B.c[1] - A.c[1]];
    for (const ax of [A.ux, A.uy, B.ux, B.uy]) {
      const ra = A.w * Math.abs(ax[0] * A.ux[0] + ax[1] * A.ux[1]) + A.h * Math.abs(ax[0] * A.uy[0] + ax[1] * A.uy[1]);
      const rb = B.w * Math.abs(ax[0] * B.ux[0] + ax[1] * B.ux[1]) + B.h * Math.abs(ax[0] * B.uy[0] + ax[1] * B.uy[1]);
      const dist = d[0] * ax[0] + d[1] * ax[1], o = ra + rb - Math.abs(dist);
      if (o <= 0) return null;
      if (!best || o < best.o) best = { o, n: dist < 0 ? [-ax[0], -ax[1]] : ax };
    }
    return best;
  }
  function touch(a, b, pad = 0) {
    let best = null;
    for (const ra of KINDS[a.kind].rects) for (const rb of KINDS[b.kind].rects) {
      const s = overlap(box(a, ra, pad), box(b, rb));
      if (s && (!best || s.o > best.o)) best = s;
    }
    return best;
  }

  /* Kraft auf ein Teil durch alle anderen Magnete */
  function force(objs, o, list) {
    if (active(o)) {
      let fx = 0, fy = 0;
      for (const p of poles(o)) {
        const b = field(objs, p, o, list);
        fx += p[2] * b[0]; fy += p[2] * b[1];
      }
      return [fx, fy];
    }
    if (ferro(o)) {
      /* Eisen rutscht dorthin, wo das Feld stärker ist (geprüft in der Mitte und an beiden Enden) */
      const e = 2, sq = (pt) => { const b = field(objs, pt, o, list); return b[0] * b[0] + b[1] * b[1]; };
      const w = KINDS[o.kind].rects[0][2] * 0.7;
      let fx = 0, fy = 0;
      for (const s of [-1, 0, 1]) {
        const [x, y] = toWorld(o, s * w, 0);
        fx += (sq([x + e, y]) - sq([x - e, y])) / (2 * e);
        fy += (sq([x, y + e]) - sq([x, y - e])) / (2 * e);
      }
      return [fx * IRON, fy * IRON];
    }
    return [0, 0];
  }

  /* Ein Zeitschritt. held: Teil, das gerade gezogen wird. box: [x0, y0, x1, y1] der Werkbank.
     Ergebnis: Paare, die sich berühren. */
  function step(objs, dt, held, area) {
    const list = allPoles(objs);
    /* Kräfte zuerst; Eisen zieht genauso stark am nächsten Magneten zurück */
    const forces = new Map(objs.map((o) => [o, [0, 0]]));
    for (const o of objs) {
      const f = force(objs, o, list), mine = forces.get(o);
      mine[0] += f[0]; mine[1] += f[1];
      if (ferro(o) && (f[0] || f[1])) {
        let near = null, best = Infinity;
        for (const { o: m, p } of list) { const d = Math.hypot(p[0] - o.x, p[1] - o.y); if (m !== o && d < best) { best = d; near = m; } }
        if (near) { const r = forces.get(near); r[0] -= f[0]; r[1] -= f[1]; }
      }
    }
    for (const o of objs) {
      o.vx = o.vx || 0; o.vy = o.vy || 0;
      const k = KINDS[o.kind];
      if (k.compass) {
        /* Nadel dreht zum Feld und schwingt kurz nach */
        const b = compassField(objs, [o.x, o.y], list), want = Math.atan2(b[1], b[0]);
        const n = o.needle === undefined ? want : o.needle, pull = Math.min(1, Math.hypot(b[0], b[1]) * 12);
        o.spin = ((o.spin || 0) + Math.sin(want - n) * 60 * pull * dt) * Math.exp(-3.2 * dt);
        o.needle = n + o.spin * dt;
      }
      if (o === held || o.locked) { o.vx = o.vy = 0; continue; }
      const f = forces.get(o), ax = (f[0] / k.mass) * PUSH, ay = (f[1] / k.mass) * PUSH;
      const moving = Math.hypot(o.vx, o.vy) > 4;
      if (moving || Math.hypot(ax, ay) > STICK) { o.vx += ax * dt; o.vy += ay * dt; }
      const damp = Math.exp(-SLIDE * dt);
      o.vx *= damp; o.vy *= damp;
      const v = Math.hypot(o.vx, o.vy);
      if (v > FAST) { o.vx *= FAST / v; o.vy *= FAST / v; }
      if (v < 2 && Math.hypot(ax, ay) <= STICK) o.vx = o.vy = 0;
      o.x += o.vx * dt; o.y += o.vy * dt;
      /* Eisen dreht sich entlang des Feldes, wie Eisenspäne */
      if (k.iron) {
        const b = field(objs, [o.x, o.y], o, list), m = Math.hypot(b[0], b[1]);
        if (m > 0.15) o.angle += Math.sin(2 * (Math.atan2(b[1], b[0]) - o.angle)) * Math.min(1, m) * 4 * dt;
      }
    }
    const contacts = [];
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < objs.length; i++) for (let j = i + 1; j < objs.length; j++) {
        const a = objs[i], b = objs[j], s = touch(a, b);
        if (!s) continue;
        if (!pass) contacts.push([a, b]);
        const ia = a === held || a.locked ? 0 : 1 / KINDS[a.kind].mass, ib = b === held || b.locked ? 0 : 1 / KINDS[b.kind].mass;
        if (!ia && !ib) continue;
        const ka = ia / (ia + ib), kb = ib / (ia + ib), d = s.o + 0.01;
        a.x -= s.n[0] * d * ka; a.y -= s.n[1] * d * ka;
        b.x += s.n[0] * d * kb; b.y += s.n[1] * d * kb;
        /* Aufeinander zu: Bewegung stoppen */
        const rel = (b.vx - a.vx) * s.n[0] + (b.vy - a.vy) * s.n[1];
        if (rel < 0) {
          a.vx += s.n[0] * rel * ka; a.vy += s.n[1] * rel * ka;
          b.vx -= s.n[0] * rel * kb; b.vy -= s.n[1] * rel * kb;
        }
      }
    }
    if (area) for (const o of objs) {
      if (o.locked) continue;
      const x = WW.clamp(o.x, area[0], area[2]), y = WW.clamp(o.y, area[1], area[3]);
      if (x !== o.x) o.vx = 0;
      if (y !== o.y) o.vy = 0;
      o.x = x; o.y = y;
    }
    return contacts;
  }

  /* Feldlinien: starten rund um jeden Nordpol und laufen mit dem Feld,
     bis sie an einem Südpol ankommen, in einen Magneten laufen oder das Bild verlassen. */
  function lines(objs, area) {
    const list = allPoles(objs), out = [];
    const solid = objs.filter((o) => KINDS[o.kind].magnet);
    const margin = 60, len = 6; /* len: Schrittweite, auch von der Animation benutzt */
    for (const { o, p } of list) {
      if (p[2] <= 0) continue;
      const n = Math.round(14 * Math.min(1.2, Math.sqrt(p[2])));
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) * (2 * Math.PI / n);
        /* Von der Mitte des Pols nach außen gehen, bis man aus dem Magneten heraus ist */
        let pt = [p[0], p[1]], r = 0;
        while (r < 70 && (solid.some((s) => inside(s, pt, 1)) || r < 10)) { r += 3; pt = [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]; }
        if (r >= 70) continue;
        const pts = [pt];
        let end = 'frei';
        for (let k = 0; k < 600; k++) {
          const dir = (q) => { const b = field(objs, q, null, list), m = Math.hypot(b[0], b[1]) || 1; return [b[0] / m, b[1] / m]; };
          const d1 = dir(pt), mid = [pt[0] + d1[0] * len / 2, pt[1] + d1[1] * len / 2], d2 = dir(mid);
          pt = [pt[0] + d2[0] * len, pt[1] + d2[1] * len];
          pts.push(pt);
          if (pt[0] < area[0] - margin || pt[1] < area[1] - margin || pt[0] > area[2] + margin || pt[1] > area[3] + margin) { end = 'rand'; break; }
          if (list.some(({ p: s }) => s[2] < 0 && Math.hypot(s[0] - pt[0], s[1] - pt[1]) < 14)) { end = 'sued'; break; }
          if (k > 1 && solid.some((s) => inside(s, pt))) { end = 'magnet'; break; }
        }
        out.push({ pts, end });
      }
    }
    return out;
  }

  WW.magnet = { KINDS, K, EARTH, strength, active, ferro, poles, field, compassField, inside, touch, force, step, lines, toWorld, toLocal };
})(window.WW);
