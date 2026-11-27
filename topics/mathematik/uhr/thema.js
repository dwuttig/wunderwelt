/* Thema: Mathematik › Die Uhr */
WW.addTopic({
  section: 'mathematik',
  id: 'uhr',
  title: 'Die Uhr',
  summary: 'Stunden, Minuten, Viertel und halb',
  view: { radius: 1.6, pitch: 0 },
  /* Kleine Uhr, steht auf 10:10 */
  art: (scene) => {
    const { geo, node, bubbles } = WW;
    const { solid, once } = WW.models;
    const ball = once('ma-uhr-ball', () => geo.sphere(1, 20));
    const bar = once('ma-uhr-bar', () => geo.roundedBox(1, 1, 1, 0.25, 12));
    const gold = once('ma-uhr-gold', () => solid('#d89a50', '#ffe4b4'));
    const g = scene.add(node());
    g.add(node({ geo: ball, mat: once('ma-uhr-face', () => WW.mat({ color: '#1d3c5c', rim: '#203040', spec: 0.05 })), scale: [1.35, 1.35, 0.1] }));
    g.add(node({ geo: once('ma-uhr-rim', () => geo.torus(1.35, 0.09, 80, 12)), mat: gold, rot: [Math.PI / 2, 0, 0] }));
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      g.add(node({ geo: ball, mat: gold, pos: [Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0.1], scale: i % 3 ? 0.06 : 0.1 }));
    }
    const hand = (angle, length, width, color) => {
      const pivot = g.add(node({ pos: [0, 0, 0.17], rot: [0, 0, -angle] }));
      pivot.add(node({ geo: bar, mat: once('ma-uhr-' + color, () => solid(color, '#ffffff', { emissive: 0.22 })), pos: [0, length / 2 - 0.1, 0], scale: [width, length + 0.2, 0.07] }));
    };
    hand((10 + 10 / 60) * Math.PI / 6, 0.65, 0.15, '#f2705a');
    hand(Math.PI / 3, 0.98, 0.09, '#56c4ee');
    g.add(node({ geo: ball, mat: gold, pos: [0, 0, 0.23], scale: 0.12 }));
    scene.add(bubbles({ count: 22, inner: 2.2, outer: 4.5, size: 0.2, color: '#ffe8c0', seed: 320 }));
    return (t) => { g.rot[1] = Math.sin(t * 0.5) * 0.4; };
  },
});
