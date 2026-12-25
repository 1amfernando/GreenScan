# Atelier — Pflanze und Pilz von innen, in 3D

Auftrag (Fernando, 25.12.2026): Im Gartenwissen soll man Blattformen, Stiele, Kronen, Stamm, Rinde und Wurzeln in 3D ansehen und
hineingehen können, „so tief, bis man sieht, wie sie Sauerstoff transportiert und Photosynthese betreibt". Dasselbe für Pilze: Hut,
Lamellen, alles. Hochwertig, flüssig, fehlerfrei.

Dieses Dokument ist der Bauplan und der Vertrag zwischen Kern und Szenen. Wer eine Szene baut, liest §1–§8 und hält sich daran.

## 1 · Die Idee: eine einzige Reise vom Baum bis zum Lichtteilchen

Alles hängt an einer Kette von Massstäben. Man tippt auf ein Teil und fliegt hinein; eine Leiste am Rand zeigt, wie gross das Bild gerade
ist (von 10 Metern bis 10 Nanometern). Nichts davon ist ein Film: Man kann überall anhalten, drehen, zoomen, Teile antippen.

| Szene (`id`) | Bildbreite | zeigt | tiefer |
|---|---|---|---|
| `baum` | 12 m | Krone (5 Formen), Äste, Stamm, Wurzeln unter dem Boden, vier Jahreszeiten | `stamm` · `blatt` · `wurzel` · `bluete` |
| `stamm` | 40 cm | Borke, Bast, Kambium, Splint, Kern, Mark, Jahrringe (Alter als Schieber), sechs Rindenbilder | `leitung` |
| `leitung` | 0,3 mm | Holzgefässe mit Wasser, Siebröhren mit Zucker, Geleitzellen | — |
| `blatt` | 12 cm | Blattformen, Blattränder, Nervatur, Blattstellung, Stiel | `blatt-innen` |
| `blatt-innen` | 0,3 mm | Querschnitt: Wachsschicht, Oberhaut, Palisaden, Schwammgewebe, Blattader, Spaltöffnung; Tag und Nacht | `zelle` · `leitung` |
| `zelle` | 40 µm | Zellwand, Zellsaftraum, Zellkern, Chloroplasten in Bewegung, Mitochondrien | `chloroplast` |
| `chloroplast` | 6 µm | Hüllen, Thylakoidstapel, Stroma, Stärke; Calvin-Zyklus | `thylakoid` |
| `thylakoid` | 40 nm | Lichtreaktion: PSII spaltet Wasser, Elektronen, Protonen, PSI, NADPH, ATP-Synthase dreht sich, O₂ entsteht | — |
| `wurzel` | 2 m | Pfahl-, Herz-, Flachwurzel, Büschelwurzel; Speicherorgane | `wurzelspitze` |
| `wurzelspitze` | 2 mm | Wurzelhaube, Teilungszone, Wurzelhaare, Weg des Wassers bis ins Holz | `mykorrhiza` |
| `mykorrhiza` | 0,5 mm | Pilzfäden um die Wurzelspitze, Tausch von Zucker gegen Wasser und Mineralstoffe | — |
| `bluete` | 4 cm | Kelch, Krone, Staubblätter, Stempel, Bestäubung, Pollenschlauch | — |
| `pilz` | 16 cm | Hut, Lamellen/Röhren/Leisten/Stacheln, Ring, Stiel, Knolle, Scheide; vom Ei zum Hut (Schieber); Längsschnitt | `lamelle` · `myzel` |
| `lamelle` | 0,4 mm | eine Lamelle im Schnitt, Sporenschicht, Basidien mit vier Sporen, Abschuss und Fall | — |
| `myzel` | 2 mm | Spore keimt, Fäden wachsen, zwei Myzelien verbinden sich, Fruchtkörper-Anlage | `mykorrhiza` |

Reisen (geführt, je Schritt ein Satz): „Vom Baum zum Licht" · „Folge dem Sauerstoff" · „Der Weg des Wassers" · „Von der Blüte zur Kirsche" ·
„Von der Spore zum Pilz" ·
„Das Netz im Boden".

## 2 · Rahmen

- **Kein Build, kein Modul-System.** Klassische Skripte (`'use strict'`, IIFE), genau EIN globaler Name: `window.GSAtelier`. Es läuft Three.js
  **r128** als globales `THREE` (`assets/three.min.js`) — ohne `examples/` (kein OrbitControls, kein EffectComposer, kein Loader).
