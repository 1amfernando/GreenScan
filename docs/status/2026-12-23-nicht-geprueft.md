### 2026-12-23 - v33.142: Nicht geprüft heisst nicht ungiftig

**Anlass:** beim Messen für die Notfall-Erkennung stand „Tabak ✅“ in der Trefferliste. Die App sagte an acht Stellen etwas Beruhigendes
über Arten, die nie jemand geprüft hat. Der Koordinator hat die Anzeige als eigenen PR freigegeben, nach der Notfall-Erkennung.

**Gemessen auf v33.139:** 1'383 von 4'570 Einträgen kommen aus einer Buch-Einlese mit Giftstufe 0, die niemand geprüft hat. 1'381 davon
hiessen „Ungiftig“, darunter Tabak, Kaiserkrone und die Gelbe Narzisse. Die Artenseite sagte es schon richtig („Noch nicht geprüft“).

**Geändert:** eine Frage für alle Anzeigen, `_gsToxOffen`. Ein ungeprüfter Eintrag mit Stufe 0 heisst jetzt „Noch nicht geprüft“ (❔):
- in der Trefferliste, beim Eingrenzen, auf den Artkarten unter Linas Antwort, in der Menü-Suche und im Chat ohne Internet;
- in Linas Kontext: „Giftigkeit nicht geprüft“ statt „alle nicht giftig“, dazu der Auftrag, eine bekannte Giftwirkung zu nennen;
- im Quiz und beim Üben kommen diese Arten nicht mehr als Frage vor. Geübte Karten bleiben, ausser zu Giftstufe und Essbarkeit;
- in der Sammlung „Essbare“ und beim 🍽️-Symbol fallen 68 ungeprüfte Einträge weg.
Eine Warnung an einem ungeprüften Eintrag gilt weiter. Geprüfte Arten bleiben, wie sie waren.

**Geprüft:** `scan_check` „NG1“ hält das Zeichen an allen 4'570 Einträgen, Karten und Texte an Stichproben, in beide Richtungen: auf main
rot, 27 Gegenproben rot. Die fünf geschützten Funktionen sind byte-gleich mit main.

**Offen:** brett:2026-12-23-b520a232 (bekannte Giftpflanzen stehen ungeprüft oder gar nicht in der Liste; die Stufe braucht eine Flora, keinen Code).
**Nicht geprüft:** was die KI aus „Giftigkeit nicht geprüft“ macht (von hier antwortet kein Modell); ob einzelne der 1'383 Arten wirklich
giftig sind (das braucht eine Flora). Der Sammelsatz „… je nach Art verwendbar“ auf der Artenseite ist nicht angefasst, er gehört der Mac-Sitzung.
