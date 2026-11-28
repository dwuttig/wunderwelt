/* Thema: Erdkunde › Vulkane */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random } = WW;
  const { once } = models;

  WW.addTopic({
    section: 'erdkunde',
    id: 'vulkane',
    theme: 'vulkan',
    title: 'Vulkane',
    summary: 'Feuerberge und was in der Erde steckt',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, -0.35, 0] }));
      g.add(node({
        geo: once('erd-artCone', () => geo.lathe([[0.001, -0.75], [1.55, -0.75], [1.1, -0.45], [0.68, 0.05], [0.42, 0.65], [0.3, 0.62], [0.001, 0.45]], 44)),
        mat: mat({ color: '#664438', rim: '#b05830', noise: 0.4, noiseScale: 4, spec: 0.1 }),
      }));
      g.add(node({ geo: once('erd-artLava', () => geo.sphere(1, 24)), mat: mat({ color: '#d85418', flat: true }), pos: [0, 0.58, 0], scale: [0.31, 0.08, 0.31] }));
      [0.2, 2.3, 4.4].forEach((a, k) => g.add(node({
        geo: once('erd-artStream' + k, () => geo.tube([[0.4, 0.65], [0.55, 0.32], [0.72, 0.03], [0.95, -0.25 - k * 0.07]]
          .map(([r, y], i) => [Math.cos(a + i * 0.07) * (r + 0.03), y, Math.sin(a + i * 0.07) * (r + 0.03)]), (v) => 0.07 * (1 - v * 0.5), 30, 8)),
        mat: mat({ color: '#e0601c', rim: '#ff9030', emissive: 0.12 }),
      })));
      const sparks = g.add(cloud(24));
      const r = random(401);
      const list = Array.from({ length: 24 }, () => [(r() - 0.5) * 1.2, (r() - 0.5) * 1.2, r()]);
      scene.add(bubbles({ count: 20, inner: 2.2, outer: 4.2, size: 0.18, color: '#ffa040', seed: 403 }));
      return (t) => {
        g.rot[1] = t * 0.25;
        list.forEach(([x, z, p], i) => {
          const f = (p + t * 0.4) % 1;
          sparks.set(i, [x * f, 0.65 + 2.4 * f - 1.9 * f * f, z * f], 0.2, i % 3 ? '#ff8428' : '#ffc860', Math.sin(f * Math.PI), 'glow');
        });
      };
    },
  });
})(window.WW);
