/* Sachkunde › Natur erforschen: Lernbereich „Phänomene der unbelebten Natur“ (Licht, Luft, Wetter, Wasser,
   Schwimmen und Sinken, Schall) und Pflanzen. Themen, die es schon in anderen Bereichen gibt, werden hier
   nur verlinkt (keine Kopie der Inhalte): `alias` legt dieselbe Entdeckung unter Sachkunde ab. */
(function (WW) {
  'use strict';
  const alias = (to, [sid, tid, lid]) => {
    const from = WW.find(WW.find(WW.sections, sid).topics, tid).lessons.find((l) => l.id === lid);
    if (!from) throw new Error('Unbekanntes Unterthema: ' + [sid, tid, lid]);
    WW.find(WW.find(WW.sections, 'sachkunde').topics, to).lessons.push({ ...from });
  };
  [
    ['erdkunde', 'wasser', 'wasserkreislauf'],
    ['chemie', 'stoffe', 'wasser'],
    ['physik', 'kraefte', 'schwimmlabor'],
    ['chemie', 'luft', 'luft-erforschen'],
    ['physik', 'licht', 'farben'],
    ['physik', 'licht', 'lichtlabor'],
    ['physik', 'schall', 'schalllabor'],
  ].forEach((src) => alias('natur-erforschen', src));
  [
    ['biologie', 'pflanzen', 'wachsen'],
    ['biologie', 'pflanzen', 'pflanzenlabor'],
  ].forEach((src) => alias('pflanzen-tiere', src));
  alias('koerper', ['biologie', 'koerper', 'herz-und-blut']);
})(window.WW);
