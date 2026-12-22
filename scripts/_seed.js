/**
 * _seed.js — gemeinsame Beispieldaten fuer alle Pruefstaende.
 *
 * Lag bis v31.45 nur in render_check.js. Der Verdrahtungs-Pruefstand
 * brauchte dieselben Daten; zweimal dasselbe zu pflegen laeuft
 * zwangslaeufig auseinander. Wird per page.addInitScript(...) in die
 * Seite gereicht, laeuft also IM Browser — kein require darin.
 */
// Der Gast-Modus ist KEIN Weg hinein: er wurde in v25.33 abgeschaltet
// (gsActivateGuestMode ist ein leerer Rumpf), der Zweig in gsCheckOnboarding
// ist tot. Was die App-Huelle verdeckt, ist der Login-Flash-Guard: ohne
// gs_sb_token setzt er html.gs-preauth und damit
//   #app{display:none!important} + #gs-onboarding{display:block!important}
// Also einen Token setzen — dann greift der Guard gar nicht erst. Dazu ein
// wenig Beispieldaten, sonst zeigen die Tabs nur Leerzustaende.
module.exports = () => { try {
  const D = 86400000;
  // v33.02 — der Anker stand als feste Zahl hier: 1756684800000, also
  // 2025-09-01. Gemessen am 08.09.2026 waren damit ALLE zeitbezogenen
  // Beispieldaten 374 bis 380 Tage alt: kein Messwert in den letzten sieben
  // Tagen (die Diagramme des Dashboards waren leer), keine Aufgabe „heute
  // faellig" und keine „in Ordnung" — nur 9 ueberfaellige, die aelteste seit
  // 373 Tagen. Die drei Zustaende, fuer die v32.46 die Aufgaben ueberhaupt
  // erst eingebaut hat, kamen in 29 der 31 Pruefstaende gar nicht mehr vor.
  //
  // Jetzt: Mitternacht des LAUFENDEN Tages. Fuer die zwei Pruefstaende, die
  // die Uhr stellen (kalender_check, sensor_check), aendert sich nichts —
  // sie rufen clock.setFixedTime VOR addInitScript, `Date.now()` liefert
  // hier also ihre gestellte Zeit, und deren Mitternacht ist genau die alte
  // Konstante. Fuer alle anderen stimmen die Daten wieder.
  //
  // Vergleichbar bleiben Laeufe weiterhin: innerhalb eines Tages ist der
  // Anker identisch, und render_check vergleicht zwei Staende IM SELBEN Lauf.
  const now = Math.floor(Date.now() / D) * D;
  const set = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  // v33.59: eine Sitzung, die BLEIBT. Bis hierher stand ein Token ohne drei Teile da
  // ('pruefstand-kein-echter-token') — gsSecurityInit prueft 500 ms nach dem Start die
  // JWT-Form und raeumte ihn samt uid und E-Mail ab. Jeder Pruefstand, der laenger als
  // eine halbe Sekunde laeuft (alle), vermass danach eine ABGEMELDETE App, ueber die sich
  // nach rund drei Sekunden der Anmeldebildschirm legte. Gemessen am 10.11.2026 beim Bau
  // von sicherheit_check. Der erste Lauf mit bleibender Sitzung (38 Pruefstaende) fand
  // prompt zwei Dinge, die abgemeldet NIE messbar waren: der Schliessen-Knopf der
  // Push-Frage blieb in jeder Sprache deutsch, und ein Flush ohne Aenderung stempelte
  // „zuletzt gesichert" — das Backup hielt deshalb jeden Stand fuer geaendert (v33.26
  // wirkte nur abgemeldet). Dieselbe Klasse wie v31.46 / v32.46 / v33.02: Beispieldaten
  // sind die Messgrundlage von allem.
  // Der Token hat die FORM eines JWT (drei Teile) und ist trotzdem keiner — es gibt hier
  // kein Netz, gegen das er gelten koennte.
  set('gs_sb_token', 'pruef.stand.token');
  set('gs_sb_uid', '00000000-0000-4000-8000-000000000001');
  set('gs_sb_email', 'pruefstand@example.invalid');
  set('gs_sb_expires', String(now + 30*D));
  set('gs_consent', { analytics:false });
  set('gs_lang', 'de');
  set('gs_sb_display_name', 'Testnutzerin');
  set('gs_user_location', { lat:47.3769, lon:8.5417, name:'Zürich', canton:'ZH', country:'CH', zip:'8001' });
  set('gs_home_weather_loc', { lat:47.3769, lon:8.5417, name:'Zürich' });
  // v31.46: lag bis hierher unter 'myPlants' — die App liest aber
  // 'ps_myplants' (index.html: var myPlants = safeGetItem('ps_myplants', [])).
  // Die Pruefstaende haben deshalb seit v31.30 IMMER eine leere Pflanzenliste
  // vermessen: Leerzustand statt Karten, kein Pflegeplan, keine Aufgaben.
  // Aufgefallen erst, als ein Versuch myPlants[0] lesen wollte und undefined bekam.
  // v32.46: `lastWatered`/`waterEvery` liest die App NIRGENDS — sie rechnet
  // Aufgaben aus `p.tasks[key] = {active, intervalDays, lastDone}` (TASK_DEFS,
  // getDaysUntilDue). Bis v32.45 hatten die drei Pflanzen deshalb KEINE
  // Aufgaben: „Heute zu tun" auf der Startseite, die Fällig-Liste, der
  // Notizzettel und der Glocken-Zähler waren in allen Prüfständen leer —
  // dieselbe Falle wie v31.46 (falscher Schlüssel), nur eine Ebene tiefer
  // (richtiger Schlüssel, falsche Felder). Jetzt: eine überfällige, eine
  // heute fällige, eine in Ordnung — damit jeder Zustand einmal vorkommt.
  var iso = function (ms) { return new Date(ms).toISOString(); };
  set('ps_myplants', [
    { id:'p1', name:'Basilikum', lat:'Ocimum basilicum', emoji:'🌿', added:now-20*D, location:'Küchenfenster', nick:'Küchenfenster',
      tasks:{ water:{active:true,intervalDays:3,lastDone:iso(now-4*D)}, fertilize:{active:true,intervalDays:30,lastDone:iso(now-10*D)}, check:{active:true,intervalDays:14,lastDone:iso(now-3*D)} },
      // Der Titel traegt BEWUSST das alte Arbeitswort „(Quick)“ — so schrieb die App bis v33.59.
      // Der Leser `_gsTbTitel` nimmt es ab; mit diesem Eintrag ist der Bestand in jedem Pruefstand dabei.
      diary:[{ ts:iso(now-4*D), action:'water', title:'💧 Giessen (Quick)', source:'quick_done' }] },
    { id:'p2', name:'Monstera',  lat:'Monstera deliciosa', emoji:'🪴', added:now-90*D, location:'Wohnzimmer', nick:'Wohnzimmer',
      tasks:{ water:{active:true,intervalDays:7,lastDone:iso(now-1*D)}, fertilize:{active:true,intervalDays:30,lastDone:iso(now-5*D)}, dust:{active:true,intervalDays:30,lastDone:iso(now-30*D)} } },   // heute fällig und DRINNEN: die Tomate auf dem Balkon pausiert im Winter (_gsAufgabePause), dann gäbe es keine „heute fällige“
    { id:'p3', name:'Tomate',    lat:'Solanum lycopersicum', emoji:'🍅', added:now-45*D, location:'Balkon', nick:'Balkon', outdoor:true,
      tasks:{ water:{active:true,intervalDays:2,lastDone:iso(now-2*D)}, fertilize:{active:true,intervalDays:14,lastDone:iso(now-14*D)}, check:{active:true,intervalDays:7,lastDone:iso(now-2*D)} } }
  ]);
  // v32.47: die App liest `kind` (gsGartenArt, editGarden) — `type` las nie jemand.
  set('gs_gardens', [{ id:'g1', name:'Balkon Süd', size_m2:6, kind:'balkon', type:'balkon', created:now-60*D }]);
  // v32.46: eine Garten-Pflanzung und zwei Tagebuch-Eintraege — der Kalender
  // (KALENDER-V1.md) liest beides; ohne sie wuerde er leer vermessen.
  set('gs_plantings', [
    { id:'plant_seed_1', gardenId:'g1', name:'Zucchini', variety:'Black Beauty', date:new Date(now-30*D).toISOString().slice(0,10), count:2, notes:'', added:iso(now-30*D) }
  ]);
  set('gs_gartentagebuch', [
    { id:now-1*D, ts:iso(now-1*D), text:'Tomate hat die erste rote Frucht', emoji:'🍅', cat:'harvest', plant:'Tomate', date:new Date(now-1*D).toLocaleDateString('de-CH') },
    { id:now-6*D, ts:iso(now-6*D), text:'Balkon aufgeräumt, Töpfe umgestellt', emoji:'📝', cat:'note', plant:'', date:new Date(now-6*D).toLocaleDateString('de-CH') }
  ]);
  set('gs_scan_history', [
    { id:'s1', name:'Löwenzahn', latin:'Taraxacum officinale', ts:now-2*D, confidence:0.94, kind:'plant' },
    { id:'s2', name:'Steinpilz', latin:'Boletus edulis',       ts:now-9*D, confidence:0.88, kind:'fungus' }
  ]);
  // v31.98: `ts` ist im Ernte-Log ein ISO-STRING — so schreibt es die App an
  // allen vier Stellen (gsErnteAdd u.a.). Hier stand eine Zahl, und
  // `openErnteTracking` starb an `e.ts.slice(0,10)`. Dieselbe Lehre wie
  // v31.46: Beispieldaten gegen index.html pruefen, nicht gegen den Namen.
  // v33.33: die App schreibt {pflanze, menge, unit} (gsErnteAdd 11219, 44868) —
  // hier standen {plant, amount}: Naturjahr rechnete NaN → 0, die Timeline
  // zeigte „🧺 Ernte: ? · 0 g". Seed-Falle Nr. 5 (v31.46/v32.46/v32.52/v33.02).
  set('gs_ernte_log', [{ id:'e1', pflanze:'Tomate', emoji:'🍅', menge:420, unit:'g', ts:new Date(now-3*D).toISOString() }]);
  // v33.34: ein Wetter-Zwischenspeicher, RELATIV zum Anker — sieben Tage
  // Tageswerte ohne Frost, ohne Regen. Nur `daily`: ein `hourly`-Block liesse
  // gsWetterGeraetAbgleich ein Pseudo-Geraet „Wetterdienst" anlegen, und
  // damit zaehlte jeder Pruefstand zwei Geraete statt eines. Folge fuer das
  // Pruefwerk (KALENDER-V2 §3), genau nachgezaehlt: R1 (Frost) steht damit auf
  // „erfuellt", R2 (Regen) auf „nicht pruefbar" — gsRegenGefallen braucht
  // `hourly`, und das gibt es hier bewusst nicht. Frost und Regen stellen die
  // Faelle selbst.
  (function () {
    var tg = [], tmin = [], tmax = [], psum = [], wind = [];
    for (var i = 0; i < 7; i++) { var d = new Date(now + i * D); tg.push(d.toISOString().slice(0, 10)); tmin.push(6 + i); tmax.push(21 + i); psum.push(0); wind.push(14); }
    set('gs_weather_cache', { ts: now, lat: 47.37, lon: 8.55, data: { daily: { time: tg, temperature_2m_min: tmin, temperature_2m_max: tmax, precipitation_sum: psum, windspeed_10m_max: wind } } });
  })();
  set('gs_confirmed_species', ['Taraxacum officinale','Boletus edulis']);
  set('gs_wissen_read', ['alpen-1','voegel-2']);
  set('gs_last_active_day_iso', new Date(now).toISOString().slice(0,10));
  // v32.52: EIN Geraet in den Beispieldaten (docs/OEKOSYSTEM-V1.md §11 Idee 21).
  // Bis dahin vermass jeder Pruefstand ausser sensor_check ein LEERES Dashboard —
  // contrast_check oeffnete „Messwerte" und mass den Leerzustand. Felder gegen
  // index.html geprueft (gsGeraetAnlegen · _gsMesswerteAnhaengen · gsRegelAnlegen),
  // nicht gegen Namen (v31.46-, v32.46-Lehre). Sieben Tage Bodenfeuchte (fallend,
  // die Regel „unter 25" ist am Ende VERLETZT), sieben Tage Lufttemperatur, ein
  // unplausibler Wert (250, quality 1) — alles GESTERN und frueher, damit
  // sensor_check am heutigen Tag seine eigenen Werte vorfindet.
  set('gs_geraete', [{ id:'ger_seed_1', kind:'manual', name:'Balkon Süd · Erde', garden_id:'g1', plant_id:null,
    capabilities:{ metrics:['soil_moisture','air_temp'], interval_s:null, commands:[] }, status:'active',
    last_seen_at:iso(now-1*D+8*3600000), paired_at:iso(now-7*D+8*3600000), created_at:iso(now-8*D) }]);
  var mw = [];
  [52,47,41,36,30,26,22].forEach(function (v, i) {
    var t = now-(7-i)*D+8*3600000;
    mw.push({ geraet_id:'ger_seed_1', metric:'soil_moisture', ts:iso(t), wert:v, quality:2, quelle:'hand', pending:true });
    mw.push({ geraet_id:'ger_seed_1', metric:'air_temp', ts:iso(t), wert:17+i, quality:2, quelle:'hand', pending:true });
  });
  mw.push({ geraet_id:'ger_seed_1', metric:'soil_moisture', ts:iso(now-4*D+12*3600000), wert:250, quality:1, quelle:'hand', pending:true });
  mw.sort(function (a, b) { return a.ts.localeCompare(b.ts); });
  set('gs_messwerte', mw);
  set('gs_geraete_regeln', [{ id:'reg_seed_1', geraet_id:'ger_seed_1', metric:'soil_moisture', op:'below', threshold:25,
    for_minutes:0, action:'notify', cooldown_minutes:720, enabled:true, created_at:iso(now-6*D) }]);
} catch(e){} };

