/* Unterthema: Chemie › Stoffe › Mischen und Trennen */
(function (WW) {
  'use strict';
  const { models, kit, bubbles, cloud, node, geo, mat, smooth, mix, clamp, random, V } = WW;
  const { skin, solid, once } = models;

  const TAU = Math.PI * 2;

  const seedList = (count, seed) => {
    const r = random(seed);
    return Array.from({ length: count }, () => Array.from({ length: 6 }, r));
  };

  /* Becherglas: Boden bei y = bottom, Rand bei y = top */
  function beaker(parent, x = 0, bottom = -1.6, top = 0.7, r = 1.2) {
    const g = parent.add(node({ pos: [x, 0, 0] }));
    g.add(node({
      geo: once(['che-beaker', bottom, top, r].join(), () => geo.lathe([[0.001, bottom], [r - 0.08, bottom], [r, bottom + 0.08], [r, top - 0.07], [r + 0.07, top]], 56)),
      mat: skin('#a9d6e6', '#e8fbff', 0.04, { noise: 0, rimAlpha: 0.4 }), order: 0.8,
    }));
    g.add(node({ geo: once('che-beakerLip' + r, () => geo.torus(r + 0.065, 0.028)), mat: solid('#cdeefa', '#ffffff', { emissive: 0.2 }), pos: [0, top, 0] }));
    return g;
  }

  /* Wasserkörper; set(oberkante) */
  function liquid(parent, bottom, r, color = '#3f9fd0', opacity = 0.12, x = 0) {
    const g = parent.add(node({ pos: [x, bottom, 0] }));
    g.add(node({
      geo: once('che-column', () => geo.lathe([[0.001, 0], [0.97, 0], [1, 0.04], [1, 1], [0.001, 1]], 48)),
      mat: skin(color, '#d8f4ff', opacity, { noise: 0, rimAlpha: 0.25 }), order: 0.4,
    }));
    g.set = (top) => {
      g.visible = top - bottom > 0.02;
      g.scale = [r, Math.max(0.01, top - bottom), r];
    };
    return g;
  }

  /* Gleichmäßig in einer Scheibe verteilt: [x, z] (nur für das Kachelbild) */
  const disc = (a, b, r) => [Math.cos(a * TAU) * Math.sqrt(b) * r, Math.sin(a * TAU) * Math.sqrt(b) * r];

  /* Drehung um die y-Achse (nur für das Kachelbild) */
  const turn = (p, a) => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)];

  /* ================= 2D-Bühne: Gläser und Filter in der Seitenansicht ================= */
  const F = WW.flat;
  const spread = (a) => a * 2 - 1;
  const sparkle = (scene) => scene.add(F.sparkles({ count: 16, seed: 67, spread: [3.8, 2.8], color: '#d6f1ff', size: 0.13, alpha: 0.5 }));

  /* Becherglas: Boden bei bottom, Rand bei top, Halbmesser r */
  function glass(scene, x, bottom, top, r) {
    const g = scene.add(F.group({ pos: [x, 0, 0], order: 2 }));
    g.add(F.rect({ pos: [0, (bottom + top) / 2], w: 2 * r, h: top - bottom, color: '#a9d6e6', radius: 0.1 })).alpha = 0.07;
    g.add(F.poly([[-r - 0.08, top + 0.01], [-r, top - 0.07], [-r, bottom + 0.08], [-r + 0.08, bottom], [r - 0.08, bottom], [r, bottom + 0.08], [r, top - 0.07], [r + 0.08, top + 0.01]], { stroke: '#cdeefa', w: 0.06, glow: 0.4 }));
    return g;
  }

  /* Flüssigkeit als Rechteck; set(oberkante) */
  function fluid(scene, bottom, r, color = '#3f9fd0', alpha = 0.5, x = 0) {
    const b = scene.add(F.rect({ pos: [x, bottom], w: 2 * r, h: 0.1, color, radius: 0.06, shine: 0.25, order: -2 }));
    b.alpha = alpha;
    b.set = (top, a = alpha) => { b.h = Math.max(0.01, top - bottom); b.pos = [x, bottom + b.h / 2, 0]; b.visible = top - bottom > 0.02 && a > 0.01; b.alpha = a; return b; };
    return b;
  }

  /* Rührstab: stir(mitte, tiefe, seitwärts, stärke) */
  function spoon(scene) {
    const g = scene.add(F.group({ order: 1.5 }));
    const stick = g.add(F.line([0, 0], [0, 1], { color: '#e8f4ff', w: 0.1 }));
    const tip = g.add(F.rect({ w: 0.24, h: 0.3, radius: 0.11, color: '#e8f4ff' }));
    g.stir = (x0, depth, sway, strength) => {
      g.visible = strength > 0.01;
      g.alpha = strength;
      const low = [x0 + sway, depth], high = [x0 + sway * 0.4 + 0.45, depth + 2.2];
      stick.set(low, high);
      tip.pos = [low[0], low[1], 0];
    };
    return g;
  }

  const sandColors = ['#e8bc6a', '#c9944e', '#f2d494'];

  /* ---------- 1. Mischen ---------- */
  function mischen(scene) {
    const COUNT = 72, COLS = 8, BOTTOM = -1.55;
    glass(scene, 0, BOTTOM, 0.7, 1.2);
    const seeds = seedList(COUNT, 401);
    const beads = seeds.map((s, i) => scene.add(F.disc({ r: 0.115, color: i < 36 ? '#ff6a58' : '#ffd24a', glow: 0.1 })));
    /* Plätze in Schichten zu je 8 Perlen */
    const slot = (k) => {
      const layer = Math.floor(k / COLS), n = k % COLS;
      return [(n - 3.5) * 0.27 + (layer % 2 ? 0.06 : -0.06), BOTTOM + 0.14 + layer * 0.235];
    };
    /* Zielplätze: gut durcheinander gewürfelt */
    const order = Array.from({ length: COUNT }, (_, i) => i);
    const r = random(409);
    for (let i = COUNT - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const stick = spoon(scene);
    sparkle(scene);
    const state = scene.label('Zwei Sorten Perlen', [0, 1.3, 0]);
    return (t) => {
      const q = t;
      const busy = smooth(2.2, 3.2, q) * (1 - smooth(8.5, 9.5, q));
      const swirl = smooth(2.5, 9, q) * TAU * 4;
      beads.forEach((b, i) => {
        const s = seeds[i];
        const start = 2.8 + s[0] * 3.5;
        const k = smooth(start, start + 2, q);
        const p = V.lerp(slot(i), slot(order[i]), k);
        const lift = Math.sin(k * Math.PI) * (0.15 + s[1] * 0.35);
        b.pos = [p[0] + Math.sin(t * 3 + s[2] * 9) * 0.1 * busy, p[1] + lift + Math.cos(t * 2.6 + s[3] * 9) * 0.07 * busy, 0];
      });
      stick.stir(0, -0.95, Math.sin(swirl * 1.3) * 0.55, busy);
      state.setText(q < 2.5 ? 'Zwei Sorten Perlen' : q < 9 ? 'Umrühren …' : 'Ein Gemisch!');
    };
  }

  /* ---------- 2. Salz löst sich ---------- */
  function loesen(scene) {
    const BOTTOM = -1.6, TOP = 0.35;
    glass(scene, 0, BOTTOM, 0.7, 1.2);
    fluid(scene, BOTTOM + 0.04, 1.15).set(TOP);
    const crystals = seedList(14, 419).map((s) => scene.add(F.rect({ w: 0.17, h: 0.17, radius: 0.04, color: '#f4fbff', glow: 0.15, rot: s[3] * 3 })));
    const seeds = seedList(150, 421);
    const tiny = scene.add(F.cloud(150));
    const stick = spoon(scene);
    sparkle(scene);
    const state = scene.label('Salz', [0, 1.3, 0]);
    const water = scene.label('Wasser', [0, -2.0, 0]);
    return (t) => {
      const q = t;
      const fade = smooth(0, 0.6, q);
      const swirl = smooth(5, 11, q) * 14;
      const stirring = smooth(4.2, 5, q) * (1 - smooth(10.8, 11.6, q));
      crystals.forEach((c, i) => {
        const s = seeds[i];
        const fall = smooth(0.8 + s[2] * 1.6, 3.2 + s[2] * 1.6, q);
        const gone = smooth(5 + s[5] * 2.5, 6.8 + s[5] * 2.5, q);
        c.pos = [spread(s[0]) * 0.75 + Math.sin(swirl + i) * 0.15 * gone, mix(0.95 + s[3] * 0.3, BOTTOM + 0.14 + s[4] * 0.12, fall), 0];
        c.setScale(1 - gone * 0.85);
        c.alpha = (1 - gone) * fade;
        c.visible = c.alpha > 0.02;
      });
      seeds.forEach((s, i) => {
        const x0 = spread(seeds[i % 14][0]) * 0.75;
        const born = smooth(5 + s[5] * 3, 7.5 + s[5] * 3, q);
        const home = [spread(s[0]) * 1.05, BOTTOM + 0.15 + s[2] * (TOP - BOTTOM - 0.25)];
        const p = V.lerp([x0, BOTTOM + 0.15], home, born);
        p[1] += Math.sin(t * (0.8 + s[3]) + s[4] * 9) * 0.07;
        p[0] += Math.sin(t * 0.6 + s[1] * 9) * 0.05 + Math.sin(swirl + i) * 0.1 * stirring;
        tiny.set(i, p, 0.15, '#ffffff', born * mix(0.95, 0.5, smooth(9, 12, q)) * fade);
      });
      stick.stir(0, -1.1, Math.sin(swirl * 1.2) * 0.5, stirring);
      state.setText(q < 4.5 ? 'Salz rieselt ins Wasser' : q < 10.5 ? 'Umrühren …' : 'Salz ist gelöst: Salzwasser');
      water.setText(q < 11 ? 'Wasser' : 'winzige Salzteilchen (vergrößert)');
    };
  }

  /* ---------- 3. Sand setzt sich ab ---------- */
  function absetzen(scene) {
    const BOTTOM = -1.6, TOP = 0.35, COUNT = 110;
    glass(scene, 0, BOTTOM, 0.7, 1.2);
    fluid(scene, BOTTOM + 0.04, 1.15).set(TOP);
    const seeds = seedList(COUNT, 431);
    const sand = seeds.map((s, i) => scene.add(F.disc({ r: 0.055 + s[0] * 0.02, color: sandColors[i % 3], glow: 0, flat: true })));
    const murk = scene.add(F.cloud(40));
    const mseeds = seedList(40, 439);
    const stick = spoon(scene);
    sparkle(scene);
    const state = scene.label('Sand im Wasser', [0, 1.3, 0]);
    const bottom = scene.label('Sand liegt unten', [0, -2.0, 0]);
    return (t) => {
      const q = t;
      const up = smooth(1.2, 3.2, q);
      const swirl = smooth(0.8, 6.5, q) * 17;
      sand.forEach((g, i) => {
        const s = seeds[i];
        const x = spread(s[0]) * 1.0;
        const rest = [x, BOTTOM + 0.12 + s[2] * 0.28 * (1.2 - Math.abs(x) * 0.4)];
        const high = [x, BOTTOM + 0.2 + s[3] * (TOP - BOTTOM - 0.35)];
        const sink = smooth(6 + s[4] * 1.5, 8.2 + s[4] * 1.5 + s[5] * 2, q);
        const lifted = up * (1 - sink);
        const p = V.lerp(rest, high, lifted);
        p[1] += Math.sin(t * 3 + s[5] * 9) * 0.08 * lifted;
        p[0] += Math.sin(swirl + s[1] * 9) * 0.22 * lifted;
        g.pos = [p[0], p[1], 0];
      });
      const cloudy = up * (1 - smooth(7, 12, q));
      mseeds.forEach((s, i) => {
        murk.set(i, [spread(s[0]) * 0.95 + Math.sin(swirl * 0.5 + i) * 0.1, BOTTOM + 0.35 + s[2] * 1.4], 0.9, '#c89850', cloudy * 0.2);
      });
      stick.stir(0, -1.0, Math.sin(swirl * 1.15) * 0.55, smooth(0.2, 0.9, q) * (1 - smooth(5.2, 6, q)));
      state.setText(q < 6 ? 'Umrühren: Das Wasser wird trüb' : q < 11.5 ? 'Warten …' : 'Das Wasser wird wieder klar');
      bottom.visible = q > 10.5;
    };
  }

  /* ---------- 4. Filtern ---------- */
  function filtern(scene) {
    const BOTTOM = -1.85, DROPS = 4;
    glass(scene, 0, BOTTOM, -0.35, 0.95);
    const below = fluid(scene, BOTTOM + 0.04, 0.9);
    /* Trichter mit Filterpapier */
    const funnel = scene.add(F.group({ order: 2.1 }));
    for (const sg of [-1, 1]) funnel.add(F.poly([[sg * 1.12, 0.85], [sg * 0.16, -0.05], [sg * 0.1, -0.15], [sg * 0.1, -0.55]], { stroke: '#cdeefa', w: 0.06, glow: 0.35 }));
    scene.add(F.poly([[-0.96, 0.8], [0.96, 0.8], [0.04, -0.03], [-0.04, -0.03]], { fill: '#fff4da', stroke: '#fff4da', w: 0.03, order: -1 })).alpha = 0.3;
    const seeds = seedList(46, 443);
    const sand = seeds.map((s, i) => scene.add(F.disc({ r: 0.05, color: sandColors[i % 3], glow: 0, flat: true, order: 0.5 })));
    const dirty = scene.add(F.cloud(26));
    const drops = Array.from({ length: DROPS }, () => scene.add(F.disc({ r: 0.06, color: '#9fe0ff', glow: 0.2 })));
    /* Kanne, aus der gegossen wird */
    const jug = scene.add(F.group({ pos: [-1.2, 1.3, 0], order: 1.8 }));
    jug.add(F.rect({ w: 0.74, h: 0.8, radius: 0.06, color: '#bfe0ee' })).alpha = 0.12;
    const jugWater = jug.add(F.rect({ w: 0.62, h: 0.5, radius: 0.05, color: '#b89458', shine: 0.2 }));
    jugWater.alpha = 0.7;
    jug.add(F.poly([[-0.42, 0.42], [-0.37, 0.36], [-0.37, -0.34], [-0.31, -0.4], [0.31, -0.4], [0.37, -0.34], [0.37, 0.36], [0.42, 0.42]], { stroke: '#cdeefa', w: 0.05, glow: 0.3 }));
    const pour = scene.add(F.cloud(14));
    sparkle(scene);
    scene.label('Filterpapier', [0.8, 0.65, 0]);
    const held = scene.label('Sand bleibt im Filter', [-0.3, 0.12, 0]);
    const clean = scene.label('Klares Wasser tropft durch', [0, -2.25, 0]);
    const paperY = (x) => -0.03 + 0.9 * Math.max(0, Math.abs(x) - 0.04);
    return (t) => {
      const q = t;
      const tip = smooth(0.6, 1.6, q) * (1 - smooth(5, 6, q));
      jug.rot = -tip * 1.45;
      const lvl = mix(0.2, -0.3, smooth(1.4, 5, q));
      jugWater.h = Math.max(0.02, lvl + 0.37); jugWater.pos = [0, -0.37 + jugWater.h / 2, 0];
      const mouth = [-1.2 + 0.4 * Math.cos(jug.rot) - 0.38 * Math.sin(jug.rot), 1.3 + 0.4 * Math.sin(jug.rot) + 0.38 * Math.cos(jug.rot)];
      const flowing = smooth(1.4, 1.8, q) * (1 - smooth(4.6, 5.2, q));
      for (let i = 0; i < 14; i++) {
        const f = (i / 14 + t * 1.4) % 1;
        pour.set(i, [mix(mouth[0], -0.1, f), mouth[1] - (mouth[1] - 0.4) * f * f], 0.19, i % 3 ? '#8fd4ff' : '#e0b060', flowing * 0.75);
      }
      sand.forEach((g, i) => {
        const s = seeds[i];
        const f = smooth(1.6 + (i / 46) * 3, 2.7 + (i / 46) * 3, q);
        const x = spread(s[0]) * 0.42;
        const rest = [x, paperY(x) + 0.05 + s[2] * 0.1];
        const p = V.lerp([-0.7, 0.95], rest, f);
        g.pos = [p[0], p[1], 0];
        g.alpha = f > 0.01 ? 1 : 0;
        g.visible = g.alpha > 0.02;
      });
      /* trübes Wasser steht im Filter und läuft langsam ab */
      const held2 = smooth(1.8, 4.5, q) * (1 - smooth(6, 12, q));
      for (let i = 0; i < 26; i++) {
        const s = seeds[i];
        const h = 0.2 + s[3] * 0.45 * held2;
        dirty.set(i, [spread(s[4]) * (0.04 + (h + 0.03) / 0.9) * 0.85, h], 0.35, '#b89050', held2 * 0.3);
      }
      const dripping = smooth(2.6, 3.2, q) * (1 - smooth(11.5, 12.5, q));
      const level = BOTTOM + 0.05 + smooth(3, 12.5, q) * 0.9;
      below.set(level);
      drops.forEach((d, i) => {
        const f = (i / 3 + t * 1.5) % 1;
        d.pos = [0, mix(-0.6, level, f * f), 0];
        d.alpha = dripping;
        d.visible = d.alpha > 0.02;
      });
      held.visible = q > 5;
      clean.visible = q > 4;
    };
  }

  /* ---------- 5. Verdampfen: Salz zurückholen ---------- */
  function eindampfen(scene) {
    const FLOOR = -0.5;
    const half = (y) => 1.3 + (y - (FLOOR - 0.08)) / (0.12 - (FLOOR - 0.08)) * 0.25;   /* Halbbreite der Pfanne in Höhe y */
    const pan = scene.add(F.group({ order: 2 }));
    pan.add(F.poly([[-1.62, 0.15], [-1.55, 0.12], [-1.3, FLOOR - 0.08], [1.3, FLOOR - 0.08], [1.55, 0.12], [1.62, 0.15]], { stroke: '#d8ecf8', w: 0.08, glow: 0.35 }));
    pan.add(F.line([1.55, 0.12], [2.0, 0.22], { color: '#8a5a40', w: 0.14 }));
    /* Herdplatte */
    scene.add(F.rect({ pos: [0, -0.84], w: 3.0, h: 0.3, radius: 0.08, color: '#46606c', order: -3 }));
    const ring = scene.add(F.rect({ pos: [0, -0.66], w: 1.7, h: 0.07, radius: 0.04, color: '#ff6a30', glow: 0.5, order: -3 }));
    const water = scene.add(F.poly([[-1.3, FLOOR - 0.04], [1.3, FLOOR - 0.04], [1.5, 0], [-1.5, 0]], { fill: '#3f9fd0', order: -2 }));
    const heat = scene.add(F.cloud(11));
    const steam = scene.add(F.cloud(34));
    const seeds = seedList(70, 457);
    const dissolved = scene.add(F.cloud(60));
    const crystals = seeds.slice(0, 46).map((s) => scene.add(F.rect({ pos: [spread(s[0]) * 1.15, FLOOR + 0.02], w: 0.1, h: 0.1, radius: 0.02, color: '#f8fcff', glow: 0.03, rot: (s[2] - 0.5) * 0.6 })));
    sparkle(scene);
    const state = scene.label('Salzwasser', [0, 1.45, 0]);
    scene.label('Herd: nur mit Erwachsenen!', [0, -1.35, 0]);
    return (t) => {
      const q = t;
      const hot = smooth(0.8, 2.5, q) * (1 - smooth(12, 13, q));
      const gone = smooth(2.5, 11.5, q);
      const level = mix(0.0, FLOOR - 0.04, gone);
      const wt = half(Math.max(level, FLOOR));
      water.points = [[-1.28, FLOOR - 0.04], [1.28, FLOOR - 0.04], [wt, level], [-wt, level]];
      water.alpha = 0.5 * smooth(0, 0.05, level - FLOOR + 0.04);
      ring.alpha = 0.4 + 0.6 * hot;
      for (let i = 0; i < 11; i++) {
        heat.set(i, [(i - 5) * 0.32, -0.62 + Math.sin(t * 9 + i * 2) * 0.04], 0.45, i % 2 ? '#ff7a2e' : '#ffb040', hot * 0.5);
      }
      const boiling = smooth(1.8, 3.2, q) * (1 - smooth(10.5, 11.8, q));
      for (let i = 0; i < 34; i++) {
        const s = seeds[i];
        const f = (s[3] + t * (0.32 + s[4] * 0.2)) % 1;
        steam.set(i, [spread(s[5]) * 1.0 + Math.sin(t * 2 + i) * 0.14 * f, level + f * (1.35 - level)], 0.2 + f * 0.3, '#e8fbff', boiling * Math.sin(f * Math.PI) * 0.4);
      }
      for (let i = 0; i < 60; i++) {
        const s = seeds[i + 8];
        const y = FLOOR + 0.05 + s[4] * Math.max(0, level - FLOOR - 0.1);
        dissolved.set(i, [spread(s[2]) * (half(y) - 0.15) + Math.sin(t + i) * 0.04, y], 0.2, '#ffffff', (1 - smooth(0.5, 0.95, gone)) * 0.6);
      }
      crystals.forEach((c, i) => {
        const s = seeds[i];
        const grow = smooth(0.55 + s[3] * 0.25, 0.85 + s[3] * 0.15, gone);
        const size = Math.max(0.001, grow * (0.09 + s[4] * 0.1));
        c.w = size; c.h = size; c.pos = [c.pos[0], FLOOR + 0.02 + size * 0.5, 0];
        c.visible = grow > 0.02;
      });
      state.setText(q < 2.5 ? 'Salzwasser' : q < 11 ? 'Das Wasser verdampft …' : 'Das Salz bleibt zurück!');
    };
  }

  /* ---------- 6. Magnet ---------- */
  function magnet(scene) {
    const FLOOR = -1.35, IRON = 34;
    scene.add(F.rect({ pos: [0, FLOOR - 0.15], w: 3.6, h: 0.18, radius: 0.06, color: '#4a8a94', order: -3 }));
    const seeds = seedList(130, 461);
    const sand = seeds.slice(0, 90).map((s, i) => {
      const x = (s[0] - 0.5) * 2.1 - 0.35;
      return scene.add(F.disc({ pos: [x, FLOOR + 0.07 + s[1] * 0.14 * (1 - Math.abs(x + 0.35) * 0.5)], r: 0.065 + s[3] * 0.025, color: sandColors[i % 3], glow: 0, flat: true }));
    });
    const iron = Array.from({ length: IRON }, () => scene.add(F.rect({ w: 0.17, h: 0.05, radius: 0.025, color: '#98a3b8', order: 0.5 })));
    /* Hufeisenmagnet mit den Polen nach unten */
    const m = scene.add(F.group({ order: 1 }));
    const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI - i / 12 * Math.PI; return [Math.cos(a) * 0.5, Math.sin(a) * 0.55 + 0.45]; });
    m.add(F.poly(arc, { stroke: '#e8483c', w: 0.38, glow: 0.2 }));
    for (const sg of [-1, 1]) {
      m.add(F.line([sg * 0.5, 0.08], [sg * 0.5, 0.5], { color: '#e8483c', w: 0.38, cap: 'butt' }));
      m.add(F.line([sg * 0.5, -0.2], [sg * 0.5, 0.1], { color: '#e4eef8', w: 0.38, cap: 'butt' }));
    }
    sparkle(scene);
    scene.label('Magnet', m, [0, 1.3, 0]);
    const sandLabel = scene.label('Sand und Eisen gemischt', [-0.35, -2.15, 0]);
    const ironLabel = scene.label('Eisen', m, [0, -1.0, 0]);
    return (t) => {
      const q = t;
      const down = smooth(1, 3, q) * (1 - smooth(5.5, 7.5, q));
      const away = smooth(8, 10.5, q);
      const scan = Math.sin(smooth(3, 5.5, q) * TAU) * 0.45;
      m.pos = [mix(-0.35 + scan, 1.15, away), mix(mix(0.35, -0.62, down), 0.15, away), 0];
      iron.forEach((c, i) => {
        const s = seeds[i + 90];
        const home = [(s[0] - 0.5) * 2.0 - 0.35, FLOOR + 0.06 + s[1] * 0.14];
        const pole = i % 2 ? 1 : -1;
        const stuck = [m.pos[0] + pole * 0.5 + (s[3] - 0.5) * 0.4, m.pos[1] - 0.24 - s[4] * 0.2];
        const start = 2 + s[3] * 2.4;
        const k = smooth(start, start + 0.5, q);
        const p = V.lerp(home, stuck, k);
        c.pos = [p[0], p[1], 0];
        c.rot = mix(s[5] * 0.8 - 0.4, Math.PI / 2 + (s[0] - 0.5) * 0.9, k);
      });
      sandLabel.setText(q < 6 ? 'Sand und Eisen gemischt' : 'Der Sand bleibt liegen');
      ironLabel.visible = q > 10.5;
    };
  }

  /* ---------- 7. Öl und Wasser ---------- */
  function oel(scene) {
    const BOTTOM = -1.65, EDGE = -0.15, TOP = 0.5, DROPS = 40;
    const bottle = scene.add(F.group());
    const outline = [[0.34, 1.35], [0.34, 1.15], [0.42, 1.05], [0.86, 0.85], [1.0, 0.65], [1.0, -1.6], [0.92, -1.7]];
    bottle.add(F.poly([...outline.map(([x, y]) => [-x, y]), ...outline.slice().reverse()], { stroke: '#d4eef8', w: 0.07, glow: 0.4, order: 2 }));
    bottle.add(F.rect({ pos: [0, 1.4], w: 0.8, h: 0.2, radius: 0.06, color: '#ff8a60', glow: 0.2 }));
    const waterBody = bottle.add(F.rect({ pos: [0, BOTTOM], w: 1.96, h: 0.1, color: '#3f9fd0', radius: 0.05, shine: 0.25, order: -2 }));
    waterBody.alpha = 0.5;
    const oilBody = bottle.add(F.rect({ pos: [0, (EDGE + TOP) / 2], w: 1.96, h: TOP - EDGE, color: '#ffc830', radius: 0.05, shine: 0.2, order: -1.5 }));
    const rim = bottle.add(F.line([-0.98, EDGE], [0.98, EDGE], { color: '#ffe07a', w: 0.05, glow: 0.3, order: -1 }));
    const seeds = seedList(DROPS, 467);
    const drops = seeds.map(() => bottle.add(F.disc({ r: 0.1, color: '#ffc226', glow: 0.2 })));
    const blue = bottle.add(F.cloud(44));
    const wseeds = seedList(44, 479);
    sparkle(scene);
    const state = scene.label('Schütteln!', [0, 1.85, 0]);
    const oilLabel = scene.label('Öl schwimmt oben', [0.45, 0.15, 0]);
    const waterLabel = scene.label('Wasser unten', [0.45, -1.05, 0]);
    return (t) => {
      const q = t;
      const shake = smooth(2, 2.6, q) * (1 - smooth(5.4, 6, q));
      const broken = smooth(2.2, 3.8, q);
      bottle.pos = [Math.sin(t * 13) * 0.14 * shake, Math.sin(t * 17) * 0.07 * shake, 0];
      bottle.rot = Math.sin(t * 11) * 0.16 * shake;
      let mixedAmount = 0;
      drops.forEach((d, i) => {
        const s = seeds[i];
        const x = spread(s[0]) * 0.8;
        const layered = EDGE + 0.1 + s[2] * (TOP - EDGE - 0.2);
        const spreadY = BOTTOM + 0.2 + s[3] * (TOP - BOTTOM - 0.35);
        /* kleine Tropfen steigen langsamer als große */
        const size = 0.07 + s[4] * 0.1;
        const start = 6.3 + s[5] * 1.5;
        const rise = smooth(start, start + 2.2 + (1 - s[4]) * 3, q);
        const k = broken * (1 - rise);
        mixedAmount += k / DROPS;
        d.pos = [x + Math.sin(shake * (t * 5 + s[2] * 6)) * 0.3, mix(layered, spreadY, k), 0];
        const visible = clamp(k * 3);
        d.r = size * (0.5 + 0.5 * visible);
        d.alpha = visible;
        d.visible = visible > 0.02;
      });
      oilBody.alpha = (1 - mixedAmount) * 0.6;
      const wtop = mix(EDGE, TOP, mixedAmount);
      waterBody.h = wtop - BOTTOM; waterBody.pos = [0, BOTTOM + waterBody.h / 2, 0];
      rim.alpha = 1 - clamp(mixedAmount * 2.5);
      rim.visible = rim.alpha > 0.02;
      wseeds.forEach((s, i) => {
        blue.set(i, [spread(s[0]) * 0.85 + Math.sin(t * 0.9 + s[3] * 9) * 0.05, BOTTOM + 0.1 + s[2] * (EDGE - BOTTOM - 0.2)], 0.2, '#6ad0ff', 0.55);
      });
      state.setText(q < 2 ? 'Öl und Wasser' : q < 6 ? 'Schütteln!' : q < 11 ? 'Die Tropfen steigen auf …' : 'Wieder getrennt');
      const calm = q < 2 || q > 11;
      oilLabel.visible = calm;
      waterLabel.visible = calm;
    };
  }

  WW.addLesson({
    flat: true,
    section: 'chemie',
    topic: 'stoffe',
    id: 'mischen',
    title: 'Mischen und Trennen',
    summary: 'Salz, Sand, Magnet und Öl',
    view: { radius: 1.7 },
    art: (scene) => {
      const g = scene.add(node());
      beaker(g, 0, -1.2, 1.0, 1.1);
      liquid(g, -1.16, 1.05, '#3f9fd0', 0.18).set(0.05);
      liquid(g, 0.05, 1.045, '#ffc830', 0.35).set(0.55);
      const seeds = seedList(24, 487);
      const beads = seeds.map((s, i) => kit.ball(g, i % 2 ? '#ff6a58' : '#ffffff', [0, 0, 0], 0.14));
      return (t) => {
        g.rot = [0.15, 0, 0];
        beads.forEach((b, i) => {
          const s = seeds[i];
          const [x, z] = disc(s[0], s[1], 0.8);
          b.pos = turn([x, -0.95 + s[2] * 0.85 + Math.sin(t + s[3] * 9) * 0.05, z], t * 0.35);
        });
      };
    },
    steps: [
      {
        title: 'Mischen',
        text: '<p>Wenn du verschiedene Stoffe zusammengibst und verrührst, entsteht ein <b>Gemisch</b>.</p><p>Jeder Stoff bleibt dabei, was er ist. Rote Perlen bleiben rot, gelbe bleiben gelb.</p><p>Darum kann man ein Gemisch meist wieder <b>trennen</b>.</p>',
        fact: 'Müsli, Orangensaft und sogar die Luft sind Gemische. Forscherregel: Probiere nie unbekannte Stoffe, auch wenn sie wie Zucker oder Salz aussehen!',
        scene: mischen, view: { radius: 2.2, target: [0, -0.2] }, still: 12,
      },
      {
        title: 'Salz löst sich',
        text: '<p>Gib <b>Salz</b> ins Wasser und rühre um. Bald siehst du es nicht mehr.</p><p>Es ist aber nicht weg! Es hat sich in <b>winzige Teilchen</b> zerteilt, die sich im Wasser verteilen. Man sagt: Das Salz <b>löst sich</b>.</p><p>Eine solche Mischung heißt <b>Lösung</b>.</p>',
        fact: 'Meerwasser ist eine Salzlösung. In einem Liter stecken etwa 35 Gramm Salz.',
        scene: loesen, view: { radius: 2.3, target: [0, -0.35] }, still: 14,
      },
      {
        title: 'Sand sinkt nach unten',
        text: '<p><b>Sand</b> löst sich nicht in Wasser. Rührst du um, wirbeln die Körner herum und das Wasser wird <b>trüb</b>.</p><p>Wartest du, sinken die Körner zu Boden. Sie <b>setzen sich ab</b>. Nun kannst du das klare Wasser vorsichtig abgießen.</p>',
        fact: 'Auch in einem See setzen sich Sand und Schlamm am Grund ab.',
        scene: absetzen, view: { radius: 2.3, target: [0, -0.35] }, still: 13,
      },
      {
        title: 'Filtern',
        text: '<p>Ein <b>Filter</b> hat ganz viele winzige Löcher.</p><p>Das Wasser passt hindurch. Die <b>Sandkörner</b> sind zu groß und bleiben hängen.</p><p>Gelöste Salzteilchen sind so klein, dass sie <b>mit durch den Filter</b> gehen.</p>',
        fact: 'Beim Kaffeekochen hält ein Filter das Kaffeepulver zurück. Gefiltertes Dreckwasser darfst du trotzdem nicht trinken: Keime können noch darin sein.',
        scene: filtern, view: { radius: 2.5, target: [0, -0.15] }, still: 13.5,
      },
      {
        title: 'Das Salz zurückholen',
        text: '<p>Wie bekommst du das gelöste Salz zurück? Du lässt das Wasser <b>verdampfen</b>.</p><p>Das Wasser entweicht als Dampf in die Luft. Das Salz kann nicht mit. Es bleibt als <b>weiße Kristalle</b> zurück.</p>',
        fact: 'Herd und Feuer nur mit einem Erwachsenen! Ohne Herd geht es auch: Stell einen Teller mit Salzwasser an die Sonne und warte ein paar Tage.',
        scene: eindampfen, view: { radius: 2.1, target: [0.2, 0.0] }, still: 13.5,
      },
      {
        title: 'Trennen mit dem Magnet',
        text: '<p>Hier sind <b>Sand</b> und kleine <b>Eisenspäne</b> gemischt.</p><p>Ein <b>Magnet</b> zieht Eisen an, Sand aber nicht. So holst du das Eisen ganz leicht heraus.</p>',
        fact: 'In Müllanlagen fischen riesige Magnete Dosen aus Eisenblech aus dem Abfall.',
        scene: magnet, view: { radius: 2.4, target: [0.1, -0.35] }, still: 12,
      },
      {
        title: 'Öl und Wasser',
        text: '<p>Manche Stoffe wollen sich nicht mischen. Schüttelst du <b>Öl</b> und <b>Wasser</b>, entstehen viele Öltropfen.</p><p>Lässt du die Flasche stehen, steigen sie nach oben. Öl ist <b>leichter</b> als gleich viel Wasser. Darum <b>schwimmt</b> es obenauf.</p>',
        fact: 'Sieh dir eine Salatsoße aus Essig und Öl an: Nach einer Weile trennt sie sich wieder.',
        scene: oel, view: { radius: 2.4, target: [0, 0] }, still: 14,
      },
    ],
  });
})(window.WW);
