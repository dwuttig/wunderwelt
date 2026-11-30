/* Wunderwelt – Knobelreihe im Tüftler-Raum: Rätsel, die Wissen aus mehreren Laboren verbinden.
   Stufen für WW.lab.riddles (js/lab.js). Es gibt keine Werkbank-Rechnung, sondern Karten zum Antippen.
   Eine Stufe ist { id, title, labs, picture, kind, task, hint, win, tiles }.
     labs      Namen der Labore, aus denen das Wissen kommt (z. B. ['Licht', 'Strom'])
     picture   ein Emoji-Bild für die Aufgabe
     kind      'wahl'  eine Karte ist richtig (tile.ok)
               'alle'  alle richtigen Karten antippen (tile.ok), falsche zeigen ihr tile.no
               'reihe' Karten in der richtigen Reihenfolge antippen (tile.pos = 1, 2, 3 …)
     tile      { icon, label, ok?, pos?, no? }  no = Satz, warum die Karte nicht stimmt
   Zustand st = { sel: [...], seq: [...], bad: null | Nummer }.
   tap(def, st, i) wechselt eine Karte; judge(def, st) liefert { done, status } für den Rätselbaustein.
   tools/check.js löst jede Stufe mit solution() und prüft falsche Versuche. */
(function (WW) {
  'use strict';

  const MORE = 'Bis jetzt stimmt alles. Es gehört aber noch mehr dazu!';
  const STEP = 'Richtig! Und was kommt dann?';
  const AGAIN = 'Das kommt nicht als Nächstes. Probier es noch einmal!';

  const T = (icon, label, o = {}) => ({ icon, label, ...o });

  const LEVELS = [
    {
      id: 'taschenlampe', title: 'Die Taschenlampe', labs: ['Licht', 'Strom'], picture: '🔦', kind: 'alle',
      task: 'Du baust eine <b>Taschenlampe</b>. Tippe alles an, was du <b>unbedingt</b> brauchst.',
      hint: 'Es braucht <b>Strom</b>, der im Kreis fließt, und etwas, das <b>leuchtet</b>. Außerdem soll man sie an- und ausmachen können.',
      win: '⭐ Geschafft! Die Batterie liefert Strom, der Schalter schließt den Kreis, und die Lampe leuchtet.',
      tiles: [
        T('🔋', 'Batterie', { ok: true }),
        T('💡', 'Lampe', { ok: true }),
        T('🔘', 'Schalter', { ok: true }),
        T('🧲', 'Magnet', { no: 'Ein Magnet macht keinen Strom. Die Lampe würde dunkel bleiben.' }),
        T('🥄', 'Löffel', { no: 'Ein Löffel gehört nicht in den Stromkreis.' }),
      ],
    },
    {
      id: 'kabel', title: 'Die Lampe bleibt dunkel', labs: ['Strom', 'Licht'], picture: '🛠️', kind: 'wahl',
      task: 'Du drückst den Schalter, aber die Lampe bleibt <b>dunkel</b>. Die Batterie ist neu. Was ist wohl kaputt?',
      hint: 'Strom fließt nur im <b>geschlossenen Kreis</b>. Ist er irgendwo unterbrochen, geht die Lampe nicht an.',
      win: '⭐ Geschafft! Ein durchgeschnittenes Kabel unterbricht den Kreis. Dann fließt kein Strom.',
      tiles: [
        T('✂️', 'Ein Kabel ist durchgeschnitten', { ok: true }),
        T('☀️', 'Draußen scheint die Sonne', { no: 'Die Sonne stört die Lampe nicht. Sie leuchtet auch bei Tag.' }),
        T('🧲', 'Die Batterie ist zu magnetisch', { no: 'Batterien werden nicht „zu magnetisch“. Das hat mit dem Strom nichts zu tun.' }),
      ],
    },
    {
      id: 'klammer', title: 'Die schwebende Klammer', labs: ['Magnet', 'Schwerkraft'], picture: '📎', kind: 'wahl',
      task: 'Eine <b>Büroklammer</b> klebt an einem Magneten und fällt nicht herunter. Warum?',
      hint: 'Die Schwerkraft zieht die Klammer nach <b>unten</b>. Was zieht sie nach <b>oben</b>?',
      win: '⭐ Geschafft! Der Magnet zieht die Klammer stärker an als die Schwerkraft sie nach unten zieht.',
      tiles: [
        T('🧲', 'Der Magnet zieht stärker als die Schwerkraft', { ok: true }),
        T('🚫', 'Hier gibt es keine Schwerkraft', { no: 'Doch, die Schwerkraft wirkt überall bei uns. Sie zieht auch die Klammer.' }),
        T('🎈', 'Die Klammer ist leichter als Luft', { no: 'Eine Büroklammer aus Eisen ist viel schwerer als Luft. Sie würde sofort fallen.' }),
      ],
    },
    {
      id: 'oel', title: 'Öl und Wasser', labs: ['Schwimmen', 'Mischen'], picture: '🫙', kind: 'wahl',
      task: 'Du gießt <b>Öl</b> in ein Glas mit <b>Wasser</b> und rührst um. Danach wartest du. Was siehst du?',
      hint: 'Öl und Wasser <b>mischen</b> sich nicht. Und was leichter ist, <b>schwimmt</b> oben.',
      win: '⭐ Geschafft! Öl mischt sich nicht mit Wasser. Es ist leichter und schwimmt als Schicht oben.',
      tiles: [
        T('🟡', 'Das Öl schwimmt oben als eigene Schicht', { ok: true }),
        T('🌊', 'Das Wasser wird gelb, weil sich alles mischt', { no: 'Öl löst sich nicht in Wasser. Die beiden bleiben getrennt.' }),
        T('⬇️', 'Das Öl sinkt auf den Boden', { no: 'Öl ist leichter als Wasser. Darum sinkt es nicht.' }),
      ],
    },
    {
      id: 'lichtkette', title: 'Vom Strom zur Pflanze', labs: ['Strom', 'Licht', 'Pflanzen'], picture: '🪴', kind: 'reihe',
      task: 'Im dunklen Keller hilft eine <b>Lampe</b> einer Pflanze beim Wachsen. Tippe die Karten in der richtigen <b>Reihenfolge</b> an.',
      hint: 'Fang beim <b>Strom</b> an. Am Ende steht die Pflanze, die gewachsen ist.',
      win: '⭐ Geschafft! Strom lässt die Lampe leuchten. Das Blatt fängt das Licht und baut daraus Nahrung für die Pflanze.',
      tiles: [
        T('🌱', 'Die Pflanze wächst', { pos: 4 }),
        T('💡', 'Die Lampe leuchtet', { pos: 2 }),
        T('🍃', 'Das Blatt fängt das Licht', { pos: 3 }),
        T('⚡', 'Strom fließt durch das Kabel', { pos: 1 }),
      ],
    },
    {
      id: 'rotkohl', title: 'Der Rotkohl-Test', labs: ['Pflanzen', 'Mischen'], picture: '🥬', kind: 'alle',
      task: 'Rotkohl ist eine <b>Pflanze</b>. Sein Saft wird <b>rot</b>, wenn etwas <b>sauer</b> ist. Was färbt ihn rot? Tippe alles an.',
      hint: '<b>Sauer</b> schmeckt zum Beispiel Zitrone. Wasser und Salz sind <b>neutral</b>, da bleibt der Saft violett.',
      win: '⭐ Geschafft! Zitronensaft und Essig sind Säuren. Der Rotkohlsaft zeigt sie mit Rot an.',
      tiles: [
        T('🍋', 'Zitronensaft', { ok: true }),
        T('🧴', 'Essig', { ok: true }),
        T('💧', 'Wasser', { no: 'Wasser ist neutral. Der Saft bleibt violett.' }),
        T('🧂', 'Salzwasser', { no: 'Salzwasser ist neutral. Der Saft bleibt violett.' }),
      ],
    },
    {
      id: 'taucher', title: 'Hören unter Wasser', labs: ['Schall', 'Schwimmen'], picture: '🏊', kind: 'wahl',
      task: 'Du tauchst im Schwimmbad unter. Am Beckenrand <b>klatscht</b> jemand. Hörst du es?',
      hint: 'Schall läuft durch Luft, aber auch durch <b>Wasser</b>. Dabei klingt er anders.',
      win: '⭐ Geschafft! Schall läuft auch durch Wasser. Du hörst das Klatschen, aber es klingt dumpf.',
      tiles: [
        T('👂', 'Ja, aber es klingt dumpf', { ok: true }),
        T('🔇', 'Nein, Wasser schluckt jeden Ton', { no: 'Doch, Wasser leitet Schall sogar gut. Walgesänge hört man sehr weit.' }),
        T('📢', 'Ja, und viel lauter als an Land', { no: 'So laut wird es nicht. Das Klatschen klingt eher gedämpft.' }),
      ],
    },
    {
      id: 'blatt', title: 'Das Blatt im roten Licht', labs: ['Licht', 'Pflanzen'], picture: '🍀', kind: 'wahl',
      task: 'Ein <b>grünes</b> Blatt wird nur mit <b>rotem</b> Licht angeleuchtet. Wie sieht es aus?',
      hint: 'Ein grünes Blatt wirft nur <b>grünes</b> Licht zurück. Rotes Licht <b>schluckt</b> es.',
      win: '⭐ Geschafft! Das Blatt schluckt das rote Licht und wirft kaum etwas zurück. Darum sieht es dunkel aus.',
      tiles: [
        T('⚫', 'Fast schwarz', { ok: true }),
        T('🟢', 'Hellgrün', { no: 'Grün könnte das Blatt nur zeigen, wenn grünes Licht da wäre. Im roten Licht fehlt es.' }),
        T('🔴', 'Leuchtend rot', { no: 'Das Blatt schluckt das rote Licht. Es wirft nicht viel zurück.' }),
      ],
    },
    {
      id: 'gewitter', title: 'Blitz und Donner', labs: ['Licht', 'Schall', 'Rechnen'], picture: '⛈️', kind: 'wahl',
      task: 'Du siehst einen <b>Blitz</b>. Nach <b>6 Sekunden</b> hörst du den <b>Donner</b>. Schall schafft etwa 1 Kilometer in 3 Sekunden. Wie weit weg ist das Gewitter?',
      hint: 'Das Licht ist fast sofort da. Rechne: Wie oft passen <b>3 Sekunden</b> in <b>6 Sekunden</b>?',
      win: '⭐ Geschafft! 6 Sekunden sind zweimal 3 Sekunden. Das Gewitter ist etwa 2 Kilometer entfernt.',
      tiles: [
        T('1️⃣', 'Etwa 1 Kilometer', { no: 'Für 1 Kilometer braucht der Schall nur 3 Sekunden. Du hast aber länger gewartet.' }),
        T('2️⃣', 'Etwa 2 Kilometer', { ok: true }),
        T('6️⃣', 'Etwa 6 Kilometer', { no: 'Das wären 18 Sekunden. So lange hast du nicht gewartet.' }),
      ],
    },
    {
      id: 'elektromagnet', title: 'Der starke Elektromagnet', labs: ['Strom', 'Magnet'], picture: '🔩', kind: 'alle',
      task: 'Du wickelst <b>Draht</b> um einen Eisennagel und schließt eine Batterie an. Der Nagel wird zum <b>Elektromagneten</b>. Was macht ihn <b>stärker</b>? Tippe alles an.',
      hint: 'Mehr Windungen und mehr Strom machen das Magnetfeld stärker.',
      win: '⭐ Geschafft! Mehr Windungen und mehr Strom machen einen Elektromagneten stärker.',
      tiles: [
        T('🌀', 'Mehr Windungen um den Nagel', { ok: true }),
        T('🔋', 'Noch eine Batterie dazu', { ok: true }),
        T('✂️', 'Den Draht abwickeln', { no: 'Ohne Windungen ist das Magnetfeld sehr schwach.' }),
        T('🪵', 'Den Eisennagel durch Holz ersetzen', { no: 'Holz verstärkt das Magnetfeld nicht. Eisen schon.' }),
      ],
    },
    {
      id: 'stab', title: 'Der geknickte Stab', labs: ['Licht', 'Schwimmen'], picture: '🥤', kind: 'wahl',
      task: 'Du hältst einen Stab schräg in ein Glas Wasser. Er sieht <b>geknickt</b> aus. Woran liegt das?',
      hint: 'Im Lichtlabor knickt das Licht im <b>Prisma</b> ab, wenn es von Luft in Glas geht.',
      win: '⭐ Geschafft! Das Licht ändert an der Wasseroberfläche seine Richtung. Das nennt man Brechung.',
      tiles: [
        T('🔆', 'Das Licht knickt an der Wasseroberfläche ab', { ok: true }),
        T('🍬', 'Der Stab wird im Wasser weich', { no: 'Der Stab bleibt hart. Nur dein Auge wird ausgetrickst.' }),
        T('📏', 'Das Wasser macht den Stab kürzer', { no: 'Der Stab wird nicht kürzer. Er sieht nur anders aus.' }),
      ],
    },
    {
      id: 'mondholz', title: 'Holz auf dem Mond', labs: ['Schwerkraft', 'Schwimmen'], picture: '🌙', kind: 'wahl',
      task: 'Auf dem <b>Mond</b> ist die Schwerkraft viel kleiner. Ein Astronaut legt ein <b>Stück Holz</b> in ein Wasserbecken. Was passiert?',
      hint: 'Holz schwimmt, weil es <b>leichter</b> als Wasser ist. Auf dem Mond wird beides leichter, Holz und Wasser.',
      win: '⭐ Geschafft! Holz und Wasser werden auf dem Mond gleich viel leichter. Darum schwimmt das Holz wie auf der Erde.',
      tiles: [
        T('🪵', 'Es schwimmt, genau wie auf der Erde', { ok: true }),
        T('⬇️', 'Es sinkt, weil ihm das Gewicht fehlt', { no: 'Das Wasser ist dort auch leichter. Am Verhältnis ändert sich nichts.' }),
        T('🚀', 'Es fliegt aus dem Becken', { no: 'Auch auf dem Mond bleibt das Holz im Becken. Nur alles fällt langsamer.' }),
      ],
    },
    {
      id: 'lautsprecher', title: 'Der Lautsprecher', labs: ['Strom', 'Magnet', 'Schall'], picture: '🔊', kind: 'reihe',
      task: 'Wie macht ein <b>Lautsprecher</b> einen Ton? Tippe die Karten in der richtigen <b>Reihenfolge</b> an.',
      hint: 'Zuerst fließt Strom durch die Spule. Zuletzt kommt der Ton bei deinem <b>Ohr</b> an.',
      win: '⭐ Geschafft! Der Strom macht die Spule zum Magneten. Sie zieht und schiebt die Membran. Die Luft schwingt weiter bis zu deinem Ohr.',
      tiles: [
        T('👂', 'Die Luft schwingt bis zu deinem Ohr', { pos: 4 }),
        T('🧲', 'Die Spule wird zum Elektromagneten', { pos: 2 }),
        T('⚡', 'Strom fließt durch die Spule', { pos: 1 }),
        T('📢', 'Die Membran zittert hin und her', { pos: 3 }),
      ],
    },
  ];

  const fresh = () => ({ sel: [], seq: [], bad: null });

  /* Eine Karte antippen. Gibt true zurück, wenn sich etwas geändert hat. */
  function tap(def, st, i) {
    st.bad = null;
    if (def.kind === 'reihe') {
      if (st.seq.includes(i)) return false;
      if (def.tiles[i].pos === st.seq.length + 1) st.seq.push(i); else st.bad = i;
      return true;
    }
    const at = st.sel.indexOf(i);
    if (def.kind === 'wahl') st.sel = at < 0 ? [i] : [];
    else if (at < 0) st.sel.push(i); else st.sel.splice(at, 1);
    return true;
  }

  /* Stand der Stufe: { done, status } */
  function judge(def, st) {
    const tiles = def.tiles;
    if (def.kind === 'reihe') {
      if (st.seq.length === tiles.length) return { done: true };
      return { done: false, status: st.bad !== null ? AGAIN : st.seq.length ? STEP : '' };
    }
    const wrong = st.sel.find((i) => !tiles[i].ok);
    if (wrong !== undefined) return { done: false, status: tiles[wrong].no };
    const need = tiles.filter((t) => t.ok).length;
    if (st.sel.length === need) return { done: true };
    return { done: false, status: st.sel.length ? MORE : '' };
  }

  /* Musterlösung: Liste der Karten, die der Reihe nach angetippt werden */
  function solution(def) {
    const idx = def.tiles.map((t, i) => i);
    if (def.kind === 'reihe') return idx.sort((a, b) => def.tiles[a].pos - def.tiles[b].pos);
    return idx.filter((i) => def.tiles[i].ok);
  }

  WW.knobel = { LEVELS, MORE, STEP, AGAIN, fresh, tap, judge, solution };
})(window.WW);
