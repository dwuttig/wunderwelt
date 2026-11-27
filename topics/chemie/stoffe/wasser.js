/* Unterthema: Chemie › Stoffe › Wasser (fest, flüssig, gasförmig) */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, mat, smooth, mix, random, V } = WW;
  const { skin, solid, once, water, beam } = models;

  const N = 48;
  const SIZE = 0.17;

  /* ---------- Wo sitzt Teilchen i? (nur abhängig von i und t) ---------- */

  /* Eis: festes Gitter, die Teilchen zittern nur */
  function ice(i, t, shake = 1) {
    const x = i % 4, y = Math.floor(i / 4) % 4, z = Math.floor(i / 16);
    const j = 0.025 * shake;
    return [
      (x - 1.5) * 0.74 + (y % 2) * 0.2 - 0.1 + Math.sin(t * 13 + i * 5) * j,
      (y - 1.5) * 0.6 - 0.2 + Math.sin(t * 15 + i * 3) * j,
      (z - 1) * 0.7 + (x % 2) * 0.12 + Math.cos(t * 14 + i * 7) * j,
    ];
  }

  const rnd = random(211);
  const seeds = Array.from({ length: N }, () => Array.from({ length: 8 }, rnd));

  /* Flüssig: dicht beisammen am Boden, rutschen aneinander vorbei */
  function liquid(i, t) {
    const s = seeds[i];
    const x = i % 6, y = Math.floor(i / 6) % 4, z = Math.floor(i / 24);
    return [
      (x - 2.5) * 0.54 + (y % 2) * 0.18 - 0.09 + Math.sin(t * (0.7 + s[0]) + s[1] * 6) * 0.24,
      -1.38 + y * 0.4 + Math.sin(t * (0.9 + s[2]) + s[3] * 6) * 0.13,
      (z - 0.5) * 0.95 + Math.cos(t * (0.6 + s[4]) + s[5] * 6) * 0.35,
    ];
  }

  const bounce = (x, half) => {
    const w = half * 2;
    const m = (((x + half) % (2 * w)) + 2 * w) % (2 * w);
    return (m < w ? m : 2 * w - m) - half;
  };

  /* Gas: schnell und weit verteilt, prallen an den Wänden ab */
  function gas(i, t) {
    const s = seeds[i];
    return [
      bounce(s[0] * 20 + t * (0.9 + s[1]) * (i % 2 ? 1 : -1), 2.15),
      bounce(s[2] * 20 + t * (0.8 + s[3]) * (i % 3 ? 1 : -1), 1.65),
      bounce(s[4] * 20 + t * (0.5 + s[5] * 0.6), 1.0),
    ];
  }

  function molecules(scene, count = N, scale = SIZE, offset = [0, 0, 0]) {
    return Array.from({ length: count }, (_, i) => {
      const m = scene.add(water({ scale }));
      m.place = (p, t, spin) => {
        m.pos = V.add(p, offset);
        const s = seeds[i % N];
        m.rot = [s[6] * 6 * Math.min(1, spin) + t * spin * s[1], t * spin * s[3], s[7] * 6 * Math.min(1, spin) + (i % 2) * Math.PI + t * spin * s[5] * 0.7];
      };
      return m;
    });
  }

  /* Thermometer als Einblendung links; set(grad) */
  function thermometer(scene, x = -2.85) {
    const root = scene.hud(node({ pos: [x, -0.15, 0] }));
    const ball = once('ball40', () => geo.sphere(1, 40));
    const tube = once('thermoTube', () => geo.lathe([[0.001, -1.45], [0.15, -1.45], [0.15, 1.4], [0.13, 1.5], [0.08, 1.57], [0.001, 1.59]], 24));
    const column = once('beam', () => geo.lathe([[0.001, 0], [1, 0], [1, 1], [0.001, 1]], 10));
    const red = mat({ color: '#ff5a45', flat: true, emissive: 0.05 });
    root.add(node({ geo: tube, mat: skin('#bfe0ee', '#ffffff', 0.1, { noise: 0 }), order: 1 }));
    root.add(node({ geo: ball, mat: skin('#bfe0ee', '#ffffff', 0.12, { noise: 0 }), pos: [0, -1.55, 0], scale: 0.3, order: 1 }));
    root.add(node({ geo: ball, mat: red, pos: [0, -1.55, 0], scale: 0.21 }));
    const fill = root.add(node({ geo: column, mat: red, pos: [0, -1.5, 0], scale: [0.07, 1, 0.07] }));
    const label = scene.hudLabel('', root, [0, 1.62, 0]);
    return (degrees) => {
      fill.scale = [0.07, 0.25 + WW.clamp((degrees + 20) / 140) * 2.7, 0.07];
      label.setText(Math.round(degrees) + ' °C');
    };
  }

  const glassMat = () => skin('#a9d6e6', '#e8fbff', 0.04, { noise: 0, rimAlpha: 0.4 });

  function beaker(scene) {
    const g = scene.add(node({ pos: [0, 0, 0] }));
    g.add(node({ geo: once('beaker', () => geo.lathe([[0.001, -1.95], [1.9, -1.95], [2.02, -1.85], [2.02, 1.35], [2.12, 1.45]], 64)), mat: glassMat(), order: 0.8 }));
    g.add(node({ geo: once('beakerLip', () => geo.torus(2.1, 0.035)), mat: solid('#cdeefa', '#ffffff', { emissive: 0.2 }), pos: [0, 1.45, 0] }));
    return g;
  }

  function surface(scene) {
    return scene.add(node({
      geo: once('waterBody', () => geo.lathe([[0.001, -1.9], [1.86, -1.9], [1.97, -1.8], [1.97, 0.12], [0.001, 0.12]], 64)),
      mat: skin('#3f9fd0', '#bfeaff', 0.13, { noise: 0, rimAlpha: 0.28 }), order: 0.4,
    }));
  }

  function iceBlock(scene) {
    return scene.add(node({ geo: once('iceBlock', () => geo.roundedBox(3.5, 2.8, 2.3, 0.22)), mat: skin('#a8dcf0', '#f0fcff', 0.1, { noise: 0.45, noiseScale: 2.2 }), pos: [0, -0.2, 0], order: 0.5 }));
  }

  /* Haltekräfte zwischen Nachbarn im Eis */
  function bonds(scene) {
    const list = [];
    for (let i = 0; i < N; i++) {
      for (const [step, ok] of [[1, i % 4 < 3], [4, Math.floor(i / 4) % 4 < 3], [16, i < 32]]) {
        if (!ok) continue;
        const b = scene.add(beam('#6fb4d0', 0.014));
        b.set(ice(i, 0, 0), ice(i + step, 0, 0));
        b.children[1].visible = false;
        list.push({ b, i, j: i + step });
      }
    }
    return list;
  }

  const glints = (scene) => scene.add(bubbles({ count: 18, inner: 4, outer: 7, size: 0.18, color: '#d6f1ff', seed: 45, alpha: 0.6 }));

  /* ---------- 1. Teilchen ---------- */
  function teilchen(scene) {
    const big = scene.add(water({ scale: 1.15, pos: [0, 0.25, 0] }));
    const others = molecules(scene, 22, 0.15);
    glints(scene);
    scene.label('Sauerstoff', big, [0, 0.85, 0.4]);
    scene.label('Wasserstoff', big, [-0.95, -1.15, 0.3]);
    scene.label('Wasserstoff', big, [0.95, -1.15, 0.3]);
    return (t) => {
      big.rot[1] = Math.sin(t * 0.45) * 0.55;
      big.rot[2] = Math.sin(t * 0.7) * 0.07;
      others.forEach((m, i) => {
        const a = i * 2.4 + t * 0.12, r = 2.6 + (i % 3) * 0.45;
        m.place([Math.cos(a) * r, Math.sin(i * 1.7 + t * 0.4) * 1.9, Math.sin(a) * r * 0.6 - 1], t, 0.5);
      });
    };
  }

  /* ---------- 2. Eis ---------- */
  function fest(scene) {
    const ms = molecules(scene);
    bonds(scene);
    iceBlock(scene);
    const temp = thermometer(scene);
    glints(scene);
    scene.label('Eis: fest', [0, 1.25, 0]);
    return (t) => {
      ms.forEach((m, i) => m.place(ice(i, t), 0, 0));
      temp(-10);
    };
  }

  /* ---------- 3. Schmelzen ---------- */
  function schmelzen(scene) {
    const ms = molecules(scene);
    const links = bonds(scene);
    const block = iceBlock(scene);
    const glass = beaker(scene);
    const body = surface(scene);
    const temp = thermometer(scene);
    const heat = scene.add(cloud(1));
    glints(scene);
    const state = scene.label('Eis', [0, 1.35, 0]);
    return (t) => {
      const q = t % 14;
      const back = smooth(13, 14, q);
      const progress = ms.map((m, i) => {
        const high = (Math.floor(i / 4) % 4) / 3;
        const start = 3.2 + (1 - high) * 3.2 + seeds[i][0] * 0.8;
        return smooth(start, start + 1.8, q);
      });
      ms.forEach((m, i) => {
        const p = progress[i] * (1 - back);
        m.place(V.lerp(ice(i, t, 1 + smooth(0, 3, q) * 1.8), liquid(i, t), p), t, p * 0.5);
      });
      links.forEach(({ b, i, j }) => { b.alpha = 1 - Math.max(progress[i], progress[j]) * (1 - back); b.visible = b.alpha > 0.02; });
      const gone = smooth(3, 8.5, q) * (1 - back);
      block.setScale([1 - gone * 0.25, Math.max(0.05, 1 - gone), 1 - gone * 0.25]);
      block.pos = [0, -0.2 - gone * 1.35, 0];
      block.alpha = 1 - gone;
      body.alpha = gone;
      glass.alpha = 1;
      heat.set(0, [0, -2.4, 0], 4.5, '#ff8438', smooth(0.5, 2, q) * (1 - back) * (0.34 + 0.05 * Math.sin(t * 7)));
      temp(q < 3 ? mix(-10, 0, q / 3) : q < 8.5 ? 0 : mix(0, 20, smooth(8.5, 11, q)) * (1 - back) - 10 * back);
      state.setText(gone < 0.1 ? 'Eis' : gone < 0.9 ? 'Es schmilzt …' : 'Flüssiges Wasser');
    };
  }

  /* ---------- 4. Flüssig ---------- */
  function fluessig(scene) {
    const ms = molecules(scene);
    beaker(scene);
    surface(scene);
    const temp = thermometer(scene);
    glints(scene);
    scene.label('Wasser: flüssig', [0, 0.45, 0.8]);
    return (t) => {
      ms.forEach((m, i) => m.place(liquid(i, t), t, 0.5));
      temp(20);
    };
  }

  /* ---------- 5. Verdampfen ---------- */
  function sieden(scene) {
    const ms = molecules(scene);
    beaker(scene);
    const body = surface(scene);
    const temp = thermometer(scene);
    const heat = scene.add(cloud(9));
    const steam = scene.add(cloud(36));
    const r = random(97);
    const pops = Array.from({ length: 36 }, () => ({ x: (r() - 0.5) * 3.2, z: (r() - 0.5) * 1.6, p: r(), s: 0.14 + r() * 0.26 }));
    glints(scene);
    const state = scene.label('Es wird heiß …', [0.9, 1.9, 0]);
    return (t) => {
      const q = t % 15;
      const fade = 1 - smooth(14.2, 15, q);
      const hot = smooth(0, 4.5, q);
      ms.forEach((m, i) => {
        const fast = liquid(i, t + hot * Math.sin(t * 2.5 + i) * 0.6);
        const start = 4.5 + ((i * 17) % 32) * 0.28;
        const away = i % 3 === 0 ? 0 : smooth(start, start + 1.8, q);
        const g = gas(i, t);
        const up = [g[0] * 0.85, 1.6 + Math.abs(g[1]) * 0.85, g[2]];
        m.place(V.lerp(fast, up, away), t, 0.5 + away);
        m.alpha = fade;
      });
      const boil = smooth(4, 5.5, q) * fade;
      pops.forEach((b, i) => {
        const f = (b.p + t * 0.7) % 1;
        steam.set(i, [b.x + Math.sin(t * 4 + i) * 0.08, -1.8 + f * 1.95, b.z], b.s * (0.5 + f), '#e8fbff', boil * Math.sin(f * Math.PI), 'bubble');
      });
      for (let i = 0; i < 9; i++) {
        heat.set(i, [(i - 4) * 0.4, -2.2 + Math.sin(t * 9 + i * 2) * 0.07, 0.3], 1.1, i % 2 ? '#ff7a2e' : '#ffb040', hot * fade * 0.65);
      }
      body.setScale([1, 1 - smooth(6, 14, q) * 0.2 * fade, 1]);
      body.pos = [0, -smooth(6, 14, q) * 0.38 * fade, 0];
      temp(mix(20, 100, hot));
      state.setText(q < 4.5 ? 'Es wird heiß …' : 'Das Wasser kocht!');
    };
  }

  /* ---------- 6. Gas ---------- */
  function gasfoermig(scene) {
    const ms = molecules(scene);
    scene.add(node({ geo: once('gasBox', () => geo.roundedBox(4.9, 3.9, 2.6, 0.14)), mat: glassMat(), order: 0.8 }));
    const temp = thermometer(scene, -3.15);
    glints(scene);
    scene.label('Wasserdampf: gasförmig', [0, 1.95, 0]);
    return (t) => {
      ms.forEach((m, i) => m.place(gas(i, t), t, 1.5));
      temp(110);
    };
  }

  /* ---------- 7. Abkühlen ---------- */
  function abkuehlen(scene) {
    const ms = molecules(scene);
    const links = bonds(scene);
    const glass = beaker(scene);
    const body = surface(scene);
    const block = iceBlock(scene);
    const temp = thermometer(scene);
    const frost = scene.add(cloud(1));
    glints(scene);
    const state = scene.label('Wasserdampf', [0, 1.85, 0]);
    return (t) => {
      const q = t % 17;
      const back = smooth(16, 17, q);
      ms.forEach((m, i) => {
        const s = seeds[i];
        const wet = smooth(2 + s[0] * 3, 4 + s[0] * 3, q) * (1 - back);
        const hard = smooth(9 + s[2] * 2, 11.5 + s[2] * 2, q) * (1 - back);
        const p = V.lerp(V.lerp(gas(i, t), liquid(i, t), wet), ice(i, t, 0.8), hard);
        m.place(p, t * (1 - hard), mix(1.5, 0.5, wet) * (1 - hard));
      });
      const liquidShown = smooth(4, 7, q) * (1 - smooth(10, 13, q));
      body.alpha = liquidShown;
      glass.alpha = smooth(1.5, 3.5, q) * (1 - back);
      const frozen = smooth(11.5, 13.5, q) * (1 - back);
      block.alpha = frozen;
      links.forEach(({ b }) => { b.alpha = frozen; b.visible = frozen > 0.02; });
      frost.set(0, [0, -0.3, -0.6], 6, '#7fd0ff', smooth(8, 11, q) * (1 - back) * 0.22);
      temp(q < 8 ? mix(110, 20, smooth(1, 6, q)) : mix(20, -10, smooth(8, 11, q)) + 120 * back);
      state.setText(q < 4.5 ? 'Wasserdampf' : q < 7.5 ? 'Kondensieren: wieder flüssig' : q < 10 ? 'Wasser' : q < 13 ? 'Gefrieren …' : 'Wieder Eis');
    };
  }

  /* ---------- 8. Vergleich ---------- */
  function vergleich(scene) {
    const box = once('smallBox', () => geo.roundedBox(2.2, 2.6, 1.6, 0.16));
    const states = [
      { x: -2.55, name: 'Fest', at: (i, t) => V.mul(ice(i, t), 0.55) },
      { x: 0, name: 'Flüssig', at: (i, t) => { const p = liquid(i, t); return [p[0] * 0.5, p[1] * 0.7 - 0.05, p[2] * 0.55]; } },
      { x: 2.55, name: 'Gasförmig', at: (i, t) => { const p = gas(i, t); return [p[0] * 0.42, p[1] * 0.68, p[2] * 0.55]; } },
    ].map((s, k) => {
      const ms = molecules(scene, k === 2 ? 14 : 48, 0.1, [s.x, 0, 0]);
      scene.add(node({ geo: box, mat: glassMat(), pos: [s.x, 0, 0], order: 0.8 }));
      scene.label(s.name, [s.x, 1.35, 0]);
      return { ...s, ms, k };
    });
    glints(scene);
    return (t) => states.forEach(({ ms, at, k }) => ms.forEach((m, i) => m.place(at(i, t), t, [0, 0.5, 1.5][k])));
  }

  WW.addLesson({
    section: 'chemie',
    topic: 'stoffe',
    id: 'wasser',
    title: 'Wasser',
    summary: 'Eis, Wasser und Dampf',
    view: { radius: 1.9 },
    art: (scene) => {
      const g = scene.add(node());
      g.add(node({ geo: once('iceCube', () => geo.roundedBox(1.9, 1.9, 1.9, 0.25)), mat: skin('#a8dcf0', '#f0fcff', 0.25, { noise: 0.4, noiseScale: 2.5, emissive: 0.1 }), order: 0.5 }));
      [[-0.4, 0.35, 0], [0.45, -0.1, 0.2], [-0.15, -0.5, -0.3]].forEach((p) => g.add(water({ pos: p, scale: 0.22 })));
      return (t) => { g.rot = [0.35, 0.6 + t * 0.2, 0.1]; };
    },
    steps: [
      {
        title: 'Wasser besteht aus Teilchen',
        text: '<p>Alles Wasser besteht aus unvorstellbar vielen winzigen <b>Teilchen</b>. Sie heißen <b>Wassermoleküle</b>.</p><p>Jedes Teilchen besteht aus einem <b>Sauerstoff</b>-Atom und zwei <b>Wasserstoff</b>-Atomen. Deshalb nennt man Wasser auch <b>H₂O</b>.</p>',
        fact: 'In einem einzigen Wassertropfen sind mehr Moleküle, als es Sandkörner an allen Stränden der Erde gibt – viel, viel mehr!',
        scene: teilchen, view: { radius: 2.5, pitch: 0.05 },
      },
      {
        title: 'Fest: Eis',
        text: '<p>Ist Wasser kälter als <b>0 Grad</b>, wird es zu <b>Eis</b>.</p><p>Die Teilchen halten sich fest an ihrem Platz, in einem regelmäßigen Muster. Sie können nur ein bisschen <b>zittern</b>. Darum ist Eis hart.</p>',
        fact: 'Jede Schneeflocke ist aus Eis. Wegen des Musters der Teilchen hat sie meistens sechs Ecken oder Arme.',
        scene: fest, view: { radius: 3.2, pitch: 0.2, target: [-0.45, -0.1, 0] },
      },
      {
        title: 'Schmelzen',
        text: '<p>Wird Eis wärmer, zittern die Teilchen immer <b>stärker</b>.</p><p>Bei <b>0 Grad</b> reißen sie sich aus ihren festen Plätzen los. Das Eis <b>schmilzt</b> und wird zu flüssigem Wasser.</p>',
        fact: 'Solange noch Eis schmilzt, bleibt das Eiswasser bei etwa 0 Grad. Die Wärme wird zum Losreißen gebraucht.',
        scene: schmelzen, view: { radius: 3.2, pitch: 0.2, target: [-0.45, -0.15, 0] },
      },
      {
        title: 'Flüssig: Wasser',
        text: '<p>Im flüssigen Wasser bleiben die Teilchen dicht beisammen, aber sie <b>rutschen aneinander vorbei</b>.</p><p>Darum kann Wasser fließen und passt sich jeder Form an: im Glas, in der Pfütze oder in der Badewanne.</p>',
        fact: 'Dein Körper besteht zu mehr als der Hälfte aus Wasser.',
        scene: fluessig, view: { radius: 3.2, pitch: 0.22, target: [-0.45, -0.15, 0] },
      },
      {
        title: 'Verdampfen',
        text: '<p>Machst du das Wasser heiß, werden die Teilchen immer <b>schneller</b>.</p><p>Bei <b>100 Grad</b> kocht es. Überall entstehen Blasen, und viele Teilchen fliegen davon. Das Wasser <b>verdampft</b>.</p>',
        fact: 'Auch ohne Kochen verschwindet Wasser langsam in die Luft. Das nennt man Verdunsten – so trocknet eine Pfütze. Heißes Wasser fasst nur ein Erwachsener an!',
        scene: sieden, view: { radius: 3.8, pitch: 0.15, target: [-0.45, 0.65, 0] },
      },
      {
        title: 'Gasförmig: Wasserdampf',
        text: '<p>Als <b>Gas</b> sausen die Teilchen wild durch den Raum, weit voneinander entfernt.</p><p>Wasserdampf kann man <b>nicht sehen</b>. Er breitet sich überall aus.</p>',
        fact: 'Die weiße Wolke über dem Kochtopf ist kein Gas mehr. Das sind schon wieder winzige Wassertröpfchen. Als Dampf braucht Wasser rund 1700-mal so viel Platz.',
        scene: gasfoermig, view: { radius: 3.4, pitch: 0.18, target: [-0.45, 0, 0] },
      },
      {
        title: 'Und wieder zurück',
        text: '<p>Kühlt der Dampf ab, werden die Teilchen langsamer und finden zusammen: Er <b>kondensiert</b> zu Wasser.</p><p>Wird es kälter als 0 Grad, setzen sie sich wieder an feste Plätze: Das Wasser <b>gefriert</b>.</p>',
        fact: 'Nach dem Duschen ist der Spiegel beschlagen: Der Dampf ist am kühlen Glas zu Tröpfchen geworden.',
        scene: abkuehlen, view: { radius: 3.3, pitch: 0.2, target: [-0.45, 0, 0] },
      },
      {
        title: 'Dreimal Wasser',
        text: '<p>Eis, Wasser und Dampf sind <b>derselbe Stoff</b>. Die Teilchen bleiben immer gleich.</p><ul><li><b>Fest:</b> feste Plätze, nur zittern</li><li><b>Flüssig:</b> dicht beisammen, rutschen</li><li><b>Gasförmig:</b> weit verteilt, sausen</li></ul>',
        fact: 'In der Natur wandert Wasser im Kreis: Es verdunstet aus Meeren, bildet Wolken und fällt als Regen oder Schnee zurück.',
        scene: vergleich, view: { radius: 3.7, pitch: 0.1 },
      },
    ],
  });
})(window.WW);
