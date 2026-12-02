/* Thema: Erdkunde › Wetter */
(function (WW) {
  'use strict';
  const { node, cloud, kit } = WW;

  WW.addTopic({
    section: 'erdkunde',
    id: 'wetter',
    theme: 'himmel',
    title: 'Wetter',
    summary: 'Sonne, Wolken, Wind und Regen',
    view: { radius: 1.75 },
    art: (scene) => {
      /* Sonne hinter einer Wolke, darunter fällt Regen */
      const g = scene.add(node());
      kit.ball(g, '#ffd450', [-0.55, 0.55, -0.2], 0.55, 'solid');
      for (const [x, y, s] of [[0, 0.1, 0.5], [0.5, 0, 0.4], [-0.45, -0.02, 0.38], [0.15, 0.4, 0.38]]) kit.ball(g, '#e4edf8', [x, y, 0.1], s, 'glass');
      const rain = g.add(cloud(18));
      return (t) => {
        for (let i = 0; i < 18; i++) {
          const f = (t * 0.55 + i / 18) % 1;
          rain.set(i, [-0.55 + ((i * 37) % 100) / 100 * 1.4, -0.25 - f * 1.1, 0.25], 0.16, '#6fc4ff', Math.sin(f * Math.PI), 'bubble');
        }
        g.rot[1] = Math.sin(t * 0.35) * 0.4;
      };
    },
  });
})(window.WW);