- **Alles entsteht aus Rechnung.** Keine Modelldateien, keine Bilder, kein Netz. Texturen kommen aus einem Canvas.
- **Ort:** `assets/atelier/1/` — `kern.js` (Bühne, Kamera, Bedienung), `helfer.js` (Bausteine), je Szene eine Datei `s-<id>.js`, `reisen.js`.
  Die Dateien werden bei Bedarf geladen. Prüfgerät (nicht Teil der App): `scripts/atelier/`.
- **Geräte:** Android-Telefon der Mittelklasse, Hochformat 320–412 px breit, auch Tablet und Desktop. Dunkel und Hell der App: Die Bühne ist in
  beiden Modi dunkel (tiefes Waldgrün bis fast schwarz), die Bedienflächen haben feste Farben und darum überall denselben Kontrast.
- **Sprachen:** jeder sichtbare Text in `de fr it en es`, in der Datei der Szene selbst (§5). Deutsch in Schweizer Schreibweise (ss statt ß).

## 3 · Eine Szene anmelden

```js
GSAtelier.szene({
  id: 'blatt-innen', reihe: 'pflanze',     // 'pflanze' | 'pilz'
  breite: 3e-4,                            // wie breit das Bild in Metern ist — steuert die Massstab-Leiste
  eltern: 'blatt',                         // wohin „Zurück" fliegt
  flaechen: ['gewebe'],                    // welche gerechneten Oberflächen (H.haut, H.textur) der Bau braucht; weglassen, wenn keine
  titel: 'bi_titel', satz: 'bi_satz',      // Textschlüssel
  quellen: ['bi_q1'],                      // woher das Wissen stammt (Textschlüssel)
  baue: function (w) { /* … */ return { /* siehe unten */ }; }
});
```

`w` (die Werkbank, vom Kern): `THREE` · `gruppe` (alles hier hinein) · `H` (Helfer, §4) · `q` (`{ stufe: 0|1|2, teilchen: 0.35|0.7|1, seg(n), schatten }`) ·
`rnd()` (Zufall mit festem Samen: dieselbe Szene sieht immer gleich aus) · `t(schluessel)` · `ruhig` (Person will weniger Bewegung: Übergänge stehen sofort, siehe §7) ·
`regler` (aktuelle Werte) · `sag(schluessel)` (kurzer Hinweis).

Rückgabe von `baue`:

| Feld | Bedeutung |
|---|---|
| `kamera` | `{ auf: [x,y,z], abstand, winkel, hoehe, min, max, hoeheMin, hoeheMax }` — Startblick, Grade und Szeneneinheiten |
| `teile` | Liste `{ id, titel, satz, mehr?, ort: Vector3 \| Object3D \| function(v) → v, tiefer?: '<szene>', blick?: { auf, abstand, winkel, hoehe }, hell?: [Object3D], rang?: 1..3 }` |
| `regler` | Liste `{ id, titel, art: 'wahl' \| 'schieber' \| 'schalter', werte?: [{ id, titel }], min?, max?, schritt?, wert?, start, wechsel(wert, w) }`. `wert` ist ein Textschlüssel mit `{1}` („{1} Jahre“) und steht dann neben dem Schieber |
| `stoffe` | Liste der gezeigten Stoffe (`licht wasser co2 o2 zucker mineral elektron proton atp nadph spore`) — ergibt die Legende |
| `bild(dt, t)` | je Bild: bewegen. **Nichts anlegen** (kein `new`, keine Listen), höchstens 3 ms auf einem Laptop |
| `folge(stoff\|null)` | nur dieser Stoff bleibt hell, die übrigen werden gedämpft |
| `zeigen(teilId\|null)` | freiwillig: eigene Hervorhebung statt `hell` |
| `weg()` | freiwillig: eigene Aufräumarbeit; Geometrien, Materialien und Texturen unter `gruppe` räumt der Kern |

Szeneneinheiten sind frei, das Hauptobjekt soll in eine Kugel mit Radius 1–3 um den Ursprung passen. Y zeigt nach oben.

**Ergänzungen aus dem Kern-Bau (Stand der Referenzszene `s-blatt-innen.js` — sie ist das Vorbild, lies sie zuerst):**

