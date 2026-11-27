/* Unterthema: Astronomie › Mond › Mondphasen
   Aufbau: Die Sonne steht links (-x). Der Winkel e ist der Weg des Mondes
   seit Neumond; von oben gesehen läuft er gegen den Uhrzeigersinn. */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, mat, smooth, mix, random, V } = WW;
  const { skin, solid, once, beam, moon, earth, sun } = models;

  const ORBIT = 2.6;
  const onOrbit = (e) => [-Math.cos(e) * ORBIT, 0, Math.sin(e) * ORBIT];
  /* Sonnenrichtung, wie man sie von der Erde aus beim Blick zum Mond sieht */
  const fromEarth = (e) => [Math.sin(e), 0.001, -Math.cos(e)];

  function phaseName(e) {
    const d = ((e * 180 / Math.PI) % 360 + 360) % 360;
    if (d < 12 || d > 348) return 'Neumond';
    if (d < 78) return 'Zunehmende Sichel';
    if (d < 102) return 'Zunehmender Halbmond';
    if (d < 168) return 'Zunehmender Mond';
    if (d <= 192) return 'Vollmond';
    if (d <= 258) return 'Abnehmender Mond';
    if (d <= 282) return 'Abnehmender Halbmond';
    return 'Abnehmende Sichel';
  }

  const stars = (scene) => scene.add(bubbles({ count: 90, inner: 6, outer: 11, size: 0.07, color: '#ffffff', seed: 61, kind: 'glow', speed: 0.1 }));

  /* Sonnenlicht: Lichtpunkte, die von links nach rechts fliegen */
  function sunlight(scene, count = 60) {
    const c = scene.add(cloud(count));
    const r = random(67);
    const list = Array.from({ length: count }, () => ({ y: (r() - 0.5) * 1.2, z: (r() - 0.5) * 7, p: r() }));
    scene.onUpdate((t) => list.forEach((s, i) => {
      const f = (s.p + t * 0.12) % 1;
      c.set(i, [-5.4 + f * 2.4, s.y, s.z], 0.22, '#ffd98a', Math.sin(f * Math.PI));
    }));
  }

  /* Draufsicht: Erde in der Mitte, Mondbahn, Sonne links */
  function system(scene) {
    const s = scene.add(sun({ pos: [-6.6, 0, 0], scale: 0.75 }));
    sunlight(scene);
    const e = scene.add(earth({ scale: 0.62 }));
    scene.add(node({ geo: once('orbitRing', () => geo.torus(ORBIT, 0.014, 160, 8)), mat: skin('#d8c8b0', '#ffffff', 0.35, { emissive: 0.4, noise: 0 }) }));
    const m = scene.add(moon({ scale: 0.36 }));
    /* Pfeilstrahlen zeigen, woher das Sonnenlicht kommt */
    const arrows = [-1.7, 0, 1.7].map((z) => ({ z, b: scene.add(beam('#ffd27a', 0.03)) }));
    scene.onUpdate((t) => arrows.forEach(({ z, b }) => b.set([-4.9, 0, z], [-3.4, 0, z], 1, 0.9, t)));
    scene.label('Sonnenlicht', [-3.9, 0, -1.7]);
    return { sun: s, earth: e, moon: m };
  }

  /* Fenster „Blick von der Erde“: set(sonnenrichtung, wie man sie dort sieht) */
  function skyView(scene) {
    const m = scene.window(moon({ scale: 0.98 }));
    m.rot[1] = -0.4;   /* Der Mond zeigt uns immer dieselbe Seite */
    const mat0 = m.children[0].mat;
    const { color, color2 } = mat0;
    return {
      set(dir, name) {
        m.light(dir);
        scene.caption(name || phaseName(Math.atan2(dir[0], -dir[2])));
      },
      phase(e) { this.set(fromEarth(e), phaseName(e)); },
      redden(k) {
        mat0.color = V.lerp(color, [0.62, 0.2, 0.1], k);
        mat0.color2 = V.lerp(color2, [0.4, 0.1, 0.06], k);
      },
    };
  }

  /* Sonnenrichtung aus Sicht eines Betrachters auf der Erde, der zum Mond schaut */
  function seenFrom(earthPos, moonPos, sunDir) {
    const forward = V.norm(V.sub(moonPos, earthPos));
    const right = V.norm(V.cross(forward, [0, 1, 0]));
    const up = V.cross(right, forward);
    return [V.dot(sunDir, right), V.dot(sunDir, up), -V.dot(sunDir, forward)];
  }

  const DIAGRAM = { radius: 3.1, pitch: 0.85, target: [-0.4, 0, 0] };

  /* Der Mond wandert zur Stellung "goal" und bleibt dort. */
  function phaseScene(goal) {
    return (scene) => {
      const s = system(scene);
      const sky = skyView(scene);
      const sight = scene.add(beam('#7fe0e8', 0.018));
      stars(scene);
      scene.label('Erde', s.earth, [0, -0.7, 0.7]);
      scene.label('Mond', s.moon, [0, 1.1, 0]);
      return (t) => {
        const e = goal - (1 - smooth(0.4, 4.4, t)) * Math.PI / 2;
        const p = onOrbit(e);
        s.moon.pos = p;
        s.moon.rot[1] = e;
        s.earth.rot[1] = t * 0.5;
        sight.set(V.mul(p, 0.27), V.mul(p, 0.84), smooth(4.2, 5.4, t), 0.9, t);
        sky.phase(e);
      };
    };
  }

  /* ---------- 1. Der Mond leuchtet nicht selbst ---------- */
  function angestrahlt(scene) {
    const s = scene.add(sun({ pos: [-2.9, 0.7, -0.5], scale: 0.7 }));
    const m = scene.add(moon({ pos: [1.5, 0.45, 0], scale: 1.05 }));
    const e = scene.add(earth({ pos: [-0.2, -1.85, 0.6], scale: 0.55 }));
    const sunDir = V.norm(V.sub(s.pos, m.pos));
    m.light(sunDir);
    e.globe.mat.sun = V.norm(V.sub(s.pos, e.pos));
    const toMoon = [-0.28, 0, 0.28].map(() => scene.add(beam('#ffd27a', 0.035)));
    const toEarth = [scene.add(beam('#fff4e0', 0.03)), scene.add(beam('#fff4e0', 0.03))];
    stars(scene);
    skyView(scene).set(seenFrom(e.pos, m.pos, sunDir));
    scene.label('Sonne: leuchtet selbst', s, [0, 1.2, 0]);
    scene.label('Mond: wird angestrahlt', m, [0, 1.1, 0]);
    scene.label('Erde', e, [-1.1, 0, 0.4]);
    return (t) => {
      const q = t % 10;
      const fade = 1 - smooth(9.3, 10, q);
      toMoon.forEach((b, i) => b.set([-2.1, 0.7 + (i - 1) * 0.35, -0.3], [0.42, 0.5 + (i - 1) * 0.42, 0.35], smooth(0.5, 3, q), fade, t));
      toEarth.forEach((b, i) => b.set([0.75 + i * 0.3, -0.35 - i * 0.12, 0.7], [0.02 + i * 0.28, -1.35 - i * 0.14, 0.9], smooth(3, 5, q), fade, t));
      e.rot[1] = t * 0.4;
    };
  }

  /* ---------- 2. Immer eine Hälfte hell ---------- */
  function haelften(scene) {
    const m = scene.add(moon({ scale: 1.6 }));
    const s = scene.add(sun({ scale: 0.38 }));
    const rays = [-0.8, 0, 0.8].map((y) => ({ y, b: scene.add(beam('#ffd27a', 0.025)) }));
    const home = scene.add(earth({ pos: [0.5, -2.15, 1.7], scale: 0.34 }));
    const sight = scene.add(beam('#7fe0e8', 0.018));
    const sky = skyView(scene);
    stars(scene);
    scene.label('Erde', home, [1.3, -0.2, 0]);
    const day = scene.label('Helle Hälfte', [0, 0, 0]);
    const night = scene.label('Dunkle Hälfte', [0, 0, 0]);
    scene.label('Sonne', s, [0, 1.3, 0]);
    return (t) => {
      const a = Math.sin(t * 0.35) * 0.95;
      const dir = [-Math.cos(a), 0, -Math.sin(a)];
      m.light(dir);
      m.rot[1] = -a;
      s.pos = V.mul(dir, 3.5);
      rays.forEach(({ y, b }) => b.set(V.add(V.mul(dir, 3.0), [0, y * 0.5, 0]), V.add(V.mul(dir, 1.75), [0, y, 0]), 1, 0.8, t));
      day.target = V.add(V.mul(dir, 0.95), [0, 0.75, 1.1]);
      night.target = V.add(V.mul(dir, -0.95), [0, -0.55, 1.1]);
      home.globe.mat.sun = dir;
      sight.set(V.lerp(home.pos, m.pos, 0.16), V.lerp(home.pos, m.pos, 0.42), 1, 0.9, t);
      sky.set(seenFrom(home.pos, m.pos, dir));
    };
  }

  /* ---------- 3. Der Mond kreist ---------- */
  function kreisen(scene) {
    const s = system(scene);
    const trail = scene.add(cloud(14));
    const sight = scene.add(beam('#7fe0e8', 0.018));
    const sky = skyView(scene);
    stars(scene);
    scene.label('Erde', s.earth, [0, 1.15, 0]);
    scene.label('Mond', s.moon, [0, 1.1, 0]);
    return (t) => {
      const e = 0.6 + t * 0.55;
      s.moon.pos = onOrbit(e);
      s.moon.rot[1] = e;
      s.earth.rot[1] = t * 1.6;
      sight.set(V.mul(s.moon.pos, 0.27), V.mul(s.moon.pos, 0.84), 1, 0.9, t);
      sky.phase(e);
      for (let i = 0; i < 14; i++) trail.set(i, onOrbit(e - 0.13 - i * 0.07), 0.2, '#bfeaff', 0.7 * (1 - i / 14));
    };
  }

  /* ---------- 8. Alle Phasen ---------- */
  function alle(scene) {
    const s = system(scene);
    const sky = skyView(scene);
    for (let i = 0; i < 8; i++) {
      scene.add(moon({ pos: onOrbit(i * Math.PI / 4), scale: 0.2, rot: [0, i * Math.PI / 4, 0] }));
    }
    const halo = scene.add(cloud(1));
    stars(scene);
    scene.label('Erde', s.earth, [0, -0.7, 0.7]);
    return (t) => {
      const e = t * 0.42;
      s.moon.pos = onOrbit(e);
      s.moon.rot[1] = e;
      s.earth.rot[1] = t * 1.2;
      halo.set(0, s.moon.pos, 1.5, '#7fe0e8', 0.4);
      sky.phase(e);
    };
  }

  /* ---------- 9. Kein Erdschatten ---------- */
  function schatten(scene) {
    const s = scene.add(sun({ pos: [-5.4, 0, 0], scale: 0.7 }));
    sunlight(scene, 40);
    const e = scene.add(earth({ pos: [-1.3, -0.2, 0], scale: 0.8 }));
    scene.add(node({
      geo: once('shadow', () => geo.lathe([[0.001, 0], [0.78, 0], [0.5, 4.9], [0.001, 4.9]], 48)),
      mat: mat({ color: '#01040a', flat: true, opacity: 0.62 }), pos: [-1.1, -0.2, 0], rot: [0, 0, -Math.PI / 2], order: -0.4,
    }));
    const m = scene.add(moon({ scale: 0.36 }));
    const full = m.children[0].mat;
    const normal = { color: full.color, color2: full.color2 };
    const sky = skyView(scene);
    stars(scene);
    scene.label('Schatten der Erde', [0.5, -0.75, 0]);
    scene.label('Sonnenlicht', [-3.2, 0.5, 0]);
    scene.label('Erde', e, [0, 1.15, 0]);
    const ml = scene.label('', m, [0, 1.15, 0]);
    return (t) => {
      const q = t % 16;
      const eclipse = q >= 8;
      const f = (q % 8) / 8;
      m.pos = [2.3, mix(eclipse ? -0.2 : 0.9, eclipse ? -0.2 : 0.9, f), mix(2.6, -2.6, f)];
      const inside = eclipse ? 1 - smooth(0.45, 0.85, Math.abs(m.pos[2])) : 0;
      full.color = V.lerp(normal.color, [0.62, 0.2, 0.1], inside);
      full.color2 = V.lerp(normal.color2, [0.4, 0.1, 0.06], inside);
      m.alpha = smooth(0, 0.08, f) * (1 - smooth(0.92, 1, f));
      e.rot[1] = t * 0.5;
      s.rot[1] = t * 0.1;
      sky.redden(inside);
      sky.set(seenFrom(e.pos, m.pos, V.norm(V.sub(s.pos, m.pos))), inside > 0.5 ? 'Mondfinsternis' : 'Vollmond');
      ml.setText(!eclipse ? 'Meistens: Mond zieht vorbei' : inside > 0.5 ? 'Mondfinsternis!' : 'Selten: genau in den Schatten');
    };
  }

  WW.addLesson({
    section: 'astronomie',
    topic: 'mond',
    id: 'mondphasen',
    title: 'Mondphasen',
    summary: 'Voll, halb oder unsichtbar?',
    view: { radius: 1.45 },
    window: 'Blick von der Erde',
    art: (scene) => {
      const m = scene.add(moon({ sunDir: [1, 0.15, 0.12] }));
      scene.add(bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed: 63, kind: 'glow' }));
      return (t) => { m.rot[1] = -0.4 + Math.sin(t * 0.2) * 0.2; };
    },
    steps: [
      {
        title: 'Der Mond leuchtet nicht selbst',
        text: '<p>Nachts sieht der Mond aus wie eine Lampe. Er macht aber <b>kein eigenes Licht</b>.</p><p>Die <b>Sonne</b> strahlt ihn an. Der Mond wirft einen Teil des Lichts zurück – bis zu uns auf die <b>Erde</b>.</p>',
        fact: 'Der Mond ist eine Kugel aus Gestein. Die Bilder hier sind nicht maßstabsgetreu: In Wirklichkeit ist alles viel weiter voneinander entfernt.',
        scene: angestrahlt, view: { radius: 3.1, pitch: 0.08, target: [-0.6, 0, 0] },
      },
      {
        title: 'Immer eine Hälfte ist hell',
        text: '<p>Die Sonne kann immer nur <b>eine Hälfte</b> des Mondes beleuchten. Dort ist Tag.</p><p>Auf der anderen Hälfte ist Nacht. Sie bleibt dunkel.</p>',
        fact: 'Genauso ist es bei der Erde: Während du Tag hast, ist auf der anderen Seite Nacht.',
        scene: haelften, view: { radius: 3.2, pitch: 0.15, target: [-0.3, -0.15, 0] },
      },
      {
        title: 'Der Mond kreist um die Erde',
        text: '<p>Der Mond wandert in einem großen Kreis um die <b>Erde</b>. Für eine Runde braucht er etwa <b>vier Wochen</b>.</p><p>Deshalb schauen wir jeden Tag ein bisschen anders auf seine helle Hälfte. Mal sehen wir viel davon, mal wenig.</p>',
        fact: 'Hier siehst du alles von weit oben. Die Erde dreht sich in Wirklichkeit etwa 27-mal, während der Mond eine Runde schafft.',
        scene: kreisen, view: { radius: 3.1, pitch: 0.85, target: [-0.4, 0, 0] },
      },
      {
        title: 'Neumond: nicht zu sehen',
        text: '<p>Jetzt steht der Mond zwischen <b>Erde und Sonne</b>.</p><p>Seine helle Hälfte zeigt von uns weg. Wir schauen auf die <b>dunkle Seite</b> – darum sehen wir ihn nicht.</p>',
        fact: 'Bei Neumond steht der Mond am Tageshimmel in der Nähe der Sonne. Schau niemals direkt in die Sonne!',
        scene: phaseScene(0), view: DIAGRAM,
      },
      {
        title: 'Zunehmender Halbmond',
        text: '<p>Nach etwa einer Woche ist der Mond eine Viertelrunde weiter.</p><p>Von der Erde aus sehen wir die <b>halbe helle Seite</b> und die halbe dunkle Seite. Bei uns leuchtet jetzt die <b>rechte</b> Hälfte.</p>',
        fact: 'Merke dir: Rechts hell – der Mond nimmt zu. (Das gilt bei uns auf der Nordhalbkugel.)',
        scene: phaseScene(Math.PI / 2), view: DIAGRAM,
      },
      {
        title: 'Vollmond',
        text: '<p>Nach etwa zwei Wochen steht die <b>Erde zwischen Sonne und Mond</b>.</p><p>Wir schauen genau auf die <b>ganze helle Hälfte</b>. Der Mond ist rund und leuchtet die ganze Nacht.</p>',
        fact: 'Der Vollmond geht ungefähr dann auf, wenn die Sonne untergeht.',
        scene: phaseScene(Math.PI), view: DIAGRAM,
      },
      {
        title: 'Abnehmender Halbmond',
        text: '<p>Nach etwa drei Wochen sehen wir wieder nur die Hälfte – diesmal leuchtet die <b>linke</b> Seite.</p><p>Der Mond <b>nimmt ab</b>, bis er bei Neumond wieder verschwindet.</p>',
        fact: 'Den abnehmenden Halbmond kannst du oft morgens am blauen Himmel entdecken.',
        scene: phaseScene(Math.PI * 1.5), view: DIAGRAM,
      },
      {
        title: 'Eine ganze Runde',
        text: '<p>Die verschiedenen Formen heißen <b>Mondphasen</b>:</p><p><b>Neumond</b> → zunehmend → <b>Vollmond</b> → abnehmend → wieder Neumond.</p><p>Von einem Vollmond zum nächsten dauert es etwa <b>29 ½ Tage</b>.</p>',
        fact: 'Das Wort „Monat“ ist mit dem Wort „Mond“ verwandt.',
        scene: alle, view: DIAGRAM,
      },
      {
        title: 'Ist das der Schatten der Erde?',
        text: '<p>Nein! Die Mondphasen entstehen <b>nicht</b> durch den Erdschatten.</p><p>Meistens zieht der Mond oberhalb oder unterhalb des Schattens vorbei. Nur <b>selten</b>, bei Vollmond, wandert er genau hindurch. Das ist eine <b>Mondfinsternis</b>.</p>',
        fact: 'Bei einer völligen Mondfinsternis sieht der Mond oft rötlich aus. Etwas Sonnenlicht wird durch die Lufthülle der Erde zu ihm gelenkt.',
        scene: schatten, view: { radius: 2.9, pitch: 0.18, yaw: -0.35, target: [0.2, 0, 0] },
      },
    ],
  });
})(window.WW);
