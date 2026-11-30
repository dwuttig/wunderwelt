/* Wunderwelt – Rätsel für die Zahlenwerkstatt (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, start?, win?, texts?, solve, check(s) }.
     allowed  Teile im Inventar je Stufe: { z: Zehnerstangen, e: Einerwürfel } (nicht genannte sind versteckt)
     start    Stand, der schon auf der Tafel liegt: { z, e }
     solve    Musterlösung als Liste von Handlungen (siehe WW.stellen.apply)
     check    bekommt den Stand { z, e } und liefert { done, note? }
   tools/check.js prüft jede Stufe: Musterlösung löst, der Start allein nicht. */
(function (WW) {
  'use strict';
  const X = WW.stellen;
  const v = X.value;

  const LEVELS = [
    {
      id: 'lege36', title: 'Lege die 36',
      task: 'Lege die Zahl <b>36</b> auf die Tafel.',
      hint: 'Die 3 in 36 sind <b>Zehner</b>, die 6 sind <b>Einer</b>. Du brauchst 3 Zehnerstangen und 6 Einerwürfel.',
      allowed: { z: 4, e: 8 },
      win: '⭐ Geschafft! 36 sind <b>3 Zehner</b> und <b>6 Einer</b>.',
      texts: ['Das ist schon mehr als 36. Nimm etwas weg.'],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e'],
      check: (s) => ({ done: v(s) === 36, note: v(s) > 36 ? LEVELS[0].texts[0] : undefined }),
    },
    {
      id: 'sieben', title: 'Sieben Teile',
      task: 'Lege die Zahl <b>52</b> mit genau <b>7 Teilen</b>.',
      hint: 'Eine Zehnerstange zählt mehr als ein Einerwürfel. Nimm so viele <b>Zehner</b> wie möglich.',
      allowed: { z: 6, e: 12 },
      win: '⭐ Geschafft! 52 sind <b>5 Zehner</b> und <b>2 Einer</b>. So brauchst du die wenigsten Teile.',
      texts: ['Die Zahl stimmt, aber du brauchst noch weniger Teile. Bündle zehn Einer zu einem Zehner.'],
      solve: ['z', 'z', 'z', 'z', 'z', 'e', 'e'],
      check: (s) => ({
        done: v(s) === 52 && X.pieces(s) === 7,
        note: v(s) === 52 && X.pieces(s) > 7 ? LEVELS[1].texts[0] : undefined,
      }),
    },
    {
      id: 'ueberzehn', title: 'Über den Zehner',
      task: 'Rechne <b>8 + 5</b>. Es liegen schon 8 Einer da. Lege 5 Einer dazu und bündle, wenn du kannst.',
      hint: 'Aus 10 Einern wird 1 Zehner. Danach bleiben <b>3 Einer</b> übrig.',
      allowed: { e: 5 },
      start: { z: 0, e: 8 },
      win: '⭐ Geschafft! 8 + 5 = <b>13</b>. Zehn Einer sind ein Zehner, dazu kommen 3 Einer.',
      texts: ['Es sind schon 13, aber noch nicht gebündelt. Bündle zehn Einer zu einem Zehner.'],
      solve: ['e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: s.z === 1 && s.e === 3,
        note: v(s) === 13 && s.e >= 10 ? LEVELS[2].texts[0] : undefined,
      }),
    },
    {
      id: 'unterzehn', title: 'Unter den Zehner',
      task: 'Rechne <b>32 − 6</b>. Du hast 3 Zehner und 2 Einer. Nimm 6 weg.',
      hint: 'Du hast nur 2 Einer. <b>Tausche</b> eine Zehnerstange in 10 Einer. Dann kannst du 6 Einer wegnehmen.',
      allowed: {},
      start: { z: 3, e: 2 },
      win: '⭐ Geschafft! 32 − 6 = <b>26</b>. Du hast einen Zehner in zehn Einer getauscht.',
      texts: ['Die Zahl stimmt. Bündle zum Schluss noch zehn Einer zu einem Zehner.'],
      solve: ['unbundle', '-e', '-e', '-e', '-e', '-e', '-e'],
      check: (s) => ({
        done: v(s) === 26 && s.e < 10,
        note: v(s) === 26 && s.e >= 10 ? LEVELS[3].texts[0] : undefined,
      }),
    },
    {
      id: 'hundert', title: 'Bis hundert',
      task: 'Auf der Tafel liegt <b>64</b>. Lege Teile dazu, bis genau <b>100</b> voll sind.',
      hint: 'Es fehlen <b>36</b>. Lege 3 Zehner und 6 Einer dazu. Dann bündelst du die zehn Einer.',
      allowed: { z: 4, e: 8 },
      start: { z: 6, e: 4 },
      win: '⭐ Geschafft! 64 + 36 = <b>100</b>. Das sind 10 Zehner.',
      texts: ['Fast! Es sind 100, aber bündle die zehn Einer noch zu einem Zehner.'],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: s.z === 10 && s.e === 0,
        note: v(s) === 100 && s.e > 0 ? LEVELS[4].texts[0] : undefined,
      }),
    },
    {
      id: 'doppelt', title: 'Das Doppelte',
      task: 'Lege das <b>Doppelte</b> von <b>38</b>. Es liegen schon 38 da. Lege noch einmal 38 dazu und bündle.',
      hint: 'Lege 3 Zehner und 8 Einer dazu. Dann sind es 16 Einer. Bündle zehn davon.',
      allowed: { z: 3, e: 8 },
      start: { z: 3, e: 8 },
      win: '⭐ Geschafft! 38 + 38 = <b>76</b>. Das Doppelte von 38 ist 76.',
      texts: ['Die Zahl stimmt. Bündle zum Schluss die Einer, damit nur noch wenige übrig sind.'],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: v(s) === 76 && s.e < 10,
        note: v(s) === 76 && s.e >= 10 ? LEVELS[5].texts[0] : undefined,
      }),
    },
  ];

  X.LEVELS = LEVELS;
})(window.WW);
