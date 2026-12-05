/* Unterthema: Sachkunde › Pflanzen und Tiere › Tiere und ihre Lebensräume (Lehrplan Sachunterricht Klasse 2 und 3) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'pflanzen-tiere', id: 'tiere', flat: true,
    title: 'Tiere und ihre Lebensräume', summary: 'Wiese, Wald, Vögel, Haustiere und Bauernhof',
    steps: [
      {
        title: 'Auf der Wiese',
        text: '<p>Auf einer <b>Wiese</b> leben viele kleine Tiere: Bienen, Schmetterlinge, Käfer und Heuschrecken.</p><p>Sie brauchen einander. Die <b>Biene</b> sammelt Nektar aus der Blüte. Dabei trägt sie <b>Blütenstaub</b> von Blume zu Blume. So entstehen Früchte und Samen.</p>',
        fact: 'Aus dem Nektar machen die Bienen im Stock Honig.',
        scene: pic([
          { e: '🌼', x: -2, y: -0.4, size: 1.3, label: 'Blume' }, { e: '🐝', x: -0.3, y: 0.8, size: 1, label: 'Biene', at: 1.4, bob: true },
          { e: '🦋', x: 1.2, y: 1.1, size: 1, label: 'Schmetterling', at: 2.2, bob: true }, { e: '🐞', x: 2.2, y: -0.7, size: 0.9, label: 'Marienkäfer', at: 3 },
        ]), view,
      },
      {
        title: 'Im Wald',
        text: '<p>Im <b>Wald</b> wohnen größere Tiere: Rehe, Füchse, Eichhörnchen und Eulen.</p><p>Jedes Tier findet hier Nahrung und ein Versteck. Die <b>Eule</b> jagt nachts. Das <b>Eichhörnchen</b> versteckt im Herbst Nüsse für den Winter.</p>',
        fact: 'Das Eichhörnchen vergisst manche Verstecke. Aus den Nüssen können neue Bäume wachsen.',
        scene: pic([
          { e: '🦌', x: -2.2, y: 0, size: 1.3, label: 'Reh' }, { e: '🦊', x: -0.75, y: 0, size: 1.3, label: 'Fuchs' },
          { e: '🐿️', x: 0.75, y: 0, size: 1.3, label: 'Eichhörnchen' }, { e: '🦉', x: 2.2, y: 0, size: 1.3, label: 'Eule' },
        ]), view,
      },
      {
        title: 'Vögel im Winter',
        text: '<p>Manche Vögel fliegen im Herbst in den Süden. Das sind <b>Zugvögel</b>, zum Beispiel Störche und Schwalben.</p><p>Andere bleiben bei uns, wie Meise und Amsel. Sie freuen sich im Winter über Futter. Bitte füttere nur Vogelfutter, kein Brot.</p>',
        fact: 'Zugvögel können tausende Kilometer weit fliegen.',
        scene: pic([
          { e: '🕊️', x: -1.8, y: 0.8, size: 1.2, label: 'Zugvogel' }, { e: '☀️', x: 2.2, y: 1.5, size: 0.9, at: 1.6 },
          { arrow: [-1.2, 0.9, 1.4, 1.2], at: 1.6 }, { e: '🐦', x: -0.9, y: -0.9, size: 1.2, label: 'Meise', at: 3.2 },
          { e: '🌻', x: 0.9, y: -0.9, size: 1.1, label: 'Futter', at: 4 },
        ]), view,
      },
      {
        title: 'Haustiere',
        text: '<p>Ein <b>Haustier</b> lebt bei uns zu Hause. Es braucht Futter, Wasser, einen sauberen Platz und viel <b>Zuwendung</b>.</p><p>Wer ein Tier hat, muss sich jeden Tag darum kümmern. Auch wenn es regnet.</p>',
        fact: 'Hunde brauchen jeden Tag Auslauf. Meerschweinchen fühlen sich nur mit einem Artgenossen wohl.',
        scene: pic([
          { e: '🐕', x: -2.2, y: 0.4, size: 1.3, label: 'Hund' }, { e: '🐈', x: -0.75, y: 0.4, size: 1.3, label: 'Katze' },
          { e: '🐹', x: 0.75, y: 0.4, size: 1.3, label: 'Hamster' }, { e: '🐇', x: 2.2, y: 0.4, size: 1.3, label: 'Kaninchen' },
          { e: '🥣', x: 0, y: -1.3, size: 0.9, label: 'Futter und Wasser', at: 4.6 },
        ]), view,
      },
      {
        title: 'Tiere auf dem Bauernhof',
        text: '<p>Auf dem Bauernhof leben <b>Nutztiere</b>. Sie geben uns Nahrung und andere Dinge.</p><p>Die <b>Kuh</b> gibt Milch, das <b>Huhn</b> legt Eier, das <b>Schaf</b> gibt Wolle. Gute Landwirte sorgen dafür, dass es den Tieren gut geht.</p>',
        fact: 'Aus Milch entstehen Joghurt, Käse und Butter.',
        scene: pic([
          { e: '🐄', x: -2.2, y: 0.4, size: 1.3, label: 'Milch' }, { e: '🐔', x: -0.75, y: 0.4, size: 1.3, label: 'Eier' },
          { e: '🐑', x: 0.75, y: 0.4, size: 1.3, label: 'Wolle' }, { e: '🐖', x: 2.2, y: 0.4, size: 1.3, label: 'Schwein' },
        ]), view,
      },
    ],
  });
})(window.WW);
