/* Thema: Astronomie › Mond */
WW.addTopic({
  section: 'astronomie',
  id: 'mond',
  title: 'Der Mond',
  summary: 'Unser Nachbar am Himmel',
  view: { radius: 1.45 },
  art: (scene) => {
    const m = scene.add(WW.models.moon({ sunDir: [-0.8, 0.25, 0.5] }));
    scene.add(WW.bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed: 51, kind: 'glow' }));
    return (t) => { m.rot[1] = t * 0.12; };
  },
});
