#!/usr/bin/env node
// android_check.js — haelt die App, was eine Android-App verspricht?
//
//   node scripts/android_check.js
//
// Anlass: Fernandos „Ich will es auch langsam als apk fuer Android sowie haben."
// Eine TWA (Trusted Web Activity) ist diese PWA in einer Android-Huelle. Alles,
// was im Browser funktioniert, funktioniert darin — mit EINER Ausnahme, und die
// ist die teuerste: der **Zurueck-Knopf** (und die Wischgeste) sprechen mit der
// Browser-History. Vor v33.43 gemessen:
//
//   0 Treffer auf history.pushState · 0 auf popstate · 0 auf history.back
//
// Das heisst: wer in der Android-App ein Fenster offen hat und zurueck drueckt,
// **schliesst die ganze App**. Rund vierzig Fenster, elf Tabs. Im Browser faellt
// das nicht auf (dort gibt es den Knopf nicht), auf dem Telefon bei jedem
// zweiten Handgriff.
//
// Die Regel dafuer gab es schon — sie hing nur an der falschen Taste: der
// Escape-Handler (v32.67) schliesst genau das oberste Fenster, und `gsGoBack`
// kennt den Tab-Stapel. `gsZurueck()` ist beides in EINER Funktion, an BEIDEN
// Ausloesern.
//
// Grenze: hier laeuft keine Android-Huelle. Geprueft ist die RECHNUNG — was die
// App auf ein `popstate` hin tut — nicht, wie sich ein echtes Geraet verhaelt.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');
const WURZEL = path.resolve(__dirname, '..');

