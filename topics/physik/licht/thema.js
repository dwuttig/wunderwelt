/* Thema: Physik › Licht */
WW.addTopic({
  section: 'physik',
  id: 'licht',
  title: 'Licht',
  summary: 'Warum ist die Welt so schön bunt?',
  view: { radius: 2.1 },
  art: (scene) => {
    const { geo, node, models } = WW;
    const g = scene.add(node());
    const glass = geo.prism(1.15, 1);
    g.add(node({ geo: glass, mat: models.skin('#a9d6e6', '#ffffff', 0.14, { noise: 0 }) }));
    const edges = glass.edges.map(([a, b]) => {
      const e = g.add(models.beam('#8fb4c4', 0.022));
      e.set(a, b);
      return e;
    });
    const white = g.add(models.beam('#fff4e0', 0.07));
    const colors = ['#ff4438', '#ff9a2e', '#ffe94a', '#4ee36a', '#3f8cff', '#a45cff'];
    const rays = colors.map((c) => g.add(models.beam(c, 0.055)));
    return (t) => {
      white.set([-2.8, -0.8, 0], [-0.5, 0, 0], 1, 1, t);
      rays.forEach((r, i) => r.set([0.45, 0, 0], [2.7, -0.1 - i * 0.26, 0], 1, 1, t));
      edges.forEach((e) => e.children[1].visible = false);
      g.rot[1] = Math.sin(t * 0.3) * 0.3;
    };
  },
});
