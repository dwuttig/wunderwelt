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
     der oben auf der Flüssigkeit steht und über den Glasrand quellen kann.
   Dazu kommen spektakuläre Reaktionen, die es nur am Bildschirm gibt (kein Rezept zum Nachmachen):
   - Kaliumpermanganat + Glycerin (trocken!) zünden von allein, Schwefel und Magnesium brennen mit
     der Zündflamme, Natrium reagiert mit Wasser zu Lauge, Cola + Minzbonbons ergeben eine Fontäne,
     Wasserstoffperoxid + Hefe + Seife ergeben „Elefantenzahnpasta“.
   - Solche Reaktionen laufen als „Show“ (g.show), die das Bild abspielt; danach räumt
     finish(g) auf (verbrauchte Stoffe weg, Reste wie Braunstein oder Lauge bleiben). */
(function (WW) {
  'use strict';

  const CAP = 8;       /* so viele Portionen Flüssigkeit passen ins Glas */
  const POWDER = 4;    /* so viele Portionen Pulver je Sorte */
  const SOLVE_NATRON = 0.6;  /* gelöstes Natron je Portion Flüssigkeit */
  const SOLVE_SALT = 1.2;    /* gelöstes Salz je Portion Flüssigkeit */
  const BASE = 1.2;    /* Stärke einer Portion Natron als Base */
  const FOAM_MAX = 5;  /* so viele Portionen hoch wird der Schaum höchstens */
  const LAUGE = 1.8;   /* Stärke einer Portion Lauge (aus Natrium und Wasser) */
  const SOLVE_KM = 1;  /* gelöstes Kaliumpermanganat je Portion Wasser */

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
    /* Spektakuläres (nur am Bildschirm) */
    flamme: { title: 'Zündflamme', group: 'Feuer und Funken', kind: 'tool', color: [255, 150, 40] },
    kmno4: { title: 'Kaliumpermanganat', group: 'Feuer und Funken', kind: 'powder', color: [96, 20, 120] },
    glycerin: { title: 'Glycerin', group: 'Feuer und Funken', kind: 'fluid', color: [226, 236, 214], tint: 0.06 },
    schwefel: { title: 'Schwefel', group: 'Feuer und Funken', kind: 'powder', color: [244, 222, 40] },
    magnesium: { title: 'Magnesium', group: 'Feuer und Funken', kind: 'powder', color: [196, 202, 214] },
    natrium: { title: 'Natrium', group: 'Wilde Stoffe', kind: 'powder', color: [200, 206, 216] },
    cola: { title: 'Cola', group: 'Wilde Stoffe', kind: 'fluid', color: [74, 38, 22], tint: 1, acid: 0.6 },
    mentos: { title: 'Minzbonbons', group: 'Wilde Stoffe', kind: 'powder', color: [246, 246, 250] },
    peroxid: { title: 'Wasserstoffperoxid', group: 'Wilde Stoffe', kind: 'fluid', color: [206, 232, 246], tint: 0.05 },
    hefe: { title: 'Hefe', group: 'Wilde Stoffe', kind: 'powder', color: [226, 202, 152] },
    /* Reste nach einer Reaktion: nicht im Inventar */
    braunstein: { title: 'Braunstein', kind: 'rest', color: [92, 62, 42], hidden: true },
    mgo: { title: 'Magnesiumoxid', kind: 'rest', color: [244, 244, 238], hidden: true },
    lauge: { title: 'Lauge', kind: 'rest', color: [200, 230, 250], hidden: true },
  };
  const SOLID = (id) => SUBS[id].kind === 'powder' || SUBS[id].kind === 'rest';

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
  const liquids = (g) => Object.entries(g.cont).reduce((s, [id, n]) => s + (SUBS[id].kind === 'fluid' || SUBS[id].kind === 'oil' ? n : 0), 0);

  /* Passt noch eine Portion hinein? */
  function canAdd(g, id) {
    const s = SUBS[id];
    if (g.show) return false;  /* während einer Reaktion wartet das Glas */
    if (s.kind === 'tool') return true;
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
    /* wässrig = Flüssigkeit ohne Glycerin (darin lösen sich Stoffe, damit reagiert Natrium) */
    const wet = V - count(g, 'glycerin');
    /* Lauge (aus Natrium und Wasser) macht Säure unschädlich, ohne zu sprudeln */
    const lauge = count(g, 'lauge');
    const laugeBase = V > 0 ? lauge * LAUGE : 0;
    const rLauge = Math.min(acid, laugeBase);
    const laugeLeft = laugeBase - rLauge;
    acid -= rLauge;
    /* Natron reagiert mit Säure, aber nur, wenn Flüssigkeit da ist */
    const baseAll = V > 0 ? natron * BASE : 0;
    const reacted = Math.min(acid, baseAll);
    const acidLeft = acid - reacted;
    const natronLeft = V > 0 ? (baseAll - reacted) / BASE : natron;
    const natronSolved = Math.min(natronLeft, V * SOLVE_NATRON);
    const baseLeft = natronSolved * BASE + laugeLeft;
    const strong = baseLeft > 0 ? laugeLeft / baseLeft : 0;
    const saltSolved = Math.min(salz, V * SOLVE_SALT);
    const km = count(g, 'kmno4'), kmSolved = wet > 0 ? Math.min(km, wet * SOLVE_KM) : 0;
    /* Hefe zerlegt Wasserstoffperoxid in Wasser und Sauerstoff */
    const gasO2 = V > 0 && count(g, 'hefe') > 0 ? count(g, 'peroxid') : 0;

    let ph = null;
    if (V > 0) {
      const net = acidLeft - baseLeft, conc = Math.abs(net) / V;
      if (Math.abs(net) < 0.02) ph = 7;
      else if (net > 0) ph = Math.max(2.4, 7 - 4.6 * Math.min(1, Math.sqrt(conc * 1.6)));
      else ph = 7 + (1.4 + 0.6 * strong) * Math.min(1, Math.sqrt(conc * 4));
    }
    const kohl = count(g, 'kohl');
    /* Schaum: Gas aus der Reaktion, von der Seife eingefangen (zwei Portionen Seife reichen für den meisten Schaum) */
    const soap = V > 0 ? count(g, 'seife') : 0;
    const foam = Math.min(FOAM_MAX, (reacted + gasO2) * 1.4 * Math.min(soap, 2));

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
      if (kmSolved > 0) {
        const w = kmSolved * 1.5;
        wsum += w; tint += kmSolved * 1.2;
        [140, 10, 160].forEach((c, k) => { sum[k] += c * w; });
      }
      color = sum.map((v) => v / wsum);
      alpha = Math.min(0.9, 0.3 + 1.1 * tint / V);
    }
    return {
      V, wet, oil, acid, reacted, acidLeft, ph, kohl, natron, salz, color, alpha, soap, foam,
      baseLeft, natronSolved, saltSolved, laugeLeft, gasO2, gas: reacted + gasO2, kmSolved, sedKm: km - kmSolved,
      sedNatron: Math.max(0, natronLeft - natronSolved),
      sedSalz: Math.max(0, salz - saltSolved),
      kind: ph === null ? null : ph < 6.5 ? 'sauer' : ph > 7.5 ? 'base' : 'neutral',
    };
  }

  /* Eine Portion einfüllen. Gibt zurück, wie viel dabei neu reagiert hat (sprudelt), oder null wenn es nicht passt. */
  function add(g, id) {
    if (!canAdd(g, id)) return null;
    g.hint = null;
    if (id === 'flamme') { torch(g); return 0; }
    const before = analyse(g).gas;
    g.cont[id] = count(g, id) + 1;
    trigger(g);
    return analyse(g).gas - before;
  }

  /* ---------- Spektakuläre Reaktionen ---------- */
  const SHOWS = { permanganat: 7, schwefel: 5, magnesium: 3.5, natrium: 5, fontaene: 4 };
  function startShow(g, kind, power) {
    g.show = { kind, dur: SHOWS[kind], t: 0, power: Math.max(1, power) };
    g.seen = g.seen || [];
    if (!g.seen.includes(kind)) g.seen.push(kind);
  }
  /* Läuft nach jedem Einfüllen: Zündet etwas von allein? */
  function trigger(g) {
    if (g.show) return;
    const a = analyse(g);
    if (count(g, 'kmno4') && count(g, 'glycerin') && a.wet <= 0) startShow(g, 'permanganat', Math.min(count(g, 'kmno4'), count(g, 'glycerin')));
    else if (count(g, 'natrium') && a.wet > 0) startShow(g, 'natrium', count(g, 'natrium'));
    else if (count(g, 'cola') && count(g, 'mentos')) startShow(g, 'fontaene', Math.min(count(g, 'cola'), count(g, 'mentos') + 1));
  }
  /* Die Zündflamme: Brennt etwas im Glas? */
  function torch(g) {
    const V = liquids(g), total = Object.values(g.cont).reduce((s, n) => s + n, 0);
    if (!total) g.hint = 'flammeLeer';
    else if (count(g, 'schwefel') && !V) startShow(g, 'schwefel', count(g, 'schwefel'));
    else if (count(g, 'magnesium') && !V) startShow(g, 'magnesium', count(g, 'magnesium'));
    else if (count(g, 'schwefel') || count(g, 'magnesium')) g.hint = 'brenntNass';
    else g.hint = 'flammeNichts';
  }
  /* Reaktion ist vorbei: Verbrauchtes verschwindet, Neues bleibt liegen */
  function finish(g) {
    const kind = g.show && g.show.kind;
    g.show = null;
    const n = (id) => count(g, id);
    const put = (id, v) => { if (v > 0) g.cont[id] = Math.min(POWDER, n(id) + v); };
    if (kind === 'permanganat') { const k = n('kmno4'); delete g.cont.kmno4; delete g.cont.glycerin; put('braunstein', k); }
    else if (kind === 'schwefel') delete g.cont.schwefel;
    else if (kind === 'magnesium') { const m = n('magnesium'); delete g.cont.magnesium; put('mgo', m); }
    else if (kind === 'natrium') { const m = n('natrium'); delete g.cont.natrium; put('lauge', m); }
    else if (kind === 'fontaene') { delete g.cont.mentos; g.cont.cola = Math.max(0, n('cola') - 3); if (!g.cont.cola) delete g.cont.cola; }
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
    showPermanganat: 'Das Pulver und das Glycerin reagieren miteinander. Es wird heiß, es raucht, und dann entsteht von allein eine <b>Flamme</b> mit lila Rauch. <b>Nicht nachmachen!</b>',
    showSchwefel: '<b>Schwefel</b> brennt mit einer schwach leuchtenden <b>blauen Flamme</b>. Dabei entsteht ein stechender Rauch, das Gas Schwefeldioxid. <b>Nicht nachmachen!</b>',
    showMagnesium: '<b>Magnesium</b> verbrennt mit grellweißem Licht. Es ist so hell, dass man nicht hineinschauen darf. <b>Nicht nachmachen!</b>',
    showNatrium: 'Das Metall <b>Natrium</b> flitzt zischend über das Wasser und brennt gelb. Dabei entsteht das Gas Wasserstoff. <b>Nicht nachmachen!</b>',
    showFontaene: 'Eine <b>Fontäne</b>! An den rauen Bonbons sammelt sich das Gas der Cola blitzschnell und schiebt die Cola nach oben. Es ist nur Gas, aber es spritzt ordentlich.',
    restBraun: 'Übrig bleibt ein braunes Pulver, der <b>Braunstein</b>. Aus den Stoffen sind neue Stoffe entstanden.',
    restWeiss: 'Übrig bleibt ein weißes Pulver, das <b>Magnesiumoxid</b>. Es ist ein ganz neuer Stoff.',
    laugeRest: 'Aus dem Natrium und dem Wasser ist eine <b>Lauge</b> entstanden, eine starke Base. Sie ätzt. Mit Rotkohlsaft wird sie blau.',
    laugeNeutral: 'Die Säure hat die <b>Lauge</b> unschädlich gemacht. Das Gemisch ist nun neutral.',
    kmLoest: 'Das Kaliumpermanganat löst sich im Wasser und färbt es kräftig <b>violett</b>. Schon ein winziges Körnchen reicht dafür.',
    kmNass: 'Mit Wasser im Glas zündet es nicht. Das Wasser nimmt die Wärme auf. Zum Zünden müssen die Stoffe trocken sein.',
    brenntNass: 'Im nassen Glas lässt sich das Pulver nicht anzünden. Es muss trocken sein.',
    flammeNichts: 'Die Flamme brennt kurz. Mit diesem Inhalt passiert nichts Besonderes.',
    flammeLeer: 'Im leeren Glas gibt es nichts zu zünden. Gib erst etwas hinein!',
    natriumTrocken: 'Ohne Wasser bleibt das Natrium ruhig. Ein Tropfen Wasser würde es sofort wecken.',
    natriumOel: 'Im Öl bleibt das Natrium ruhig, denn das Öl hält das Wasser fern. Darum bewahrt man Natrium in Öl auf.',
    sauerstoff: 'Es sprudelt! Die Hefe zerlegt das Wasserstoffperoxid in Wasser und <b>Sauerstoff</b>. Der Sauerstoff steigt als Gas auf.',
    zahnpasta: 'Ein Schaumberg! Die Seife fängt den Sauerstoff ein und schiebt ihn als Schaum heraus. Man nennt es „Elefantenzahnpasta“. <b>Nicht nachmachen!</b>',
    ohneAnzeiger: 'Ist es sauer oder eine Base? Mit <b>Rotkohlsaft</b> kannst du es herausfinden.',
  };

  /* Zusammenfassung als Liste von MSG-Schlüsseln, höchstens vier */
  function describe(g, fizzing) {
    const a = analyse(g), out = [];
    const total = Object.values(g.cont).reduce((s, n) => s + n, 0);
    if (g.hint) out.push(g.hint);
    if (!total) return out.length ? out : ['leer'];
    if (g.show) out.push('show' + g.show.kind[0].toUpperCase() + g.show.kind.slice(1));
    if (count(g, 'braunstein')) out.push('restBraun');
    if (count(g, 'mgo')) out.push('restWeiss');
    if (count(g, 'lauge') && a.V > 0) out.push(a.laugeLeft > 0.02 ? 'laugeRest' : 'laugeNeutral');
    if (count(g, 'kmno4') && count(g, 'glycerin') && a.wet > 0 && !g.show) out.push('kmNass');
    else if (a.kmSolved > 0) out.push('kmLoest');
    if (count(g, 'natrium') && !g.show) out.push(a.oil ? 'natriumOel' : 'natriumTrocken');
    if (a.gasO2 > 0.01 && !(a.foam > 0.05)) out.push('sauerstoff');
    if (out.length >= 3) return out.slice(0, 4);
    if ((fizzing || a.reacted > 0.01) && !(a.foam > 0.05) && !(a.gasO2 > 0.01)) out.push('sprudelt');
    if (a.foam > 0.05) out.push(a.gasO2 > 0.01 ? 'zahnpasta' : a.V + a.foam > CAP ? 'schaumRand' : 'schaum');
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

  WW.mixing = { CAP, FOAM_MAX, POWDER, SUBS, SOLID, SCALE, PH_MIN, PH_MAX, MSG, SHOWS, indicator, canAdd, analyse, add, finish, describe };
})(window.WW);
