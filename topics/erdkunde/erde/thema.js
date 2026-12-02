/* Thema: Erdkunde › Unsere Erde */
(function (WW) {
  'use strict';
  const { node, bubbles, V } = WW;

  WW.addTopic({
    section: 'erdkunde',
    id: 'erde',
    title: 'Unsere Erde',
    summary: 'Kugel, Achse und Jahreszeiten',
    view: { radius: 1.65, pitch: 0.12 },
    art: (scene) => {
      const holder = scene.add(node({ rot: [0.1, 0, 0.41], scale: 1.15 }));
      const e = holder.add(WW.models.earth({ sunDir: V.norm([-0.85, 0.2, 0.45]) }));
      scene.add(bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed: 411, kind: 'glow' }));
      return (t) => { e.rot[1] = t * 0.35; };
    },
  });
})(window.WW);
