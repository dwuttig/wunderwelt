/* Wunderwelt – Rechnung für das Schattenlabor (Physik › Licht).
   Die Sonne wandert von 7 bis 17 Uhr (ganze Stunden) von Osten über Süden nach Westen.
   Zustand: { hour, obj }. Der Schatten fällt immer auf die Seite, die der Sonne gegenüberliegt.
   Vereinfachtes Modell (Sommer, Deutschland): Sonnenhöhe steigt bis Mittag, 15° Drehung je Stunde.
   Schattenlänge = Höhe · cot(Sonnenhöhe). Richtung: Winkel vom Norden im Uhrzeigersinn = 15° · (Stunde − 12). */
(function (WW) {
  'use strict';

  const H0 = 7, H1 = 17;
  const KINDS = {
    stab: { name: 'Stab', art: 'Der', m: 2 },
    baum: { name: 'Baum', art: 'Der', m: 3 },
    haus: { name: 'Haus', art: 'Das', m: 4 },
  };
  const ORDER = ['stab', 'baum', 'haus'];
  const rad = (d) => d * Math.PI / 180;

  const elev = (hour) => 12 + 43 * Math.sin(Math.PI * (hour - 6) / 12);        /* Sonnenhöhe in Grad */
  const cot = (hour) => 1 / Math.tan(rad(elev(hour)));
  const length = (obj, hour) => KINDS[obj].m * cot(hour);                       /* Schattenlänge in Metern */
  const bearing = (hour) => 15 * (hour - 12);                                   /* Schattenrichtung, Grad vom Norden */
  /* Spitze des Schattens: [Osten, Norden] in Metern, der Fuß des Gegenstands ist [0, 0] */
  const tip = (obj, hour) => {
    const L = length(obj, hour), a = rad(bearing(hour));
    return [Math.sin(a) * L, Math.cos(a) * L];
  };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  const newState = (start) => ({ hour: start && start.hour ? start.hour : 9, obj: start && start.obj ? start.obj : 'stab' });
  const setHour = (s, hour) => { if (hour < H0 || hour > H1 || hour !== Math.round(hour)) return false; s.hour = hour; return true; };
  const stepHour = (s, d) => setHour(s, s.hour + d);
  const setObj = (s, obj) => { if (!KINDS[obj]) return false; s.obj = obj; return true; };

  const COMMA = (x) => x.toFixed(1).replace('.', ',');
  const meters = (s) => COMMA(length(s.obj, s.hour));
  const dirName = (hour) => {
    const b = bearing(hour);
    return b <= -67.5 ? 'Westen' : b < -22.5 ? 'Nordwesten' : b <= 22.5 ? 'Norden' : b < 67.5 ? 'Nordosten' : 'Osten';
  };
  const clock = (hour) => hour + ':00 Uhr';
  /* Zahl auf dem Zifferblatt der Sonnenuhr (12-Stunden-Uhr) */
  const dialNumber = (hour) => (hour % 12) || 12;

  /* Alle Meldungen; je Stunde und Gegenstand ein fester Satz (damit sie vertont werden können) */
  function status(s) {
    return 'Es ist <b>' + s.hour + ' Uhr</b>. Der ' + KINDS[s.obj].name + ' wirft einen Schatten von <b>' + meters(s) + ' m</b> nach <b>' + dirName(s.hour) + '</b>.';
  }
  const allStatus = () => {
    const out = [];
    for (const obj of ORDER) for (let hour = H0; hour <= H1; hour++) out.push(status({ hour, obj }));
    return out;
  };

  const MSG = {
    ende: 'Weiter geht es nicht. Die Sonne scheint nur von 7 bis 17 Uhr.',
  };

  WW.shadow = { H0, H1, KINDS, ORDER, elev, cot, length, bearing, tip, dist, newState, setHour, stepHour, setObj, meters, dirName, clock, dialNumber, status, allStatus, MSG };
})(window.WW);