- Szene: zusätzlich `mehr: '<schluessel>'` (längerer Text zur Szene, Knopf „Mehr dazu"). Eine Datei meldet Texte und Szene selbst an; der Kern lädt
  `s-<id>.js` erst, wenn jemand hineingeht. Fehlt die Datei einer Nachbarszene, steht am Knopf „Diese Ansicht folgt bald" — das ist kein Fehler.
- `kamera` kennt zusätzlich: `schwenk` (wie weit man mit zwei Fingern schieben darf, Vorgabe 0,4 × Abstand) · `boden` (y, unter das die Kamera nie sinkt) ·
  `rundum: true` (das sanfte Drehen läuft ganz herum statt zu pendeln — für Dinge ohne Rückseite) · `nebel: [vor, hinter]` (Vorgabe `[0.6, 2.6]`, Vielfache von 0,4 × Startabstand).
  Der Kern passt den Abstand an Hochformat an und rückt das Bild in die freie Fläche über dem Blatt — für 16:10 bauen und im Hochformat ansehen.
- `teile[]` kennt zusätzlich `seite: [x,y,z]` (Richtung, aus der man das Teil am besten sieht — ohne `blick` rechnet der Kern den Blick daraus).
  `hell` sind Objekte mit **eigenem** Material (es pulsiert; ein geteiltes Material liesse alles mitpulsieren). `rang` 1 = immer beschriftet,
  2 = ab 520 px Breite, 3 = ab 900 px oder wenn man nah ist; unter 520 px sind Punkte mit Rang 3 aus der Ferne verborgen. Je Szene höchstens 4 Teile mit Rang 1.
- `teile[]` kennt zusätzlich `nur`: Teile, die es nur in einem bestimmten Zustand gibt (`nur: { pilz: 'mit' }` · `nur: { reife: { von: 0.4, bis: 1 } }` · eine Liste solcher Bedingungen: eine genügt).
  Sonst fehlt der Punkt; wählt jemand das Teil in der Liste, stellt der Kern den Zustand zuerst her.
- Auf einer Reise und beim Suchen sind die Regler ausgeblendet: Der Platz gehört dem Bild. Auf einer Reise steht von den Stoffen nur der da, dem man folgt.
  Die zwei Hinweise, die nur einmal kommen („Ein Finger dreht …“, „Die Bewegung ist aus …“), warten, bis die Reise vorbei ist, und kommen dann der Reihe nach (`hinweisEinmal`, AT40).
  Steht einer schon da, wenn eine Reise oder das Suchspiel beginnt, geht er sofort und kommt danach noch einmal (`raeumeAnsage`).
- `regler[].wechsel(wert, w)` ruft der Kern **einmal nach dem Bau** mit dem Startwert (oder dem aus `oeffnen({ regler })`), danach bei jeder Änderung.
  In `bild()` nur nachführen (`H.geh`), in `wechsel` nur Ziele setzen — so springt nichts.
- `w.stimmung({ hell: 0…1, ton: '#rrggbb' })` dimmt und tönt das Licht der Bühne (Nacht, Boden); `w.sag('<schluessel>')` zeigt gut 4 s einen Satz.
- `stoffe` + `folge(stoff|null)`: Die Legende über dem Blatt ruft `folge`. Mit `H.strom` genügt `folge: function (s) { H.folge(stroeme, s); }`.
- Reisen (`reisen.js`): `GSAtelier.reise({ id, titel, satz, schritte: [{ szene, teil?, regler?: { id: wert }, folge?: '<stoff>', satz, dauer? }] })`.
  Schritte, deren Szene (noch) fehlt, überspringt der Kern.

## 4 · Helfer (`GSAtelier.H`)

Der Kern-Bau liefert mindestens: `farbe` (feste Palette, §6) · `stoff(name)` → Material · `teilchen(stoff, n)` → instanzierte Teilchen mit
Form (O₂ zwei Kugeln, CO₂ drei in einer Reihe, H₂O drei gewinkelt, Zucker Sechsring, Licht Strich) und `setze(i, x, y, z, groesse, drehung)` ·
`strom({ stoff, bahn: Curve, n, tempo, streuung })` → fliessende Teilchen entlang einer Bahn, `takt(dt)` · `rausch(x,y,z)` ·
`haut({ farbe, rau, art, … })` → Material mit gerechneter Struktur (Borke, Blatt, Boden, Gewebe, Pilzhaut) · `rohr(curve, radiusFn, …)` · `drehform(profil, …)` ·
`blech(umriss, …)` (Blattfläche aus Umriss mit Wölbung) · `zellen(…)` (instanzierte, leicht unregelmässige Zellkörper) · `geh(a, b, k)` (weiches Nachführen) ·
`zusammen(geometrien)` (verschmelzen) · `gleiten(t)` (Übergangskurve).

**Die Signaturen, wie gebaut** (jede mit Kommentar in `helfer.js`):

| Aufruf | Ergebnis |
|---|---|
| `zufall(samen)` → `rnd()` · `rausch(x,y,z)` −1…1 · `wolke(x,y,z,okt)` 0…1 · `klemm` · `misch` · `gleiten(t)` · `geh(a,b,k[,dt])` | Rechnen. `geh` mit `dt` ist unabhängig von der Bildrate: `x = H.geh(x, ziel, 4, dt)` |
| `rundquader(b,h,t,r,seg)` · `kapsel(r,h,rund,hoch)` · `rohr(kurve, r \| fn(u), { lang, rund, kappen })` (Vorderseite aussen) · `drehform(profil [[r,y]…], { seg, glatt, winkel })` · `blech(umriss [[x,y]…], { teilung, woelbung, bogen, welle, form })` | Geometrien. `bahn([[x,y,z]…], { zu, spannung })` → Kurve |
| `lege(geo, x,y,z, sx,sy,sz, rx,ry,rz)` · `faerbe(geo, '#hex' \| fn(x,y,z,c))` · `verforme(geo, staerke, mass, samen)` · `zusammen([geo…])` | Geometrie versetzen, je Ecke färben, organisch verbeulen, verschmelzen (ein Zeichenaufruf statt vieler) |
| `haut({ art, farbe, rau, mass, relief, doppelt, ecken, leuchten, leuchtkraft, glanz })` | Deckendes Material. `art`: `glatt gewebe zellen blatt borke faser boden pilzhaut holz` oder `null`; alle kachelbar, `mass` = Wiederholung (Zahl oder `[u, v]`; jedes neue Mass ist eine eigene Textur im Budget) |
| `glas({ farbe, durchsicht: .75, rand: .6, rau, doppelt, leuchten, leuchtkraft, glanz })` | Durchsichtige Hülle, am Rand dichter. Sparsam schichten: Durchsichtiges übereinander ist das Teuerste am Bild |
| `rand(material, { mitte: [x,z], halb: [hx,hz], weich, grund })` · `randMass(o, x, z)` → 1…0 | Ein Ausschnitt läuft weich aus statt an einer Kante zu enden; `randMass` für Dinge, die am Rand kleiner werden sollen |
| `stoff(name)` · `teilchen(stoff, n, { groesse })` → `setze(i,x,y,z,g,dreh)`, `richte(i,x,y,z,g,dx,dy,dz)`, `fertig()`, `daempfe(k)`, `betone(an)` | Ein `InstancedMesh` je Stoff, Form je Stoff fest |
| `strom({ stoff, bahn \| [bahnen], n, tempo, streuung, groesse, zittern, ende, samen, fest })` → `{ objekt, staerke, tempo, takt(dt), daempfe(k), betone(an) }` | `objekt` in die Gruppe, `takt(dt)` in `bild()`. `staerke` 0…1 und `tempo` darf man je Bild ändern (Nacht: `s.staerke = H.geh(s.staerke, ziel, 3, dt)`). `n` gilt für Stufe 2, darunter nimmt der Helfer weniger |
| `folge([stroeme], stoff \| null)` | dämpft alle Ströme ausser diesem Stoff und betont ihn (grösser und heller); der Kern dunkelt dazu die Bühne ab. Wer Ströme selbst baut, reicht `daempfe` UND `betone` durch: Ohne `betone` ging der gewählte Stoff in der Szene unter |
| `zellen({ form: 'kugel' \| 'saeule' \| 'quader' \| 'ei' \| Geometrie, n, material, unruhe, samen, setze(i, o) → false lässt aus, farbe(i, c) })` | Ein `InstancedMesh` leicht verschiedener Zellkörper |
| `schein({ farbe, groesse, kraft })` | weicher Lichtfleck (Sprite) |
| `wirfWeg(sh, wann)` in `onBeforeCompile` | Schneidet auf: Bildpunkte, für die `wann` gilt, fallen weg, und zwar nach der letzten Textur. Ein `discard` davor macht undefiniert, wie grob die Texturen danach gelesen werden, und die Schnittkante flackert auf manchen Geräten (AT71). Wer die Bedingung mitten im Schatter kennt, merkt sie sich (`gsWeg`) und wirft am Schluss weg |

Auf Stufe 0 und 1 liefern `haut` und `glas` von selbst leichtere Materialien; darum nie auf `roughness` oder `envMapIntensity` eines Helfer-Materials
bauen — `color`, `emissive`, `emissiveIntensity`, `opacity` gibt es immer.

## 5 · Texte

```js
GSAtelier.texte({ bi_titel: { de: 'Im Blatt', fr: 'Dans la feuille', it: 'Dentro la foglia', en: 'Inside the leaf', es: 'Dentro de la hoja' } });
```

- `titel` höchstens 28 Zeichen, `satz` ein bis zwei kurze Sätze (höchstens 170 Zeichen), `mehr` höchstens drei Sätze.
- Einfache Wörter, Fachwort dahinter in Klammern: „Blattgrünkörper (Chloroplast)".
- **Nur gesichertes Lehrbuchwissen.** Zahlen nur, wo sie allgemein gelten, mit „rund". Nichts über Essbarkeit, Gift oder Heilwirkung, auch nicht als Verneinung. Bei Pilzen zeigt der **Kern** im Überblick
  jeder Szene den Hinweis, dass ein Modell keine Bestimmung ersetzt (`k_pilz_hinweis`); die Szene schreibt ihn nicht selbst. Er steht in der **Fusszeile** neben „Mehr dazu", nie im rollenden Text: Dort
  fehlte sein zweiter Satz auf Telefonen von 601 bis rund 680 px Höhe (je nach Breite und Sprache), also oft mit eingeblendeter Browserleiste. Gefunden von der Koordination vor der Auslieferung.
- Sauerstoff richtig: Er entsteht, wenn Wasser gespalten wird (nicht aus CO₂), wandert von selbst nach aussen (Diffusion) und verlässt das Blatt durch die
  Spaltöffnungen. Einen Teil verbraucht die Pflanze selbst (Atmung), nachts nimmt sie welchen auf. Stamm und Wurzeln bekommen ihn über Korkporen
  (Lentizellen) und Bodenluft, nicht über die Leitungsbahnen vom Blatt.

## 6 · Aussehen

- Eindruck: Naturfilm trifft Museumsmodell. Weiches Licht von oben, zarte Gegenlichtkante, Tiefe durch Nebel und dunklen Verlauf, kein Neon.
- Farben der Stoffe, überall gleich, dazu immer eine eigene Form: Licht `#ffd76a` · Wasser `#5cc8ff` · CO₂ `#b9c3cc` · O₂ `#ff7f6b` · Zucker `#ffb547` ·
  Mineralstoffe `#c79bff` · Elektron `#7df9ff` · Proton `#ff9ecb` · ATP `#ffa24d` · NADPH `#9dff8a` · Sporen je Pilz.
- Renderer: `sRGBEncoding`, `ACESFilmicToneMapping`, Bildpunkte höchstens ×2.
- Budget je Szene: Stufe 2 höchstens 180 000 Dreiecke, Stufe 1 90 000, Stufe 0 45 000; höchstens 80 Zeichenaufrufe; höchstens 6 Canvas-Texturen zu 1024².
  Vieles Gleiche ist ein `InstancedMesh`.

## 7 · Bedienung (macht der Kern)

Ein Finger dreht, zwei Finger zoomen und schieben, Doppeltipp geht näher. Punkte auf den Teilen sind echte Knöpfe (mindestens 44 × 44 px Tippfläche) mit
Namen. Unten ein Blatt mit Titel, Satz und „Hineingehen". Links die Massstab-Leiste. Oben Schliessen, Titel, Menü (Namen, Bewegung und Drehen an/aus, Reisen,
Finde das Teil, alle Teile als Liste, Quellen). Tasten: Pfeile drehen, `+` `−` zoomen, `Esc` geht eine Stufe zurück und schliesst am Ende.
Ohne WebGL erscheint die Liste aller Teile mit ihren Texten.

