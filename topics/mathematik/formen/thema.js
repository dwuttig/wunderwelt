/* Thema: Mathematik › Formen */
WW.addTopic({
  section: 'mathematik',
  id: 'formen',
  title: 'Formen',
  summary: 'Ecken, Kanten und Flächen entdecken',
  view: { radius: 1.6 },
  /* Würfel, Kugel und Kegel */
  art: (scene) => {
    const { geo, node, bubbles } = WW;
    const { solid, once } = WW.models;
    const paint = (color) => once('ma-formen-art-' + color, () => solid(color, '#ffe8c8', { emissive: 0.1 }));
    const g = scene.add(node());
    g.add(node({ geo: once('ma-formen-art-cube', () => geo.roundedBox(1.15, 1.15, 1.15, 0.12)), mat: paint('#3f98b0'), pos: [-0.55, -0.35, 0], rot: [0.35, 0.65, 0] }));
    g.add(node({ geo: once('ma-formen-art-ball', () => geo.sphere(0.55, 28)), mat: paint('#d8685c'), pos: [0.8, -0.45, 0.35] }));
    g.add(node({ geo: once('ma-formen-art-cone', () => geo.lathe([[0.001, 0], [0.6, 0], [0.6, 0], [0.001, 1.25]], 40)), mat: paint('#e0a048'), pos: [0.35, 0.15, -0.45] }));
    scene.add(bubbles({ count: 22, inner: 2.2, outer: 4.5, size: 0.2, color: '#ffe8c0', seed: 330 }));
    return (t) => { g.rot[1] = Math.sin(t * 0.5) * 0.5; };
  },
});
