/* Unterthema: Sachkunde › Schulweg und Heimat › Mein Heimatort (Lehrplan Sachunterricht Klasse 3) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'heimat', id: 'heimatort', flat: true,
    title: 'Mein Heimatort', summary: 'Wichtige Orte, Plan, Himmelsrichtungen und Landkreis',
    steps: [
      {
        title: 'Wichtige Orte',
        text: '<p>In deinem <b>Heimatort</b> gibt es viele wichtige Orte. In der <b>Schule</b> lernst du. Im <b>Krankenhaus</b> und beim <b>Arzt</b> helfen dir Ärzte.</p><p>Die <b>Feuerwehr</b> löscht Brände. Im <b>Rathaus</b> arbeiten die Menschen, die den Ort verwalten. In der <b>Bücherei</b> kannst du Bücher ausleihen.</p>',
        fact: 'Die Feuerwehr erreichst du in ganz Deutschland unter der Notrufnummer 112.',
        scene: pic([
          { e: '🏫', x: -2.2, y: 0.8, label: 'Schule' }, { e: '🏥', x: -0.75, y: 0.8, label: 'Krankenhaus' },
          { e: '🚒', x: 0.75, y: 0.8, label: 'Feuerwehr' }, { e: '🏛️', x: 2.2, y: 0.8, label: 'Rathaus' },
          { e: '📚', x: -1.4, y: -0.9, label: 'Bücherei' }, { e: '🛒', x: 0, y: -0.9, label: 'Geschäft' }, { e: '⛪', x: 1.4, y: -0.9, label: 'Kirche' },
        ], { gap: 0.8 }), view,
      },
      {
        title: 'Von oben sieht alles anders aus',
        text: '<p>Von der Seite siehst du ein Haus mit Wand und Dach. Von <b>oben</b> siehst du nur das <b>Dach</b>, zum Beispiel als Rechteck.</p><p>Ein <b>Plan</b> zeigt alles von oben. Dabei werden die Dinge kleiner gezeichnet, aber sie bleiben im gleichen Verhältnis.</p>',
        fact: 'Auf einem Satellitenbild siehst du deinen Ort von ganz weit oben.',
        scene: pic([
          { e: '🏠', x: -1.8, y: 0.2, size: 1.6, label: 'von der Seite' }, { arrow: [-0.7, 0.2, 0.6, 0.2], at: 1.6 },
          { box: [1.3, 1], x: 1.9, y: 0.2, color: '#d8744a', radius: 0.05, at: 2.2, label: 'von oben', ly: -0.9 },
          { line: [1.25, 0.2, 2.55, 0.2], color: '#ffd8b8', at: 2.8 },
        ]), view,
      },
      {
        title: 'Einen Plan lesen',
        text: '<p>Ein Plan nutzt <b>Zeichen</b> und <b>Farben</b>. In der <b>Legende</b> steht, was sie bedeuten: Blau ist die Schule, Grün der Park, Grau die Straße.</p><p>Suche dir den Weg mit dem Finger: Von deinem Haus über die Straße zur Schule.</p>',
        fact: 'Der Pfeil mit dem N zeigt nach Norden. So findest du dich auf dem Plan zurecht.',
        scene: pic([
          { box: [5, 3.2], x: 0, y: 0, color: '#dcd5b8', radius: 0.08 }, { box: [5, 0.5], x: 0, y: -0.2, color: '#6a7078', radius: 0.02 },
          { box: [1.2, 0.9], x: -1.4, y: 0.9, color: '#d8744a', radius: 0.05, label: 'Haus', ly: 0.0 }, { box: [1.3, 0.9], x: 1.3, y: 0.9, color: '#4a88d8', radius: 0.05, label: 'Schule', ly: 0.0 },
          { box: [1.8, 0.9], x: 1.3, y: -1.1, color: '#58b858', radius: 0.05, label: 'Park', ly: 0.0 },
          { arrow: [-1.4, 0.4, -1.4, -0.2], at: 4.4, color: '#ffffff' }, { arrow: [-1.4, -0.2, 1.3, -0.2], at: 4.8, color: '#ffffff' }, { arrow: [1.3, -0.2, 1.3, 0.4], at: 5.2, color: '#ffffff' },
        ], { gap: 0.7 }), view,
      },
      {
        title: 'Himmelsrichtungen',
        text: '<p>Es gibt vier <b>Himmelsrichtungen</b>: <b>Norden</b>, <b>Osten</b>, <b>Süden</b> und <b>Westen</b>. Mit einem <b>Kompass</b> findest du sie.</p><p>Die <b>Sonne</b> geht im Osten auf und im Westen unter. Mittags steht sie bei uns im Süden.</p>',
        fact: 'Merkspruch für die Reihenfolge im Uhrzeigersinn: <b>N</b>ie <b>o</b>hne <b>S</b>eife <b>w</b>aschen.',
        scene: pic([
          { disc: 1.1, x: 0, y: 0, color: '#4a88d8' }, { e: '🧭', x: 0, y: 0, size: 1.2 },
          { arrow: [0, 0.4, 0, 1.6], at: 1.2, color: '#ff6a5a' }, { e: '', x: 0, y: 1.8, label: 'N Norden', ly: 0, at: 1.2 },
          { e: '', x: 2.1, y: 0, label: 'O Osten', ly: 0, at: 2 }, { e: '', x: 0, y: -1.8, label: 'S Süden', ly: 0, at: 2.8 }, { e: '', x: -2.1, y: 0, label: 'W Westen', ly: 0, at: 3.6 },
          { e: '☀️', x: 2.2, y: 1.2, size: 0.8, at: 4.4, label: 'Aufgang', ly: -0.6 },
        ], { gap: 0.8 }), view,
      },
      {
        title: 'Ort, Landkreis und Land',
        text: '<p>Dein Haus steht in einem <b>Ort</b>. Mehrere Orte gehören zu einem <b>Landkreis</b>. Mehrere Landkreise bilden ein <b>Bundesland</b>, bei uns ist das <b>Sachsen</b>. Alle Bundesländer zusammen sind <b>Deutschland</b>.</p><p>Auf einer Karte siehst du, wo dein Landkreis liegt und welche Orte nebenan sind.</p>',
        fact: 'Sachsen hat 10 Landkreise und 3 große Städte, die keinem Landkreis angehören: Dresden, Leipzig und Chemnitz.',
        scene: pic([
          { box: [5.2, 3.4], x: 0, y: 0, color: '#3a7a58', radius: 0.2, label: 'Deutschland', ly: 1.45, cls: 'big' },
          { box: [4, 2.6], x: 0, y: -0.2, color: '#4a9a68', radius: 0.2, label: 'Sachsen', ly: 1.05, at: 1.6 },
          { box: [2.8, 1.8], x: 0, y: -0.4, color: '#68b878', radius: 0.15, label: 'Landkreis', ly: 0.7, at: 3.2 },
          { box: [1.4, 0.9], x: 0, y: -0.6, color: '#98d890', radius: 0.1, label: 'Ort', ly: 0.0, at: 4.8 },
        ], { gap: 1 }), view,
      },
    ],
  });
})(window.WW);
