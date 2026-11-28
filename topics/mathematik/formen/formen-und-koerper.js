/* Unterthema: Mathematik › Formen › Formen und Körper
   Flächen und Körper werden aus Ecken gebaut, damit Kanten scharf bleiben.
   Die Bilder laufen einmal ab; nur das langsame Drehen geht weiter. */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, V, clamp, smooth, kit } = WW;
  const { skin, solid, once } = models;
  const { number, sparkle, reached } = models.math;
  const { ball, rod } = kit;

  const AMBER = '#d88c3c', CORAL = '#c8584e', TEAL = '#348c9c', GREEN = '#569a48', VIOLET = '#7e64a8', SAND = '#c8a064', CREAM = '#e4d4ac', DARK = '#3a2c2c';

  const paint = (color) => once('ma-paint' + color, () => mat({ color, rim: '#403830', noise: 0.08, spec: 0.12, emissive: 0.08 }));
  /* Durchscheinende Fläche: man sieht auch die hinteren Kanten */
  const pane = (color, opacity) => once(['ma-pane', color, opacity].join(), () => skin(color, color, opacity, { rimAlpha: 0.08, noise: 0, spec: 0.1, emissive: 0.06 }));
  const edgeMat = () => once('ma-edge', () => solid(CREAM, '#fff4d8', { emissive: 0.15 }));
  const edgeOn = () => once('ma-edge-on', () => solid('#ffb030', '#ffe0a0', { emissive: 0.3 }));
  const sphereGeo = () => once('ma-ball', () => geo.sphere(1, 32));

  /* ---------- Formen aus Ecken ---------- */

  const mesh = (pos, idx) => geo.computeNormals({ pos: new Float32Array(pos), nrm: new Float32Array(pos.length), idx: new Uint32Array(idx), dirty: true });

  /* Ebene Fläche mit Ecken im Raum (von außen gesehen gegen den Uhrzeigersinn) */
  const face = (key, points) => once('ma-face-' + key, () => mesh(points.flat(),
    points.slice(2).flatMap((_, i) => [0, i + 1, i + 2])));

  /* Platte: Umriss in x-y, Dicke d. Der Umriss muss von seiner Mitte aus ganz sichtbar sein. */
  function slab(key, outline, d = 0.12) {
    return once('ma-slab-' + key, () => {
      const area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % outline.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
      const o = area < 0 ? outline.slice().reverse() : outline;
      const m = o.reduce((s, p) => [s[0] + p[0] / o.length, s[1] + p[1] / o.length], [0, 0]);
      const pos = [], idx = [];
      const tri = (...p) => { const n = pos.length / 3; pos.push(...p.flat()); idx.push(n, n + 1, n + 2); };
      o.forEach((a, i) => {
        const b = o[(i + 1) % o.length], h = d / 2;
        tri([m[0], m[1], h], [a[0], a[1], h], [b[0], b[1], h]);
        tri([m[0], m[1], -h], [b[0], b[1], -h], [a[0], a[1], -h]);
        tri([a[0], a[1], h], [a[0], a[1], -h], [b[0], b[1], -h]);
        tri([a[0], a[1], h], [b[0], b[1], -h], [b[0], b[1], h]);
      });
      return mesh(pos, idx);
    });
  }

  /* Körper mit ebenen Flächen: Flächen, Kanten (Stäbe) und Ecken (Kugeln) */
  function polyhedron(parent, key, corners, faces, color, { pos = [0, 0, 0], opacity = 0.34, edge = 0.032, dot = 0.085 } = {}) {
    const g = parent.add(node({ pos }));
    const sides = faces.map((f, i) => {
      const pts = f.map((k) => corners[k]);
      const n = g.add(node({ geo: face(key + i, pts), mat: opacity >= 1 ? paint(color) : pane(color, opacity), order: opacity >= 1 ? 0 : 0.3 }));
      n.normal = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])));
      return n;
    });
    const seen = new Map();
    faces.forEach((f) => f.forEach((a, i) => {
      const b = f[(i + 1) % f.length], id = Math.min(a, b) + '-' + Math.max(a, b);
      if (!seen.has(id)) seen.set(id, [a, b]);
    }));
    const edges = [...seen.values()].map(([a, b]) => {
      const n = rod(g, corners[a], corners[b], edge, edgeMat());
      n.ends = [a, b];
      return n;
    });
    const dots = corners.map((p) => ball(g, edgeMat(), p, dot));
    return { g, sides, edges, dots };
  }

  /* Reihenfolge der Kanten zum Zählen: erst unten, dann oben, dann der Rest */
  const sortEdges = (q, level) => q.edges.sort((a, b) => level(a.ends) - level(b.ends));

  /* Quader mit Kantenlängen w, h, d.
     Ecken: 0-3 unten, 4-7 oben. Flächen: unten, oben, vorn, rechts, hinten, links. */
  function cuboid(parent, w, h, d, color, o) {
    const corners = [-1, 1].flatMap((y) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => [x * w / 2, y * h / 2, z * d / 2]));
    const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    const q = polyhedron(parent, ['box', w, h, d].join(), corners, faces, color, o);
    sortEdges(q, ([a, b]) => a < 4 && b < 4 ? 0 : a >= 4 && b >= 4 ? 1 : 2);
    return q;
  }

  /* Pyramide mit quadratischer Grundfläche; Ecke 4 ist die Spitze */
  function pyramid(parent, w, h, color, o) {
    const s = w / 2, y = h / 2;
    const corners = [[-s, -y, s], [s, -y, s], [s, -y, -s], [-s, -y, -s], [0, y, 0]];
    const faces = [[0, 3, 2, 1], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]];
    const q = polyhedron(parent, ['pyr', w, h].join(), corners, faces, color, o);
    sortEdges(q, ([a, b]) => a < 4 && b < 4 ? 0 : 1);
    return q;
  }

  /* Kreisrand in der waagrechten Ebene */
  const hoop = (parent, radius, y, material = edgeMat(), thick = 0.032) => parent.add(node({
    geo: once(['ma-hoop', radius, thick].join(), () => geo.torus(radius, thick, 72, 8)), mat: material, pos: [0, y, 0],
  }));

  const disc = (parent, radius, y, material) => parent.add(node({
    geo: once('ma-disc' + radius, () => geo.lathe([[0.001, -0.02], [radius, -0.02], [radius, -0.02], [radius, 0.02], [radius, 0.02], [0.001, 0.02]], 56)),
    mat: material, pos: [0, y, 0],
  }));

  const tubeGeo = (radius, h) => once(['ma-mantle', radius, h].join(), () => geo.lathe([[radius, -h / 2], [radius, h / 2]], 56));
  const coneGeo = (radius, h) => once(['ma-cone', radius, h].join(), () => geo.lathe([[radius, -h / 2], [0.001, h / 2]], 56));

  /* Kugel mit Streifen, damit man das Drehen sieht */
  function striped(parent, radius, color, pos) {
    const g = parent.add(node({ pos }));
    g.add(node({ geo: sphereGeo(), mat: paint(color), scale: radius }));
    const ring = once('ma-stripe', () => geo.torus(1, 0.025, 72, 8));
    [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2]].forEach((rot) =>
      g.add(node({ geo: ring, mat: edgeMat(), rot, scale: radius * 1.004 })));
    return g;
  }

  /* ---------- Flache Formen ---------- */

  const regular = (n, radius) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
  const SHAPES = {
    kreis: { color: CORAL, outline: regular(64, 0.68), round: true },
    dreieck: { color: AMBER, outline: [[-0.78, -0.55], [0.78, -0.55], [0, 0.8]] },
    quadrat: { color: TEAL, outline: [[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]] },
    rechteck: { color: GREEN, outline: [[-0.9, -0.48], [0.9, -0.48], [0.9, 0.48], [-0.9, 0.48]] },
  };

  /* Platte mit Rand. draw(0..1) zeichnet den Rand nach. */
  function flat(parent, name, pos) {
    const { color, outline, round } = SHAPES[name];
    const g = parent.add(node({ pos }));
    const body = g.add(node({ geo: slab(name, outline), mat: paint(color) }));
    const at = (p) => [p[0], p[1], 0.09];
    const edges = outline.map((p, i) => rod(g, at(p), at(outline[(i + 1) % outline.length]), 0.035, edgeMat()));
    const dots = round ? [] : outline.map((p) => ball(g, edgeMat(), at(p), 0.075));
    const draw = (f) => {
      const n = outline.length, done = clamp(f) * n;
      edges.forEach((e, i) => {
        e.set(at(outline[i]), V.lerp(at(outline[i]), at(outline[(i + 1) % n]), clamp(done - i)));
      });
      dots.forEach((d, i) => { d.visible = done >= i - 0.01 && f > 0; });
    };
    return { g, body, edges, dots, draw, outline };
  }

  /* ---------- 1. Vier Formen ---------- */
  function vierFormen(scene) {
    const list = [['kreis', 'Kreis', [-1.25, 0.95, 0]], ['dreieck', 'Dreieck', [1.25, 0.95, 0]], ['quadrat', 'Quadrat', [-1.25, -0.9, 0]], ['rechteck', 'Rechteck', [1.25, -0.9, 0]]]
      .map(([id, name, pos]) => ({ f: flat(scene, id, pos), name: number(scene, name, [pos[0], pos[1] - 0.92, 0.1]) }));
    sparkle(scene, 331);
    return (t) => {
      list.forEach(({ f, name }, i) => {
        const at = 0.6 + i * 2.2;
        f.draw((t - at) / 1.4);
        f.g.visible = t > at;
        f.body.visible = t > at + 1.4;
        f.g.rot[1] = Math.sin(t * 0.7 + i * 1.6) * 0.3;
        name.visible = t > at + 1.4;
      });
    };
  }

  /* ---------- 2. Ecken und Seiten ---------- */
  function zaehlen(scene) {
    const list = [['dreieck', [-1.15, 0.95, 0], 0.8], ['quadrat', [1.15, 0.95, 0], 3.6], ['rechteck', [-1.15, -1.05, 0], 6.4], ['kreis', [1.15, -1.05, 0], 9.2]]
      .map(([id, pos, at]) => {
        const f = flat(scene, id, pos);
        const nums = f.dots.map((d, i) => {
          const p = f.outline[i], l = Math.hypot(p[0], p[1]);
          return number(scene, i + 1, [pos[0] + p[0] * (1 + 0.28 / l), pos[1] + p[1] * (1 + 0.28 / l), 0.1]);
        });
        return { f, nums, at };
      });
    const none = number(scene, 'keine Ecke', [1.15, -1.05, 0.2], 'cold');
    sparkle(scene, 332);
    return (t) => {
      list.forEach(({ f, nums, at }) => {
        const n = nums.length;
        f.dots.forEach((d, i) => {
          const on = t > at + i * 0.3;
          d.mat = on ? edgeOn() : edgeMat();
          d.setScale(on ? 0.12 : 0.07);
          nums[i].visible = on;
        });
        /* danach leuchten die Seiten nacheinander auf (beim Kreis einmal rundherum) */
        f.edges.forEach((e, i) => {
          const from = n ? at + n * 0.3 + i * 0.3 : at + i / f.edges.length;
          e.mat = t > from ? edgeOn() : edgeMat();
        });
      });
      none.visible = t > 10.2;
      scene.calc(reached(t, [3, 5.9, 9, 10.4]));
    };
  }

  /* ---------- 3. Würfel ---------- */
  function wuerfel(scene) {
    const q = cuboid(scene, 1.9, 1.9, 1.9, TEAL, { pos: [0, -0.25, 0] });
    const top = number(scene, '', [0, 1.9, 0], 'big');
    sparkle(scene, 333);
    return (t) => {
      q.g.rot[1] = 0.5 + t * 0.28;
      const corners = clamp(Math.floor((t - 0.8) / 0.32) + 1, 0, 8);
      const edges = clamp(Math.floor((t - 4) / 0.27) + 1, 0, 12);
      const faces = clamp(Math.floor((t - 7.8) / 0.5) + 1, 0, 6);
      q.dots.forEach((d, i) => {
        const on = i < corners && t < 3.9;
        d.mat = on ? edgeOn() : edgeMat();
        d.setScale(on ? 0.15 : i < corners ? 0.1 : 0.075);
      });
      q.edges.forEach((e, i) => { e.mat = i < edges && t < 7.7 ? edgeOn() : edgeMat(); });
      q.sides.forEach((s, i) => { s.mat = i < faces ? pane(AMBER, 0.5) : pane(TEAL, 0.34); });
      top.visible = t > 0.8;
      top.setText(t < 4 ? 'Ecken: ' + corners : t < 7.8 ? 'Kanten: ' + edges : 'Flächen: ' + faces);
      scene.calc(reached(t, [3.5, 7.4, 10.8, 11.6]));
    };
  }

  /* ---------- 4. Quader ---------- */
  function quader(scene) {
    const q = cuboid(scene, 2.5, 1.25, 1.5, TEAL, { pos: [0, -0.2, 0] });
    const top = number(scene, 'Quader', [0, 1.85, 0], 'big');
    sparkle(scene, 334);
    /* Flächenpaare: unten/oben, vorn/hinten, rechts/links */
    const pairs = [[0, 1, AMBER], [2, 4, CORAL], [3, 5, GREEN]];
    return (t) => {
      q.g.rot[1] = 0.55 + Math.sin(t * 0.35) * 0.55 + t * 0.05;
      q.dots.forEach((d) => { const on = t > 0.5 && t < 2.2; d.mat = on ? edgeOn() : edgeMat(); d.setScale(on ? 0.14 : 0.085); });
      q.edges.forEach((e) => { e.mat = t > 2.4 && t < 4.2 ? edgeOn() : edgeMat(); });
      pairs.forEach(([a, b, color], k) => {
        const at = 4.5 + k * 2;
        const out = smooth(at, at + 0.6, t) * (1 - smooth(at + 1.4, at + 2, t)) * 0.35;
        for (const i of [a, b]) {
          q.sides[i].mat = t > at ? pane(color, 0.55) : pane(TEAL, 0.34);
          q.sides[i].pos = V.mul(q.sides[i].normal, out);
        }
      });
      top.setText(t < 4.5 ? 'Quader' : t < 10.5 ? 'Paar ' + Math.min(3, Math.floor((t - 4.5) / 2) + 1) : '3 Paare');
      scene.calc(reached(t, [1, 3, 6, 10.6]));
    };
  }

  /* ---------- 5. Kugel und Zylinder ---------- */
  function rund(scene) {
    const sphere = striped(scene, 0.7, CORAL, [-1.35, -0.32, 0]);
    scene.add(node({ geo: once('ma-floor', () => geo.roundedBox(2, 0.07, 0.9, 0.3)), mat: paint('#5a4838'), pos: [-1.35, -1.08, 0] }));
    number(scene, 'Kugel', [-1.35, -1.65, 0]);
    const cyl = scene.add(node({ pos: [1.4, -0.1, 0] }));
    const r = 0.72, h = 1.45;
    const mantle = cyl.add(node({ geo: tubeGeo(r, h), mat: paint(TEAL) }));
    const lids = [-1, 1].map((s) => {
      const g = cyl.add(node());
      disc(g, r, 0, paint(TEAL));
      return { g, s, plate: g.children[0], rim: hoop(g, r, 0) };
    });
    number(scene, 'Zylinder', [1.4, -1.75, 0]);
    sparkle(scene, 335);
    return (t) => {
      /* Die Kugel rollt hin und her und bleibt in der Mitte liegen */
      const dx = -0.3 * smooth(0.5, 1.4, t) + 0.6 * smooth(1.6, 3, t) - 0.3 * smooth(3.2, 4.1, t);
      sphere.pos[0] = -1.35 + dx;
      sphere.rot = [0.35, 0, -dx / 0.7];
      const open = smooth(5.2, 6.6, t);
      lids.forEach(({ g, s, plate, rim }) => {
        g.pos[1] = s * (h / 2 + open * 0.38);
        plate.mat = paint(t > 5 ? AMBER : TEAL);
        rim.mat = t > 9.2 ? edgeOn() : edgeMat();
      });
      mantle.mat = paint(t > 7 ? GREEN : TEAL);
      cyl.rot = [0.1 * open, t * 0.25, 0];
      scene.calc(reached(t, [4.2, 6.6, 8.2, 10]));
    };
  }

  /* ---------- 6. Kegel und Pyramide ---------- */
  function spitz(scene) {
    const cone = scene.add(node({ pos: [-1.45, -0.2, 0] }));
    const r = 0.82, h = 1.8;
    const coneSide = cone.add(node({ geo: coneGeo(r, h), mat: paint(CORAL) }));
    const base = disc(cone, r, -h / 2, paint(CORAL));
    const rim = hoop(cone, r, -h / 2);
    const tip = ball(cone, edgeMat(), [0, h / 2, 0], 0.085);
    number(scene, 'Kegel', [-1.45, -1.7, 0]);
    const q = pyramid(scene, 1.6, 1.8, SAND, { pos: [1.35, -0.2, 0], opacity: 0.38 });
    number(scene, 'Pyramide', [1.35, -1.7, 0]);
    const top = number(scene, '', [1.35, 1.5, 0], 'big');
    sparkle(scene, 336);
    return (t) => {
      cone.rot[1] = t * 0.3;
      q.g.rot[1] = 0.4 + t * 0.3;
      coneSide.mat = paint(t > 1.6 && t < 3.8 ? GREEN : CORAL);
      base.mat = paint(t > 0.6 && t < 3.8 ? AMBER : CORAL);
      rim.mat = t > 2.3 && t < 3.8 ? edgeOn() : edgeMat();
      const peak = t > 0.9 && t < 3.8;
      tip.mat = peak ? edgeOn() : edgeMat();
      tip.setScale(peak ? 0.16 : 0.09);
      const corners = clamp(Math.floor((t - 4) / 0.35) + 1, 0, 5);
      const edges = clamp(Math.floor((t - 6.2) / 0.26) + 1, 0, 8);
      const faces = clamp(Math.floor((t - 8.8) / 0.45) + 1, 0, 5);
      q.dots.forEach((d, i) => {
        const on = i < corners && t < 6.1;
        d.mat = on ? edgeOn() : edgeMat();
        d.setScale(on ? 0.15 : 0.085);
      });
      q.edges.forEach((e, i) => { e.mat = i < edges && t < 8.7 ? edgeOn() : edgeMat(); });
      q.sides.forEach((s, i) => { s.mat = i < faces ? pane(i ? CORAL : TEAL, 0.55) : pane(SAND, 0.38); });
      top.visible = t > 4;
      top.setText(t < 6.2 ? 'Ecken: ' + corners : t < 8.8 ? 'Kanten: ' + edges : 'Flächen: ' + faces);
      scene.calc(reached(t, [3.4, 5.8, 8.4, 11.2]));
    };
  }

  /* ---------- 7. Formen im Alltag ---------- */
  function alltag(scene) {
    const names = ['Würfel', 'Quader', 'Kugel', 'Zylinder', 'Kegel', 'Pyramide'];
    const things = [[-1.6, 0.9], [0, 0.9], [1.6, 0.9], [-1.6, -0.9], [0, -0.9], [1.6, -0.9]].map(([x, y], i) => {
      const holder = scene.add(node({ pos: [x, y, 0] }));
      const spin = holder.add(node());
      return { holder, spin, name: number(scene, names[i], [x, y - 0.8, 0.2]) };
    });
    const add = (i, geometry, color, pos = [0, 0, 0], o = {}) => things[i].spin.add(node({ geo: geometry, mat: paint(color), pos, ...o }));

    /* Spielwürfel: sichtbare Seiten 1, 2 und 3 */
    add(0, once('ma-die', () => geo.roundedBox(0.85, 0.85, 0.85, 0.12)), CREAM);
    const eyes = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]] };
    [[1, (a, b) => [a, b, 0.43]], [2, (a, b) => [0.43, b, -a]], [3, (a, b) => [a, 0.43, -b]]].forEach(([n, at]) =>
      eyes[n].forEach(([a, b]) => add(0, sphereGeo(), DARK, at(a * 0.21, b * 0.21), { scale: 0.075 })));

    /* Paket mit Klebeband */
    add(1, once('ma-parcel', () => geo.roundedBox(1.15, 0.65, 0.75, 0.08)), '#a8743c');
    add(1, once('ma-tape1', () => geo.roundedBox(0.18, 0.67, 0.77, 0.08)), CREAM);
    add(1, once('ma-tape2', () => geo.roundedBox(1.17, 0.12, 0.77, 0.08)), CREAM);

    /* Ball */
    striped(things[2].spin, 0.5, CORAL, [0, 0, 0]);

    /* Dose */
    add(3, tubeGeo(0.42, 0.95), '#7c98a4');
    add(3, tubeGeo(0.43, 0.55), GREEN);
    for (const s of [-1, 1]) {
      disc(things[3].spin, 0.42, s * 0.475, paint('#8ca8b4'));
      hoop(things[3].spin, 0.42, s * 0.475);
    }

    /* Partyhut */
    add(4, coneGeo(0.5, 1), VIOLET);
    disc(things[4].spin, 0.5, -0.5, paint(VIOLET));
    for (const [y, rad] of [[-0.3, 0.4], [0.05, 0.225]]) hoop(things[4].spin, rad, y, paint(AMBER), 0.035);
    add(4, sphereGeo(), AMBER, [0, 0.52, 0], { scale: 0.11 });

    /* Pyramide aus Stein */
    pyramid(things[5].spin, 0.95, 0.85, SAND, { opacity: 1, edge: 0.018, dot: 0.03 });
    sparkle(scene, 337);
    return (t) => {
      things.forEach(({ holder, spin, name }, i) => {
        const at = 0.4 + i * 1.4;
        const grow = smooth(at, at + 0.7, t);
        holder.visible = grow > 0.01;
        holder.setScale(Math.max(0.01, grow * (1 + 0.18 * Math.sin(Math.PI * clamp((t - at - 0.7) / 0.8)))));
        spin.rot = [0.38, 0.6 + t * 0.4 + i, 0];
        name.visible = t > at + 0.5;
      });
    };
  }

  /* ---------- 8. Spiegelsymmetrie ---------- */
  function spiegeln(scene) {
    const all = scene.add(node({ pos: [0, -0.1, 0] }));
    const upper = [[-0.06, 0.05], [-0.8, 0.05], [-1.65, 0.45], [-1.95, 1.05], [-1.65, 1.4], [-1.0, 1.35], [-0.45, 0.95], [-0.06, 0.4]];
    const lower = [[-0.06, -0.05], [-0.8, -0.08], [-1.35, -0.4], [-1.4, -0.9], [-1.0, -1.2], [-0.55, -1.05], [-0.2, -0.6]];
    /* Linke Hälfte; die rechte ist dieselbe, um die Achse geklappt */
    function half() {
      const g = all.add(node());
      g.add(node({ geo: slab('wing-up', upper, 0.07), mat: paint(AMBER) }));
      g.add(node({ geo: slab('wing-low', lower, 0.07), mat: paint(CORAL) }));
      [[-1.35, 0.9, 0.25, TEAL], [-0.7, 0.5, 0.14, CREAM], [-0.9, -0.65, 0.2, VIOLET], [-1.55, 1.2, 0.09, DARK]].forEach(([x, y, s, c]) =>
        g.add(node({ geo: sphereGeo(), mat: paint(c), pos: [x, y, 0], scale: [s, s, 0.06] })));
      [upper, lower].forEach((o) => o.forEach((p, i) => {
        const q = o[(i + 1) % o.length];
        rod(g, [p[0], p[1], 0], [q[0], q[1], 0], 0.028, edgeMat());
      }));
      /* Fühler */
      rod(g, [-0.08, 0.7, 0], [-0.5, 1.5, 0], 0.025, edgeMat());
      ball(g, edgeMat(), [-0.5, 1.5, 0], 0.08);
      return g;
    }
    half();
    const folding = half();
    const body = all.add(node({ geo: sphereGeo(), mat: paint(DARK), scale: [0.13, 0.8, 0.13] }));
    const head = ball(all, paint(DARK), [0, 0.82, 0], 0.2);
    /* gestrichelte Spiegelachse */
    const dashes = Array.from({ length: 11 }, (_, i) => rod(all, [0, -1.5 + i * 0.3, 0.17], [0, -1.32 + i * 0.3, 0.17], 0.03, edgeOn()));
    const axis = number(scene, 'Spiegelachse', [0, -1.85, 0]);
    sparkle(scene, 338);
    return (t) => {
      dashes.forEach((d, i) => { d.visible = t > 0.8 + i * 0.1; });
      axis.visible = t > 1.8;
      folding.visible = t > 2.8;
      folding.rot[1] = Math.PI * smooth(3.2, 7.2, t);
      body.visible = head.visible = t > 7.6;
      all.rot[1] = Math.sin(t * 0.5) * 0.22;
    };
  }

  /* ---------- Titelbild ---------- */
  function art(scene) {
    const g = scene.add(node());
    const q = cuboid(g, 1.5, 1.5, 1.5, TEAL, { opacity: 0.5, edge: 0.05, dot: 0.12 });
    sparkle(scene, 339);
    return (t) => {
      q.g.rot = [0.15, 0.65 + t * 0.3, 0];
      g.pos[1] = Math.sin(t * 0.6) * 0.06;
    };
  }

  const solidView = { radius: 2.5, pitch: 0.38 };

  WW.addLesson({
    section: 'mathematik', topic: 'formen', id: 'formen-und-koerper',
    title: 'Formen und Körper', summary: 'Vom Dreieck bis zum Würfel',
    view: { radius: 1.6, pitch: 0.3 },
    art,
    steps: [
      {
        title: 'Vier Formen',
        text: '<p>Diese Formen sind <b>flach</b>: der <b>Kreis</b>, das <b>Dreieck</b>, das <b>Quadrat</b> und das <b>Rechteck</b>.</p><p>Der Kreis ist rund. Die anderen haben Ecken.</p>',
        fact: 'Ein Quadrat ist ein besonderes Rechteck: Alle vier Seiten sind gleich lang.',
        scene: vierFormen, view: { radius: 2.4, pitch: 0.05, target: [0, -0.1, 0] },
      },
      {
        title: 'Ecken und Seiten zählen',
        text: '<p>Wo zwei <b>Seiten</b> zusammentreffen, ist eine <b>Ecke</b>.</p><p>Zähle mit! Zuerst kommen die Ecken. Dann leuchten die Seiten.</p>',
        scene: zaehlen, view: { radius: 2.4, pitch: 0.03 },
        calc: ['Dreieck: <b>3</b> Ecken, <b>3</b> Seiten', 'Quadrat: <b>4</b> Ecken, <b>4</b> gleich lange Seiten', 'Rechteck: <b>4</b> Ecken, <b>4</b> Seiten', 'Kreis: <b>keine</b> Ecke'],
      },
      {
        title: 'Der Würfel',
        text: '<p>Ein <b>Körper</b> ist nicht flach. Du kannst ihn von allen Seiten anfassen.</p><p>Der <b>Würfel</b> hat <b>Ecken</b>, <b>Kanten</b> und <b>Flächen</b>. Eine Kante ist dort, wo sich zwei Flächen treffen.</p>',
        scene: wuerfel, view: solidView,
        calc: ['Ecken: 4 unten + 4 oben = <b>8</b>', 'Kanten: 4 + 4 + 4 = <b>12</b>', 'Flächen: <b>6</b>', 'Alle Flächen sind gleich große <b>Quadrate</b>.'],
      },
      {
        title: 'Der Quader',
        text: '<p>Der <b>Quader</b> sieht aus wie ein Schuhkarton. Er ist mit dem Würfel verwandt.</p><p>Flächen, die sich <b>gegenüber</b> liegen, sind gleich groß.</p>',
        fact: 'Auch der Würfel ist ein Quader. Bei ihm sind alle Kanten gleich lang.',
        scene: quader, view: solidView,
        calc: ['<b>8</b> Ecken', '<b>12</b> Kanten', '<b>6</b> Flächen: lauter Rechtecke', 'Je <b>2</b> gegenüber sind gleich groß.'],
      },
      {
        title: 'Kugel und Zylinder',
        text: '<p>Die <b>Kugel</b> ist überall rund. Sie rollt in jede Richtung.</p><p>Der <b>Zylinder</b> sieht aus wie eine Dose. Er hat oben und unten einen <b>Kreis</b>.</p>',
        scene: rund, view: { radius: 2.5, pitch: 0.3 },
        calc: ['Kugel: <b>keine</b> Ecke, <b>keine</b> Kante', 'Zylinder: <b>2</b> flache Kreise', 'dazu <b>1</b> gebogene Fläche', 'Zylinder: <b>2</b> Kanten, keine Ecke'],
      },
      {
        title: 'Kegel und Pyramide',
        text: '<p><b>Kegel</b> und <b>Pyramide</b> laufen oben spitz zu.</p><p>Der Kegel steht auf einem <b>Kreis</b>. Diese Pyramide steht auf einem <b>Quadrat</b>.</p>',
        scene: spitz, view: { radius: 2.55, pitch: 0.3 },
        calc: ['Kegel: <b>1</b> Spitze, <b>1</b> Kante, <b>2</b> Flächen', 'Pyramide: <b>5</b> Ecken', 'Pyramide: <b>8</b> Kanten', 'Pyramide: <b>5</b> Flächen (1 Quadrat, 4 Dreiecke)'],
      },
      {
        title: 'Formen im Alltag',
        text: '<p>Körper findest du überall: Spielwürfel, Paket, Ball, Dose, Partyhut und die <b>Pyramiden</b> in Ägypten.</p><p>Schau dich um! Was sieht bei dir aus wie ein Quader?</p>',
        fact: 'Flache Formen findest du auch: Ein Fenster ist oft ein Rechteck. Ein Teller sieht von oben wie ein Kreis aus.',
        scene: alltag, view: { radius: 2.4, pitch: 0.08, target: [0, -0.1, 0] },
      },
      {
        title: 'Spiegeln',
        text: '<p>Klappe eine Hälfte an der <b>Spiegelachse</b> um. Passen beide Hälften genau aufeinander, ist die Figur <b>achsensymmetrisch</b>.</p><p>Bei diesem Schmetterling klappt das!</p>',
        fact: 'Ein Rechteck (kein Quadrat) hat 2 Spiegelachsen, ein Quadrat sogar 4. Beim Kreis sind es unendlich viele.',
        scene: spiegeln, view: { radius: 2.4, pitch: 0.1, target: [0, -0.1, 0] },
      },
    ],
  });
})(window.WW);
