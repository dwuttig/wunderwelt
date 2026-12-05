/* Wunderwelt – Inhaltsverzeichnis: Bereiche, Themen, Unterthemen. */
(function (WW) {
  'use strict';
  const { models, bubbles } = WW;

  /* Ein Modell langsam hin und her drehen lassen (für Titelbilder). */
  function showcase(model, { tilt = 0, lean = 0, glints = true } = {}) {
    return (scene) => {
      const m = scene.add(models[model]());
      m.rot[0] = lean;
      m.rot[2] = tilt;
      if (glints) scene.add(bubbles({ count: 28, inner: 2.2, outer: 4.5, size: 0.24, seed: 5 }));
      return (t) => {
        if (m.update) m.update(t);
        m.rot[1] = Math.sin(t * 0.25) * 0.4;
        m.pos[1] = Math.sin(t * 0.5) * 0.08;
      };
    };
  }

  const sections = [
    { id: 'biologie', theme: 'zelle', title: 'Biologie', tagline: 'Alles, was lebt', art: showcase('mitochondrion', { tilt: 0.42, lean: -0.5 }), view: { radius: 2.05 } },
    { id: 'physik', theme: 'licht', title: 'Physik', tagline: 'Kräfte, Licht und Strom', art: showcase('atom'), view: { radius: 1.65 } },
    { id: 'chemie', theme: 'labor', title: 'Chemie', tagline: 'Woraus alles besteht', art: showcase('molecule'), view: { radius: 1.65 } },
    { id: 'mathematik', theme: 'tafel', title: 'Mathematik', tagline: 'Zahlen und Formen', art: showcase('crystal'), view: { radius: 1.7 } },
    { id: 'astronomie', theme: 'weltraum', title: 'Astronomie', tagline: 'Sterne und Planeten', art: showcase('planet'), view: { radius: 2.35 } },
    { id: 'erdkunde', theme: 'erde', title: 'Erdkunde', tagline: 'Unsere Erde', art: showcase('globe'), view: { radius: 1.75 } },
    { id: 'sachkunde', theme: 'garten', title: 'Sachkunde', tagline: 'Natur, Körper und Heimat', art: (scene) => {
      const f = scene.add(models.flower({ pos: [0, -0.4, 0], scale: 1.1, rot: [0.5, 0, 0] }));
      scene.add(bubbles({ count: 28, inner: 2.2, outer: 4.5, size: 0.22, color: '#eaffc8', seed: 141 }));
      return (t) => { f.rot[1] = t * 0.18; };
    }, view: { radius: 1.8 } },
    { id: 'tueftler', theme: 'werkstatt', title: 'Tüftler-Raum', tagline: 'Rätsel, die mehrere Bereiche verbinden', art: showcase('atom', { tilt: 0.3 }), view: { radius: 1.8 } },
  ].map((s) => ({ ...s, topics: [] }));

  const find = (list, id) => list.find((x) => x.id === id);

  function addTopic({ section, ...topic }) {
    const s = find(sections, section);
    if (!s) throw new Error('Unbekannter Bereich: ' + section);
    s.topics.push({ view: s.view, art: s.art, theme: s.theme, ...topic, lessons: [] });
  }

  function addLesson({ section, topic, ...lesson }) {
    const s = find(sections, section);
    const t = s && find(s.topics, topic);
    if (!t) throw new Error('Unbekanntes Thema: ' + section + '/' + topic);
    t.lessons.push({ view: t.view, art: t.art, theme: t.theme, ...lesson });
  }

  Object.assign(WW, { sections, addTopic, addLesson, find, showcase });
})(window.WW);

/* Hinweis auf der Startseite (wird vorgelesen und mit aufgenommen). */
WW.privacy = 'Hier werden keine Daten gesammelt. Es gibt keine Anmeldung, keine Werbung und nichts, was dich verfolgt. Deine Sterne merkt sich nur dein eigenes Gerät.';
WW.speech.known(WW.privacy);