const FAELLE = [
  {
    name: 'Der Zurück-Knopf erreicht die App · ein echtes popstate schliesst das Fenster',
    lauf: async () => {
      // WICHTIG: hier wird nicht gsZurueck() gerufen, sondern der ECHTE Weg
      // gegangen — history.back() → popstate → die App. Genau das tut der
      // Android-Knopf. Ein Fall, der die Funktion direkt ruft, misst die
      // Rechnung und nicht den Draht: die Gegenprobe „popstate hört nicht
      // mehr zu" blieb damit grün.
      if (typeof window.gsZurueck !== 'function')
        return { ok: false, warum: 'gsZurueck fehlt — in einer Android-App schliesst der Zurück-Knopf damit die ganze App' };
      switchTab('home');
      await new Promise(r => setTimeout(r, 250));
      openModal('scan-history-modal');
      await new Promise(r => setTimeout(r, 250));
      const m = document.getElementById('scan-history-modal');
      if (!m || !m.classList.contains('open')) return { ok: false, warum: 'das Fenster ging gar nicht auf' };
      history.back();
      await new Promise(r => setTimeout(r, 500));
      if (m.classList.contains('open')) return { ok: false, warum: 'ein echter Zurück-Druck (popstate) hat das offene Fenster nicht geschlossen' };
      return { ok: true, info: 'history.back() → popstate → Fenster zu' };
    },
  },
  {
    name: 'Die OBERSTE Schicht · nicht die erste, die gefunden wird',
    lauf: async () => {
      // Die Daten müssen die zwei denkbaren Regeln auseinanderziehen (v33.28):
      // zuerst ein gestapeltes Fenster (z 4000), dann ein Vollbild-Fenster mit
      // HÖHEREM z-index — in der Sammelreihenfolge steht das gestapelte VORNE.
      // „Die erste gefundene" und „die oberste" sind damit verschiedene Fenster.
      openModal('scan-history-modal');
      await new Promise(r => setTimeout(r, 60));
      const a = document.getElementById('scan-history-modal');
      const b = document.getElementById('modal-dq-ranking');   // Vollbild, z 5600
      if (!a || !b) return { ok: false, warum: 'die zwei Fenster gibt es nicht' };
      b.style.display = 'flex';
      await new Promise(r => setTimeout(r, 60));
      const za = parseInt(getComputedStyle(a).zIndex, 10) || 0;
      const zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
      if (!(zb > za)) return { ok: false, warum: 'der Fall trennt die Regeln nicht: z-index ' + za + ' vs. ' + zb };
      const was = gsZurueck();
      await new Promise(r => setTimeout(r, 400));
      const klagen = [];
      if (getComputedStyle(b).display !== 'none') klagen.push('das obere Fenster (z ' + zb + ') blieb offen — geschlossen wurde „' + was + '"');
      if (!a.classList.contains('open')) klagen.push('das untere Fenster (z ' + za + ') wurde mit geschlossen — ein Druck ist EINE Schicht');
      try { b.style.display = 'none'; closeModal('scan-history-modal'); } catch (_) {}
      await new Promise(r => setTimeout(r, 300));
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: 'z ' + zb + ' zu, z ' + za + ' offen' };
    },
  },
  {
    name: 'Eine Regel, zwei Auslöser · Escape und Zurück tragen dieselbe EINE Schicht ab',
    lauf: async () => {
      // Gemessen an der WIRKUNG, nicht am Quelltext: beide müssen dieselbe
      // Schicht abtragen. Zwei Regeln für dieselbe Frage sind ein Fehler,
      // der auf sein Datum wartet (v32.33).
      // Der Fall, an dem sich die alte und die neue Regel unterscheiden: ein
      // dynamischer Dialog UEBER einem gestapelten Fenster. Bis v33.42 schloss
      // Escape BEIDE in einem Druck (erst gsDismissOrphanOverlays, dann das
      // oberste Fenster) — ein Zurück-Druck ist EINE Schicht.
      const wirkung = async (ausloeser) => {
        openModal('scan-history-modal');
        await new Promise(r => setTimeout(r, 30));
        const dlg = document.createElement('div');
        dlg.id = 'gs-confirm-modal';
        dlg.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;';
        dlg.innerHTML = '<button class="modal-close-btn">x</button>';
        document.body.appendChild(dlg);
        await new Promise(r => setTimeout(r, 30));
        await ausloeser();
        await new Promise(r => setTimeout(r, 350));
        const s = [
          document.getElementById('scan-history-modal').classList.contains('open') ? 'fenster-offen' : 'fenster-zu',
          document.getElementById('gs-confirm-modal') ? 'dialog-offen' : 'dialog-zu',
        ].join('/');
        try { var d = document.getElementById('gs-confirm-modal'); if (d) d.remove(); } catch (_) {}
        try { closeModal('scan-history-modal'); } catch (_) {}
        await new Promise(r => setTimeout(r, 300));
        return s;
      };
      const esc = await wirkung(async () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      const zur = await wirkung(async () => { gsZurueck(); });
      const klagen = [];
      if (esc !== zur) klagen.push('Escape ergibt „' + esc + '", Zurück ergibt „' + zur + '" — zwei Regeln für dieselbe Frage');
      if (zur !== 'fenster-offen/dialog-zu') klagen.push('ein Druck trug „' + zur + '" ab — erwartet ist EINE Schicht (der Dialog), das Fenster bleibt');
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: 'beide: ' + esc };
    },
  },
  {
    name: 'Ohne Fenster · Zurück geht auf den vorigen Tab, von der Startseite gibt es nichts mehr',
    lauf: async () => {
      try { closeModal('scan-history-modal'); closeModal('modal-twin-scan'); } catch (_) {}
      await new Promise(r => setTimeout(r, 300));
      switchTab('home');
      await new Promise(r => setTimeout(r, 100));
      switchTab('wissen');
      await new Promise(r => setTimeout(r, 200));
      const vorher = (document.querySelector('.screen.active') || {}).id || '?';
      const was1 = gsZurueck();
      await new Promise(r => setTimeout(r, 250));
      const nachher = (document.querySelector('.screen.active') || {}).id || '?';
      const klagen = [];
      if (nachher === vorher) klagen.push('der Tab hat sich nicht geändert (' + vorher + ')');
      if (was1 !== 'tab') klagen.push('Rückgabe „' + was1 + '" statt „tab"');
      // Und von der Startseite aus: nichts mehr zu schliessen.
      switchTab('home');
      await new Promise(r => setTimeout(r, 200));
      const was2 = gsZurueck();
      if (was2 !== 'app') klagen.push('auf der Startseite ergibt Zurück „' + was2 + '" statt „app" — dann käme man nie aus der App heraus');
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: vorher + ' → ' + nachher + ' („tab"), Startseite → „app"' };
    },
  },
  {
    name: 'Der Verlauf wächst nicht · zehnmal öffnen und schliessen',
    lauf: async () => {
      if (typeof window._gsHistSync !== 'function')
        return { ok: false, warum: '_gsHistSync fehlt — ohne History-Eintrag erreicht der Zurück-Knopf die App gar nicht' };
      switchTab('home');
      await new Promise(r => setTimeout(r, 200));
      _gsHistSync();
      await new Promise(r => setTimeout(r, 100));
      const start = history.length;
      for (let i = 0; i < 10; i++) {
        openModal('scan-history-modal');
        await new Promise(r => setTimeout(r, 60));
        closeModal('scan-history-modal');
        await new Promise(r => setTimeout(r, 260));
      }
      const ende = history.length;
      if (ende - start > 1) return { ok: false, warum: 'der Verlauf wuchs um ' + (ende - start) + ' Einträge (10 Öffnungen) — jeder davon ist ein Zurück-Druck ins Leere' };
      return { ok: true, info: 'history.length ' + start + ' → ' + ende };
    },
  },
  {
    name: 'Per X geschlossen · der Verlauf steht danach wieder auf dem Grundeintrag',
    lauf: async () => {
      // Wer ein Fenster über sein X schliesst, hat den Zurück-Eintrag nicht
      // verbraucht. Ohne Entschärfung kostet der nächste Druck nichts —
      // er schliesst das Fenster, das schon zu ist.
      // Gemessen wird der VERLAUF, nicht die Wirkung von gsZurueck: wer ein
      // Fenster über sein X schliesst, hat den Eintrag nicht verbraucht.
      // Bleibt er stehen, kostet der nächste Druck nichts. Sichtbar ist das
      // an `history.state` — der Grundeintrag trägt gsBack 0 (bis v33.120: null).
      switchTab('home');
      await __bis(() => __tiefe() === 0, 2000);
      const grund = JSON.stringify(history.state);
      openModal('scan-history-modal');
      await __bis(() => JSON.stringify(history.state) !== grund);
      const offen = JSON.stringify(history.state);
      if (offen === grund) return { ok: false, warum: 'beim Öffnen kam kein Verlaufs-Eintrag dazu (state blieb ' + grund + ')' };
      closeModal('scan-history-modal');           // per X, nicht per Zurück
      await __bis(() => JSON.stringify(history.state) === grund);   // im zweiten Takt, rund 0,25 s
      const danach = JSON.stringify(history.state);
      if (danach !== grund)
        return { ok: false, warum: 'nach dem Schliessen per X steht der Verlauf auf ' + danach + ' statt auf dem Grundeintrag ' + grund + ' — der nächste Zurück-Druck wäre einer ins Leere' };
      return { ok: true, info: 'Grund ' + grund + ' → offen ' + offen + ' → nach X wieder ' + grund };
    },
  },
  {
    // v33.126. Chrome überspringt Verlaufs-Einträge, die eine Seite nach einem Zurück OHNE neuen Tipp anlegt — und mit
    // ihnen alle anderen derselben Seite. Bis v33.120 stand genau EIN Eintrag da, nach jedem Zurück neu angelegt: der
    // zweite Druck hintereinander schloss auf Android die App. Gemessen: die Wirkung je Druck UND jedes pushState danach.
    name: 'Mehrmals Zurück hintereinander · jeder Druck nimmt eine Schicht, ohne neuen Verlaufs-Eintrag',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms));
      const tipp = () => { window._gsHistTipp = true; };   // im Prüfstand tippt niemand
      const klagen = [], echt = history.pushState;
      let neue = 0, zaehlt = false;
      history.pushState = function () { if (zaehlt) neue++; return echt.apply(history, arguments); };
      const dlg = document.createElement('div');
      dlg.id = 'gs-pruef-dialog'; dlg.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;';
      try {
        switchTab('home'); await warte(300); await __bis(() => __tiefe() === 0);
        tipp(); switchTab('favs'); await __bis(() => __tiefe() === 1);
        tipp(); openModal('scan-history-modal'); await __bis(() => __tiefe() === 2);
        tipp(); document.body.appendChild(dlg); gsRegisterOverlay(dlg); await __bis(() => __tiefe() === 3);
        const ist = () => [!!document.getElementById('gs-pruef-dialog'), document.getElementById('scan-history-modal').classList.contains('open'), _gsCurrentTab === 'favs'].map(Number).join('');
        if (ist() !== '111') return { ok: false, warum: 'die drei Schichten stehen nicht (' + ist() + ') — der Fall misst nichts' };
        zaehlt = true;
        for (const soll of ['011', '001', '000']) {
          if (!history.state || !(history.state.gsBack >= 1)) { klagen.push('vor dem Druck zu ' + soll + ' steht der Verlauf auf dem Grundeintrag — der Druck verliesse die App'); break; }
          history.back(); await __bis(() => ist() === soll); await warte(300);
          if (ist() !== soll) klagen.push('nach dem Druck steht ' + ist() + ' statt ' + soll + ' (Dialog/Fenster/Tab)');
        }
        if (neue) klagen.push(neue + '× pushState ohne Tipp nach einem Zurück — Chrome überspringt danach ALLE Einträge der App');
        if (!klagen.length && !(history.state && history.state.gsBack === 0)) klagen.push('am Ende steht der Verlauf auf ' + JSON.stringify(history.state) + ' statt auf dem Grundeintrag');
      } finally {
        history.pushState = echt;
        try { dlg.remove(); closeModal('scan-history-modal'); switchTab('home'); } catch (_) {}
        await warte(700);
      }
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 3).join(' · ') };
      return { ok: true, info: '3 Schichten, 3 Drucke, 0 neue Einträge' };
    },
  },
  {
    // Bei offenem „Mehr“ wechselte Zurück den Tab darunter, auf der Startseite schloss es die App. Ein Vollbild auf der
    // Startseite hatte ebenfalls keinen Eintrag: es schaltet nur sein `display`, das meldete niemand.
    name: 'Menü und Vollbild · Zurück schliesst sie, auf der Startseite wie auf einem Tab, und der Tab bleibt',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms));
      const klagen = [];
      const FENSTER = [
        ['„Mehr“', () => openMainMenu(), () => document.getElementById('main-menu').classList.contains('open'), () => closeMainMenu()],
        ['Tagesquiz', () => { document.getElementById('modal-daily-quiz').style.display = 'flex'; }, () => getComputedStyle(document.getElementById('modal-daily-quiz')).display !== 'none', () => closeDailyQuiz()],
      ];
      for (const tab of ['home', 'favs']) for (const [wort, auf, offen, zu] of FENSTER) {
        const unten = tab === 'home' ? 0 : 1;
        switchTab('home'); await warte(300); await __bis(() => __tiefe() === 0);
        window._gsHistTipp = true; if (unten) { switchTab(tab); await __bis(() => __tiefe() === 1); }
        const oeffne = async () => { window._gsHistTipp = true; auf(); await __bis(offen); await __bis(() => __tiefe() === unten + 1); };   // das Menü öffnet erst im nächsten Bild
        await oeffne();
        const wo = wort + ' auf ' + tab;
        if (!offen()) { klagen.push(wo + ' ging nicht auf — der Fall misst nichts'); continue; }
        const vor = (history.state && history.state.gsBack) || 0;
        if (vor < (tab === 'home' ? 1 : 2)) { klagen.push(wo + ': Verlaufs-Tiefe ' + vor + (vor ? '' : ' — Zurück verlässt die App')); zu(); await warte(500); continue; }
        history.back(); await __bis(() => !offen()); await warte(300);
        if (offen()) klagen.push(wo + ' blieb nach Zurück offen');
        if (_gsCurrentTab !== tab) klagen.push(wo + ': Zurück wechselte auf ' + _gsCurrentTab);
        if (offen()) { zu(); await warte(400); }
        // und per eigenem Knopf geschlossen: der Eintrag geht mit
        await oeffne(); zu();
        await __bis(() => __tiefe() === vor - 1); await warte(300);
        const nach = (history.state && history.state.gsBack) || 0;
        if (nach !== vor - 1) klagen.push(wo + ': per Knopf geschlossen bleibt die Tiefe ' + nach + ' statt ' + (vor - 1) + ' — ein Druck ins Leere');
      }
      try { closeMainMenu(); switchTab('home'); } catch (_) {}
      await warte(700);
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 4).join(' · ') };
      return { ok: true, info: '2 Fenster × 2 Tabs, je Zurück und eigener Knopf' };
    },
  },
  {
    // Das Menü gleitet 300 ms aus, ein Vollbild blendet 200 ms: ein schneller zweiter Druck traf dieselbe Schicht noch einmal.
    name: 'Zweimal schnell Zurück · der zweite Druck gilt der Schicht darunter',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms));
      switchTab('home'); await warte(300); await __bis(() => __tiefe() === 0);
      window._gsHistTipp = true; switchTab('favs'); await __bis(() => __tiefe() === 1);
      window._gsHistTipp = true; document.getElementById('modal-daily-quiz').style.display = 'flex'; await __bis(() => __tiefe() === 2);
      const eins = gsZurueck(); await warte(60); const zwei = gsZurueck();
      await __bis(() => getComputedStyle(document.getElementById('modal-daily-quiz')).display === 'none' && _gsCurrentTab === 'home');
      const zu = getComputedStyle(document.getElementById('modal-daily-quiz')).display === 'none', tab = _gsCurrentTab;
      try { closeDailyQuiz(); switchTab('home'); } catch (_) {}
      await warte(300); await __bis(() => __tiefe() === 0);
      if (eins !== 'vollbild' || zwei !== 'tab' || !zu || tab !== 'home') return { ok: false, warum: 'erster Druck „' + eins + '“, zweiter „' + zwei + '“, Quiz ' + (zu ? 'zu' : 'offen') + ', Tab ' + tab };
      // „Zu Garten“ schliesst den Steckbrief und öffnet gleich danach Tab und Formular. Ging der Eintrag des Steckbriefs dazwischen
      // schon zurück, galt der Tipp nicht mehr: Ein Eintrag fehlte, und ein Doppeldruck verliess die App bei offenem Tab.
      const art = DB[0].id;
      _gsHistOben = _gsHistTiefe; window._gsHistTipp = true; openDetail(art); await __bis(() => __tiefe() === 1); await warte(300);
      const vorher = __tiefe(); window._gsHistTipp = true; gsAddSpeciesToGarden(art);
      await __bis(() => document.getElementById('modal-addplant').classList.contains('open')); await __bis(() => __tiefe() === 2); await warte(400);
      const nachher = __tiefe(), offen = _gsZurueckSchichten().length + ' Fenster, Tab ' + _gsCurrentTab;
      try { closeModal('modal-addplant'); switchTab('home'); } catch (_) {}
      await warte(300); await __bis(() => __tiefe() === 0);
      if (vorher !== 1 || nachher !== 2) return { ok: false, warum: '„Zu Garten“: ' + offen + ', aber ' + nachher + ' Einträge im Verlauf statt 2 (davor ' + vorher + ' statt 1)' };
      return { ok: true, info: 'Quiz zu, dann Startseite · „Zu Garten“: zwei Schichten, zwei Einträge' };
    },
  },
  {
    // Nachgestellt am 22.12.2026: brauchte der Browser laenger als eine Sekunde fuer einen eigenen Schritt, kam derselbe
    // Schritt ein zweites Mal. Beide zaehlten, und die App verliess sich selbst. Gemessen auf beiden Wegen: mit und ohne
    // Navigation-API (aeltere Safari). Ein Schritt vor den Grundeintrag wird gezaehlt statt ausgefuehrt.
    name: 'Träger Browser · ein eigener Schritt im Verlauf zählt nur einmal, die App schliesst sich nicht selbst (v33.126)',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms)), tiefe = () => (history.state && history.state.gsBack) || 0;
      const go = history.go, nav = window.navigation, trav = nav && nav.traverseTo, f = [], info = [];
      for (const ohne of [false, true]) {
        switchTab('home'); await warte(300); await __bis(() => __tiefe() === 0 && !_gsHistUnterwegs); await warte(300);
        _gsHistOben = _gsHistTiefe;             // ohne alten Eintrag nach vorn: gemessen wird EIN Schritt zurueck
        let raus = 0, rufe = 0;
        history.go = n => { rufe++; setTimeout(() => { if (tiefe() + n < 0) raus++; else go.call(history, n); }, 1600); };
        if (trav) nav.traverseTo = k => { rufe++; const p = warte(1600).then(() => trav.call(nav, k).committed); return { committed: p, finished: p }; };
        if (ohne) Object.defineProperty(window, 'navigation', { configurable: true, value: undefined });
        try {
          window._gsHistTipp = true; openModal('scan-history-modal'); await __bis(() => tiefe() === 1);
          const offen = tiefe(), wo = ohne ? 'ohne Navigation-API' : 'wie der Browser ist';
          closeModal('scan-history-modal');
          for (let i = 0; i < 60 && tiefe(); i++) await warte(100);
          await warte(1900);                    // ein zweiter Schritt kaeme jetzt
          if (offen !== 1) f.push(wo + ': beim Öffnen stand der Verlauf auf ' + offen);
          if (tiefe() !== 0 || raus || rufe !== 1) f.push(wo + ': ' + rufe + ' Schritte verlangt, ' + raus + '× aus der App hinaus, Verlauf auf ' + tiefe());
          if (_gsHistTipp) f.push(wo + ': nach dem eigenen Schritt gilt der alte Tipp weiter — der nächste Eintrag wäre einer ohne Tipp, Chrome überspringt dann alle');
          info.push(wo + ' ' + rufe + ' Schritt');
        } finally {
          history.go = go; if (trav) nav.traverseTo = trav;
          if (ohne) Object.defineProperty(window, 'navigation', { configurable: true, value: nav });
        }
      }
      await warte(300);
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: info.join(', ') };
    },
  },
  {
    // Fenster, die am <body> entstehen und die Regel nicht kannte: Zurück wechselte den Tab UNTER ihnen. Und versteckt
    // geschlossene (Galerie, Wetterwarnungen) zählten weiter als offen — der nächste Druck verpuffte.
    name: 'Fenster am body · Pläne, Baum-Planer, Galerie: Zurück schliesst sie, und zu ist zu, auch über den eigenen Knopf',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms));
      const klagen = [];
      const sicht = id => { const e = document.getElementById(id); return !!(e && e.style.display !== 'none' && (e.getClientRects().length || (e.firstElementChild && e.firstElementChild.getClientRects().length))); };
      const FENSTER = [
        ['Meine Pläne', 'gs-plans-screen', () => gsPlansOpen()],
        ['Baum-Planer', 'tree-planner-screen', () => gsOpenTreePlanner()],
        ['Fotogalerie', 'gs-gallery-overlay', () => gsOpenPhotoGallery()],
      ];
      let gemessen = 0;
      for (const [wort, id, auf] of FENSTER) {
        switchTab('home'); await warte(250); window._gsHistTipp = true; switchTab('favs'); await warte(250);
        window._gsHistTipp = true; try { const v = auf(); if (v && v.catch) v.catch(() => {}); } catch (e) { klagen.push(wort + ': ' + e.message); continue; }
        await __bis(() => sicht(id)); await warte(200);
        if (!sicht(id)) { klagen.push(wort + ' (#' + id + ') ging nicht auf — der Fall misst nichts'); continue; }
        gemessen++;
        const was = gsZurueck(); await __bis(() => !sicht(id), 3000); await warte(200);
        if (sicht(id)) klagen.push(wort + ' blieb offen (Zurück ergab „' + was + '“)');
        if (_gsCurrentTab !== 'favs') klagen.push(wort + ': Zurück wechselte auf ' + _gsCurrentTab);
        const e = document.getElementById(id); if (e && sicht(id)) e.remove();
        if (_gsCurrentTab === 'favs') { const n = gsZurueck(); if (n !== 'tab') klagen.push(wort + ' ist zu, der nächste Druck ergab trotzdem „' + n + '“'); await warte(450); }
      }
      for (const [wort, auf, zu] of [['Fotogalerie', () => gsOpenPhotoGallery(), () => gsClosePhotoGallery()], ['Wetterwarnungen', () => gsOpenWeatherAlerts(), () => gsCloseWeatherAlerts()]]) {
        switchTab('home'); await warte(250); window._gsHistTipp = true; switchTab('favs'); await warte(250);
        const vor = _gsZurueckSchichten().length; auf(); await __bis(() => _gsZurueckSchichten().length === vor + 1); await warte(200);
        if (_gsZurueckSchichten().length !== vor + 1) { klagen.push(wort + ' ging nicht auf — der Fall misst nichts'); continue; }
        zu(); await __bis(() => _gsZurueckSchichten().length === vor, 3000);
        const n = gsZurueck(); if (n !== 'tab') klagen.push(wort + ' über ihren Knopf zu, der nächste Druck ergab „' + n + '“'); await warte(450);
        gemessen++;
      }
      try { switchTab('home'); } catch (_) {}
      await warte(600);
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 4).join(' · ') };
      return { ok: true, info: gemessen + ' Fenster' };
    },
  },
  {
    // #app ist ein eigener Stapel auf Ebene 0: ein Fenster darin ging HINTER jedem Vollbild am <body> auf —
    // Pilzsaison → Pilzkarte, Galerie → „In Datenbank öffnen“. Man tippte, und nichts geschah.
    name: 'Fenster aus einem Vollbild · es liegt vorn, danach ist das Vollbild wieder da, und der Tab-Wechsel räumt beides auf',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms));
      const klagen = [];
      const bild = document.createElement('div');
      bild.id = 'gs-pruef-vollbild'; bild.style.cssText = 'position:fixed;inset:0;z-index:7000;background:#eef7ee;display:flex;';
      const oben = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !e ? '?' : e.closest('#gs-pruef-vollbild') ? 'Vollbild' : e.closest('#scan-history-modal') ? 'Fenster' : (e.id || e.tagName); };
      try {
        switchTab('home'); await warte(300);
        document.body.appendChild(bild); gsRegisterOverlay(bild); await warte(200);
        const m = document.getElementById('scan-history-modal');
        if (!m.closest('#app')) return { ok: false, warum: 'scan-history-modal liegt nicht in #app — der Fall misst nichts' };
        openModal('scan-history-modal'); await __bis(() => oben() === 'Fenster', 3000);
        if (oben() !== 'Fenster') klagen.push('in der Mitte liegt „' + oben() + '“ statt des geöffneten Fensters');
        const was = gsZurueck(); await __bis(() => !m.classList.contains('open') && oben() === 'Vollbild', 3000);
        if (was !== 'modal' || m.classList.contains('open')) klagen.push('Zurück nahm „' + was + '“ statt des Fensters');
        if (oben() !== 'Vollbild') klagen.push('nach dem Schliessen liegt „' + oben() + '“ statt des Vollbilds');
        openModal('scan-history-modal'); await warte(300);
        switchTab('favs'); await __bis(() => !document.getElementById('gs-pruef-vollbild'), 3000);
        if (document.getElementById('gs-pruef-vollbild')) klagen.push('nach einem Tab-Wechsel steht das Vollbild noch da');
        closeModal('scan-history-modal');
      } finally { try { bild.remove(); closeModal('scan-history-modal'); switchTab('home'); } catch (_) {} await warte(600); }
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 3).join(' · ') };
      return { ok: true, info: 'Fenster vorn, Vollbild danach wieder da' };
    },
  },
  {
    // Ein Fenster bekam früher EINMAL eine Ebene und behielt sie: Nach etwas Benutzung ging „Art → Rezept“ hinter der Art auf. „Ähnliche
    // Arten“ (zu, nach 100 ms wieder auf) liess ein unsichtbares Fenster stehen. Und Zurück schloss das Fenster UNTER einem Dialog.
    // Gemessen, wo getippt wird.
    name: 'Fenster-Ordnung · was zuletzt aufgeht, liegt vorn und ist zu sehen, Zurück nimmt immer das vorderste (v33.126)',
    lauf: async () => {
      const W = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), f = [];
      const A = 'detail-modal', B = 'modal-recipe-detail', V = 'modal-scan-history-full', D = 'gs-pruef-oben', P = 'modal-profile', L = 'modal-light';
      const oben = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight - 40); return e ? [A, B, V, D, P, L].find(id => e.closest('#' + id)) || e.id || e.tagName : '—'; };
      const soll = async (was, id) => { await __bis(() => oben() === id, 2500); if (oben() !== id) f.push(was + ': vorn liegt „' + oben() + '“ statt „' + id + '“'); };
      const dialog = z => { const d = document.createElement('div'); d.id = D; d.style.cssText = 'position:fixed;inset:0;display:flex;background:#fff;z-index:' + z; document.body.appendChild(d); gsRegisterOverlay(d); };
      const zu = async () => { [A, B, P].forEach(id => closeModal(id)); closeScanHistoryFull(); closeLightMeter(); if ($(D)) gsDismissOverlay($(D)); await W(350); };
      const auf = async (...ids) => { for (const id of ids) { openModal(id); await W(40); } };
      const zurueck = async () => { gsZurueck(); await W(450); };
      try {
        switchTab('home'); await W(350);
        for (const id of [B, A]) { await auf(id); closeModal(id); await W(260); }        // je einmal ALLEIN offen: danach trugen beide dieselbe Zahl
        await auf(A, B); await soll('Art → Rezept', B); await zurueck(); await soll('dann Zurück', A);
        await auf(B, A); await soll('Art → Rezept → andere Art', A); await zurueck(); await soll('dann Zurück', B); await zu();
        await auf(A); closeModal(A); await W(100); await auf(A); await W(300);
        $(A).getAnimations().forEach(a => { try { a.finish(); } catch (_) {} });
        const sicht = getComputedStyle($(A)).opacity; if (sicht !== '1') f.push('zu und gleich wieder auf: Deckkraft ' + sicht + ' — offen, unsichtbar, und es fängt jeden Tipp ab'); await zu();
        openScanHistoryFull(); await W(120); closeScanHistoryFull(); await W(60); openScanHistoryFull(); await W(350); await soll('Scan-Verlauf zu und gleich wieder auf', V);
        await auf(A); await soll('Scan-Verlauf → Art', A);
        openLightMeter(); await W(300); await soll('Scan-Verlauf → Art → Lichtmesser', L); await zurueck(); await soll('dann Zurück', A); await zurueck(); await soll('noch einmal Zurück', V); await zu();
        await auf(A); dialog(4000); await W(40); await soll('Fenster → Dialog am body', D); await zurueck(); if ($(D)) f.push('Zurück liess den vorderen Dialog stehen'); await soll('dann Zurück', A); await zu();
        await auf(A); dialog(7000); await auf(P); await soll('Fenster → Dialog → Anmeldung', P); closeModal(P); await W(260); await soll('Anmeldung zu, das erste Fenster noch offen', D); await zu();
        await auf(B); _gsTippZeit = Date.now(); openModal(A); switchTab('favs'); await W(350);   // ein Tipp, der ein Fenster öffnet UND den Tab wechselt
        if ($(B).classList.contains('open')) f.push('nach dem Tab-Wechsel liegt das alte Fenster über dem neuen Tab');
        if (!$(A).classList.contains('open')) f.push('der Tab-Wechsel schloss auch das eben geöffnete Fenster');
      } catch (e) { f.push('Ausnahme: ' + e.message); }
      finally { try { _gsTippZeit = 0; await zu(); switchTab('home'); } catch (_) {} await W(600); }
      return f.length ? { ok: false, warum: f.slice(0, 6).join(' · ') } : { ok: true, info: '9 Folgen, je mit Zurück' };
    },
  },
  {
    // Die Liste, damit die Klasse nicht wiederkommt: jedes flächige Fenster, das an <body> gehängt wird, ist angemeldet
    // (gsRegisterOverlay), steht in GS_DISMISSIBLE_OVERLAYS oder hier mit Grund.
    name: 'Fenster am body · jedes ist der Zurück-Regel bekannt oder mit Grund ausgenommen',
    lauf: async (QUELLE) => {
      const GRUND = {
        'gs-tutorial': 'eigener Ablauf in Schritten', 'gs-mushroom-danger': 'Giftwarnung, muss bestätigt werden',
        'gs-auth-pflicht-modal': 'Anmelde-Schranke',
        'modal-map-season': 'öffnet über openModal, zählt als .modal-overlay.open',
      };
      const Z = QUELLE.split('\n'), frei = [], ohne = [];
      let n = 0;
      Z.forEach((zeile, k) => {
        const m = zeile.match(/document\.body\.appendChild\((\w+)\)/); if (!m) return;
        const v = m[1], vor = Z.slice(Math.max(0, k - 70), k + 1).join('\n'), nach = Z.slice(k, k + 45).join('\n');
        const nah = vor + '\n' + Z.slice(k + 1, k + 4).join('\n');   // manche setzen den Stil erst danach
        const css = [...nah.matchAll(new RegExp('\\b' + v + '\\.(?:style\\.cssText|className)\\s*=\\s*[\'"]([^\'"]{0,200})', 'g'))].map(x => x[1].replace(/\s/g, ''));
        if (css.some(c => /pointer-events:none/.test(c))) return;     // Konfetti fängt keinen Tipp
        if (!css.some(c => /inset:0|modal|overlay/.test(c)) && !/position:fixed;inset:0;z-index:\d/.test(vor)) return;
        n++;
        const id = ([...vor.matchAll(new RegExp('\\b' + v + '\\.id\\s*=\\s*[\'"]([\\w-]+)', 'g'))].pop() || [])[1] || '?';
        if (new RegExp('gsRegisterOverlay\\(\\s*' + v + '\\b').test(vor.slice(-2500) + nach) || GS_DISMISSIBLE_OVERLAYS.indexOf(id) >= 0) return;
        if (GRUND[id]) frei.push(id); else ohne.push(id + ' (Zeile ' + (k + 1) + ')');
      });
      if (n < 30) return { ok: false, warum: 'nur ' + n + ' Fenster gefunden — das Muster greift nicht mehr' };
      if (ohne.length) return { ok: false, warum: ohne.length + ' Fenster kennt die Zurück-Regel nicht: ' + ohne.slice(0, 8).join(', ') };
      return { ok: true, info: n + ' Fenster, ' + frei.length + ' mit Grund ausgenommen' };
    },
  },
  {
    name: 'Ein Prädikat für „läuft als App" · android-app:// zählt, und es gibt kein zweites daneben',
    lauf: async (QUELLE) => {
      if (typeof window.gsLaeuftAlsApp !== 'function')
        return { ok: false, warum: 'gsLaeuftAlsApp fehlt — es gab zwei Prädikate, und nur eines kannte die Android-Hülle' };
      const klagen = [];
      // Der TWA-Fall: kein display-mode standalone, aber der Referrer sagt es.
      const echtMM = window.matchMedia;
      try {
        window.matchMedia = function () { return { matches: false, addEventListener: function () {}, addListener: function () {} }; };
        Object.defineProperty(document, 'referrer', { configurable: true, get: function () { return 'android-app://ch.greenscan.app'; } });
        if (gsLaeuftAlsApp() !== true) klagen.push('android-app:// wird nicht als App erkannt');
        Object.defineProperty(document, 'referrer', { configurable: true, get: function () { return 'https://green-scan.ch/'; } });
        if (gsLaeuftAlsApp() !== false) klagen.push('ein gewöhnlicher Browser-Aufruf gilt als App');
      } finally { window.matchMedia = echtMM; }
      // Und keine zweite Rechnung daneben.
      const roh = QUELLE.replace(/^\s*\/\/.*$/gm, '');
      const zweite = (roh.match(/referrer\s*\.\s*startsWith\s*\(\s*['"]android-app/g) || []).length;
      const standalone = (roh.match(/display-mode:\s*standalone/g) || []).length;
      if (zweite > 1) klagen.push(zweite + ' Stellen prüfen android-app:// selbst');
      if (standalone > 2) klagen.push(standalone + ' Stellen prüfen display-mode:standalone selbst — das gehört in gsLaeuftAlsApp');
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: 'android-app:// → App · Browser → kein App · ' + standalone + ' display-mode-Stellen' };
    },
  },
  {
    name: 'Vollbild-Fenster · auch das Tagesquiz lässt sich zurück-schliessen, und die Liste ist die Prüfung',
    lauf: async (QUELLE) => {
      const klagen = [];
      if (!Array.isArray(window.GS_VOLLBILD_OVERLAYS))
        return { ok: false, warum: 'GS_VOLLBILD_OVERLAYS fehlt — neun Vollbild-Fenster (Tagesquiz, „Ueben", Lichtmesser …) erreicht weder Escape noch der Zurück-Knopf' };
      // a) jeder Eintrag löst auf
      GS_VOLLBILD_OVERLAYS.forEach(function (v) {
        if (!document.getElementById(v.id)) klagen.push(v.id + ': Element gibt es nicht');
        if (typeof window[v.zu] !== 'function') klagen.push(v.id + ': Schliess-Funktion ' + v.zu + ' löst nicht auf');
      });
      // b) die Liste ist vollständig: jedes Vollbild-Overlay im HTML ist
      //    entweder ein .modal-overlay, steht in der Liste, oder hat einen Grund.
      const bekannt = {};
      GS_VOLLBILD_OVERLAYS.forEach(function (v) { bekannt[v.id] = 1; });
      Object.keys(window.GS_VOLLBILD_OHNE_ZURUECK || {}).forEach(function (k) { bekannt[k] = 1; });
      const re = /<div([^>]{0,600}?)>/g; let m; const fehlend = [];
      while ((m = re.exec(QUELLE))) {
        const a = m[1];
        if (!/position:\s*fixed/.test(a) || !/inset:\s*0/.test(a)) continue;
        const id = (a.match(/id="([a-z0-9_-]+)"/i) || [])[1];
        if (!id) continue;
        const cls = (a.match(/class="([^"]*)"/) || [])[1] || '';
        if (/modal-overlay|overlay-modal/.test(cls)) continue;
        if (!bekannt[id]) fehlend.push(id);
      }
      if (fehlend.length) klagen.push(fehlend.length + ' Vollbild-Fenster in keiner Liste: ' + fehlend.join(', '));
      // c) und es wirkt wirklich: das Tagesquiz aufmachen und zurück
      const q = document.getElementById('modal-daily-quiz');
      if (q) {
        q.style.display = 'flex';
        await new Promise(r => setTimeout(r, 60));
        const was = gsZurueck();
        await new Promise(r => setTimeout(r, 350));
        if (was !== 'vollbild') klagen.push('das Tagesquiz ergibt „' + was + '" statt „vollbild"');
        if (getComputedStyle(q).display !== 'none') { klagen.push('das Tagesquiz blieb offen'); try { q.style.display = 'none'; } catch (_) {} }
      }
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 3).join(' · ') };
      return { ok: true, info: GS_VOLLBILD_OVERLAYS.length + ' in der Liste · ' + Object.keys(window.GS_VOLLBILD_OHNE_ZURUECK || {}).length + ' mit Grund ausgenommen · Tagesquiz zu' };
    },
  },
  {
    // Gemessen am 11.11.2026: Rezeptfotos oeffneten per window.open — im
    // Browser ein neuer Tab, in der Android-App der Browser des Telefons (die
    // App wird verlassen), bei einem blob:/data:-Foto „kein Ziel". Die
    // Foto-Ansicht ist EINE Schicht der Zurueck-Regel: sie liegt ueber dem
    // Rezept, und ein Druck nimmt genau sie ab.
    name: 'Foto-Ansicht · ein Rezeptfoto öffnet IN der App — Zurück, Escape und ✕ nehmen genau diese eine Schicht ab',
    lauf: async () => {
      const warte = (ms) => new Promise(r => setTimeout(r, ms));
      // Ein Foto, das GRÖSSER ist als der Bildschirm (1600×1200 auf 412×915) —
      // sonst misst „passt ganz hinein“ nichts: ein 8×6-Bild passt immer.
      const KLEIN = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAEUlEQVR4nGPQqzXCihgGUgIAJFopcWysNWAAAAAASUVORK5CYII=';   // 8×6, grün
      const leinwand = document.createElement('canvas');
      leinwand.width = 1600; leinwand.height = 1200;
      const stift = leinwand.getContext('2d');
      stift.fillStyle = '#2e7d32'; stift.fillRect(0, 0, 1600, 1200);
      stift.fillStyle = '#ffffff'; stift.fillRect(120, 120, 400, 260);
      const PNG = leinwand.toDataURL('image/jpeg', 0.6);
      if (PNG.indexOf('data:image/jpeg') !== 0) return { ok: false, warum: 'der Browser liefert kein JPEG aus dem Canvas — der Fall misst nichts' };
      const rz = (typeof recipesData !== 'undefined' && recipesData[0]) || null;
      if (!rz) return { ok: false, warum: 'kein Rezept in den Beispieldaten — der Fall misst nichts' };
      const fotosVorher = rz.photo_urls;
      const echtOpen = window.open; let hinaus = 0;
      window.open = function () { hinaus++; return null; };
      const klagen = [];
      const ansicht = () => document.getElementById('gs-foto-ansicht');
      const rezeptOffen = () => { const m = document.getElementById('modal-recipe-detail'); return !!(m && m.classList.contains('open')); };
      try {
        try { switchTab('home'); } catch (_) {}
        await warte(300);
        rz.photo_urls = [PNG];
        openRecipeDetail(rz.id);
        await warte(400);
        const vorschau = Array.from(document.querySelectorAll('#recipe-detail-body img')).find(i => i.getAttribute('src') === PNG);
        if (!vorschau) return { ok: false, warum: 'das Rezept zeigt sein Foto nicht — der Fall misst nichts' };
        // 1 · antippen: die Ansicht steht IN der App, nichts geht hinaus
        vorschau.click();
        await warte(400);
        let a = ansicht();
        if (hinaus) klagen.push(hinaus + '× window.open — das Foto verlässt die App');
        if (!a) return { ok: false, warum: (klagen.concat(['nach dem Antippen steht keine Foto-Ansicht (#gs-foto-ansicht) im Dokument'])).join(' · ') };
        const gross = a.querySelector('img');
        if (!gross || gross.getAttribute('src') !== PNG) klagen.push('die Ansicht zeigt nicht das angetippte Foto');
        else {
          for (let i = 0; i < 20 && !(gross.complete && gross.naturalWidth); i++) await warte(50);
          if (!gross.naturalWidth) klagen.push('das Foto in der Ansicht lädt nicht (naturalWidth 0)');
          else {
            const k = gross.getBoundingClientRect();
            if (k.width > innerWidth + 0.5 || k.height > innerHeight + 0.5 || k.left < -0.5 || k.top < -0.5) klagen.push('das Foto passt nicht ganz auf den Bildschirm (' + Math.round(k.width) + '×' + Math.round(k.height) + ' in ' + innerWidth + '×' + innerHeight + ')');
            if (k.width < innerWidth - 1 && k.height < innerHeight - 1) klagen.push('das Foto ist kleiner als nötig (' + Math.round(k.width) + '×' + Math.round(k.height) + ' berührt keine Kante von ' + innerWidth + '×' + innerHeight + ')');
            if (Math.abs(k.width / k.height - 1600 / 1200) > 0.02) klagen.push('das Foto ist verzerrt (' + Math.round(k.width) + '×' + Math.round(k.height) + ' statt 4:3)');
          }
        }
        if (a.getAttribute('role') !== 'dialog' || !(a.getAttribute('aria-label') || '').trim()) klagen.push('die Ansicht ist kein benannter Dialog (role/aria-label)');
        if (!a.contains(document.activeElement)) klagen.push('der Fokus liegt nicht in der Ansicht — mit der Tastatur bedient man das Fenster darunter');
        if (!history.state || !(history.state.gsBack >= 1)) klagen.push('kein Verlaufs-Eintrag, solange die Ansicht offen ist');
        // 2 · Zurück: der ECHTE Weg (history.back → popstate), genau EINE Schicht
        history.back();
        await warte(500);
        if (ansicht()) klagen.push('ein Zurück-Druck (popstate) hat die Foto-Ansicht nicht geschlossen');
        if (!rezeptOffen()) klagen.push('der Zurück-Druck hat das Rezept darunter mitgeschlossen — ein Druck ist EINE Schicht');
        // 3 · Escape: derselbe Weg
        vorschau.click();
        await warte(400);
        if (!ansicht()) klagen.push('die Ansicht geht kein zweites Mal auf');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await warte(400);
        if (ansicht()) klagen.push('Escape hat die Foto-Ansicht nicht geschlossen');
        if (!rezeptOffen()) klagen.push('Escape hat das Rezept mitgeschlossen');
        // 4 · der eigene Knopf — und er hat einen Namen
        vorschau.click();
        await warte(400);
        a = ansicht();
        // 4a · die Lupe heisst nach dem, was sie TUT — und tut es. Ohne eigenen
        // Namen bekäme der Knopf vom Auto-Beschrifter (_gsAutoArias) den Namen
        // „Suchen": ein Name wäre da, nur der falsche. Gemessen wird deshalb der
        // Name vor UND nach dem Antippen und die Grösse des Fotos.
        const lupeMessen = async (wurzel, was) => {
          const lupe = wurzel ? Array.from(wurzel.querySelectorAll('button')).find(b => b.hasAttribute('aria-pressed')) : null;
          const foto = wurzel && wurzel.querySelector('img');
          if (!lupe || !foto) { klagen.push(was + ': die Ansicht hat keinen Knopf zum Vergrössern'); return; }
          const feld = foto.parentElement;
          const nameVor = (lupe.getAttribute('aria-label') || '').trim();
          const breiteVor = foto.getBoundingClientRect().width;
          lupe.click();
          await warte(150);
          const nameNach = (lupe.getAttribute('aria-label') || '').trim();
          const breiteNach = foto.getBoundingClientRect().width;
          if (!/vergr/i.test(nameVor)) klagen.push(was + ': der Knopf zum Vergrössern heisst „' + nameVor + '“');
          if (lupe.getAttribute('aria-pressed') !== 'true' || !/verklein/i.test(nameNach)) klagen.push(was + ': nach dem Vergrössern sagt der Knopf nicht, dass er jetzt verkleinert („' + nameNach + '“, aria-pressed ' + lupe.getAttribute('aria-pressed') + ')');
          if (!(breiteNach > breiteVor * 1.5)) klagen.push(was + ': Vergrössern macht das Foto nicht grösser (' + Math.round(breiteVor) + ' → ' + Math.round(breiteNach) + ' px)');
          if (!(feld.scrollWidth > feld.clientWidth)) klagen.push(was + ': das vergrösserte Foto lässt sich nicht verschieben (Inhalt ' + feld.scrollWidth + ' px in ' + feld.clientWidth + ' px)');
          lupe.click();
          await warte(150);
          const breiteZurueck = foto.getBoundingClientRect().width;
          if (Math.abs(breiteZurueck - breiteVor) > 1) klagen.push(was + ': Verkleinern stellt die Grösse nicht wieder her (' + Math.round(breiteVor) + ' → ' + Math.round(breiteZurueck) + ' px)');
          if (lupe.getAttribute('aria-pressed') !== 'false') klagen.push(was + ': nach dem Verkleinern steht aria-pressed nicht wieder auf false');
        };
        await lupeMessen(a, 'grosses Foto (1600×1200)');
        const zu = a && a.querySelector('button[data-gs-close]');
        if (!zu) klagen.push('die Ansicht hat keinen Schliessen-Knopf');
        else {
          if (!(zu.getAttribute('aria-label') || '').trim()) klagen.push('der Schliessen-Knopf hat keinen Namen (aria-label)');
          zu.click();
          await warte(400);
          if (ansicht()) klagen.push('der Schliessen-Knopf hat die Ansicht nicht geschlossen');
        }
        if (!rezeptOffen()) klagen.push('der Schliessen-Knopf hat das Rezept mitgeschlossen');
        if (hinaus) klagen.push('am Ende ' + hinaus + '× window.open');
        // 5 · allein (ohne Fenster darunter): per ✕ geschlossen steht der Verlauf wieder auf dem Grundeintrag
        try { closeModal('modal-recipe-detail'); } catch (_) {}
        await warte(700);
        // 4b · dasselbe mit einem KLEINEN Foto (8×6): ein Flex-Kind darf schrumpfen,
        // und sein Mindestmass ist die NATÜRLICHE Breite — ein kleines Foto bliebe
        // sonst auf Bildschirmbreite stehen, die Lupe täte nichts Verschiebbares.
        if (typeof gsFotoAnsicht === 'function') gsFotoAnsicht(KLEIN);
        await warte(400);
        await lupeMessen(ansicht(), 'kleines Foto (8×6)');
        { const z0 = ansicht() && ansicht().querySelector('button[data-gs-close]'); if (z0) z0.click(); }
        await warte(600);
        const grund = JSON.stringify(history.state);
        const laenge = history.length;
        for (let i = 0; i < 5; i++) {
          if (typeof gsFotoAnsicht === 'function') gsFotoAnsicht(PNG);
          await warte(300);
          const z = ansicht() && ansicht().querySelector('button');
          if (z) z.click();
          await warte(500);
        }
        if (ansicht()) klagen.push('allein geöffnet bleibt die Ansicht stehen');
        if (JSON.stringify(history.state) !== grund) klagen.push('nach dem Schliessen per ✕ steht der Verlauf auf ' + JSON.stringify(history.state) + ' statt auf ' + grund);
        if (history.length - laenge > 1) klagen.push('der Verlauf wuchs um ' + (history.length - laenge) + ' Einträge (5× öffnen)');
        // 6 · über einem ANDEREN dynamischen Dialog mit demselben z-index (99999):
        // die Ansicht liegt oben, also geht SIE zuerst. Die Daten ziehen die zwei
        // denkbaren Regeln auseinander (v33.28): bei Gleichstand nähme gsZurueck
        // die erste Schicht im Dokument — das wäre der Dialog darunter.
        const unten = document.createElement('div');
        unten.id = 'gs-pruef-dialog';
        unten.style.cssText = 'position:fixed;inset:0;z-index:var(--z-image-overlay,99999);display:flex;';
        document.body.appendChild(unten);
        gsRegisterOverlay(unten);
        await warte(200);
        if (typeof gsFotoAnsicht === 'function') gsFotoAnsicht(PNG);
        await warte(300);
        const was = gsZurueck();
        await warte(300);
        if (ansicht()) klagen.push('über einem anderen Dialog blieb die Foto-Ansicht nach Zurück („' + was + '") offen');
        if (!document.getElementById('gs-pruef-dialog')) klagen.push('Zurück hat den Dialog UNTER der Foto-Ansicht geschlossen — die Ansicht liegt nicht oben');
        try { gsDismissOverlay(unten); } catch (_) { unten.remove(); }
        await warte(400);
      } finally {
        window.open = echtOpen;
        rz.photo_urls = fotosVorher;
        try { const x = ansicht(); if (x) x.remove(); } catch (_) {}
        try { const y = document.getElementById('gs-pruef-dialog'); if (y) y.remove(); } catch (_) {}
        try { closeModal('modal-recipe-detail'); } catch (_) {}
        await warte(300);
      }
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 4).join(' · ') };
      return { ok: true, info: '0× window.open · Dialog mit Foto, Fokus darin · popstate, Escape und ✕ je EINE Schicht, das Rezept bleibt offen · das Foto (1600×1200) passt ganz hinein · die Lupe heisst „Vergrössern“/„Verkleinern“ und tut es, auch bei einem kleinen Foto · 5× allein: Verlauf zurück auf dem Grundeintrag · über einem zweiten Dialog (gleicher z-index) geht die Ansicht zuerst' };
    },
  },
  {
    // „Lina“ im Menü schliesst das Menü nicht, und `_gsFensterWeg` lässt es aus (`leiste`): beim Scan aus Lina lag es über der Kamera.
    name: 'Scanner auf heisst Menü zu · Menü → Lina → „Was ist das?“ (echte Knöpfe), auch wenn der Scanner schon offen ist',
    lauf: async () => {
      const W = ms => new Promise(r => setTimeout(r, ms));
      const menue = () => document.getElementById('main-menu').classList.contains('open');
      const echtAn = window.sbIsLoggedIn;
      window.sbIsLoggedIn = () => true;
      const klagen = [];
      try {
        for (const wo of ['home', 'scanner']) {
          switchTab(wo); await W(300);
          document.getElementById('tab-menu').click(); await __bis(menue);
          document.getElementById('mi-ai').click();
          if (menue()) klagen.push('„Lina“ lässt das Menü offen — Doktor, Kalender und Planer lägen darunter');
          const knopf = s => document.querySelector('#gs-nl-modal ' + s);
          await __bis(() => knopf('[onclick*="gsLinaFotoWegOeffnen"]'));
          if (!knopf('[onclick*="gsLinaFotoWegOeffnen"]')) return { ok: false, warum: 'Lina hat keinen Foto-Knopf — der Fall misst nichts' };
          knopf('[onclick*="gsLinaFotoWegOeffnen"]').click(); await __bis(() => knopf('[data-lina-foto-wahl="scan"]'));
          knopf('[data-lina-foto-wahl="scan"]').click(); await __bis(() => !menue(), 1500);
          if (_gsCurrentTab !== 'scanner') klagen.push('von ' + wo + ': der Scanner ging nicht auf');
          if (menue()) klagen.push('von ' + wo + ': das Menü liegt offen über dem Scanner');
          closeMainMenu(); await W(400);
        }
        // Der Treffer in der Menü-Suche ist derselbe Weg
        closeModal('gs-nl-modal'); openMainMenu(); await __bis(menue);
        searchMenu('lina', true);
        const treffer = () => document.querySelector('#menu-search-results [onclick*="gsOpenLina"]');
        await __bis(treffer);
        if (!treffer()) return { ok: false, warum: 'die Menü-Suche findet Lina nicht — der Fall misst nichts' };
        treffer().click();
        if (menue()) klagen.push('der Lina-Treffer der Menü-Suche lässt das Menü offen');
        // und das Netz darunter: jeder andere Weg in den Scanner bei offenem Menü
        closeModal('gs-nl-modal'); switchTab('home'); openMainMenu(); await __bis(menue);
        switchTab('scanner');
        if (menue()) klagen.push('switchTab(scanner) lässt das Menü offen');
      } finally { window.sbIsLoggedIn = echtAn; closeModal('gs-nl-modal'); closeMainMenu(); switchTab('home'); await W(400); }
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: 'Menü-Knopf von Startseite und Scanner, Menü-Suche, switchTab' };
    },
  },
];

