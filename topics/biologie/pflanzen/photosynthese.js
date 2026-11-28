/* Unterthema: Biologie › Pflanzen › Photosynthese */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random, V, M, smooth, mix } = WW;
  const { skin, solid, once, merge, leaf, flower, soil, stemMat, rootMat, sun, beam, water } = models;

  const glints = (scene) => scene.add(bubbles({ count: 20, inner: 4, outer: 7, size: 0.18, color: '#eaffc8', seed: 211, alpha: 0.6 }));
  const ball = () => once('ball40', () => geo.sphere(1, 40));
  const small = () => once('ball16', () => geo.sphere(1, 16));

  /* ---------- Teilchen ---------- */
  const carbonMat = () => once('matC', () => solid('#7c8a92', '#d8e8f0', { emissive: 0.15 }));
  const oxygenMat = () => once('matO', () => solid('#e5685c', '#ffc7ae', { emissive: 0.18 }));

  /* Kohlendioxid CO2: O – C – O in einer Reihe */
  function co2(o = {}) {
    const g = node(o);
    g.add(node({ geo: small(), mat: carbonMat(), scale: 0.85 }));
    g.add(node({ geo: once('co2O', () => merge([-1, 1].map((s) => ({ g: small(), m: M.compose([s * 1.35, 0, 0], [0, 0, 0], [0.8, 0.8, 0.8]) })))), mat: oxygenMat() }));
    return g;
  }

  /* Sauerstoff O2 */
  function o2(o = {}) {
    const g = node(o);
    g.add(node({ geo: once('o2', () => merge([-1, 1].map((s) => ({ g: small(), m: M.compose([s * 0.7, 0, 0], [0, 0, 0], [0.85, 0.85, 0.85]) })))), mat: oxygenMat() }));
    return g;
  }

  /* Traubenzucker, vereinfacht als Sechseck-Ring */
  function sugar(o = {}) {
    const g = node(o);
    const corners = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3), 0]);
    g.add(node({ geo: once('sugarRing', () => merge(corners.map((c, i) => ({ g: geo.tube([c, corners[(i + 1) % 6]], 0.17, 8, 8), m: M.identity() })))), mat: solid('#fff0c8', '#ffffff', { emissive: 0.4 }) }));
    g.add(node({ geo: once('sugarDots', () => merge(corners.map((c) => ({ g: small(), m: M.compose(c, [0, 0, 0], [0.36, 0.36, 0.36]) })))), mat: solid('#ffcc55', '#fff4c0', { emissive: 0.35 }) }));
    const shine = g.add(cloud(1));
    shine.set(0, [0, 0, 0], 4.2, '#ffd870', 0.45);
    return g;
  }

  /* Chloroplast (Länge 2.8) mit Stapeln aus Blattgrün */
  function chloroplast(o = {}) {
    const g = node(o);
    g.add(node({ geo: once('chloroOuter', () => geo.capsule(1.5, 0.75, 0.12)), mat: skin('#6cc050', '#dcffa8', 0.14, { cut: [0, 0, 1, 0.18], rimAlpha: 0.7 }), order: 0.4 }));
    const stacks = once('grana', () => {
      const disc = geo.lathe([[0.001, -0.04], [0.18, -0.04], [0.21, 0], [0.18, 0.04], [0.001, 0.04]], 20);
      return merge([[-0.9, -0.15, 5], [-0.4, 0.12, 6], [0.12, -0.12, 4], [0.62, 0.1, 6], [1.05, -0.1, 4]].flatMap(([x, y, n]) =>
        Array.from({ length: n }, (_, i) => ({ g: disc, m: M.compose([x, y + (i - (n - 1) / 2) * 0.115, -0.15], [0.12, 0, 0], [1, 1, 1]) }))));
    });
    g.discMat = solid('#3fa83a', '#c8ff90', { emissive: 0.2 });
    g.add(node({ geo: stacks, mat: g.discMat }));
    return g;
  }

  /* Einfache Pflanze im Boden */
  function bigPlant(scene) {
    soil(scene, -1.2, 1.5, 5);
    scene.add(node({ geo: once('photoStem', () => geo.tube([[0, -1.5, 0], [0.12, -0.5, 0], [-0.05, 0.5, 0], [0, 1.35, 0]], 0.1, 48, 10)), mat: stemMat() }));
    [[-0.8, 0.1, 1.15], [-0.25, Math.PI - 0.15, 1.25], [0.4, -0.4, 1.05], [0.85, Math.PI + 0.45, 0.9]].forEach(([y, a, s]) =>
      scene.add(leaf({ pos: [0.02, y, 0], rot: [0.35, a, 0.28], scale: s })));
    scene.add(flower({ pos: [0, 1.35, 0], scale: 0.55, rot: [0.5, 0, 0] }));
    [[-0.8, -2.45], [0.05, -2.6], [0.85, -2.4]].forEach(([x, y], i) =>
      scene.add(node({ geo: once('photoRoot' + i, () => geo.tube([[0, -1.4, 0], [x * 0.4, -1.8, 0.1], [x, y, 0.1]], 0.05, 24, 8)), mat: rootMat() })));
  }

  /* Teilchenstrom entlang eines Weges von a über b nach c */
  function stream(scene, count, make, path, { speed = 0.18, spin = 1, wobble = 0.2, phase = 0 } = {}) {
    const items = Array.from({ length: count }, () => scene.add(make()));
    return (t, strength = 1) => items.forEach((n, i) => {
      const f = (i / count + t * speed + phase) % 1;
      const a = V.lerp(path[0], path[1], f), b = V.lerp(path[1], path[2], f);
      n.pos = V.add(V.lerp(a, b, f), [0, Math.sin(t * 2 + i * 2) * wobble, Math.cos(t * 1.6 + i) * wobble]);
      n.rot = [i + t * spin, i * 2 + t * spin * 0.6, i];
      n.alpha = Math.min(1, Math.sin(f * Math.PI) * 2.5) * strength;
    });
  }

  /* ---------- 1. Selbst kochen ---------- */
  function koechin(scene) {
    bigPlant(scene);
    const s = scene.add(sun({ pos: [-2.8, 1.6, -0.6], scale: 0.45 }));
    const rays = [[-1.0, 0.1], [-0.5, 0.75], [-0.2, 1.4]].map((p) => ({ p, b: scene.add(beam('#ffd27a', 0.028)) }));
    glints(scene);
    scene.label('Sonne', s, [0, 1.2, 0]);
    scene.label('Grüne Blätter', [1.15, -0.05, 0.3]);
    return (t) => rays.forEach(({ p, b }) => b.set(s.pos, [p[0], p[1], 0], smooth(0.3, 2.5, t), 0.85, t));
  }

  /* ---------- 2. Blattgrün ---------- */
  function blattgruen(scene) {
    const big = scene.add(leaf({ pos: [-3.1, -0.9, 0], rot: [1.15, 0, 0.12], scale: 1.7 }));
    const cellPos = [1.75, 0.45, 0.2];
    const cellNode = scene.add(node({ pos: cellPos }));
    cellNode.add(node({ geo: once('leafCell', () => geo.roundedBox(2.5, 2.5, 1.5, 0.35)), mat: skin('#a8d878', '#e8ffc0', 0.12, { rimAlpha: 0.55 }), order: 0.5 }));
    const green = [[-0.55, 0.6, 0.3], [0.5, 0.35, -0.2], [-0.3, -0.35, -0.2], [0.55, -0.6, 0.35], [0.35, 0.85, 0.25], [-0.75, -0.8, 0.25]]
      .map((p, i) => cellNode.add(chloroplast({ pos: p, scale: 0.24, rot: [0, 0, i * 1.1] })));
    cellNode.add(node({ geo: ball(), mat: skin('#b9789a', '#ffc8d8', 0.5), pos: [0.1, 0.05, -0.25], scale: 0.3 }));
    const spot = [-1.3, -0.45, 0.35];
    [[0.55, 1.65, 0.2], [0.55, -0.75, 0.2]].forEach((p) => scene.add(node({ geo: geo.tube([spot, p], 0.012, 20, 6), mat: skin('#d9eef5', '#ffffff', 0.35, { emissive: 0.4 }) })));
    const marker = scene.add(cloud(1));
    glints(scene);
    scene.label('Blatt', big, [0.55, 0.3, -0.2]);
    scene.label('Eine Blattzelle', cellNode, [0, 1.3, 0.3]);
    scene.label('Chloroplast', green[3], [0, -0.6, 0.5]);
    return (t) => {
      cellNode.rot[1] = Math.sin(t * 0.4) * 0.3;
      green.forEach((g, i) => { g.rot[2] = i * 1.1 + Math.sin(t * 0.5 + i) * 0.4; });
      marker.set(0, spot, 0.4 + 0.2 * Math.sin(t * 3), '#fff2b0', 0.9);
    };
  }

  /* ---------- 3. Zutaten ---------- */
  function zutaten(scene) {
    bigPlant(scene);
    const s = scene.add(sun({ pos: [-2.8, 1.65, -0.6], scale: 0.42 }));
    const rays = [[-0.75, 0.05], [-0.35, 0.8]].map((p) => ({ p, b: scene.add(beam('#ffd27a', 0.028)) }));
    const gas = stream(scene, 8, () => co2({ scale: 0.1 }), [[3.4, 1.2, 0.3], [2.3, 0.2, 0.5], [0.8, -0.2, 0.4]], { speed: 0.13 });
    const drink = stream(scene, 12, () => water({ scale: 0.085 }), [[-1.6, -2.4, 0.4], [0.55, -1.7, 0.4], [0.05, 0.15, 0.2]], { speed: 0.12, wobble: 0.05 });
    glints(scene);
    scene.label('Sonnenlicht', s, [0, 1.15, 0]);
    scene.label('Kohlendioxid aus der Luft', [2.2, 0.9, 0.3]);
    scene.label('Wasser aus der Erde', [-1.2, -2.15, 0.5]);
    return (t) => {
      rays.forEach(({ p, b }) => b.set(s.pos, [p[0], p[1], 0], 1, 0.8, t));
      gas(t);
      drink(t);
    };
  }

  /* ---------- 4. Spaltöffnungen ---------- */
  function spalten(scene) {
    const surfaceMat = skin('#3f8a34', '#7cc060', 0.5, { noise: 0.6, noiseScale: 2.5, rimAlpha: 0.15, spec: 0.1 });
    /* dunkle Öffnung zwischen den beiden Schließzellen */
    scene.add(node({ geo: ball(), mat: mat({ color: '#07140a', flat: true }), pos: [0, -0.72, 0], scale: [0.75, 0.08, 0.5] }));
    scene.add(node({ geo: once('skinPatch', () => geo.computeNormals(geo.surface((u, v) => {
      const a = u * Math.PI * 2, d = mix(0.85, 3.4, v);
      const x = Math.cos(a) * d * 1.05, z = -Math.sin(a) * d * 0.75;
      return [x, -0.7 + 0.08 * Math.sin(x * 2.3) * Math.cos(z * 2.7) * v - 0.04 * d * d, z];
    }, 72, 16))), mat: surfaceMat }));
    const lips = [-1, 1].map((s) => scene.add(node({
      geo: once('lip', () => geo.tube([[-0.85, 0, 0], [-0.45, 0.08, 0.28], [0, 0.1, 0.36], [0.45, 0.08, 0.28], [0.85, 0, 0]], (v) => 0.08 + 0.12 * Math.sin(v * Math.PI), 48, 14)),
      mat: mat({ color: '#6fae3c', rim: '#c8f088', noise: 0.3, noiseScale: 6, spec: 0.25 }), pos: [0, -0.68, 0], scale: [1, 1, s],
    })));
    const gasIn = stream(scene, 7, () => co2({ scale: 0.12 }), [[2.9, 2.0, 0.4], [0.5, 1.2, 0], [0, -1.7, 0]], { speed: 0.14, wobble: 0.08 });
    const gasOut = stream(scene, 7, () => o2({ scale: 0.12 }), [[0, -1.7, 0], [-0.5, 1.2, 0], [-2.9, 2.0, 0.3]], { speed: 0.14, wobble: 0.08, phase: 0.07 });
    glints(scene);
    scene.label('Spaltöffnung', [0.75, -0.55, 0.45]);
    scene.label('Kohlendioxid hinein', [1.9, 1.55, 0.3]);
    scene.label('Sauerstoff hinaus', [-1.9, 1.55, 0.2]);
    return (t) => {
      const open = 0.24 + 0.12 * Math.sin(t * 0.9);
      lips.forEach((l, i) => { l.pos = [0, -0.68, (i ? 1 : -1) * open]; });
      gasIn(t);
      gasOut(t);
    };
  }

  /* ---------- 5. Die Zuckerfabrik ---------- */
  function fabrik(scene) {
    const c = scene.add(chloroplast({ scale: 1.35 }));
    const glow = scene.add(cloud(1));
    const rays = [-0.9, 0, 0.9].map((x) => ({ x, b: scene.add(beam('#ffd27a', 0.03)) }));
    const inW = Array.from({ length: 6 }, () => scene.add(water({ scale: 0.13 })));
    const inC = Array.from({ length: 6 }, () => scene.add(co2({ scale: 0.12 })));
    const outO = Array.from({ length: 6 }, () => scene.add(o2({ scale: 0.13 })));
    const z = scene.add(sugar());
    glints(scene);
    const w = scene.label('6 × Wasser', [-2.35, -1.55, 0.3]);
    const k = scene.label('6 × Kohlendioxid', [2.2, -1.55, 0.3]);
    scene.label('Sonnenlicht', [0, 2.1, 0]);
    const zl = scene.label('Zucker', z, [0, 1.2, 0]);
    const ol = scene.label('6 × Sauerstoff', [2.3, 1.2, 0.2]);
    return (t) => {
      const q = t % 13;
      const fade = 1 - smooth(12.2, 13, q);
      const eat = (list, side) => list.forEach((n, i) => {
        const home = [side * (1.9 + (i % 3) * 0.42), -0.55 - Math.floor(i / 3) * 0.5 + Math.sin(t * 2 + i) * 0.06, 0.4];
        const p = smooth(2 + i * 0.25, 4.5 + i * 0.25, q);
        n.pos = V.lerp(home, [side * 0.35, -0.1, 0.1], p);
        n.rot = [t * 0.6 + i, i, t * 0.4];
        n.alpha = smooth(0.2, 1, q) * (1 - smooth(0.75, 1, p));
      });
      eat(inW, -1);
      eat(inC, 1);
      rays.forEach(({ x, b }) => b.set([x * 1.6, 2.6, 0], [x * 0.8, 0.45, 0.1], smooth(0.8, 2.5, q), fade, t));
      const work = smooth(3.5, 5.5, q) * (1 - smooth(8, 9.5, q));
      glow.set(0, [0, 0, 0.1], 4.5, '#d8ff70', work * (0.4 + 0.12 * Math.sin(t * 8)));
      c.discMat.emissive = 0.2 + work * 0.55;
      const made = smooth(6.5, 9.5, q);
      z.pos = V.lerp([0, 0, 0.3], [0, -1.65, 0.7], made);
      z.setScale(0.05 + made * 0.45);
      z.rot[2] = t * 0.3;
      z.alpha = smooth(6.5, 7.2, q) * fade;
      outO.forEach((n, i) => {
        const p = smooth(6.8 + i * 0.3, 9.2 + i * 0.3, q);
        n.pos = V.lerp([0.2, 0.2, 0.3], [1.5 + (i % 3) * 0.6, 0.65 + Math.floor(i / 3) * 0.55, 0.4], p);
        n.rot = [i, t * 0.5, i * 2];
        n.alpha = smooth(0, 0.15, p) * fade;
      });
      w.visible = k.visible = q > 0.8 && q < 3.8;
      zl.visible = made > 0.7 && q < 12.2;
      ol.visible = q > 9.2 && q < 12.2;
    };
  }

  /* ---------- 6. Wohin mit dem Zucker ---------- */
  function vorrat(scene) {
    bigPlant(scene);
    scene.add(sun({ pos: [-2.8, 2.1, -0.6], scale: 0.4 }));
    const paths = [
      [[-1.0, -0.15, 0.4], [0.25, -0.5, 0.35], [0.1, -2.3, 0.4]],
      [[1.1, -0.6, 0.4], [-0.1, 0.4, 0.35], [0.05, 1.4, 0.5]],
      [[0.95, 0.65, 0.4], [-0.15, 0.2, 0.35], [-0.75, -2.3, 0.4]],
    ].map((p, i) => stream(scene, 4, () => sugar({ scale: 0.12 }), p, { speed: 0.13, spin: 0.5, wobble: 0.02, phase: i * 0.09 }));
    glints(scene);
    scene.label('Zucker aus dem Blatt', [-1.5, 0.15, 0.4]);
    scene.label('Kraft für die Blüte', [0.7, 1.75, 0.4]);
    scene.label('Vorrat in der Wurzel', [0.7, -2.15, 0.5]);
    return (t) => paths.forEach((p) => p(t));
  }

  /* ---------- 7. Wir atmen ---------- */
  function atmen(scene) {
    const tree = scene.add(node({ pos: [-2.1, 0, 0] }));
    tree.add(node({ geo: once('trunk', () => geo.tube([[0, -2.0, 0], [0.05, -1.0, 0], [-0.03, 0, 0], [0, 0.6, 0]], (v) => 0.3 - 0.14 * v, 32, 12)), mat: solid('#8a6038', '#e0b080') }));
    const crown = once('crown', () => geo.sphere(1, 32, geo.wobble(0.14, 4, 19)));
    [[0, 0.95, 0, 1.15], [-0.65, 0.4, 0.2, 0.7], [0.7, 0.45, -0.1, 0.75]].forEach(([x, y, z, s]) =>
      tree.add(node({ geo: crown, mat: skin('#5fb54a', '#d8ff9c', 0.45, { emissive: 0.12, noise: 0.5, noiseScale: 5 }), pos: [x, y, z], scale: s })));
    /* Ein freundliches, leuchtendes Kind */
    const child = scene.add(node({ pos: [2.2, -0.3, 0] }));
    const body = skin('#f0a870', '#ffe4c8', 0.6, { emissive: 0.15 });
    child.add(node({ geo: ball(), mat: body, pos: [0, 0.65, 0], scale: 0.55 }));
    child.add(node({ geo: once('torso', () => geo.lathe([[0.001, -0.95], [0.52, -0.9], [0.45, -0.3], [0.3, 0.1], [0.001, 0.18]], 28)), mat: body }));
    [-1, 1].forEach((s) => {
      child.add(node({ geo: once('childLeg' + s, () => geo.tube([[s * 0.22, -0.85, 0], [s * 0.25, -1.3, 0], [s * 0.28, -1.7, 0.05]], 0.13, 16, 10)), mat: body }));
      child.add(node({ geo: once('childArm' + s, () => geo.tube([[s * 0.28, -0.05, 0], [s * 0.6, -0.35, 0.1], [s * 0.72, -0.75, 0.15]], 0.1, 16, 10)), mat: body }));
      child.add(node({ geo: small(), mat: mat({ color: '#2a1c18', spec: 0.9 }), pos: [-0.18 + s * 0.13, 0.72, 0.51], scale: 0.055 }));
    });
    child.add(node({ geo: once('smile', () => geo.tube([[-0.36, 0.52, 0.47], [-0.18, 0.42, 0.55], [0, 0.52, 0.5]], 0.028, 16, 6)), mat: mat({ color: '#8a3a30' }) }));
    const give = stream(scene, 8, () => o2({ scale: 0.12 }), [[-1.1, 1.0, 0.5], [0.3, 2.2, 0.3], [1.75, 0.45, 0.6]], { speed: 0.13 });
    const take = stream(scene, 8, () => co2({ scale: 0.095 }), [[1.75, 0.2, 0.6], [0.1, -1.7, 0.4], [-1.3, 0.1, 0.5]], { speed: 0.13 });
    glints(scene);
    scene.label('Sauerstoff für uns', [0.15, 1.65, 0.4]);
    scene.label('Kohlendioxid für den Baum', [-0.05, -1.05, 0.5]);
    return (t) => {
      child.pos[1] = -0.3 + Math.sin(t * 1.6) * 0.03;
      give(t);
      take(t);
    };
  }

  const plantView = { radius: 2.9, pitch: 0.1, target: [0, -0.2, 0] };

  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'photosynthese',
    title: 'Photosynthese',
    summary: 'Wie Pflanzen aus Licht Essen machen',
    view: { radius: 1.8 },
    art: (scene) => {
      const l = scene.add(leaf({ scale: 2.2, pos: [-1.4, -0.45, 0], rot: [0.95, 0, 0.35] }));
      scene.add(bubbles({ count: 30, inner: 2.0, outer: 4.2, size: 0.24, color: '#f2ffc0', seed: 223 }));
      return (t) => { l.rot[0] = 0.95 + Math.sin(t * 0.5) * 0.2; };
    },
    steps: [
      {
        title: 'Pflanzen kochen selbst',
        text: '<p>Du musst essen, um Kraft zu bekommen. Pflanzen machen sich ihr Essen <b>selbst</b>!</p><p>Das geschieht vor allem in den <b>grünen Blättern</b>, mit Hilfe von Sonnenlicht. Es heißt <b>Photosynthese</b>.</p>',
        fact: '„Photo“ heißt Licht und „Synthese“ heißt Zusammensetzen.',
        scene: koechin, view: plantView,
      },
      {
        title: 'Das Geheimnis ist grün',
        text: '<p>Ein Blatt besteht aus vielen Zellen. Darin schwimmen kleine grüne Körner: die <b>Chloroplasten</b>.</p><p>Sie enthalten <b>Blattgrün</b>. Es fängt das Sonnenlicht ein.</p>',
        fact: 'Das Blattgrün heißt auch Chlorophyll. Es verschluckt vor allem rotes und blaues Licht. Grün wirft es eher zurück – darum sehen Blätter grün aus.',
        scene: blattgruen, view: { radius: 2.9, pitch: 0.08, target: [0, 0.1, 0] },
      },
      {
        title: 'Drei Zutaten',
        text: '<p>Zum Kochen braucht die Pflanze:</p><ul><li><b>Wasser</b> aus der Erde</li><li><b>Kohlendioxid</b>, ein Gas aus der Luft</li><li><b>Sonnenlicht</b> als Energie</li></ul>',
        fact: 'Auch du atmest Kohlendioxid aus.',
        scene: zutaten, view: { radius: 3.1, pitch: 0.08, target: [0.1, -0.1, 0] },
      },
      {
        title: 'Kleine Türen im Blatt',
        text: '<p>An der Unterseite haben Blätter winzige Öffnungen: die <b>Spaltöffnungen</b>.</p><p>Durch sie kommt <b>Kohlendioxid</b> hinein und <b>Sauerstoff</b> hinaus. Sie können sich öffnen und schließen.</p>',
        fact: 'Auf der Fläche eines Fingernagels hat ein Blatt oft Tausende solcher Öffnungen. Bei Trockenheit schließt die Pflanze sie, um Wasser zu sparen.',
        scene: spalten, view: { radius: 2.7, pitch: 0.68, target: [0, 0.1, 0] },
      },
      {
        title: 'Die Zuckerfabrik',
        text: '<p>Im Chloroplast werden die Teilchen mit der Kraft des Lichts <b>umgebaut</b>.</p><p>Aus 6 Wasser und 6 Kohlendioxid entstehen <b>1 Traubenzucker</b> und <b>6 Sauerstoff</b>.</p>',
        fact: 'Forscher schreiben das so: 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. Das Bild zeigt es stark vereinfacht.',
        scene: fabrik, view: { radius: 2.9, pitch: 0.06 },
      },
      {
        title: 'Wohin mit dem Zucker?',
        text: '<p>Der <b>Zucker</b> wandert durch die Pflanze. Er gibt ihr Kraft zum Wachsen und Blühen.</p><p>Was übrig bleibt, speichert sie als Vorrat, oft als <b>Stärke</b>, in Wurzeln, Knollen oder Samen.</p>',
        fact: 'Kartoffeln, Reis und Getreide stecken voller Stärke. Wenn du sie isst, bekommst du Energie, die einmal Sonnenlicht war.',
        scene: vorrat, view: plantView,
      },
      {
        title: 'Danke, Pflanzen!',
        text: '<p>Bei der Photosynthese geben Pflanzen <b>Sauerstoff</b> ab. Den brauchen Menschen und Tiere zum Atmen.</p><p>Wir atmen <b>Kohlendioxid</b> aus, und das nutzen wieder die Pflanzen.</p>',
        fact: 'Pflanzen atmen selbst auch, Tag und Nacht. Bei Licht stellen sie aber meist viel mehr Sauerstoff her, als sie verbrauchen. Ein großer Teil kommt auch von winzigen Algen im Meer.',
        scene: atmen, view: { radius: 3.1, pitch: 0.06 },
      },
    ],
  });
})(window.WW);
