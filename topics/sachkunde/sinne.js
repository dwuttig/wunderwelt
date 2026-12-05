/* Unterthema: Sachkunde › Mein Körper › Unsere fünf Sinne (Lehrplan Sachunterricht Klasse 3) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'koerper', id: 'sinne', flat: true,
    title: 'Unsere fünf Sinne', summary: 'Sehen, Hören, Riechen, Schmecken, Fühlen',
    steps: [
      {
        title: 'Fünf Sinne',
        text: '<p>Mit deinen <b>Sinnen</b> nimmst du die Welt wahr. Du hast <b>fünf Sinne</b>: Sehen, Hören, Riechen, Schmecken und Fühlen.</p><p>Jeder Sinn hat sein eigenes <b>Sinnesorgan</b>: Augen, Ohren, Nase, Zunge und Haut.</p>',
        fact: 'Alle Sinne schicken ihre Meldungen an dein Gehirn. Dort entsteht das, was du erlebst.',
        scene: pic([
          { e: '👁️', x: -2.2, y: 0.7, label: 'Sehen' }, { e: '👂', x: -1.1, y: -0.5, label: 'Hören' },
          { e: '👃', x: 0, y: 0.7, label: 'Riechen' }, { e: '👅', x: 1.1, y: -0.5, label: 'Schmecken' },
          { e: '✋', x: 2.2, y: 0.7, label: 'Fühlen' },
        ], { gap: 1.1 }), view,
      },
      {
        title: 'Sehen',
        text: '<p>Mit den <b>Augen</b> siehst du. Sie fangen das <b>Licht</b> ein, das von den Dingen zu dir kommt.</p><p>Die schwarze <b>Pupille</b> ist ein kleines Loch im Auge. Bei hellem Licht wird sie klein, im Dunkeln groß.</p>',
        fact: 'Du blinzelst etwa 15- bis 20-mal in jeder Minute. So bleiben deine Augen feucht.',
        scene: pic([
          { e: '🌳', x: -2, y: 0, size: 1.3, label: 'Baum' },
          { arrow: [-1.1, 0.1, 0.7, 0.1], color: '#fff0a0', at: 1.4 },
          { e: '👁️', x: 1.6, y: 0, size: 1.4, at: 2.2, label: 'Auge', ly: -1 },
        ]), view,
      },
      {
        title: 'Hören',
        text: '<p>Ein Ton entsteht, wenn etwas <b>schwingt</b>. Die Luft trägt den Schall als Welle bis zu deinem Ohr.</p><p>Im <b>Ohr</b> fängt das Trommelfell die Schwingungen auf. Von dort geht die Nachricht zum Gehirn.</p>',
        fact: 'Dein Ohr hilft dir auch beim Gleichgewicht. Deshalb wird dir beim Drehen schwindelig.',
        scene: pic([
          { e: '🔔', x: -2, y: 0, size: 1.2, label: 'Glocke' },
          { waves: true, x: -2, y: 0, r: 3.2, at: 1.2, color: '#ffe8c0' },
          { e: '👂', x: 2, y: 0, size: 1.3, at: 2.4, label: 'Ohr', ly: -1 },
        ]), view,
      },
      {
        title: 'Riechen und Schmecken',
        text: '<p>Mit der <b>Nase</b> riechst du. Winzige Duftteilchen aus der Luft kommen in deine Nase.</p><p>Mit der <b>Zunge</b> schmeckst du: <b>süß</b>, <b>sauer</b>, <b>salzig</b> und <b>bitter</b>. Nase und Zunge arbeiten zusammen.</p>',
        fact: 'Hast du Schnupfen, schmeckt das Essen weniger. Denn ohne Nase schmeckt man vieles nicht richtig.',
        scene: pic([
          { e: '🌹', x: -2.2, y: 0.8, label: 'Duft' }, { e: '👃', x: -0.7, y: 0.8, at: 1.2 },
          { e: '🍋', x: 0.9, y: 0.8, at: 2.2, label: 'sauer' }, { e: '🍬', x: 2.2, y: 0.8, at: 3.0, label: 'süß' },
          { e: '🧂', x: 1.5, y: -0.9, at: 3.8, label: 'salzig' }, { e: '👅', x: -0.5, y: -0.9, at: 4.6 },
        ]), view,
      },
      {
        title: 'Fühlen',
        text: '<p>Mit der <b>Haut</b> fühlst du: warm und kalt, weich und hart, glatt und rau. Auch Schmerz spürst du mit der Haut.</p><p>Am Körper sitzen viele winzige Fühlpunkte. Sie melden dem Gehirn, was deine Haut berührt.</p>',
        fact: 'An den Fingerspitzen hast du besonders viele Fühlpunkte. Deshalb kannst du dort so fein tasten.',
        scene: pic([
          { e: '🧊', x: -2.2, y: 0.5, label: 'kalt' }, { e: '🪶', x: -0.75, y: 0.5, label: 'weich' },
          { e: '🌵', x: 0.75, y: 0.5, label: 'stachelig' }, { e: '☀️', x: 2.2, y: 0.5, label: 'warm' },
          { e: '🖐️', x: 0, y: -1.2, size: 1.2, at: 4.4 },
        ]), view,
      },
      {
        title: 'Sinne schützen',
        text: '<p>Deine Sinne sind kostbar. Du kannst sie schützen.</p><p>Schau <b>nie</b> direkt in die Sonne. Höre Musik <b>leise</b> und steck nichts in die Ohren. Trag beim Radfahren einen <b>Helm</b>.</p>',
        fact: 'Laute Geräusche können das Gehör für immer schädigen. Auch zu lauter Kopfhörer-Sound.',
        scene: pic([
          { e: '🕶️', x: -2.2, y: 0.5, label: 'Sonnenbrille' }, { e: '🎧', x: -0.75, y: 0.5, label: 'leise hören' },
          { e: '🚫', x: 0.75, y: 0.5, label: 'nichts ins Ohr' }, { e: '⛑️', x: 2.2, y: 0.5, label: 'Helm' },
        ], { gap: 1.3 }), view,
      },
    ],
  });
})(window.WW);