// ── v33.60: der Anmeldebildschirm — WARTEN, bis er da ist, dann wegblenden ──
// Die Beispieldaten oben melden NICHT an: der Token hat keine drei Teile
// (gsSecurityInit raeumt ihn ~450 ms nach DOMContentLoaded ab), und ohne
// gs_sb_uid ist sbIsLoggedIn() von Anfang an false. Nach dem Splash
// (150 + 8×200 + 350 + 600 ms) ruft die App gsCheckOnboarding, und 400 ms
// spaeter setzt _doCheck `#gs-onboarding { display:flex }` — gemessen am
// 11.11.2026: 3'201 ms nach DOMContentLoaded.
//
// render_check, contrast_check, touch_check und a11y_check warteten fest
// 3'500 ms und blendeten das Bild dann weg. Der Abstand war 320 ms. Unter Last
// (CPU-Drossel 4×: 1 von 2 Laeufen, 6×: 2 von 2; und am selben Morgen bei
// Last 5,3 auf zwei Kernen ein echter Lauf) kommt das Bild NACH dem
// Wegblenden — `el.style.display = 'flex'` ueberschreibt das `!important` —
// und alle vier vermessen den Anmeldebildschirm: render_check zaehlte 3'283
// statt 3'063 Elemente und sagte „Onboarding blockiert noch: nein",
// contrast_check meldete in 69 von 102 Fenstern genau „12 Textstellen" und
// „0 unter AA" statt 1. Keiner wurde rot.
//
// Deshalb EIN Helfer fuer alle vier (keine vier Kopien einer Wartezeit):
// er wartet, bis das Bild wirklich DA ist (hoechstens `maxMs`), und blendet
// es erst dann weg. Gezaehlt wird in VERSUCHEN, nicht mit Date.now() —
// kalender_check und sensor_check stellen die Uhr (v32.61). Wer wirklich
// angemeldet ist (eigenes Init-Skript nach dem Seed), bekommt kein Bild; dann
// kehrt der Helfer zurueck, sobald der Splash weg ist.
//
// Rueckgabe { da, versuche }: `da:false` heisst „in der Frist nicht
// erschienen" — der Aufrufer prueft am ENDE seiner Messung mit
// ANMELDEBILD_STEHT nach und meldet dann „nicht pruefbar" (Exit 2), nie gruen.
module.exports.anmeldebildWeg = async function (page, maxMs) {
  const versucheMax = Math.ceil((maxMs || 20000) / 100);
  let da = false, versuche = 0;
  for (; versuche < versucheMax; versuche++) {
    const st = await page.evaluate(() => {
      const o = document.getElementById('gs-onboarding');
      return {
        bild: !!(o && (o.style.display === 'flex' || getComputedStyle(o).display !== 'none')),
        splash: !!document.getElementById('gs-splash'),
        angemeldet: (typeof sbIsLoggedIn === 'function') && !!sbIsLoggedIn(),
      };
    });
    if (st.bild) { da = true; break; }
    if (st.angemeldet && !st.splash) break;
    await page.waitForTimeout(100);
  }
  await page.evaluate(() => {
    try { document.documentElement.classList.remove('gs-preauth'); } catch (e) {}
    const o = document.getElementById('gs-onboarding');
    if (o) o.style.setProperty('display', 'none', 'important');
  });
  return { da, versuche };
};
// Laeuft IN der Seite (page.evaluate): steht der Anmeldebildschirm (wieder)?
module.exports.ANMELDEBILD_STEHT = () => {
  const o = document.getElementById('gs-onboarding');
  return !!(o && getComputedStyle(o).display !== 'none' && o.getBoundingClientRect().height > 10);
};
// Der eine Satz dazu, fuer alle vier Berichte gleich.
module.exports.ANMELDEBILD_SATZ = 'NICHT PRUEFBAR: der Anmeldebildschirm stand waehrend der Messung — dieser Lauf hat (auch) ihn vermessen und sagt nichts ueber die App. Wiederholen; steht er wieder: scripts/_seed.js „anmeldebildWeg".';