**Kein Satz ist gekürzt, auf keiner Höhe** (AT68). Das geschlossene Blatt wächst mit seinem Text und lässt der Bühne mindestens 90 px, auch mit grosser Schrift. Begrenzt ist nur der aufgeklappte Text (`.ga-offen`); geht
er weiter, verblasst die Kante, hinter der er weitergeht. Bis 700 px Höhe gilt die knappe Anordnung (eine Zeile Regler), sonst nähme das Blatt mehr als die Hälfte. Quer auf einem kleinen Telefon (unter 340 px Höhe) passt
nicht jeder Satz; dort zeigt es die Kante. Vorher schnitt eine feste Grenze von 50 % ab, und niemand sah, dass etwas fehlt.
Bleiben neben dem Hinweis keine drei Zeilen Text (kleines Telefon quer, oder grosse Schrift in den Einstellungen), rollt die ganze Karte (`passe`, `.ga-eng`): Der Hinweis klebt oben, und jede Zeile und jeder Knopf lässt sich hinrollen. Neben
einem breiten Knopf nimmt er eine eigene Zeile. Nimmt der Hinweis mehr als die Hälfte der Karte (doppelte Schrift), rollt er mit (`.ga-lose`). AT68 fährt das in 96 Lagen ab.

**Wer „weniger Bewegung" eingestellt hat, sieht ein ruhendes Bild:** nichts fliesst, nichts dreht, Schnitte statt Flüge. Der Inhalt bleibt: Teile, Texte, Stoffe und Regler wirken wie sonst, und jede Änderung steht sofort.
Dafür hält der Kern die Uhr der Ansicht an (`Z.bewegt`, `Z.pause`) und ruft `bild()` nur nach einer Änderung: vierzig Schritte zu 0,1 s auf einmal (`Z.setze`), dann ist jeder Übergang am Ziel. Der Schalter „Bewegung" im Menü
setzt alles in Gang (gedrosselt) und hält es für alle anderen an; die Wahl ist gemerkt. Für eine Szene heisst das: `bild(dt, t)` darf lange nicht kommen und dann vierzigmal hintereinander.

