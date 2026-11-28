/* Unterthema: Astronomie › Sonne und Planeten › Das Sonnensystem
   Planeten laufen von oben gesehen gegen den Uhrzeigersinn um die Sonne.
   Durchmesser im Vergleich zur Erde: siehe SIZE. */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, mat, smooth, mix, random, V } = WW;
  const { once, sun, moon, earth, beam } = models;

  const TAU = Math.PI * 2;
  const NAMES = ['Merkur', 'Venus', 'Erde', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptun'];
  const SIZE = [0.38, 0.95, 1, 0.53, 11.2, 9.45, 4.0, 3.88];
  const COLOR = ['#c8b8a8', '#f0cc88', '#6fb8f0', '#f08058', '#e8b888', '#f0d498', '#9fe0e4', '#6a98f0'];
  /* Von vorne links beleuchtet (für Bilder, in denen die Sonne nicht zu sehen ist) */
  const FRONT = V.norm([-0.65, 0.35, 0.65]);

  const ball = () => once('ss-ball48', () => geo.sphere(1, 40));
  const world = (color, extra = {}) => mat({ color, rim: '#403830', noise: 0.16, noiseScale: 4, spec: 0.05, sun: FRONT, ...extra });

  /* Streifen einer Kugel zwischen zwei Breitengraden (in Grad) */
  const strip = (from, to) => once(`ss-strip${from},${to}`, () => {
    const g = geo.surface((u, v) => {
      const lat = mix(from, to, v) * Math.PI / 180, a = u * TAU;
      return [Math.cos(lat) * Math.cos(a), Math.sin(lat), -Math.cos(lat) * Math.sin(a)];
    }, 64, 6);
    g.nrm.set(g.pos);
    return g;
  });

  /* Planet Nummer i (0 = Merkur) mit Radius r.
     g.spin dreht sich um die Achse, g.light(richtung) setzt die Sonnenrichtung. */
  function planet(i, r, { pos, tilt = [0, 0, 0] } = {}) {
    const g = node({ pos, scale: r });
    const axis = g.add(node({ rot: tilt }));
    g.axis = axis;
    const mats = [];
    const spin = axis.add(node());
    g.spin = spin;
    const add = (parent, geometry, m, o = {}) => { mats.push(m); return parent.add(node({ geo: geometry, mat: m, ...o })); };
    const bands = (list) => list.forEach(([from, to, color]) => add(spin, strip(from, to), world(color, { noise: 0.14, noiseScale: 6 })));
    /* Fleck auf der Oberfläche: Breite lat, Länge lon (Bogenmaß) */
    const spot = (lat, lon, w, h, color) => {
      const turn = spin.add(node({ rot: [0, lon, 0] }));
      add(turn, ball(), world(color), { pos: [0, Math.sin(lat) * 0.985, Math.cos(lat) * 0.985], rot: [-lat, 0, 0], scale: [w, h, 0.05] });
    };

    if (i === 0) {
      const m = spin.add(moon());
      const skinMat = m.children[0].mat;
      skinMat.color = [0.68, 0.62, 0.56];
      skinMat.color2 = [0.46, 0.42, 0.39];
      mats.push(skinMat);
      skinMat.sun = FRONT;
    } else if (i === 1) {
      add(spin, ball(), world('#dcb878', { color2: '#c4925a', blend: 1.7 }));
    } else if (i === 2) {
      const e = spin.add(earth({ sunDir: FRONT }));
      mats.push(e.globe.mat);
    } else if (i === 3) {
      add(spin, ball(), world('#c4603a', { color2: '#8a3c2a', blend: 2.2 }));
      [1, -1].forEach((s) => add(spin, ball(), world('#e8dcd4'), { pos: [0, s * 0.93, 0], scale: [0.36, 0.09, 0.36] }));
    } else if (i === 4) {
      bands([[-90, -52, '#8a6a58'], [-52, -38, '#b89478'], [-38, -28, '#9a7058'], [-28, -15, '#dcc0a0'], [-15, -7, '#b07050'],
        [-7, 7, '#e4ccac'], [7, 18, '#a86848'], [18, 30, '#d8b894'], [30, 42, '#a07a60'], [42, 55, '#b89a80'], [55, 90, '#84685a']]);
      spot(-0.38, 0.2, 0.23, 0.13, '#b8442c');
    } else if (i === 5) {
      bands([[-90, -45, '#a89068'], [-45, -25, '#c8a870'], [-25, -10, '#dcc088'], [-10, 12, '#e8d4a0'],
        [12, 24, '#c4a068'], [24, 45, '#d8bc84'], [45, 90, '#a89470']]);
      [[1.24, 1.5, '#8a7a68', 0.35], [1.53, 1.94, '#d8c498', 0.75], [2.03, 2.27, '#b8a484', 0.55]].forEach(([a, b, color, opacity]) =>
        axis.add(node({ geo: once('ss-ring' + a, () => geo.ring(a, b)), mat: mat({ color, flat: true, opacity }) })));
    } else if (i === 6) {
      add(spin, ball(), world('#8cccd0', { noise: 0.05 }));
      spot(0.5, 0, 0.18, 0.08, '#c4e4e4');
      axis.add(node({ geo: once('ss-ring-u', () => geo.ring(1.62, 1.7)), mat: mat({ color: '#a8c0c8', flat: true, opacity: 0.55 }) }));
    } else {
      add(spin, ball(), world('#4674c8', { color2: '#5a8cd8', blend: 1.4, noise: 0.08 }));
      spot(-0.35, 0, 0.24, 0.13, '#243c78');
      spot(0.4, 2.2, 0.3, 0.04, '#d0e4f4');
      spot(-0.62, 0.35, 0.22, 0.035, '#d0e4f4');
    }
    g.light = (dir) => mats.forEach((m) => { m.sun = dir; });
    return g;
  }

  const stars = (scene) => scene.add(bubbles({ count: 80, inner: 6, outer: 11, size: 0.07, color: '#ffffff', seed: 73, kind: 'glow', speed: 0.1 }));

  /* Sonne mit kleinerem Schein, damit nichts überstrahlt */
  function mildSun(scene, o, halo = 3.4) {
    const s = scene.add(sun(o));
    s.children[1].set(0, [0, 0, 0], halo, '#ffae45', 0.5);
    s.children[1].set(1, [0, 0, 0], halo * 1.5, '#ff8a30', 0.14);
    return s;
  }

  const orbitLine = (scene, r, opacity = 0.5) => scene.add(node({
    geo: once('ss-orbit' + r, () => geo.torus(r, 0.011, 160, 6)),
    mat: mat({ color: '#8c90c0', flat: true, opacity }),
  }));

  const onOrbit = (r, a) => [Math.cos(a) * r, 0, -Math.sin(a) * r];

  /* ---------- 1. Die Sonne ist ein Stern ---------- */
  function stern(scene) {
    const s = mildSun(scene, {}, 3.2);
    const r = random(79);
    /* Brodelnde Oberfläche: kleine Lichtpunkte, die aufflackern und wegfliegen */
    const sparks = s.add(cloud(70));
    const items = Array.from({ length: 70 }, () => ({ d: V.norm([r() - 0.5, r() - 0.5, r() - 0.5]), p: r() }));
    const others = scene.add(cloud(46));
    const far = Array.from({ length: 46 }, (_, i) => {
      const a = i * 2.399, d = 0.75 + Math.sqrt((i + 0.5) / 46) * 2.1;
      return { p: [Math.cos(a) * d, Math.sin(a) * d * 0.85, (r() - 0.5) * 1.5], s: 0.12 + r() * 0.2, c: ['#ffffff', '#cfe0ff', '#ffe6b0', '#ffc8a0'][i % 4], f: r() * 6 };
    });
    stars(scene);
    const name = scene.label('Sonne', s, [0, 1.1, 0]);
    const more = scene.label('Andere Sterne', far[30].p);
    return (t) => {
      const q = t % 14;
      const away = smooth(4, 7.5, q) * (1 - smooth(12, 14, q));
      s.setScale(mix(1.35, 0.13, away));
      s.rot[1] = t * 0.15;
      items.forEach((it, i) => {
        const f = (it.p + t * 0.22) % 1;
        sparks.set(i, V.mul(it.d, 1.0 + f * 0.65), 0.2, '#ffc060', Math.sin(f * Math.PI) * 0.7);
      });
      far.forEach((o, i) => others.set(i, o.p, o.s, o.c, away * (0.75 + 0.25 * Math.sin(t * 2 + o.f))));
      name.setText(away < 0.5 ? 'Sonne: eine riesige, heiße Gaskugel' : 'Sonne: von weit weg nur ein Punkt');
      more.visible = away > 0.8;
    };
  }

  /* ---------- 2. Acht Planeten ---------- */
  function acht(scene) {
    const radii = [0.72, 1.0, 1.31, 1.62, 2.0, 2.43, 2.77, 3.05];
    const sizes = [0.075, 0.11, 0.12, 0.09, 0.23, 0.17, 0.14, 0.14];
    const speed = [1.15, 0.8, 0.65, 0.5, 0.26, 0.18, 0.12, 0.09];
    const start = [0.3, 2.5, 4.1, 1.4, 5.5, 3.2, 0.8, 4.8];
    mildSun(scene, { scale: 0.38 }, 3.2);
    const list = radii.map((r, i) => {
      orbitLine(scene, r);
      return scene.add(planet(i, sizes[i]));
    });
    const halo = scene.add(cloud(8));
    stars(scene);
    const labels = list.map((p, i) => scene.label(`${i + 1}. ${NAMES[i]}`, p, [0, 1.2, 0]));
    return (t) => {
      const current = Math.floor(t / 2) % 8;
      list.forEach((p, i) => {
        const a = start[i] + t * speed[i] * 0.55;
        p.pos = onOrbit(radii[i], a);
        p.light([-Math.cos(a), 0.12, Math.sin(a)]);
        p.spin.rot[1] = t * 0.8;
        const on = i === current;
        labels[i].visible = on;
        halo.set(i, p.pos, sizes[i] * (on ? 8 : 4), COLOR[i], on ? 0.65 : 0.22);
      });
    };
  }

  /* ---------- 3. Die vier inneren Gesteinsplaneten ---------- */
  function gestein(scene) {
    const spots = [[-2.35, -0.45], [-1.05, 0.5], [0.72, -0.45], [2.2, 0.5]];
    const info = ['der kleinste Planet', 'der heißeste Planet', 'unser Zuhause', 'der rote Planet'];
    const list = spots.map(([x, y], i) => scene.add(planet(i, SIZE[i] * 0.74, { pos: [x, y, 0], tilt: [0.15, 0, -0.2] })));
    const halo = scene.add(cloud(4));
    stars(scene);
    const labels = list.map((p, i) => scene.label(NAMES[i], p, [0, 1.12, 0]));
    scene.label('← zur Sonne', [-2.1, -1.65, 0]);
    return (t) => {
      const current = Math.floor(t / 3) % 4;
      list.forEach((p, i) => {
        const on = i === current;
        p.spin.rot[1] = t * (on ? 0.7 : 0.25) + i;
        labels[i].setText(on ? `${NAMES[i]}: ${info[i]}` : NAMES[i]);
        const pulse = on ? smooth(0, 0.6, t % 3) * (1 - smooth(2.4, 3, t % 3)) : 0;
        halo.set(i, [spots[i][0], spots[i][1], -0.8], SIZE[i] * 2.4 + 0.5, COLOR[i], 0.12 + pulse * 0.35);
      });
    };
  }

  /* ---------- 4. Jupiter und Saturn ---------- */
  function gasriesen(scene) {
    const j = scene.add(planet(4, 1.22, { pos: [-1.25, 0.75, 0], tilt: [0.12, 0, -0.05] }));
    const s = scene.add(planet(5, 0.98, { pos: [0.65, -1.2, 0.3], tilt: [0.42, 0, -0.28] }));
    const e = scene.add(planet(2, 1.22 / 11.2, { pos: [1.65, 1.15, 0] }));
    /* Die vier großen Jupitermonde */
    const moons = scene.add(cloud(4));
    /* Eisbrocken, die in den Ringen kreisen */
    const r = random(83);
    const chunks = s.axis.add(cloud(150));
    const items = Array.from({ length: 150 }, () => {
      const d = r() < 0.65 ? mix(1.55, 1.92, r()) : mix(2.05, 2.25, r());
      return { d, a: r() * TAU, s: 0.04 + r() * 0.06 };
    });
    stars(scene);
    scene.label('Jupiter', j, [0, 1.08, 0]);
    scene.label('Saturn', s, [1.5, 0.75, 0]);
    scene.label('Erde zum Vergleich', e, [0, 1.3, 0]);
    const storm = scene.label('Roter Riesensturm', [-1.25, 0.3, 1.15]);
    return (t) => {
      const turn = t * 0.5;
      j.spin.rot[1] = turn - 0.4;
      s.spin.rot[1] = t * 0.45;
      e.spin.rot[1] = t * 0.4;
      /* Schild nur, wenn der Sturm vorne ist */
      storm.visible = Math.cos(turn - 0.2) > 0.55;
      storm.target = [-1.25 + Math.sin(turn - 0.2) * 1.13, 0.3, Math.cos(turn - 0.2) * 1.13];
      for (let i = 0; i < 4; i++) {
        const a = i * 1.9 + t * (0.9 - i * 0.18), d = 1.4 + i * 0.14;
        moons.set(i, [-1.25 + Math.cos(a) * d, 0.75 - Math.sin(a) * d * 0.12, -Math.sin(a) * d], 0.14, '#f4ecdc', 0.95, 'bubble');
      }
      items.forEach((c, i) => {
        const a = c.a + t * 0.9 / Math.pow(c.d, 1.5);
        chunks.set(i, [Math.cos(a) * c.d, 0, -Math.sin(a) * c.d], c.s, '#fff0cc', 0.65);
      });
    };
  }

  /* ---------- 5. Uranus und Neptun ---------- */
  function eisriesen(scene) {
    const turned = scene.add(node({ pos: [-1.35, 0.6, 0], rot: [0, 0.65, 0] }));
    const u = turned.add(planet(6, 0.95, { tilt: [0, 0, -98 * Math.PI / 180] }));
    u.axis.add(node({ geo: once('ss-axis', () => geo.tube([[0, -1.9, 0], [0, 1.9, 0]], 0.025, 12, 8)), mat: mat({ color: '#d8c898', flat: true }) }));
    const n = scene.add(planet(7, 0.93, { pos: [1.35, -0.75, 0], tilt: [0.25, 0, -0.49] }));
    const e = scene.add(planet(2, 0.95 / 4, { pos: [1.55, 1.35, 0] }));
    /* Stürme auf Neptun: Lichtstreifen, die um den Planeten jagen */
    const wind = n.axis.add(cloud(24));
    stars(scene);
    scene.label('Uranus: liegt auf der Seite', [-1.35, 1.95, 0]);
    scene.label('Neptun: sehr stürmisch', [1.35, -2.25, 0.3]);
    scene.label('Erde zum Vergleich', e, [0, 1.3, 0]);
    return (t) => {
      u.spin.rot[1] = t * 0.9;
      n.spin.rot[1] = t * 0.7;
      e.spin.rot[1] = t * 0.4;
      for (let i = 0; i < 24; i++) {
        const lat = i < 12 ? 0.12 : -0.18, a = (i % 12) * 0.09 + t * (i < 12 ? 1.7 : 1.2) + (i < 12 ? 0 : 3);
        wind.set(i, [Math.cos(lat) * Math.cos(a) * 1.04, Math.sin(lat) * 1.04, -Math.cos(lat) * Math.sin(a) * 1.04], 0.13, '#d8ecff', (i % 12) / 12 * 0.65);
      }
    };
  }

  /* ---------- 6. Größenvergleich ---------- */
  function groessen(scene) {
    const k = 0.085;   /* Radius der Erde in diesem Bild */
    const spots = [[-2.1, -1.35], [-0.7, -1.35], [0.7, -1.35], [2.1, -1.35], [-1.65, 1.05], [1.0, 1.3], [-0.75, -0.4], [0.85, -0.4]];
    const list = spots.map(([x, y], i) => scene.add(planet(i, SIZE[i] * k, { pos: [x, y, 0], tilt: i === 5 ? [0.45, 0, -0.2] : [0.1, 0, 0] })));
    /* Der Rand der Sonne im gleichen Maßstab (Radius 109 Erdradien) */
    const R = 109 * k, top = -2.15;
    const edge = (lift) => Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24 - 0.5) * 0.76;
      return [Math.sin(a) * (R + lift), top - R + Math.cos(a) * (R + lift), 0];
    });
    scene.add(node({ geo: once('ss-sunedge', () => geo.tube(edge(0), 0.045, 120, 8)), mat: mat({ color: '#ffb040', flat: true }) }));
    const glow = scene.add(cloud(60));
    const inside = edge(-0.2);
    const halo = scene.add(cloud(1));
    stars(scene);
    const labels = list.map((p, i) => scene.label(NAMES[i], p, [0, i === 5 ? 0.85 : 1, 0]));
    scene.label('Rand der Sonne', [0, top - 0.05, 0]);
    /* Vom kleinsten zum größten Planeten */
    const order = [0, 3, 1, 2, 7, 6, 5, 4];
    return (t) => {
      for (let i = 0; i < 60; i++) {
        const p = WW.kit.along(inside, (i / 60 + t * 0.01) % 1);
        glow.set(i, [p[0], p[1] + Math.sin(i * 2.7 + t) * 0.07, -0.1], 0.36, '#ff9a30', 0.35);
      }
      const current = order[Math.floor(t / 1.6) % 8];
      list.forEach((p, i) => {
        p.spin.rot[1] = t * 0.35 + i;
        labels[i].setText(i === current ? `${NAMES[i]} ◄` : NAMES[i]);
      });
      halo.set(0, [spots[current][0], spots[current][1], -0.5], SIZE[current] * k * 3.2 + 0.5, COLOR[current], 0.4);
    };
  }

  /* ---------- 7. Eine Runde um die Sonne ---------- */
  function runden(scene) {
    const ids = [0, 1, 2, 3, 4];
    const radii = [0.7, 1.18, 1.68, 2.2, 2.9];
    const sizes = [0.1, 0.15, 0.16, 0.12, 0.28];
    /* Umlaufzeiten in Erdentagen; im Bild dauert ein Erdenjahr 6 Sekunden */
    const days = [88, 225, 365.25, 687, 4333];
    const text = ['Merkur: 88 Tage', 'Venus: 225 Tage', 'Erde: 1 Jahr', 'Mars: fast 2 Jahre', 'Jupiter: 12 Jahre'];
    mildSun(scene, { scale: 0.38 }, 3.2);
    const list = ids.map((i, k) => {
      orbitLine(scene, radii[k]);
      return scene.add(planet(i, sizes[k]));
    });
    const trails = scene.add(cloud(5 * 16));
    const line = scene.add(beam('#7fe0e8', 0.012));
    stars(scene);
    const labels = list.map((p, k) => scene.label(text[k], p, [0, 1.2, 0]));
    scene.label('Start', [0, 0, -3]);
    return (t) => {
      line.set([0, 0, -0.5], [0, 0, -3], 1, 0.7, t);
      const current = Math.floor(t / 3) % 5;
      list.forEach((p, k) => {
        const a = Math.PI / 2 + t * TAU / (6 * days[k] / 365.25);
        p.pos = onOrbit(radii[k], a);
        p.light([-Math.cos(a), 0.12, Math.sin(a)]);
        p.spin.rot[1] = t * 0.8;
        /* Schweif zeigt den Weg der letzten halben Sekunde */
        const speed = TAU / (6 * days[k] / 365.25);
        for (let j = 0; j < 16; j++) {
          const back = Math.min(t, (j + 1) * 0.035);
          trails.set(k * 16 + j, onOrbit(radii[k], a - back * speed), 0.17, COLOR[k], 0.75 * (1 - j / 16) * Math.min(1, t * 4));
        }
        labels[k].visible = k === current || k === 2;
      });
    };
  }

  /* ---------- 8. Merkspruch ---------- */
  function merkspruch(scene) {
    const words = ['Mein', 'Vater', 'erklärt', 'mir', 'jeden', 'Sonntag', 'unseren', 'Nachthimmel'];
    const sizes = [0.11, 0.16, 0.17, 0.13, 0.34, 0.2, 0.22, 0.22];
    const spots = words.map((_, i) => [i % 2 ? 1.15 : -1.15, 1.55 - i * 0.52, 0]);
    mildSun(scene, { pos: [-2.2, 2.2, -0.5], scale: 0.38 }, 3.2);
    const list = spots.map((p, i) => scene.add(planet(i, sizes[i], { pos: p, tilt: [0.4, 0, -0.2] })));
    const pluto = scene.add(node({ geo: ball(), mat: world('#c8a890', { color2: '#8a6a5c', blend: 2.5 }), pos: [-1.5, -2.65, 0], scale: 0.09 }));
    const path = scene.add(cloud(7 * 8));
    const halo = scene.add(cloud(8));
    stars(scene);
    const labels = list.map((p, i) => scene.label(`${words[i]} → ${NAMES[i]}`, p));
    const small = scene.label('Pluto: Zwergplanet', pluto);
    return (t) => {
      const q = t % 18;
      list.forEach((p, i) => {
        const on = smooth(0.5 + i * 1.25, 1.1 + i * 1.25, q);
        p.spin.rot[1] = t * 0.4 + i;
        p.setScale(sizes[i] * (1 + 0.25 * Math.sin(Math.min(1, Math.max(0, q - 0.5 - i * 1.25)) * Math.PI)));
        labels[i].visible = on > 0.3;
        halo.set(i, spots[i], sizes[i] * 5, COLOR[i], 0.15 + on * 0.3);
        if (i < 7) {
          const next = smooth(1.1 + i * 1.25, 1.7 + i * 1.25, q);
          for (let j = 0; j < 8; j++) {
            const f = (j + 1) / 9;
            path.set(i * 8 + j, V.lerp(spots[i], spots[i + 1], f), 0.09, '#7fe0e8', next > f ? 0.7 : 0.12);
          }
        }
      });
      pluto.alpha = smooth(11.5, 12.5, q);
      pluto.rot[1] = t * 0.3;
      small.visible = q > 11.8;
    };
  }

  WW.addLesson({
    section: 'astronomie',
    topic: 'sonnensystem',
    id: 'planeten',
    title: 'Das Sonnensystem',
    summary: 'Acht Planeten und ein Stern',
    view: { radius: 1.65, pitch: 0.2 },
    art: (scene) => {
      const s = scene.add(planet(5, 0.72, { tilt: [0.45, 0, -0.35] }));
      scene.add(bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed: 77, kind: 'glow' }));
      return (t) => { s.spin.rot[1] = t * 0.3; };
    },
    steps: [
      {
        title: 'Die Sonne ist ein Stern',
        text: '<p>Die <b>Sonne</b> ist ein <b>Stern</b> wie viele, die du nachts siehst. Sie ist uns nur viel näher.</p><p>Sie ist eine riesige Kugel aus sehr heißem <b>Gas</b> und macht ihr <b>Licht selbst</b>.</p>',
        fact: 'Das Licht der Sonne braucht etwa 8 Minuten bis zur Erde. Schau niemals direkt in die Sonne!',
        scene: stern, view: { radius: 3.2, pitch: 0.05 },
      },
      {
        title: 'Acht Planeten',
        text: '<p>Um die Sonne kreisen <b>acht Planeten</b>. Planeten leuchten nicht selbst, die Sonne strahlt sie an.</p><p>Von innen nach außen: <b>Merkur</b>, <b>Venus</b>, <b>Erde</b>, <b>Mars</b>, <b>Jupiter</b>, <b>Saturn</b>, <b>Uranus</b>, <b>Neptun</b>.</p><p>Die Sonne mit allem, was um sie kreist, heißt <b>Sonnensystem</b>.</p>',
        fact: 'Das Bild ist nicht maßstabsgetreu. In Wirklichkeit sind die Planeten winzig und sehr weit voneinander entfernt.',
        scene: acht, view: { radius: 3.35, pitch: 0.95 },
      },
      {
        title: 'Vier Planeten aus Gestein',
        text: '<p><b>Merkur</b>, <b>Venus</b>, <b>Erde</b> und <b>Mars</b> sind der Sonne am nächsten.</p><p>Sie bestehen vor allem aus <b>Gestein</b> und Metall. Sie haben einen <b>festen Boden</b>.</p>',
        fact: 'Der Mars ist rötlich, weil in seinem Staub Rost steckt. Auf der Venus sind es mehr als 400 Grad.',
        scene: gestein, view: { radius: 2.95, pitch: 0.08 },
      },
      {
        title: 'Jupiter und Saturn',
        text: '<p><b>Jupiter</b> ist der größte Planet. <b>Saturn</b> ist der zweitgrößte.</p><p>Beide sind <b>Gasriesen</b>. Sie haben keinen festen Boden, auf dem du stehen könntest.</p><p>Saturn hat prächtige <b>Ringe</b> aus vielen Brocken von Eis und Gestein.</p>',
        fact: 'Der große rote Fleck auf Jupiter ist ein Wirbelsturm. Er ist größer als die ganze Erde.',
        scene: gasriesen, view: { radius: 3.15, pitch: 0.12 },
      },
      {
        title: 'Uranus und Neptun',
        text: '<p>Ganz außen kreisen <b>Uranus</b> und <b>Neptun</b>. Dort ist es eisig kalt.</p><p>Man nennt sie <b>Eisriesen</b>. Uranus ist stark gekippt: Er dreht sich <b>fast im Liegen</b>. Auf Neptun toben wilde Stürme.</p>',
        fact: 'An den Wolken von Uranus und Neptun ist es rund 200 Grad unter null.',
        scene: eisriesen, view: { radius: 3.0, pitch: 0.12 },
      },
      {
        title: 'Wie groß sind sie?',
        text: '<p>Hier stimmen die <b>Größen</b> zueinander, die Abstände aber nicht.</p><p>Quer über den <b>Jupiter</b> passen etwa <b>11 Erden</b> nebeneinander. Quer über die <b>Sonne</b> sind es etwa <b>109</b>!</p><p>Von der Sonne passt nur ein Stück ihres Randes ins Bild.</p>',
        fact: 'In die Sonne würden ungefähr 1,3 Millionen Erdkugeln hineinpassen.',
        scene: groessen, view: { radius: 3.1, pitch: 0.02, target: [0, -0.1, 0] },
      },
      {
        title: 'Eine Runde um die Sonne',
        text: '<p>Für eine Runde um die Sonne braucht die <b>Erde ein Jahr</b>.</p><p>Planeten <b>nah an der Sonne</b> sind schnell fertig. Sie haben einen kurzen Weg und sind schneller unterwegs.</p><p>Planeten <b>weit außen</b> brauchen viel länger.</p>',
        fact: 'Neptun braucht für eine einzige Runde etwa 165 Jahre. Die Zeiten im Bild passen zueinander, Abstände und Größen nicht.',
        scene: runden, view: { radius: 3.4, pitch: 0.95 },
      },
      {
        title: 'Der Merkspruch',
        text: '<p>So merkst du dir die Reihenfolge:</p><p><b>M</b>ein <b>V</b>ater <b>e</b>rklärt <b>m</b>ir <b>j</b>eden <b>S</b>onntag <b>u</b>nseren <b>N</b>achthimmel.</p><p>Jedes Wort beginnt wie ein <b>Planet</b>: Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus, Neptun.</p>',
        fact: 'Pluto zählte früher als neunter Planet. Seit 2006 nennt man ihn einen Zwergplaneten, denn er ist klein und teilt sich seine Bahngegend mit vielen anderen Brocken.',
        scene: merkspruch, view: { radius: 3.2, pitch: 0.02, target: [0, -0.15, 0] },
      },
    ],
  });
})(window.WW);
