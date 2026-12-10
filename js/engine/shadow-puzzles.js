/* Wunderwelt – Rätsel für das Schattenlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, start, win, solve, check(s), texts?,
                    flag?, mark?, ghost? }.
     allowed  Gegenstände im Inventar: { stab, baum, haus } (nicht genannte sind versteckt)
     start    Aufbau: { hour, obj }
     solve    Musterlösung { hour, obj }
     check    bekommt den Zustand und liefert { done, note? } (note steht in texts)
     flag     [Osten, Norden] in Metern: Fahne auf der Wiese
     mark     Stunde, deren Zahl auf der Sonnenuhr leuchtet
     ghost    Stunde, deren blasser Schatten gezeigt wird
   tools/check.js prüft jede Stufe: Musterlösung löst, der Start allein nicht. */
(function (WW) {
  'use strict';
  const S = WW.shadow;
  const reach = (flag) => (s) => {
    const d = S.dist(S.tip(s.obj, s.hour), flag);
    return { done: d <= 0.6, note: d <= 2 ? NOTE.fast : NOTE.weit };
  };
  const NOTE = {
    nicht: 'Noch nicht. Probier eine andere Uhrzeit.',
    fast: 'Fast! Die Spitze des Schattens ist schon ganz nah an der Fahne.',
    weit: 'Die Spitze des Schattens ist noch weit von der Fahne weg.',
    kurz: 'Dieser Schatten ist noch nicht lang genug.',
    mittag: 'Mittags ist der Schatten am kürzesten.',
  };

  const LEVELS = [
    {
      id: 'mittag', title: 'Der kürzeste Schatten',
      task: 'Die Sonne wandert über den Himmel. Stelle die <b>Uhrzeit</b> so ein, dass der Stab den <b>kürzesten Schatten</b> hat.',
      hint: 'Tippe auf die Pfeile oder schiebe den Regler. Die Sonne steht <b>mittags</b> am höchsten.',
      allowed: { stab: 1 },
      start: { hour: 8, obj: 'stab' },
      win: '⭐ Geschafft! Um 12 Uhr steht die Sonne am höchsten. Dann ist der Schatten am kürzesten.',
      solve: { hour: 12, obj: 'stab' },
      check: (s) => ({ done: s.hour === 12, note: NOTE.nicht }),
    },
    {
      id: 'morgens', title: 'Schatten nach rechts',
      task: 'Die Sonne steht links, im <b>Osten</b>. Stelle eine Zeit ein, zu der der Schatten nach <b>rechts</b> fällt.',
      hint: 'Der Schatten liegt immer auf der Seite, die der Sonne gegenüberliegt. Am <b>Vormittag</b> steht die Sonne links.',
      allowed: { stab: 1 },
      start: { hour: 15, obj: 'stab' },
      win: '⭐ Geschafft! Am Vormittag steht die Sonne im Osten. Darum fällt der Schatten nach Westen, das ist rechts.',
      solve: { hour: 9, obj: 'stab' },
      check: (s) => ({ done: s.hour < 12, note: NOTE.nicht }),
    },
    {
      id: 'nachmittags', title: 'Schatten nach links',
      task: 'Jetzt soll der Schatten nach <b>links</b> fallen. Welche Uhrzeit musst du einstellen?',
      hint: 'Die Sonne wandert von links nach rechts. Am <b>Nachmittag</b> steht sie rechts, im Westen.',
      allowed: { stab: 1 },
      start: { hour: 9, obj: 'stab' },
      win: '⭐ Geschafft! Am Nachmittag steht die Sonne im Westen. Der Schatten fällt nach Osten, das ist links.',
      solve: { hour: 15, obj: 'stab' },
      check: (s) => ({ done: s.hour > 12, note: NOTE.nicht }),
    },
    {
      id: 'lang', title: 'Ein langer Schatten',
      task: 'Der Schatten soll <b>mehr als doppelt so lang</b> sein wie der Stab. Der Stab ist 2 m hoch.',
      hint: 'Lange Schatten gibt es, wenn die Sonne <b>tief</b> steht: ganz früh am Morgen oder ganz spät am Nachmittag.',
      allowed: { stab: 1 },
      start: { hour: 12, obj: 'stab' },
      win: '⭐ Geschafft! Wenn die Sonne tief steht, wird der Schatten sehr lang.',
      solve: { hour: 7, obj: 'stab' },
      check: (s) => ({ done: S.length(s.obj, s.hour) > 2 * S.KINDS[s.obj].m, note: NOTE.kurz }),
    },
    {
      id: 'fahne', title: 'Bis zur Fahne',
      task: 'Auf der Wiese steht eine <b>Fahne</b>. Der Schatten vom Stab soll mit seiner <b>Spitze</b> bis zur Fahne reichen.',
      hint: 'Die Fahne steht rechts. Der Schatten fällt nur am <b>Vormittag</b> nach rechts. Probiere 8 Uhr.',
      allowed: { stab: 1 },
      flag: S.tip('stab', 8),
      start: { hour: 12, obj: 'stab' },
      win: '⭐ Geschafft! Um 8 Uhr reicht der Schatten genau bis zur Fahne.',
      texts: [NOTE.fast, NOTE.weit],
      solve: { hour: 8, obj: 'stab' },
      check: null,
    },
    {
      id: 'sonnenuhr', title: 'Die Sonnenuhr',
      task: 'Rechts siehst du eine <b>Sonnenuhr</b> von oben. Der Schatten soll auf die <b>3</b> zeigen. Wie spät ist es dann?',
      hint: 'Die 3 steht für <b>3 Uhr nachmittags</b>, also 15 Uhr. Stelle diese Zeit ein.',
      allowed: { stab: 1 },
      mark: 15,
      start: { hour: 9, obj: 'stab' },
      win: '⭐ Geschafft! Der Schatten zeigt auf die 3. Es ist 15 Uhr. Eine Sonnenuhr zeigt die Zeit mit dem Schatten an.',
      solve: { hour: 15, obj: 'stab' },
      check: (s) => ({ done: s.hour === 15, note: NOTE.nicht }),
    },
    {
      id: 'geister', title: 'Der blasse Schatten',
      task: 'Ein <b>blasser Schatten</b> zeigt, wo der Schatten sein soll. Wann liegt der echte Schatten genau darauf?',
      hint: 'Er zeigt nach rechts oben auf der Sonnenuhr, ungefähr zur 2. Es ist <b>Nachmittag</b>. Probiere 14 Uhr.',
      allowed: { stab: 1 },
      ghost: 14,
      start: { hour: 10, obj: 'stab' },
      win: '⭐ Geschafft! Um 14 Uhr liegt der Schatten genau auf dem blassen Schatten.',
      solve: { hour: 14, obj: 'stab' },
      check: (s) => ({ done: s.hour === 14, note: NOTE.nicht }),
    },
    {
      id: 'baum-fahne', title: 'Der Baumschatten',
      task: 'Der <b>Baum</b> ist 3 m hoch. Der Schatten soll bis zur Fahne reichen. Die Fahne steht links.',
      hint: 'Links fällt der Schatten am <b>Nachmittag</b>. Der Baum hat einen langen Schatten, wenn die Sonne tief steht. Probiere 16 Uhr.',
      allowed: { baum: 1 },
      flag: S.tip('baum', 16),
      start: { hour: 12, obj: 'baum' },
      win: '⭐ Geschafft! Um 16 Uhr steht die Sonne tief. Der Baumschatten ist lang und reicht bis zur Fahne.',
      texts: [NOTE.fast, NOTE.weit],
      solve: { hour: 16, obj: 'baum' },
      check: null,
    },
    {
      id: 'wahl', title: 'Welcher Gegenstand?',
      task: 'Die Fahne steht weit weg auf der Wiese. Suche den <b>richtigen Gegenstand</b> und die <b>richtige Uhrzeit</b>, damit der Schatten bis zur Fahne reicht.',
      hint: 'Die Fahne liegt rechts, es ist also <b>Vormittag</b>. Ein hoher Gegenstand wirft einen langen Schatten. Probiere das Haus um 8 Uhr.',
      allowed: { stab: 1, baum: 1, haus: 1 },
      flag: S.tip('haus', 8),
      start: { hour: 12, obj: 'stab' },
      win: '⭐ Geschafft! Das Haus ist hoch. Um 8 Uhr wirft es einen langen Schatten bis zur Fahne.',
      texts: [NOTE.fast, NOTE.weit],
      solve: { hour: 8, obj: 'haus' },
      check: null,
    },
    {
      id: 'meister', title: 'Meisterstück',
      task: 'Der Schatten soll am <b>Nachmittag</b> fallen und mindestens <b>5 m</b> lang sein. Such dir einen Gegenstand und eine Uhrzeit aus.',
      hint: 'Je höher der Gegenstand und je tiefer die Sonne steht, desto länger der Schatten. Der Stab ist dafür zu klein. Probiere den Baum um 17 Uhr.',
      allowed: { stab: 1, baum: 1, haus: 1 },
      start: { hour: 12, obj: 'stab' },
      win: '⭐ Geschafft! Hohe Gegenstände und eine tiefe Sonne ergeben die längsten Schatten.',
      solve: { hour: 17, obj: 'baum' },
      check: (s) => ({ done: s.hour > 12 && S.length(s.obj, s.hour) >= 5, note: NOTE.kurz }),
    },
    {
      id: 'gleich-lang', title: 'Gleich lang',
      task: 'Der <b>Baum</b> wirft um <b>9 Uhr</b> einen Schatten. Stelle eine <b>andere Uhrzeit</b> ein, zu der der Schatten genauso lang ist.',
      hint: 'Die Sonne steht vormittags und nachmittags gleich hoch, wenn sie gleich weit vom Mittag weg ist. 9 Uhr ist 3 Stunden vor 12 Uhr.',
      allowed: { baum: 1 },
      start: { hour: 9, obj: 'baum' },
      win: '⭐ Geschafft! Um 9 Uhr und um 15 Uhr steht die Sonne gleich hoch. Die Schatten sind gleich lang, aber sie zeigen in verschiedene Richtungen.',
      solve: { hour: 15, obj: 'baum' },
      check: (s) => ({ done: s.hour !== 9 && Math.abs(S.length(s.obj, s.hour) - S.length('baum', 9)) < 1e-6, note: NOTE.nicht }),
    },
    {
      id: 'sonnenuhr-zehn', title: 'Der Schatten zeigt auf die 10',
      task: 'Auf der Sonnenuhr soll der Schatten auf die <b>10</b> zeigen. Wie spät ist es dann?',
      hint: 'Die 10 steht für <b>10 Uhr am Vormittag</b>. Der Schatten zeigt dann nach links oben.',
      allowed: { stab: 1 },
      mark: 10,
      start: { hour: 14, obj: 'stab' },
      win: '⭐ Geschafft! Der Schatten zeigt auf die 10. Es ist 10 Uhr.',
      solve: { hour: 10, obj: 'stab' },
      check: (s) => ({ done: s.hour === 10, note: NOTE.nicht }),
    },
    {
      id: 'geist-morgen', title: 'Der blasse Schatten vom Haus',
      task: 'Der <b>blasse Schatten</b> gehört zum Haus. Wann liegt der echte Schatten des Hauses genau darauf?',
      hint: 'Der blasse Schatten ist sehr lang und fällt nach rechts. Das gibt es nur <b>früh am Morgen</b>. Probiere 8 Uhr.',
      allowed: { haus: 1 },
      ghost: 8,
      start: { hour: 12, obj: 'haus' },
      win: '⭐ Geschafft! Um 8 Uhr ist der Schatten des Hauses am Morgen sehr lang.',
      solve: { hour: 8, obj: 'haus' },
      check: (s) => ({ done: s.hour === 8, note: NOTE.nicht }),
    },
    {
      id: 'kurz-nachmittag', title: 'Kürzer als der Stab',
      task: 'Es soll <b>Nachmittag</b> sein. Der Schatten soll <b>kürzer</b> sein als der Stab. Der Stab ist 2 m hoch.',
      hint: 'Ein Schatten ist kürzer als der Gegenstand, wenn die Sonne sehr <b>hoch</b> steht. Das ist kurz nach Mittag, zum Beispiel um 13 Uhr.',
      allowed: { stab: 1 },
      start: { hour: 17, obj: 'stab' },
      win: '⭐ Geschafft! Wenn die Sonne hoch steht, ist der Schatten kürzer als der Stab.',
      solve: { hour: 13, obj: 'stab' },
      check: (s) => ({ done: s.hour > 12 && S.length(s.obj, s.hour) < S.KINDS[s.obj].m, note: NOTE.nicht }),
    },
    {
      id: 'baum-kuerzer', title: 'Der kurze Baumschatten',
      task: 'Es soll <b>Vormittag</b> sein. Der Schatten vom Baum soll <b>kürzer</b> sein als der Baum. Der Baum ist 3 m hoch.',
      hint: 'Je näher am Mittag, desto höher steht die Sonne. Probiere 10 oder 11 Uhr.',
      allowed: { baum: 1 },
      start: { hour: 7, obj: 'baum' },
      win: '⭐ Geschafft! Gegen Mittag ist der Schatten kürzer als der Baum.',
      solve: { hour: 10, obj: 'baum' },
      check: (s) => ({ done: s.hour < 12 && S.length(s.obj, s.hour) < S.KINDS[s.obj].m, note: NOTE.nicht }),
    },
    {
      id: 'haus-vier', title: 'Die Sonnenuhr am Haus',
      task: 'Das <b>Haus</b> wirft seinen Schatten auf die Sonnenuhr. Er soll auf die <b>4</b> zeigen. Wie spät ist es dann?',
      hint: 'Die 4 steht für <b>4 Uhr nachmittags</b>, also 16 Uhr.',
      allowed: { haus: 1 },
      mark: 16,
      start: { hour: 9, obj: 'haus' },
      win: '⭐ Geschafft! Der Schatten zeigt auf die 4. Es ist 16 Uhr.',
      solve: { hour: 16, obj: 'haus' },
      check: (s) => ({ done: s.hour === 16, note: NOTE.nicht }),
    },
    {
      id: 'haus-fahne', title: 'Die weite Fahne',
      task: 'Am Nachmittag steht eine <b>Fahne</b> ganz weit links. Der Schatten soll mit seiner Spitze bis zur Fahne reichen. Wähle Gegenstand und Uhrzeit.',
      hint: 'Die Fahne liegt links, es ist also <b>Nachmittag</b>. Sie ist weit weg, darum brauchst du einen hohen Gegenstand. Probiere das Haus um 16 Uhr.',
      allowed: { stab: 1, baum: 1, haus: 1 },
      flag: S.tip('haus', 16),
      start: { hour: 12, obj: 'stab' },
      win: '⭐ Geschafft! Das Haus wirft um 16 Uhr einen langen Schatten bis zur Fahne.',
      texts: [NOTE.fast, NOTE.weit],
      solve: { hour: 16, obj: 'haus' },
      check: null,
    },
  ];
  for (const l of LEVELS) if (l.flag) l.check = reach(l.flag);
  LEVELS.forEach((l) => { l.texts = [...(l.texts || []), ...(l.check && !l.flag ? [NOTE.nicht, NOTE.kurz] : [])]; });

  S.LEVELS = LEVELS;
  S.NOTES = NOTE;
})(window.WW);