**Ebene 8900:** Das Atelier liegt über den Fenstern der App (4000 bis 7100) und unter allem ab 9000. Meldungen und Rückfragen stehen also immer davor. Die vier Bänder am Rand (Verbindung, Zahlung, Update, Battle) warten darunter,
solange es offen ist (`html.gs-atelier-da`): Sie bleiben stehen und lägen sonst auf dem „Zurück" des Ateliers.

**Flüssig bleibt es durch Vorarbeit** (`vorarbeit()` im Kern): Solange nichts fliegt und kein Finger auf dem Bild liegt, arbeitet der Kern je Bild rund 2,5 ms voraus. Tippt jemand ein Teil an, hinter dem eine
Ansicht liegt, meldet er sie als Wunsch an: zuerst rechnet er ihre Oberflächen (`flaechen`), dann baut er sie, sobald die Kamera ruht, danach zeichnet er Teil für Teil in einen einzigen Bildpunkt (`waerme`). So liegen
Programme, Texturen und Formen auf der Grafik, bevor jemand hineinfliegt. Eine Reise meldet ihren nächsten Schritt an. Ohne Wunsch rechnet er die übrigen Oberflächen voraus. Zwei Dinge sind dabei leicht falsch:
Ein Programm gilt nur für eine bestimmte Zahl Lichter, darum steht beim Aufwärmen nur die kommende Ansicht in der Welt; und Vorarbeit zählt nicht als langsames Bild, sonst senkt `regle` die Qualität. Auf Vorrat liegt höchstens EINE Ansicht, und nur solange sie noch gewollt ist. Scheitert die Vorarbeit, hört sie auf, und das Bild läuft weiter.

