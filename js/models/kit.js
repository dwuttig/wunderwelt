/* Wunderwelt – Baukasten für Themen: kurze Helfer für häufige Formen.
   "parent" ist immer die Szene oder ein Knoten (beide haben add). */
(function (WW) {
  'use strict';
  const { geo, node, mat, cloud, V, clamp, models } = WW;
  const { skin, solid, once, earth } = models;

  const white = '#ffffff';
  /* style: 'solid' (leuchtend deckend), 'glass' (durchscheinend), 'ghost' (kaum sichtbar),
     'matte' (ohne Leuchten), 'flat' (ohne Schattierung, z. B. Pfeile, Lichtlinien) */
  function paint(color, style = 'solid') {
    return once(['kit', color, style].join(), () => ({
      solid: () => solid(color, white, { emissive: 0.12, rim: '#6a5a50' }),
      glass: () => skin(color, white, 0.35, { emissive: 0.08, rimAlpha: 0.4 }),
      ghost: () => skin(color, white, 0.1, { rimAlpha: 0.45, noise: 0 }),
      matte: () => mat({ color, rim: '#303030', noise: 0.2, spec: 0.15 }),
      flat: () => mat({ color, flat: true }),
    })[style]());
  }

  /* Eigenes Material, wenn eine Szene Farbe oder Helligkeit ändern will */
  const own = (color, style) => ({ ...paint(color, style) });

  const triple = (s) => Array.isArray(s) ? s : [s, s, s];
  const place = (parent, geometry, color, pos, style, o = {}) => parent.add(node({
    geo: geometry, mat: typeof color === 'string' ? paint(color, style) : color, pos, order: style === 'glass' || style === 'ghost' ? 0.3 : 0, ...o,
  }));

  /* color darf auch ein fertiges Material sein */
  const ball = (parent, color, pos = [0, 0, 0], size = 1, style) =>
    place(parent, once('kit-ball', () => geo.sphere(1, 32)), color, pos, style, { scale: triple(size) });

  /* Quader mit Maßen [b, h, t]; round 0.08 = fast eckig, 0.4 = sehr rund */
  const box = (parent, size, color, pos = [0, 0, 0], style, round = 0.15) =>
    place(parent, once('kit-box' + size.join() + round, () => geo.roundedBox(...size, round)), color, pos, style);

  /* Rotationskörper; profile = [[radius, höhe], ...] */
  const lathe = (parent, profile, color, pos = [0, 0, 0], style, segments = 40) =>
    place(parent, once('kit-lathe' + JSON.stringify(profile), () => geo.lathe(profile, segments)), color, pos, style);

  /* Schlauch durch Punkte */
  const tube = (parent, points, radius, color, style, o) =>
    place(parent, once('kit-tube' + JSON.stringify(points) + radius, () => geo.tube(points, radius, Math.max(24, points.length * 14), 10)), color, [0, 0, 0], style, o);

  /* Gerader Stab von a nach b. set(a, b) ändert ihn. */
  function rod(parent, a, b, radius, color, style) {
    const shape = once('kit-rod', () => geo.lathe([[0.001, 0], [1, 0], [1, 1], [0.001, 1]], 14));
    const n = place(parent, shape, color, a.slice(), style);
    n.set = (from, to, r = radius) => {
      const d = V.sub(to, from), len = V.len(d);
      n.visible = len > 0.001;
      n.pos = from.slice();
      n.basis = WW.M.alignY(len ? d : [0, 1, 0]);
      n.scale = [r, Math.max(0.001, len), r];
    };
    n.set(a, b);
    return n;
  }

  /* Pfeil von a nach b. set(a, b) ändert ihn. */
  function arrow(parent, a, b, color = '#ffd27a', radius = 0.05) {
    const g = parent.add(node());
    const shaft = rod(g, a, b, radius, color, 'flat');
    const head = place(g, once('kit-head', () => geo.lathe([[0.001, 0], [1, 0], [0.001, 2]], 18)), color, [0, 0, 0], 'flat');
    g.set = (from, to) => {
      const d = V.sub(to, from), len = V.len(d), h = Math.min(len, radius * 6);
      g.visible = len > 0.02;
      const neck = V.sub(to, V.mul(V.norm(d), h));
      shaft.set(from, neck);
      head.pos = neck;
      head.basis = WW.M.alignY(len ? d : [0, 1, 0]);
      head.scale = [radius * 2.8, h / 2, radius * 2.8];
    };
    g.set(a, b);
    return g;
  }

  /* Punkt auf einer Kurve durch die Punktliste, t = 0..1 */
  function along(p, t) {
    const n = p.length - 1;
    const i = Math.min(n - 1, Math.floor(clamp(t) * n)), f = clamp(t) * n - i;
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
  }

  /* Leuchtpunkte, die entlang eines Weges strömen: update(t, stärke) */
  function flow(parent, points, { count = 20, size = 0.18, color = '#ffe9a8', kind = 'bubble', speed = 0.15, spread = 0 } = {}) {
    const c = parent.add(cloud(count));
    const r = WW.random(count + points.length);
    const jitter = Array.from({ length: count }, () => [(r() - 0.5) * spread, (r() - 0.5) * spread, (r() - 0.5) * spread]);
    const update = (t, strength = 1) => {
      for (let i = 0; i < count; i++) {
        const f = (((i / count + t * speed) % 1) + 1) % 1;
        c.set(i, V.add(along(points, f), jitter[i]), size, color, Math.min(1, Math.sin(f * Math.PI) * 4) * strength, kind);
      }
    };
    update(0);
    update.node = c;
    return update;
  }

  /* Einzelner weicher Lichtschein: set(position, größe, deckkraft) */
  function glow(parent, color = '#ffd27a', pos = [0, 0, 0], size = 1, alpha = 0.6) {
    const c = parent.add(cloud(1));
    c.set2 = (p, s, a) => c.set(0, p, s, color, a);
    c.set2(pos, size, alpha);
    return c;
  }

  /* Freundliche Figur (Höhe ca. 2.5, Mitte bei y = 0) */
  function child(parent, pos = [0, 0, 0], scale = 1, color = '#f0a870', style = 'glass') {
    const g = parent.add(node({ pos, scale }));
    const m = own(color, style);
    ball(g, m, [0, 0.65, 0], 0.55);
    lathe(g, [[0.001, -0.95], [0.52, -0.9], [0.45, -0.3], [0.3, 0.1], [0.001, 0.18]], m);
    for (const s of [-1, 1]) {
      tube(g, [[s * 0.22, -0.85, 0], [s * 0.25, -1.3, 0], [s * 0.28, -1.7, 0.05]], 0.13, m);
      tube(g, [[s * 0.28, -0.05, 0], [s * 0.6, -0.35, 0.1], [s * 0.72, -0.75, 0.15]], 0.1, m);
      ball(g, '#2a1c18', [-0.18 + s * 0.13, 0.72, 0.51], 0.055, 'matte');
    }
    tube(g, [[-0.36, 0.52, 0.47], [-0.18, 0.42, 0.55], [0, 0.52, 0.5]], 0.028, '#8a3a30', 'matte');
    g.body = m;
    return g;
  }

  /* Deko-Blasen: passen sich automatisch der Welt an */
  const decor = (scene, seed = 5, o = {}) => scene.add(WW.bubbles({ count: 18, inner: 4.2, outer: 7, size: 0.18, seed, alpha: 0.6, ...o }));

  /* Erde, von vorne beleuchtet (Kachelbild) */
  models.globe = (o = {}) => {
    const g = node(o);
    g.add(earth({ scale: 1.25, sunDir: [-0.45, 0.45, 0.75] }));
    return g;
  };

  WW.kit = { paint, own, ball, box, lathe, tube, rod, arrow, along, flow, glow, child, decor };
})(window.WW);
