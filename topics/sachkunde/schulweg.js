/* Unterthema: Sachkunde › Schulweg und Heimat › Sicher im Straßenverkehr (Lehrplan Sachunterricht Klasse 2 und 3) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'heimat', id: 'schulweg', flat: true,
    title: 'Sicher auf dem Schulweg', summary: 'Ampel, Zebrastreifen, Sichtbarkeit und Fahrrad',
    steps: [
      {
        title: 'Die Ampel',
        text: '<p>Die Fußgängerampel sagt dir, wann du über die Straße gehen darfst.</p><p><b>Rot</b> heißt: Bleib stehen! <b>Grün</b> heißt: Du darfst gehen. Schau trotzdem noch einmal nach links und rechts, bevor du losgehst.</p>',
        fact: 'Gelb gibt es bei Fußgängerampeln nicht. Rot und Grün genügen.',
        scene: pic([
          { box: [1.1, 2.6], x: 0, y: 0, color: '#2c3440', radius: 0.18 },
          { disc: 0.4, x: 0, y: 0.62, color: '#ff4a3a', lit: [[0.6, 4.2]], at: 0.2 }, { disc: 0.4, x: 0, y: -0.62, color: '#4fd860', lit: [[4.6, 20]], at: 0.2 },
          { e: '🧒', x: -2.2, y: -0.6, size: 1.2, at: 0.6 }, { e: '🛑', x: -2.2, y: 0.7, size: 0.8, at: 0.8, until: 4.4, label: 'warten', ly: 1.2 },
          { e: '🚶', x: 2.2, y: -0.6, size: 1.2, at: 4.6, label: 'gehen', ly: -1.5 },
        ], { gap: 0.4 }), view,
      },
      {
        title: 'Über die Straße gehen',
        text: '<p>Am besten gehst du am <b>Zebrastreifen</b> oder an der Ampel über die Straße.</p><p>Merke dir: <b>Stehen – Schauen – Hören – Gehen</b>. Erst wenn kein Auto kommt, gehst du zügig, aber ohne zu rennen.</p>',
        fact: 'Auch an einem Zebrastreifen schaust du zuerst. Nicht jedes Auto hält sofort.',
        scene: pic([
          { box: [5.4, 1.4], x: 0, y: -0.2, color: '#3a4250', radius: 0.05 },
          { box: [0.4, 1.4], x: -0.7, y: -0.2, color: '#f4f4f0', radius: 0.02 }, { box: [0.4, 1.4], x: 0, y: -0.2, color: '#f4f4f0', radius: 0.02 }, { box: [0.4, 1.4], x: 0.7, y: -0.2, color: '#f4f4f0', radius: 0.02 },
          { e: '🧒', x: -2.1, y: 1.4, size: 1, label: 'Stehen', ly: 0.9, at: 0.8 }, { e: '👀', x: -2.1, y: 0.6, size: 0.6, at: 1.8, label: 'Schauen', ly: -0.4 },
          { e: '🚶', x: -2.1, y: 1.4, size: 1, at: 3.4, move: { to: [2.1, 1.4], t0: 4, t1: 8 }, label: 'Gehen' },
        ], { gap: 0.4 }), view,
      },
      {
        title: 'Gesehen werden',
        text: '<p>Im Dunkeln, bei Regen und im Nebel sehen dich Autofahrer schlecht. Darum trägst du <b>helle Kleidung</b> und <b>Reflektoren</b>. Sie leuchten im Scheinwerferlicht.</p><p>Auch eine <b>Warnweste</b> oder ein Leuchtband auf der Schultasche helfen.</p>',
        fact: 'Mit hellen Reflektoren sieht dich ein Autofahrer aus viel größerer Entfernung als in dunkler Kleidung.',
        scene: pic([
          { e: '🚗', x: -2.2, y: 0, size: 1.3, label: 'Auto' }, { e: '🔦', x: -1.1, y: 0.2, size: 0.6, at: 1.6 },
          { arrow: [-0.7, 0.2, 0.9, 0.2], at: 1.6, color: '#fff0a0' }, { e: '🦺', x: 1.9, y: 0, size: 1.3, label: 'Warnweste', at: 2.6 },
        ]), view,
      },
      {
        title: 'Mit dem Fahrrad',
        text: '<p>Wer Fahrrad fährt, trägt einen <b>Helm</b>. Er schützt deinen Kopf.</p><p>Das Fahrrad muss <b>verkehrssicher</b> sein: Bremsen, Klingel, Licht und Reflektoren funktionieren. Kinder bis 10 Jahre dürfen auf dem Gehweg fahren. Danach fährst du auf dem Radweg oder auf der Straße.</p>',
        fact: 'Auf dem Gehweg fährst du langsam und nimmst Rücksicht auf alle, die zu Fuß gehen.',
        scene: pic([
          { e: '⛑️', x: -2.2, y: 0.5, label: 'Helm' }, { e: '🔔', x: -0.75, y: 0.5, label: 'Klingel' },
          { e: '💡', x: 0.75, y: 0.5, label: 'Licht' }, { e: '🚲', x: 2.2, y: 0.5, label: 'Fahrrad' },
        ]), view,
      },
      {
        title: 'Verkehrszeichen',
        text: '<p>Verkehrszeichen sagen dir, was du tun musst. Ein <b>Stoppschild</b> heißt: anhalten. Das Zeichen mit den zwei Kindern warnt vor einer <b>Stelle, wo Kinder die Straße queren</b>.</p><p>Runde Schilder mit rotem Rand sind <b>Verbote</b>. Dreieckige Schilder <b>warnen</b>.</p>',
        fact: 'Die Form und die Farbe eines Schildes verraten schon, ob es warnt oder etwas verbietet.',
        scene: pic([
          { e: '🛑', x: -2, y: 0.4, size: 1.3, label: 'Stopp' }, { e: '🚸', x: 0, y: 0.4, size: 1.3, label: 'Kinder' },
          { e: '⚠️', x: 2, y: 0.4, size: 1.3, label: 'Vorsicht' },
        ], { gap: 1.2 }), view,
      },
    ],
  });
})(window.WW);