**Die Qualität folgt den Kosten, nicht der Bildrate** (`regle`, `bildkosten`): Kommen die Bilder zu langsam, misst der Kern zuerst, was EINES wirklich kostet (rechnen, zeichnen, warten bis fertig). Sind es weniger als 12 ms,
hält das Telefon die Bildrate selbst klein (Stromsparmodus: 30 statt 60). Gröber zu zeichnen hülfe dort nicht, das Bild würde nur unscharf. Erst ein wirklich teures Bild senkt Auflösung, Teilchen und Schatten.
Geht es nicht mehr gröber, misst er nur noch alle 30 Sekunden nach: Jede Messung kostet selbst ein Bild und wäre auf einem schwachen Telefon ein Ruck alle drei Sekunden.
Scharf bleibt das Bild, solange Unschärfe nichts brächte (AT62): Eine Messung allein gilt nicht, erst die zweite kurz danach, sonst kostet jeder Aussetzer eine Stufe. Die Auflösung sinkt so weit, wie die Messung verlangt, nicht weiter.
Und bringt die kleinere Fläche kaum etwas, hängt es am Rechnen: Dann kommt die Schärfe zurück, und in dieser Ansicht bleibt sie.

**Auch ohne Grafikchip bleibt es bedienbar** (AT69). Gleich nach dem Öffnen misst der Kern einmal und springt, wenn nötig, sofort auf die passende Stufe. Kommt JEDES Bild spät, zählt die echte Zeit: Ein Flug dauert so lange wie sonst, nur
mit weniger Bildern (`hoechst` in `schleife`); ein einzelner Aussetzer lässt weiterhin nichts springen, und die vier Bilder rund um einen Ansichtswechsel zählen nicht mit (`Z.tausch`): Sie dauern auf jedem Telefon einmal länger, und die
Landung übersprang sonst die halbe Fahrt (AT70). Kostet ein Bild auch ganz unten mehr als 120 ms, wartet der Kern vor dem nächsten (`luft`), damit eine Meldung der App erscheint und ein Knopf antwortet, ausser im Flug, unter dem Finger, kurz
danach und nach einem Regler. **Ob die Pause noch nötig ist, sieht er am Abstand der Bilder nicht: Der kommt von der Pause selbst.** Darum misst er alle 1,2 Sekunden nach der echten Uhr ein Bild, das ohnehin fällig ist (`bremse`); wird das
Telefon wieder schnell, läuft es gut eine Sekunde später wieder flüssig (AT62). Und die Vorarbeit nimmt sich je Bild mehr vor, wenn die Bilder selten kommen. Vorher brauchte ein solches Gerät bis zu zwanzig Sekunden bis zur passenden Stufe
und flog in Zeitlupe.

