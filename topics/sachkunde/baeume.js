/* Unterthema: Sachkunde › Pflanzen und Tiere › Bäume im Jahreslauf (Lehrplan Sachunterricht Klasse 2) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'pflanzen-tiere', id: 'baeume', flat: true,
    title: 'Bäume im Jahreslauf', summary: 'Laubbäume, Nadelbäume und die Jahreszeiten',
    steps: [
      {
        title: 'Laubbaum und Nadelbaum',
        text: '<p>Ein <b>Laubbaum</b> hat breite Blätter, zum Beispiel die Eiche oder die Buche. Ein <b>Nadelbaum</b> hat Nadeln, zum Beispiel die Fichte oder die Kiefer.</p><p>Laubbäume tragen <b>Früchte</b>, wie Eicheln oder Bucheckern. Nadelbäume tragen <b>Zapfen</b>.</p>',
        fact: 'Die Lärche ist ein Nadelbaum, der im Herbst seine Nadeln verliert.',
        scene: pic([
          { e: '🌳', x: -1.6, y: 0.2, size: 1.8, label: 'Laubbaum' }, { e: '🌲', x: 1.6, y: 0.2, size: 1.8, label: 'Nadelbaum' },
          { e: '🍂', x: -1.6, y: -1.4, size: 0.8, label: 'Blatt' }, { e: '🌰', x: 1.6, y: -1.4, size: 0.8, label: 'Zapfen', at: 3.4 },
        ], { gap: 1.2 }), view,
      },
      {
        title: 'Frühling: Frühblüher',
        text: '<p>Im <b>Frühling</b> wird es wärmer. Zuerst blühen die <b>Frühblüher</b>, zum Beispiel Schneeglöckchen, Krokusse und Tulpen.</p><p>Sie haben Vorräte in einer <b>Zwiebel</b> unter der Erde. So können sie schon früh im Jahr wachsen.</p>',
        fact: 'Frühblüher blühen, bevor die Bäume Blätter haben. So bekommen sie viel Sonne.',
        scene: pic([
          { e: '🧅', x: -2, y: -1.1, size: 0.9, label: 'Zwiebel' }, { e: '🌱', x: -2, y: 0.1, size: 1.1, at: 1.6 },
          { e: '🌷', x: 0, y: 0.1, size: 1.3, at: 2.8, label: 'Tulpe' }, { e: '🌼', x: 2, y: 0.1, size: 1.3, at: 3.6, label: 'Blüte' },
        ], { gap: 1.2 }), view,
      },
      {
        title: 'Sommer und Herbst',
        text: '<p>Im <b>Sommer</b> sind die Blätter grün und die Früchte wachsen. Im <b>Herbst</b> werden die Blätter bunt. Das Grün verschwindet, und gelbe und rote Farben bleiben.</p><p>Dann fallen die Blätter ab. Der Baum macht sich bereit für den Winter.</p>',
        fact: 'Die Blätter liegen auf dem Boden. Kleine Tiere und Pilze machen daraus wieder Erde.',
        scene: pic([
          { e: '🌳', x: -2, y: 0.3, size: 1.6, label: 'Sommer' }, { e: '🍁', x: 0, y: 0.3, size: 1.6, label: 'Herbst', at: 2 },
          { e: '🍂', x: 1.9, y: 1, size: 0.9, at: 3.4, move: { to: [1.9, -1.3], t0: 3.6, t1: 6 } }, { e: '🍂', x: 2.5, y: 1.2, size: 0.7, at: 3.8, move: { to: [2.5, -1.3], t0: 4, t1: 6.4 } },
        ], { gap: 1.2 }), view,
      },
      {
        title: 'Winter',
        text: '<p>Im <b>Winter</b> ist es kalt. Laubbäume haben keine Blätter mehr. Sie ruhen und brauchen wenig Kraft.</p><p>Nadelbäume bleiben <b>grün</b>. Ihre Nadeln haben eine wachsige Schicht und halten die Kälte aus.</p>',
        fact: 'Ein Baum zeigt dir mit den Ringen im Stamm, wie alt er ist. Jedes Jahr kommt ein Ring dazu.',
        scene: pic([
          { e: '🌲', x: -1.6, y: 0.2, size: 1.8, label: 'bleibt grün' }, { e: '❄️', x: 0, y: 1.6, size: 0.8, at: 0.8 }, { e: '⛄', x: 1.6, y: 0.2, size: 1.6, at: 2.4, label: 'Winter' },
        ], { gap: 1.2 }), view,
      },
    ],
  });
})(window.WW);
