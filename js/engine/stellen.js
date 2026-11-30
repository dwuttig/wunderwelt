/* Wunderwelt – Rechnung für die Zahlenwerkstatt (Mathe Klasse 2).
   Die Tafel hat zwei Spalten: Zehner (z) und Einer (e). Zustand: { z, e }.
   Zehn Einer lassen sich zu einem Zehner bündeln, ein Zehner lässt sich in zehn Einer tauschen.
   Auf die Tafel passt höchstens die Zahl 100 (10 Zehner, bis zu 19 Einer, damit man bündeln kann). */
(function (WW) {
  'use strict';

  const MAX = 100, MAX_Z = 10, MAX_E = 19;
  const value = (s) => s.z * 10 + s.e;
  const pieces = (s) => s.z + s.e;

  const canAdd = (s, kind) => value(s) + (kind === 'z' ? 10 : 1) <= MAX && s[kind] < (kind === 'z' ? MAX_Z : MAX_E);
  const canBundle = (s) => s.e >= 10 && s.z < MAX_Z;
  const canUnbundle = (s) => s.z >= 1 && s.e + 10 <= MAX_E;

  /* Eine Handlung ausführen: 'z', 'e' (hinzufügen), '-z', '-e' (wegnehmen), 'bundle', 'unbundle'.
     Liefert true, wenn es ging. */
  function apply(s, action) {
    if (action === 'z' || action === 'e') { if (!canAdd(s, action)) return false; s[action]++; return true; }
    if (action === '-z' || action === '-e') { const k = action[1]; if (s[k] <= 0) return false; s[k]--; return true; }
    if (action === 'bundle') { if (!canBundle(s)) return false; s.e -= 10; s.z++; return true; }
    if (action === 'unbundle') { if (!canUnbundle(s)) return false; s.z--; s.e += 10; return true; }
    return false;
  }

  /* Alle Sätze, die die Werkstatt selbst sagt (fest formuliert, damit sie vertont werden können) */
  const MSG = {
    leer: 'Die Tafel ist leer. Zieh <b>Zehnerstangen</b> und <b>Einerwürfel</b> hinein.',
    buendeln: 'Das sind 10 Einer oder mehr. Tippe auf die Einer und bündle zehn davon zu einem Zehner.',
    voll: 'Mehr als 100 passt nicht auf die Tafel.',
    zuWenigEiner: 'Zum Bündeln brauchst du mindestens 10 Einer.',
    zuWenigZehner: 'Dafür brauchst du erst eine Zehnerstange.',
    keinPlatz: 'Hier ist kein Platz mehr. Bündle zuerst Einer zu einem Zehner.',
    nichts: 'Da liegt nichts, das du wegnehmen kannst.',
    tippen: 'Tippe auf eine Spalte. Dann kannst du etwas wegnehmen, bündeln oder tauschen.',
    daneben: 'Lass das Teil über der Tafel los!',
  };
  const say = (n) => 'Auf der Tafel liegt <b>' + n + '</b>.';
  /* alle möglichen Zahlenzeilen 0 bis 100 (für die Vertonung) */
  const allSays = () => Array.from({ length: MAX + 1 }, (_, n) => say(n));

  /* Standardmeldung zu einem Stand */
  function status(s) {
    if (value(s) === 0) return MSG.leer;
    return say(value(s)) + (s.e >= 10 ? ' ' + MSG.buendeln : '');
  }

  WW.stellen = { MAX, MAX_Z, MAX_E, value, pieces, canAdd, canBundle, canUnbundle, apply, MSG, say, allSays, status };
})(window.WW);
