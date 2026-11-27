/* Unterthema: Biologie › Krankheiten › Viren
   Jede scene(scene)-Funktion baut ein 3D-Bild und gibt update(t) zurück.
   t = Sekunden seit Beginn; die Bewegung wird nur aus t berechnet,
   damit "Nochmal zeigen" funktioniert. */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, V, smooth, mix, random, sphereDirections } = WW;
  const { virus, cell, membrane, receptor, antibody, skin, solid, once } = models;

  const glints = (scene, o) => scene.add(bubbles({ count: 26, inner: 3.5, outer: 7, size: 0.22, seed: 3, ...o }));

  /* ---------- 1. Aufbau ---------- */
  function aufbau(scene) {
    const v = scene.add(virus({ scale: 1.5 }));
    glints(scene);
    scene.label('Hülle', v, [-0.7, 0.55, 0.55]);
    const tip = v.tips.reduce((best, p) => (p[0] + p[2] * 0.5 - p[1] * 0.4 > best[0] + best[2] * 0.5 - best[1] * 0.4 ? p : best));
    scene.label('Stachel', v, tip);
    scene.label('Bauplan', v, [0.1, -0.25, 0.35]);
    return (t) => {
      v.rot[1] = Math.sin(t * 0.35) * 0.35;
      v.pos[1] = Math.sin(t * 0.7) * 0.08;
    };
  }

  /* ---------- 2. Größenvergleich ---------- */
  function groesse(scene) {
    const big = scene.add(cell({ pos: [-1.3, -0.2, 0], scale: 2.7 }));
    const spot = [2.15, -0.9, 0.3];
    const tiny = scene.add(virus({ simple: true, pos: spot, scale: 0.027 }));
    const marker = scene.add(cloud(1));
    const lens = scene.add(node({ pos: [2.85, 1.45, 0] }));
    lens.add(node({ geo: once('lens', () => geo.torus(1.1, 0.045)), mat: solid('#d9eef5', '#ffffff', { emissive: 0.3 }), rot: [Math.PI / 2, 0, 0] }));
    const zoomed = lens.add(virus({ simple: true, scale: 0.62 }));
    const rays = [[-1.05, -0.3, 0], [0.45, -1.0, 0]].map((p) => V.add(lens.pos, p));
    rays.forEach((p) => scene.add(node({ geo: geo.tube([spot, p], 0.012, 20, 6), mat: skin('#d9eef5', '#ffffff', 0.35, { emissive: 0.4 }) })));
    glints(scene, { inner: 4.5, outer: 8 });
    scene.label('Eine Körperzelle', big, [-0.2, 0.75, 0.5]);
    scene.label('So winzig ist ein Virus!', spot);
    scene.label('Vergrößert', lens, [0, 1.1, 0]);
    return (t) => {
      marker.set(0, spot, 0.35 + 0.18 * Math.sin(t * 3), '#ff9d7a', 0.9);
      tiny.rot[1] = t;
      zoomed.rot[1] = t * 0.4;
    };
  }

  /* Zellhülle mit Andockstellen – für Schritt 3 und 4 */
  function surfaceWithReceptors(scene) {
    const skinPatch = scene.add(membrane({ pos: [0, -1.4, 0] }));
    const spots = [[0, 0], [-2.1, 0.7], [1.9, -1.1], [2.4, 1.3], [-1.5, -1.9], [-0.4, 2.3], [-3.1, -0.6], [0.8, -2.8]];
    const cups = spots.map(([x, z]) => skinPatch.add(receptor({ pos: [x, skinPatch.surfaceY(x, z), z] })));
    return { patch: skinPatch, cups, spots };
  }
  const DOCK = -1.4 + 0.42 + 1.38 * 0.95;

  /* ---------- 3. Andocken ---------- */
  function andocken(scene) {
    const { patch, cups } = surfaceWithReceptors(scene);
    const v = scene.add(virus({ scale: 0.95 }));
    const flash = scene.add(cloud(1));
    glints(scene);
    const vl = scene.label('Virus', v, [0.55, 0.9, 0.3]);
    scene.label('Andockstelle', cups[1], [0, 0.5, 0]);
    scene.label('Hülle der Zelle', patch, [2.3, -0.35, 1.7]);
    return (t) => {
      const q = t % 9;
      const p = smooth(0.3, 4.8, q);
      const free = 1 - p;
      v.pos = [free * 2.2, mix(2.1, DOCK, p) + Math.sin(q * 2.4) * 0.12 * free, free * -0.4];
      v.rot = [0, t * 0.9 * free, free * 0.8];
      v.alpha = smooth(0, 0.6, q) * (1 - smooth(8.4, 9, q));
      const hit = smooth(4.6, 5, q) * (1 - smooth(5.2, 7.5, q));
      flash.set(0, [0, -0.95, 0.1], 0.8 + hit * 2.2, '#d6fbff', hit);
      vl.setText(q > 4.8 ? 'Klick! Es passt.' : 'Virus');
    };
  }

  /* ---------- 4. Hineinschlüpfen ---------- */
  function hinein(scene) {
    const { patch, cups, spots } = surfaceWithReceptors(scene);
    const v = scene.add(virus({ scale: 0.95 }));
    const bubble = scene.add(node({ geo: once('vesicle', () => geo.sphere(1.55, 32, geo.wobble(0.03, 4, 6))), mat: skin('#d99a7c', '#ffd9b8', 0.14), order: 0.3 }));
    glints(scene);
    scene.label('Virus', v, [0.5, 0.8, 0.4]);
    const bl = scene.label('Bläschen', bubble, [-1.15, 0.75, 0.6]);
    scene.label('Im Inneren der Zelle', [-2.2, -3.1, 0.8]);
    return (t) => {
      const q = t % 10;
      const sink = smooth(1, 6.5, q);
      v.pos = [0, mix(DOCK, -3.35, sink), 0];
      v.rot[1] = smooth(5, 10, q) * 1.5;
      patch.setDent(2.4 * smooth(1, 4, q) * (1 - smooth(4.6, 6.3, q)));
      cups[0].pos = [spots[0][0], patch.surfaceY(0, 0) - 2.4 * smooth(1, 4, q) * (1 - smooth(4.6, 6.3, q)), spots[0][1]];
      bubble.pos = v.pos.slice();
      bubble.alpha = smooth(4.8, 6.2, q);
      bl.visible = q > 5.8;
      v.alpha = smooth(0, 0.5, q) * (1 - smooth(9.4, 10, q));
    };
  }

  /* ---------- 5. Bauplan wird frei ---------- */
  function bauplan(scene) {
    const c = scene.add(cell({ scale: 3.7, nucleus: [-0.45, 0.12, -0.1] }));
    const v = scene.add(virus({ scale: 0.7 }));
    const thread = scene.add(node({ geo: once('freeThread', () => models.coil(3, 0.62)), mat: solid('#ffd766', '#fff6d0', { emissive: 0.85 }) }));
    const halo = scene.add(cloud(1));
    const bench = [1.15, -1.25, 0.7];
    const ribo = scene.add(cloud(16));
    const r = random(31);
    const benches = Array.from({ length: 16 }, () => V.add(bench, [(r() - 0.5) * 1.5, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8]));
    glints(scene, { inner: 4.6, outer: 8 });
    const dl = scene.label('Bauplan des Virus', thread, [0, 0.5, 0]);
    scene.label('Zellkern', c.nucleus, [0, 0.28, 0]);
    scene.label('Werkbänke der Zelle', benches[3]);
    const start = [1.55, 1.15, 0.7];
    return (t) => {
      const q = t % 11;
      const open = smooth(1.2, 4, q);
      const travel = smooth(3.6, 7.5, q);
      v.pos = start;
      v.rot[1] = q * 0.5;
      v.setScale(0.7 * (1 + open * 0.35));
      v.alpha = (1 - open) * smooth(0, 0.6, q);
      v.genome.visible = false;
      v.glow.visible = false;
      thread.pos = V.lerp(start, V.add(bench, [-0.1, 0.35, 0.15]), travel);
      thread.rot = [q * 0.2, q * 0.35, 0];
      thread.setScale(0.7 + travel * 0.25);
      thread.alpha = smooth(0, 0.6, q) * (1 - smooth(10.4, 11, q));
      halo.set(0, thread.pos, 1.5, '#ffd270', 0.45 * thread.alpha);
      const work = smooth(7.2, 8.5, q);
      benches.forEach((p, i) => ribo.set(i, p, 0.22 + work * 0.14 * (1 + Math.sin(q * 5 + i)), work > 0.5 ? '#ffe9a8' : '#a8e4ee', 0.9, 'bubble'));
      dl.visible = q > 2.5;
    };
  }

  /* ---------- 6. Virenfabrik ---------- */
  function fabrik(scene) {
    const c = scene.add(cell({ scale: 3.5, nucleus: [-0.4, 0.08, -0.15] }));
    const total = 24;
    const r = random(55);
    const copies = sphereDirections(total).map((d, i) => {
      const rad = 1.35 + r() * 1.45;
      const v = scene.add(virus({ simple: true, scale: 0.29 }));
      v.home = [d[0] * rad + 0.35, d[1] * rad * 0.85, d[2] * rad * 0.7 + 0.2];
      v.order0 = (i * 11) % total;
      return v;
    });
    const sparks = scene.add(cloud(total));
    glints(scene, { inner: 4.6, outer: 8 });
    const counter = scene.label('Neue Viren: 0', [0.3, 2.75, 0]);
    scene.label('Zellkern', c.nucleus, [0, -0.25, 0.2]);
    const bench = [1.15, -0.9, 0.6];
    return (t) => {
      const q = t % 13;
      let n = 0;
      copies.forEach((v, i) => {
        const born = 1 + 8 * Math.sqrt(v.order0 / total);
        const g = smooth(born, born + 1.4, q);
        if (q > born + 0.4) n++;
        v.pos = V.lerp(bench, v.home, g);
        v.pos[1] += Math.sin(t * 1.3 + i) * 0.07;
        v.rot = [i, t * 0.4 + i, 0];
        v.setScale(0.29 * (0.3 + 0.7 * g));
        v.alpha = smooth(born, born + 0.3, q) * (1 - smooth(12.4, 13, q));
        const s = Math.max(0, 1 - Math.abs(q - born - 0.2) * 2.2);
        sparks.set(i, bench, 0.4 + s * 1.2, '#fff0b8', s);
      });
      counter.setText('Neue Viren: ' + n);
    };
  }

  /* ---------- 7. Ausschwärmen ---------- */
  function ausschwaermen(scene) {
    const host = scene.add(cell({ scale: 1.9 }));
    const places = [[-5, 1.9, -0.8], [4.9, 2.3, -1.2], [4.4, -2.7, 0.2], [-4.4, -2.9, -0.4]];
    const others = places.map((p, i) => scene.add(cell({ pos: p, scale: 1.25, seed: 10 + i, rot: [0, 0, i] })));
    const total = 28;
    const r = random(77);
    const swarm = sphereDirections(total).map((d, i) => {
      const v = scene.add(virus({ simple: true, scale: 0.21 }));
      const target = places[i % places.length];
      v.from = V.mul(d, 0.4 + r() * 1.1);
      v.mid = V.mul(d, 2.6 + r() * 1.1);
      const toward = V.norm(V.sub([0, 0, 0], target));
      v.to = V.add(target, V.mul(V.norm(V.add(toward, V.mul(d, 0.8))), 1.55));
      v.delay = r() * 1.6;
      return v;
    });
    const glow = scene.add(cloud(others.length + 1));
    glints(scene, { inner: 6, outer: 10 });
    scene.label('Kranke Zelle', host, [0, 0.95, 0.4]);
    const next = scene.label('Nächste Zelle', others[0], [0, 0.95, 0.3]);
    return (t) => {
      const q = t % 11;
      swarm.forEach((v, i) => {
        const a = smooth(1.2 + v.delay, 3.8 + v.delay, q), b = smooth(3.6 + v.delay, 7.5 + v.delay, q);
        v.pos = V.lerp(V.lerp(v.from, v.mid, a), v.to, b);
        v.rot = [i + t * 0.3, t * 0.5, i];
        v.alpha = smooth(0, 0.5, q) * (1 - smooth(10.4, 11, q));
      });
      const burst = smooth(1.2, 2, q) * (1 - smooth(2, 4.5, q));
      glow.set(0, [0, 0, 0], 4 + burst * 4, '#ffb066', burst * 0.7);
      const weak = smooth(2, 6, q) * (1 - smooth(10.4, 11, q));
      host.setScale(1.9 * (1 - weak * 0.2));
      host.alpha = 1 - weak * 0.55;
      const reached = smooth(7, 8.5, q) * (1 - smooth(10.4, 11, q));
      places.forEach((p, i) => glow.set(i + 1, p, 3.4, '#ff6f55', reached * (0.28 + 0.1 * Math.sin(t * 4 + i))));
      next.visible = q > 5;
    };
  }

  /* ---------- 8. Körperabwehr ---------- */
  function abwehr(scene) {
    const homes = [[-0.5, 0.9, 0], [0.9, -0.7, 0.5], [-1.3, -1.1, -0.3]];
    const germs = homes.map(() => scene.add(virus({ simple: true, scale: 0.55 })));
    const r = random(91);
    const dirs = [[-0.9, 0.5, 0.35], [0.8, 0.55, 0.3], [0.1, -0.9, 0.5], [-0.1, 0.4, 1]];
    const bodies = [];
    homes.forEach((_, g) => dirs.forEach((d, k) => {
      const ab = scene.add(antibody({ scale: 0.55 }));
      ab.germ = g;
      ab.out = V.norm(V.add(d, [(r() - 0.5) * 0.4, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4]));
      ab.from = V.mul(V.norm([r() - 0.3, r() - 0.5, r() - 0.2]), 6.5);
      ab.delay = 0.5 + r() * 1.8 + k * 0.15;
      /* Arme zeigen zum Virus */
      ab.basis = WW.M.alignY(V.mul(ab.out, -1));
      bodies.push(ab);
    }));
    const eater = scene.add(node({ pos: [8, 0, 0] }));
    const blob = once('eater', () => geo.sphere(1, 48, geo.wobble(0.11, 3.4, 12)));
    eater.add(node({ geo: blob, mat: skin('#8fb9cc', '#e4f8ff', 0.12, { noise: 0.25 }), scale: 2.45, order: 1 }));
    const core = eater.add(node({ geo: blob, mat: skin('#8f86c4', '#e0dcff', 0.4, { emissive: 0.15 }), pos: [1.35, 0.7, -0.6], scale: 0.65 }));
    eater.add(bubbles({ count: 40, inner: 0.8, outer: 2.2, size: 0.17, color: '#dff6ff', seed: 12 }));
    glints(scene, { inner: 5, outer: 9 });
    const al = scene.label('Antikörper', bodies[0], [0, -0.55, 0]);
    const el = scene.label('Fresszelle', core, [0, 0.8, 0]);
    return (t) => {
      const q = t % 14;
      const come = smooth(5.5, 9.5, q);
      eater.pos = [mix(7.8, 0.1, come), mix(0.6, -0.2, come), 0];
      eater.rot[2] = Math.sin(t * 0.6) * 0.08;
      eater.setScale([1 + Math.sin(t * 1.4) * 0.03, 1 - Math.sin(t * 1.4) * 0.03, 1]);
      eater.alpha = 1 - smooth(13.3, 14, q);
      const digest = smooth(9.8, 12.8, q);
      const centers = homes.map((p, i) => V.lerp(V.add(p, [Math.sin(t * 0.8 + i * 2) * 0.15, Math.cos(t * 0.7 + i) * 0.15, 0]), V.mul(p, 0.65), digest));
      const size = 1 - digest * 0.9;
      const show = smooth(0, 0.6, q) * (1 - smooth(11.8, 12.8, q));
      germs.forEach((v, i) => {
        v.pos = centers[i];
        v.rot[1] = t * 0.25 * (1 - smooth(2, 4, q));
        v.setScale(0.55 * size);
        v.alpha = show;
      });
      bodies.forEach((ab) => {
        const p = smooth(ab.delay, ab.delay + 2.4, q);
        const seat = V.add(centers[ab.germ], V.mul(ab.out, 1.05 * size));
        ab.pos = V.lerp(ab.from, seat, p);
        ab.setScale(0.55 * size);
        ab.alpha = show * smooth(ab.delay - 0.3, ab.delay + 0.3, q);
      });
      al.visible = q > 2 && q < 9;
      el.visible = come > 0.5 && q < 13;
    };
  }

  /* ---------- 9. Seife ---------- */
  function schutz(scene) {
    const v = scene.add(virus({ scale: 1.35 }));
    const total = 70;
    const foam = scene.add(cloud(total));
    const r = random(101);
    const soap = sphereDirections(total).map((d) => ({ d, rad: 1.45 + r() * 0.5, s: 0.22 + r() * r() * 0.7, delay: r() * 2 }));
    glints(scene);
    const sl = scene.label('Seifenschaum', [-1.8, 1.55, 0.6]);
    const vl = scene.label('Virus', v, [0.55, 0.65, 0.6]);
    return (t) => {
      const q = t % 11;
      const wash = smooth(3.6, 7.5, q);
      v.rot[1] = t * 0.2;
      v.alpha = smooth(0, 0.6, q) * (1 - smooth(10.4, 11, q));
      v.envelope.setScale(1 + wash * 0.8);
      v.envelope.alpha = 1 - wash;
      v.capsid.alpha = 1 - wash;
      v.glow.alpha = 1 - wash;
      v.genome.alpha = 1 - smooth(6.5, 9, q);
      v.spikes.forEach((s, i) => {
        const off = wash * (1.1 + (i % 5) * 0.28);
        s.pos = V.mul(s.direction, 0.98 + off);
        s.pos[1] -= wash * wash * (0.6 + (i % 3) * 0.3);
        s.alpha = 1 - smooth(6, 9, q);
      });
      soap.forEach((b, i) => {
        const p = smooth(b.delay, b.delay + 2.2, q);
        const rad = mix(5.2, b.rad, p) + wash * 1.2;
        const a = t * 0.25;
        const pos = [(b.d[0] * Math.cos(a) - b.d[2] * Math.sin(a)) * rad, b.d[1] * rad - smooth(7, 11, q) * 2.5, (b.d[0] * Math.sin(a) + b.d[2] * Math.cos(a)) * rad];
        foam.set(i, pos, b.s, '#cdefff', 0.8 * p * (1 - smooth(10, 11, q)), 'bubble');
      });
      sl.visible = q > 2 && q < 9;
      vl.setText(wash > 0.6 ? 'Kaputt!' : 'Virus');
      vl.visible = q < 9.5;
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'krankheiten',
    id: 'viren',
    title: 'Viren',
    summary: 'Wie winzige Viren uns krank machen',
    view: { radius: 1.75 },
    art: (scene) => {
      const v = scene.add(virus({ rot: [0.2, 0.4, 0.2] }));
      scene.add(bubbles({ count: 30, inner: 2.2, outer: 4.5, size: 0.24, seed: 15 }));
      return (t) => { v.rot[1] = 0.4 + t * 0.18; };
    },
    steps: [
      {
        title: 'Was ist ein Virus?',
        text: '<p>Ein Virus ist ein <b>winzig kleines Teilchen</b>. Es kann Krankheiten machen, zum Beispiel Schnupfen, Grippe oder Windpocken.</p><p>Innen steckt sein <b>Bauplan</b>. Außen herum ist eine <b>Hülle</b>. Bei manchen Viren hat die Hülle <b>Stacheln</b>.</p>',
        fact: 'Viren sehen ganz verschieden aus. Dieses hier ähnelt einem Grippevirus oder Coronavirus.',
        scene: aufbau, view: { radius: 2.4 },
      },
      {
        title: 'Wie klein ist ein Virus?',
        text: '<p>Dein Körper besteht aus vielen kleinen Bausteinen: den <b>Zellen</b>. Sie sind so klein, dass du sie ohne Mikroskop nicht sehen kannst.</p><p>Ein Virus ist noch viel kleiner: Dieses hier ist ungefähr <b>100-mal kleiner</b> als eine Zelle!</p>',
        fact: 'Wäre eine Zelle so groß wie ein Klassenzimmer, dann wäre das Virus nur etwa so groß wie ein Tennisball.',
        scene: groesse, view: { radius: 3.8, target: [0, 0.2, 0], pitch: 0.08 },
      },
      {
        title: 'Das Virus dockt an',
        text: '<p>Ein Virus kann sich nicht allein vermehren. Es braucht eine Zelle.</p><p>An der Hülle der Zelle gibt es <b>Andockstellen</b>. Passt ein Stachel genau hinein, bleibt das Virus hängen – wie ein <b>Schlüssel im Schloss</b>.</p>',
        fact: 'Nicht jeder Schlüssel passt in jedes Schloss. Schnupfenviren mögen zum Beispiel am liebsten die Zellen in deiner Nase.',
        scene: andocken, view: { radius: 2.9, pitch: 0.26, target: [0, 0.35, 0] },
      },
      {
        title: 'Hinein in die Zelle',
        text: '<p>Die Zelle bemerkt den Trick nicht. Sie stülpt ihre Hülle um das Virus herum, als wäre es etwas Nützliches.</p><p>So rutscht das Virus in einem kleinen <b>Bläschen</b> ins Innere.</p>',
        fact: 'Manche Viren verschmelzen stattdessen direkt mit der Hülle der Zelle.',
        scene: hinein, view: { radius: 3.5, pitch: 0.22, target: [0, -1.5, 0] },
      },
      {
        title: 'Der Bauplan wird frei',
        text: '<p>Drinnen öffnet sich das Virus und gibt seinen <b>Bauplan</b> frei.</p><p>Die Zelle hat winzige <b>Werkbänke</b>. Dort baut sie normalerweise alles, was sie selbst braucht. Jetzt liest sie aus Versehen den Plan des Virus.</p>',
        fact: 'Die Werkbänke heißen Ribosomen. Manche Viren bringen ihren Bauplan auch bis in den Zellkern.',
        scene: bauplan, view: { radius: 3.9, pitch: 0.1 },
      },
      {
        title: 'Die Virenfabrik',
        text: '<p>Nun arbeitet die Zelle wie eine <b>Fabrik</b> für Viren. Sie baut neue Baupläne, Hüllen und Stacheln und setzt alles zusammen.</p><p>Aus einem einzigen Virus werden sehr, sehr viele!</p>',
        fact: 'Eine einzige Zelle kann Hunderte oder sogar Tausende neue Viren bauen.',
        scene: fabrik, view: { radius: 3.8, pitch: 0.1 },
      },
      {
        title: 'Die Viren schwärmen aus',
        text: '<p>Die neuen Viren verlassen die Zelle. Dabei geht die Zelle oft <b>kaputt</b>.</p><p>Jedes neue Virus sucht sich die <b>nächste Zelle</b>. So breiten sich die Viren im Körper aus – und du fühlst dich krank.</p>',
        fact: 'Beim Husten, Niesen oder über die Hände können Viren auch zu anderen Menschen gelangen.',
        scene: ausschwaermen, view: { radius: 4.8, pitch: 0.1 },
      },
      {
        title: 'Dein Körper wehrt sich',
        text: '<p>Zum Glück hast du eine <b>Abwehr</b>! Sie bildet <b>Antikörper</b>. Die sehen aus wie ein Y und heften sich an die Viren.</p><p>Dann kommt eine <b>Fresszelle</b> und verschlingt sie.</p><p>Danach merkt sich dein Körper das Virus. Beim nächsten Mal ist er viel schneller.</p>',
        fact: 'Fieber ist oft ein Zeichen, dass deine Abwehr fleißig arbeitet. Dann brauchst du Ruhe und genug zu trinken.',
        scene: abwehr, view: { radius: 3.4, pitch: 0.1 },
      },
      {
        title: 'So schützt du dich',
        text: '<p>Du kannst deinem Körper helfen:</p><ul><li><b>Hände waschen</b> mit Seife, 20 bis 30 Sekunden lang</li><li>In die <b>Armbeuge</b> niesen und husten</li><li><b>Genug schlafen</b>, frische Luft und gesundes Essen</li><li><b>Impfen:</b> Dabei übt deine Abwehr schon vorher, ein Virus zu erkennen</li></ul>',
        fact: 'Seife zerstört die Hülle vieler Viren und spült sie von der Haut. Antibiotika helfen nicht gegen Viren, sondern nur gegen Bakterien.',
        scene: schutz, view: { radius: 2.9, pitch: 0.1 },
      },
    ],
  });
})(window.WW);
