/* Thema: Physik › Kräfte */
WW.addTopic({
  section: 'physik',
  id: 'kraefte',
  theme: 'werkstatt',
  title: 'Kräfte',
  summary: 'Was zieht und drückt an den Dingen?',
  view: { radius: 1.75 },
  art: (scene) => {
    const { node, cloud, models, kit } = WW;
    const g = scene.add(node());
    /* Hufeisenmagnet über der Erdkugel */
    const magnet = g.add(node({ pos: [0, 0.55, 0] }));
    for (const s of [-1, 1]) {
      const color = s < 0 ? '#d03a32' : '#2f9450';
      const arc = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI / 2 - s * (i / 8) * (Math.PI / 2);
        return [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0];
      });
      kit.tube(magnet, [...arc, [s * 0.62, -0.25, 0], [s * 0.62, -0.5, 0]], 0.2, color);
      kit.rod(magnet, [s * 0.62, -0.5, 0], [s * 0.62, -0.72, 0], 0.2, '#b4c2ce');
    }
    const earth = g.add(models.earth({ pos: [0, -0.9, 0], scale: 0.55, sunDir: [-0.45, 0.45, 0.75] }));
    const sparks = g.add(cloud(8));
    return (t) => {
      for (let i = 0; i < 8; i++) {
        const s = i % 2 ? 1 : -1, f = (t * 0.5 + i / 8) % 1;
        sparks.set(i, [s * (0.42 + f * 0.2), -0.45 + 0.28 * f, 0.25], 0.16, '#ffe9a8', Math.sin(f * Math.PI), 'bubble');
      }
      earth.globe.rot[1] = t * 0.2;
      g.rot[1] = Math.sin(t * 0.35) * 0.45;
    };
  },
});
