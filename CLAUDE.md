# Wunderwelt

Lern-Web-App für ein 8-jähriges Kind. Alle sichtbaren Texte sind **Deutsch**.
Statische Seite ohne Build-Schritt und ohne externe Abhängigkeiten: `index.html`
muss per Doppelklick (file://) und offline funktionieren. Deshalb klassische
`<script>`-Dateien (keine ES-Module, kein `fetch`) und nichts aus dem Netz laden.

## Aufbau

- `js/engine/` – eigene WebGL2-Engine (Mathe, Formen, Zeichner mit Glühen, Bühne)
- `js/models/common.js` – wiederverwendbare 3D-Modelle und Farbwelt
- `js/catalog.js` – die Bereiche, `addTopic`, `addLesson`
- `js/app.js` – Seiten und Navigation (`#/bereich/thema/unterthema/schritt`)
- `topics/<bereich>/<thema>/` – `thema.js` plus eine Datei je Unterthema

Bereichs-IDs: `biologie`, `physik`, `chemie`, `mathematik`, `astronomie`, `erdkunde`, `sachkunde`.

## Neues Thema hinzufügen

1. Ordner `topics/<bereich>/<thema>/` mit `thema.js` (`WW.addTopic`) anlegen.
2. Je Unterthema eine Datei mit `WW.addLesson`. Vorlage:
   `topics/biologie/krankheiten/viren.js`.
3. Dateien in `index.html` eintragen, `thema.js` vor den Unterthemen.

Ein Schritt ist `{ title, text, fact, scene, view }`.

- `scene(scene)` baut das Bild mit `scene.add(node)` und
  `scene.label(text, node, offset)` und gibt `update(t)` zurück.
- `update` berechnet alles **nur aus `t`** (Sekunden) und läuft meist als
  Schleife (`const q = t % 10`), damit „Nochmal zeigen“ funktioniert.
- `view`: `{ radius, target, yaw, pitch }`. `radius` ist der halbe sichtbare
  Ausschnitt; die Kamera passt sich dem freien Platz an.
- Geometrie mit `WW.models.once(key, fn)` nur einmal erzeugen.
- Viele Kopien eines Virus: `virus({ simple: true })`.
- `scene.hud(node)` und `scene.hudLabel(...)` zeigen Einblendungen, die beim
  Drehen stehen bleiben (Thermometer).
- Zusatzfenster: `window: 'Überschrift'` im `addLesson`, dann in **jedem**
  Schritt `scene.window(node)` und `scene.caption(text)`. Beim Mond zeigt es
  immer den Blick von der Erde.
- Fertige Modelle in `WW.models`: u. a. `beam` (Lichtstrahl), `sun`, `moon`,
  `earth`, `water`, `virus`, `cell`.
- Nur von der Sonne beleuchten: `mat({ sun: richtung })`.
- Rechenschritte: `calc: [Zeilen]` (optional `written`) am Schritt, in der
  Szene `scene.calc(n)` passend zur Bewegung. Rechenszenen laufen einmal ab
  und bleiben stehen (kein `t % …`). Schulschreibweise: `·`, `:`, `−`.
  Bausteine in `WW.models.math` (`js/models/math.js`).
- Baukasten `WW.kit` (`js/models/kit.js`): `ball`, `box`, `lathe`, `tube`,
  `rod`, `arrow`, `along`, `flow` (strömende Punkte), `glow`, `child`,
  `decor`, `paint`/`own` (Materialien).
- Farbiges Licht ohne Schattierung: `mat({ flat: true })`; additiv gemischte
  oder sehr helle Farben bleichen durch das Glühen aus.
- Wie stark alles leuchtet, steht zentral in `WW.glow` (`js/engine/renderer.js`):
  Lichthof, Schwelle, leuchtende Ränder, Eigenleuchten und `flat` für die
  Leuchtschatten in CSS (`--glow`) und den 2D-Werkbänken. Dort anpassen statt
  in einzelnen Modellen.
- Wie fein alle Formen unterteilt werden, steht zentral in `WW.detail`
  (`js/engine/geometry.js`, 1 = grob, jetzt 1.6). Die Segmentzahlen in den
  Modellen bleiben unverändert; Formen werden nur einmal erzeugt.

Statt Schritten kann ein Unterthema eine **Werkbank zum Ausprobieren** sein:
`play(element, { h, speak })` im `addLesson` baut die Seite selbst (ohne
`steps`) und darf eine Tastenfunktion `(key) => …` zurückgeben. Beispiel:
Physik › Licht › Lichtlabor (`topics/physik/licht/lichtlabor.js`) mit der
2D-Strahlenrechnung in `js/engine/optics.js`. `tools/check.js` prüft dort
Spiegel, Linsen und Prisma mit festen Beispielen.
Zweites Beispiel: Physik › Strom › Stromlabor (Teile frei auf dem Brett, Kabel
werden von Anschlusspunkt zu Anschlusspunkt gezogen; Rechnung in
`js/engine/circuit.js`, ebenfalls in `tools/check.js` geprüft).
Drittes Beispiel: Physik › Kräfte › Magnetlabor (`topics/physik/kraefte/magnetlabor.js`):
Magnete, Kompass und Testteile bewegen sich frei (Kräfte, Anziehen/Abstoßen,
Feldlinien, Eisenspäne; Rechnung in `js/engine/magnet.js`). Der Elektromagnet
gibt es auch im Stromlabor als Teil `spule` (Pole je nach Stromrichtung).

Drittes Beispiel: Physik › Kräfte › Schwimmlabor (Gegenstände ins Wasserbecken
ziehen, Flüssigkeit am Becken per Ringmenü wählen, Pegel steigt; Rechnung in
`js/engine/buoyancy.js`, in `tools/check.js` geprüft).

Sechstes Beispiel: Physik › Kräfte › Schwerkraftlabor (`topics/physik/kraefte/schwerkraftlabor.js`):
Kugeln, Klotz und Feder fallen, rollen die Rampe hinunter (Neigung und Reibung per
Ringmenü an der Rampe) oder hängen als Pendel (Masse, Länge); Boden antippen wählt
Erde oder Mond (Schwerkraft, Luft). Rechnung in `js/engine/motion.js`, in
`tools/check.js` geprüft (Fallzeit, 5/7-Rollen, Haften, Pendelzeit, Mond √6).

Viertes Beispiel: Physik › Schall › Schall- und Wellenlabor
(`topics/physik/schall/schalllabor.js`): Schallquelle (Saite, Stimmgabel,
Lautsprecher) in die Luftkammer ziehen, Schieber für Tonhöhe (Frequenz) und
Lautstärke (Amplitude), Luftteilchen und Wellenkurve in Zeitlupe, Luft per
Ringmenü absaugen. Ton über Web Audio (`WW.sound.audio()` in
`js/engine/sound.js`): erst nach dem Tippen, Lautstärke begrenzt, weiche
Ein- und Ausblendung, Dauerton schaltet sich nach 20 s aus. Rechnung in
`tools/check.js` geprüft.

Fünftes Beispiel: Biologie › Pflanzen › Pflanzenlabor (`topics/biologie/pflanzen/pflanzenlabor.js`):
Samen, Licht, Wasser, Erde und Wärme aus dem Inventar auf die Werkbank ziehen, mit
dem Zeitraffer-Regler (0–30 Tage) wächst die Pflanze oder verkümmert. Rechnung in
`js/engine/plant.js` (Faktoren für Licht, Wasser, Wärme, Erde; `simulate` rechnet immer
vom Samen bis zum Tag), in `tools/check.js` geprüft. Texte sind feste Sätze und mit
`WW.speech.known` angemeldet.
Siebtes Beispiel: Chemie › Stoffe › Mischlabor (`topics/chemie/stoffe/mischlabor.js`):
drei Gläser, Haushaltsstoffe (Wasser, Saft, Essig, Zitronensaft, Seife, Öl, Natron, Salz,
Rotkohlsaft) per Ziehen oder Antippen portionsweise einfüllen. Sichtbar werden
Färbung, Sprudeln (Natron + Säure), Schaum (mit Seife, kann überquellen), Ölschicht, gelöstes Salz und Bodensatz sowie
die Rotkohl-Farbskala sauer/neutral/Base. Rechnung in `js/engine/mixing.js`
(alle Sätze zum Glas stehen vorformuliert in `WW.mixing.MSG`, damit sie vertont
werden können), in `tools/check.js` geprüft. Nur harmlose Stoffe, mit Hinweis, zu
Hause nur mit Erwachsenen zu mischen.

Achtes Beispiel: Mathematik › Mathe Klasse 2 › Zahlenwerkstatt (`topics/mathematik/klasse2/zahlenwerkstatt.js`):
Zehnerstangen und Einerwürfel auf die Tafel legen, zehn Einer bündeln, einen Zehner in Einer tauschen
(Zahlen bis 100, Plus und Minus über den Zehner). Rechnung in `js/engine/stellen.js`, Rätsel in
`js/engine/stellen-puzzles.js`, in `tools/check.js` geprüft. Gezeichnet wird nur bei Änderungen (spart Strom).

Neuntes Beispiel: Physik › Kräfte › Hebellabor (`topics/physik/kraefte/hebellabor.js`): 2D-Wippe mit Rasten
−6…+6, Gewichte (1/2/3/5 kg) aus dem Inventar auf die Rasten ziehen, Gewichte und Drehpunkt per Ringmenü
verschieben (Gewicht · Abstand links = rechts). Rechnung in `js/engine/lever.js`, Rätsel in
`js/engine/lever-puzzles.js` (15 Stufen; Stufe mit `pivotFree` erlaubt den Drehpunkt zu verschieben, `start.pivot` setzt einen festen schiefen Drehpunkt), in `tools/check.js`
geprüft. Gezeichnet wird nur, solange die Wippe schwingt.

Zehntes Beispiel: Physik › Licht › Schattenlabor (`topics/physik/licht/schattenlabor.js`): Sonne wandert von 7 bis 17 Uhr
(ganze Stunden, Regler, Pfeile oder die Sonne ziehen), Gegenstand wählen (Stab, Baum, Haus); links das Bild von der Seite,
rechts die Sonnenuhr von oben. Rechnung in `js/engine/shadow.js` (Schattenlänge = Höhe · cot(Sonnenhöhe), Richtung 15° je Stunde),
10 Rätsel in `js/engine/shadow-puzzles.js` (Stufenfelder `flag`, `mark`, `ghost`), in `tools/check.js` geprüft.

Das Lichtlabor hat **Ziele** (`ziel-weiss`, `ziel-rot` … in `js/engine/optics.js`;
sie nehmen nur ihr Licht an, `trace(...).targets` liefert je Ziel `offen`, `ok`
oder `falsch`). Seine Rätsel stehen in `js/engine/puzzles.js` (`LEVELS`, `build`):
Ziele und Lampe sind fest (`locked`), die Ziele werden aus einer Musterlösung
berechnet, damit sie immer erreichbar sind.
Stufen 6–15 bringen **Hindernisse und neue Teile**: `wand` (Mauer, verschluckt Licht, `len`),
`strahlteiler` (halb durchlässiger Spiegel), `filter-rot/gruen/blau` (Farbfilter). Eine Stufe liefert in
`make` zusätzlich `walls` (feste Mauern, Helfer `wall(x, y, len, angle)`) und `targets` mit festem Ort
(`{ want, x, y, angle, len, need? }`; `need` = so viele Strahlen müssen das Ziel treffen).
Ziele aus `wants` werden wie bisher aus der Musterlösung berechnet.

## Rätselmodus (für alle Labore)

Jedes Labor kann Rätsel haben (Licht, Strom, Magnet und Schwerkraft sind fertig, Vorbilder; Magnet: `js/engine/magnet-puzzles.js`, feste Teile mit `locked`, Stufe mit `latch` bleibt gelöst; die Schwerkraft-Rätsel in `js/engine/motion-puzzles.js` prüfen den Stand der laufenden Rechnung mit `WW.motion.watch`). Die ganze
Bedienung steckt in `WW.lab.riddles` (`js/lab.js`): Knopf „🧩 Rätsel“ / „🔬 Frei
ausprobieren“, Stufenliste 1…n (⭐ bei gelösten, im Browser gemerkt unter
`wunderwelt-<id>-raetsel`), Aufgabe, „💡 Tipp“, Statuszeile, „⭐ Geschafft!“,
„Nächstes Rätsel ➜“, grüner Rahmen der Werkbank (`.won`), Höhe der Leiste. Das
Labor liefert nur die **Stufen** und vier kleine Hooks.

**1. Stufen** (eigene Datei `js/engine/<labor>-puzzles.js`, Liste `WW.<engine>.LEVELS`;
Beispiel `js/engine/circuit-puzzles.js`; in `index.html` nach der Engine eintragen):

    { id, title, task, hint,        // Texte (HTML, Du-Form, <b> für Wichtiges)
      allowed: { teil: anzahl },    // Inventar im Rätsel; nicht genannte Teile sind versteckt
      win?, texts?,                 // eigener Erfolgssatz; weitere feste Sätze (z. B. Hinweise)
      …                             // alles Weitere (make, solve, check) liest nur dein Labor
    }

Die Stufen laufen von leicht nach schwer (ca. 4–5). Aufbau und Gewinnbedingung
trägst du selbst in die Stufe ein. Muster (Strom): `make(W, H)` liefert feste
Teile, feste Kabel und `solve()` (Musterlösung), `check(info)` liefert `{ done, note? }`.
`W × H` ist die Größe der Werkbank in Punkten (mindestens 700 × 480): Positionen
daraus berechnen, nie fest. Es muss immer eine **Musterlösung** geben, die
`tools/check.js` prüft („löst es“ und „leeres Brett löst es nicht“).

**2. Hooks im Labor** (`play(...)`): nach `bench`, `about` (der Normaltext der
Leiste, wird im Rätsel versteckt) und `refresh()` anlegen, **vor** der Leiste:

    const rd = WW.lab.riddles({
      h, id: 'meinlabor', levels, bench, about,
      refresh: () => refresh(),            // dein Neuzeichnen der Leiste
      load: (def, active) => { … return built; },  // Rätsel aufbauen: gesperrte Teile
                                           // (locked: true) auf die Werkbank, Inventar leeren;
                                           // Rückgabe landet in rd.active.built
      free: () => startFree(),             // freie Werkbank wiederherstellen
      check: (active) => ({ done, ok?, total?, note?, status? }),
                                           // nach jeder Änderung; status = fertiger Text,
                                           // sonst „Getroffen ok von total“ + note
      win, samples,                        // optional: Erfolgssatz; längste Statustexte
    });

Dann: `rd.el` und `rd.modeBtn` in die Leiste (`labbar`) legen (`about` bleibt daneben),
im Frame nach jeder Änderung `rd.judge()` aufrufen, im `refresh()` `rd.refresh()`
und den Rest des Inventars mit `rd.limit(teil)` (null = frei, 0 = verstecken, n =
„×n“ anzeigen) und `rd.full(teil, anzahl)` (darf noch eines dazu?) steuern.
Vorlesen im Rätsel: `speak(rd.active ? rd.speak() : [...])`. `rd.active` ist
`null` (frei) oder `{ index, def, built, won, last }`. Feste Teile (`locked`)
dürfen nicht verschoben, gedreht oder gelöscht werden; „Neu starten“ (der
Löschen-Knopf) räumt nur ab, was das Kind gelegt hat. Die Leiste soll beim
Wechsel der Texte ihre Höhe behalten, sonst rutschen die festen Teile: in
`fitBar()` `rd.measure(tall)` aufrufen (Beispiel: Licht- und Stromlabor).
Wenn sich die Werkbank vergrößert oder verkleinert, feste Teile mitnehmen.

**3. Vertonung:** alle festen Rätseltexte in `WW.speech.known(...)` anmelden:
`WW.lab.riddleTexts(levels, { win, maxTotal, notes })` liefert Titel, Aufgabe, Aufgabe
mit Tipp, Erfolgssätze, `texts` der Stufen und „Getroffen x von y“ bis `maxTotal`.
Eigene Statussätze des Labors zusätzlich. Danach `python3 tools/vorlesen.py` und
`audio/` mitcommitten.

**4. Prüfen:** in `tools/check.js` den Block „Rätselmodus“ (Liste `labs`) um das
Labor ergänzen, damit Pflichtfelder der Stufen geprüft werden, und einen Block mit
Musterlösung je Stufe schreiben (Vorbild: „Stromlabor-Rätsel“). Danach `node tools/check.js`
und im Browser jede Stufe in breitem und schmalem Fenster lösen.

Alle Werkbänke teilen `js/lab.js`: `WW.lab.ring(host, h)` zeigt die Aktionen
des ausgewählten Teils als **Ringmenü** direkt am Teil (keine Aktionsleiste;
`ring.show(aktionen, x, y, abstand)` je Bild, Aktion = `{ id, icon, label,
short, run, on?, color? }`), `WW.lab.pickUp` zieht Teile aus dem Inventar.

## Vorlesen

`js/speech.js` (`WW.speech`) sucht die natürlichste deutsche Stimme des Geräts
(Natural/Premium/Enhanced bevorzugt), spricht Satz für Satz mit kleinen Pausen
und bereitet den Text fürs Ohr auf (`WW.speech.spoken`: Rechenzeichen,
Uhrzeiten, Brüche, Formeln wie CO₂, Einheiten, Abkürzungen). Neue Schreibweisen
in Texten dort ergänzen und in `tools/check.js` einen Beispielsatz dazuschreiben.
Über 🗣️ neben „Vorlesen“ wählt man Stimme und Tempo (gemerkt im Browser).

Vorab aufgenommene Stimme: `audio/<schlüssel>.mp3` je Satz (Piper, freie
Offline-KI-Stimme „Thorsten“), Liste in `audio/index.js`. Gibt es zu einem Satz
keine Aufnahme, spricht die Gerätestimme. **Nach Textänderungen** neu aufnehmen:
`python3 tools/vorlesen.py` (Anleitung oben in der Datei). Feste Sätze einer
Werkbank mit `WW.speech.known(...)` anmelden, damit sie mit aufgenommen werden.

**Regel (Daniel): Jeder Text, der vorgelesen werden kann, braucht eine Audiodatei.**
Wer Texte neu schreibt oder ändert (Schritte, Fakten, Werkbank-Texte), führt
danach `python3 tools/vorlesen.py` aus und committet `audio/` mit. `node
tools/check.js` schlägt fehl, wenn Aufnahmen fehlen oder veraltet sind.

## Welten (Stil je Fachgebiet bzw. Thema)

| Welt | Hintergrund | benutzt von |
|---|---|---|
| `zelle` | Schiefergrau, Zellteile, Bernstein (Vorbild: Mitochondrien-Bild) | Start, Biologie, Krankheiten |
| `garten` | Himmel, Hügel, treibende Blätter | Biologie › Pflanzen |
| `licht` | violett, Regenbogenstreifen, Gitterboden | Physik |
| `labor` | Petrol, Waben, Kolben auf der Werkbank | Chemie |
| `weltraum` | Sterne, Nebel, ferne Planeten | Astronomie |
| `tafel` | grüne Schultafel mit Kreide und Holzrahmen | Mathematik |
| `koerper` | dunkelrotes Gewebe, Blutkörperchen | Biologie › Körper |
| `werkstatt` | Blaupause, Leiterbahnen, Zahnräder | Physik › Strom, Kräfte |
| `himmel` | blauer Himmel mit Wolken | Chemie › Luft |
| `erde` | Abendhimmel, Berge, Meer | Erdkunde |
| `vulkan` | Glut, Asche, rissiger Fels | Erdkunde › Vulkane |

Jedes neue Thema bekommt die Welt, die zu ihm passt: `theme: '…'` in
`addTopic` (sonst gilt die des Bereichs). Passt keine, eine neue anlegen:
Eintrag in `js/engine/themes.js`, Bild im Shader `BACK_FS` (`renderer.js`),
Farbblock `[data-theme="…"]` in `style.css`.

Gemeinsam bleibt: Aufbau der Seiten, Bedienung, glasige leuchtende 3D-Modelle
(`WW.models.skin` / `solid`), gut lesbarer Text auf `--glass`. Hintergründe
bleiben dunkel bis mittelhell. `WW.bubbles` mit `inner >= 2` ist Deko und
nimmt automatisch das Aussehen der Welt an.

## 2D-Entdeckungen (spart Strom)

Entdeckungen, die kein echtes 3D brauchen (Perspektive/Drehen nicht wichtig), bekommen im
`addLesson` `flat: true` und zeichnen mit der 2D-Bühne `js/engine/flat.js` (`WW.flat`, Kurzname `F`:
`F.disc`, `F.rect`, `F.poly`, `F.line`, `F.arrow`, `F.text`, `F.group`, `F.path`, `F.cloud`, `F.sparkles`;
Beschreibung im Kopf der Datei). Koordinaten: x rechts, y oben, (0,0) = Bildmitte, `view = { radius, target:[x,y] }`.
Die 3D-Bühne schläft dann ganz (kein WebGL-Zeichnen), die 2D-Bühne zeichnet höchstens 30 Bilder
pro Sekunde und spielt jede Szene **einmal** ab (`still` Sekunden am Schritt, Standard 14), danach
zeichnet nichts mehr; Antippen oder „Nochmal zeigen“ spielt noch einmal. Deshalb keine `t % N`-Schleifen,
sondern ein Schlussbild, das etwas erklärt. In Gruppen (`F.group`) ist die Drehrichtung von `rot` der von
Top-Level-Knoten entgegengesetzt. Kacheln (`art`, `thumb`) bleiben 3D. `tools/check.js` zeichnet 2D-Szenen
20 s lang mit einem Prüf-Zeichenstift. Die Bausteine in `WW.models.math` zeichnen bei `scene.flat` automatisch 2D.
Bleiben 3D: Planeten, Tag und Nacht, Mondphasen, Formen und Körper, Viren, Bakterien, Herz, Verdauung (Drehen/Raum wichtig).

**Energie sparen (alle Zeichenschleifen):** Werkbänke zeichnen über `WW.lab.loop(canvas, frame, { busy })`
(`js/lab.js`) statt mit eigenem `requestAnimationFrame`: höchstens 30 Bilder pro Sekunde (in `frame` selbst
begrenzen), Pause im verdeckten Tab und nach 45 s ohne Eingabe, jede Eingabe weckt wieder; `busy()` hält wach, solange
etwas läuft (Ton, Zeitraffer, bewegte Körper). Die 3D-Bühne macht dasselbe (30 fps, Standbild nach 60 s). Pixelratio
höchstens 1,5 (3D 1,25). Neue Labore genauso bauen.

## Sachkunde (Klasse 2–3, Lehrplan Sachunterricht Sachsen)

`topics/sachkunde/`: vier Themen nach den Lernbereichen (Körper, Pflanzen und Tiere, Natur erforschen,
Schulweg und Heimat). Einfache Bilderfolgen mit `WW.sach.pic([...])` (steht in `thema.js`: Emoji, Kästen,
Pfeile, Wellen, Füllröhren; Beschreibung im Kopf). `natur-erforschen.js` legt schon vorhandene Entdeckungen
anderer Bereiche (Wasser, Luft, Licht, Schall, Pflanzen …) nur als Verweis (`alias`) unter Sachkunde ab.
Noch offen: Zusammen leben und lernen, Kartoffel und Stärke, Wiese als Lebensgemeinschaft, Sinne-Experimente,
Landkreis-Karte, früher und heute.

## Texte

Du-Form, kurze Sätze, ein Gedanke je Absatz, wichtige Wörter in `<b>`.
Fachwörter erklären. Fakten müssen stimmen; Vereinfachungen dürfen nichts
Falsches behaupten.

## Testen

`node tools/check.js` (oder `node tools/check.js luft` für einzelne Dateien)
baut jede Szene ohne Browser auf und meldet Fehler. Dafür müssen neue Dateien
in `topics/` liegen. Danach im Browser ansehen:
`python -m http.server 8765` im Projektordner, dann jeden neuen Schritt in
breitem und schmalem Fenster ansehen. Zu einem Zeitpunkt springen (Konsole):
`WW.stage.sceneTime = 6; WW.stage.paused = true`.

## Tüftler-Raum (Rätsel aus mehreren Bereichen)

Bereich `tueftler` › Thema `knobelreihe`. Die **Knobelreihe** (`js/engine/knobel.js`,
`topics/tueftler/knobelreihe/knobelreihe.js`) nutzt `WW.lab.riddles` mit Karten statt Werkbank:
`kind` `wahl`, `alle`, `reihe` oder `zahl` (Zahl selbst eintippen). Jede Stufe nennt die
Bereiche (`labs`); `tools/check.js` löst jede mit `solution()`. Das **Gewächshaus**
(`js/engine/gewaechshaus.js`, `topics/tueftler/knobelreihe/gewaechshaus.js`) ist die Werkbank
des Stromlabors (`WW.circuit.play(root, opts, cfg)` mit `cfg.levels`, `kinds`, `decor`) mit
Pflanze, Lampe und Ventilator (`ventilator` in `js/engine/circuit.js`; Verbraucher im Kreis teilen
sich den Strom: eine Batterie je Verbraucher für volle Leistung).
