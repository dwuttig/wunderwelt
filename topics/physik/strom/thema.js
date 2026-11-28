/* Thema: Physik › Strom */
WW.addTopic({
  section: 'physik',
  id: 'strom',
  theme: 'werkstatt',
  title: 'Strom',
  summary: 'Was bringt die Lampe zum Leuchten?',
  view: { radius: 1.7 },
  art: (scene) => {
    const { geo, node, cloud, models, kit } = WW;
    const g = scene.add(node());
    /* Glühbirne */
    kit.ball(g, models.skin('#ffe6b0', '#fff4d8', 0.14, { noise: 0 }), [0, 0.4, 0], 0.95, 'glass');
    kit.lathe(g, [[0.001, -1.3], [0.26, -1.25], [0.42, -1.1], [0.44, -0.55], [0.34, -0.45], [0.001, -0.44]], '#8e9cac');
    for (const y of [-1.0, -0.8, -0.62]) g.add(node({ geo: models.once('phy-thread', () => geo.torus(0.45, 0.04, 48, 8)), mat: kit.paint('#d8e0e8'), pos: [0, y, 0] }));
    for (const s of [-1, 1]) kit.rod(g, [s * 0.16, -0.45, 0], [s * 0.3, 0.35, 0], 0.025, '#d8c8a8');
    kit.tube(g, [[-0.3, 0.35, 0], [-0.2, 0.55, 0], [-0.1, 0.35, 0], [0, 0.55, 0], [0.1, 0.35, 0], [0.2, 0.55, 0], [0.3, 0.35, 0]], 0.035, '#ffd060', 'flat');
    const halo = g.add(cloud(1));
    return (t) => {
      halo.set(0, [0, 0.42, 0], 2.6, '#ffc860', 0.45 + 0.08 * Math.sin(t * 2.2));
      g.rot[1] = Math.sin(t * 0.35) * 0.5;
    };
  },
});
