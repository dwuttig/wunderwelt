/* Wunderwelt – 2D-Strahlenoptik für das Lichtlabor: Spiegel, Linsen, Prismen.
   Reine Rechnung ohne Zeichnen. Koordinaten in Bildpunkten der Werkbank,
   y zeigt nach unten. Ein Gegenstand ist { kind, x, y, angle, ... }. */
(function (WW) {
  'use strict';

  const EPS = 1e-3;
  const MAX_SEGMENTS = 4000;
  const MAX_DEPTH = 60;

  /* Regenbogenfarben wie bei „Farben“; k = 0 (Rot) … 1 (Violett) */
  const SPECTRUM = [
    ['Rot', '#ff4438'], ['Orange', '#ff9a2e'], ['Gelb', '#ffe94a'],
    ['Grün', '#4ee36a'], ['Blau', '#3f8cff'], ['Violett', '#a45cff'],
  ].map(([name, color], i, all) => ({ name, color, k: i / (all.length - 1) }));
  const WHITE = '#fff6e6';

  /* Brechzahlen. Beim Prisma ist der Unterschied der Farben stark vergrößert,
     damit man den Fächer auf der kleinen Werkbank gut sieht und jede Farbe
     ihr eigenes Ziel treffen kann. */
  const glassPrism = (k) => 1.5 + 0.2 * k;
  const glassLens = (k) => 1.5 + 0.012 * k;

  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const norm = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
  const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /* ---------- Bauteile (lokale Koordinaten, Licht kommt meist von links) ---------- */
  const seg = (a, b, inside = [0, 0]) => {
    let n = norm([b[1] - a[1], a[0] - b[0]]);
    const m = mul(add(a, b), 0.5);
    if (dot(n, sub(m, inside)) < 0) n = mul(n, -1);
    return { type: 'seg', a, b, n };
  };
  /* Kreisbogen um c mit Radius r von mid − half bis mid + half.
     sign = +1: Außenseite zeigt vom Mittelpunkt weg (gewölbt), −1: hohl. */
  const arc = (c, r, mid, half, sign = 1) => ({ type: 'arc', c, r, mid, half, sign });

  function arcPoints(p, steps = 18) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const a = p.mid - p.half + (2 * p.half * i) / steps;
      out.push([p.c[0] + p.r * Math.cos(a), p.c[1] + p.r * Math.sin(a)]);
    }
    return out;
  }

  function convexLens(h, s) {
    const R = (h * h + s * s) / (2 * s), half = Math.asin(h / R);
    const right = arc([s - R, 0], R, 0, half), left = arc([R - s, 0], R, Math.PI, half);
    return { parts: [right, left], outline: [...arcPoints(right), ...arcPoints(left)], closed: true };
  }

  function concaveLens(h, tc, te) {
    const d = (te - tc) / 2, R = (h * h + d * d) / (2 * d), half = Math.asin(h / R);
    const right = arc([tc / 2 + R, 0], R, Math.PI, half, -1);
    const left = arc([-tc / 2 - R, 0], R, 0, half, -1);
    const e = te / 2;
    /* Umriss: rechte Fläche von unten nach oben, dann linke von oben nach unten */
    return {
      parts: [right, left, seg([-e, h], [e, h]), seg([-e, -h], [e, -h])],
      outline: [...arcPoints(right), ...arcPoints(left)],
      closed: true,
    };
  }

  function triangle(side) {
    const R = side / Math.sqrt(3);
    const p = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6].map((a) => [R * Math.cos(a), R * Math.sin(a)]);
    return { parts: [seg(p[0], p[1]), seg(p[1], p[2]), seg(p[2], p[0])], outline: p, closed: true };
  }

  const KINDS = {
    lampe: {
      title: 'Lampe', optic: 'stop',
      shape: () => {
        const b = [[-38, -20], [26, -20], [26, 20], [-38, 20]];
        return { parts: b.map((p, i) => seg(p, b[(i + 1) % 4])), outline: b, closed: true };
      },
    },
    sammellinse: { title: 'Sammellinse', group: 'Linsen', optic: 'glass', n: glassLens, shape: () => convexLens(75, 18) },
    zerstreuungslinse: { title: 'Zerstreuungslinse', group: 'Linsen', optic: 'glass', n: glassLens, shape: () => concaveLens(75, 10, 44) },
    spiegel: {
      title: 'Spiegel', group: 'Spiegel', optic: 'mirror',
      shape: () => ({ parts: [seg([0, -80], [0, 80])], outline: [[0, -80], [0, 80]], closed: false }),
    },
    hohlspiegel: {
      title: 'Hohlspiegel', group: 'Spiegel', optic: 'mirror',
      shape: () => { const R = 320, a = arc([-R, 0], R, 0, Math.asin(85 / R)); return { parts: [a], outline: arcPoints(a), closed: false }; },
    },
    prisma: { title: 'Prisma', group: 'Prismen', optic: 'glass', n: glassPrism, dispersive: true, shape: () => triangle(150) },
  };

  /* Ziele: eine Platte, die nur weißes Licht oder genau eine Regenbogenfarbe
     annimmt. Das Licht endet dort. len ist die Länge der Platte (Standard 96). */
  const TARGET_KEYS = ['rot', 'orange', 'gelb', 'gruen', 'blau', 'violett'];
  const targetShape = (len) => ({ parts: [seg([0, -len / 2], [0, len / 2])], outline: [[0, -len / 2], [0, len / 2]], closed: false });
  KINDS['ziel-weiss'] = { title: 'Ziel Weiß', group: 'Ziele', optic: 'target', want: 'weiss', color: WHITE, shape: () => targetShape(96) };
  SPECTRUM.forEach((c, i) => {
    KINDS['ziel-' + TARGET_KEYS[i]] = { title: 'Ziel ' + c.name, group: 'Ziele', optic: 'target', want: TARGET_KEYS[i], color: c.color, shape: () => targetShape(96) };
  });

  /* Hindernis: eine feste Mauer, die Licht verschluckt. len ist ihre Länge (Standard 160). */
  KINDS.wand = { title: 'Mauer', optic: 'block', shape: () => targetShape(160) };
  /* Strahlteiler: lässt die Hälfte des Lichts durch und wirft die andere Hälfte zurück */
  KINDS.strahlteiler = {
    title: 'Strahlteiler', group: 'Spiegel', optic: 'splitter',
    shape: () => ({ parts: [seg([0, -80], [0, 80])], outline: [[0, -80], [0, 80]], closed: false }),
  };
  /* Farbfilter: weißes Licht wird zur Filterfarbe, die gleiche Farbe geht durch, alles andere bleibt hängen */
  [['rot', 0], ['gruen', 3], ['blau', 4]].forEach(([key, i]) => {
    KINDS['filter-' + key] = {
      title: 'Filter ' + SPECTRUM[i].name, group: 'Filter', optic: 'filter', k: SPECTRUM[i].k, color: SPECTRUM[i].color,
      shape: () => targetShape(100),
    };
  });

  const shapes = {};
  const shape = (kind) => shapes[kind] || (shapes[kind] = KINDS[kind].shape());
  /* Form eines Gegenstands; Ziele können eine eigene Länge haben */
  const shapeOf = (obj) => (obj.len && ['target', 'block'].includes(KINDS[obj.kind].optic) ? (shapes['len' + obj.len] = shapes['len' + obj.len] || targetShape(obj.len)) : shape(obj.kind));

  /* Lokale Teile eines Gegenstands in Werkbank-Koordinaten */
  function place(obj) {
    const o = [obj.x, obj.y], a = obj.angle || 0, kind = KINDS[obj.kind];
    return shapeOf(obj).parts.map((p) => p.type === 'seg'
      ? { ...p, a: add(o, rot(p.a, a)), b: add(o, rot(p.b, a)), n: rot(p.n, a), obj, kind }
      : { ...p, c: add(o, rot(p.c, a)), mid: p.mid + a, obj, kind });
  }
  const outline = (obj) => shapeOf(obj).outline.map((p) => add([obj.x, obj.y], rot(p, obj.angle || 0)));

  /* ---------- Schnittpunkte ---------- */
  function hit(o, d, p) {
    if (p.type === 'seg') {
      const e = sub(p.b, p.a), den = cross(d, e);
      if (Math.abs(den) < 1e-12) return null;
      const w = sub(p.a, o), t = cross(w, e) / den, u = cross(w, d) / den;
      return t > EPS && u >= 0 && u <= 1 ? { t, n: p.n } : null;
    }
    const oc = sub(o, p.c), b = dot(oc, d), disc = b * b - (dot(oc, oc) - p.r * p.r);
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    for (const t of [-b - sq, -b + sq]) {
      if (t <= EPS) continue;
      const q = add(o, mul(d, t)), r = sub(q, p.c);
      if (Math.abs(wrap(Math.atan2(r[1], r[0]) - p.mid)) <= p.half) return { t, n: mul(r, p.sign / p.r) };
    }
    return null;
  }

  /* Weg bis zum Rand der Werkbank [x0, y0, x1, y1] */
  function toEdge(o, d, [x0, y0, x1, y1]) {
    const tx = d[0] > 0 ? (x1 - o[0]) / d[0] : d[0] < 0 ? (x0 - o[0]) / d[0] : Infinity;
    const ty = d[1] > 0 ? (y1 - o[1]) / d[1] : d[1] < 0 ? (y0 - o[1]) / d[1] : Infinity;
    return Math.max(0, Math.min(tx, ty, 1e5));
  }

  const reflect = (d, n) => sub(d, mul(n, 2 * dot(d, n)));

  /* Brechung nach Snellius: n1 · sin(α) = n2 · sin(β).
     n zeigt nach außen; liefert null bei Totalreflexion. */
  function refract(d, n, inside) {
    const entering = dot(d, n) < 0;
    const N = entering ? n : mul(n, -1);
    const eta = entering ? 1 / inside : inside;
    const cosi = -dot(N, d), k = 1 - eta * eta * (1 - cosi * cosi);
    if (k < 0) return null;
    return norm(add(mul(d, eta), mul(N, eta * cosi - Math.sqrt(k))));
  }

  /* Lichtfarben der Lampe */
  const LIGHTS = {
    weiss: { title: 'Weiß', color: WHITE, k: null },
    rot: { title: 'Rot', color: SPECTRUM[0].color, k: SPECTRUM[0].k },
    gruen: { title: 'Grün', color: SPECTRUM[3].color, k: SPECTRUM[3].k },
    blau: { title: 'Blau', color: SPECTRUM[4].color, k: SPECTRUM[4].k },
  };

  /* Strahlen einer Lampe: einer oder ein Bündel aus fünf parallelen */
  function emit(lamp) {
    const light = LIGHTS[lamp.light] || LIGHTS.weiss;
    const offsets = lamp.bundle ? [-28, -14, 0, 14, 28] : [0];
    const d = rot([1, 0], lamp.angle || 0);
    return offsets.map((y) => ({
      o: add([lamp.x, lamp.y], rot([27, y * 0.6], lamp.angle || 0)),
      d, k: light.k, color: light.color, dist: 0, depth: 0,
    }));
  }

  /* Alle Strahlen verfolgen. Liefert Strecken { a, b, color, white, dist }. */
  function trace(objects, bounds) {
    const parts = objects.flatMap(place);
    const queue = objects.filter((o) => o.kind === 'lampe').flatMap(emit);
    const out = [];
    /* Ziele: offen, ok (richtiges Licht getroffen) oder falsch (anderes Licht) */
    const targets = new Map(objects.filter((o) => KINDS[o.kind].optic === 'target').map((o) => [o, 'offen']));
    const count = new Map();
    out.targets = targets;
    while (queue.length && out.length < MAX_SEGMENTS) {
      const ray = queue.shift();
      let best = null;
      for (const p of parts) {
        const h = hit(ray.o, ray.d, p);
        if (h && (!best || h.t < best.t)) best = { ...h, p };
      }
      const t = best ? best.t : toEdge(ray.o, ray.d, bounds);
      const end = add(ray.o, mul(ray.d, t));
      out.push({ a: ray.o, b: end, color: ray.color, white: ray.k === null, dist: ray.dist });
      if (!best || ray.depth >= MAX_DEPTH) continue;
      const { p, n } = best, kind = p.kind;
      if (kind.optic === 'target') {
        const right = kind.want === 'weiss' ? ray.k === null : ray.k !== null && Math.abs(ray.k - SPECTRUM[TARGET_KEYS.indexOf(kind.want)].k) < 1e-6;
        if (right) {
          /* Manche Ziele wollen mehrere Strahlen (need) */
          count.set(p.obj, (count.get(p.obj) || 0) + 1);
          if (count.get(p.obj) >= (p.obj.need || 1)) targets.set(p.obj, 'ok');
        } else if (targets.get(p.obj) === 'offen') targets.set(p.obj, 'falsch');
        continue;
      }
      const next = (d, k = ray.k, color = ray.color) => queue.push({
        o: add(end, mul(d, EPS * 2)), d, k, color, dist: ray.dist + t, depth: ray.depth + 1,
      });
      if (kind.optic === 'block') continue;
      if (kind.optic === 'filter') {
        if (ray.k === null || Math.abs(ray.k - kind.k) < 1e-6) next(ray.d, kind.k, kind.color);
      } else if (kind.optic === 'splitter') { next(reflect(ray.d, n)); next(ray.d); }
      else if (kind.optic === 'mirror') next(reflect(ray.d, n));
      else if (kind.optic === 'glass') {
        /* Weißes Licht zerfällt im Prisma in seine Farben. */
        const colors = ray.k === null && kind.dispersive ? SPECTRUM : [{ k: ray.k, color: ray.color }];
        for (const c of colors) {
          const d = refract(ray.d, n, kind.n(c.k === null ? 0.5 : c.k));
          next(d || reflect(ray.d, dot(ray.d, n) < 0 ? n : mul(n, -1)), c.k, c.color);
        }
      }
    }
    return out;
  }

  WW.optics = { KINDS, LIGHTS, SPECTRUM, TARGET_KEYS, WHITE, trace, outline, place, shape, shapeOf, rot };
})(window.WW);