**Der letzte Wunsch gilt.** Wer während des Ladens ein anderes Teil wählt, eine Reise oder das Suchspiel beginnt, bleibt, wo er ist. Was man unterwegs aus der Liste wählt, gilt nach der Landung. Eine Reise wartet, solange das Menü sie
verdeckt, und die offene Liste nennt immer die Teile der gezeigten Ansicht. Ist die Seite mit zwei Fingern vergrössert, gehören die Finger dem Browser (`ga-lupe`): Sonst käme man über der Bühne nicht mehr zurück.

## 8 · Prüfen

`node scripts/atelier/foto.js <szene> [teil=…] [regler=wert] [t=Sekunden] [breite=412] [sprache=de]` macht ein Standbild (Software-Grafik, ohne Telefon) und nennt
Dreiecke, Zeichenaufrufe, Bauzeit und jeden Fehler der Seite. **Jede Szene wird angesehen, nicht nur gebaut:** Startblick, jedes Teil, jeder Reglerwert.
`GSAtelier._pruef()` liefert dem Prüfstand den Zustand (Szene, Teile mit Bildschirmort, Zähler, Fehler), `GSAtelier._still(t)` ein Bild zu fester Zeit.

Weitere Angaben für `foto.js`: `hoehe=` · `stufe=0|1|2` · `folge=<stoff>` · `kamera=abstand,winkel,hoehe` · `reise=<id>,<schritt>` · `finde=1` ·
`menue=haupt|reisen|teile|quellen` · `ruhig=1` · `mehr=1` · `name=` · `aus=<ordner>` (oder Umgebung `GS_ATELIER_BILDER`). Die Zeile „Teile:" zeigt je Teil,
ob es beschriftet ist, nur ein Punkt (`·`) oder verdeckt (`–`). Ansehen mit 412×915, 320×568 und 1280×800. Die Prüfseite ist
`scripts/atelier/buehne.html?szene=…&sprache=…&r.<regler>=<wert>`; `GSAtelier._tu('teil'|'regler'|'folge'|'hinein'|'reise'|'finde'|'menue'|'kamera', a, b)`
bedient das Atelier aus einem Prüfskript. Meldungen „Failed to load resource" für `s-<nachbar>.js` sind erwartet, solange die Nachbarszene fehlt.

**Wer im Bild misst, bindet das Fenster an die freie Fläche** (von `.ga-kopf` bis `.ga-blatt`), nicht an Prozente der Bildhöhe. In der CI ist die Schrift 1 bis 3 % breiter, der Text bricht eine Zeile später um, und das Blatt rückt hoch:
Ein festes Fenster mass dort den dunklen Auslauf statt der Rinde. Vor dem Push darum einmal mit `--font-render-hinting=full` fahren. Und eine Schwelle liegt zwischen zwei gemessenen Werten (leer · dünnster echter Inhalt), nie knapp unter dem einen.

**Gewartet wird nach der Uhr der Ansicht** (`__warte`, `__ruhe` in `atelier_check.js`), nie nach festen Zeiten: In der CI zeigte die Software-Grafik in 400 ms manchmal kein einziges Bild, und acht Fälle waren rot, ohne dass etwas kaputt war.
Was selbst von der Geschwindigkeit abhängt (Qualität, Dauer eines Flugs, freie Zeit), misst ein Fall mit gestellter Uhr (`gestellt(preis, takt)`): Der Bildschirm fragt alle `takt` ms, ein Bild kostet, was `preis` sagt, und das Ergebnis gilt
auf jedem Rechner. „Ohne Empfang“ heisst: Der Server ist weg. Der Offline-Schalter von Playwright 1.56 (CI) trennt den Service Worker nicht. Wo kein Bild gemessen wird, wird keines gemalt (`leer=1`). Vor dem Push fährt der Prüfstand
einmal unter Last: `taskset -c 0,1 node scripts/atelier_check.js`, daneben ein Prozess, der nur rechnet.

