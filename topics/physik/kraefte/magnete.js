/* Unterthema: Physik › Kräfte › Magnete */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, mat, geo, smooth, mix, clamp, random } = WW;
  const { skin, solid, once } = models;
  const { ball, box, lathe, tube, rod, arrow, decor } = kit;

  const NORTH = '#d03a32';
  const SOUTH = '#2f9450';
  const STEEL = '#b4c2ce';

  /* ---------- Modelle ---------- */
  /* Buchstabe N oder S aus Strichen */
  function letter(parent, which, pos, s = 0.2) {
    const g = parent.add(node({ pos }));
    const lines = which === 'N'
      ? [[-0.6, -1], [-0.6, 1], [0.6, -1], [0.6, 1]]
      : [[0.6, 0.65], [0.3, 1], [-0.3, 1], [-0.6, 0.6], [-0.35, 0.15], [0.35, -0.15], [0.6, -0.6], [0.3, -1], [-0.3, -1], [-0.6, -0.65]];
    lines.slice(1).forEach((b, i) => {
      const a = lines[i];
      rod(g, [a[0] * s, a[1] * s, 0], [b[0] * s, b[1] * s, 0], s * 0.17, '#fff6e0', 'flat');
    });
    return g;
  }

  /* Stabmagnet entlang x. north = +1: Nordpol rechts, -1: links */
  function bar(parent, pos, { length = 2.2, height = 0.55, north = 1, letters = true } = {}) {
    const g = parent.add(node({ pos }));
    for (const s of [-1, 1]) {
      const isNorth = s === north;
      box(g, [length / 2, height, height * 0.8], isNorth ? NORTH : SOUTH, [s * length / 4, 0, 0], 'solid', 0.08);
      if (letters) letter(g, isNorth ? 'N' : 'S', [s * length * 0.3, 0, height * 0.43], height * 0.28);
    }
    return g;
  }

  /* Hufeisenmagnet, Öffnung nach unten, Enden bei y = -0.68 */
  function horseshoe(parent, pos, scale = 1) {
    const g = parent.add(node({ pos, scale }));
    for (const s of [-1, 1]) {
      const arc = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI / 2 - s * (i / 8) * (Math.PI / 2);
        return [Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0];
      });
      tube(g, [...arc, [s * 0.45, -0.2, 0], [s * 0.45, -0.45, 0]], 0.16, s < 0 ? NORTH : SOUTH);
      rod(g, [s * 0.45, -0.45, 0], [s * 0.45, -0.68, 0], 0.16, STEEL);
    }
    return g;
  }

  /* Büroklammer */
  function clip(parent, scale = 1) {
    const g = parent.add(node({ scale }));
    tube(g, [[0.1, 0.12, 0], [0.1, -0.2, 0], [0, -0.28, 0], [-0.1, -0.2, 0], [-0.1, 0.24, 0], [0.02, 0.34, 0], [0.16, 0.24, 0], [0.16, -0.26, 0]], 0.028, '#c4d4e0');
    return g;
  }

  /* ---------- 1. Was zieht ein Magnet an? ---------- */
  function anziehen(scene) {
    /* h = halbe Höhe des Gegenstands */
    const things = [
      { name: 'Eisen', yes: true, at: [-1.85, 0.15], h: 0.14, make: (g) => {
        rod(g, [-0.45, 0, 0], [0.35, 0, 0], 0.07, '#7e8e9e');
        rod(g, [-0.52, 0, 0], [-0.43, 0, 0], 0.17, '#7e8e9e');
        const tip = g.add(node({ pos: [0.34, 0, 0], dir: [1, 0, 0] }));
        lathe(tip, [[0.001, 0], [0.07, 0.01], [0.001, 0.18]], '#7e8e9e');
      } },
      { name: 'Holz', yes: false, at: [0, 0.15], h: 0.25, make: (g) => {
        box(g, [0.75, 0.5, 0.5], '#a8733c', [0, 0, 0], 'matte', 0.15);
        for (const y of [-0.12, 0.08]) rod(g, [-0.3, y, 0.27], [0.3, y + 0.04, 0.27], 0.012, '#6e4522', 'flat');
      } },
      { name: 'Plastik', yes: false, at: [1.85, 0.15], h: 0.23, make: (g) => {
        box(g, [0.75, 0.28, 0.45], '#8a50c0', [0, -0.07, 0], 'solid', 0.1);
        for (const x of [-0.19, 0.19]) lathe(g, [[0.001, 0], [0.13, 0], [0.13, 0.15], [0.001, 0.16]], '#8a50c0', [x, 0.07, 0]);
      } },
      { name: 'Nickel', yes: true, at: [-1.85, -1.65], h: 0.15, make: (g) => {
        ball(g, '#9ea084', [0, 0, 0], [0.38, 0.15, 0.32]);
      } },
      { name: 'Kupfer', yes: false, at: [0, -1.65], h: 0.22, make: (g) => {
        tube(g, Array.from({ length: 41 }, (_, i) => [-0.42 + i * 0.021, Math.sin(i * 0.95) * 0.17, Math.cos(i * 0.95) * 0.17]), 0.045, '#d8703a');
      } },
      { name: 'Aluminium', yes: false, at: [1.85, -1.65], h: 0.32, make: (g) => {
        lathe(g, [[0.001, -0.32], [0.24, -0.32], [0.28, -0.26], [0.28, 0.24], [0.22, 0.31], [0.001, 0.29]], '#a8b8c4');
      } },
    ].map((it) => {
      const g = scene.add(node({ pos: [it.at[0], it.at[1], 0] }));
      it.make(g);
      box(scene, [1.15, 0.07, 0.8], '#3a5a7a', [it.at[0], it.at[1] - it.h - 0.07, 0], 'matte', 0.2);
      scene.label(it.name, [it.at[0], it.at[1] - it.h - 0.56, 0.3]);
      return { ...it, g };
    });
    const m = horseshoe(scene, [0, 2, 0], 0.85);
    decor(scene, 41);
    const result = scene.label('Haftet!', m, [0.75, 0.1, 0]);
    const park = (it) => [it.at[0], it.at[1] + 1.35, 0];
    return (t) => {
      const q = t % 18, k = Math.floor(q / 3), s = q % 3;
      const it = things[k], prev = things[(k + 5) % 6];
      /* hinfahren, absenken, hochheben, wieder absetzen */
      const go = smooth(0, 0.7, s);
      const from = park(prev), to = park(it);
      const x = mix(from[0], to[0], go);
      const dip = smooth(0.7, 1.2, s) * (1 - smooth(1.45, 1.9, s)) + smooth(2.3, 2.65, s) * (1 - smooth(2.7, 3, s));
      const y = mix(from[1], to[1], go) + Math.sin(go * Math.PI) * 0.15 - dip * 0.42;
      m.pos = [x, y, 0];
      things.forEach((o) => { o.g.pos = [o.at[0], o.at[1], 0]; });
      if (it.yes) {
        /* springt an die Magnetenden und wandert mit */
        const grab = smooth(1.0, 1.2, s) * (1 - smooth(2.5, 2.65, s));
        it.g.pos = [it.at[0], mix(it.at[1], y - 0.58 - it.h, grab), 0];
      }
      result.visible = s > 1.4 && s < 2.35;
      result.setText(it.yes ? 'Haftet!' : 'Nichts passiert');
    };
  }

  /* ---------- 2. Nordpol und Südpol ---------- */
  function pole(scene) {
    const m = bar(scene, [0, 0.35, 0], { length: 3.4, height: 0.75 });
    const r = random(52);
    const clips = Array.from({ length: 16 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2);
      const below = k < 6;
      const x = side * (1.7 - (k % 4) * 0.22 + (k > 3 ? 0.08 : 0));
      const end = below ? [x, -0.28 - (k > 3 ? 0.44 : 0), 0.15 + r() * 0.2] : [side * 1.98, 0.55 - (k - 6) * 0.42, 0.2];
      const start = [(r() - 0.5) * 4.4, -1.75 - r() * 0.2, (r() - 0.5) * 0.8];
      const g = clip(scene, 0.95);
      return { g, start, end, turn: (r() - 0.5) * 4, tilt: below ? (r() - 0.5) * 0.35 : side * 1.35, delay: 0.8 + r() * 1.6 };
    });
    /* zwei Klammern bleiben unter der Mitte liegen */
    [-0.25, 0.35].forEach((x) => { const g = clip(scene, 0.95); g.pos = [x, -1.88, 0.2]; g.rot = [0, 0, 1.4 + x * 0.4]; });
    box(scene, [5.0, 0.1, 1.2], '#3a5a7a', [0, -2.15, 0], 'matte', 0.15);
    decor(scene, 42);
    scene.label('Südpol', m, [-1.2, 0.45, 0.2]);
    scene.label('Nordpol', m, [1.2, 0.45, 0.2]);
    const weak = scene.label('Mitte: kaum Kraft', [0, -1.7, 0.4]);
    return (t) => {
      const q = t % 10;
      clips.forEach((c) => {
        const up = smooth(c.delay, c.delay + 0.7, q) * (1 - smooth(9, 9.8, q));
        const p = up * up;
        c.g.pos = [mix(c.start[0], c.end[0], p), mix(c.start[1], c.end[1], p), mix(c.start[2], c.end[2], p)];
        c.g.rot = [0, 0, mix(c.turn, c.tilt, up)];
      });
      weak.visible = q > 3.5 && q < 9;
    };
  }

  /* ---------- 3. Anziehen und abstoßen ---------- */
  function paare(scene) {
    /* oben: Nordpol (links) trifft Südpol (rechts) */
    const top = [bar(scene, [-1.7, 1.05, 0], { length: 1.7, height: 0.5, north: 1 }), bar(scene, [1.7, 1.05, 0], { length: 1.7, height: 0.5, north: 1 })];
    /* unten: zwei Nordpole stehen sich gegenüber */
    const bottom = [bar(scene, [-1.5, -1.15, 0], { length: 1.7, height: 0.5, north: 1 }), bar(scene, [1.5, -1.15, 0], { length: 1.7, height: 0.5, north: -1 })];
    const pull = [-1, 1].map(() => arrow(scene, [0, 0, 0], [1, 0, 0], '#7ae890', 0.055));
    const push = [-1, 1].map(() => arrow(scene, [0, 0, 0], [1, 0, 0], '#ffa050', 0.055));
    const snap = scene.add(cloud(1));
    const field = scene.add(cloud(5));
    decor(scene, 43);
    const a = scene.label('N und S ziehen sich an', [0, 0.1, 0.3]);
    const b = scene.label('N und N stoßen sich ab', [0, -2.15, 0.3]);
    return (t) => {
      const q = t % 8;
      const back = 1 - smooth(7, 7.9, q);
      const join = Math.pow(clamp((q - 1) / 2.2), 2.5) * back;
      const x = mix(1.7, 0.86, join);
      top[0].pos = [-x, 1.05, 0];
      top[1].pos = [x, 1.05, 0];
      /* unten erst zusammenschieben, dann schnellen sie auseinander */
      const near = smooth(2.2, 3.8, q);
      const apart = (1 - Math.pow(1 - clamp((q - 3.8) / 1.8), 2.5));
      const y = mix(mix(mix(1.5, 1.0, near), 1.72, apart), 1.5, 1 - back);
      bottom[0].pos = [-y, -1.15, 0];
      bottom[1].pos = [y, -1.15, 0];
      pull.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.set([s * (x + 0.45), 1.65, 0], [s * (x - 0.4), 1.65, 0]);
        p.visible = q > 1 && q < 3.2;
      });
      push.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.set([s * (y - 0.6), -0.6, 0], [s * (y + 0.3), -0.6, 0]);
        p.visible = q > 3 && q < 6.2;
      });
      snap.set(0, [0, 1.05, 0.4], 1.4, '#d8ffd0', smooth(3.1, 3.25, q) * (1 - smooth(3.3, 4, q)) * 0.7);
      for (let i = 0; i < 5; i++) field.set(i, [Math.sin(t * 6 + i) * 0.04, -1.45 + i * 0.15, 0.3], 0.45, '#ffa050', 0.45 * near * (1 - apart));
      a.visible = q > 3;
      b.visible = q > 4.5;
    };
  }

  /* ---------- 4. Das Magnetfeld ---------- */
  /* Richtung des Feldes zweier Pole: Nordpol bei x = 0.8, Südpol bei x = -0.8 */
  function fieldAt(x, y) {
    let bx = 0, by = 0;
    for (const s of [-1, 1]) {
      const dx = x - s * 0.8, d = Math.pow(dx * dx + y * y + 0.02, 1.5);
      bx += s * dx / d; by += s * y / d;
    }
    const l = Math.hypot(bx, by) || 1;
    return [bx / l, by / l];
  }
  /* Feldlinie, die am Nordpol beginnt */
  function fieldLine(angle) {
    let p = [0.8 + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25];
    const out = [[p[0], p[1], -0.1]];
    for (let i = 1; i <= 600; i++) {
      const b = fieldAt(p[0], p[1]);
      const m = fieldAt(p[0] + b[0] * 0.02, p[1] + b[1] * 0.02);
      p = [p[0] + m[0] * 0.04, p[1] + m[1] * 0.04];
      const done = Math.hypot(p[0] + 0.8, p[1]) < 0.25 || Math.abs(p[0]) > 2.5 || Math.abs(p[1]) > 2.1;
      if (i % 5 === 0 || done) out.push([p[0], p[1], -0.1]);
      if (done) break;
    }
    return out;
  }

  function magnetfeld(scene) {
    bar(scene, [0, 0, 0], { length: 2.1, height: 0.5 });
    const lineMat = mat({ color: '#6fc8f0', flat: true });
    const lines = [];
    for (const deg of [28, 62, 95, 128, 155]) {
      for (const s of [-1, 1]) {
        const pts = once('phy-fieldline' + deg * s, () => fieldLine(s * deg * Math.PI / 180));
        lines.push({ g: tube(scene, pts, 0.014, lineMat), pts });
      }
    }
    const r = random(53);
    const filings = [];
    for (let ix = 0; ix < 15; ix++) {
      for (let iy = 0; iy < 11; iy++) {
        const x = -2.45 + ix * 0.35 + (r() - 0.5) * 0.17, y = -1.8 + iy * 0.36 + (r() - 0.5) * 0.17;
        if (Math.abs(x) < 1.2 && Math.abs(y) < 0.42) continue;
        const b = fieldAt(x, y);
        filings.push({ x, y, a: Math.atan2(b[1], b[0]), start: r() * Math.PI * 2, delay: r() * 0.8, n: rod(scene, [x, y, 0], [x + 0.2, y, 0], 0.022, '#b4c2ce') });
      }
    }
    const dots = scene.add(cloud(lines.length));
    decor(scene, 44);
    const l1 = scene.label('Eisenspäne', [-1.7, 1.5, 0]);
    const l2 = scene.label('Feldlinien', [0, -1.35, 0]);
    return (t) => {
      const q = t % 11;
      const turn = 1 - smooth(10.2, 11, q);
      filings.forEach((f) => {
        const k = smooth(1.2 + f.delay, 3 + f.delay, q) * turn;
        /* Späne haben keine Spitze: nur bis zu einer halben Drehung */
        let d = f.a - f.start;
        d = Math.atan2(Math.sin(d * 2), Math.cos(d * 2)) / 2;
        const a = f.start + d * k, c = Math.cos(a) * 0.12, s = Math.sin(a) * 0.12;
        const hop = Math.sin(clamp((q - 1.2 - f.delay) / 1.8) * Math.PI * 4) * 0.02;
        f.n.set([f.x - c, f.y - s + hop, 0], [f.x + c, f.y + s + hop, 0]);
      });
      const show = smooth(4.5, 6, q) * turn;
      lines.forEach(({ g, pts }, i) => {
        g.alpha = show * 0.8;
        g.visible = show > 0.02;
        const f = (t * 0.22 + i * 0.17) % 1;
        const p = kit.along(pts, f);
        dots.set(i, [p[0], p[1], 0.05], 0.24, '#a8ecff', show * Math.sin(f * Math.PI), 'glow');
      });
      l1.visible = q > 3.5 && q < 10;
      l2.visible = show > 0.7;
    };
  }

  /* ---------- 5. Die Erde ist ein Magnet ---------- */
  function erdmagnet(scene) {
    const ex = -0.7, R = 1.15, tilt = 0.19;
    const turned = (x, y) => [ex + x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), 0];
    ball(scene, mat({ color: '#2f78b8', color2: '#5fa45c', blend: 2.4, rim: '#6ab8f0', opacity: 0.3, rimAlpha: 0.6, noise: 0.1, spec: 0.15 }), [ex, 0, 0], R, 'glass');
    /* gedachter Magnet im Inneren: sein Südpol zeigt nach Norden */
    const inner = scene.add(node({ pos: [ex, 0, 0], rot: [0, 0, tilt] }));
    const stick = inner.add(node({ rot: [0, 0, Math.PI / 2] }));
    bar(stick, [0, 0, 0], { length: 1.25, height: 0.27, north: -1, letters: false });
    letter(inner, 'S', [0, 0.4, 0.16], 0.09);
    letter(inner, 'N', [0, -0.4, 0.16], 0.09);
    /* Erdachse oben und unten */
    for (const s of [-1, 1]) rod(scene, [ex, s * R, 0], [ex, s * (R + 0.25), 0], 0.025, '#fff0c8', 'flat');
    const lines = [];
    for (const L of [1.6, 2.0]) {
      for (const s of [-1, 1]) {
        const from = Math.asin(Math.sqrt(0.7 / L));
        const pts = Array.from({ length: 31 }, (_, i) => {
          const th = Math.PI - from - (i / 30) * (Math.PI - 2 * from);
          const r = L * Math.pow(Math.sin(th), 2);
          return turned(s * r * Math.sin(th) * 0.92, r * Math.cos(th) * 1.5);
        });
        tube(scene, pts, 0.014, '#6fc8f0', 'flat');
        lines.push(pts);
      }
    }
    const dots = scene.add(cloud(lines.length * 2));
    /* Kompass */
    const cx = 1.9, cy = -0.55;
    const face = scene.add(node({ pos: [cx, cy, 0], rot: [Math.PI / 2, 0, 0] }));
    lathe(face, [[0.001, -0.12], [0.76, -0.12], [0.78, 0], [0.001, 0]], '#2c4660', [0, 0, 0], 'matte');
    face.add(node({ geo: once('phy-compass-ring', () => geo.torus(0.78, 0.07, 64, 10)), mat: solid('#c8944c', '#ffe8c0') }));
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      rod(scene, [cx + Math.sin(a) * 0.56, cy + Math.cos(a) * 0.56, 0.04], [cx + Math.sin(a) * 0.67, cy + Math.cos(a) * 0.67, 0.04], 0.018, '#e8f0f8', 'flat');
    }
    const needle = scene.add(node({ pos: [cx, cy, 0.16] }));
    for (const s of [1, -1]) {
      const half = needle.add(node({ dir: [0, s, 0] }));
      lathe(half, [[0.001, 0], [0.12, 0.02], [0.001, 0.56]], s > 0 ? NORTH : '#c4d0dc');
    }
    ball(needle, '#ffd27a', [0, 0, 0.08], 0.07);
    decor(scene, 45);
    scene.label('Norden', [ex, R + 0.28, 0]);
    scene.label('Süden', [ex, -R - 0.75, 0]);
    scene.label('Kompass', [cx, cy - 1.35, 0]);
    const n = scene.label('Zeigt nach Norden', [cx, cy + 0.9, 0.2]);
    return (t) => {
      const q = t % 10;
      /* Nadel wird angestoßen und pendelt sich ein */
      const s = Math.max(0, q - 1);
      needle.rot[2] = q < 1 ? 2.3 * smooth(0, 1, q) : 2.3 * Math.exp(-s * 0.75) * Math.cos(s * 4.2);
      lines.forEach((pts, i) => {
        for (let k = 0; k < 2; k++) {
          const f = (t * 0.16 + k * 0.5 + i * 0.13) % 1;
          const p = kit.along(pts, f);
          dots.set(i * 2 + k, [p[0], p[1], 0.05], 0.22, '#a8ecff', Math.sin(f * Math.PI) * 0.8, 'glow');
        }
      });
      n.visible = q > 5;
    };
  }

  /* ---------- 6. Vorsicht ---------- */
  function vorsicht(scene) {
    /* zwei Darmschlingen, jede mit einer kleinen Magnetkugel */
    const loops = [-1, 1].map((s) => {
      const g = scene.add(node());
      tube(g, [[s * 1.7, 1.0, 0], [s * 0.9, 0.65, 0], [s * 0.52, -0.2, 0], [s * 0.9, -1.05, 0], [s * 1.7, -1.4, 0]], 0.46,
        skin('#d87880', '#ffb8b0', 0.2, { rimAlpha: 0.5, noise: 0.3 }), 'glass', { order: 0.4 });
      return g;
    });
    const beads = [-1, 1].map((s) => {
      const g = scene.add(node());
      ball(g, solid('#8e9cac', '#e8f4ff', { spec: 0.8 }), [0, 0, 0], 0.27);
      letter(g, s < 0 ? 'N' : 'S', [0, 0, 0.3], 0.1);
      return g;
    });
    const hurt = scene.add(cloud(1));
    const pulls = [-1, 1].map(() => arrow(scene, [0, 0, 0], [1, 0, 0], '#ffb050', 0.045));
    /* Warndreieck */
    const warn = scene.add(node({ pos: [0, 1.45, 0.3] }));
    const corners = [[0, 0.55, 0], [-0.58, -0.4, 0], [0.58, -0.4, 0]];
    corners.forEach((c, i) => {
      rod(warn, c, corners[(i + 1) % 3], 0.075, '#ffc830', 'flat');
      ball(warn, '#ffc830', c, 0.075, 'flat');
    });
    rod(warn, [0, 0.22, 0], [0, -0.1, 0], 0.07, '#ffc830', 'flat');
    ball(warn, '#ffc830', [0, -0.24, 0], 0.075, 'flat');
    decor(scene, 46);
    const a = scene.label('Darm im Bauch', [-1.45, -1.55, 0.3]);
    const b = scene.label('Darm wird gequetscht!', [0, -0.75, 0.6]);
    scene.label('Nie in den Mund!', [0, -2.4, 0.3]);
    return (t) => {
      const q = t % 9;
      const k = Math.pow(clamp((q - 1.5) / 2.3), 2) * (1 - smooth(8, 8.9, q));
      loops.forEach((g, i) => { g.pos = [(i ? -1 : 1) * 0.22 * k, 0, 0]; });
      beads.forEach((g, i) => { g.pos = [(i ? 1 : -1) * mix(0.68, 0.27, k), -0.2, 0.2]; });
      hurt.set(0, [0, -0.2, 0.5], 1.7 + 0.15 * Math.sin(t * 5), '#ff3a28', smooth(0.85, 1, k) * 0.55);
      pulls.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.set([s * 1.15, 0.35, 0.6], [s * 0.35, 0.35, 0.6]);
        p.visible = k > 0.03 && k < 0.95;
      });
      warn.setScale(1 + 0.08 * Math.sin(t * 3.5));
      a.visible = q < 8;
      b.visible = q > 3.8 && q < 8;
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'magnete',
    title: 'Magnete',
    summary: 'Unsichtbare Kräfte, die ziehen und drücken',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node());
      horseshoe(g, [0, 0.45, 0], 1.45);
      const clips = [[-0.75, -0.8, 0.2], [-0.55, -1.15, -0.3], [0.65, -0.78, 0.1], [0.78, -1.2, 0.5]].map(([x, y, a]) => {
        const c = clip(g, 0.95);
        c.pos = [x, y, 0.15];
        c.rot = [0, 0, a];
        return { c, a };
      });
      return (t) => {
        clips.forEach(({ c, a }, i) => { c.rot[2] = a + Math.sin(t * 1.5 + i * 2) * 0.2; });
        g.rot[1] = Math.sin(t * 0.35) * 0.45;
      };
    },
    steps: [
      {
        title: 'Was zieht ein Magnet an?',
        text: '<p>Ein <b>Magnet</b> zieht <b>Eisen</b> an. Auch <b>Nickel</b> bleibt an ihm hängen.</p><p>Holz, Plastik, <b>Kupfer</b> und <b>Aluminium</b> zieht er nicht an. Also nicht jedes Metall!</p>',
        fact: 'Auch das Metall Kobalt wird angezogen. Probier mal 1-, 2- und 5-Cent-Münzen: Sie haften, denn unter dem Kupfer steckt Stahl, also vor allem Eisen.',
        scene: anziehen, view: { radius: 2.85, pitch: 0.14, target: [0, -0.15, 0] },
      },
      {
        title: 'Nordpol und Südpol',
        text: '<p>Jeder Magnet hat zwei <b>Pole</b>: den <b>Nordpol</b> und den <b>Südpol</b>.</p><p>An den Polen ist die Kraft am stärksten. Darum hängen dort die meisten Büroklammern.</p><p>Oft ist der Nordpol rot und der Südpol grün.</p>',
        fact: 'Zerbrichst du einen Magneten, hat jedes Stück wieder einen Nordpol und einen Südpol.',
        scene: pole, view: { radius: 2.75, pitch: 0.12, target: [0, -0.4, 0] },
      },
      {
        title: 'Anziehen und abstoßen',
        text: '<p>Zwei <b>verschiedene</b> Pole <b>ziehen sich an</b>: Nord und Süd.</p><p>Zwei <b>gleiche</b> Pole <b>stoßen sich ab</b>: Nord und Nord oder Süd und Süd.</p>',
        fact: 'Manche Züge schweben mit starken Magneten über ihrer Fahrbahn. Sie heißen Magnetschwebebahnen.',
        scene: paare, view: { radius: 2.85, pitch: 0.08, target: [0, -0.15, 0] },
      },
      {
        title: 'Das Magnetfeld',
        text: '<p>Die Kraft eines Magneten wirkt auch ein Stück um ihn herum. Diesen Bereich nennt man <b>Magnetfeld</b>.</p><p>Streust du <b>Eisenspäne</b> auf ein Blatt über dem Magneten und klopfst leicht, ordnen sie sich zu Linien.</p>',
        fact: 'Das Magnetfeld wirkt sogar durch Papier hindurch. Darum halten Magnete Zettel am Kühlschrank fest.',
        scene: magnetfeld, view: { radius: 2.8, pitch: 0.04 },
      },
      {
        title: 'Die Erde ist ein Magnet',
        text: '<p>Die Erde wirkt wie ein <b>riesiger Magnet</b>.</p><p>Die Nadel im <b>Kompass</b> ist ein kleiner, leichter Magnet. Sie dreht sich, bis ihre rote Spitze ungefähr nach <b>Norden</b> zeigt.</p>',
        fact: 'Verschiedene Pole ziehen sich an. Darum liegt im Norden der Erde in Wahrheit ein magnetischer Südpol! Den Stab im Inneren gibt es nicht wirklich: Flüssiges Eisen tief unten erzeugt das Magnetfeld.',
        scene: erdmagnet, view: { radius: 2.9, pitch: 0.05, target: [0, -0.1, 0] },
      },
      {
        title: 'Vorsicht, kleine Magnete!',
        text: '<p>Kleine Magnete darfst du <b>niemals verschlucken</b>. Nimm sie nie in den Mund.</p><p>Zwei Magnete können sich im Bauch durch die Darmwände hindurch anziehen. Das verletzt den Darm <b>sehr schlimm</b>.</p>',
        fact: 'Hat doch jemand einen Magneten verschluckt: sofort einem Erwachsenen sagen und ins Krankenhaus, auch wenn nichts weh tut.',
        scene: vorsicht, view: { radius: 2.8, pitch: 0.05, target: [0, -0.25, 0] },
      },
    ],
  });
})(window.WW);
