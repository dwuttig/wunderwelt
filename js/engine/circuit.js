/* Wunderwelt – Rechnung für das Stromlabor: Wo kann Strom im Kreis fließen?
   Jedes Teil sitzt auf einem Gitterfeld { kind, col, row, rot, on } und hat
   genau zwei Anschlüsse. Richtungen: 0 = rechts, 1 = unten, 2 = links, 3 = oben.
   Zwei Teile sind verbunden, wenn sich ihre Anschlüsse an der Kante berühren. */
(function (WW) {
  'use strict';

  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  /* shape: 'gerade' (Anschlüsse gegenüber) oder 'ecke' (rechts und unten, dann gedreht).
     leitet: Strom kommt durch (Schalter: nur wenn an). */
  const KINDS = {
    batterie: { title: 'Batterie', group: 'Strom', shape: 'gerade', source: true },
    lampe: { title: 'Lampe', group: 'Strom', shape: 'gerade', load: true },
    schalter: { title: 'Schalter', group: 'Strom', shape: 'gerade', switch: true },
    kabel: { title: 'Kabel', group: 'Kabel', shape: 'gerade' },
    ecke: { title: 'Kabel-Ecke', group: 'Kabel', shape: 'ecke' },
    klammer: { title: 'Büroklammer', group: 'Zum Testen', shape: 'gerade' },
    gummi: { title: 'Radiergummi', group: 'Zum Testen', shape: 'gerade', blocks: true },
  };

  const terms = (p) => {
    const r = ((p.rot || 0) % 4 + 4) % 4;
    return KINDS[p.kind].shape === 'ecke' ? [r, (r + 1) % 4] : [r, (r + 2) % 4];
  };
  const conducts = (p) => !KINDS[p.kind].blocks && !(KINDS[p.kind].switch && !p.on);

  /* Ergebnis: Liste der Kreise, die an einer Batterie hängen.
     state: 'fliesst' | 'gesperrt' (Schalter offen, Gummi) | 'gegeneinander' | 'offen' */
  function analyze(parts) {
    const at = new Map(parts.map((p) => [p.col + ',' + p.row, p]));
    const done = new Set();
    const loops = [];
    for (const b of parts) {
      if (!KINDS[b.kind].source || done.has(b)) continue;
      const plus = ((b.rot || 0) % 4 + 4) % 4, minus = (plus + 2) % 4;
      const path = [{ part: b, entry: minus, exit: plus }];
      const seen = new Set([b]);
      let d = plus, cur = b, closed = false;
      for (;;) {
        const n = at.get((cur.col + DX[d]) + ',' + (cur.row + DY[d]));
        const e = (d + 2) % 4;
        if (!n || !terms(n).includes(e)) break;
        if (n === b) { closed = e === minus; break; }
        if (seen.has(n)) break;
        seen.add(n);
        const t = terms(n), exit = t[0] === e ? t[1] : t[0];
        path.push({ part: n, entry: e, exit });
        cur = n; d = exit;
      }
      path.forEach((s) => KINDS[s.part.kind].source && done.add(s.part));
      const parts2 = path.map((s) => s.part);
      const lamps = parts2.filter((p) => KINDS[p.kind].load);
      const blockers = parts2.filter((p) => !conducts(p));
      /* Batterien in Laufrichtung zählen +1, dagegen −1 */
      const net = path.reduce((s, st) => s + (KINDS[st.part.kind].source ? (st.entry === (((st.part.rot || 0) % 4 + 6) % 4) ? 1 : -1) : 0), 0);
      let state = 'offen';
      if (closed) state = blockers.length ? 'gesperrt' : net === 0 ? 'gegeneinander' : 'fliesst';
      const strength = Math.abs(net);
      loops.push({
        state, path, lamps, blockers, strength, reversed: net < 0,
        brightness: state === 'fliesst' && lamps.length ? Math.min(1.5, strength / lamps.length) : 0,
      });
    }
    /* Teile im fließenden Kreis und Helligkeit der Lampen */
    const live = new Map();
    for (const l of loops) if (l.state === 'fliesst') for (const s of l.path) live.set(s.part, KINDS[s.part.kind].load ? l.brightness : 1);
    return { loops, live };
  }

  /* Der wichtigste Kreis für die Erklärung: fließend vor gesperrt vor offen */
  const ORDER = ['fliesst', 'gegeneinander', 'gesperrt', 'offen'];
  const main = (res) => [...res.loops].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state))[0] || null;

  WW.circuit = { KINDS, DX, DY, terms, conducts, analyze, main };
})(window.WW);