// ── (kia), Brett 2026-12-08-7411: Start OHNE Sitzung ────────────────────────
// Fuer den EINEN Durchgang, in dem der Anmeldebildschirm der Bildschirm ist
// (contrast_check Durchgang 4). Laeuft IM Browser (addInitScript). Gesetzt wird nur,
// was ein Geraet nach dem Abmelden behaelt (GS_KEEP_ON_LOGOUT: Sprache, Hell/Dunkel,
// Einwilligung) — kein Token, keine uid, keine Daten: ohne Token setzt der
// Login-Flash-Guard html.gs-preauth, und genau das soll hier gemessen werden.
// Abgemeldet messen ausserdem (ohne diesen Helfer): robust_check „Rechtstexte vor der Anmeldung“ (laedt ohne
// Seed) und sicherheit/70_sitzung.js (raeumt die Sitzung im Fall ab).
module.exports.OHNE_SITZUNG = (dunkel) => { try {
  localStorage.setItem('gs_lang', 'de');
  localStorage.setItem('gs_dark', dunkel ? '1' : '0');
  localStorage.setItem('gs_consent', JSON.stringify({ analytics: false }));
} catch (e) {} };

// ── v31.77: ein Musterplan fuer den KI-Planer ────────────────────────────
// Damit `contrast_check.js` auch messen kann, was in einem FENSTER steckt.
// Bis hierher galt die Grenze aus CLAUDE.md §7.1: „beide vermessen, was auf
// den elf Bildschirmen sichtbar ist. Was in einem geschlossenen Fenster
// steckt, sehen sie nicht." Genau dort lag „Plan speichern" mit 2,70:1.
//
// Die Werte sind bewusst so gewaehlt, dass moeglichst viele Abschnitte
// entstehen: Pruefungstafel, Jahr, Luecken, Ernte, Aufwand, Pflanzenliste
// mit Begruendungen, Mischkultur, Zeitplan, Pflege, Schaedlinge, Schritte.
module.exports.MUSTERPLAN = {
  summary: 'Ein Musterplan für den Prüfstand — sonnige Lage, lehmiger Boden, Mischkultur mit Fruchtfolge.',
  climateZone: 'CH-H4',
  bed: { width_m: 4, length_m: 3, shape_used: 'Rechteckig' },
  plants: [
    { name:'Tomate', latin:'Solanum lycopersicum', family:'Nachtschatten', icon:'🍅', color:'e53935',
      count:4, spacing_cm:60, depth_cm:2, x_m:0, y_m:0, w_m:1.6, h_m:1.2, yield_kg:6, yield_unit:'kg',
      sow_date:'2026-04-05', harvest_from:'2026-07-15', harvest_to:'2026-09-30', water_l_per_week:24,
      light:'sonne', difficulty:'mittel', note:'Robuste Freilandsorte, wenig Krautfäule.' },
    { name:'Kohlrabi', latin:'Brassica oleracea', family:'Kreuzblütler', icon:'🥬', color:'7cb342',
      count:6, spacing_cm:30, depth_cm:1, x_m:2.2, y_m:0, w_m:1.6, h_m:0.9, yield_kg:2, yield_unit:'kg',
      sow_date:'2026-04-01', harvest_from:'2026-06-15', harvest_to:'2026-07-10', water_l_per_week:8,
      light:'halbschatten', difficulty:'leicht', note:'Schnelle Vorkultur, macht früh Platz.' },
    { name:'Buschbohne', latin:'Phaseolus vulgaris', family:'Hülsenfrüchtler', icon:'🫘', color:'8bc34a',
      count:20, spacing_cm:30, depth_cm:3, x_m:0, y_m:1.6, w_m:2.4, h_m:1.3, yield_kg:3, yield_unit:'kg',
      sow_date:'2026-05-15', harvest_from:'2026-07-25', harvest_to:'2026-09-05', water_l_per_week:12,
      light:'sonne', difficulty:'leicht', note:'Sammelt Stickstoff für die Nachkultur.' },
  ],
  mixedCulture: { good:['Tomate & Basilikum','Bohne & Bohnenkraut'], bad:['Bohne & Zwiebel'], score:78,
                  explanation:'Gute Kombination, nur die Kreuzblütler stehen etwas eng.' },
  cropRotation: { after:['Feldsalat','Spinat'], avoid_next_year:['Kreuzblütler'], note:'Drei Jahre Pause je Familie.' },
  timeline: [ {week:14, action:'Vorkultur ansetzen', who:'Tomate', moon_phase:'günstig'},
              {week:20, action:'Auspflanzen', who:'Tomate', moon_phase:'ok'},
              {week:30, action:'Erste Ernte', who:'Buschbohne', moon_phase:'ok'} ],
  careSchedule: [ {freq:'täglich', task:'giessen', months:'06-08'},
                  {freq:'wöchentlich', task:'ausgeizen und jäten', months:'05-09'},
                  {freq:'monatlich', task:'nachdüngen', months:'04-09'} ],
  tips: ['Mulchen hält den Boden feucht.','Morgens giessen, nicht abends.','Bohnen erst nach den Eisheiligen.'],
  pitfalls: ['Zu eng gepflanzt','Über die Blätter gegossen','Fruchtfolge vergessen'],
  harvest: { first_date:'2026-06-15', peak_window:'Juli–August', est_kg_total:11, est_value_chf:54 },
  waterPlan: { total_l_per_week:44, best_time:'morgens 6–8 Uhr', rain_deduction:true, kc_note:'Im Juli ein Drittel mehr.' },
  fertilizer: [ {month:'04', type:'Kompost', amount_per_m2:'2 kg', n_p_k:'3-1-2'} ],
  biodiversity: { score:62, hint:'Eine Reihe Ringelblumen an den Rand.', pollinators:['Ringelblume','Borretsch'] },
  pestControl: [ {pest:'Schnecken', affects:['Kohlrabi'], prevention:'Absammeln am Abend',
                  treatment:'Schafwolle als Barriere', companion_repellent:'Bohnenkraut'} ],
  stepByStep: [ {step:1, title:'Beet umgraben', duration_min:45, tools:['Grabgabel'], details:'Handbreit tief lockern.'},
                {step:2, title:'Kompost einarbeiten', duration_min:20, tools:['Rechen'], details:'Zwei Kilo je Quadratmeter.'},
                {step:3, title:'Pflanzen setzen', duration_min:30, tools:['Pflanzholz'], details:'Nach dem Plan von links.'} ],
};

