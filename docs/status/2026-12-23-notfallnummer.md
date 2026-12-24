### 2026-12-23 - v33.139: Im Notfall steht die 145 bei Lina immer sichtbar da

**Auftrag (Koordinator, 23.12.2026):** die Notfallnummer hinter „👤 Profil" reparieren, vor allem anderen.

**Gemessen auf main d9f2dc16** (echter Tipp auf ➤ mit „Mein Kind hat Tollkirschen gegessen!", Lina antwortet erst nach 2 s):
- **Profil offen:** die Nummer kommt ins Gespräch, steht aber nie auf dem Bildschirm, weder solange Lina rechnet noch nach ihrer
  Antwort. Das gilt seit v33.116: Linas Fenster zeigt das Profil statt des Gesprächs, und Senden schloss es nicht.
- **Auch ohne Profil, auf kleinen Telefonen:** der Verlauf rollt bis „Lina denkt nach…". Auf 320×568 und 360×640 steht die Zeile mit der
  145 sofort über dem Rand, auf 375×667 nach Linas Antwort.

**Geändert:**
- Senden schliesst das Profil, bevor der Notfall-Block läuft (`_gsLinaAnsichtenZu`), ebenso „＋ Neu" und ein früheres Gespräch. Mit
  leerem Feld schliesst nichts, und kein anderes Fenster geht zu. Derselbe Wortlaut wie in der Foto-Brücke (PR 448).
- Nach einem Notfall beginnt Linas Fenster mit der Nummer, bis eine andere Frage kommt (`_gsLinaNotfallZeigen`). Die Marke dafür bleibt
  im Arbeitsspeicher; an die KI gehen weiter nur Rolle und Text.

**Geprüft:** auf fünf Telefongrössen (320×568 bis 412×915), mit kurzem und langem Verlauf, ist die 145 sofort, während Lina rechnet und
nach der Antwort zu sehen. `sensor_check` „Lina 30" misst es an den drei Ziffern auf dem Bildschirm, auch während einer früheren Frage und
ohne Netz: auf main rot, zwölf Gegenproben rot. Die fünf Gift- und KI-Funktionen sind byte-gleich mit main.
Prüfstände auf dem Kopf mit der Nummer grün: sensor (95), robust (68), i18n (24), nutzersicht (19), statik (10), auslieferung (9).

**Offen:** nichts zu diesem Fund. Als Nächstes dran: die Erkennung selbst (`_gsNotfallStufe`), sie liest viele echte Notfälle nicht und
„Kübel" als „übel".
**Nicht geprüft:** ein echtes Telefon mit offener Tastatur (das Fenster wird dann noch niedriger; gemessen ist ein Gesprächsfenster von
150 px Höhe in Chromium); Safari und Firefox.
