/* Wunderwelt – Rechnung für das Mischlabor: Was passiert, wenn man Haushaltsstoffe mischt?
   Ein Glas ist { cont: { stoffId: Portionen } }. Alles ist harmlos (Küche und Bad), aber
   nur ein Modell: Zahlen sind vereinfacht, damit Kinder die Regeln entdecken können.
   - Flüssigkeiten ohne Öl bilden zusammen eine Schicht (die „wässrige“ Schicht).
   - Öl mischt sich nicht und schwimmt oben.
   - Natron (Base) und Säure (Essig, Zitrone, ein wenig im Saft) neutralisieren sich
     und sprudeln dabei (Kohlenstoffdioxid).
   - Rotkohlsaft färbt sich je nach pH-Wert: sauer rot, neutral violett, Base blau.
   - Salz löst sich bis zu einer Grenze und liegt sonst am Boden.
   - Seife (Spülmittel) fängt das entstehende Gas in winzigen Blasen ein: Es gibt Schaum,
     der oben auf der Flüssigkeit steht und über den Glasrand quellen kann. */
(function (WW) {
  'use strict';

  const CAP = 8;       /* so viele Portionen Flüssigkeit passen ins Glas */
  const POWDER = 4;    /* so viele Portionen Pulver je Sorte */
  const SOLVE_NATRON = 0.6;  /* gelöstes Natron je Portion Flüssigkeit */
  const SOLVE_SALT = 1.2;    /* gelöstes Salz je Portion Flüssigkeit */
  const BASE = 1.2;    /* Stärke einer Portion Natron als Base */
  const FOAM_MAX = 5;  /* so viele Portionen hoch wird der Schaum höchstens */

  /* acid: Säure je Portion; tint: wie stark der Stoff färbt; color: seine Farbe (rgb) */
  const SUBS = {
    wasser: { title: 'Wasser', group: 'Flüssigkeiten', kind: 'fluid', color: [96, 184, 240], tint: 0 },
    saft: { title: 'Himbeersaft', group: 'Flüssigkeiten', kind: 'fluid', color: [214, 36, 64], tint: 1, acid: 0.5 },
    essig: { title: 'Essig', group: 'Flüssigkeiten', kind: 'fluid', color: [238, 222, 160], tint: 0.15, acid: 1 },
    zitrone: { title: 'Zitronensaft', group: 'Flüssigkeiten', kind: 'fluid', color: [242, 226, 96], tint: 0.4, acid: 1.4 },
    seife: { title: 'Seife', group: 'Flüssigkeiten', kind: 'fluid', color: [150, 226, 176], tint: 0.25 },
    oel: { title: 'Öl', group: 'Flüssigkeiten', kind: 'oil', color: [236, 190, 40], tint: 1 },
    natron: { title: 'Natron', group: 'Pulver', kind: 'powder', color: [244, 244, 240] },
    salz: { title: 'Salz', group: 'Pulver', kind: 'powder', color: [250, 250, 255] },
    kohl: { title: 'Rotkohlsaft', group: 'Farb-Anzeiger', kind: 'fluid', color: [140, 60, 170], tint: 1, indicator: true },
  };

  /* Farbskala des Rotkohlsafts: pH → Farbe */
  const SCALE = [
    [2, [232, 28, 52]], [3, [240, 52, 84]], [4, [226, 72, 150]], [5, [196, 72, 190]],
    [6, [158, 80, 204]], [7, [124, 88, 214]], [8, [66, 116, 226]], [9, [44, 168, 204]],
  ];
  const PH_MIN = SCALE[0][0], PH_MAX = SCALE[SCALE.length - 1][0];

  function indicator(ph) {
    const p = Math.min(PH_MAX, Math.max(PH_MIN, ph));
    for (let i = 1; i < SCALE.length; i++) {
      if (p <= SCALE[i][0]) {
        const [a, ca] = SCALE[i - 1], [b, cb] = SCALE[i], f = (p - a) / (b - a);
        return ca.map((v, k) => v + (cb[k] - v) * f);
      }
    }
    return SCALE[SCALE.length - 1][1].slice();
  }

  const count = (g, id) => g.cont[id] || 0;
  const liquids = (g) => Object.entries(g.cont).reduce((s, [id, n]) => s + (SUBS[id].kind === 'powder' ? 0 : n), 0);

  /* Passt noch eine Portion hinein? */
  function canAdd(g, id) {
    const s = SUBS[id];
    return s.kind === 'powder' ? count(g, id) < POWDER : liquids(g) < CAP;
  }

  /* Alles, was man vom Glas wissen will */
  function analyse(g) {
    const oil = count(g, 'oel');
    let V = 0, acid = 0;
    for (const [id, n] of Object.entries(g.cont)) {
      if (SUBS[id].kind !== 'fluid') continue;
      V += n; acid += n * (SUBS[id].acid || 0);
    }
    const natron = count(g, 'natron'), salz = count(g, 'salz');
    /* Natron reagiert mit Säure, aber nur, wenn Flüssigkeit da ist */
    const baseAll = V > 0 ? natron * BASE : 0;
    const reacted = Math.min(acid, baseAll);
    const acidLeft = acid - reacted;
    const natronLeft = V > 0 ? (baseAll - reacted) / BASE : natron;
    const natronSolved = Math.min(natronLeft, V * SOLVE_NATRON);
    const baseLeft = natronSolved * BASE;
    const saltSolved = Math.min(salz, V * SOLVE_SALT);

    let ph = null;
    if (V > 0) {
      const net = acidLeft - baseLeft, conc = Math.abs(net) / V;
      if (Math.abs(net) < 0.02) ph = 7;
      else if (net > 0) ph = Math.max(2.4, 7 - 4.6 * Math.min(1, Math.sqrt(conc * 1.6)));
      else ph = 7 + 1.4 * Math.min(1, Math.sqrt(conc * 4));
    }
    const kohl = count(g, 'kohl');
    /* Schaum: Gas aus der Reaktion, von der Seife eingefangen (zwei Portionen Seife reichen für den meisten Schaum) */
    const soap = V > 0 ? count(g, 'seife') : 0;
    const foam = Math.min(FOAM_MAX, reacted * 1.4 * Math.min(soap, 2));

    /* Farbe der Flüssigkeit: Mittel der färbenden Stoffe; der Anzeiger zeigt die pH-Farbe */
    let color = [96, 184, 240], alpha = 0.3;
    if (V > 0) {
      let wsum = 0, sum = [0, 0, 0], tint = 0;
      for (const [id, n] of Object.entries(g.cont)) {
        const s = SUBS[id];
        if (s.kind !== 'fluid') continue;
        const c = s.indicator ? indicator(ph) : s.color, w = n * (s.tint + 0.04);
        wsum += w; tint += n * s.tint;
        for (let k = 0; k < 3; k++) sum[k] += c[k] * w;
      }
      color = sum.map((v) => v / wsum);
      alpha = Math.min(0.9, 0.3 + 1.1 * tint / V);
    }
    return {
      V, oil, acid, reacted, acidLeft, ph, kohl, natron, salz, color, alpha, soap, foam,
      baseLeft, natronSolved, saltSolved,
      sedNatron: Math.max(0, natronLeft - natronSolved),
      sedSalz: Math.max(0, salz - saltSolved),
      kind: ph === null ? null : ph < 6.5 ? 'sauer' : ph > 7.5 ? 'base' : 'neutral',
    };
  }

  /* Eine Portion einfüllen. Gibt zurück, wie viel dabei neu reagiert hat (sprudelt), oder null wenn es nicht passt. */
  function add(g, id) {
    if (!canAdd(g, id)) return null;
    const before = analyse(g).reacted;
    g.cont[id] = count(g, id) + 1;
    return analyse(g).reacted - before;
  }

  /* Sätze zum Zustand des Glases, alle fest vorformuliert (so kann man sie vorab vertonen) */
  const MSG = {
    leer: 'Das Glas ist leer. Zieh etwas aus dem Inventar hinein!',
    voll: 'Das Glas ist voll. Leere es aus, wenn du etwas Neues mischen willst.',
    pulverVoll: 'Von diesem Pulver ist schon genug im Glas.',
    sprudelt: 'Es sprudelt! Natron und Säure reagieren miteinander. Dabei entsteht das Gas <b>Kohlenstoffdioxid</b>.',
    saeureRest: 'Es ist noch Säure übrig. Das Gemisch ist <b>sauer</b>.',
    baseRest: 'Es ist noch Natron übrig. Das Gemisch ist eine schwache <b>Base</b>.',
    gleich: 'Säure und Natron haben sich genau ausgeglichen. Das Gemisch ist <b>neutral</b>.',
    natronBoden: 'Natron löst sich nur begrenzt. Der Rest liegt am Boden.',
    natronLoest: 'Das Natron hat sich in der Flüssigkeit <b>gelöst</b>.',
    natronTrocken: 'Ohne Flüssigkeit passiert mit dem Natron nichts. Es bleibt ein trockenes Pulver.',
    schaum: 'Es schäumt! Die <b>Seife</b> fängt das Gas in winzigen Blasen ein. So entsteht fester <b>Schaum</b>.',
    schaumRand: 'Der Schaum quillt über den Glasrand!',
    seifeRuhig: 'Die <b>Seife</b> mischt sich mit der Flüssigkeit. Schaum gibt es erst, wenn Gasblasen entstehen, zum Beispiel aus Natron und Säure.',
    salzLoest: 'Das Salz hat sich <b>gelöst</b>. Du siehst es nicht mehr, aber es ist noch da.',
    salzBoden: 'So viel Salz löst sich nicht mehr. Der Rest liegt am Boden.',
    salzTrocken: 'Salz löst sich nicht in Öl. Es sinkt nach unten.',
    oel: 'Das <b>Öl</b> schwimmt oben. Es ist leichter als Wasser und mischt sich nicht damit.',
    ruehren: 'Beim Umrühren verteilt sich das Öl in winzigen Tröpfchen. Lass das Glas stehen: Dann sammelt sich das Öl wieder oben.',
    saurer: 'Der Rotkohlsaft zeigt es: Hier ist eine <b>Säure</b> im Glas. Er wird rot bis rosa.',
    neutraler: 'Der Rotkohlsaft zeigt es: Das Gemisch ist <b>neutral</b>. Er bleibt violett.',
    basischer: 'Der Rotkohlsaft zeigt es: Hier ist eine <b>Base</b> im Glas. Er wird blau.',
    saftfarbe: 'Der Saft färbt mit. Darum siehst du die Farbe des Rotkohlsafts nicht so gut.',
    ohneAnzeiger: 'Ist es sauer oder eine Base? Mit <b>Rotkohlsaft</b> kannst du es herausfinden.',
  };

  /* Zusammenfassung als Liste von MSG-Schlüsseln, höchstens vier */
  function describe(g, fizzing) {
    const a = analyse(g), out = [];
    const total = Object.values(g.cont).reduce((s, n) => s + n, 0);
    if (!total) return ['leer'];
    if ((fizzing || a.reacted > 0.01) && !(a.foam > 0.05)) out.push('sprudelt');
    if (a.foam > 0.05) out.push(a.V + a.foam > CAP ? 'schaumRand' : 'schaum');
    else if (a.soap && out.length < 2) out.push('seifeRuhig');
    if (a.reacted > 0.01 || (a.natron && a.V > 0 && a.acid > 0)) out.push(a.acidLeft > 0.02 ? 'saeureRest' : a.baseLeft > 0.02 ? 'baseRest' : 'gleich');
    else if (a.natron && !a.V) out.push('natronTrocken');
    else if (a.natron) out.push(a.sedNatron > 0.01 ? 'natronBoden' : 'natronLoest');
    if (a.reacted > 0.01 && a.sedNatron > 0.01) out.push('natronBoden');
    if (a.salz) out.push(a.saltSolved <= 0.01 ? 'salzTrocken' : a.sedSalz > 0.01 ? 'salzBoden' : 'salzLoest');
    if (a.oil && out.length < 3) out.push('oel');
    if (a.kohl) {
      out.push(a.kind === 'sauer' ? 'saurer' : a.kind === 'base' ? 'basischer' : 'neutraler');
      if (g.cont.saft) out.push('saftfarbe');
    } else if (a.V && (a.acid > 0 || a.natron) && out.length < 4) out.push('ohneAnzeiger');
    return out.slice(0, 4);
  }

  WW.mixing = { CAP, FOAM_MAX, POWDER, SUBS, SCALE, PH_MIN, PH_MAX, MSG, indicator, canAdd, analyse, add, describe };
})(window.WW);
