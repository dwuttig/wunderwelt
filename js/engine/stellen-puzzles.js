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

  /* feste Hinweissätze (einmal hier, damit Stufe und Prüfung dasselbe sagen) */
  const T = {
    lege36: 'Das ist schon mehr als 36. Nimm etwas weg.',
    sieben: 'Die Zahl stimmt, aber du brauchst noch weniger Teile. Bündle zehn Einer zu einem Zehner.',
    ueberzehn: 'Es sind schon 13, aber noch nicht gebündelt. Bündle zehn Einer zu einem Zehner.',
    unterzehn: 'Die Zahl stimmt. Bündle zum Schluss noch zehn Einer zu einem Zehner.',
    hundert: 'Fast! Es sind 100, aber bündle die zehn Einer noch zu einem Zehner.',
    doppelt: 'Die Zahl stimmt. Bündle zum Schluss die Einer, damit nur noch wenige übrig sind.',
    sechzehn: 'Die Zahl stimmt, aber es sind nicht genau 16 Teile. Tausche einen Zehner in zehn Einer oder bündle zehn Einer.',
    gebuendelt: 'Die Zahl stimmt. Bündle zum Schluss noch zehn Einer zu einem Zehner.',
  };
  const LEVELS = [
    {
      id: 'lege36', title: 'Lege die 36',
      task: 'Lege die Zahl <b>36</b> auf die Tafel.',
      hint: 'Die 3 in 36 sind <b>Zehner</b>, die 6 sind <b>Einer</b>. Du brauchst 3 Zehnerstangen und 6 Einerwürfel.',
      allowed: { z: 4, e: 8 },
      win: '⭐ Geschafft! 36 sind <b>3 Zehner</b> und <b>6 Einer</b>.',
      texts: [T.lege36],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e'],
      check: (s) => ({ done: v(s) === 36, note: v(s) > 36 ? T.lege36 : undefined }),
    },
    {
      id: 'zehnerweg', title: 'Zehner wegnehmen',
      task: 'Rechne <b>70 − 30</b>. Es liegen 7 Zehner da. Nimm 3 Zehner weg.',
      hint: '30 sind <b>3 Zehner</b>. Tippe auf die Zehner und nimm 3 Stangen weg. Es bleiben 4 Zehner.',
      allowed: {},
      start: { z: 7, e: 0 },
      win: '⭐ Geschafft! 70 − 30 = <b>40</b>. Du hast 3 Zehner weggenommen, es bleiben 4 Zehner.',
      solve: ['-z', '-z', '-z'],
      check: (s) => ({ done: v(s) === 40 }),
    },
    {
      id: 'sieben', title: 'Sieben Teile',
      task: 'Lege die Zahl <b>52</b> mit genau <b>7 Teilen</b>.',
      hint: 'Eine Zehnerstange zählt mehr als ein Einerwürfel. Nimm so viele <b>Zehner</b> wie möglich.',
      allowed: { z: 6, e: 12 },
      win: '⭐ Geschafft! 52 sind <b>5 Zehner</b> und <b>2 Einer</b>. So brauchst du die wenigsten Teile.',
      texts: [T.sieben],
      solve: ['z', 'z', 'z', 'z', 'z', 'e', 'e'],
      check: (s) => ({
        done: v(s) === 52 && X.pieces(s) === 7,
        note: v(s) === 52 && X.pieces(s) > 7 ? T.sieben : undefined,
      }),
    },
    {
      id: 'ueberzehn', title: 'Über den Zehner',
      task: 'Rechne <b>8 + 5</b>. Es liegen schon 8 Einer da. Lege 5 Einer dazu und bündle, wenn du kannst.',
      hint: 'Aus 10 Einern wird 1 Zehner. Danach bleiben <b>3 Einer</b> übrig.',
      allowed: { e: 5 },
      start: { z: 0, e: 8 },
      win: '⭐ Geschafft! 8 + 5 = <b>13</b>. Zehn Einer sind ein Zehner, dazu kommen 3 Einer.',
      texts: [T.ueberzehn],
      solve: ['e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: s.z === 1 && s.e === 3,
        note: v(s) === 13 && s.e >= 10 ? T.ueberzehn : undefined,
      }),
    },
    {
      id: 'unterzehn', title: 'Unter den Zehner',
      task: 'Rechne <b>32 − 6</b>. Du hast 3 Zehner und 2 Einer. Nimm 6 weg.',
      hint: 'Du hast nur 2 Einer. <b>Tausche</b> eine Zehnerstange in 10 Einer. Dann kannst du 6 Einer wegnehmen.',
      allowed: {},
      start: { z: 3, e: 2 },
      win: '⭐ Geschafft! 32 − 6 = <b>26</b>. Du hast einen Zehner in zehn Einer getauscht.',
      texts: [T.unterzehn],
      solve: ['unbundle', '-e', '-e', '-e', '-e', '-e', '-e'],
      check: (s) => ({
        done: v(s) === 26 && s.e < 10,
        note: v(s) === 26 && s.e >= 10 ? T.unterzehn : undefined,
      }),
    },
    {
      id: 'hundert', title: 'Bis hundert',
      task: 'Auf der Tafel liegt <b>64</b>. Lege Teile dazu, bis genau <b>100</b> voll sind.',
      hint: 'Es fehlen <b>36</b>. Lege 3 Zehner und 6 Einer dazu. Dann bündelst du die zehn Einer.',
      allowed: { z: 4, e: 8 },
      start: { z: 6, e: 4 },
      win: '⭐ Geschafft! 64 + 36 = <b>100</b>. Das sind 10 Zehner.',
      texts: [T.hundert],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: s.z === 10 && s.e === 0,
        note: v(s) === 100 && s.e > 0 ? T.hundert : undefined,
      }),
    },
    {
      id: 'doppelt', title: 'Das Doppelte',
      task: 'Lege das <b>Doppelte</b> von <b>38</b>. Es liegen schon 38 da. Lege noch einmal 38 dazu und bündle.',
      hint: 'Lege 3 Zehner und 8 Einer dazu. Dann sind es 16 Einer. Bündle zehn davon.',
      allowed: { z: 3, e: 8 },
      start: { z: 3, e: 8 },
      win: '⭐ Geschafft! 38 + 38 = <b>76</b>. Das Doppelte von 38 ist 76.',
      texts: [T.doppelt],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: v(s) === 76 && s.e < 10,
        note: v(s) === 76 && s.e >= 10 ? T.doppelt : undefined,
      }),
    },
    {
      id: 'sechzehn', title: 'Sechzehn Teile',
      task: 'Lege die Zahl <b>34</b> mit genau <b>16 Teilen</b>. Zehnerstangen und Einerwürfel zählen jeweils als ein Teil.',
      hint: 'Mit 3 Zehnern und 4 Einern sind es nur 7 Teile. Du brauchst mehr. Nimm <b>einen Zehner weniger</b> und dafür <b>zehn Einer mehr</b>: 2 Zehner und 14 Einer.',
      allowed: { z: 3, e: 16 },
      win: '⭐ Geschafft! 34 sind <b>2 Zehner</b> und <b>14 Einer</b>. Das sind genau 16 Teile.',
      texts: [T.sechzehn],
      solve: ['z', 'z', ...Array(14).fill('e')],
      check: (s) => ({
        done: v(s) === 34 && X.pieces(s) === 16,
        note: v(s) === 34 && X.pieces(s) !== 16 ? T.sechzehn : undefined,
      }),
    },
    {
      id: 'uebertrag', title: 'Plus mit Übertrag',
      task: 'Rechne <b>47 + 26</b>. Es liegt schon 47 da. Lege 26 dazu und bündle.',
      hint: 'Lege 2 Zehner und 6 Einer dazu. Dann liegen 13 Einer da. Bündle zehn davon zu einem Zehner. Es sind <b>7 Zehner</b> und <b>3 Einer</b>.',
      allowed: { z: 2, e: 6 },
      start: { z: 4, e: 7 },
      win: '⭐ Geschafft! 47 + 26 = <b>73</b>. Die zehn Einer sind ein neuer Zehner geworden.',
      texts: [T.gebuendelt],
      solve: ['z', 'z', 'e', 'e', 'e', 'e', 'e', 'e', 'bundle'],
      check: (s) => ({
        done: v(s) === 73 && s.e < 10,
        note: v(s) === 73 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
    {
      id: 'haelfte', title: 'Die Hälfte',
      task: 'Finde die <b>Hälfte</b> von <b>70</b>. Es liegen 7 Zehner da. Lass genau die Hälfte liegen.',
      hint: 'Die Hälfte von 7 Zehnern geht nicht glatt. <b>Tausche</b> einen Zehner in zehn Einer. Dann kannst du die Hälfte wegnehmen: 3 Zehner und 5 Einer.',
      allowed: {},
      start: { z: 7, e: 0 },
      win: '⭐ Geschafft! Die Hälfte von 70 ist <b>35</b>. 35 + 35 = 70.',
      texts: [T.gebuendelt],
      solve: ['unbundle', '-z', '-z', '-z', '-e', '-e', '-e', '-e', '-e'],
      check: (s) => ({
        done: v(s) === 35 && s.e < 10,
        note: v(s) === 35 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
    {
      id: 'entbuendeln', title: 'Minus mit Tauschen',
      task: 'Rechne <b>61 − 27</b>. Du hast 6 Zehner und 1 Einer. Nimm 27 weg.',
      hint: 'Du hast nur 1 Einer. <b>Tausche</b> einen Zehner in zehn Einer. Nimm dann 2 Zehner und 7 Einer weg.',
      allowed: {},
      start: { z: 6, e: 1 },
      win: '⭐ Geschafft! 61 − 27 = <b>34</b>. Erst getauscht, dann 2 Zehner und 7 Einer weggenommen.',
      texts: [T.gebuendelt],
      solve: ['unbundle', '-z', '-z', '-e', '-e', '-e', '-e', '-e', '-e', '-e'],
      check: (s) => ({
        done: v(s) === 34 && s.e < 10,
        note: v(s) === 34 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
    {
      id: 'hundertminus', title: 'Von hundert weg',
      task: 'Auf der Tafel liegt <b>100</b>. Rechne <b>100 − 47</b>.',
      hint: 'Tausche einen Zehner in zehn Einer. Nimm dann 4 Zehner und 7 Einer weg. Es bleiben <b>5 Zehner</b> und <b>3 Einer</b>.',
      allowed: {},
      start: { z: 10, e: 0 },
      win: '⭐ Geschafft! 100 − 47 = <b>53</b>. Das ist 47 + 53 = 100 in die andere Richtung.',
      texts: [T.gebuendelt],
      solve: ['unbundle', '-z', '-z', '-z', '-z', '-e', '-e', '-e', '-e', '-e', '-e', '-e'],
      check: (s) => ({
        done: v(s) === 53 && s.e < 10,
        note: v(s) === 53 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
    {
      id: 'sticker', title: 'Die Stickergeschichte',
      task: 'Mia hat <b>45</b> Sticker. Sie bekommt <b>38</b> dazu. Dann verschenkt sie <b>20</b>. Wie viele hat sie jetzt?',
      hint: 'Es liegt schon 45 da. Lege erst 3 Zehner und 8 Einer dazu und bündle. Nimm dann 2 Zehner weg.',
      allowed: { z: 3, e: 8 },
      start: { z: 4, e: 5 },
      win: '⭐ Geschafft! 45 + 38 = 83 und 83 − 20 = <b>63</b>. Mia hat noch 63 Sticker.',
      texts: [T.gebuendelt],
      solve: ['z', 'z', 'z', 'e', 'e', 'e', 'e', 'e', 'e', 'e', 'e', 'bundle', '-z', '-z'],
      check: (s) => ({
        done: v(s) === 63 && s.e < 10,
        note: v(s) === 63 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
    {
      id: 'zuwenig', title: 'Zu wenig Stangen',
      task: 'Lege die Zahl <b>65</b>. Du hast aber nur <b>4 Zehnerstangen</b>. Dafür hast du viele Einerwürfel.',
      hint: 'Lege 4 Zehner und viele Einer. Wenn es zehn Einer sind, <b>bündle</b> sie. So bekommst du neue Zehner. Du brauchst 6 Zehner und 5 Einer.',
      allowed: { z: 4, e: 25 },
      win: '⭐ Geschafft! Du hast Einer zu neuen Zehnern gebündelt. 65 sind <b>6 Zehner</b> und <b>5 Einer</b>.',
      texts: [T.gebuendelt],
      solve: ['z', 'z', 'z', 'z', ...Array(19).fill('e'), 'bundle', ...Array(6).fill('e'), 'bundle'],
      check: (s) => ({
        done: v(s) === 65 && s.e < 10,
        note: v(s) === 65 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
    {
      id: 'murmeln', title: 'Die Murmelgeschichte',
      task: 'Tim hat <b>52</b> Murmeln. Er verliert <b>18</b>. Dann findet er <b>25</b> wieder. Wie viele hat er jetzt?',
      hint: 'Es liegt schon 52 da. Nimm erst 18 weg: <b>tausche</b> einen Zehner in Einer. Lege dann 2 Zehner und 5 Einer dazu.',
      allowed: { z: 2, e: 5 },
      start: { z: 5, e: 2 },
      win: '⭐ Geschafft! 52 − 18 = 34 und 34 + 25 = <b>59</b>. Tim hat jetzt 59 Murmeln.',
      texts: [T.gebuendelt],
      solve: ['unbundle', '-z', '-e', '-e', '-e', '-e', '-e', '-e', '-e', '-e', 'z', 'z', 'e', 'e', 'e', 'e', 'e'],
      check: (s) => ({
        done: v(s) === 59 && s.e < 10,
        note: v(s) === 59 && s.e >= 10 ? T.gebuendelt : undefined,
      }),
    },
  ];

  X.LEVELS = LEVELS;
})(window.WW);
