/* Unterthema: Sachkunde › Mein Körper › Gesund leben (Lehrplan Sachunterricht Klasse 2) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'koerper', id: 'gesund-leben', flat: true,
    title: 'Gesund leben', summary: 'Trinken, Essen, Zähne, Hände und Hilfe holen',
    steps: [
      {
        title: 'Genug trinken',
        text: '<p>Dein Körper braucht <b>Wasser</b>. Trinke über den Tag verteilt mehrere Gläser.</p><p>Am besten sind <b>Wasser</b> und <b>ungesüßter Tee</b>. Limonade und Saft enthalten viel Zucker. Sie sind nur etwas für Ausnahmen.</p>',
        fact: 'Mehr als die Hälfte deines Körpers besteht aus Wasser.',
        scene: pic([
          { e: '💧', x: -2, y: 0.5, label: 'Wasser' }, { e: '🍵', x: -0.65, y: 0.5, label: 'Tee' },
          { e: '🥛', x: 0.7, y: 0.5, label: 'Milch' }, { e: '🥤', x: 2.1, y: 0.5, at: 3.6, label: 'nur selten' },
        ]), view,
      },
      {
        title: 'Gesundes Frühstück',
        text: '<p>Ein gutes <b>Frühstück</b> gibt dir Kraft für den Morgen. Dazu passen Vollkornbrot oder Müsli, etwas Obst oder Gemüse und Milch oder Joghurt.</p><p>So bleibst du lange satt und kannst dich gut konzentrieren.</p>',
        fact: 'Gesundes Essen ist bunt. Je mehr Farben auf deinem Teller sind, desto besser.',
        scene: pic([
          { e: '🍞', x: -2.2, y: 0.5, label: 'Brot' }, { e: '🍎', x: -0.75, y: 0.5, label: 'Obst' },
          { e: '🥕', x: 0.75, y: 0.5, label: 'Gemüse' }, { e: '🥛', x: 2.2, y: 0.5, label: 'Milch' },
        ]), view,
      },
      {
        title: 'Zähne putzen',
        text: '<p>Putze deine Zähne <b>zweimal am Tag</b>: morgens und abends. Das dauert etwa <b>zwei Minuten</b>.</p><p>Erst die <b>Kauflächen</b>, dann die <b>Außenseiten</b> und zuletzt die <b>Innenseiten</b>. So putzt du alles.</p>',
        fact: 'Kinder haben 20 Milchzähne. Erwachsene haben bis zu 32 bleibende Zähne.',
        scene: pic([
          { e: '🦷', x: -1.9, y: 0.3, size: 1.3, label: 'Zahn' }, { e: '🪥', x: 0, y: 0.3, size: 1.3, label: 'Zahnbürste' },
          { e: '⏱️', x: 1.9, y: 0.3, size: 1.3, label: '2 Minuten' },
        ], { gap: 1.2 }), view,
      },
      {
        title: 'Hände waschen',
        text: '<p>Auf deinen Händen sind Keime. Du siehst sie nicht. Darum wäschst du die Hände vor dem Essen, nach dem Toilettengang und nach dem Spielen draußen.</p><p>Nimm <b>Seife</b> und reibe etwa <b>20 bis 30 Sekunden</b>. Spüle sie gut ab.</p>',
        fact: 'So lange dauert es, wenn du zweimal „Happy Birthday“ singst.',
        scene: pic([
          { e: '🖐️', x: -1.9, y: 0.4, size: 1.3, label: 'schmutzig' }, { e: '🧼', x: 0, y: 0.4, size: 1.3, label: 'Seife', at: 1.6 },
          { e: '🚿', x: 1.9, y: 0.4, size: 1.3, label: 'abspülen', at: 2.8 },
        ], { gap: 1.2 }), view,
      },
      {
        title: 'Unfälle und Hilfe holen',
        text: '<p>Pass auf dich auf: Renne nicht im Treppenhaus, trage beim Radfahren einen Helm und spiele nicht mit Feuer.</p><p>Ist doch etwas passiert, hole <b>Hilfe</b>. Die <b>Notrufnummer 112</b> ist kostenlos. Sage: <b>Wo</b> ist es? <b>Was</b> ist passiert? <b>Wie viele</b> sind verletzt? Dann <b>warte</b> auf Fragen.</p>',
        fact: 'Die 112 gilt in ganz Europa.',
        scene: pic([
          { e: '🚑', x: -1.9, y: 0.4, size: 1.3, label: 'Rettungswagen' }, { e: '📞', x: 0, y: 0.4, size: 1.3, label: '112', cls: 'big' },
          { e: '🩹', x: 1.9, y: 0.4, size: 1.3, label: 'Erste Hilfe' },
        ], { gap: 1.2 }), view,
      },
    ],
  });
})(window.WW);
