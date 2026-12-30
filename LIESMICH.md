# Sicherung: fertige Arbeit der Sitzung „Hauptfunktionen“

Stand 30.12.2026. Angelegt auf Fernandos Wort, damit die Arbeit nicht verloren geht, wenn die Sitzung endet.

**Das ist nur eine Ablage.** Hier arbeitet niemand. Bitte nicht mergen und keinen Pull Request daraus machen. Der Zweig hat keine gemeinsame Geschichte mit `main` und enthält die App selbst nicht: Er baut nichts und belegt keine Versionsnummer. Die Nummern unten sind Platzhalter.

| Datei | Inhalt |
|---|---|
| `pakete.bundle` | zwölf fertige Stände als git-Bundle, aufgesetzt auf `main` v33.172 (`ed6f8410`) und den Kopf von PR #487 (`00811357`) |
| `werkstatt/` | womit sich jedes Paket auf einem neueren Stand neu bauen lässt: Patch, Prüffälle, Texte, Nummern, Gegenproben, PR-Text |
| `werkstatt/einrichten.sh` | holt die Stände und stellt die Werkstatt auf |

## Die Stände

Jeder Stand baut auf dem davor auf. Die Januar-Stände liegen auf einer Fassung von `hf/infokarte-atelier`, die sich nur in einem Satz im Tagebuch unterscheidet.

| Zweig im Bundle | Platzhalter | Was es tut | Gegenproben rot | PR-Text |
|---|---|---|---|---|
| `hf/quiz-1` | v33.174 | „Essbar?“ und „Giftig?“ kommen aus einer Rechnung und geben keine unsichere Entwarnung | 65 | `pr_text_q1.md` |
| `hf/kartei` | v33.175 | Jeder Fund behält seinen Namen; neue Arten werden auch gelernt, wenn die Liste nur eine verwandte kennt | 143 | `kz3/t/pr_text_kz2.md` |
| `hf/sorte` | v33.176 | Die Sorte steht dabei, Angaben zu Gift und Essbarkeit gelten dort nur für die Art | 53 | `sn/t/pr_text_so.md` |
| `hf/infokarte-atelier` | v33.177 | Ein Knopf auf der Infokarte führt in die 3D-Ansicht, wo der Bauplan der Gattung passt | 13 | `at/t/pr_text_at.md` |
| `hf/januar-1-schmale-telefone` | v33.178 | Felder und Titel sind auf schmalen Telefonen ganz zu sehen | 5 | `pr_text_jan1.md` |
| `hf/januar-2-offline-schild` | v33.179 | Das Schild „Offline“ steht in der Kopfleiste und verdeckt nichts | 6 | `pr_text_jan1.md` |
| `hf/januar-3-senioren` | v33.180 | Der Senioren-Modus macht die Schrift wirklich grösser | 14 | `pr_text_jan2.md` |
| `hf/januar-4-suche-alltag` | v33.181 | Die Suche versteht Alltagswörter und Schweizer Namen | 34 | `pr_text_jan3.md` |
| `hf/januar-5-suche-bekanntes` | v33.182 | Die Suche zeigt zuerst, was die App kennt | 9 | `pr_text_jan3.md` |
| `hf/januar-6-baender` | v33.183 | Hinweisbänder liegen nicht mehr über Scanner und Lina | 10 | `pr_text_jan4.md` |
| `hf/januar-7-tasten` | v33.184 | Tasten heissen, was sie tun | 6 | `pr_text_jan5.md` |
| `hf/januar-8-quiz-2` | v33.185 | Eine Frage hat eine richtige Antwort | 20 | `pr_text_q2.md` |

Beim Offline-Schild und beim Senioren-Modus zählt der alte Stand mit. Beim Paket „Bekanntes“ blieb eine zehnte Gegenprobe grün (`fremd`): Für diese Regel fehlt noch ein Fall.

Alle berührten Prüfstände waren am 30.12.2026 grün, lokal und mit Chromium: auf `hf/infokarte-atelier` und auf `hf/januar-8-quiz-2`, dort `scan_check` mit 398 Fällen. `kalender_check` war einmal rot, als zu viel gleichzeitig lief, danach zweimal allein grün. Auf einem echten Telefon ist nichts davon geprüft.

