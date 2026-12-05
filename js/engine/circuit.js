/* Wunderwelt – Rechnung für das Stromlabor: Wo kann Strom im Kreis fließen?
   Jedes Teil { kind, x, y, rot, on } hat genau zwei Anschlusspunkte (0 und 1).
   Kabel { a: [Teil, Nr], b: [Teil, Nr] } verbinden je zwei Anschlusspunkte.
   Richtungen: 0 = rechts, 1 = unten, 2 = links, 3 = oben. Bei der Batterie
   ist Anschluss 0 der Minuspol und Anschluss 1 der Pluspol. */
(function (WW) {
  'use strict';

  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  /* Abstand der Anschlusspunkte von der Mitte des Teils */
  const REACH = 50;

  const KINDS = {
    batterie: { title: 'Batterie', group: 'Strom', source: true },
    lampe: { title: 'Lampe', group: 'Strom', load: true },
    schalter: { title: 'Schalter', group: 'Strom', switch: true },
    ventilator: { title: 'Ventilator', group: 'Strom', load: true, fan: true },
    spule: { title: 'Elektromagnet', group: 'Strom', load: true, magnet: true },
    klammer: { title: 'Büroklammer', group: 'Zum Testen' },
    gummi: { title: 'Radiergummi', group: 'Zum Testen', blocks: true },
    muenze: { title: 'Münze', group: 'Zum Testen' },
    holz: { title: 'Holzstück', group: 'Zum Testen', blocks: true },
  };

  /* Richtung, in die Anschluss i zeigt */
  const dir = (p, i) => (i === 0 ? ((p.rot || 0) + 2) % 4 : (p.rot || 0) % 4);
  /* Ort von Anschluss i (Bildpunkte der Werkbank) */
  const pos = (p, i) => [p.x + DX[dir(p, i)] * REACH, p.y + DY[dir(p, i)] * REACH];
  const conducts = (p) => !KINDS[p.kind].blocks && !(KINDS[p.kind].switch && !p.on);

  /* Ergebnis: Liste der Kreise, die an einer Batterie hängen.
     state: 'fliesst' | 'gesperrt' (Schalter aus, Gummi) | 'gegeneinander' | 'offen'
     path: { part, entry, exit, wire } je Teil; wire führt vom Ausgang zum nächsten Teil.
     poles: Elektromagnet → 1 (Nordpol bei Anschluss 1) oder −1 (Nordpol bei Anschluss 0). */
  function analyze(parts, wires) {
    const known = new Set(parts);
    const peer = new Map(parts.map((p) => [p, [null, null]]));
    for (const w of wires) {
      if (!known.has(w.a[0]) || !known.has(w.b[0])) continue;
      peer.get(w.a[0])[w.a[1]] = { part: w.b[0], idx: w.b[1], wire: w };
      peer.get(w.b[0])[w.b[1]] = { part: w.a[0], idx: w.a[1], wire: w };
    }
    const done = new Set();
    const loops = [];
    for (const b of parts) {
      if (!KINDS[b.kind].source || done.has(b)) continue;
      const path = [{ part: b, entry: 0, exit: 1, wire: null }];
      const seen = new Set([b]);
      let cur = b, out = 1, closed = false;
      for (;;) {
        const l = peer.get(cur)[out];
        if (!l) break;
        path[path.length - 1].wire = l.wire;
        if (l.part === b) { closed = l.idx === 0; break; }
        if (seen.has(l.part)) break;
        seen.add(l.part);
        path.push({ part: l.part, entry: l.idx, exit: 1 - l.idx, wire: null });
        cur = l.part; out = 1 - l.idx;
      }
      path.forEach((s) => KINDS[s.part.kind].source && done.add(s.part));
      const all = path.map((s) => s.part);
      const lamps = all.filter((p) => KINDS[p.kind].load);
      const blockers = all.filter((p) => !conducts(p));
      /* Batterien in Laufrichtung (Minus hinein, Plus hinaus) zählen +1, dagegen −1 */
      const net = path.reduce((s, st) => s + (KINDS[st.part.kind].source ? (st.entry === 0 ? 1 : -1) : 0), 0);
      let state = 'offen';
      if (closed) state = blockers.length ? 'gesperrt' : net === 0 ? 'gegeneinander' : 'fliesst';
      const strength = Math.abs(net);
      loops.push({
        state, path, lamps, blockers, strength, reversed: net < 0,
        brightness: state === 'fliesst' && lamps.length ? Math.min(1.5, strength / lamps.length) : 0,
      });
    }
    /* Teile und Kabel im fließenden Kreis; Lampen mit ihrer Helligkeit */
    const live = new Map(), liveWires = new Set(), poles = new Map();
    for (const l of loops) {
      if (l.state !== 'fliesst') continue;
      for (const s of l.path) {
        live.set(s.part, KINDS[s.part.kind].load ? l.brightness : 1);
        if (s.wire) liveWires.add(s.wire);
        /* Elektromagnet: Fließt der Strom von Anschluss 0 nach 1, liegt der Nordpol bei Anschluss 1 */
        if (KINDS[s.part.kind].magnet) poles.set(s.part, (s.entry === 0) !== l.reversed ? 1 : -1);
      }
    }
    return { loops, live, liveWires, poles };
  }

  /* Der wichtigste Kreis für die Erklärung: fließend vor gesperrt vor offen */
  const ORDER = ['fliesst', 'gegeneinander', 'gesperrt', 'offen'];
  const main = (res) => [...res.loops].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state))[0] || null;

  WW.circuit = { KINDS, DX, DY, REACH, dir, pos, conducts, analyze, main };
})(window.WW);
