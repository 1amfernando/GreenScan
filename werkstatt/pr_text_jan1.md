v33.@@SM@@ + v33.@@OB@@: Fenster passen auf schmale Telefone, und das Offline-Schild verdeckt nichts mehr

Zwei kleine Pakete, beide nur Darstellung, kein Tor. Jedes hat eigene Commits und lässt sich einzeln zurücknehmen.

@@COMMITS@@

---

## v33.@@SM@@ · Fenster passen auf schmale Telefone

**Was sich für dich ändert**

- **Ernte-Tracker, „Mehr Details“:** „Preis“ und „Käufer“ stehen auf dem Telefon untereinander. Vorher ragte „Käufer“ auf jedem Telefon hinaus, und beim Hineintippen rutschte das ganze Fenster zur Seite.
- **„Ohne Netz eingrenzen“:** „Gruppe“ und „Höhe“ sind auch bei 320 px ganz zu sehen.
- **„Meine Sammlungen“ und „Über GreenScan“:** Nichts läuft mehr rechts hinaus, auch nicht der Knopf „Anlegen“.
- **Lange Titel** brechen um, statt unter der Schliess-Taste zu liegen, in jedem Fenster.

**Warum es niemand gemeldet hat**

`touch_check` prüft seit v33.09 auch in Fenstern, ob etwas hinausragt. Er konnte dort nie rot werden. Als gewollte Seitwärts-Leiste galt jeder Vorfahre mit `overflow-x:auto`, und ein Fenster mit `overflow-y:auto` bekommt vom Browser auch waagrecht `auto`.

| `touch_check`, 412 und 320 px | Fenster | Stellen |
|---|---|---|
| alter Prüfstand, alte App | 84 | 0 (blind) |
| neuer Prüfstand, alte App | 122 | 36 |
| neuer Prüfstand, diese Änderung | 122 | 0 |

Neu sieht er auch abgeschnittenen Text und Text unter der Schliess-Taste, und er öffnet zusätzlich das Artenblatt, die Glocke und die Fenster hinter `_gsNlOpen`.

**Im Code**

- Berührte Funktionen, wegen Codex 28d: `openErnteTracking` (nur die zwei Felder „Preis“ und „Käufer“ samt ihrer Zeile), `gsCollectionsRefresh`, `gsBattleRenderList`, `gsOpenProfileSettings` (nur Stil). Dazu fünf Stilregeln.
- Kein Ablauf und kein Speicherweg geändert.
- 5 Gegenproben, jede einzeln rot. Bilder vorher und nachher bei 412 und 320 px angesehen.

---

## v33.@@OB@@ · Das Offline-Schild verdeckt nichts mehr

**Was sich für dich ändert**

- Ohne Empfang lag oben rechts ein Schild „Offline“, und zwar auf der Glocke, auf dem Menü und in jedem Fenster auf dem Schliessen. In Lina lag es auch auf „+ Neu“. Jetzt steht es in der Kopfleiste.
- Tippst du es an, sagt es in normalen Worten, was ohne Netz geht und wie viele Einträge aufs Hochladen warten. „Letzte Sync“ ist weg: Dahinter stand die Zeit des letzten Rezepte-Abrufs.
- In den Einstellungen stand ohne Empfang „Nicht eingeloggt“, auch wenn du angemeldet warst. Jetzt steht dort „Offline“.

**Im Code**

- Berührte Funktionen: `ensureBadge`, `render`, `gsShowConnDetail` (das Schild und sein Fenster) und `gsSyncStatusText`.
- Weisse Schrift auf dem Schild hat jetzt mindestens 5,7 zu 1 Kontrast (vorher 2,3 bis 4,5).
- Neuer Fall `nutzersicht_check` E29: 320, 360 und 412 px, je mit „Offline“, „1 offen“ und „12 offen“. Jeder Knopf der Kopfleiste ist an neun Punkten frei. 6 Gegenproben, jede einzeln rot.

---

**Geprüft:** Auf diesem Stand grün: @@SUITEN@@

**Nicht geprüft:** ein echtes Telefon, auch keines im Funkloch; Fenster, die Angaben brauchen und kein Öffner ohne Parameter erreicht (ausser dem Artenblatt).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
