/* Unterthema: Sachkunde › Pflanzen und Tiere › Vom Korn zum Brot (Lehrplan Sachunterricht Klasse 3) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'pflanzen-tiere', id: 'korn-zu-brot', flat: true,
    title: 'Vom Korn zum Brot', summary: 'Getreide, Mehl, Teig und Brot',
    steps: [
      {
        title: 'Getreide wächst auf dem Feld',
        text: '<p>Brot wird aus <b>Getreide</b> gemacht. Getreide wächst auf Feldern. In unserer Gegend sind es vor allem <b>Weizen</b>, <b>Roggen</b>, <b>Gerste</b> und <b>Hafer</b>.</p><p>An jedem Halm sitzt eine <b>Ähre</b> mit vielen Körnern.</p>',
        fact: 'Mais ist auch ein Getreide. Er wächst aber viel höher als Weizen.',
        scene: pic([
          { e: '🌾', x: -2.2, y: 0.4, size: 1.3, label: 'Weizen' }, { e: '🌾', x: -0.75, y: 0.4, size: 1.3, label: 'Roggen' },
          { e: '🌾', x: 0.75, y: 0.4, size: 1.3, label: 'Gerste' }, { e: '🌾', x: 2.2, y: 0.4, size: 1.3, label: 'Hafer' },
        ]), view,
      },
      {
        title: 'Ernte',
        text: '<p>Im Sommer ist das Getreide <b>reif</b>. Dann ernten es die Bauern mit dem <b>Mähdrescher</b>.</p><p>Die Maschine schneidet die Halme ab und trennt die <b>Körner</b> vom Stroh.</p>',
        fact: 'Aus dem Stroh machen die Bauern zum Beispiel Einstreu für Tiere im Stall.',
        scene: pic([
          { e: '🌾', x: -2, y: 0, size: 1.3 }, { e: '🚜', x: -2, y: 0, size: 1.3, at: 1.6, move: { to: [0.4, 0], t0: 2.2, t1: 5 }, label: 'Ernte' },
          { e: '🌰', x: 2.2, y: 0, size: 1.1, at: 5, label: 'Körner' },
        ]), view,
      },
      {
        title: 'In der Mühle',
        text: '<p>In der <b>Mühle</b> werden die Körner <b>gemahlen</b>. Dabei werden sie ganz fein. So entsteht <b>Mehl</b>.</p><p>Früher drehte der Wind oder das Wasser die Mühle. Heute machen das oft Maschinen.</p>',
        fact: 'Vollkornmehl wird aus dem ganzen Korn gemahlen. Es enthält besonders viele gesunde Stoffe.',
        scene: pic([
          { e: '🌰', x: -2.2, y: 0.2, size: 1.1, label: 'Korn' }, { e: '⚙️', x: 0, y: 0.2, size: 1.3, label: 'Mühle', at: 1.6 },
          { e: '🥣', x: 2.2, y: 0.2, size: 1.2, label: 'Mehl', at: 3 },
          { arrow: [-1.4, 0.2, -0.8, 0.2], at: 1.6 }, { arrow: [0.8, 0.2, 1.4, 0.2], at: 3 },
        ]), view,
      },
      {
        title: 'Teig und Backofen',
        text: '<p>Der Bäcker mischt <b>Mehl</b>, <b>Wasser</b>, <b>Salz</b> und <b>Hefe</b> zu einem Teig. Die Hefe macht den Teig luftig und lässt ihn <b>aufgehen</b>.</p><p>Dann kommt der Teig in den heißen <b>Backofen</b>. Dort wird er zu knusprigem Brot.</p>',
        fact: 'Hefe ist ein winziger Pilz. Er bildet Gas, und das macht kleine Löcher im Teig.',
        scene: pic([
          { e: '🥣', x: -2.2, y: 0.5, label: 'Mehl' }, { e: '💧', x: -0.75, y: 0.5, label: 'Wasser' },
          { e: '🧂', x: 0.75, y: 0.5, label: 'Salz' }, { e: '🔥', x: 2.2, y: 0.5, label: 'Backofen', at: 3.6 },
          { e: '🍞', x: 0, y: -1.2, size: 1.3, label: 'Brot', at: 5 },
        ]), view,
      },
      {
        title: 'Brot ist wertvoll',
        text: '<p>Bis das Brot auf dem Tisch liegt, haben viele Menschen gearbeitet: Bauern, Müller und Bäcker.</p><p>Darum werfen wir Brot nicht weg. Altes Brot kann man noch essen, zum Beispiel als Semmelbrösel oder als Toast.</p>',
        fact: 'In Deutschland gibt es über 3000 verschiedene Brotsorten.',
        scene: pic([
          { e: '👩‍🌾', x: -2.2, y: 0.5, label: 'Bauer' }, { e: '⚙️', x: -0.75, y: 0.5, label: 'Müller' },
          { e: '👨‍🍳', x: 0.75, y: 0.5, label: 'Bäcker' }, { e: '🥖', x: 2.2, y: 0.5, label: 'Brot' },
        ], { gap: 1.1 }), view,
      },
    ],
  });
})(window.WW);