// Die gepruefte Agronomie-Referenz kommt sonst aus Supabase — im Pruefstand
// gibt es kein Netz. Diese sechs Zeilen reichen, damit alle Regeln greifen.
module.exports.AGRONOMIE = [
  { crop:'Tomate',     family:'Nachtschatten',     sow_months:[3,4],       harvest_months:[7,8,9],     spacing_cm:60,  frost_hardy:'frostempfindlich' },
  { crop:'Kohlrabi',   family:'Kreuzblütler',      sow_months:[3,4,7],     harvest_months:[6,7,9],     spacing_cm:30,  frost_hardy:'bedingt winterhart' },
  { crop:'Buschbohne', family:'Hülsenfrüchtler',   sow_months:[5,6],       harvest_months:[7,8,9],     spacing_cm:30,  frost_hardy:'frostempfindlich' },
  { crop:'Feldsalat',  family:'Baldriangewächse',  sow_months:[8,9],       harvest_months:[10,11],     spacing_cm:10,  frost_hardy:'winterhart' },
  { crop:'Spinat',     family:'Fuchsschwanz',      sow_months:[3,8,9],     harvest_months:[5,10,11],   spacing_cm:10,  frost_hardy:'winterhart' },
  { crop:'Radieschen', family:'Kreuzblütler',      sow_months:[3,4,5,8,9], harvest_months:[4,5,6,9,10], spacing_cm:5,  frost_hardy:'bedingt winterhart' },
];
