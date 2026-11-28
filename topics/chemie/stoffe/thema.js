/* Thema: Chemie › Stoffe */
WW.addTopic({
  section: 'chemie',
  id: 'stoffe',
  title: 'Stoffe',
  summary: 'Fest, flüssig oder gasförmig?',
  view: { radius: 1.8 },
  art: (scene) => {
    const m = scene.add(WW.models.water({ scale: 0.85 }));
    scene.add(WW.bubbles({ count: 30, inner: 2.2, outer: 4, size: 0.28, color: '#d6f1ff', seed: 33 }));
    return (t) => { m.rot[1] = Math.sin(t * 0.5) * 0.7; m.pos[1] = 0.1 + Math.sin(t) * 0.08; };
  },
});
