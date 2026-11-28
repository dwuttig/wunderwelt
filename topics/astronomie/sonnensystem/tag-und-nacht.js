/* Unterthema: Astronomie › Sonne und Planeten › Tag und Nacht
   Von Norden gesehen dreht sich die Erde gegen den Uhrzeigersinn und läuft
   auch so um die Sonne. Die Achse ist um 23,4 Grad gekippt. */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, mat, smooth, mix, random, V } = WW;
  const { once, sun, earth, beam, skin } = models;

  const TAU = Math.PI * 2;
  const TILT = 23.4 * Math.PI / 180;
  const HOME = 50 * Math.PI / 180;   /* Breitengrad von Deutschland */

  const stars = (scene) => scene.add(bubbles({ count: 80, inner: 6, outer: 11, size: 0.07, color: '#ffffff', seed: 89, kind: 'glow', speed: 0.1 }));

  function mildSun(scene, o, halo = 3.2) {
    const s = scene.add(sun(o));
    s.children[1].set(0, [0, 0, 0], halo, '#ffae45', 0.5);
    s.children[1].set(1, [0, 0, 0], halo * 1.5, '#ff8a30', 0.14);
    return s;
  }

  /* Punkt auf der Kugel (Radius r) bei Breite lat und Länge lon */
  const onGlobe = (lat, lon, r = 1) => [Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, -Math.cos(lat) * Math.sin(lon) * r];

  /* Stecknadel „Du“ auf der Erde bei Länge 0 */
  function pin(globe) {
    const g = globe.add(node({ pos: onGlobe(HOME, 0, 1.0), dir: onGlobe(HOME, 0) }));
    WW.kit.rod(g, [0, 0, 0], [0, 0.22, 0], 0.018, '#ffe0a0', 'flat');
    g.head = WW.kit.ball(g, '#e8604a', [0, 0.25, 0], 0.07);
    return g;
  }

  /* Erdachse als Stab durch beide Pole */
  const axisRod = (parent, length = 1.55) => WW.kit.rod(parent, [0, -length, 0], [0, length, 0], 0.025, '#d8c898', 'flat');

  /* ---------- 1. Eine Hälfte ist hell ---------- */
  function halbhell(scene) {
    mildSun(scene, { pos: [-2.75, 0, 0], scale: 0.45 }, 3);
    const e = scene.add(earth({ pos: [0.65, 0, 0], scale: 1.5, rot: [0.2, 1.1, 0] }));
    const rays = [-1.15, -0.55, 0.05, 0.65, 1.25].map((y) => ({ y, b: scene.add(beam('#ffd27a', 0.025)) }));
    stars(scene);
    scene.label('Sonne', [-2.75, 0.65, 0]);
    scene.label('Hier ist Tag', [-0.15, 0.55, 1.35]);
    scene.label('Hier ist Nacht', [1.55, -0.55, 1.3]);
    return (t) => {
      const q = t % 9;
      const fade = 1 - smooth(8.3, 9, q);
      rays.forEach(({ y, b }, i) => {
        const hit = 0.65 - Math.sqrt(Math.max(0, 1.5 * 1.5 - y * y)) - 0.1;
        b.set([-2.15, y * 0.8, 0], [hit, y, 0], smooth(0.3 + i * 0.12, 2.6 + i * 0.12, q), fade, t);
      });
      e.rot[1] = 1.1 + Math.sin(t * 0.25) * 0.12;
    };
  }

  /* ---------- 2. Die Erde dreht sich ---------- */
  function drehung(scene) {
    mildSun(scene, { pos: [-2.9, 0, 0], scale: 0.42 }, 2.8);
    const rays = [-0.8, 0, 0.8].map((y) => ({ y, b: scene.add(beam('#ffd27a', 0.022)) }));
    const e = scene.add(earth({ pos: [0.4, 0, 0], scale: 1.5 }));
    const me = pin(e);
    axisRod(e, 1.4);
    /* Leuchtspur am Äquator zeigt die Drehrichtung */
    const swirl = scene.add(cloud(36));
    stars(scene);
    const you = scene.label('Du', me.head, [0, 0, 0]);
    scene.label('Sonne', [-2.9, 0.65, 0]);
    scene.label('Nordpol', [0.4, 2.05, 0]);
    return (t) => {
      /* Eine Drehung dauert im Bild 12 Sekunden; Start um 6 Uhr */
      const turn = Math.PI / 2 + t * TAU / 12;
      e.rot[1] = turn;
      const hour = ((12 + (turn - Math.PI) / TAU * 24) % 24 + 24) % 24;
      const h = Math.floor(hour + 0.001);
      const part = h >= 5 && h < 11 ? 'Morgen' : h >= 11 && h < 14 ? 'Mittag' : h >= 14 && h < 17 ? 'Nachmittag' : h >= 17 && h < 21 ? 'Abend' : 'Nacht';
      you.setText(`Du: ${h} Uhr, ${part}`);
      rays.forEach(({ y, b }) => b.set([-2.35, y * 0.7, 0], [-1.35, y * 0.9, 0], 1, 0.85, t));
      for (let i = 0; i < 36; i++) {
        const a = turn + (i % 12) * 0.075 + Math.floor(i / 12) * TAU / 3;
        swirl.set(i, V.add([0.4, 0, 0], onGlobe(0, a, 1.78)), 0.14, '#7fe0e8', (i % 12) / 12 * 0.8);
      }
    };
  }

  /* ---------- 3. Sonnenaufgang und Sonnenuntergang ----------
     Blick nach Süden: Osten ist links (-x), Westen rechts (+x). */
  function aufgang(scene) {
    const GROUND = -0.8, ARC = 2.4, HEIGHT = 0.9;
    const path = (s) => [-Math.cos(s) * ARC, GROUND + Math.sin(s) * Math.sin(HEIGHT) * ARC, -Math.sin(s) * Math.cos(HEIGHT) * ARC];
    const grass = { ...WW.kit.paint('#3c7048', 'matte') };
    const day = grass.color.slice();
    WW.kit.lathe(scene, [[0.001, -0.16], [2.3, -0.14], [2.45, -0.02], [2.4, 0], [0.001, 0]], grass, [0, GROUND, 0]);
    /* Haus und Baum */
    WW.kit.box(scene, [0.55, 0.45, 0.45], '#b88868', [1.15, GROUND + 0.22, -0.7], 'matte', 0.1);
    WW.kit.lathe(scene, [[0.001, 0], [0.45, 0.001], [0.001, 0.36]], '#9a4438', [1.15, GROUND + 0.44, -0.7], 'matte', 24);
    const lamp = WW.kit.glow(scene, '#ffd070', [1.15, GROUND + 0.22, -0.43], 0.3, 0);
    WW.kit.rod(scene, [-1.25, GROUND, -0.6], [-1.25, GROUND + 0.45, -0.6], 0.07, '#6a4830', 'matte');
    WW.kit.ball(scene, '#2e6038', [-1.25, GROUND + 0.7, -0.6], [0.36, 0.42, 0.36], 'matte');
    WW.kit.child(scene, [0, GROUND + 0.41, 0.35], 0.23, '#f0a870', 'solid');
    const shadow = WW.kit.ball(scene, mat({ color: '#06140c', flat: true, opacity: 0.55 }), [0, GROUND, 0.35], 0.1);
    const track = scene.add(cloud(24));
    for (let i = 0; i < 24; i++) track.set(i, path((i + 0.5) / 24 * Math.PI), 0.07, '#ffd27a', 0.45);
    const s = mildSun(scene, { scale: 0.22 }, 3.4);
    const night = scene.add(cloud(40));
    const r = random(91);
    const sky = Array.from({ length: 40 }, () => ({ p: [(r() - 0.5) * 5, r() * 1.9, -1.2 - r() * 1.4], f: r() * 6 }));
    stars(scene);
    scene.label('Osten', [-2.15, GROUND, 0.6]);
    scene.label('Westen', [2.15, GROUND, 0.6]);
    scene.label('Süden', [0, GROUND, -2.35]);
    const name = scene.label('Sonne', s, [0, 1.4, 0]);
    const dark = scene.label('Nacht', [0, 0.8, 0]);
    return (t) => {
      /* 10 Sekunden Tag, 4 Sekunden Nacht */
      const q = (t + 0.4) % 14;
      const a = q < 10 ? q / 10 * Math.PI : Math.PI + (q - 10) / 4 * Math.PI;
      const up = Math.sin(a);
      const light = smooth(-0.15, 0.35, up);
      s.pos = path(a);
      s.visible = q < 10.05 || q > 13.95;
      name.setText(a < 0.5 ? 'Sonnenaufgang' : a < 1.25 ? 'Vormittag' : a < 1.9 ? 'Mittag' : a < 2.65 ? 'Nachmittag' : 'Sonnenuntergang');
      dark.visible = !s.visible;
      grass.color = V.mul(day, mix(0.35, 1, light));
      sky.forEach((st, i) => night.set(i, st.p, 0.1, '#e8f0ff', (1 - light) * (0.6 + 0.4 * Math.sin(t * 2.5 + st.f))));
      lamp.set2([1.15, GROUND + 0.22, -0.43], 0.55, (1 - light) * 0.8);
      /* Schatten zeigt von der Sonne weg und ist bei tiefer Sonne lang */
      const away = V.norm([-s.pos[0], 0, 0.35 - s.pos[2]]);
      const len = 0.18 + 0.8 * (1 - smooth(0, 1, up));
      shadow.visible = up > 0.03 && q < 10;
      shadow.pos = [away[0] * len / 2, GROUND + 0.012, 0.35 + away[2] * len / 2];
      shadow.rot = [0, Math.atan2(-away[2], away[0]), 0];
      shadow.scale = [len / 2 + 0.05, 0.008, 0.09];
    };
  }

  /* ---------- 4. Die schiefe Achse und die Jahresreise ---------- */
  function reise(scene) {
    const R = 2.3;
    mildSun(scene, { scale: 0.5 }, 3);
    scene.add(node({ geo: once('ss-yearorbit', () => geo.torus(R, 0.013, 160, 6)), mat: mat({ color: '#8c90c0', flat: true, opacity: 0.6 }) }));
    /* Der Nordpol ist immer zur selben Seite (-x) gekippt */
    const holder = scene.add(node({ rot: [0, 0, TILT], scale: 0.46 }));
    const e = holder.add(earth());
    axisRod(holder, 1.75);
    const tip = holder.add(cloud(1));
    tip.set(0, [0, 1.75, 0], 0.4, '#ffe0a0', 0.9);
    /* Blasse Erden an den vier Stellen zeigen: Die Achse bleibt gleich */
    const ghosts = [0, 1, 2, 3].map((i) => {
      const g = scene.add(node({ pos: [Math.cos(i * Math.PI / 2) * R, 0, -Math.sin(i * Math.PI / 2) * R], rot: [0, 0, TILT] }));
      g.add(node({ geo: once('ss-ghost', () => geo.sphere(0.17, 20)), mat: skin('#5a98d0', '#bfe6ff', 0.25, { noise: 0 }) }));
      WW.kit.rod(g, [0, -0.45, 0], [0, 0.45, 0], 0.012, '#8a8470', 'flat');
      return g;
    });
    stars(scene);
    /* März steht vorne: Schild darunter, damit es die Sonne nicht verdeckt */
    ['Juni', 'September', 'Dezember', 'März'].forEach((m, i) => scene.label(m, V.add(ghosts[i].pos, [0, i === 3 ? -1.1 : 0.85, 0])));
    return (t) => {
      /* Ein Jahr dauert im Bild 16 Sekunden; Start im März */
      const a = -Math.PI / 2 + t * TAU / 16;
      holder.pos = [Math.cos(a) * R, 0, -Math.sin(a) * R];
      e.rot[1] = t * 2.5;
      e.globe.mat.sun = [-Math.cos(a), 0, Math.sin(a)];
      const quarter = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
      ghosts.forEach((g, i) => { g.visible = i !== quarter || Math.abs(Math.sin(2 * a)) > 0.45; });
    };
  }

  /* ---------- 5. Sommer und Winter ---------- */
  function jahreszeiten(scene) {
    mildSun(scene, { pos: [0, 0.65, 0], scale: 0.34 }, 3);
    const RADIUS = 0.82;
    /* Winter links, Sommer rechts; die Achse zeigt beide Male gleich */
    const globes = [-1, 1].map((side) => {
      const pos = [side * 1.9, 0.65, 0];
      const holder = scene.add(node({ pos, rot: [0, 0, TILT], scale: RADIUS }));
      const e = holder.add(earth({ sunDir: [-side, 0, 0] }));
      axisRod(holder, 1.5);
      const me = pin(e);
      /* Tagesweg von Deutschland: gelb im Licht, blau im Schatten */
      const ring = holder.add(cloud(48));
      for (let i = 0; i < 48; i++) {
        const p = onGlobe(HOME, i / 48 * TAU, 1.09);
        const lit = -side * (p[0] * Math.cos(TILT) - p[1] * Math.sin(TILT)) > 0;
        ring.set(i, p, lit ? 0.17 : 0.13, lit ? '#ffd860' : '#5a78d0', 0.95);
      }
      return { side, e, me };
    });
    [-1, 1].forEach((s) => {
      const b = scene.add(beam('#ffd27a', 0.02));
      scene.onUpdate((t) => b.set([s * 0.45, 0.65, 0], [s * 0.95, 0.65, 0], 1, 0.9, t));
    });
    /* Unten: gleich viel Licht trifft den Boden steil oder flach */
    const light = [-1, 1].map((side) => {
      const x = side * 1.5, y = -1.95;
      const up = (side > 0 ? 63 : 17) * Math.PI / 180;
      WW.kit.box(scene, [2.3, 0.14, 0.7], '#3c6048', [x, y - 0.08, 0], 'matte', 0.1);
      const width = 0.3 / Math.sin(up);   /* Abstand der Strahlen am Boden */
      const from = [side * -Math.cos(up), Math.sin(up), 0];
      const rays = [-1, 0, 1].map((k) => ({ end: [x + k * width, y, 0.1], b: scene.add(beam('#ffd27a', 0.022)) }));
      const patch = WW.kit.box(scene, [width * 2 + 0.16, 0.05, 0.4], mat({ color: side > 0 ? '#e8a840' : '#9a8450', flat: true }), [x, y + 0.01, 0.1]);
      return { rays, from, patch, len: side > 0 ? 1.0 : 0.9 };
    });
    stars(scene);
    scene.label('Dezember: Winter', [-1.9, 1.9, 0]);
    scene.label('Juni: Sommer', [1.9, 1.9, 0]);
    scene.label('8 Stunden hell', [-1.9, -0.75, 0.8]);
    scene.label('16 Stunden hell', [1.9, -0.75, 0.8]);
    scene.label('Flach: schwach', [-1.5, -2.75, 0.4]);
    scene.label('Steil: stark', [1.5, -2.75, 0.4]);
    return (t) => {
      const q = t % 12;
      globes.forEach((g) => {
        /* Die Nadel beginnt am Mittag auf der Sonnenseite */
        g.e.rot[1] = (g.side > 0 ? Math.PI : 0) + t * 0.9;
      });
      light.forEach(({ rays, from, patch, len }) => {
        const grow = smooth(0.3, 2, q);
        const fade = 1 - smooth(11.3, 12, q);
        rays.forEach(({ end, b }) => b.set(V.add(end, V.mul(from, len)), end, grow, fade, t));
        patch.alpha = smooth(1.6, 2.4, q) * fade;
        patch.visible = patch.alpha > 0.01;
      });
    };
  }

  /* ---------- 6. Das Jahr und der Schalttag ---------- */
  function schaltjahr(scene) {
    const C = [0, 0.65, 0], R = 1.3, DISK = [0, -1.65, 0], r = 0.7;
    const at = (a) => [C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R, 0];
    mildSun(scene, { pos: C, scale: 0.36 }, 3);
    scene.add(node({ geo: once('ss-leaporbit', () => geo.torus(R, 0.012, 160, 6)), mat: mat({ color: '#8c90c0', flat: true, opacity: 0.65 }), pos: C, rot: [Math.PI / 2, 0, 0] }));
    const line = scene.add(beam('#7fe0e8', 0.014));
    const e = scene.add(earth({ scale: 0.28 }));
    const trail = scene.add(cloud(30));
    /* Vier Viertelstücke ergeben zusammen einen ganzen Tag */
    const piece = (k) => once('ss-quarter' + k, () => geo.computeNormals(geo.surface((u, v) => {
      const a = Math.PI / 2 - (k + 0.03 + u * 0.94) * Math.PI / 2;
      return [Math.cos(a) * (0.03 + v * r), Math.sin(a) * (0.03 + v * r), 0];
    }, 20, 1)));
    const pieces = ['#c8843c', '#b86c48', '#c89c40', '#a87850'].map((color, k) =>
      scene.add(node({ geo: piece(k), mat: mat({ color, flat: true, opacity: 0.92 }), order: 0.2 })));
    scene.add(node({ geo: once('ss-dayring', () => geo.torus(r + 0.09, 0.018, 96, 8)), mat: mat({ color: '#d8c8b0', flat: true }), pos: DISK, rot: [Math.PI / 2, 0, 0] }));
    const shine = WW.kit.glow(scene, '#ffd27a', DISK, 2.6, 0);
    stars(scene);
    const year = scene.label('', e, [0, 1.1, 0]);
    scene.label('Start', at(0), [0.5, -0.15, 0]);
    const sum = scene.label('', [0, -2.8, 0]);
    return (t) => {
      /* Jedes Jahr 5 Sekunden, nach vier Jahren kurze Pause */
      const q = t % 25;
      const k = Math.min(3, Math.floor(q / 5));
      const f = q < 20 ? q / 5 - k : 0;
      const a = f * TAU;
      e.pos = at(a);
      e.rot[1] = t * 3;
      e.globe.mat.sun = [-Math.cos(a), -Math.sin(a), 0];
      line.set(V.lerp(C, at(0), 0.4), V.lerp(C, at(0), 1.18), 1, 0.75, t);
      for (let i = 0; i < 30; i++) {
        const g = (i + 1) / 30;
        trail.set(i, at(a * g), 0.1, '#bfeaff', q < 20 && a > 0.3 ? 0.55 * g : 0);
      }
      let done = 0;
      pieces.forEach((p, i) => {
        const fly = smooth((i + 1) * 5, (i + 1) * 5 + 1.1, q);
        p.visible = fly > 0;
        p.pos = V.lerp(at(0), DISK, fly);
        p.setScale(mix(0.25, 1, fly));
        if (fly > 0.95) done = i + 1;
      });
      year.setText(q < 20 ? `Jahr ${k + 1}: Tag ${Math.max(1, Math.ceil(f * 365))}` : 'Schaltjahr: 366 Tage');
      sum.setText(['Übrige Zeit sammeln', '¼ Tag übrig', '2 Viertel = ½ Tag', '¾ Tag', '1 ganzer Tag: 29. Februar!'][done]);
      shine.set2(DISK, 2.6, done === 4 ? 0.25 + 0.15 * Math.sin(t * 5) : 0);
    };
  }

  WW.addLesson({
    section: 'astronomie',
    topic: 'sonnensystem',
    id: 'tag-und-nacht',
    title: 'Tag und Nacht',
    summary: 'Warum es hell, dunkel, Sommer und Winter wird',
    view: { radius: 1.65, pitch: 0.12 },
    art: (scene) => {
      const holder = scene.add(node({ rot: [0.1, 0, TILT], scale: 1.15 }));
      const e = holder.add(earth({ sunDir: V.norm([-0.85, 0.2, 0.45]) }));
      axisRod(holder, 1.4);
      scene.add(bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed: 93, kind: 'glow' }));
      return (t) => { e.rot[1] = t * 0.35; };
    },
    steps: [
      {
        title: 'Eine Hälfte ist hell',
        text: '<p>Die Erde ist eine <b>Kugel</b>. Die <b>Sonne</b> kann immer nur <b>eine Hälfte</b> beleuchten.</p><p>Auf der hellen Seite ist <b>Tag</b>. Auf der dunklen Seite ist <b>Nacht</b>.</p>',
        fact: 'Während du schläfst, haben Kinder auf der anderen Seite der Erde Tag. Im Bild sind Größen und Abstände nicht maßstabsgetreu.',
        scene: halbhell, view: { radius: 3.1, pitch: 0.08 },
      },
      {
        title: 'Die Erde dreht sich',
        text: '<p>Die Erde <b>dreht sich</b> wie ein Kreisel um sich selbst. So kommst du ins Licht und wieder in den Schatten.</p><p>Von einem Mittag zum nächsten vergehen <b>24 Stunden</b>. Das ist <b>ein Tag</b> mit Nacht.</p>',
        fact: 'Durch die Drehung bist du in Deutschland etwa 1000 Kilometer pro Stunde schnell. Du merkst es nicht, weil sich alles um dich mitdreht.',
        scene: drehung, view: { radius: 3.1, pitch: 0.5, target: [-0.1, 0.1, 0] },
      },
      {
        title: 'Sonnenaufgang und Sonnenuntergang',
        text: '<p>Morgens geht die Sonne im <b>Osten</b> auf. Mittags steht sie bei uns im <b>Süden</b>. Abends geht sie im <b>Westen</b> unter.</p><p>Es sieht so aus, als ob die Sonne wandert. In Wirklichkeit <b>dreht sich die Erde</b> nach Osten.</p>',
        fact: 'Genau im Osten geht die Sonne nur im März und im September auf. Im Sommer geht sie weiter nördlich auf, im Winter weiter südlich.',
        scene: aufgang, view: { radius: 3.0, pitch: 0.3, target: [0, 0, 0] },
      },
      {
        title: 'Schiefe Achse, lange Reise',
        text: '<p>Die gedachte Linie durch Nordpol und Südpol heißt <b>Erdachse</b>. Sie steht <b>schief</b>.</p><p>Die Erde wandert in <b>einem Jahr</b> einmal um die Sonne. Dabei zeigt die Achse immer in <b>dieselbe Richtung</b>.</p>',
        fact: 'Der Nordpol zeigt fast genau zum Polarstern. Im Bild dreht sich die Erde viel seltener als in Wirklichkeit.',
        scene: reise, view: { radius: 3.1, pitch: 0.5 },
      },
      {
        title: 'Sommer und Winter',
        text: '<p>Im <b>Juni</b> neigt sich unsere Erdhälfte <b>zur Sonne</b>. Die Tage sind lang und das Licht kommt <b>steil</b>. Es wird warm.</p><p>Im <b>Dezember</b> neigt sie sich <b>von der Sonne weg</b>. Die Tage sind kurz und das Licht kommt <b>flach</b>. Es bleibt kalt.</p>',
        fact: 'Am Abstand zur Sonne liegt es nicht: Anfang Januar ist die Erde der Sonne sogar am nächsten! Auf der Südhalbkugel ist dann Sommer.',
        scene: jahreszeiten, view: { radius: 3.15, pitch: 0.05, target: [0, -0.2, 0] },
      },
      {
        title: 'Ein Jahr und der Schalttag',
        text: '<p>Eine Runde um die Sonne dauert etwa <b>365 ¼ Tage</b>. Der Kalender zählt aber nur <b>365</b>.</p><p>Nach vier Jahren sind aus den Vierteln ein <b>ganzer Tag</b> geworden. Den hängen wir als <b>29. Februar</b> an. Das ist ein <b>Schaltjahr</b>.</p>',
        fact: '2028 ist ein Schaltjahr. Ganz genau ist das Viertel nicht: Deshalb fällt der Schalttag in manchen vollen Hunderterjahren aus, zum Beispiel 2100.',
        scene: schaltjahr, view: { radius: 3.0, pitch: 0.02, target: [0, -0.05, 0] },
      },
    ],
  });
})(window.WW);