**Die CI misst mit einem älteren Browser** (Playwright 1.56.1 mit Chromium 141), und der zeichnet anders. Was dort rot ist und hier grün, stellt man mit genau dieser Version nach: Google liefert sie aus
(`https://storage.googleapis.com/chrome-for-testing-public/141.0.7390.37/linux64/chrome-headless-shell-linux64.zip`). Eine kleine Datei umhüllt `chromium.launch` mit ihrem `executablePath`, und `GS_PW` zeigt auf diese Datei.

`GSAtelier.oeffnen(…)` wirft nie: Es löst mit `{ ok, szene, grund?, ohne3d? }` auf. `amEnde` wird genau einmal gerufen, `ereignis(name, daten)` meldet
`szene stand teil tiefer hoch folge regler reise reise_schritt reise_ende finde finde_fertig fehler ohne3d zu` (nur Kennungen, kein Text der Person).
`stand` trägt `stufen`: so oft führt „Zurück“ noch eine Stufe hinaus (Menü → Reise → Teil → Szene darüber). Die App hält dafür gleich viele Schritte im Verlauf bereit.

**Ohne Empfang:** Jede Datei geht durch den Service Worker. Eine Ansicht, die einmal offen war, öffnet auch ohne Empfang, bis die App sich aktualisiert, jemand sich abmeldet (dann geht der ganze Laufzeit-Vorrat)
oder der Speicher sie verdrängt. Eine, die nie geladen wurde, sagt es und bietet „Noch einmal“ an; mitten in einer Ansicht sagt es „Hineingehen“. Gemerkt wird nur eine Datei, die ankam und keine Ansicht enthält — ein Funkloch nie.
Die Liste der Reisen (`reisen.js`) holt das Menü beim Öffnen nach, wenn sie zuerst nicht ankam.

**Beim Laden (App-Seite, `gsAtelierOeffnen`):** Nach 700 ms ohne Kachel sagt ein Satz, dass geladen wird; nach 30 s (`GS_ATELIER_FRIST_MS`) gilt der Versuch als gescheitert, und der nächste beginnt von vorn.
Kommt die Datei an, gilt sie nur noch für dieselbe Person, denselben Tab, denselben Versuch und nur, wenn inzwischen nichts anderes aufging: Niemand wird von einem Fenster überfallen, das vorher bestellt war.

**„Zurück“ und Escape:** Ein Druck ist eine Schicht. Kommt er mitten in einem Flug, merkt ihn der Kern und führt ihn nach der Landung aus; verloren geht er nie. Liegt ein Dialog der App über dem Atelier, gehört
Escape dem Dialog (`obenauf()`), und wer eine Taste verarbeitet, sagt es mit `preventDefault()` — die App-Regel fragt `defaultPrevented`, sonst nähme ein Druck zwei Schichten.

**Grafik weg:** Verliert der Browser die Grafik, steht nach kurzer Zeit die Liste aller Teile da statt einer weissen Fläche; kommt sie zurück, geht das Bild weiter. Das gilt auch mitten im Flug: Gezeigt wird das Ziel.

## 9 · Das Modell ist auch eine Aussage

Ein Satz kann stimmen, während das Bild daneben etwas anderes zeigt. Bei der Faktenprüfung zeigten vier Stellen des Modells etwas, das kein Beleg trägt: ein dunkler Kern bei Rotbuche und Hängebirke („bilden kein
eigentliches Kernholz“, stand daneben), Kernholz bei der Waldföhre erst mit 46 statt mit rund 18 Jahren, ein alter Kirschbaum mit glatter Rinde und ein Tüpfel mit zwei Gewölben, wo zur lebenden Zelle hin nur eines
gehört. Darum gilt: Wer eine Form, ein Alter oder eine Farbe baut, die etwas über die Natur sagt, belegt sie wie einen Satz und misst sie am BILD (`atelier_check` AT58 und AT59: Holzfarbe innen und aussen, das Teil
über das Alter, dunkle Risse, das Profil der Öffnung). Eine Prüfung am Text sieht so etwas nicht.
