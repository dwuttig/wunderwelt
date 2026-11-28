/* Thema: Biologie › Der menschliche Körper
   Hier liegt auch das Herz-Modell (Titelbild und Unterthema "Herz und Blut"). */
(function (WW) {
  'use strict';
  const { models, geo, node, bubbles, V } = WW;
  const { skin, solid, once, merge } = models;

  const bump = (x, a, b) => (x > a && x < b ? Math.sin(Math.PI * (x - a) / (b - a)) : 0);

  /* Ein Herzschlag, phase 0..1: erst die Vorhöfe (a), dann die Kammern (v) */
  models.bioBeat = (phase) => {
    const p = ((phase % 1) + 1) % 1;
    return { a: bump(p, 0, 0.28), v: bump(p, 0.22, 0.65) };
  };

  /* Herzform mit Spitze nach unten rechts (vom Betrachter aus) */
  const TIP = V.norm([0.45, -1, 0.1]);
  const shape = (d) => {
    const near = (a, s) => Math.exp(-Math.pow(V.len(V.sub(d, a)), 2) * s);
    return 1 + 0.42 * near(TIP, 4) - 0.12 * near([0, 1, 0], 5) - 0.08 * near(V.norm([-0.8, -0.6, 0]), 3);
  };
  const SIZE = [1.12, 1.18, 0.82];
  const onSurface = (x, y) => {
    const d = V.norm([x, y, 0.75]);
    const r = shape(d) * 1.015;
    return d.map((c, i) => c * r * SIZE[i]);
  };

  /* Herz, Radius ca. 1.3, Gefäße bis ca. 1.95.
     open: true zeigt die vier Räume. beat(a, v) lässt es schlagen.
     Blau = sauerstoffarmes Blut (nur Zeichenfarbe), rot = sauerstoffreich. */
  models.bioHeart = (o = {}) => {
    const g = node(o);
    const body = g.add(node());
    const outer = once('bio-heart', () => geo.sphere(1, 40, shape));
    body.add(node({
      geo: outer, scale: SIZE, order: o.open ? 0.8 : 0,
      mat: o.open
        ? skin('#c8505a', '#ffb0a0', 0.05, { rimAlpha: 0.4 })
        : skin('#b92f3c', '#ff9c88', 0.86, { rimAlpha: 0.2, emissive: 0.04, noise: 0.4, noiseScale: 5, spec: 0.25 }),
    }));

    const red = solid('#d63a42', '#ffb4a0', { emissive: 0.1 });
    const blue = solid('#4a66b8', '#a8c4ff', { emissive: 0.12 });
    const vessel = (parent, key, points, radius, m) => parent.add(node({ geo: once('bio-vessel-' + key, () => geo.tube(points, radius, 48, 12)), mat: m }));
    const glass = (m) => (o.open ? { ...m, opacity: 0.42, rimAlpha: 0.45 } : m);

    if (o.vessels !== false) {
      vessel(g, 'cavaTop', [[-0.78, 1.85, -0.1], [-0.76, 1.25, -0.08], [-0.62, 0.7, -0.05]], 0.17, glass(blue));
      vessel(g, 'cavaLow', [[-1.05, -1.45, -0.35], [-1.02, -0.6, -0.35], [-0.72, 0.25, -0.15]], 0.15, glass(blue));
      vessel(g, 'lungArtery', [[-0.25, 0.35, 0.35], [-0.02, 0.85, 0.5], [0.2, 1.25, 0.3], [0.85, 1.38, 0.05]], 0.17, glass(blue));
      vessel(g, 'lungArtery2', [[0.1, 1.15, 0.38], [-0.35, 1.42, 0.0], [-1.2, 1.28, -0.45]], 0.12, glass(blue));
      vessel(g, 'aorta', [[0.22, 0.35, -0.25], [-0.06, 1.05, -0.2], [0.08, 1.7, -0.25], [0.6, 1.82, -0.4], [0.95, 1.35, -0.65], [0.95, 0.4, -0.8]], 0.19, glass(red));
      vessel(g, 'lungVein1', [[1.8, 0.9, -0.15], [1.25, 0.72, -0.1], [0.75, 0.55, -0.05]], 0.11, glass(red));
      vessel(g, 'lungVein2', [[1.75, 0.25, -0.2], [1.2, 0.4, -0.15], [0.72, 0.45, -0.1]], 0.11, glass(red));
    }

    const rooms = [];
    if (o.open) {
      const ball = once('bio-room', () => geo.sphere(1, 28));
      [
        ['ra', [-0.56, 0.45, 0], [0.47, 0.4, 0.4], 0, '#5a72c8', '#b8ccff'],
        ['la', [0.55, 0.5, -0.05], [0.44, 0.37, 0.38], 0, '#d84450', '#ffb8a8'],
        ['rv', [-0.34, -0.42, 0.05], [0.42, 0.6, 0.42], 0.42, '#5a72c8', '#b8ccff'],
        ['lv', [0.5, -0.42, 0], [0.44, 0.68, 0.44], 0.34, '#d84450', '#ffb8a8'],
      ].forEach(([name, pos, scale, tilt, color, rim]) => {
        const n = body.add(node({ geo: ball, pos, scale, rot: [0, 0, tilt], mat: skin(color, rim, 0.34, { emissive: 0.12, rimAlpha: 0.5 }), order: 0.3 }));
        n.base = scale;
        g[name] = n;
        rooms.push(n);
      });
    } else {
      /* Herzkranzgefäße außen auf dem Muskel */
      const lines = once('bio-coronary', () => merge([
        [[0.05, 0.75], [0.12, 0.3], [0.05, -0.15], [0.3, -0.55], [0.45, -0.95]],
        [[0.12, 0.3], [0.42, 0.1], [0.65, -0.15]],
        [[0.05, -0.15], [-0.3, -0.35], [-0.45, -0.7]],
        [[0.05, 0.6], [-0.4, 0.45], [-0.75, 0.15], [-0.8, -0.2]],
      ].map((line) => ({ g: geo.tube(line.map(([x, y]) => onSurface(x, y)), 0.035, 40, 8), m: WW.M.identity() }))));
      body.add(node({ geo: lines, mat: solid('#e8786c', '#ffd0b8', { emissive: 0.18 }) }));
    }

    g.beat = (a, v) => {
      if (!o.open) { body.setScale([1 - 0.09 * v, 1 - 0.05 * v + 0.025 * a, 1 - 0.09 * v]); return; }
      body.setScale(1 - 0.025 * v);
      rooms.forEach((n, i) => {
        const s = 1 - 0.22 * (i < 2 ? a : v);
        n.setScale(n.base.map((x) => x * s));
      });
    };
    return g;
  };

  WW.addTopic({
    section: 'biologie',
    id: 'koerper',
    title: 'Der menschliche Körper',
    summary: 'Was passiert in dir drin?',
    theme: 'koerper',
    view: { radius: 1.75 },
    art: (scene) => {
      const heart = scene.add(models.bioHeart({ pos: [0, -0.2, 0], scale: 0.88 }));
      scene.add(bubbles({ count: 28, inner: 2.2, outer: 4.5, size: 0.22, seed: 201 }));
      return (t) => {
        const b = models.bioBeat(t / 0.8);
        heart.beat(b.a, b.v);
        heart.rot[1] = Math.sin(t * 0.3) * 0.45;
      };
    },
  });
})(window.WW);
