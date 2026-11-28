/* Unterthema: Biologie › Pflanzen › Vermehren */
(function (WW) {
  'use strict';
  const { models, geo, node, cloud, bubbles, random, V, M, smooth, mix, sphereDirections } = WW;
  const { skin, solid, once, merge, leaf, flower, bee, soil, growTube, along, stemMat, rootMat } = models;

  const glints = (scene) => scene.add(bubbles({ count: 20, inner: 4, outer: 7, size: 0.18, color: '#ffe8c8', seed: 181, alpha: 0.6 }));
  const ball = () => once('ball40', () => geo.sphere(1, 40));

  function stalk(scene, top, bottom = -2.6) {
    scene.add(node({ geo: geo.tube([[top[0] * 0.7, bottom, top[2]], [top[0] + 0.12, (top[1] + bottom) / 2, top[2]], top], 0.09, 40, 10), mat: stemMat() }));
    scene.add(leaf({ pos: [top[0] + 0.08, (top[1] + bottom) / 2, top[2]], rot: [0.3, top[0] > 0 ? 0.2 : Math.PI - 0.2, 0.35], scale: 0.8 }));
  }

  /* Pollenkörner, die an etwas hängen */
  function dust(scene, count, seed) {
    const c = scene.add(cloud(count));
    const r = random(seed);
    const offsets = Array.from({ length: count }, () => V.mul(V.norm([r() - 0.5, r() - 0.5, r() - 0.5]), 0.12 + r() * 0.25));
    return { c, set: (i, center, alpha = 1, spread = 1) => c.set(i, V.add(center, V.mul(offsets[i], spread)), 0.13, '#ffd23f', alpha, 'bubble'), count };
  }

  /* ---------- 1. Die Blüte ---------- */
  function bluete(scene) {
    const f = scene.add(flower({ pos: [0, -0.8, 0], scale: 1.75 }));
    stalk(scene, [0, -0.8, 0]);
    glints(scene);
    scene.label('Blütenblatt', [-2.0, -0.2, 0.4]);
    scene.label('Staubblatt mit Pollen', [-0.85, 0.65, 0.35]);
    scene.label('Stempel mit Narbe', f, [0, 1.12, 0]);
    scene.label('Fruchtknoten', f, [0.1, 0.05, 0.3]);
    return (t) => { f.rot[1] = Math.sin(t * 0.3) * 0.35; };
  }

  /* ---------- 2. Die Biene kommt ---------- */
  function besuch(scene) {
    scene.add(flower({ pos: [0, -1.0, 0], scale: 1.6 }));
    stalk(scene, [0, -1.0, 0]);
    const b = scene.add(bee({ scale: 0.95 }));
    const pollen = dust(scene, 24, 191);
    glints(scene);
    const l = scene.label('Biene', b, [0, 0.7, 0]);
    return (t) => {
      const q = t % 11;
      const come = smooth(0.4, 4, q), leave = smooth(8.5, 11, q);
      const pos = [mix(mix(3.6, 0.55, come), -3.8, leave), mix(mix(2.2, 0.75, come), 2.0, leave) + Math.sin(t * 5) * 0.07, 0.6];
      b.pos = pos;
      b.rot = [0, Math.PI, mix(0.15, -0.25, come * (1 - leave))];
      b.set(t);
      const stick = smooth(4.5, 7.5, q);
      for (let i = 0; i < pollen.count; i++) {
        const s = (i / pollen.count) * 0.7;
        const k = smooth(s, s + 0.3, stick);
        const a = i * 0.9;
        pollen.set(i, V.lerp([Math.cos(a) * 0.82, 0.32, Math.sin(a) * 0.82], V.add(pos, [0.15, -0.1, 0]), k), 1 - smooth(10.5, 11, q), k);
      }
      l.setText(q > 5.5 && q < 9 ? 'Pollen bleibt hängen' : 'Biene');
    };
  }

  /* ---------- 3. Bestäubung ---------- */
  function bestaeubung(scene) {
    const left = [-2.0, -0.9, 0], right = [1.8, -0.9, 0];
    scene.add(flower({ pos: left, scale: 1.05 }));
    const b2 = scene.add(flower({ pos: right, scale: 1.05, color: '#f7b0c0' }));
    stalk(scene, left);
    stalk(scene, right);
    const b = scene.add(bee({ scale: 0.7 }));
    const pollen = dust(scene, 22, 193);
    const flash = scene.add(cloud(1));
    glints(scene);
    scene.label('Erste Blüte', [-2.0, -1.35, 0.8]);
    scene.label('Zweite Blüte', [1.8, -1.35, 0.8]);
    const n = scene.label('Pollen auf der Narbe!', b2, [0, 1.1, 0]);
    const stigma = [1.8, 0.23, 0];
    return (t) => {
      const q = t % 11;
      const fly = smooth(1.2, 5.5, q), away = smooth(8, 11, q);
      const pos = [mix(mix(-2.0, 1.55, fly), 3.8, away), 0.65 + Math.sin(fly * Math.PI) * 1.1 + away * 1.5 + Math.sin(t * 5) * 0.06, 0.15];
      b.pos = pos;
      b.set(t);
      const drop = smooth(5.8, 7.4, q);
      for (let i = 0; i < pollen.count; i++) {
        const stays = i % 2 === 0;
        const carried = V.add(pos, [0, -0.2, 0]);
        pollen.set(i, stays ? V.lerp(carried, stigma, drop) : carried, 1 - smooth(10.4, 11, q), stays ? mix(1, 0.45, drop) : 1);
      }
      flash.set(0, stigma, 1.3, '#fff2a0', smooth(6.8, 7.4, q) * (1 - smooth(8, 9.5, q)) * 0.8);
      n.visible = q > 7;
    };
  }

  /* ---------- 4. Befruchtung (Stempel aufgeschnitten) ---------- */
  function befruchtung(scene) {
    scene.add(node({ geo: ball(), mat: skin('#8cc860', '#e8ffb8', 0.16, { cut: [0, 0, 1, 0.15], rimAlpha: 0.7 }), pos: [0, -1.0, 0], scale: [1.35, 1.25, 1.1], order: 0.5 }));
    scene.add(node({ geo: once('bigStyle', () => geo.lathe([[0.62, 0], [0.32, 0.4], [0.25, 1.4], [0.27, 2.1], [0.55, 2.35], [0.5, 2.5], [0.001, 2.55]], 32)), mat: skin('#a8d870', '#f0ffc8', 0.14, { rimAlpha: 0.6 }), pos: [0, 0.05, 0], order: 0.6 }));
    const egg = scene.add(node({ geo: ball(), mat: solid('#f0d9a8', '#ffffff', { emissive: 0.15 }), pos: [0, -1.15, 0], scale: [0.42, 0.5, 0.42] }));
    const grain = scene.add(node({ geo: ball(), mat: solid('#ffc933', '#fff2b0', { emissive: 0.35, noise: 0.5, noiseScale: 8 }), pos: [0.12, 2.75, 0.1], scale: 0.24 }));
    const path = [[0.1, 2.55, 0.1], [0.02, 1.8, 0.1], [0.08, 0.9, 0.08], [-0.03, 0.1, 0.1], [0, -0.7, 0.1]];
    const tube = scene.add(growTube(path, 0.07, solid('#ffe070', '#fffbe0', { emissive: 0.35 })));
    const spark = scene.add(cloud(2));
    glints(scene);
    scene.label('Pollenkorn', grain, [0.9, 0.2, 0]);
    scene.label('Pollenschlauch', [0.1, 1.2, 0.3]);
    const e = scene.label('Eizelle', [-0.4, -1.15, 0.5]);
    return (t) => {
      const q = t % 11;
      const g = smooth(1, 6.5, q) * (1 - smooth(10.3, 11, q));
      tube.set(g);
      spark.set(0, along(path, g), 0.7, '#fff4b0', g > 0.02 && g < 0.99 ? 0.9 : 0);
      const done = smooth(6.6, 7.6, q) * (1 - smooth(10.3, 11, q));
      egg.mat.emissive = 0.15 + done * 0.65;
      egg.setScale([0.42 + done * 0.08, 0.5 + done * 0.08, 0.42 + done * 0.08]);
      spark.set(1, egg.pos, 2.8, '#ffdf80', done * (0.5 + 0.12 * Math.sin(t * 5)));
      e.setText(done > 0.5 ? 'Befruchtet!' : 'Eizelle');
    };
  }

  /* ---------- 5. Frucht und Samen ---------- */
  function frucht(scene) {
    const f = scene.add(flower({ pos: [0, 0.2, 0], scale: 1.3, color: '#fbe9ef' }));
    scene.add(node({ geo: once('twig', () => geo.tube([[-2.6, 2.2, -0.3], [-1.2, 1.2, -0.1], [-0.4, 0.55, 0], [0, 0.2, 0]], 0.09, 40, 10)), mat: solid('#8a6038', '#e0b080') }));
    scene.add(leaf({ pos: [-1.2, 1.2, -0.1], rot: [0.5, Math.PI - 0.6, -0.2], scale: 1.05 }));
    const cherry = scene.add(node({ pos: [0, 0.2, 0] }));
    const skinMat = skin('#8cc860', '#ffd0c0', 0.4, { emissive: 0.12 });
    const flesh = cherry.add(node({ geo: ball(), mat: skinMat, order: 0.5 }));
    const stone = cherry.add(node({ geo: ball(), mat: solid('#d8a868', '#fff0d0', { emissive: 0.2, noise: 0.35, noiseScale: 5 }), scale: [0.3, 0.38, 0.3] }));
    glints(scene);
    const l = scene.label('Kirschblüte', [0, 1.85, 0]);
    const s = scene.label('Kern mit Samen', cherry, [0.15, -0.2, 0.4]);
    const green = [0.55, 0.78, 0.38], red = [0.78, 0.07, 0.12];
    return (t) => {
      const q = t % 13;
      const back = smooth(12.2, 13, q);
      const fall = smooth(1.2, 4.5, q) * (1 - back);
      f.petals.forEach((p, i) => { p.pos = [0.2 + fall * (0.6 + i * 0.1), -fall * fall * (2.6 + (i % 3) * 0.5), 0]; p.rot = [fall * i, 0, 0.25 - fall * 1.5]; });
      f.petalMat.opacity = 0.55 * (1 - smooth(3.2, 4.5, q) * (1 - back));
      f.petalMat.rimAlpha = 0.35 * (1 - smooth(3.2, 4.5, q) * (1 - back));
      const old = smooth(2, 4, q) * (1 - back);
      [f.stamens, f.style, f.stigma, f.ovary, f.egg].forEach((n) => { n.alpha = 1 - old; });
      const grow = smooth(2.8, 8, q) * (1 - back);
      cherry.setScale(0.25 + grow * 0.95);
      cherry.pos = [0, mix(0.35, -0.65, grow), 0];
      cherry.alpha = smooth(2.2, 3.2, q) * (1 - back);
      skinMat.color = V.lerp(green, red, smooth(6, 9.5, q));
      flesh.setScale(1);
      stone.alpha = 1;
      l.setText(q < 2 ? 'Kirschblüte' : q < 6 ? 'Der Fruchtknoten wächst' : 'Reife Kirsche');
      s.visible = grow > 0.8;
    };
  }

  /* ---------- 6. Samen reisen ---------- */
  function reisen(scene) {
    const head = [-1.3, 0.2, 0];
    stalk(scene, head, -2.7);
    scene.add(node({ geo: ball(), mat: solid('#c8b078', '#fff0c8', { emissive: 0.15 }), pos: head, scale: 0.28 }));
    const part = once('pappus', () => merge([
      { g: geo.tube([[0, 0, 0], [0, 0.3, 0], [0, 0.62, 0]], 0.012, 8, 5), m: M.identity() },
      ...Array.from({ length: 8 }, (_, i) => {
        const a = i * Math.PI / 4;
        return { g: geo.tube([[0, 0.62, 0], [Math.cos(a) * 0.12, 0.76, Math.sin(a) * 0.12], [Math.cos(a) * 0.27, 0.82, Math.sin(a) * 0.27]], 0.008, 8, 4), m: M.identity() };
      }),
    ]));
    const fluff = solid('#e8f4f8', '#ffffff', { emissive: 0.3 });
    const seedMat = solid('#a87848', '#f0d0a0', { emissive: 0.15 });
    const r = random(197);
    const seeds = sphereDirections(46).map((d, i) => {
      const s = scene.add(node({ dir: d }));
      s.add(node({ geo: part, mat: fluff }));
      s.add(node({ geo: ball(), mat: seedMat, pos: [0, 0.02, 0], scale: [0.04, 0.12, 0.04] }));
      return { n: s, d, leaves: i % 2 === 0 || d[0] > 0.55, delay: 1.2 + r() * 4.5, lift: r(), z: r() - 0.5, basis: s.basis };
    });
    const wind = scene.add(cloud(30));
    glints(scene);
    scene.label('Pusteblume', head, [0, 1.35, 0]);
    const w = scene.label('Der Wind trägt sie fort', [1.6, 1.9, 0]);
    return (t) => {
      const q = t % 13;
      const back = smooth(12.2, 13, q);
      seeds.forEach((s, i) => {
        const g = s.leaves ? smooth(s.delay, s.delay + 5.5, q) : 0;
        const rest = V.add(head, V.mul(s.d, 0.25));
        const flown = [head[0] + g * (3.2 + s.lift * 2.2), head[1] + s.d[1] * (0.5 + g) + Math.sin(g * 5 + i) * 0.35 * g + (s.lift - 0.4) * 2 * g, s.d[2] * 0.4 + s.z * 2 * g];
        s.n.pos = g > 0 ? V.lerp(rest, flown, Math.min(1, g * 4)) : rest;
        s.n.basis = g > 0.12 ? M.identity() : s.basis;
        s.n.rot = g > 0.12 ? [Math.sin(t * 2 + i) * 0.3, i, Math.sin(t * 1.7 + i) * 0.3 - 0.2] : [0, 0, 0];
        s.n.alpha = s.leaves ? (1 - smooth(0.85, 1, g)) * (1 - back) + back : 1;
        if (back > 0.5) { s.n.pos = rest; s.n.basis = s.basis; s.n.rot = [0, 0, 0]; }
      });
      for (let i = 0; i < 30; i++) {
        const f = (i / 30 + t * 0.22) % 1;
        wind.set(i, [-4 + f * 8, ((i * 7) % 11) / 11 * 3.4 - 0.9, ((i * 5) % 7) / 7 - 0.5], 0.14, '#cdeeff', Math.sin(f * Math.PI) * smooth(0.5, 1.5, q) * 0.8);
      }
      w.visible = q > 3.5 && q < 11;
    };
  }

  /* ---------- 7. Ohne Samen ---------- */
  function ausleger(scene) {
    soil(scene, -0.9, 1.5, 6.4);
    const plantAt = (x) => {
      const g = scene.add(node({ pos: [x, -0.9, 0] }));
      [0.2, 1.7, 3.1, 4.5, 5.6].forEach((a, i) => g.add(leaf({ pos: [0, 0.12, 0], rot: [0, a, 0.7 + (i % 2) * 0.25], scale: 0.8 })));
      const roots = [[-0.35, -0.55], [0.05, -0.75], [0.4, -0.5]].map(([dx, dy]) => g.add(growTube([[0, 0.05, 0], [dx * 0.5, dy * 0.4, 0], [dx, dy, 0.1]], 0.035, rootMat())));
      return { g, roots };
    };
    const mother = plantAt(-1.9);
    const berry = scene.add(node({ geo: once('berry', () => geo.sphere(1, 32, (d) => 1 + 0.18 * d[1])), mat: solid('#d8283a', '#ff9890', { emissive: 0.12, noise: 0.35, noiseScale: 9, spec: 0.6 }), pos: [-2.35, -0.45, 0.65], scale: [0.24, 0.3, 0.24], rot: [0.3, 0, 0.4] }));
    const runner = scene.add(growTube([[-1.9, -0.75, 0], [-0.9, -0.1, 0.3], [0.2, -0.15, 0.3], [1.2, -0.6, 0.15], [1.8, -0.85, 0]], 0.045, stemMat()));
    const child = plantAt(1.8);
    glints(scene);
    scene.label('Mutterpflanze', mother.g, [0, 1.25, 0]);
    scene.label('Erdbeere', berry, [-0.5, -0.9, 0.5]);
    const r = scene.label('Ausläufer', [-0.3, 0.1, 0.35]);
    const c = scene.label('Neue Pflanze', child.g, [0, 1.2, 0]);
    return (t) => {
      const q = t % 12;
      const back = 1 - smooth(11.2, 12, q);
      mother.roots.forEach((x) => x.set(1));
      const g = smooth(0.8, 5, q) * back;
      runner.set(g);
      const grow = smooth(4.8, 8, q) * back;
      child.g.visible = grow > 0.02;
      child.g.setScale(grow * 0.85);
      child.roots.forEach((x) => x.set(smooth(6, 9, q) * back));
      r.visible = g > 0.6;
      c.visible = grow > 0.6;
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'vermehren',
    title: 'Vermehren',
    summary: 'Blüten, Bienen und Samen',
    view: { radius: 1.8 },
    art: (scene) => {
      const b = scene.add(bee({ scale: 1.9, rot: [0.25, -0.5, 0.15] }));
      scene.add(bubbles({ count: 24, inner: 2.2, outer: 4.5, size: 0.2, color: '#ffe08a', seed: 199 }));
      return (t) => { b.set(t); b.pos = [0, Math.sin(t * 3) * 0.08, 0]; };
    },
    steps: [
      {
        title: 'Die Blüte',
        text: '<p>In der Blüte stecken die Teile, mit denen eine Pflanze Samen macht.</p><p>An den <b>Staubblättern</b> sitzt gelber Blütenstaub, der <b>Pollen</b>. In der Mitte steht der <b>Stempel</b>. Unten in seinem <b>Fruchtknoten</b> wartet eine winzige <b>Eizelle</b>.</p>',
        fact: 'Die bunten Blütenblätter und der Duft sind wie ein Werbeschild: Sie locken Tiere an.',
        scene: bluete, view: { radius: 2.6, pitch: 0.4, target: [0, -0.1, 0] },
      },
      {
        title: 'Besuch von der Biene',
        text: '<p>Die <b>Biene</b> sucht süßen <b>Nektar</b>.</p><p>Beim Trinken bleibt <b>Pollen</b> an ihrem haarigen Körper hängen.</p>',
        fact: 'Auch Hummeln, Schmetterlinge, Käfer und in manchen Ländern Vögel und Fledermäuse helfen den Blüten.',
        scene: besuch, view: { radius: 2.6, pitch: 0.3, target: [0, 0.1, 0] },
      },
      {
        title: 'Bestäubung',
        text: '<p>Die Biene fliegt zur nächsten Blüte derselben Art.</p><p>Dort bleibt etwas Pollen auf der klebrigen <b>Narbe</b> hängen, oben auf dem Stempel. Das heißt <b>Bestäubung</b>.</p>',
        fact: 'Bei Gräsern und vielen Bäumen übernimmt der Wind das Bestäuben.',
        scene: bestaeubung, view: { radius: 2.8, pitch: 0.25, target: [0, 0.05, 0] },
      },
      {
        title: 'Befruchtung',
        text: '<p>Aus dem Pollenkorn wächst ein feiner <b>Schlauch</b> durch den Stempel nach unten.</p><p>Etwas aus dem Pollenkorn wandert hindurch und verschmilzt mit der <b>Eizelle</b>. Das ist die <b>Befruchtung</b>. Jetzt kann ein Samen entstehen.</p>',
        fact: 'Hier ist alles riesig vergrößert. Ein Pollenkorn ist so klein wie ein Staubkorn.',
        scene: befruchtung, view: { radius: 2.7, pitch: 0.06, target: [0, 0.35, 0] },
      },
      {
        title: 'Aus der Blüte wird eine Frucht',
        text: '<p>Die Blütenblätter fallen ab. Der <b>Fruchtknoten</b> wird immer größer und wird zur <b>Frucht</b>, zum Beispiel zu einer Kirsche.</p><p>Innen, im harten Kern, liegt der <b>Samen</b>.</p>',
        fact: 'Ohne Bestäubung gäbe es viel weniger Obst. Deshalb sind Bienen so wichtig.',
        scene: frucht, view: { radius: 2.5, pitch: 0.15, target: [0, 0.1, 0] },
      },
      {
        title: 'Samen gehen auf Reisen',
        text: '<p>Neue Pflanzen brauchen Platz. Darum reisen die Samen fort.</p><p>Die Samen der <b>Pusteblume</b> fliegen mit kleinen Schirmen. Kirschkerne tragen <b>Vögel</b> weiter. Kletten bleiben im <b>Fell</b> von Tieren hängen.</p>',
        fact: 'Die Kokosnuss kann wochenlang über das Meer schwimmen und an einem fernen Strand keimen.',
        scene: reisen, view: { radius: 2.8, pitch: 0.08, target: [0.5, 0.1, 0] },
      },
      {
        title: 'Es geht auch ohne Samen',
        text: '<p>Manche Pflanzen bekommen Nachwuchs auch ohne Blüte und Samen.</p><p>Die Erdbeere schickt lange <b>Ausläufer</b> aus. Wo sie den Boden berühren, wachsen Wurzeln und eine neue Pflanze.</p>',
        fact: 'Aus einer Kartoffelknolle wächst eine neue Kartoffelpflanze. Die kleinen „Augen“ treiben aus.',
        scene: ausleger, view: { radius: 2.9, pitch: 0.25, target: [-0.1, -0.5, 0] },
      },
    ],
  });
})(window.WW);