Im Stapel steckt ein Commit „Platzhalter fuer den Formular-Fix der Austausch-Runde (#489)“ (`0fbf5a11`). Er gehört nie auf `main`: Der echte Fix ist seit dem 30.12.2026 mit #489 dort (v33.174).

## Zurückholen

Mit einem Klon von GreenScan in `$R` und einem neuen, leeren Ordner `$S`:

```bash
R=/pfad/zu/GreenScan; S=/pfad/zu/werk
```

```bash
git -C $R fetch origin claude/sicherung-hauptfunktionen-2026-12-30 && git -C $R worktree add --detach /tmp/sicherung FETCH_HEAD
```

```bash
bash /tmp/sicherung/werkstatt/einrichten.sh $S $R
```

Danach stehen die Zweige `hf/…` im Klon und in `$S` die Skripte und zehn Arbeitsbäume. Fehlt `node_modules` in `$R/scripts`, dort zuerst `npm ci` laufen lassen oder den Ordner als dritten Wert angeben. Die Skripte suchen Playwright und einen Parser hier: `/opt/node22/lib/node_modules/playwright`, `/opt/node-tools/node_modules/acorn`.

Wer nur einen Stand ansehen will, braucht die Werkstatt nicht. In einem Klon mit voller Geschichte genügt:

```bash
git -C $R fetch /tmp/sicherung/pakete.bundle '+refs/heads/hf/*:refs/heads/hf/*' && git -C $R log --oneline hf/quiz-1 -4
```

## Neu bauen

So entstanden die Stände, alles in einem Arbeitsbaum. Der Bau dauert unter einer Minute und gleicht den gesicherten Ständen bis auf Datumszeilen, die Datumsnamen zweier Statusdateien und eine Kommentarzeile mit dem Quellennachweis.

```bash
git -C $R worktree add -b werk/stapel $S/stapel 00811357d6634e003960b57b6acb8cffa4cd901f && ln -sfn $S/rn/scripts/node_modules $S/stapel/scripts/node_modules
```

```bash
bash $S/stapel2.sh $S/stapel 30.12.2026 174
```

```bash
export DATUM=30.12.2026 BB=f71ef62e14b8fa61ca8a790fd5ee169f90e466f0; bash $S/at/t/at_commit.sh 176 177 $(git -C $S/stapel rev-parse HEAD) 13 $S/stapel
```

```bash
export DATUM=05.01.2027; bash $S/jan_bau.sh $S/stapel $(git -C $S/stapel rev-parse HEAD) 177 && bash $S/q2_commit.sh 184 185 $(git -C $S/stapel rev-parse HEAD) 20 $S/stapel
```

**Auf einem neueren Stand** baut man Paket für Paket, jedes auf dem Kopf des Vorgängers:

```text
<paket>_commit.sh <alte Nummer> <neue Nummer> <Basis, volle ID> <Zahl der Gegenproben> <Arbeitsbaum>
DATUM=tt.mm.jjjj   Datum in den Texten (Pflicht)
BB=<volle ID>      Stand, gegen den _bump.js die Nummern prüft: der letzte Stand auf main, den der Zweig schon enthält
```

- Die Skripte: `q1_commit.sh`, `kz3/t/kz_commit.sh`, `sn/t/so_commit.sh`, `at/t/at_commit.sh`, `sm_`, `ob_`, `se_`, `su_`, `bz_`, `bd_`, `zt_commit.sh`, `q2_commit.sh`. Jedes setzt den Arbeitsbaum auf die Basis zurück und legt drei Commits an (Code · Texte und Nummern · Status), „Sorte 1“ fünf. Gepusht wird nie.
- `stapel2.sh` nimmt die Basis als vierten Wert. Ohne ihn baut es auf dem alten Kopf von #487.
- Die Patches suchen ihre Stellen im Text und halten an, wenn eine fehlt oder doppelt vorkommt. Das ist auf einem neueren Stand der normale Fall: Stelle ansehen, Anker im Patch anpassen, weiter.
- Danach die Gegenproben auf den neuen Bau umstellen, sonst messen sie weiter den gesicherten Stand:

```bash
bash $S/umstellen.sh kartei <letzter Commit des Pakets>
```

### PR-Texte

Quiz, Kartei, Sorte, Atelier (Marken `Q1`, `KZ`, `SO`, `AT`, `Q2`). Der letzte Wert ist der letzte Commit des Pakets:

```bash
bash $S/pr_fuell.sh $S/q1n $S/pr_text_q1.md Q1 174 65 3 "scan_check, quiz_check" $S/pr_q1_fertig.md hf/quiz-1
```

Januar 1 bis 5 füllt `bash $S/jan_prtext.sh <arbeitsbaum> suiten1="…" suiten2="…" kontrast="…"` aus `jan_bau.txt`, `jan_gegen_*.txt` und `sb320.txt`, `sb360.txt`, `sb412.txt`. Die `sb…`-Zahlen (Senioren-Modus) stammen vom 25.12. und müssen vorher neu gemessen werden, mit `se_breiten.js` je Breite und `se_kontrast.sh`. Die letzten zwei Zeilen jedes PR-Texts nennen die Sitzung und gehören angepasst.

## Gegenproben und Messungen

Jeder Schalter baut den Stand ohne eine Regel; ein Fall muss dann rot werden. Ohne Namen laufen alle, je nach Paket 10 bis 60 Minuten. Höchstens zwei bis drei Browser zugleich. Die Namen stehen im jeweiligen Patch.

| Paket | Aufruf | Ergebnis |
|---|---|---|
| Quiz 1 | `QW=$S/q1n bash $S/q1_gegen.sh 3 [name]` | `q1_gegen.txt` |
| Kartei | `bash $S/kz3/gegen.sh 2 [name …]`, Namen in `kz3/schalter.txt` | `kz3/gegen.txt` |
| Sorte | `bash $S/sn/gegen_so.sh 2 [name …]` | `sn/gegen_so.txt` |
| Atelier | `bash $S/at/gegen_at.sh 1 [name …]` | `at/gegen_at.txt` |
| Quiz 2 | `bash $S/q2_gegen5.sh 3 [name]` | `q2_gegen.txt` |
| Offline-Schild, Suche, Bekanntes, Bänder | `bash $S/jan_gegen.sh ob 2` (`su`, `bz`, `bd`), immer das ganze Paket | `jan_gegen_<paket>.txt` |
| Schmale Telefone | `bash $S/umstellen.sh sm hf/januar-1-schmale-telefone`, dann `bash $S/sm_gegen3.sh $S/ohne_sm neu eg ernte samml ueber titel` | Bildschirm |
| Senioren-Modus | `bash $S/umstellen.sh se hf/januar-3-senioren`, dann `P=1 bash $S/se_gegen_neu.sh $S/ohne_se` | `se_gegen_jan.txt` |
| Tasten | `bash $S/umstellen.sh zt hf/januar-7-tasten`, dann `bash $S/zt_gegen.sh $S/ohne_zt` (Namen) und `bash $S/zt_gegen_k.sh $S/ohne_zt` (Kontrast) | `zt_gegen.txt`, `zt_gegen_k.txt` |

Einzelne Fälle: `bash $S/einfall.sh scan probe $S/sng $S/sng/index.html '^SO5 '`. Ganze Prüfstände im Hintergrund: `bash $S/pool_neu.sh $S/at3 lauf1 2 scan robust sensorA sensorB sensorC`, danach `pool_lauf1.log`.

Warnt ein Paket irgendwo leiser als der Stand davor? Je Messung rund zwei Minuten. Kartei: `bash $S/kz3/bau.sh && bash $S/kz3/mess.sh`, Ergebnis in `kz3m/ausw_*.txt`: Die letzte Zeile muss „GIFTSTUFE VERLOREN: 0“ heissen. „LEISER“ zählt darüber auch Funde, deren „Noch nicht geprüft“ wegfällt, weil der alte Name jetzt zu einer geprüften, ungiftigen Art führt. Quiz 1: `bash $S/q1_mess.sh`, Ergebnis in `q1m/matrix.txt`, dort steht „leiser als vorher: 0“.

## Was vor dem Ausliefern noch zu tun ist

1. **Reihenfolge und Nummern** vergibt die Koordination in ihrer Warteschlange. Ohne „push frei“ dort geht nichts hinaus. Die Datei liegt auf ihrem Zweig:

   ```bash
   git -C $R fetch origin claude/quirky-ritchie-7fkc3f && git -C $R show FETCH_HEAD:docs/WARTESCHLANGE.md | head -60
   ```

2. **PR #487** kommt vor allen Paketen hier. Zweig `claude/happy-thompson-24l4uu`, Kopf `00811357`. Seine Nummer v33.173 trägt inzwischen ein anderer PR, die neue steht in der Warteschlange. Ist er an der Reihe, zieht dieser Aufruf `main` nach und stellt die Nummer um; danach genau ein Push:

   ```bash
   bash $S/dzf/zieh.sh <arbeitsbaum> <neue Nummer> <jjjj-mm-tt> <tt.mm.jjjj> origin/main
   ```

   Fernandos Ja gilt für die Sache, wie sie dort beschrieben ist. Ändert sich mehr, fragt die Koordination neu. Der Wortlaut der Release-Notiz ist abgesprochen und bleibt, wie er ist. Nach #487 warten drei Brett-Einträge: `2026-12-29-b4f13c70`, `2026-12-29-d88e49c5`, `2026-12-29-e561f282`.
3. **#489** ist auf `main` und bringt den echten Formular-Fix. Beim nächsten Bau fällt der Platzhalter-Block in `stapel2.sh` weg, und die Formular-Stellen von „Sorte 1“ brauchen neue Anker. Ins Pflanzen-Formular führt dort nur noch `_gsPflanzenFormular(p)`.
4. **Nach dem Gift-Paket S0** gibt es Textkonflikte mit „Sorte 1“ und einen neuen Prüffall. Alles dazu steht in `sn/t/nach_s0.md`. Die Messung der Kartei danach noch einmal fahren.
5. **#492** gibt dem Atelier neue Gattungen. Fünf davon haben keine flachen Laubblätter und gehören dann in `GS_AK_NICHT`; der Fall AT80 nennt sie beim Namen.
6. **Die Januar-Pakete** erst im Januar, neu gebaut auf dem dann gültigen Stand, mit den berührten Prüfständen davor.
7. Je PR ein Push, der letzte Commit trägt `[CF-Pages-Skip]`. Den PR legt die Koordination an; sie braucht den vollen Kopf und den PR-Text.
8. Kein Satz und keine Marke darf leiser warnen als auf `main`. Weniger warnen ist Fernandos Entscheidung.

Offene Fragen an Fernando, sie liegen bei der Koordination: Soll die App die Quelle der alten Namen (GBIF) sichtbar nennen? Darf eine Sorte einer essbaren Art „Essbar: Ja“ heissen?

## Quellen

Die Tabelle der alten lateinischen Namen (`kz3/tafel2.txt`, `kz3/alt.json`, im Code `GS_LAT_UMBENANNT`) ist abgeleitet aus: GBIF Secretariat (2023), GBIF Backbone Taxonomy, <https://doi.org/10.48580/d477p>, Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Abgefragt am 29.12.2026, für diese Artenliste ausgewählt und um rund 20 Namen von Hand ergänzt.

## Nicht dabei

- Drei Entwürfe, die auf eine Entscheidung von Fernando warten: Artnamen in vier Sprachen, „Foto bleibt ohne Empfang“, Sprachmodus.
- Zwei Entwürfe, deren Sache eine andere Sitzung übernommen hat: Backup zurückholen, Formular-Fix.

Dieser Zweig kann weg, sobald alle Pakete auf `main` sind. Löschen nur auf Fernandos Wort.
