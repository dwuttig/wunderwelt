/* Wunderwelt – Bausteine für Mathematik: Zählkugeln, Teller, Zahlenstrahl.
   Positive Zahlen leuchten warm (Bernstein), negative kühl (Eisblau). */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, V, clamp, smooth, mix } = WW;
  const { skin, solid, once, beam } = models;

  const TONES = {
    amber: ['#ffb04e', '#fff0c8'],
    coral: ['#f0766a', '#ffd0c0'],
    ice: ['#58b8e0', '#dcf6ff'],
    green: ['#7ccc5c', '#e8ffc8'],
  };
  const toneMat = (tone) => once('tone-' + tone, () => skin(TONES[tone][0], TONES[tone][1], 0.78, { emissive: 0.18, rimAlpha: 0.2, noise: 0.15 }));

  /* Zählkugel */
  function bead(scene, tone = 'amber', size = 0.22) {
    if (scene.flat) return scene.add(WW.flat.bead(tone, size));
    const g = scene.add(node({ scale: size }));
    const ball = g.add(node({ geo: once('ball24', () => geo.sphere(1, 24)), mat: toneMat(tone) }));
    g.tone = (name) => { ball.mat = toneMat(name); };
    return g;
  }

  /* Bewegung von a nach b zwischen den Zeiten t0 und t1, mit kleinem Bogen */
  function fly(a, b, t, t0, t1, arc = 0.4) {
    const p = smooth(t0, t1, t);
    const q = V.lerp(a, b, p);
    q[1] += Math.sin(p * Math.PI) * arc;
    return q;
  }

  /* Flacher Teller (für Gruppen) */
  function plate(scene, pos, radius = 0.8) {
    if (scene.flat) {
      const F = WW.flat;
      const g = scene.add(F.group({ pos, scale: radius, order: -1 }));
      g.add(F.disc({ r: 0.95, color: '#a9d6e6', flat: true, glow: 0 }));
      g.children[0].alpha = 0.22;
      g.add(F.ring({ r: 1, w: 0.05, color: '#e8b078', glow: 0.3 }));
      return g;
    }
    const g = scene.add(node({ pos, scale: radius }));
    g.add(node({ geo: once('plate', () => geo.lathe([[0.001, -0.05], [0.9, -0.05], [1, 0.03], [0.001, 0.03]], 48)), mat: skin('#a9d6e6', '#ffffff', 0.16, { noise: 0 }), rot: [Math.PI / 2, 0, 0], order: -0.5 }));
    g.add(node({ geo: once('plateRim', () => geo.torus(1, 0.03)), mat: solid('#e8b078', '#ffe8c8', { emissive: 0.3 }), rot: [Math.PI / 2, 0, 0] }));
    return g;
  }

  /* Zahlen-Schild ohne Zeiger. cls: 'cold', 'big' */
  function number(scene, text, pos, cls = '') {
    const l = scene.label(String(text).replace('-', '−'), pos);
    l.el.classList.add('num', ...cls.split(' ').filter(Boolean));
    return l;
  }

  /* Zahlenstrahl von..bis. x(n) liefert die Position einer Zahl. */
  function numberLine(scene, from, to, { y = 0, spacing = 0.62, every = 1 } = {}) {
    const mid = (from + to) / 2;
    const x = (n) => (n - mid) * spacing;
    const line = (a, b, color) => {
      if (scene.flat) { scene.add(WW.flat.line([x(a), y, 0], [x(b), y, 0], { color, w: 0.05, glow: 0.3, order: -1 })); return; }
      const l = scene.add(beam(color, 0.035));
      l.set([x(a), y, 0], [x(b), y, 0]);
      l.children[1].visible = false;
    };
    if (from < 0) line(from - 0.5, Math.min(0, to), '#58b8e0');
    if (to > 0) line(Math.max(0, from), to + 0.5, '#ffb04e');
    for (let n = from; n <= to; n++) {
      const tick = bead(scene, n < 0 ? 'ice' : n > 0 ? 'amber' : 'coral', n === 0 ? 0.13 : 0.08);
      tick.pos = [x(n), y, 0];
      if (n % every === 0) number(scene, n, [x(n), y - 0.38, 0], n < 0 ? 'cold' : '');
    }
    return x;
  }

  /* Sprungbogen von Position xa nach xb */
  function hop(scene, xa, xb, y, height = 0.55, color = '#fff0c8') {
    if (scene.flat) {
      const pts = Array.from({ length: 13 }, (_, i) => { const p = i / 12; return [mix(xa, xb, p), y + Math.sin(p * Math.PI) * height]; });
      return scene.add(WW.flat.poly(pts, { stroke: color, w: 0.045, glow: 0.3 }));
    }
    const key = ['hop', xa, xb, y, height].join();
    const arc = once(key, () => geo.tube(Array.from({ length: 13 }, (_, i) => {
      const p = i / 12;
      return [mix(xa, xb, p), y + Math.sin(p * Math.PI) * height, 0];
    }), 0.028, 40, 8));
    return scene.add(node({ geo: arc, mat: solid(color, '#ffffff', { emissive: 0.35 }) }));
  }

  /* Figur, die auf dem Zahlenstrahl Schritt für Schritt springt.
     start, Anzahl Schritte (negativ = nach links); liefert update(t, t0, dauer) */
  function jumper(scene, x, start, steps, y = 0) {
    const dir = Math.sign(steps);
    const arcs = Array.from({ length: Math.abs(steps) }, (_, i) => hop(scene, x(start + dir * i), x(start + dir * (i + 1)), y, 0.55, dir > 0 ? '#ffd08a' : '#9fdcff'));
    const me = bead(scene, 'coral', 0.19);
    const glow = scene.add(scene.flat ? WW.flat.cloud(1) : cloud(1));
    return (t, t0 = 1, each = 0.9) => {
      const done = clamp((t - t0) / each, 0, Math.abs(steps));
      const i = Math.min(Math.abs(steps) - 1, Math.floor(done)), f = smooth(0, 1, done - i);
      const px = mix(x(start + dir * i), x(start + dir * (i + 1)), f);
      me.pos = [px, y + 0.22 + Math.sin(f * Math.PI) * 0.55, 0];
      arcs.forEach((a, k) => { a.visible = done > k + 0.85; });
      glow.set(0, me.pos, 0.9, '#ffb08a', 0.55);
      return Math.floor(done + 0.05);   /* Anzahl der fertigen Sprünge */
    };
  }

  const sparkle = (scene, seed = 301) => scene.flat ? scene.add(WW.flat.sparkles({ seed })) : scene.add(bubbles({ count: 18, inner: 4.2, outer: 7, size: 0.17, color: '#ffe8c0', seed, alpha: 0.55 }));

  /* Wie viele Zeitpunkte sind schon erreicht? (für scene.calc) */
  const reached = (t, times) => times.filter((s) => t >= s).length;

  /* Rechenzeichen aus Kugeln, für die Kacheln */
  function sign(points, tone = 'amber') {
    return (scene) => {
      const g = scene.add(node());
      const proxy = { add: (n) => g.add(n) };
      points.forEach((p) => { bead(proxy, tone, 0.27).pos = [p[0], p[1], 0]; });
      scene.add(bubbles({ count: 22, inner: 2.2, outer: 4.5, size: 0.2, color: '#ffe8c0', seed: 303 }));
      return (t) => { g.rot[1] = Math.sin(t * 0.5) * 0.5; };
    };
  }

  models.math = { bead, fly, plate, number, numberLine, hop, jumper, sparkle, reached, sign, toneMat };
})(window.WW);
