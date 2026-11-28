/* Thema: Erdkunde › Wasser auf der Erde */
(function (WW) {
  'use strict';
  const { models, geo, node, bubbles } = WW;
  const { skin, solid, once } = models;

  WW.addTopic({
    section: 'erdkunde',
    id: 'wasser',
    title: 'Wasser auf der Erde',
    summary: 'Meer, Wolken, Regen und Flüsse',
    view: { radius: 1.75 },
    art: (scene) => {
      /* Ein großer Wassertropfen über kleinen Wellenringen */
      const drop = scene.add(node({
        geo: once('erd-drop', () => geo.lathe(Array.from({ length: 25 }, (_, i) => {
          const a = (i / 24) * Math.PI;
          return [Math.max(0.001, Math.sin(a) * 0.82 * Math.pow(Math.max(0, Math.cos(a / 2)), 0.7)), -Math.cos(a) * 0.82 + Math.pow(i / 24, 3) * 0.55];
        }), 40)),
        mat: skin('#3f9fd8', '#cdeeff', 0.5, { emissive: 0.12 }),
      }));
      const rings = [0, 1, 2].map(() => scene.add(node({ geo: once('erd-ripple', () => geo.torus(1, 0.025, 72, 8)), mat: solid('#5fb8e0', '#e8fbff', { emissive: 0.15 }), pos: [0, -1.15, 0] })));
      scene.add(bubbles({ count: 24, inner: 2.2, outer: 4.2, size: 0.22, color: '#d6f1ff', seed: 301 }));
      return (t) => {
        drop.pos = [0, 0.15 + Math.sin(t * 1.4) * 0.1, 0];
        drop.rot[1] = t * 0.3;
        rings.forEach((r, i) => {
          const f = (t * 0.3 + i / 3) % 1;
          r.setScale([0.35 + f * 1.15, 1, 0.35 + f * 1.15]);
          r.alpha = 1 - f;
        });
      };
    },
  });
})(window.WW);
