/* Unterthema: Physik › Kräfte › Schwerkraft */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, geo, mat, smooth, mix, clamp, random, V } = WW;
  const { skin, solid, once } = models;
  const { ball, box, tube, rod, arrow, child, paint, decor } = kit;

  const PULL = '#ffb450';
  const SUN = [-0.45, 0.45, 0.75];

  /* ---------- Modelle ---------- */
  function apple(parent, scale = 1) {
    const g = parent.add(node({ scale }));
    ball(g, mat({ color: '#c8201e', color2: '#dc5020', blend: 1.6, rim: '#e0685a', emissive: 0.06, spec: 0.4 }), [0, 0, 0], [0.33, 0.3, 0.33]);
    tube(g, [[0, 0.24, 0], [0.02, 0.38, 0], [0.09, 0.46, 0]], 0.028, '#8a5a32');
    ball(g, '#5fae4a', [0.17, 0.38, 0], [0.13, 0.035, 0.08]);
    return g;
  }

  /* Fallen mit kleinem Hüpfer: Höhe über dem Boden nach s Sekunden */
  function fall(h, s, a = 3.2) {
    if (s <= 0) return h;
    const hit = Math.sqrt(2 * h / a);
    if (s < hit) return h - 0.5 * a * s * s;
    const v = a * hit * 0.28, u = s - hit;
    return Math.max(0, v * u - 0.5 * a * u * u);
  }

  /* ---------- 1. Alles fällt nach unten ---------- */
  function faellt(scene) {
    const floor = -1.75;
    box(scene, [5.2, 0.2, 1.5], '#3f6a50', [0, floor - 0.1, 0], 'matte', 0.15);
    const a = apple(scene, 1.15);
    const b = scene.add(node());
    ball(b, '#3f7fd0', [0, 0, 0], 0.4);
    const band = b.add(node({ geo: once('phy-ballring', () => geo.torus(0.4, 0.035, 48, 8)), mat: paint('#ffe08a'), rot: [0.5, 0, 0.3] }));
    const book = scene.add(node());
    box(book, [0.85, 0.28, 0.6], '#9a50a8', [0, 0, 0], 'solid', 0.08);
    box(book, [0.8, 0.18, 0.04], '#d8ccb0', [0.03, 0, 0.3], 'matte', 0.1);
    /* r = Abstand der Mitte zum Boden beim Liegen */
    const items = [
      { g: a, x: -1.6, r: 0.34, start: 0.8, name: 'Apfel' },
      { g: b, x: 0, r: 0.4, start: 1.8, name: 'Ball' },
      { g: book, x: 1.6, r: 0.14, start: 2.8, name: 'Buch' },
    ].map((it) => {
      scene.label(it.name, it.g, [0, 0.38, 0]);
      return { ...it, arrow: arrow(scene, [0, 0, 0], [0, 1, 0], PULL, 0.05) };
    });
    decor(scene, 61);
    scene.label('Boden', [2.2, floor - 0.6, 0.6]);
    return (t) => {
      const q = t % 9;
      /* am Ende wieder hochheben */
      const lift = smooth(7.6, 8.7, q);
      band.rot[1] = Math.min(q, 4) * 0.6;
      items.forEach((it) => {
        const h = 1.4 - floor - it.r;
        const low = fall(h, q - it.start);
        const y = floor + it.r + mix(low, h, lift);
        it.g.pos = [it.x, y, 0];
        it.arrow.set([it.x + 0.62, y + 0.3, 0], [it.x + 0.62, y - 0.55, 0]);
        it.arrow.visible = q > it.start - 0.1 && low > 0.9 && q < 7.6;
      });
    };
  }

  /* ---------- 2. Die Erde zieht an ---------- */
  function mitte(scene) {
    const R = 1.35, drop = 0.75;
    ball(scene, mat({ color: '#2f78b8', color2: '#5fa45c', blend: 2.4, rim: '#6ab8f0', opacity: 0.35, rimAlpha: 0.6, noise: 0.1, spec: 0.15 }), [0, 0, 0], R, 'glass');
    const core = scene.add(cloud(2));
    const drops = [90, 30, -35, -90, -150, 150].map((deg, i) => {
      const d = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180), 0];
      const a = apple(scene, 0.72);
      a.rot[2] = deg * Math.PI / 180 - Math.PI / 2;
      /* gestrichelte Linie zur Mitte */
      const line = Array.from({ length: 6 }, (_, k) => {
        const r0 = 0.22 + k * 0.18;
        return rod(scene, V.mul(d, r0), V.mul(d, r0 + 0.09), 0.018, '#ffe0a0', 'flat');
      });
      return { a, d, i, line, arrow: arrow(scene, [0, 0, 0], [0, 1, 0], PULL, 0.045) };
    });
    decor(scene, 62);
    const c = scene.label('Mittelpunkt', [0, 0, 0.3]);
    scene.label('Erde', [-0.75, -0.75, 0.9]);
    return (t) => {
      const q = t % 9;
      const lift = smooth(7.9, 8.9, q);
      const k = smooth(3.8, 5, q) * (1 - lift);
      drops.forEach(({ a, d, i, line, arrow: ar }) => {
        const low = fall(drop, q - 0.8 - i * 0.25, 1.3);
        const r = R + 0.22 + mix(low, drop, lift);
        a.pos = V.mul(d, r);
        const side = [-d[1] * 0.34, d[0] * 0.34, 0];
        ar.set(V.add(V.mul(d, r + 0.2), side), V.add(V.mul(d, r - 0.36), side));
        ar.visible = q > 0.5 && low > 0.1 && q < 7.9;
        line.forEach((l) => { l.visible = k > 0.05; l.alpha = k; });
      });
      core.set(0, [0, 0, 0], 0.35, '#fff0c0', 1, 'bubble');
      core.set(1, [0, 0, 0], 0.9 + 0.15 * Math.sin(t * 3), '#ffb040', 0.25 + k * 0.45);
      c.visible = true;
    };
  }

  /* ---------- 3. Unten ist überall ---------- */
  function ueberall(scene) {
    const R = 1.25, s = 0.42;
    const earth = scene.add(models.earth({ scale: R, sunDir: SUN }));
    const colors = ['#f0a060', '#e070a0', '#c8d050', '#60c8b0'];
    const kids = [0, 90, 180, 270].map((deg, i) => {
      const a = deg * Math.PI / 180, up = [Math.sin(a), Math.cos(a), 0], side = [Math.cos(a), -Math.sin(a), 0];
      const g = child(scene, V.mul(up, R + 1.75 * s), s, colors[i], 'solid');
      g.rot[2] = -a;
      const b = ball(scene, '#ffe060', [0, 0, 0], 0.13);
      return { b, up, side, arrow: arrow(scene, [0, 0, 0], [0, 1, 0], PULL, 0.035) };
    });
    const core = scene.add(cloud(1));
    decor(scene, 63);
    scene.label('Du in Deutschland', [0, 2.5, 0.3]);
    scene.label('Kind in Neuseeland', [0, -2.85, 0.3]);
    const down = scene.label('Unten = zur Erdmitte', [0, 0, 1.4]);
    return (t) => {
      const q = t % 6;
      const lift = smooth(5.1, 5.9, q);
      kids.forEach(({ b, up, side, arrow: ar }) => {
        const low = fall(0.8, q - 1, 1.5);
        const h = R + 0.13 + mix(low, 0.8, lift);
        const p = V.add(V.mul(up, h), V.mul(side, 0.55));
        b.pos = [p[0], p[1], 0.15];
        ar.set(V.add(V.mul(up, R + 0.95), V.mul(side, 0.85)), V.add(V.mul(up, R + 0.3), V.mul(side, 0.85)));
        ar.visible = q > 0.8 && q < 5.1;
      });
      earth.globe.rot[1] = t * 0.08;
      core.set(0, [0, 0, 1.3], 0.5, '#ffd070', q > 2.4 ? 0.8 : 0);
      down.visible = q > 2.4;
    };
  }

  /* ---------- 4. Feder und Stein ---------- */
  function feder(scene) {
    const top = 1.35, floor = -1.75, bottom = floor + 0.13;
    const rooms = [-1.35, 1.35].map((x) => {
      for (const sx of [-1.15, 1.15]) rod(scene, [x + sx, floor - 0.15, 0], [x + sx, top + 0.45, 0], 0.035, '#8cc4e4', 'flat');
      rod(scene, [x - 1.15, top + 0.45, 0], [x + 1.15, top + 0.45, 0], 0.035, '#8cc4e4', 'flat');
      box(scene, [2.4, 0.18, 0.9], '#4a6a8a', [x, floor - 0.2, 0], 'matte', 0.15);
      const stone = scene.add(node({
        geo: once('phy-stone', () => geo.sphere(0.3, 24, geo.wobble(0.14, 3, 6))),
        mat: mat({ color: '#8c8682', rim: '#c8c0b8', noise: 0.5, noiseScale: 8, spec: 0.15 }),
      }));
      const plume = scene.add(node());
      ball(plume, solid('#d8a8d8', '#fff0ff'), [0.06, 0, 0], [0.37, 0.13, 0.04]);
      tube(plume, [[-0.5, -0.03, 0.05], [-0.1, 0, 0.06], [0.38, 0.03, 0.05]], 0.022, '#a87048');
      return { x, stone, plume };
    });
    const r = random(64);
    const air = scene.add(cloud(40));
    const dots = Array.from({ length: 40 }, () => ({ x: -1.35 + (r() - 0.5) * 2.1, y: floor + r() * 3.4, z: (r() - 0.5) * 0.8, f: r() * 6.28 }));
    decor(scene, 65);
    scene.label('Mit Luft', [-1.35, floor - 0.75, 0.3]);
    scene.label('Ohne Luft', [1.35, floor - 0.75, 0.3]);
    const same = scene.label('Gleichzeitig unten!', [1.35, floor + 0.7, 0.3]);
    const slow = scene.label('Luft bremst', rooms[0].plume, [0.1, 0.15, 0]);
    const h = top - bottom;
    return (t) => {
      const q = t % 10, s = Math.max(0, q - 1.2);
      const reset = q > 9.3;
      rooms.forEach(({ x, stone, plume }, i) => {
        /* in der Luft ist auch der Stein ein klein wenig langsamer */
        const sy = reset ? top : bottom + Math.max(0, h - (i ? 1.1 : 1.06) * s * s);
        stone.pos = [x - 0.5, sy + 0.1, 0.1];
        let fy = sy, swing = 0, tilt = 0;
        if (i === 0 && !reset) {
          const left = Math.max(0, h - 0.5 * s);
          const moving = s > 0 ? Math.min(1, left * 2) : 0;
          fy = bottom + left;
          swing = Math.sin(s * 2.6) * 0.3 * moving;
          tilt = Math.cos(s * 2.6) * 0.55 * moving;
        }
        plume.pos = [x + 0.45 + swing, fy, 0.1];
        plume.rot[2] = tilt;
      });
      dots.forEach((d, i) => air.set(i, [d.x + Math.sin(t * 1.4 + d.f) * 0.07, d.y + Math.cos(t * 1.1 + d.f) * 0.07, d.z], 0.13, '#bfe8ff', 0.6, 'bubble'));
      same.visible = s > Math.sqrt(h / 1.1) && !reset;
      slow.visible = s > 0.8 && s < 5.6;
    };
  }

  /* ---------- 5. Auf dem Mond ---------- */
  function mondsprung(scene) {
    const floor = -1.75, s = 0.5, stand = floor + 1.83 * s;
    box(scene, [2.4, 0.25, 1.3], '#3f7a50', [-1.35, floor - 0.12, 0], 'matte', 0.15);
    box(scene, [2.4, 0.25, 1.3], '#80808a', [1.35, floor - 0.12, 0], 'matte', 0.15);
    for (const [x, z, k] of [[0.55, 0.45, 0.17], [2.15, 0.3, 0.23], [1.9, 0.55, 0.1]]) {
      scene.add(node({ geo: once('phy-crater', () => geo.torus(1, 0.18, 32, 8)), mat: paint('#66666e', 'matte'), pos: [x, floor + 0.02, z], scale: k }));
    }
    scene.add(models.earth({ pos: [-2.05, 1.5, -0.6], scale: 0.4, sunDir: SUN }));
    scene.add(models.moon({ pos: [2.15, 1.5, -0.6], scale: 0.32, sunDir: SUN }));
    const kid = child(scene, [-1.45, stand, 0], s, '#f0a060', 'solid');
    const astro = child(scene, [1.45, stand, 0], s, '#b8c4d4', 'solid');
    ball(astro, skin('#bfe6ff', '#ffffff', 0.14, { noise: 0, rimAlpha: 0.6 }), [0, 0.68, 0], 0.78, 'glass');
    /* Messlatten: Sprunghöhe auf dem Mond sechsmal so groß, Dauer auch */
    const hEarth = 0.34, tEarth = 0.85;
    const jumps = [
      { x: -0.55, h: hEarth, time: tEarth },
      { x: 0.55, h: hEarth * 6, time: tEarth * 6 },
    ].map((j) => ({ ...j, r: rod(scene, [j.x, floor, 0.3], [j.x, floor + 0.01, 0.3], 0.035, '#ffd860', 'flat'), tip: rod(scene, [j.x, floor, 0.3], [j.x + 0.01, floor, 0.3], 0.035, '#ffd860', 'flat') }));
    decor(scene, 66);
    scene.label('Erde', [-1.35, floor - 0.65, 0.5]);
    scene.label('Mond', [1.35, floor - 0.65, 0.5]);
    const six = scene.label('6-mal so hoch', [0.3, floor + hEarth * 6 + 0.05, 0.3]);
    return (t) => {
      const q = t % 8;
      const height = (j, time) => { const u = clamp(time / j.time); return 4 * j.h * u * (1 - u); };
      jumps.forEach((j, i) => {
        const up = height(j, q - 1);
        (i ? astro : kid).pos = [i ? 1.45 : -1.45, stand + up, 0];
        const reached = q - 1 >= j.time / 2 ? j.h : up;
        j.r.set([j.x, floor, 0.3], [j.x, floor + reached + 0.002, 0.3]);
        j.tip.set([j.x - 0.18, floor + reached, 0.3], [j.x + 0.18, floor + reached, 0.3]);
        j.r.visible = j.tip.visible = reached > 0.03 && q < 7.4;
      });
      six.visible = q > 1 + tEarth * 3 && q < 7.4;
    };
  }

  /* ---------- 6. Der Mond bleibt bei uns ---------- */
  function mondbahn(scene) {
    const R = 1.85, w = 0.6;
    const earth = scene.add(models.earth({ scale: 0.68, sunDir: SUN }));
    scene.add(node({ geo: once('phy-orbit', () => geo.torus(R, 0.012, 128, 6)), mat: mat({ color: '#a8c8e8', flat: true, opacity: 0.55 }), rot: [Math.PI / 2, 0, 0] }));
    const moon = scene.add(models.moon({ scale: 0.3, sunDir: SUN }));
    const stray = scene.add(models.moon({ scale: 0.24, sunDir: SUN }));
    const trail = scene.add(cloud(12));
    const pull = arrow(scene, [0, 0, 0], [1, 0, 0], PULL, 0.05);
    const move = arrow(scene, [0, 0, 0], [1, 0, 0], '#7fe0ff', 0.045);
    decor(scene, 67);
    scene.label('Erde', [0, -0.95, 0.4]);
    scene.label('Mond', moon, [0, 0.9, 0]);
    const pulling = scene.label('Anziehung', [0, 0, 0]);
    const away = scene.label('Ohne Schwerkraft: geradeaus', [0, -2.45, 0]);
    const at = (a) => [Math.cos(a) * R, Math.sin(a) * R, 0];
    const dir = (a) => [-Math.sin(a), Math.cos(a), 0];
    const angle = (time) => 0.4 + time * w;
    return (t) => {
      const q = t % 10.5;
      const m = at(angle(t)), d = dir(angle(t)), inward = V.norm(V.mul(m, -1));
      moon.pos = m;
      earth.globe.rot[1] = t * 0.5;
      pull.set(V.add(m, V.mul(inward, 0.36)), V.add(m, V.mul(inward, 0.98)));
      move.set(V.add(m, V.mul(d, 0.34)), V.add(m, V.mul(d, 0.98)));
      pulling.target = V.add(m, V.mul(inward, 0.7));
      /* Zum Vergleich: ein Mond, den die Erde nicht festhält (ab Sekunde 4) */
      const from = angle(t - q + 4);
      const s = q - 4;
      const flying = s > 0 && s < 3;
      const start = at(from), v = V.mul(dir(from), R * w);
      const fade = flying ? 1 - smooth(2.3, 3, s) : 0;
      stray.pos = V.add(start, V.mul(v, clamp(s, 0, 2.2)));
      stray.visible = flying;
      stray.alpha = 0.75 * fade;
      for (let i = 0; i < 12; i++) trail.set(i, V.add(start, V.mul(v, (i / 12) * clamp(s, 0, 2.2))), 0.18, '#fff0c0', 0.8 * fade, 'bubble');
      away.visible = flying && s > 0.7;
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'schwerkraft',
    title: 'Schwerkraft',
    summary: 'Warum alles nach unten fällt',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node());
      const earth = g.add(models.earth({ pos: [0, -0.55, 0], scale: 0.9, sunDir: SUN }));
      const a = apple(g, 1.2);
      return (t) => {
        const q = t % 3.5;
        a.pos = [0, 0.7 + fall(0.55, q - 0.8, 1.2), 0];
        earth.globe.rot[1] = t * 0.25;
        g.rot[1] = Math.sin(t * 0.35) * 0.3;
      };
    },
    steps: [
      {
        title: 'Alles fällt nach unten',
        text: '<p>Lässt du etwas los, <b>fällt</b> es nach unten: ein Apfel, ein Ball oder ein Buch.</p><p>Dahinter steckt eine Kraft: die <b>Schwerkraft</b>.</p>',
        fact: 'Beim Fallen wird etwas immer schneller, bis es aufprallt oder die Luft es nicht mehr schneller werden lässt.',
        scene: faellt, view: { radius: 2.8, pitch: 0.12, target: [0, -0.2, 0] },
      },
      {
        title: 'Die Erde zieht dich an',
        text: '<p>Die <b>Erde</b> zieht alles an: dich, den Apfel, das Wasser und sogar die Luft.</p><p>Sie zieht immer in Richtung ihres <b>Mittelpunkts</b>.</p>',
        fact: 'Auch du ziehst die Erde an! Weil sie unvorstellbar viel schwerer ist als du, merkt man davon nichts.',
        scene: mitte, view: { radius: 2.95, pitch: 0.05 },
      },
      {
        title: 'Unten ist überall',
        text: '<p>Die Erde ist eine <b>Kugel</b>. Trotzdem fällt niemand herunter.</p><p><b>Unten</b> heißt überall: zur <b>Mitte der Erde</b>. Und <b>oben</b> ist dort, wo der Himmel ist.</p>',
        fact: 'Bohrst du in Gedanken von Deutschland gerade durch die Erde, kommst du im Meer in der Nähe von Neuseeland heraus.',
        scene: ueberall, view: { radius: 3.2, pitch: 0.03 },
      },
      {
        title: 'Feder und Stein',
        text: '<p>Der Stein ist schneller unten als die Feder. Das liegt an der <b>Luft</b>: Sie bremst die leichte, breite Feder stark.</p><p><b>Ohne Luft</b> fallen Feder und Stein <b>genau gleich schnell</b>!</p>',
        fact: 'Ein Astronaut hat 1971 auf dem Mond einen Hammer und eine Feder fallen lassen. Dort gibt es keine Luft, und beide kamen gleichzeitig unten an.',
        scene: feder, view: { radius: 2.85, pitch: 0.08, target: [0, -0.35, 0] },
      },
      {
        title: 'Leicht wie auf dem Mond',
        text: '<p>Der <b>Mond</b> ist kleiner und leichter als die Erde. Er zieht viel schwächer. Dort fühlst du nur etwa <b>ein Sechstel</b> deines Gewichts.</p><p>Mit gleich viel Schwung springst du etwa sechsmal so hoch und schwebst viel länger.</p>',
        fact: 'Wiegst du auf der Erde 30 Kilo, zeigt eine Personenwaage auf dem Mond nur etwa 5 Kilo an. Du selbst bleibst aber genau gleich!',
        scene: mondsprung, view: { radius: 2.85, pitch: 0.08, target: [0, -0.2, 0] },
      },
      {
        title: 'Der Mond bleibt bei uns',
        text: '<p>Der Mond saust um die Erde. Die <b>Schwerkraft</b> zieht ihn dabei ständig zu uns. So fliegt er nicht geradeaus davon, sondern auf einer fast <b>runden Bahn</b>.</p><p>Das erkannte der Forscher <b>Isaac Newton</b>: Dieselbe Kraft lässt den Apfel fallen und hält den Mond.</p>',
        fact: 'Das Bild ist nicht maßstabsgetreu: In Wirklichkeit würden etwa 30 Erdkugeln nebeneinander zwischen Erde und Mond passen.',
        scene: mondbahn, view: { radius: 2.9, pitch: 0.02 },
      },
    ],
  });
})(window.WW);
