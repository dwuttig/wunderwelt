/* Unterthema: Sachkunde › Natur erforschen › Wetter beobachten (Lehrplan Sachunterricht Klasse 2 und 3) */
(function (WW) {
  'use strict';
  const { pic } = WW.sach;
  const view = { radius: 2.5, pitch: 0.05 };

  WW.addLesson({
    section: 'sachkunde', topic: 'natur-erforschen', id: 'wetter', flat: true,
    title: 'Wetter beobachten', summary: 'Wetterzeichen, Temperatur, Regen und Gewitter',
    steps: [
      {
        title: 'So kann das Wetter sein',
        text: '<p>Das <b>Wetter</b> ändert sich oft. Mal scheint die Sonne, mal ist es bewölkt, es regnet, schneit oder stürmt.</p><p>Wenn du genau hinschaust, erkennst du <b>Wetterzeichen</b>. Dunkle Wolken zum Beispiel bringen oft Regen.</p>',
        fact: 'Das Wetter gibt es nur in der untersten Luftschicht um die Erde.',
        scene: pic([
          { e: '☀️', x: -2.2, y: 0.7, label: 'sonnig' }, { e: '⛅', x: -0.75, y: 0.7, label: 'wolkig' },
          { e: '🌧️', x: 0.75, y: 0.7, label: 'Regen' }, { e: '❄️', x: 2.2, y: 0.7, label: 'Schnee' },
          { e: '💨', x: -1.4, y: -1, label: 'Wind', at: 3.8 }, { e: '⛈️', x: 1.4, y: -1, label: 'Gewitter', at: 4.5 },
        ], { gap: 0.8 }), view,
      },
      {
        title: 'Temperatur messen',
        text: '<p>Mit einem <b>Thermometer</b> misst du, wie warm oder kalt es ist. Die Einheit heißt <b>Grad Celsius</b>, kurz <b>°C</b>.</p><p>Wird es wärmer, steigt die rote Flüssigkeit im Röhrchen. Wird es kälter, sinkt sie.</p>',
        fact: 'Wasser gefriert bei 0 °C zu Eis. Bei 100 °C beginnt es zu kochen.',
        scene: pic([
          { bar: [0.35, 3.2], x: -0.6, y: 0, color: '#ff5a4a', fill: [1.2, 4.6, 0.2, 0.85] },
          { disc: 0.4, x: -0.6, y: -1.75, color: '#ff5a4a', at: 0.2 },
          { e: '❄️', x: 1.2, y: -1.2, size: 0.9, label: 'kalt', at: 0.6 }, { e: '☀️', x: 1.2, y: 1.2, size: 0.9, label: 'warm', at: 3.4 },
          { e: '🌡️', x: -2.3, y: 0, size: 1.3, label: 'Thermometer', at: 0.4 },
        ]), view,
      },
      {
        title: 'Regen messen',
        text: '<p>Mit einem <b>Regenmesser</b> misst du, wie viel Regen gefallen ist. Er fängt das Wasser in einem Gefäß mit Strichen auf.</p><p>Man misst in <b>Millimetern</b>. 1 Millimeter heißt: Auf jedem Quadratmeter liegt ein Liter Wasser.</p>',
        fact: 'Stelle den Regenmesser an einen freien Platz, damit kein Dach und kein Baum das Wasser auffängt.',
        scene: pic([
          { e: '🌧️', x: 0, y: 1.6, size: 1.2, label: 'Regen' }, { bar: [0.8, 2.2], x: 0, y: -0.7, color: '#58b8e0', fill: [1.4, 6, 0, 0.6], label: 'Regenmesser', ly: -1.4 },
          { e: '💧', x: -1, y: 0.4, size: 0.5, at: 1.4 }, { e: '💧', x: 0.9, y: 0.5, size: 0.5, at: 2 }, { e: '💧', x: 0.1, y: 0.2, size: 0.5, at: 2.6 },
        ]), view,
      },
      {
        title: 'Gewitter',
        text: '<p>Bei einem <b>Gewitter</b> blitzt und donnert es. Der <b>Blitz</b> und der <b>Donner</b> entstehen gleichzeitig. Das Licht ist aber viel schneller als der Schall. Du siehst den Blitz zuerst und hörst den Donner später.</p><p>Zähle die Sekunden dazwischen und teile durch 3. So weißt du ungefähr, wie viele Kilometer das Gewitter weg ist.</p>',
        fact: 'Bei Gewitter gehst du ins Haus. Stelle dich nicht unter einen einzelnen Baum.',
        scene: pic([
          { e: '⛈️', x: -1.8, y: 1.2, size: 1.4 }, { e: '⚡', x: -1.8, y: -0.1, size: 1, at: 1.5, until: 2.3 },
          { waves: true, x: -1.8, y: -0.1, r: 3.5, at: 3.4, color: '#ffe8c0' }, { e: '🧒', x: 1.8, y: -0.9, size: 1.1, at: 1, label: 'Du', ly: -0.9 },
          { e: '👀', x: 0.6, y: 0.9, size: 0.6, at: 1.5, label: 'Blitz zuerst', ly: 0.5 }, { e: '👂', x: 1.2, y: 0.4, size: 0.6, at: 3.4, label: 'Donner später', ly: -0.5 },
        ], { gap: 1 }), view,
      },
      {
        title: 'Wetter aufschreiben',
        text: '<p>Du kannst das Wetter jeden Tag aufschreiben, in einem <b>Wetterkalender</b>. Male zum Beispiel ein Zeichen für sonnig, wolkig oder Regen.</p><p>Nach einer Woche siehst du, wie sich das Wetter verändert hat.</p>',
        fact: 'Wetterforscher heißen Meteorologen. Sie messen das Wetter rund um die Uhr.',
        scene: pic([
          { e: '☀️', x: -2.4, y: 0.5, size: 0.8, label: 'Mo' }, { e: '⛅', x: -1.6, y: 0.5, size: 0.8, label: 'Di' },
          { e: '🌧️', x: -0.8, y: 0.5, size: 0.8, label: 'Mi' }, { e: '🌧️', x: 0, y: 0.5, size: 0.8, label: 'Do' },
          { e: '⛅', x: 0.8, y: 0.5, size: 0.8, label: 'Fr' }, { e: '☀️', x: 1.6, y: 0.5, size: 0.8, label: 'Sa' }, { e: '☀️', x: 2.4, y: 0.5, size: 0.8, label: 'So' },
          { e: '📅', x: 0, y: -1.3, size: 1, label: 'Wetterkalender', at: 5.4 },
        ], { gap: 0.6 }), view,
      },
    ],
  });
})(window.WW);
