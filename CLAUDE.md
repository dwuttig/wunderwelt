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

Bereichs-IDs: `biologie`, `physik`, `chemie`, `mathematik`, `astronomie`, `erdkunde`.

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
drei Gläser, Haushaltsstoffe (Wasser, Saft, Essig, Zitronensaft, Öl, Natron, Salz,
Rotkohlsaft) per Ziehen oder Antippen portionsweise einfüllen. Sichtbar werden
Färbung, Sprudeln (Natron + Säure), Ölschicht, gelöstes Salz und Bodensatz sowie
die Rotkohl-Farbskala sauer/neutral/Base. Rechnung in `js/engine/mixing.js`
(alle Sätze zum Glas stehen vorformuliert in `WW.mixing.MSG`, damit sie vertont
werden können), in `tools/check.js` geprüft. Nur harmlose Stoffe, mit Hinweis, zu
Hause nur mit Erwachsenen zu mischen.

Das Lichtlabor hat **Ziele** (`ziel-weiss`, `ziel-rot` … in `js/engine/optics.js`;
sie nehmen nur ihr Licht an, `trace(...).targets` liefert je Ziel `offen`, `ok`
oder `falsch`) und einen **Rätselmodus**: `js/engine/puzzles.js` hat die Stufen
(`LEVELS`). Ziele und Lampe sind fest (`locked`); die Ziele werden aus einer
Musterlösung berechnet, damit sie immer erreichbar sind. `tools/check.js` prüft
jede Stufe (Lösung löst, leere Werkbank nicht, 8 Punkte Spielraum). Neue Stufe:
Eintrag in `LEVELS` mit `allowed`, `make(W, H)`.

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
