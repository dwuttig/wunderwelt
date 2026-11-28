/* Thema: Physik › Schall */
WW.addTopic({
  section: 'physik',
  id: 'schall',
  theme: 'werkstatt',
  title: 'Schall',
  summary: 'Wie kommt der Ton zu deinem Ohr?',
  view: { radius: 1.8 },
  art: (scene) => {
    const { node, cloud, kit } = WW;
    const g = scene.add(node());
    /* Stimmgabel: Stiel und zwei Zinken */
    kit.rod(g, [-0.9, -0.95, 0], [-0.9, -0.3, 0], 0.07, '#b4c2ce');
    kit.tube(g, [[-1.08, 0.85, 0], [-1.08, -0.2, 0], [-0.9, -0.38, 0], [-0.72, -0.2, 0], [-0.72, 0.85, 0]], 0.065, '#d8e0e8');
    const rings = g.add(cloud(14));
    return (t) => {
      for (let i = 0; i < 14; i++) {
        const k = i % 7, f = (t * 0.35 + k / 7) % 1, a = (i < 7 ? 1 : -1) * 0.5;
        const y = (k - 3) * 0.1;
        rings.set(i, [-0.6 + f * 1.9, y * (1 + f * 2) + a * 0.02, 0.1], 0.1 + f * 0.1, i < 7 ? '#8fd0ff' : '#ffe0a0', Math.sin(f * Math.PI) * 0.9, 'bubble');
      }
      g.rot[1] = Math.sin(t * 0.35) * 0.35;
    };
  },
});
