/* Thema: Biologie › Krankheiten */
WW.addTopic({
  section: 'biologie',
  id: 'krankheiten',
  title: 'Krankheiten',
  summary: 'Warum werden wir krank – und wieder gesund?',
  view: { radius: 1.75 },
  art: (scene) => {
    const v = scene.add(WW.models.virus());
    scene.add(WW.bubbles({ count: 30, inner: 2.2, outer: 4.5, size: 0.24, seed: 8 }));
    return (t) => { v.rot[1] = t * 0.18; v.rot[2] = 0.25; };
  },
});