// ── assetlinks.json (Datei, kein Browser) ─────────────────────────────────
function fallAssetlinks() {
  const p = path.join(WURZEL, '.well-known', 'assetlinks.json');
  if (!fs.existsSync(p)) return { ok: false, warum: '.well-known/assetlinks.json fehlt — ohne sie zeigt Android in der App die Adressleiste' };
  let j;
  try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return { ok: false, warum: 'assetlinks.json ist kein gültiges JSON: ' + e.message }; }
  if (!Array.isArray(j) || !j.length) return { ok: false, warum: 'assetlinks.json ist keine nicht-leere Liste' };
  const e0 = j[0] || {};
  const t = e0.target || {};
  const klagen = [];
  if (!(e0.relation || []).includes('delegate_permission/common.handle_all_urls')) klagen.push('relation delegate_permission/common.handle_all_urls fehlt');
  if (t.namespace !== 'android_app') klagen.push('namespace ist nicht android_app');
  if (!t.package_name) klagen.push('package_name fehlt');
  const fp = t.sha256_cert_fingerprints || [];
  if (!fp.length) klagen.push('sha256_cert_fingerprints ist leer');
  if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
  const platzhalter = fp.filter(function (x) { return !/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/i.test(String(x)); });
  if (platzhalter.length)
    return { offen: true, warum: platzhalter.length + ' von ' + fp.length + ' Fingerabdrücken sind Platzhalter (' + String(platzhalter[0]).slice(0, 40) + '…) — sie kommen aus Play App Signing und sind Fernandos Handgriff, kein Code-Fehler' };
  return { ok: true, info: t.package_name + ' · ' + fp.length + ' Fingerabdrücke' };
}

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(WURZEL, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);
  await p.evaluate(() => {
    document.documentElement.classList.remove('gs-preauth');
    window.gsRequire = () => true; window.gsToast = () => {}; window.showProfileToast = () => {};
    // Gewartet wird auf den ZUSTAND, hoechstens 5 s, dann urteilt der Fall wie zuvor. Feste 300 ms waren auf einer vollen Maschine zu knapp (22.12.2026).
    window.__tiefe = () => (history.state && history.state.gsBack) || 0;
    window.__bis = async (fn, ms) => { for (const ende = Date.now() + (ms || 5000); Date.now() < ende;) { try { if (fn()) return true; } catch (_) {} await new Promise(r => setTimeout(r, 50)); } return false; };
  });
  const QUELLE = fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8');

  console.log('\n=== android_check — haelt die App, was eine Android-App verspricht?');
  let kaputt = 0, offen = 0;
  for (const f of FAELLE) {
    let r;
    try { r = await p.evaluate(new Function('QUELLE', 'return (' + f.lauf.toString() + ')(QUELLE)'), QUELLE); }
    catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (r && r.ok) console.log('  ok   ' + f.name + (r.info ? '   [' + r.info + ']' : ''));
    else { kaputt++; console.log('  !!   ' + f.name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
  }
  const al = fallAssetlinks();
  if (al.ok) console.log('  ok   assetlinks.json · die Android-App darf diese Adresse führen   [' + al.info + ']');
  else if (al.offen) { offen++; console.log('  offen assetlinks.json · die Android-App darf diese Adresse führen\n         → ' + al.warum); }
  else { kaputt++; console.log('  !!   assetlinks.json · die Android-App darf diese Adresse führen\n         → ' + al.warum); }

  console.log('  ---');
  console.log('  Faelle geprueft: ' + (FAELLE.length + 1) + ' · davon kaputt: ' + kaputt + ' · offen (Fernandos Handgriff): ' + offen);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  console.log('  Grenze: hier laeuft keine Android-Huelle. Geprueft ist, was die App auf ein');
  console.log('  popstate hin TUT — nicht, wie sich ein echtes Geraet verhaelt.');
  await br.close();
  process.exitCode = kaputt ? 1 : 0;
})();
