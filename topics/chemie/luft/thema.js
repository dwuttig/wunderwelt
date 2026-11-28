/* Thema: Chemie › Luft */
(function (WW) {
  'use strict';
  const { node, bubbles, kit, sphereDirections } = WW;

  WW.addTopic({
    section: 'chemie',
    id: 'luft',
    title: 'Luft',
    summary: 'Unsichtbar, aber überall',
    theme: 'himmel',
    view: { radius: 1.8 },
    /* Eine Luftblase voller Teilchen: je zwei Kugeln bilden ein Teilchen */
    art: (scene) => {
      const g = scene.add(node());
      kit.ball(g, '#cfeaff', [0, 0, 0], 1.3, 'ghost');
      const parts = sphereDirections(11).map((d, i) => {
        const m = g.add(node({ pos: [d[0] * 0.82, d[1] * 0.82, d[2] * 0.82] }));
        const color = i % 5 === 2 ? '#ff7d68' : '#8fc4ff';
        for (const s of [-1, 1]) kit.ball(m, color, [s * 0.11, 0, 0], 0.16);
        return m;
      });
      scene.add(bubbles({ count: 22, inner: 1.9, outer: 3.6, size: 0.2, color: '#ffffff', seed: 61, alpha: 0.6 }));
      return (t) => {
        g.rot[1] = t * 0.22;
        g.pos[1] = Math.sin(t * 0.8) * 0.08;
        parts.forEach((m, i) => { m.rot = [t * 0.4 + i, i * 1.3, t * 0.3 + i * 2]; });
      };
    },
  });
})(window.WW);
