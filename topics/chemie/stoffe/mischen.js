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

  const glints = (scene) => scene.add(bubbles({ count: 16, inner: 4, outer: 7, size: 0.17, color: '#d6f1ff', seed: 67, alpha: 0.55 }));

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

  /* Rührstab, kreist im Glas */
  function spoon(parent) {
    const g = parent.add(node());
    const stick = kit.rod(g, [0, 0, 0], [0, 1, 0], 0.05, '#e8f4ff');
    const tip = kit.ball(g, '#e8f4ff', [0, 0, 0], [0.16, 0.2, 0.08]);
    g.stir = (angle, depth, strength) => {
      g.visible = strength > 0.01;
      g.alpha = strength;
      const low = [Math.cos(angle) * 0.62, depth, Math.sin(angle) * 0.62];
      const high = [Math.cos(angle) * 0.25 + 0.35, depth + 2.15, Math.sin(angle) * 0.25];
      stick.set(low, high);
      tip.pos = low;
    };
    return g;
  }

  /* Gleichmäßig in einer Scheibe verteilt: [x, z] */
  const disc = (a, b, r) => [Math.cos(a * TAU) * Math.sqrt(b) * r, Math.sin(a * TAU) * Math.sqrt(b) * r];

  /* Drehung um die y-Achse */
  const turn = (p, a) => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)];

  const grainGeo = () => once('che-grain', () => geo.sphere(1, 8, geo.wobble(0.22, 3, 5)));
  const sandMats = () => once('che-sandMats', () => ['#e8bc6a', '#c9944e', '#f2d494'].map((c) => solid(c, '#fff0c8', { noise: 0.35, noiseScale: 6 })));

  function grains(parent, count, size, seed) {
    const r = random(seed);
    return Array.from({ length: count }, (_, i) => parent.add(node({
      geo: grainGeo(), mat: sandMats()[i % 3], scale: size * (0.75 + r() * 0.6), rot: [r() * 6, r() * 6, r() * 6],
    })));
  }

  /* ---------- 1. Mischen ---------- */
  function mischen(scene) {
    const COUNT = 96, BOTTOM = -1.55;
    beaker(scene);
    const seeds = seedList(COUNT, 401);
    const beads = seeds.map((s, i) => kit.ball(scene, i < 48 ? '#ff6a58' : '#ffd24a', [0, 0, 0], 0.155));
    /* Plätze in Schichten zu je 12 Perlen */
    const slot = (k) => {
      const layer = Math.floor(k / 12), n = k % 12;
      const a = n < 9 ? n / 9 * TAU + layer * 0.35 : (n - 9) / 3 * TAU + layer;
      const rad = n < 9 ? 0.93 : 0.38;
      return [Math.cos(a) * rad, BOTTOM + 0.18 + layer * 0.24, Math.sin(a) * rad];
    };
    /* Zielplätze: gut durcheinander gewürfelt */
    const order = Array.from({ length: COUNT }, (_, i) => i);
    const r = random(409);
    for (let i = COUNT - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const stick = spoon(scene);
    glints(scene);
    const state = scene.label('Zwei Sorten Perlen', [0, 1.25, 0]);
    return (t) => {
      const q = t % 15;
      const back = smooth(13.5, 15, q);
      const busy = smooth(2.2, 3.2, q) * (1 - smooth(8.5, 9.5, q));
      const swirl = smooth(2.5, 9, q) * TAU * 4;
      beads.forEach((b, i) => {
        const s = seeds[i];
        const start = 2.8 + s[0] * 3.5;
        const k = smooth(start, start + 2, q) * (1 - back);
        const p = V.lerp(slot(i), slot(order[i]), k);
        const lift = Math.sin(k * Math.PI) * (0.15 + s[1] * 0.35) * (1 - back);
        /* beim Rühren im Kreis mitgenommen, am Ende ganze Runden */
        b.pos = turn([p[0], p[1] + lift, p[2]], swirl * (q < 9 ? 1 : 0));
      });
      stick.stir(swirl * 1.3, -0.95, busy);
      state.setText(q < 2.5 ? 'Zwei Sorten Perlen' : q < 9 ? 'Umrühren …' : q < 13.5 ? 'Ein Gemisch!' : 'Und nochmal');
    };
  }

  /* ---------- 2. Salz löst sich ---------- */
  function loesen(scene) {
    const BOTTOM = -1.6, TOP = 0.35;
    beaker(scene);
    liquid(scene, BOTTOM + 0.04, 1.15).set(TOP);
    const salt = solid('#f4fbff', '#ffffff', { emissive: 0.25, noise: 0 });
    const cube = once('che-saltCube', () => geo.roundedBox(1, 1, 1, 0.15, 8));
    const crystals = seedList(14, 419).map((s) => scene.add(node({ geo: cube, mat: salt, scale: 0.17, rot: [s[3] * 3, s[4] * 3, s[5] * 3] })));
    const seeds = seedList(150, 421);
    const tiny = scene.add(cloud(150));
    const stick = spoon(scene);
    glints(scene);
    const state = scene.label('Salz', [0, 1.5, 0]);
    const water = scene.label('Wasser', [0.95, -0.35, 0.8]);
    return (t) => {
      const q = t % 16;
      const fade = smooth(0, 0.6, q) * (1 - smooth(15, 16, q));
      const solved = smooth(5, 10.5, q);
      const swirl = smooth(5, 11, q) * 14;
      crystals.forEach((c, i) => {
        const s = seeds[i];
        const [x, z] = disc(s[0], s[1], 0.75);
        const fall = smooth(0.8 + s[2] * 1.6, 3.2 + s[2] * 1.6, q);
        const p = [x, mix(0.95 + s[3] * 0.3, BOTTOM + 0.14 + s[4] * 0.12, fall), z];
        const gone = smooth(5 + s[5] * 2.5, 6.8 + s[5] * 2.5, q);
        c.pos = turn(p, swirl * gone);
        c.setScale(0.17 * (1 - gone * 0.85));
        c.alpha = (1 - gone) * fade;
        c.visible = c.alpha > 0.02;
      });
      seeds.forEach((s, i) => {
        const [x0, z0] = disc(seeds[i % 14][0], seeds[i % 14][1], 0.75);
        const [x, z] = disc(s[0], s[1], 1.05);
        const born = smooth(5 + s[5] * 3, 7.5 + s[5] * 3, q);
        const home = [x, BOTTOM + 0.15 + s[2] * (TOP - BOTTOM - 0.25), z];
        const p = V.lerp([x0, BOTTOM + 0.15, z0], home, born);
        p[1] += Math.sin(t * (0.8 + s[3]) + s[4] * 9) * 0.07;
        const bright = mix(0.95, 0.5, smooth(9, 12, q));
        tiny.set(i, turn(p, swirl + t * 0.15), 0.09, '#ffffff', born * bright * fade, 'glow');
      });
      stick.stir(swirl * 1.2, -1.1, smooth(4.2, 5, q) * (1 - smooth(10.8, 11.6, q)));
      state.setText(q < 4.5 ? 'Salz rieselt ins Wasser' : q < 10.5 ? 'Umrühren …' : 'Salz ist gelöst: Salzwasser');
      water.setText(q < 11 ? 'Wasser' : 'winzige Salzteilchen (vergrößert)');
    };
  }

  /* ---------- 3. Sand setzt sich ab ---------- */
  function absetzen(scene) {
    const BOTTOM = -1.6, TOP = 0.35, COUNT = 110;
    beaker(scene);
    liquid(scene, BOTTOM + 0.04, 1.15).set(TOP);
    const seeds = seedList(COUNT, 431);
    const sand = grains(scene, COUNT, 0.075, 433);
    const murk = scene.add(cloud(40));
    const mseeds = seedList(40, 439);
    const stick = spoon(scene);
    glints(scene);
    const state = scene.label('Sand im Wasser', [0, 1.5, 0]);
    const bottom = scene.label('Sand liegt unten', [0, -1.2, 1.15]);
    return (t) => {
      const q = t % 15;
      const up = smooth(1.2, 3.2, q);
      const swirl = smooth(0.8, 6.5, q) * 17;
      sand.forEach((g, i) => {
        const s = seeds[i];
        const [x, z] = disc(s[0], s[1], 1.02);
        const rest = [x, BOTTOM + 0.12 + s[2] * 0.28 * (1.2 - Math.hypot(x, z) * 0.4), z];
        const high = [x, BOTTOM + 0.2 + s[3] * (TOP - BOTTOM - 0.35), z];
        const sink = smooth(6 + s[4] * 1.5, 8.2 + s[4] * 1.5 + s[5] * 2, q);
        const lifted = up * (1 - sink);
        const p = V.lerp(rest, high, lifted);
        p[1] += Math.sin(t * 3 + s[5] * 9) * 0.08 * lifted;
        g.pos = turn(p, swirl);
      });
      const cloudy = up * (1 - smooth(7, 12, q));
      mseeds.forEach((s, i) => {
        const [x, z] = disc(s[0], s[1], 0.95);
        murk.set(i, turn([x, BOTTOM + 0.35 + s[2] * 1.4, z], swirl + t * 0.1), 0.42, '#c89850', cloudy * 0.2, 'glow');
      });
      stick.stir(swirl * 1.15, -1.0, smooth(0.2, 0.9, q) * (1 - smooth(5.2, 6, q)));
      state.setText(q < 6 ? 'Umrühren: Das Wasser wird trüb' : q < 11.5 ? 'Warten …' : 'Das Wasser wird wieder klar');
      bottom.visible = q > 10.5;
    };
  }

  /* ---------- 4. Filtern ---------- */
  function filtern(scene) {
    const BOTTOM = -1.85, DROPS = 12;
    beaker(scene, 0, BOTTOM, -0.35, 0.95);
    const below = liquid(scene, BOTTOM + 0.04, 0.9);
    /* Trichter mit Filterpapier */
    kit.lathe(scene, [[0.1, -0.55], [0.1, -0.15], [0.16, -0.05], [1.12, 0.85]], skin('#bfe0ee', '#ffffff', 0.07, { noise: 0, rimAlpha: 0.45 }), [0, 0, 0], 'ghost');
    scene.add(node({ geo: once('che-funnelLip', () => geo.torus(1.12, 0.028)), mat: solid('#cdeefa', '#ffffff', { emissive: 0.2 }), pos: [0, 0.85, 0] }));
    scene.add(node({ geo: once('che-paperCone', () => geo.lathe([[0.04, -0.03], [0.96, 0.8]], 40)), mat: skin('#fff4da', '#ffffff', 0.24, { noise: 0.5, noiseScale: 8, rimAlpha: 0.2 }), order: 0.35 }));
    const seeds = seedList(46, 443);
    const sand = grains(scene, 46, 0.065, 449);
    const dirty = scene.add(cloud(26));
    const drops = Array.from({ length: DROPS }, () => kit.ball(scene, '#9fe0ff', [0, 0, 0], [0.065, 0.095, 0.065]));
    /* Kanne, aus der gegossen wird */
    const jug = scene.add(node({ pos: [-1.2, 1.3, 0] }));
    kit.lathe(jug, [[0.001, -0.4], [0.34, -0.4], [0.37, -0.34], [0.37, 0.36], [0.42, 0.42]], skin('#bfe0ee', '#ffffff', 0.12, { noise: 0, rimAlpha: 0.5 }), [0, 0, 0], 'ghost');
    const jugWater = liquid(jug, -0.37, 0.33, '#b89458', 0.45);
    const pour = scene.add(cloud(14));
    glints(scene);
    scene.label('Filterpapier', [0.75, 0.62, 0.55]);
    const held = scene.label('Sand bleibt im Filter', [-0.2, 0.3, 0.45]);
    const clean = scene.label('Klares Wasser tropft durch', [0, -1.25, 0.95]);
    return (t) => {
      const q = t % 16;
      const fade = 1 - smooth(15, 16, q);
      const tip = smooth(0.6, 1.6, q) * (1 - smooth(5, 6, q));
      jug.rot = [0, 0, -tip * 1.45];
      jugWater.set(mix(0.2, -0.3, smooth(1.4, 5, q) * fade));
      const flowing = smooth(1.4, 1.8, q) * (1 - smooth(4.6, 5.2, q));
      for (let i = 0; i < 14; i++) {
        const f = (i / 14 + t * 1.4) % 1;
        pour.set(i, [mix(-0.78, -0.2, f), mix(1.27, 0.38, f * f), Math.sin(i * 4) * 0.04], 0.19, i % 3 ? '#8fd4ff' : '#e0b060', flowing * 0.75, 'bubble');
      }
      sand.forEach((g, i) => {
        const s = seeds[i];
        const start = 1.6 + (i / 46) * 3;
        const f = smooth(start, start + 1.1, q);
        const [x, z] = disc(s[0], s[1], 0.4);
        const rest = [x, 0.08 + Math.hypot(x, z) * 0.82 + s[2] * 0.1, z];
        const mouth = [-0.75, 1.27, 0];
        g.pos = V.lerp(mouth, rest, f);
        g.alpha = f > 0.01 ? fade : 0;
        g.visible = g.alpha > 0.02;
      });
      /* trübes Wasser steht im Filter und läuft langsam ab */
      const held2 = smooth(1.8, 4.5, q) * (1 - smooth(6, 12, q));
      for (let i = 0; i < 26; i++) {
        const s = seeds[i];
        const h = 0.1 + s[3] * 0.5 * held2;
        const [x, z] = disc(s[4], s[5], h * 0.95);
        dirty.set(i, [x, h, z], 0.3, '#b89050', held2 * 0.3, 'glow');
      }
      const dripping = smooth(2.6, 3.2, q) * (1 - smooth(11.5, 12.5, q));
      const level = BOTTOM + 0.05 + smooth(3, 12.5, q) * 0.9 * fade;
      below.set(level);
      drops.forEach((d, i) => {
        const f = (i / DROPS * 4 + t * 1.5) % 1;
        d.pos = [0, mix(-0.58, level, f * f), 0];
        d.alpha = i < 4 ? dripping : 0;
        d.visible = d.alpha > 0.02;
      });
      held.visible = q > 5;
      clean.visible = q > 4;
    };
  }

  /* ---------- 5. Verdampfen: Salz zurückholen ---------- */
  function eindampfen(scene) {
    const FLOOR = -0.5;
    kit.lathe(scene, [[0.001, FLOOR - 0.08], [1.3, FLOOR - 0.08], [1.55, 0.12], [1.62, 0.15]], skin('#bfd8e8', '#ffffff', 0.14, { noise: 0, rimAlpha: 0.45 }), [0, 0, 0], 'ghost');
    scene.add(node({ geo: once('che-panLip', () => geo.torus(1.6, 0.045)), mat: solid('#d8ecf8', '#ffffff', { emissive: 0.15 }), pos: [0, 0.15, 0] }));
    kit.rod(scene, [1.55, 0.12, 0], [2.0, 0.22, 0], 0.09, '#8a5a40');
    /* Herdplatte */
    kit.box(scene, [3.0, 0.3, 1.9], '#46606c', [0, -1.45, 0], 'matte', 0.2);
    scene.add(node({ geo: once('che-hotRing', () => geo.torus(0.85, 0.07)), mat: mat({ color: '#ff6a30', flat: true }), pos: [0, -1.25, 0] }));
    const water = liquid(scene, FLOOR - 0.04, 1.3, '#3f9fd0', 0.2);
    const heat = scene.add(cloud(11));
    const steam = scene.add(cloud(34));
    const seeds = seedList(70, 457);
    const dissolved = scene.add(cloud(60));
    const salt = solid('#f8fcff', '#ffffff', { emissive: 0.3, noise: 0 });
    const cube = once('che-saltCube', () => geo.roundedBox(1, 1, 1, 0.15, 8));
    const crystals = seeds.slice(0, 46).map((s) => {
      const [x, z] = disc(s[0], s[1], 1.15);
      return scene.add(node({ geo: cube, mat: salt, pos: [x, FLOOR + 0.02, z], rot: [0, s[2] * 6, 0] }));
    });
    glints(scene);
    const state = scene.label('Salzwasser', [0, 1.45, 0]);
    scene.label('Herd: nur mit Erwachsenen!', [0, -1.55, 1.0]);
    return (t) => {
      const q = t % 16;
      const fade = 1 - smooth(15, 16, q);
      const hot = smooth(0.8, 2.5, q) * (1 - smooth(12, 13, q));
      const gone = smooth(2.5, 11.5, q) * fade;
      const level = mix(0.0, FLOOR - 0.04, gone);
      water.set(level);
      for (let i = 0; i < 11; i++) {
        const a = i / 11 * TAU;
        heat.set(i, [Math.cos(a) * 0.82, -1.02 + Math.sin(t * 9 + i * 2) * 0.05, Math.sin(a) * 0.5], 0.55, i % 2 ? '#ff7a2e' : '#ffb040', hot * 0.5);
      }
      const boiling = smooth(1.8, 3.2, q) * (1 - smooth(10.5, 11.8, q));
      for (let i = 0; i < 34; i++) {
        const s = seeds[i];
        const f = (s[3] + t * (0.32 + s[4] * 0.2)) % 1;
        const [x, z] = disc(s[5], s[1], 1.0);
        steam.set(i, [x + Math.sin(t * 2 + i) * 0.14 * f, level + f * (1.35 - level), z], 0.16 + f * 0.28, '#e8fbff', boiling * Math.sin(f * Math.PI) * 0.4, 'bubble');
      }
      for (let i = 0; i < 60; i++) {
        const s = seeds[i + 8];
        const [x, z] = disc(s[2], s[3], 1.15);
        const y = FLOOR + 0.02 + s[4] * Math.max(0, level - FLOOR - 0.05);
        dissolved.set(i, [x + Math.sin(t + i) * 0.04, y, z], 0.08, '#ffffff', (1 - smooth(0.5, 0.95, gone)) * 0.6, 'glow');
      }
      crystals.forEach((c, i) => {
        const s = seeds[i];
        const grow = smooth(0.55 + s[3] * 0.25, 0.85 + s[3] * 0.15, gone);
        c.setScale(Math.max(0.001, grow * (0.09 + s[4] * 0.1)));
        c.visible = grow > 0.02;
      });
      state.setText(q < 2.5 ? 'Salzwasser' : q < 11 ? 'Das Wasser verdampft …' : 'Das Salz bleibt zurück!');
    };
  }

  /* ---------- 6. Magnet ---------- */
  function magnet(scene) {
    const FLOOR = -1.35, IRON = 34;
    kit.box(scene, [3.6, 0.18, 1.7], '#4a8a94', [0, FLOOR - 0.15, 0], 'matte', 0.2);
    const seeds = seedList(130, 461);
    const sand = grains(scene, 90, 0.085, 463);
    sand.forEach((g, i) => {
      const s = seeds[i];
      const x = (s[0] - 0.5) * 2.1 - 0.35;
      g.pos = [x, FLOOR + s[1] * 0.2 * (1 - Math.abs(x + 0.35) * 0.5), (s[2] - 0.5) * 1.0];
    });
    const ironMat = solid('#6c7484', '#e8f0ff', { emissive: 0.05, spec: 0.8, noise: 0.2 });
    const chip = once('che-chip', () => geo.capsule(2.8, 0.55));
    const iron = Array.from({ length: IRON }, () => scene.add(node({ geo: chip, mat: ironMat, scale: 0.06 })));
    /* Hufeisenmagnet mit den Polen nach unten */
    const m = scene.add(node());
    m.add(node({
      geo: once('che-horseshoe', () => geo.tube(Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI - i / 12 * Math.PI;
        return [Math.cos(a) * 0.5, Math.sin(a) * 0.55 + 0.45, 0];
      }), 0.19, 60, 14)),
      mat: solid('#e8483c', '#ffc0b0', { emissive: 0.12 }),
    }));
    for (const s of [-1, 1]) {
      kit.rod(m, [s * 0.5, 0.08, 0], [s * 0.5, 0.5, 0], 0.19, '#e8483c');
      kit.rod(m, [s * 0.5, -0.2, 0], [s * 0.5, 0.1, 0], 0.195, '#e4eef8');
    }
    glints(scene);
    scene.label('Magnet', m, [0, 1.15, 0]);
    const sandLabel = scene.label('Sand und Eisen gemischt', [-0.35, FLOOR - 0.3, 0.9]);
    const ironLabel = scene.label('Eisen', m, [0, -0.55, 0.3]);
    return (t) => {
      const q = t % 15;
      const back = smooth(14, 15, q);
      const down = smooth(1, 3, q) * (1 - smooth(5.5, 7.5, q));
      const away = smooth(8, 10.5, q) * (1 - smooth(12.8, 14, q));
      const scan = Math.sin(smooth(3, 5.5, q) * TAU) * 0.45;
      const x = mix(-0.35 + scan, 1.15, away);
      m.pos = [x, mix(mix(0.35, -0.62, down), 0.15, away), 0];
      iron.forEach((c, i) => {
        const s = seeds[i + 90];
        const home = [(s[0] - 0.5) * 2.0 - 0.35, FLOOR + 0.08 + s[1] * 0.14, (s[2] - 0.5) * 1.0 + 0.05];
        const pole = i % 2 ? 1 : -1;
        const stuck = [m.pos[0] + pole * 0.5 + (s[3] - 0.5) * 0.4, m.pos[1] - 0.24 - s[4] * 0.2, (s[5] - 0.5) * 0.36];
        const start = 2 + s[3] * 2.4;
        const k = smooth(start, start + 0.5, q) * (1 - back);
        c.pos = V.lerp(home, stuck, k);
        c.rot = [0, s[4] * 6 * (1 - k), mix(s[5] * 0.8 - 0.4, Math.PI / 2 + (s[0] - 0.5) * 0.9, k)];
        c.alpha = q > 14 ? smooth(14, 15, q) : 1;
      });
      sandLabel.setText(q < 6 || q > 14 ? 'Sand und Eisen gemischt' : 'Der Sand bleibt liegen');
      ironLabel.visible = q > 5 && q < 13.5;
    };
  }

  /* ---------- 7. Öl und Wasser ---------- */
  function oel(scene) {
    const BOTTOM = -1.65, EDGE = -0.15, TOP = 0.5, DROPS = 40;
    const bottle = scene.add(node());
    bottle.add(node({
      geo: once('che-bottle', () => geo.lathe([[0.001, -1.7], [0.92, -1.7], [1.0, -1.6], [1.0, 0.65], [0.86, 0.85], [0.42, 1.05], [0.34, 1.15], [0.34, 1.35]], 48)),
      mat: skin('#b8e0ee', '#ffffff', 0.04, { noise: 0, rimAlpha: 0.45 }), order: 0.8,
    }));
    kit.lathe(bottle, [[0.001, 1.3], [0.4, 1.3], [0.4, 1.5], [0.001, 1.52]], '#ff8a60');
    const waterBody = liquid(bottle, BOTTOM, 0.96, '#3f9fd0', 0.16);
    const oilBody = liquid(bottle, EDGE, 0.955, '#ffc830', 0.3);
    const rim = bottle.add(node({ geo: once('che-edge', () => geo.torus(0.96, 0.022)), mat: solid('#ffe07a', '#fff4c0', { emissive: 0.2 }), pos: [0, EDGE, 0] }));
    const seeds = seedList(DROPS, 467);
    const oilMat = solid('#ffc226', '#fff0a0', { emissive: 0.15, spec: 0.7, noise: 0 });
    const drops = seeds.map(() => bottle.add(node({ geo: once('che-ball16', () => geo.sphere(1, 16)), mat: oilMat })));
    const blue = bottle.add(cloud(44));
    const wseeds = seedList(44, 479);
    glints(scene);
    const state = scene.label('Schütteln!', [0, 1.65, 0]);
    const oilLabel = scene.label('Öl schwimmt oben', [0.95, 0.15, 0.5]);
    const waterLabel = scene.label('Wasser unten', [0.95, -1.05, 0.5]);
    return (t) => {
      const q = t % 16;
      const shake = smooth(2, 2.6, q) * (1 - smooth(5.4, 6, q));
      const broken = smooth(2.2, 3.8, q) * (1 - smooth(14, 15, q));
      bottle.pos = [Math.sin(t * 13) * 0.14 * shake, Math.sin(t * 17) * 0.07 * shake, 0];
      bottle.rot = [0, 0, Math.sin(t * 11) * 0.16 * shake];
      let mixedAmount = 0;
      drops.forEach((d, i) => {
        const s = seeds[i];
        const [x, z] = disc(s[0], s[1], 0.82);
        const layered = [x, EDGE + 0.1 + s[2] * (TOP - EDGE - 0.2), z];
        const spread = [x, BOTTOM + 0.2 + s[3] * (TOP - BOTTOM - 0.35), z];
        /* kleine Tropfen steigen langsamer als große */
        const size = 0.08 + s[4] * 0.1;
        const start = 6.3 + s[5] * 1.5;
        const rise = smooth(start, start + 2.2 + (1 - s[4]) * 3, q);
        const k = broken * (1 - rise);
        mixedAmount += k / DROPS;
        const p = V.lerp(layered, spread, k);
        const a = shake * (t * 5 + s[2] * 6);
        d.pos = turn(p, Math.sin(a) * 0.9);
        const visible = clamp(k * 3);
        d.setScale(size * (0.5 + 0.5 * visible));
        d.alpha = visible;
        d.visible = visible > 0.02;
      });
      oilBody.alpha = 1 - mixedAmount;
      oilBody.set(TOP);
      waterBody.set(mix(EDGE, TOP, mixedAmount));
      rim.alpha = 1 - clamp(mixedAmount * 2.5);
      rim.visible = rim.alpha > 0.02;
      wseeds.forEach((s, i) => {
        const [x, z] = disc(s[0], s[1], 0.85);
        blue.set(i, [x + Math.sin(t * 0.9 + s[3] * 9) * 0.05, BOTTOM + 0.1 + s[2] * (EDGE - BOTTOM - 0.2), z], 0.11, '#6ad0ff', 0.55, 'bubble');
      });
      state.setText(q < 2 || q > 14.5 ? 'Öl und Wasser' : q < 6 ? 'Schütteln!' : q < 11 ? 'Die Tropfen steigen auf …' : 'Wieder getrennt');
      const calm = q < 2 || q > 11;
      oilLabel.visible = calm;
      waterLabel.visible = calm;
    };
  }

  WW.addLesson({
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
        scene: mischen, view: { radius: 2.05, pitch: 0.32 },
      },
      {
        title: 'Salz löst sich',
        text: '<p>Gib <b>Salz</b> ins Wasser und rühre um. Bald siehst du es nicht mehr.</p><p>Es ist aber nicht weg! Es hat sich in <b>winzige Teilchen</b> zerteilt, die sich im Wasser verteilen. Man sagt: Das Salz <b>löst sich</b>.</p><p>Eine solche Mischung heißt <b>Lösung</b>.</p>',
        fact: 'Meerwasser ist eine Salzlösung. In einem Liter stecken etwa 35 Gramm Salz.',
        scene: loesen, view: { radius: 2.1, pitch: 0.2 },
      },
      {
        title: 'Sand sinkt nach unten',
        text: '<p><b>Sand</b> löst sich nicht in Wasser. Rührst du um, wirbeln die Körner herum und das Wasser wird <b>trüb</b>.</p><p>Wartest du, sinken die Körner zu Boden. Sie <b>setzen sich ab</b>. Nun kannst du das klare Wasser vorsichtig abgießen.</p>',
        fact: 'Auch in einem See setzen sich Sand und Schlamm am Grund ab.',
        scene: absetzen, view: { radius: 2.1, pitch: 0.24 },
      },
      {
        title: 'Filtern',
        text: '<p>Ein <b>Filter</b> hat ganz viele winzige Löcher.</p><p>Das Wasser passt hindurch. Die <b>Sandkörner</b> sind zu groß und bleiben hängen.</p><p>Gelöste Salzteilchen sind so klein, dass sie <b>mit durch den Filter</b> gehen.</p>',
        fact: 'Beim Kaffeekochen hält ein Filter das Kaffeepulver zurück. Gefiltertes Dreckwasser darfst du trotzdem nicht trinken: Keime können noch darin sein.',
        scene: filtern, view: { radius: 2.2, pitch: 0.14 },
      },
      {
        title: 'Das Salz zurückholen',
        text: '<p>Wie bekommst du das gelöste Salz zurück? Du lässt das Wasser <b>verdampfen</b>.</p><p>Das Wasser entweicht als Dampf in die Luft. Das Salz kann nicht mit. Es bleibt als <b>weiße Kristalle</b> zurück.</p>',
        fact: 'Herd und Feuer nur mit einem Erwachsenen! Ohne Herd geht es auch: Stell einen Teller mit Salzwasser an die Sonne und warte ein paar Tage.',
        scene: eindampfen, view: { radius: 2.2, pitch: 0.3, target: [0, -0.1, 0] },
      },
      {
        title: 'Trennen mit dem Magnet',
        text: '<p>Hier sind <b>Sand</b> und kleine <b>Eisenspäne</b> gemischt.</p><p>Ein <b>Magnet</b> zieht Eisen an, Sand aber nicht. So holst du das Eisen ganz leicht heraus.</p>',
        fact: 'In Müllanlagen fischen riesige Magnete Dosen aus Eisenblech aus dem Abfall.',
        scene: magnet, view: { radius: 2.15, pitch: 0.24 },
      },
      {
        title: 'Öl und Wasser',
        text: '<p>Manche Stoffe wollen sich nicht mischen. Schüttelst du <b>Öl</b> und <b>Wasser</b>, entstehen viele Öltropfen.</p><p>Lässt du die Flasche stehen, steigen sie nach oben. Öl ist <b>leichter</b> als gleich viel Wasser. Darum <b>schwimmt</b> es obenauf.</p>',
        fact: 'Sieh dir eine Salatsoße aus Essig und Öl an: Nach einer Weile trennt sie sich wieder.',
        scene: oel, view: { radius: 2.15, pitch: 0.14 },
      },
    ],
  });
})(window.WW);
