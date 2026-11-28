/* Thema: Astronomie › Sonne und Planeten */
(function (WW) {
  'use strict';
  const { models, bubbles, node, geo, mat } = WW;
  const { once, sun } = models;

  WW.addTopic({
    section: 'astronomie',
    id: 'sonnensystem',
    title: 'Sonne und Planeten',
    summary: 'Unsere Familie im Weltall',
    view: { radius: 1.65, pitch: 0.5 },
    art: (scene) => {
      const s = scene.add(sun({ scale: 0.42 }));
      s.children[1].set(0, [0, 0, 0], 3.6, '#ffae45', 0.55);
      s.children[1].set(1, [0, 0, 0], 5, '#ff8a30', 0.15);
      const planets = [
        { r: 0.72, size: 0.12, color: '#c9a074', speed: 0.7, a: 0.5 },
        { r: 1.05, size: 0.15, color: '#4a8cc8', speed: 0.45, a: 3.4 },
        { r: 1.42, size: 0.2, color: '#d89a60', speed: 0.28, a: 5.5 },
      ].map((p) => {
        scene.add(node({
          geo: once('ss-art-orbit' + p.r, () => geo.torus(p.r, 0.012, 120, 6)),
          mat: mat({ color: '#8a8ab8', flat: true, opacity: 0.55 }),
        }));
        const m = mat({ color: p.color, rim: '#807060', noise: 0.25, sun: [-1, 0, 0] });
        return { ...p, m, n: scene.add(node({ geo: once('ss-ball', () => geo.sphere(1, 28)), mat: m, scale: p.size })) };
      });
      scene.add(bubbles({ count: 40, inner: 2.6, outer: 5, size: 0.1, color: '#ffffff', seed: 71, kind: 'glow' }));
      return (t) => planets.forEach((p) => {
        const a = p.a + t * p.speed;
        p.n.pos = [Math.cos(a) * p.r, 0, -Math.sin(a) * p.r];
        p.m.sun = [-Math.cos(a), 0.25, Math.sin(a)];
      });
    },
  });
})(window.WW);
