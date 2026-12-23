#!/usr/bin/env node
/**
 * apk_check.js — ist die Android-App dieselbe App, und haelt sie, was ein
 * Paket verspricht?
 *
 *   node scripts/apk_check.js
 *
 * ANLASS. Fernando am 17.09.2026: „Es soll so eine Apk gemacht werden wie
 * Whatsapp die man vom Internet aus herunterladen kann. Keine Web app mehr
 * sondern eine richtige App die noch besser als die Webapp version
 * funktioniert."
 *
 * Der Entwurf aus v33.43 (`docs/ANDROID-APK.md`) beantwortet das NICHT: eine
 * TWA ist eine Chrome-Huelle, die green-scan.ch bei jedem Start aus dem NETZ
 * holt, und ohne die zwei Fingerabdruecke aus der Play Console zeigt sie die
 * Adressleiste — also genau die Webseite in einer Huelle. Gemessen kam dazu:
 * `dl.google.com` ist aus dieser Umgebung gesperrt (403, dieselbe Klasse wie
 * green-scan.ch selbst), damit gibt es kein Google Maven, damit kein AndroidX,
 * damit weder Bubblewrap/TWA noch Capacitor.
 *
 * Seit v33.49 liegt die App IM PAKET (`android/`, gebaut mit
 * `android/build.sh`) und wird von einer nackten WebView unter dem ECHTEN
 * Ursprung `https://green-scan.ch` ausgeliefert. Das ist kein zweiter
 * Quelltext: es ist dieselbe `index.html`.
 *
 * VIER HAELFTEN, und jede fragt etwas, das die anderen nicht sehen:
 *
 *   RECHNUNG — `Pfade.java` wird UEBERSETZT UND AUSGEFUEHRT (reines Java,
 *              keine Android-Abhaengigkeit — dieselbe Aufteilung wie
 *              `_shared/ingest_regeln.mjs`: die Rechnung im Modul, die Huelle
 *              ist nur der Rand). Eine Regel, die man nicht ausfuehrt, hat man
 *              nicht geprueft (v33.41).
 *   PAKET    — `android/build.sh` wirklich laufen lassen und im APK nachsehen:
 *              ist index.html BYTE-GLEICH? stimmt die Version? Ohne die
 *              Android-Werkzeuge: „nicht pruefbar" (Exit 2), nie gruen.
 *   RAND     — der Quelltext der Huelle: kein `null` fuer den eigenen
 *              Ursprung, keine Bruecke nach JavaScript, dieselbe Marke.
 *   APP      — Playwright ueber HTTP (nicht `file:` — `gsRegisterServiceWorker`
 *              steigt dort schon in Zeile 1 aus, ein Fall auf file: waere aus
 *              dem falschen Grund gruen): jeder Eintrag in GS_HUELLE_ANDERS
 *              wird durchgesetzt, und ohne die Kennung passiert nichts davon.
 *
 * SEIT v33.53 DER KANAL fuer Export und Drucken (`Export.java`): die RECHNUNG
 * wird gegen android.jar 23 uebersetzt und mit Grenzfaellen ausgefuehrt
 * (`scripts/apk/ExportFahrer.java`); in der APP laeuft die Huelle-Fahrt unter
 * dem echten Ursprung https://green-scan.ch (geroutet, mit der CSP aus
 * `_headers`), und jede Anfrage an /__huelle/datei/ geht an einen Java-Prozess
 * mit dem ECHTEN Sammler (`scripts/apk/KanalFahrer.java`). Gestellt ist nur
 * der Dialog „Speichern unter" — was die Person darin tut, entscheidet der
 * Fall, und das Ergebnis kommt mit genau der Zeichenkette zurueck, die
 * `Export.rueckruf` baut. Alle zehn Exporte und Druckwege werden ueber ihre
 * echte Funktion ausgeloest, die Datei wird auf der Platte gelesen.
 *
 * GRENZE, und sie ist die wichtigste Zeile dieser Datei: HIER LAEUFT KEIN
 * ANDROID. Geprueft sind der BAU, die RECHNUNG und die ENTSCHEIDUNG der App —
 * nicht, wie sich ein Telefon verhaelt. Wer „auf dem Geraet geprueft" schreibt,
 * muss sagen, auf welchem.
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawnSync, spawn } = require('child_process');

const WURZEL = path.resolve(__dirname, '..');
const ANDROID = path.join(WURZEL, 'android');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');

const QUELLE = fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8');
const MANIFEST = fs.readFileSync(path.join(ANDROID, 'AndroidManifest.xml'), 'utf8');
const ASSETSERVER = fs.readFileSync(path.join(ANDROID, 'src/ch/greenscan/app/AssetServer.java'), 'utf8');
const MAINACT = fs.readFileSync(path.join(ANDROID, 'src/ch/greenscan/app/MainActivity.java'), 'utf8');
const BUILDSH = fs.readFileSync(path.join(ANDROID, 'build.sh'), 'utf8');
const EXPORT_JAVA = fs.readFileSync(path.join(ANDROID, 'src/ch/greenscan/app/Export.java'), 'utf8');
const DRUCK_JAVA = fs.readFileSync(path.join(ANDROID, 'src/ch/greenscan/app/DruckAnsicht.java'), 'utf8');
const GETEILT_JAVA = fs.readFileSync(path.join(ANDROID, 'src/ch/greenscan/app/Geteilt.java'), 'utf8');
const FAHRER = path.join(__dirname, 'apk');   // ExportFahrer.java, KanalFahrer.java, GeteiltFahrer.java, RechteFahrer.java
const UHR = new Date('2026-10-09T08:30:00Z'); // gestellt: Huelle und Browser rechnen mit derselben Uhr

const GS_VERSION = (QUELLE.match(/var GS_VERSION = '(v[\d.]+)'/) || [])[1] || '';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'apkcheck-'));

function hat(cmd) { return spawnSync('sh', ['-c', 'command -v ' + cmd], { encoding: 'utf8' }).status === 0; }
const ANDROID_JAR = process.env.ANDROID_JAR || '/usr/lib/android-sdk/platforms/android-23/android.jar';
const WERKZEUGE_DA = hat('javac') && hat('java');
const BAU_DA = WERKZEUGE_DA && hat('aapt') && hat('zipalign') && hat('apksigner')
  && (hat('d8') || hat('dalvik-exchange')) && fs.existsSync(ANDROID_JAR) && hat('unzip');

/**
 * Entfernt Kommentare — und fuehrt dabei Zeichenketten mit.
 *
 * Ohne das findet jede Suche ZUERST den eigenen Text UEBER die Sache: der
 * Klassenkommentar „Es gibt kein addJavascriptInterface" zaehlte als ein
 * addJavascriptInterface, und ein Kommentar in index.html ueber
 * `<use href="datei.svg#id">` als eine fehlende Datei. Dieselbe Klasse wie die
 * Jargon-Suche, die ihre eigenen Release-Notizen findet (v32.70), und wie der
 * Schnitt am „UNION ALL" im Kommentar (v33.41). Und die naive Fassung
 * („steht ein /* naeher als das letzte *\/?") reicht nicht — `accept="image/*"`
 * traegt ein /* in einer ZEICHENKETTE und schliesst nie.
 */
function ohneKommentare(t) {
  let o = '', i = 0, n = t.length;
  while (i < n) {
    const c = t[i], c2 = t[i + 1];
    if (c === '"' || c === "'" || c === '`') {                 // Zeichenkette
      const q = c; o += c; i++;
      while (i < n && t[i] !== q) { if (t[i] === '\\') { o += t[i]; i++; } o += t[i]; i++; }
      o += t[i] || ''; i++; continue;
    }
    if (c === '/' && c2 === '/') { while (i < n && t[i] !== '\n') i++; continue; }
    if (c === '/' && c2 === '*') { i += 2; while (i < n && !(t[i] === '*' && t[i + 1] === '/')) i++; i += 2; o += ' '; continue; }
    if (c === '<' && t.substr(i, 4) === '<!--') { const e = t.indexOf('-->', i); i = (e < 0 ? n : e + 3); o += ' '; continue; }
    o += c; i++;
  }
  return o;
}

const QUELLE_OHNE = ohneKommentare(QUELLE);

/**
 * Schneidet den `GS_RELEASES`-Block heraus.
 *
 * Dort steht die Beschreibung der Aenderung — und damit die API, um die es
 * geht, woertlich im Fliesstext. Der Changelog-Eintrag zu v33.49 nennt
 * `navigator.serviceWorker.ready`, und R9 zaehlte ihn als rohen Zugriff:
 * der Pruefstand wurde rot an dem Satz, der erklaert, warum er gruen ist.
 *
 * Dieselbe Regel wie die Jargon-Suche in `nutzersicht_check` (v32.70) und der
 * Schnitt am „UNION ALL" im Kommentar (v33.41) — DRITTES Vorkommen in dieser
 * einen Scheibe, nach dem Klassenkommentar und dem Ursprungs-Waechter. **Wer
 * im Quelltext nach einem Namen ZAEHLT, nimmt Kommentare UND den Changelog
 * heraus; wer nach einer Durchsetzungs-Kennung sucht (R8), braucht sie.**
 */
function ohneChangelog(t) {
  const a = t.indexOf('window.GS_RELEASES = [');
  if (a < 0) return t;
  const b = t.indexOf('\n];', a);
  if (b < 0) return t;
  return t.slice(0, a) + t.slice(b + 3);
}

/** Quelltext ohne Kommentare UND ohne Changelog — zum ZAEHLEN von Namen. */
const QUELLE_CODE = ohneChangelog(QUELLE_OHNE);

const F = [];   // Faelle: {name, r}
let kaputt = 0, offen = 0;
const md5 = (b) => require('crypto').createHash('md5').update(b).digest('hex');

// ===========================================================================
// RECHNUNG · Pfade.java wird uebersetzt und AUSGEFUEHRT
// ===========================================================================
function rechnung() {
  if (!WERKZEUGE_DA) {
    const w = { offen: true, warum: 'kein javac/java in dieser Umgebung — die Rechnung wurde NICHT ausgefuehrt' };
    F.push({ name: 'P1 · Pfade: / wird index.html, die Abfrage faellt weg', r: w });
    F.push({ name: 'P2 · Pfade: kein Ausbruch aus dem Paket, auch kodiert nicht', r: w });
    F.push({ name: 'P3 · mimeTyp ist eine GESCHLOSSENE Liste', r: w });
    F.push({ name: 'P4 · Kopfzeilen kommen aus _headers — mit CSP, ohne HSTS', r: w });
    return;
  }
  const src = path.join(TMP, 'ch/greenscan/app');
  fs.mkdirSync(src, { recursive: true });
  fs.copyFileSync(path.join(ANDROID, 'src/ch/greenscan/app/Pfade.java'), path.join(src, 'Pfade.java'));

  // Der Fahrer. Er ruft die ECHTE Klasse — nicht eine Nachbildung.
  fs.writeFileSync(path.join(TMP, 'Fahrer.java'), `
import ch.greenscan.app.Pfade;
public class Fahrer {
  static StringBuilder out = new StringBuilder();
  static void z(String k, String v) { out.append(k).append('\\t').append(v == null ? "NULL" : v).append('\\n'); }
  public static void main(String[] a) throws Exception {
    String[] pfade = { "/", "", "/?source=app", "/index.html",
      "/data/plants.v1.js?v=19", "/assets/leaflet.css", "/icons/icon-192.png?v=2",
      "/gibtsnicht.js", "/x#anker",
      "/../_headers", "/..%2f_headers", "/%2e%2e/x", "/%252e%252e/x",
      "/a/../../b", "/a\\\\b", "//index.html" };
    for (String p : pfade) z("N:" + p, Pfade.normieren(p));
    String[] typen = { "a.html", "a.js", "a.mjs", "a.css", "a.json", "a.png", "a.svg", "a.bin", "a", "a.JS", "a.txt", "a.woff2" };
    for (String t : typen) z("M:" + t, Pfade.mimeTyp(t));
    String[][] urspruenge = {
      {"https","green-scan.ch"}, {"HTTPS","GREEN-SCAN.CH"}, {"https","www.green-scan.ch"},
      {"http","green-scan.ch"}, {"https","abc.supabase.co"}, {"https","api.anthropic.com"},
      {"blob","green-scan.ch"}, {"blob",null}, {"data",null}, {"javascript",null},
      {"https","green-scan.ch.boese.example"}, {null,null}
    };
    for (String[] u : urspruenge) z("U:" + u[0] + "|" + u[1], String.valueOf(Pfade.imUrsprung(u[0], u[1])));
    // v33.59: der Port gehoert zum Ursprung — :8443 ist ein ANDERER (Fund android-huelle#3).
    String[][] ports = { {"https","green-scan.ch","-1"}, {"https","green-scan.ch","443"}, {"https","green-scan.ch","8443"},
      {"https","green-scan.ch","80"}, {"http","green-scan.ch","443"}, {"https","GREEN-SCAN.CH","-1"}, {"https","abc.supabase.co","443"} };
    for (String[] u : ports) z("UP:" + u[0] + "|" + u[1] + "|" + u[2], String.valueOf(Pfade.imUrsprung(u[0], u[1], Integer.parseInt(u[2]))));
    // v33.59: welche Schemata duerfen nach draussen (android-huelle#4)?
    String[] schemata = { "https", "HTTPS", "http", "mailto", "tel", "geo", "intent", "file", "content", "javascript",
      "data", "market", "blob", "sms", "android-app", "", null };
    for (String sc : schemata) z("D:" + sc, String.valueOf(Pfade.darfNachDraussen(sc)));
    // v33.59: die Weiche fuer den HAUPTRAHMEN (android-huelle#3) — fremd im Hauptrahmen ist „nein", nie „netz".
    Object[][] weichen = { {true,"https","green-scan.ch",-1}, {false,"https","green-scan.ch",-1}, {true,"https","checkout.stripe.com",-1},
      {false,"https","abc.supabase.co",-1}, {true,"https","green-scan.ch",8443}, {false,"https","green-scan.ch",8443},
      {true,"http","green-scan.ch",-1}, {true,null,null,-1} };
    for (Object[] w : weichen) z("WE:" + w[0] + "|" + w[1] + "|" + w[2] + "|" + w[3],
      Pfade.weiche((Boolean) w[0], (String) w[1], (String) w[2], (Integer) w[3]));
    String[][] haupt = { {"https","green-scan.ch","-1","https://green-scan.ch/?source=app"}, {null,null,"-1","about:blank"},
      {"https","checkout.stripe.com","-1","https://checkout.stripe.com/x"}, {"https","green-scan.ch","8443","https://green-scan.ch:8443/"},
      {"data",null,"-1","data:text/html,x"}, {"about",null,"-1","about:blank#x"}, {null,null,"-1",null} };
    for (String[] h2 : haupt) z("HR:" + h2[3], String.valueOf(Pfade.hauptRahmenOk(h2[0], h2[1], Integer.parseInt(h2[2]), h2[3])));
    String h = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(a[0])), "UTF-8");
    java.util.LinkedHashMap<String,String> k = Pfade.kopfzeilen(h);
    for (java.util.Map.Entry<String,String> e : k.entrySet()) z("H:" + e.getKey(), e.getValue());
    System.out.print(out);
  }
}`);
  const jc = spawnSync('javac', ['-nowarn', '-encoding', 'UTF-8', '-d', TMP,
    path.join(src, 'Pfade.java'), path.join(TMP, 'Fahrer.java')], { encoding: 'utf8' });
  if (jc.status !== 0) {
    const w = { ok: false, warum: 'Pfade.java uebersetzt nicht: ' + String(jc.stderr).split('\n').filter(x => x && !/Picked up/.test(x))[0] };
    F.push({ name: 'P1 · Pfade: / wird index.html, die Abfrage faellt weg', r: w });
    return;
  }
  const run = spawnSync('java', ['-cp', TMP, 'Fahrer', path.join(WURZEL, '_headers')], { encoding: 'utf8' });
  const m = {};
  String(run.stdout).split('\n').forEach(l => { const i = l.indexOf('\t'); if (i > 0) m[l.slice(0, i)] = l.slice(i + 1); });

  const erwartetN = {
    'N:/': 'index.html', 'N:': 'index.html', 'N:/?source=app': 'index.html',
    'N:/index.html': 'index.html', 'N:/data/plants.v1.js?v=19': 'data/plants.v1.js',
    'N:/assets/leaflet.css': 'assets/leaflet.css', 'N:/icons/icon-192.png?v=2': 'icons/icon-192.png',
    'N:/gibtsnicht.js': 'gibtsnicht.js', 'N:/x#anker': 'x', 'N://index.html': 'index.html',
  };
  const falschN = Object.keys(erwartetN).filter(k => m[k] !== erwartetN[k]);
  F.push({
    name: 'P1 · Pfade: / wird index.html, die Abfrage faellt weg',
    r: falschN.length ? { ok: false, warum: falschN.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartetN[k] + ')').join(' · ') }
                      : { ok: true, info: Object.keys(erwartetN).length + ' Faelle, alle wie erwartet' },
  });

  const ausbruch = ['N:/../_headers', 'N:/..%2f_headers', 'N:/%2e%2e/x', 'N:/%252e%252e/x', 'N:/a/../../b', 'N:/a\\b'];
  const durch = ausbruch.filter(k => m[k] !== 'NULL');
  F.push({
    name: 'P2 · Pfade: kein Ausbruch aus dem Paket, auch kodiert nicht',
    r: durch.length ? { ok: false, warum: durch.length + ' von ' + ausbruch.length + ' kamen durch: ' + durch.map(k => k + ' → ' + m[k]).join(' · ') }
                    : { ok: true, info: ausbruch.length + ' Ausbruchsversuche, alle null (roh, %2f, %2e%2e, doppelt kodiert, Backslash)' },
  });

  // P5 — die Weiche. Das Schema von `blob:https://green-scan.ch/uuid` ist
  // `blob`, nicht `https`: wer nur auf den Wirt prueft, faengt jedes
  // Scanner-Foto ab und die App zeigt kein einziges aufgenommenes Bild.
  const erwartetU = {
    'U:https|green-scan.ch': 'true', 'U:HTTPS|GREEN-SCAN.CH': 'true',
    'U:https|www.green-scan.ch': 'false', 'U:http|green-scan.ch': 'false',
    'U:https|abc.supabase.co': 'false', 'U:https|api.anthropic.com': 'false',
    'U:blob|green-scan.ch': 'false', 'U:blob|null': 'false', 'U:data|null': 'false',
    'U:javascript|null': 'false', 'U:https|green-scan.ch.boese.example': 'false',
    'U:null|null': 'false',
  };
  const falschU = Object.keys(erwartetU).filter(k => m[k] !== erwartetU[k]);
  F.push({
    name: 'P5 · Die Weiche: nur https://green-scan.ch kommt aus dem Paket — blob:, data: und alles Fremde nicht',
    r: falschU.length ? { ok: false, warum: falschU.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartetU[k] + ')').join(' · ') }
                      : { ok: true, info: Object.keys(erwartetU).length + ' Adressarten, darunter blob:, data:, javascript: und ein aehnlich aussehender Wirt' },
  });

  // P6–P8 (v33.59) — Port, Schemata nach draussen, die Weiche des Hauptrahmens.
  const erwartetUP = {
    'UP:https|green-scan.ch|-1': 'true', 'UP:https|green-scan.ch|443': 'true', 'UP:https|green-scan.ch|8443': 'false',
    'UP:https|green-scan.ch|80': 'false', 'UP:http|green-scan.ch|443': 'false', 'UP:https|GREEN-SCAN.CH|-1': 'true',
    'UP:https|abc.supabase.co|443': 'false',
  };
  const falschUP = Object.keys(erwartetUP).filter(k => m[k] !== erwartetUP[k]);
  F.push({
    name: 'P6 · Der Port gehoert zum Ursprung: https://green-scan.ch:8443 ist NICHT die App (sonst liefe das Paket unter einem zweiten Ursprung)',
    r: falschUP.length ? { ok: false, warum: falschUP.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartetUP[k] + ')').join(' · ') }
                       : { ok: true, info: Object.keys(erwartetUP).length + ' Faelle — ohne Port und :443 eigen, :8443/:80 fremd' },
  });
  const erwartetD = {
    'D:https': 'true', 'D:HTTPS': 'true', 'D:http': 'true', 'D:mailto': 'true', 'D:tel': 'true',
    'D:geo': 'false', 'D:intent': 'false', 'D:file': 'false', 'D:content': 'false', 'D:javascript': 'false', 'D:data': 'false',
    'D:market': 'false', 'D:blob': 'false', 'D:sms': 'false', 'D:android-app': 'false', 'D:': 'false', 'D:null': 'false',
  };
  const falschD = Object.keys(erwartetD).filter(k => m[k] !== erwartetD[k]);
  F.push({
    name: 'P7 · Nach draussen nur, was die App wirklich oeffnet: https, http, mailto, tel — nie intent:, file:, content:, javascript:, data:, market:',
    r: falschD.length ? { ok: false, warum: falschD.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartetD[k] + ')').join(' · ') }
                      : { ok: true, info: '5 erlaubt, ' + (Object.keys(erwartetD).length - 5) + ' abgewiesen (auch leer und null)' },
  });
  const erwartetWE = {
    'WE:true|https|green-scan.ch|-1': 'paket', 'WE:false|https|green-scan.ch|-1': 'paket',
    'WE:true|https|checkout.stripe.com|-1': 'nein', 'WE:false|https|abc.supabase.co|-1': 'netz',
    'WE:true|https|green-scan.ch|8443': 'nein', 'WE:false|https|green-scan.ch|8443': 'netz',
    'WE:true|http|green-scan.ch|-1': 'nein', 'WE:true|null|null|-1': 'nein',
    'HR:https://green-scan.ch/?source=app': 'true', 'HR:about:blank': 'true', 'HR:https://checkout.stripe.com/x': 'false',
    'HR:https://green-scan.ch:8443/': 'false', 'HR:data:text/html,x': 'false', 'HR:about:blank#x': 'false', 'HR:null': 'false',
  };
  const falschWE = Object.keys(erwartetWE).filter(k => m[k] !== erwartetWE[k]);
  F.push({
    name: 'P8 · Der Hauptrahmen verlaesst den eigenen Ursprung nie: fremd im Hauptrahmen ist „nein" (auch ein POST), nur about:blank daneben',
    r: falschWE.length ? { ok: false, warum: falschWE.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartetWE[k] + ')').join(' · ') }
                       : { ok: true, info: '8 Weichen-Faelle, 7 Hauptrahmen-Faelle — Unterrahmen und Unteranfragen fremd bleiben „netz"' },
  });

  const erwartetM = { 'M:a.html': 'text/html', 'M:a.js': 'text/javascript', 'M:a.mjs': 'text/javascript',
    'M:a.css': 'text/css', 'M:a.json': 'application/json', 'M:a.png': 'image/png', 'M:a.svg': 'image/svg+xml',
    'M:a.bin': 'application/octet-stream', 'M:a': 'application/octet-stream', 'M:a.JS': 'text/javascript',
    // v33.59: die Lizenztexte im Paket (B6) und die Schriften — beide antworten mit ihrem Typ, nicht octet-stream.
    'M:a.txt': 'text/plain', 'M:a.woff2': 'font/woff2' };
  const falschM = Object.keys(erwartetM).filter(k => m[k] !== erwartetM[k]);
  F.push({
    name: 'P3 · mimeTyp ist eine GESCHLOSSENE Liste (Unbekanntes wird nicht geraten)',
    r: falschM.length ? { ok: false, warum: falschM.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartetM[k] + ')').join(' · ') }
                      : { ok: true, info: 'auch .JS und ohne Endung richtig' },
  });

  // Die Kopfzeilen muessen die ECHTEN aus _headers sein — sonst liefe die App
  // im Paket ohne CSP, schwaecher als im Browser, und niemand merkte es.
  const csp = m['H:Content-Security-Policy'] || '';
  const cspRepo = (fs.readFileSync(path.join(WURZEL, '_headers'), 'utf8')
    .match(/^\s+Content-Security-Policy:\s*(.+)$/m) || [])[1] || '';
  const hatHsts = Object.keys(m).some(k => /^H:Strict-Transport-Security/i.test(k));
  F.push({
    name: 'P4 · Kopfzeilen kommen aus _headers — dieselbe CSP wie im Web, ohne HSTS',
    r: (csp && cspRepo && csp.trim() === cspRepo.trim() && !hatHsts)
      ? { ok: true, info: Object.keys(m).filter(k => k.startsWith('H:')).length + ' Kopfzeilen, CSP identisch (' + csp.length + ' Zeichen)' }
      : { ok: false, warum: !csp ? 'keine CSP gelesen' : (hatHsts ? 'HSTS steht drin — eine Anweisung ueber einen Server, den es hier nicht gibt'
          : 'CSP weicht vom Repo ab: ' + csp.slice(0, 60) + ' … vs ' + cspRepo.slice(0, 60)) },
  });
}

// ===========================================================================
// RECHNUNG · Export.java (v33.53) — gegen android.jar 23 uebersetzt und AUSGEFUEHRT
// ===========================================================================
// Zwei Dinge auf einmal: (1) Export.java und Pfade.java uebersetzen mit
// `-bootclasspath android.jar` — eine Methode, die es auf API 23 nicht gibt
// (java.util.Base64, ein Lambda), faellt HIER auf und nicht erst im Paket.
// (2) Der Fahrer (scripts/apk/ExportFahrer.java) ruft die ECHTE Klasse gegen
// Grenzfaelle; je Regel ein guter und ein schlechter Fall.
let KANAL_KLASSEN = null;   // Verzeichnis mit den uebersetzten Klassen fuer den KanalFahrer
function rechnungExport() {
  const NAMEN = ['X0 · Export.java und Geteilt.java uebersetzen gegen android.jar 23 (kein API ueber 23, kein Lambda)',
    'X1 · Dateinamen: erlaubte Liste, Endung aus dem Katalog, kein Pfad, kein Punkt vorn',
    'X2 · Typen: GESCHLOSSENER Katalog — Drucken nur text/html',
    'X3 · base64url: rund in 300 Faellen, + / Leerzeichen und unmoegliche Laengen abgewiesen',
    'X4 · Abfrage: UTF-8 richtig, kaputte Kodierung und doppelte Schluessel abgewiesen',
    'X5 · Sammler: mehrere Teile → dieselben Bytes in der Spool-Datei, EIN Dialog je Datei',
    'X6 · Sammler: falscher Schluessel, Reihenfolge, Luecke, Ueberlaenge, Deckel — jedes mit eigenem Grund',
    'X7 · Verdraengen nur beim Sammeln — ein offener Dialog wird nie verdraengt, auch nicht mit rueckwaerts laufender Uhr',
    'X8 · Aufraeumen: verwaiste Spool-Dateien gehen, der wartende Vorgang bleibt',
    'X9 · Die Weiche: nur GET, nie Hauptrahmen, nur mit Kopfzeile, nur aus dem eigenen Ursprung — und Unsinn wirft nie',
    'X10 · Der Rueckruf an die Seite: geschlossene Liste, keine Einsetzung von Fremdem',
    'X11 · Die Antwort wiederholt nie, was die Seite geschickt hat; der Schluessel ist zufaellig'];
  if (!WERKZEUGE_DA) {
    NAMEN.forEach(n => F.push({ name: n, r: { offen: true, warum: 'kein javac/java — die Export-Rechnung wurde NICHT ausgefuehrt' } }));
    return;
  }
  const kl = path.join(TMP, 'export-klassen');
  fs.mkdirSync(kl, { recursive: true });
  const quellen = [path.join(ANDROID, 'src/ch/greenscan/app/Pfade.java'), path.join(ANDROID, 'src/ch/greenscan/app/Export.java'),
                   path.join(ANDROID, 'src/ch/greenscan/app/Geteilt.java'),
                   path.join(ANDROID, 'src/ch/greenscan/app/Rechte.java')];
  const jarDa = fs.existsSync(ANDROID_JAR);
  const args = ['-nowarn', '-encoding', 'UTF-8', '-d', kl].concat(jarDa ? ['-source', '8', '-target', '8', '-bootclasspath', ANDROID_JAR] : []).concat(quellen);
  const jc = spawnSync('javac', args, { encoding: 'utf8' });
  const jcFehler = String(jc.stderr).split('\n').filter(x => x && !/Picked up|warning|bootstrap|source value|target value|^Note:/.test(x));
  if (jc.status !== 0) {
    F.push({ name: NAMEN[0], r: { ok: false, warum: 'uebersetzt nicht' + (jarDa ? ' gegen android.jar 23' : '') + ': ' + (jcFehler[0] || '?') } });
    return;
  }
  F.push({ name: NAMEN[0], r: jarDa ? { ok: true, info: 'Pfade.java + Export.java + Geteilt.java + Rechte.java gegen ' + path.basename(path.dirname(ANDROID_JAR)) + '/android.jar, -source 8' }
                                    : { offen: true, warum: 'android.jar fehlt — mit dem Host-JDK uebersetzt, der API-23-Abgleich ist NICHT geprueft' } });
  const fj = spawnSync('javac', ['-nowarn', '-encoding', 'UTF-8', '-cp', kl, '-d', kl,
    path.join(FAHRER, 'ExportFahrer.java'), path.join(FAHRER, 'KanalFahrer.java'), path.join(FAHRER, 'GeteiltFahrer.java'), path.join(FAHRER, 'RechteFahrer.java')], { encoding: 'utf8' });
  if (fj.status !== 0) {
    F.push({ name: NAMEN[1], r: { ok: false, warum: 'Fahrer uebersetzen nicht: ' + String(fj.stderr).split('\n').filter(x => x && !/Picked up/.test(x))[0] } });
    return;
  }
  KANAL_KLASSEN = kl;
  const spoolDir = path.join(TMP, 'export-spool');
  fs.mkdirSync(spoolDir, { recursive: true });
  const run = spawnSync('java', ['-cp', kl, 'ExportFahrer', spoolDir], { encoding: 'utf8', timeout: 120000 });
  const m = {};
  String(run.stdout).split('\n').forEach(l => { const i = l.indexOf('\t'); if (i > 0) m[l.slice(0, i)] = l.slice(i + 1); });
  if (!Object.keys(m).length) {
    F.push({ name: NAMEN[1], r: { ok: false, warum: 'der Fahrer lieferte nichts: ' + String(run.stderr).split('\n').filter(x => x && !/Picked up/.test(x))[0] } });
    return;
  }
  // Ein Vergleich: erwartete Werte gegen die Ausgabe — mit Liste der Abweichungen.
  const pruef = (erwartet, info) => {
    const falsch = Object.keys(erwartet).filter(k => m[k] !== erwartet[k]);
    return falsch.length ? { ok: false, warum: falsch.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartet[k] + ')').join(' · ') }
                         : { ok: true, info: info || (Object.keys(erwartet).length + ' Faelle') };
  };
  F.push({ name: NAMEN[1], r: pruef({
    'N:0': 'GreenScan-Backup-2026-10-09.json', 'N:1': 'etc-passwd.txt', 'N:2': 'a-b-c.csv', 'N:3': 'versteckt.json',
    'N:4': 'greenscan-export.png', 'N:5': 'greenscan-export.png', 'N:6': 'bericht.html.csv', 'N:7': 'plan.jpg',
    'N:8': 'Pflanzen-Liste.csv', 'N:9': 'gpj.exe.jpg', 'N:10': 'x'.repeat(80) + '.txt', 'N:11': 'greenscan-export.txt',
    'N:12': 'a-b.txt', 'N:13': 'greenscan-plan-2026-10-09.html',
  }, '14 Namen — Pfad, Steuerzeichen, Schreibrichtungs-Zeichen, Endung, Ueberlaenge') });
  F.push({ name: NAMEN[2], r: pruef({
    'T:0': 'text/csv', 'T:1': 'application/gpx+xml', 'T:2': 'text/html', 'T:3': 'NULL', 'T:4': 'NULL',
    'T:5': 'NULL', 'T:6': 'NULL', 'T:7': 'NULL', 'T:8': 'image/png', 'T:9': 'application/json',
  }) });
  F.push({ name: NAMEN[3], r: pruef({
    'B:rund': '300', 'B:+/+/': 'NULL', 'B:ab+c': 'NULL', 'B:ab/c': 'NULL', 'B:ab c': 'NULL', 'B:A': 'NULL',
    'B:AA': '1', 'B:AB': 'NULL', 'B:AAA=': '2', 'B:AA==': '1', 'B:AA===': 'NULL', 'B:AAAA': '3', 'B:QUJD': '3', 'B:': '0',
  }) });
  F.push({ name: NAMEN[4], r: pruef({
    'U:ue': '\\u00fc', 'U:ff': 'NULL', 'U:prozent': '100% Bio', 'U:roh': 'NULL', 'U:plus': 'a+b', 'U:doppelt': 'NULL', 'U:kaputt': 'NULL',
  }) });
  F.push({ name: NAMEN[5], r: pruef({
    'S:start': '200 ok', 'S:kform': 'true', 'S:teile_ok': 'true', 'S:fertig': '200 ok', 'S:zustand_nach_fertig': 'wartet',
    'S:datei_name': 'x.json', 'S:datei_typ': 'application/json', 'S:gleich': 'true', 'S:fertig2': '200 id',
    'S:teil_nach_fertig': '200 id', 'S:abschliessen': 'true', 'S:spool_weg': 'true', 'S:zustand_frei': 'frei',
  }, '700 000 Bytes in 4 Teilen, byte-gleich in der Spool-Datei; zweites „fertig" abgewiesen; Spool nach dem Abschluss weg') });
  F.push({ name: NAMEN[6], r: pruef({
    'F:falscher_k': '200 schluessel', 'F:ohne_k': '200 schluessel', 'F:reihenfolge': '200 teil', 'F:zustand_bleibt': 'sammeln',
    'F:teil0': '200 ok', 'F:doppelt': '200 teil', 'F:fehlt': '200 unvollstaendig', 'F:fehlt_frei': 'frei', 'F:fehlt_spool': 'false',
    'F:zu_lang': '200 laenge', 'F:zu_lang_frei': 'frei', 'F:kaputt_kodiert': '200 kodierung', 'F:kaputt_bleibt': 'sammeln',
    'F:zu_gross_speichern': '200 zu_gross', 'F:zu_gross_drucken': '200 zu_gross', 'F:drucken_max_ok': '200 ok',
    'F:teile_null': '200 teile', 'F:teile_zuviel': '200 teile', 'F:teile_tragen_nicht': '200 teile',
    'F:id': '200 id', 'F:ziel': '200 ziel', 'F:typ': '200 typ', 'F:drucken_csv': '200 typ',
  }) });
  F.push({ name: NAMEN[7], r: pruef({
    'V:b_bei_60000': '200 beschaeftigt', 'V:b_bei_60001': '200 ok', 'V:a_spool_weg': 'true', 'V:a_teil': '200 id',
    'V:a_abschliessen': 'false', 'V:b_lebt': 'sammeln/verdraengt000002', 'V:b_fertig': '200 ok',
    'V:c_wartet_60001': '200 beschaeftigt', 'V:c_wartet_600000': '200 beschaeftigt', 'V:c_wartet_600001': '200 ok',
    'V:uhr_zurueck_sammeln': '200 ok', 'V:uhr_zurueck_wartet': '200 beschaeftigt',
  }, 'Grenzen auf die Millisekunde: 60 000 / 60 001 beim Sammeln, 600 000 / 600 001 beim Warten') });
  F.push({ name: NAMEN[8], r: pruef({ 'A:geloescht': '2', 'A:uebrig': 'jung0000aaaa.part,keep0000aaaa.part' }) });
  F.push({ name: NAMEN[9], r: pruef({
    'W:haupt': '403 herkunft', 'W:ohne_kopf': '403 herkunft', 'W:kopf_gross': '403 herkunft', 'W:referer_fremd': '403 herkunft',
    'W:origin_null': '403 herkunft', 'W:post': '405 methode', 'W:options': '405 methode', 'W:pfad': '404 pfad',
    'W:null_kopf': '403 herkunft', 'W:null_sammler': '200 huelle', 'W:gut': '200 ok', 'W:teil': '200 ok',
    'W:fertig': '200 ok mit Datei probe.txt', 'W:unsinn_geworfen': '0', 'W:unsinn_status_fremd': '0',
  }, '12 Riegel-Faelle, ein ganzer Weg durch die Weiche, 3000 Unsinns-Anfragen ohne eine Ausnahme') });
  F.push({ name: NAMEN[10], r: pruef({
    'R:gut': "window.gsHuelleDateiErgebnis && window.gsHuelleDateiErgebnis('abcdefgh12345678','gespeichert');",
    'R:id_boese': 'NULL', 'R:zustand_boese': 'NULL', 'R:zustand_fremd': 'NULL',
  }) });
  F.push({ name: NAMEN[11], r: pruef({ 'J:start': 'true', 'J:typ': '{"huelle":1,"ok":false,"grund":"typ"}', 'K:verschieden': 'true' }) });
}

// ===========================================================================
// RECHNUNG · Geteilt.java (v33.56) — ein geteiltes Foto in der Huelle
// ===========================================================================
// Dieselbe Bauform wie Export: die Klasse ist uebersetzt (rechnungExport, X0),
// der Fahrer (scripts/apk/GeteiltFahrer.java) ruft sie mit gestellter Uhr und
// Attrappen-Quellen. Je Regel beide Richtungen: was angenommen werden MUSS, und
// was nie durchgehen darf.
function rechnungGeteilt() {
  const NAMEN = [
    'G1 · Quelle: nur content://, nie file://, nie der eigene Anbieter (auch nicht als Unter-Name), nie ein @ in der Autoritaet',
    'G2 · Typ an den BYTES: JPEG/PNG/GIF/WebP, HEIC mit eigenem Grund — WAV, AVIF, MP4, HTML und Kurzes sind kein Bild',
    'G3 · Kopie mit Deckel: genau 15 MiB gehen, ein Byte mehr nicht; ein Rohr in kleinen Stuecken kommt byte-gleich an',
    'G4 · Fach: ein spaetes Teilen ueberschreibt kein neueres, hoechstens zwei Kopien, ein Platz wird je Nummer einmal frei, 8 Faeden ohne Ausnahme',
    'G5 · Fristen und zwei Schritte: holen verbraucht nichts, gezeigt heisst frisch, „weg" wird gesagt, quittiert wird nur das gezeigte Foto',
    'G6 · Die Weiche: nur GET, nie Hauptrahmen, nur mit X-GS-Huelle: geteilt — der Wert des Export-Kanals gilt hier nicht und umgekehrt',
    'G7 · Annehmen: jede Ausnahme der Quelle (auch SecurityException, OutOfMemoryError) endet in einem Grund, der Strom wird geschlossen — auch einer, der nie endet',
    'G8 · Nur SEND und SEND_MULTIPLE — nie eine wiederhergestellte Activity, nie ein Start aus der Liste der letzten Apps',
    'G9 · Der Anstoss an die Seite ist ein fester Text ohne Daten',
    'G10 · Je Teilen lebt KEIN Waechter-Faden weiter: 200 schnelle Teilen hinterlassen hoechstens einen Faden, und keine offene Frist',
    'G11 · Dateiauswahl: dieselbe Quellen-Regel wie beim Teilen — file://, die eigene Autoritaet und ein @ fallen aus der Liste',
    'G12 · Haengt bei einem Anbieter schon close(), laeuft die Frist der anderen trotzdem ab: der zweite Platz wird frei, das naechste Teilen geht (Brett 971d)',
  ];
  if (!KANAL_KLASSEN) {
    NAMEN.forEach(n => F.push({ name: n, r: WERKZEUGE_DA ? { ok: false, warum: 'Geteilt.java wurde nicht uebersetzt (siehe X0)' }
                                                       : { offen: true, warum: 'kein javac/java — die Rechnung wurde NICHT ausgefuehrt' } }));
    return;
  }
  const run = spawnSync('java', ['-cp', KANAL_KLASSEN, 'GeteiltFahrer'], { encoding: 'utf8', timeout: 180000 });
  const m = {};
  String(run.stdout).split('\n').forEach(l => { const i = l.indexOf('\t'); if (i > 0) m[l.slice(0, i)] = l.slice(i + 1); });
  if (!Object.keys(m).length) {
    NAMEN.forEach(n => F.push({ name: n, r: { ok: false, warum: 'der Fahrer lieferte nichts: ' + String(run.stderr).split('\n').filter(x => x && !/Picked up/.test(x))[0] } }));
    return;
  }
  const pruef = (erwartet, info) => {
    const falsch = Object.keys(erwartet).filter(k => m[k] !== erwartet[k]);
    return falsch.length ? { ok: false, warum: falsch.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartet[k] + ')').join(' · ') }
                         : { ok: true, info: info || (Object.keys(erwartet).length + ' Faelle') };
  };
  const J = (g, n) => '200 {"huelle":1,"ok":false,"grund":"' + g + '"' + (n ? ',"n":' + n : '') + '}';
  const OK = '200 {"huelle":1,"ok":true}';
  const HER = '403 {"huelle":1,"ok":false,"grund":"herkunft"}';
  F.push({ name: NAMEN[0], r: pruef({
    'Q:content': 'true', 'Q:CONTENT': 'true', 'Q:aehnlich': 'true', 'Q:file': 'false', 'Q:file_eigen': 'false', 'Q:http': 'false',
    'Q:file_localhost': 'false', 'Q:eigen': 'false', 'Q:eigen_gross': 'false', 'Q:eigen_unter': 'false', 'Q:at': 'false', 'Q:leer': 'false', 'Q:null': 'false', 'Q:null_aut': 'false',
  }, '3 angenommen (auch ch.greenscan.apps — ein fremdes Paket), 11 abgewiesen (auch file://localhost)') });
  F.push({ name: NAMEN[1], r: pruef({
    'T:jpeg': 'image/jpeg', 'T:png': 'image/png', 'T:gif': 'image/gif', 'T:webp': 'image/webp', 'T:heic': 'heic', 'T:mif1': 'heic',
    'T:png_kaputt': 'null', 'T:wav': 'null', 'T:avif': 'null', 'T:mp4': 'null', 'T:kurz': 'null', 'T:n_kurz': 'null', 'T:html': 'null', 'T:null': 'null',
  }) });
  F.push({ name: NAMEN[2], r: pruef({
    'K:genau': '100', 'K:eins_zu_viel': 'ZuGross', 'K:tropfen_gleich': 'true', 'K:wirft': 'IOException', 'K:null': 'IOException', 'K:max': '15728640',
  }, '3 MiB in Stuecken zu 1013 Bytes byte-gleich · Deckel 15 728 640') });
  F.push({ name: NAMEN[3], r: pruef({
    'F:anfang': 'leer ' + J('nichts'), 'F:kommt': 'kommt ' + J('kommt', 1), 'F:a_spaet': 'false', 'F:b': 'true 200 bytes image/jpeg 2000 x3 n2',
    'F:laufend_null': '0', 'F:einmal_frei': '1 true', 'F:dritte': '0 fehler ' + J('beschaeftigt', 3), 'F:danach_laufend': '0 fehler', 'F:wieder_frei': 'true 1',
    'F:heic': J('heic', 1), 'F:kein_bild': J('kein_bild', 2), 'F:grund_fremd': J('fehler', 3), 'F:faeden': '0 0 true',
  }, '„leer" heisst nichts geteilt (Grund nichts) — der Grund „leer" ist ein Teilen ohne Foto · 400 Teilen auf 8 Faeden') });
  F.push({ name: NAMEN[4], r: pruef({
    'Z:kommt_grenze': 'kommt', 'Z:kommt_zu_lang': J('fehler', 1), 'Z:spaet_ablegen': 'false', 'Z:laufend': '0', 'Z:spaet_ohne_fragen': 'false fehler',
    'Z:holen1': '200 bytes image/jpeg 2000 x1 n2', 'Z:holen2': '200 bytes image/jpeg 2000 x1 n2', 'Z:frisch': 'bereit',
    'Z:weg': J('weg', 2), 'Z:weg_bleibt': J('weg', 2), 'Z:weg_dann_nichts': J('nichts'), 'Z:rueckwaerts': J('weg', 3),
    'Z:quitt_alt': OK + ' 200 bytes image/jpeg 77 x1 n2', 'Z:quitt_neu': OK + ' leer',
    'Z:quitt_alles_waehrend_kopie': OK + ' leer', 'Z:kopie_nach_abmelden': 'false leer 0',
    'Z:fehler_bleibt_bis_quittiert': J('gross', 5) + ' | ' + J('gross', 5), 'Z:fehler_quittiert': J('nichts'),
  }, 'Grenzen auf die Millisekunde (60 000 / 60 001) · eine Kopie, die nach dem Abmelden fertig wird, legt nichts ab') });
  F.push({ name: NAMEN[5], r: pruef({
    'W:gut': '200 bytes image/jpeg 2000 x2 n1', 'W:ohne_origin': '200 bytes image/jpeg 2000 x2 n1',
    'W:haupt': HER, 'W:post': '405 {"huelle":1,"ok":false,"grund":"methode"}', 'W:ohne_kopf': HER, 'W:kopf_datei': HER, 'W:kopf_gross': HER,
    'W:origin_null': HER, 'W:origin_fremd': HER, 'W:referer_fremd': HER,
    'W:pfad': '404 {"huelle":1,"ok":false,"grund":"pfad"}', 'W:pfad_fremd': '404 {"huelle":1,"ok":false,"grund":"pfad"}',
    'W:null_fach': J('fehler'), 'W:null_kopf': HER,
    'W:quitt_kaputt': J('fehler') + ' bereit', 'W:quitt_falsch': OK + ' bereit', 'W:quitt_richtig': OK + ' leer',
    'W:export_mit_geteilt': '403 {"huelle":1,"ok":false,"grund":"herkunft"}', 'W:unsinn': '0 0',
  }, '17 Riegel-Faelle · 3000 Unsinns-Anfragen: 0 Ausnahmen, 0× Bytes ohne die richtige Kopfzeile') });
  F.push({ name: NAMEN[6], r: pruef({
    'A:gut': 'bereit 200 bytes image/jpeg 2000 x4 n1 zu=true', 'A:ohne_uri': 'fehler ' + J('leer', 2),
    'A:file': 'fehler ' + J('quelle', 3) + ' geoeffnet=0', 'A:eigen': 'fehler ' + J('quelle', 4) + ' geoeffnet=0',
    'A:security': 'fehler ' + J('fehler', 5), 'A:oom': 'fehler ' + J('fehler', 6) + ' zu=true', 'A:runtime': 'fehler ' + J('fehler', 7) + ' zu=true',
    'A:null_strom': 'fehler ' + J('fehler', 8), 'A:gross': 'fehler ' + J('gross', 9) + ' zu=true', 'A:heic': 'fehler ' + J('heic', 10),
    'A:laufend': '0', 'A:gescheitert': 'fehler ' + J('fehler', 11) + ' 0', 'A:null_fach': 'fehler',
    'A:ohne_nummer': 'fehler geoeffnet=0', 'A:waechter': 'fehler 0 zu=true true', 'A:waechter_still': 'bereit bereit',
  }, 'eine abgewiesene Quelle wird gar nicht erst geoeffnet · laufend am Ende 0 · ein haengender Strom wird nach der Frist geschlossen, der Platz ist frei') });
  F.push({ name: NAMEN[7], r: pruef({
    'S:send': 'true', 'S:multiple': 'true', 'S:main': 'false', 'S:view': 'false', 'S:null': 'false', 'S:wiederhergestellt': 'false', 'S:aus_der_liste': 'false',
  }) });
  F.push({ name: NAMEN[8], r: pruef({ 'R:rueckruf': 'window.gsHuelleGeteilt && window.gsHuelleGeteilt();', 'R:json_ok': '{"huelle":1,"ok":true}' }) });
  F.push({ name: NAMEN[9], r: pruef({ 'V:faeden': '200 hoechstens1', 'V:offen': '0' },
    '200 Teilen mit der echten Frist (60 s) → hoechstens ein Waechter-Faden, 0 offene Fristen · A:waechter schliesst einen haengenden Strom weiter') });
  F.push({ name: NAMEN[10], r: pruef({
    'D:auswahl': '[0, 4, 5]', 'D:nur_file': '[]', 'D:null': '[]', 'D:ungleich': '[]', 'D:leer': '[]',
  }, '9 Adressen → 3 bleiben (Medien, Fotos, media) · file://, eigene Autoritaet, Unter-Name, https, @ und null fallen weg · ungleiche Listen → nichts') });
  F.push({ name: NAMEN[11], r: pruef({
    'H:frist_b': 'a_zu=true b_zu=true laufend=1 fehler', 'H:danach': 'bereit', 'H:geloest': '0 0',
  }, 'A haengt in close(), B wird nach seiner Frist geschlossen · danach nimmt das Fach wieder an · kein Schliess-Faden bleibt') });
}

// ===========================================================================
// RECHNUNG · Rechte.java (Brett e919) — die Reihenfolge der Berechtigungsfragen
// ===========================================================================
// Android nimmt EINE requestPermissions-Anfrage zur Zeit, eine zweite bekommt
// sofort ein leeres Ergebnis. scripts/apk/RechteFahrer.java spielt genau das nach.
function rechnungRechte() {
  const name = 'Q1 · Berechtigungsfragen: jede bekommt ihre Antwort, nie zwei Dialoge zugleich, der Standort wartet auf die Kamera — und ein leeres Ergebnis entsteht gar nicht erst';
  if (!KANAL_KLASSEN) {
    F.push({ name, r: WERKZEUGE_DA ? { ok: false, warum: 'Rechte.java wurde nicht uebersetzt (siehe X0)' }
                                   : { offen: true, warum: 'kein javac/java — die Rechnung wurde NICHT ausgefuehrt' } });
    return;
  }
  const run = spawnSync('java', ['-cp', KANAL_KLASSEN, 'RechteFahrer'], { encoding: 'utf8', timeout: 60000 });
  const m = {};
  String(run.stdout).split('\n').forEach(l => { const i = l.indexOf('\t'); if (i > 0) m[l.slice(0, i)] = l.slice(i + 1); });
  const erwartet = {
    'Q:einzeln': 'k1+ k2+ | dialoge=[71] leer=0',
    'Q:doppelt_ja': 'k1+ k2+ | dialoge=[71] leer=0',
    'Q:doppelt_nein': 'k1- k2- | dialoge=[71] leer=0',
    'Q:gemischt': 'k1+ o1+ | dialoge=[71, 72] leer=0',
    'Q:inzwischen': 'k1- o1+ | dialoge=[71] leer=0',
    'Q:zurueck': 'k2+ | dialoge=[71] leer=0',
    'Q:wirft': 'k2+ o1+ | dialoge=[71, 72] leer=0',
    'Q:ende': 'k1- o1- | dialoge=[71] leer=0',
    'Q:fremd': '| dialoge=[72] leer=0',
  };
  const falsch = Object.keys(erwartet).filter(k => String(m[k]).trim() !== erwartet[k]);
  F.push({ name, r: falsch.length ? { ok: false, warum: falsch.map(k => k + ' → ' + m[k] + ' (erwartet ' + erwartet[k] + ')').join(' · ') + (run.status ? ' · ' + String(run.stderr).split('\n').filter(x => /Exception|Error/.test(x))[0] : '') }
                                  : { ok: true, info: Object.keys(erwartet).length + ' Lagen gegen eine Android-Attrappe mit EINER Anfrage zur Zeit' } });
}

// ===========================================================================
// PAKET · build.sh wirklich laufen lassen und im APK nachsehen
// ===========================================================================
const B6_NAME = 'B6 · Die Lizenztexte der mitgelieferten Fremd-Dateien liegen im Paket (byte-gleich, am Web-Pfad)';
// Jeder Lizenztext unter assets/, relativ zur Wurzel (dieselben Pfade wie im Web).
function lizenzDateien() {
  const aus = [];
  (function lauf(d) {
    fs.readdirSync(path.join(WURZEL, d), { withFileTypes: true }).forEach(e => {
      const rel = d + '/' + e.name;
      if (e.isDirectory()) lauf(rel);
      else if (/^(licen[cs]e|copying|notice)/i.test(e.name) || /^licen[cs]e-/i.test(e.name)) aus.push(rel);
    });
  })('assets');
  return aus.sort();
}
function paket() {
  if (!BAU_DA) {
    const w = { offen: true, warum: 'Android-Werkzeuge fehlen (aapt/zipalign/apksigner/dexer/android.jar) — das Paket wurde NICHT gebaut. '
      + 'Auf Debian/Ubuntu: apt-get install -y android-sdk-build-tools android-sdk-platform-23 dalvik-exchange' };
    ['B1 · Die Liste ist das Paket: alles, was die App vom eigenen Ursprung laedt, liegt darin',
     'B2 · Das Paket enthaelt die ECHTEN Dateien (byte-gleich)',
     'B3 · Die Version ist EINE Zahl — GS_VERSION steht im Paket',
     'B4 · targetSdk laesst sich auf einem aktuellen Telefon installieren',
     'B5 · Im gebauten Paket nimmt die App SEND und SEND_MULTIPLE an — mit genau den Typen der PWA',
     B6_NAME,
     'B7 · Ein Uebersetzungsfehler bricht den Bau ab — kein Paket ohne MainActivity, kein „FERTIG"'].forEach(n => F.push({ name: n, r: w }));
    return null;
  }
  const bau = spawnSync('bash', [path.join(ANDROID, 'build.sh')], { encoding: 'utf8', cwd: WURZEL, timeout: 600000 });
  const apk = (String(bau.stdout).match(/(\S+greenscan-\S+\.apk)/) || [])[1];
  if (bau.status !== 0 || !apk || !fs.existsSync(apk)) {
    const w = { ok: false, warum: 'build.sh ist fehlgeschlagen: ' + String(bau.stdout + bau.stderr).split('\n').filter(Boolean).slice(-2).join(' | ') };
    F.push({ name: 'B2 · Das Paket enthaelt die ECHTEN Dateien (byte-gleich)', r: w });
    return null;
  }
  const liste = String(spawnSync('unzip', ['-Z1', apk], { encoding: 'utf8' }).stdout).split('\n').filter(Boolean);
  const imPaket = new Set(liste.filter(x => x.startsWith('assets/www/')).map(x => x.slice('assets/www/'.length)));

  // B1 — was laedt die App vom EIGENEN Ursprung?
  const gebraucht = new Set();
  const roh = QUELLE_OHNE.match(/(?:src|href)="((?!https?:|data:|blob:|javascript:|mailto:|#)[^"]+)"/g) || [];
  roh.forEach(t => {
    let u = t.replace(/^(?:src|href)="/, '').replace(/"$/, '').split('?')[0].split('#')[0];
    u = u.replace(/^\.?\//, '');
    if (!u || u.indexOf('{') >= 0 || u.indexOf('$') >= 0) return;
    if (!/\.(js|css|png|svg|json|html|webp|jpg|jpeg|ico|woff2?)$/i.test(u)) return;
    gebraucht.add(u);
  });
  // Und was der Service Worker als Schale vorlaedt (SHELL_URLS) — das ist die
  // Liste, die im Web „offline verfuegbar" bedeutet. Im Paket muss sie erst
  // recht drin sein.
  const SW = fs.readFileSync(path.join(WURZEL, 'sw.js'), 'utf8');
  const shell = (SW.match(/const SHELL_URLS = \[([\s\S]*?)\];/) || ['', ''])[1];
  (shell.match(/'\/([^']+)'/g) || []).forEach(t => {
    const u = t.slice(2, -1).split('?')[0];
    if (u && u !== 'index.html') gebraucht.add(u);
  });
  const fehlen = [...gebraucht].filter(u => !imPaket.has(u) && !imPaket.has(u.replace(/^\//, '')));
  F.push({
    name: 'B1 · Die Liste ist das Paket: alles, was die App vom eigenen Ursprung laedt, liegt darin',
    r: fehlen.length ? { ok: false, warum: fehlen.length + ' Datei(en) fehlen im Paket — ohne Empfang sind sie weg: ' + fehlen.slice(0, 6).join(', ') }
                     : { ok: true, info: gebraucht.size + ' gebrauchte Dateien, ' + imPaket.size + ' im Paket' },
  });

  // B2 — byte-gleich, nicht „sieht aus wie"
  const proben = ['index.html', 'data/plants.v1.js', 'sw.js', '_headers', 'manifest.json'];
  const ungleich = proben.filter(f => {
    if (!imPaket.has(f)) return true;
    const aus = spawnSync('unzip', ['-p', apk, 'assets/www/' + f], { maxBuffer: 1 << 28 });
    return md5(aus.stdout) !== md5(fs.readFileSync(path.join(WURZEL, f)));
  });
  F.push({
    name: 'B2 · Das Paket enthaelt die ECHTEN Dateien (byte-gleich)',
    r: ungleich.length ? { ok: false, warum: ungleich.join(', ') + ' fehlen oder weichen ab' }
                       : { ok: true, info: proben.length + ' Proben byte-gleich · ' + Math.round(fs.statSync(apk).size / 1048576 * 10) / 10 + ' MB APK' },
  });

  // B3/B4 — was das Paket ueber sich SAGT
  const badging = String(spawnSync('aapt', ['dump', 'badging', apk], { encoding: 'utf8' }).stdout);
  const vName = (badging.match(/versionName='([^']*)'/) || [])[1];
  const vCode = parseInt((badging.match(/versionCode='([^']*)'/) || [])[1], 10);
  const pkg = (badging.match(/package: name='([^']*)'/) || [])[1];
  const tgt = parseInt((badging.match(/targetSdkVersion:'([^']*)'/) || [])[1], 10);
  const min = parseInt((badging.match(/sdkVersion:'([^']*)'/) || [])[1], 10);
  const roheV = GS_VERSION.replace(/^v/, '');
  const soll = parseInt(roheV.split('.')[0], 10) * 1000 + parseInt(roheV.split('.')[1], 10);
  const assetlinksPkg = (() => {
    try { return JSON.parse(fs.readFileSync(path.join(WURZEL, '.well-known/assetlinks.json'), 'utf8'))[0].target.package_name; }
    catch (_) { return null; }
  })();
  F.push({
    name: 'B3 · Die Version ist EINE Zahl — GS_VERSION steht im Paket, und der Paketname passt zu assetlinks',
    r: (vName === roheV && vCode === soll && pkg === assetlinksPkg)
      ? { ok: true, info: pkg + ' · ' + vName + ' · Code ' + vCode }
      : { ok: false, warum: 'versionName ' + vName + ' (erwartet ' + roheV + ') · versionCode ' + vCode + ' (erwartet ' + soll + ') · package ' + pkg + ' vs assetlinks ' + assetlinksPkg },
  });
  F.push({
    name: 'B4 · targetSdk laesst sich auf einem aktuellen Telefon installieren',
    r: (tgt >= 24 && min >= 23)
      ? { ok: true, info: 'minSdk ' + min + ' (Laufzeitrechte ab 23) · targetSdk ' + tgt }
      : { ok: false, warum: 'minSdk ' + min + ' / targetSdk ' + tgt + ' — Android 14 verweigert die Installation unter targetSdk 23, Android 15 unter 24' },
  });
  // B5 — was das GEBAUTE Paket Android ueber das Teilen sagt (v33.56). Gelesen
  // wird der uebersetzte Baum, nicht die Quelldatei: aapt koennte einen Filter
  // verwerfen oder umbauen, und dann boete sich die App im Teilen-Blatt nicht an.
  const baum = String(spawnSync('aapt', ['dump', 'xmltree', apk, 'AndroidManifest.xml'], { encoding: 'utf8' }).stdout);
  const filterImPaket = baum.split(/E: intent-filter/).slice(1).map(blk => ({
    aktionen: [...blk.matchAll(/android:name\([^)]*\)="(android\.intent\.(?:action|category)\.[A-Z_]+)"/g)].map(x => x[1]),
    typen: [...blk.matchAll(/android:mimeType\([^)]*\)="([^"]+)"/g)].map(x => x[1]).sort(),
  }));
  const typenWebB = (() => { try { return JSON.parse(fs.readFileSync(path.join(WURZEL, 'manifest.json'), 'utf8')).share_target.params.files[0].accept.slice().sort(); } catch (_) { return []; } })();
  const b5 = ['SEND', 'SEND_MULTIPLE'].map(akt => {
    const f = filterImPaket.find(x => x.aktionen.indexOf('android.intent.action.' + akt) >= 0);
    if (!f) return akt + ' fehlt im Paket';
    if (f.aktionen.indexOf('android.intent.category.DEFAULT') < 0) return akt + ' ohne DEFAULT';
    return JSON.stringify(f.typen) === JSON.stringify(typenWebB) ? null : akt + ': ' + f.typen.join(',');
  }).filter(Boolean);
  F.push({
    name: 'B5 · Im gebauten Paket nimmt die App SEND und SEND_MULTIPLE an — mit genau den Typen der PWA',
    r: b5.length ? { ok: false, warum: b5.join(' · ') + ' (erwartet ' + typenWebB.join(',') + ')' }
                 : { ok: true, info: filterImPaket.length + ' Filter im Paket · SEND + SEND_MULTIPLE · ' + typenWebB.join(', ') },
  });
  // B6 — die Lizenztexte reisen mit (v33.59). Die Pflicht haengt an der
  // WEITERGABE, nicht daran, ob die App die Datei liest: wer Schriften (OFL 1.1)
  // und pdf.js (Apache-2.0) im APK verteilt, legt den Lizenztext dazu. Gesucht
  // wird jeder Lizenztext unter assets/ (nicht eine feste Liste) — eine neue
  // Bibliothek mit LICENSE daneben ist damit ab dem ersten Bau geprueft.
  const lizenzen = lizenzDateien();
  const b6 = lizenzen.filter(f => {
    if (!imPaket.has(f)) return true;
    const aus = spawnSync('unzip', ['-p', apk, 'assets/www/' + f], { maxBuffer: 1 << 24 });
    return md5(aus.stdout) !== md5(fs.readFileSync(path.join(WURZEL, f)));
  });
  F.push({
    name: B6_NAME,
    r: !lizenzen.length ? { ok: false, warum: 'kein Lizenztext unter assets/ gefunden — die Suche misst nichts' }
      : b6.length ? { ok: false, warum: b6.length + ' von ' + lizenzen.length + ' fehlen im Paket oder weichen ab: ' + b6.join(', ') }
      : { ok: true, info: lizenzen.length + ' Lizenztexte byte-gleich an ihrem Web-Pfad: ' + lizenzen.join(', ') },
  });

  // B7 — v33.72 (Audit „Android-Huelle"). build.sh liess die Ausgabe von javac
  // durch einen Filter mit `|| true` laufen: ein Uebersetzungsfehler in
  // MainActivity ergab „1 error", javac schrieb trotzdem 17 von 40 Klassen, und
  // das Skript baute und signierte ein Paket OHNE MainActivity mit Exit 0.
  // Der Fall FAEHRT das: eine Kopie von android/ mit einem Fehler in
  // MainActivity, daneben das Wurzelverzeichnis als Verweise — der Bau muss
  // abbrechen, und es darf kein Paket daliegen.
  let b7;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-apk-bruch-'));
  try {
    fs.cpSync(ANDROID, path.join(tmp, 'android'), { recursive: true, filter: (q) => !/[\\/]android[\\/](build|\.keystore-dev)([\\/]|$)/.test(q) });
    for (const e of fs.readdirSync(WURZEL)) { if (e === 'android' || e === '.git' || e === 'node_modules') continue; fs.symlinkSync(path.join(WURZEL, e), path.join(tmp, e)); }
    const mj = path.join(tmp, 'android/src/ch/greenscan/app/MainActivity.java');
    const vorher = fs.readFileSync(mj, 'utf8');
    const kaputt = vorher.replace('web.canGoBack()', 'web.canGoBackX()');
    if (kaputt === vorher) b7 = { ok: false, warum: 'die Bruchstelle (web.canGoBack()) steht nicht mehr in MainActivity — der Fall stellt seinen Fehler nicht her' };
    else {
      fs.writeFileSync(mj, kaputt);
      const lauf = spawnSync('bash', [path.join(tmp, 'android/build.sh')], { encoding: 'utf8', cwd: tmp, timeout: 600000 });
      const aus = String(lauf.stdout) + String(lauf.stderr);
      const pakete = fs.existsSync(path.join(tmp, 'android/build')) ? fs.readdirSync(path.join(tmp, 'android/build')).filter(n => /\.apk$/.test(n)) : [];
      if (lauf.status === 0) b7 = { ok: false, warum: 'build.sh endet mit Exit 0, obwohl MainActivity nicht uebersetzt (' + (/1 error/.test(aus) ? 'javac meldete „1 error"' : 'javac-Meldung nicht gefunden') + ')' + (pakete.length ? ' — und legt ' + pakete[0] + ' ab' : '') };
      else if (pakete.length) b7 = { ok: false, warum: 'build.sh bricht ab (Exit ' + lauf.status + '), aber es liegt ein Paket da: ' + pakete.join(', ') };
      else if (!/canGoBackX/.test(aus)) b7 = { ok: false, warum: 'der Bau bricht ab (Exit ' + lauf.status + '), nennt aber den Fehler nicht: ' + aus.split('\n').filter(Boolean).slice(-2).join(' | ') };
      else b7 = { ok: true, info: 'ein Fehler in MainActivity → Exit ' + lauf.status + ', javac nennt die Stelle, kein Paket' };
    }
  } catch (e) { b7 = { ok: false, warum: 'Ausnahme: ' + (e && e.message) }; }
  finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  F.push({ name: 'B7 · Ein Uebersetzungsfehler bricht den Bau ab — kein Paket ohne MainActivity, kein „FERTIG"', r: b7 });
  return apk;
}

// ===========================================================================
// RAND · der Quelltext der Huelle
// ===========================================================================
function rand() {
  // R1 — die eine Regel, die das ganze Stueck traegt.
  const rumpf = (ohneKommentare(ASSETSERVER).match(/WebResourceResponse beantworte\(Uri u[^)]*\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  // NACH der ganzen Waechterzeile schneiden, nicht am Aufruf: das `return null`
  // fuer FREMDE Urspruenge steht auf derselben Zeile und ist genau richtig —
  // ein Schnitt am Aufruf zaehlt es mit und meldet den gesunden Fall.
  const nachTor = rumpf.split(/if \(!imUrsprung\(u\)\) return null;/)[1] || '';
  const nulls = (nachTor.match(/return null;/g) || []).length;
  const hat404 = /vierNullVier\(\)/.test(nachTor);
  F.push({
    name: 'R1 · Fuer den EIGENEN Ursprung nie null — sonst holt die WebView es aus dem Netz',
    r: (nulls === 0 && hat404)
      ? { ok: true, info: 'nach dem Ursprungs-Tor kein return null, dafuer eine echte 404 aus dem Paket' }
      : { ok: false, warum: nulls + '× `return null` nach dem Ursprungs-Tor' + (hat404 ? '' : ' und keine 404-Antwort') },
  });

  // R2 — keine Bruecke, keine Datei-Tueren.
  const MAINACT_OHNE = ohneKommentare(MAINACT);
  const bruecken = (MAINACT_OHNE.match(/addJavascriptInterface/g) || []).length;
  const aus = ['setAllowFileAccess(false)', 'setAllowContentAccess(false)',
               'setAllowFileAccessFromFileURLs(false)', 'setAllowUniversalAccessFromFileURLs(false)',
               'setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW)'];
  const offen2 = aus.filter(a => MAINACT_OHNE.indexOf(a) < 0);
  F.push({
    name: 'R2 · Keine Bruecke nach Android, keine Tuer zu den Dateien des Geraets',
    r: (bruecken === 0 && offen2.length === 0)
      ? { ok: true, info: '0× addJavascriptInterface · ' + aus.length + ' Riegel gesetzt' }
      : { ok: false, warum: (bruecken ? bruecken + '× addJavascriptInterface · ' : '') + (offen2.length ? 'fehlt: ' + offen2.join(', ') : '') },
  });

  // R3 — dieselbe Marke auf beiden Seiten. Zwei Schreibweisen waeren eine
  // Huelle, die sich anmeldet, und eine App, die sie nicht erkennt.
  const javaMarke = (ohneKommentare(MAINACT).match(/UA_MARKE\s*=\s*"([^"]+)"/) || [])[1];
  const jsMarke = (QUELLE.match(/var GS_HUELLE_MARKE\s*=\s*'([^']+)'/) || [])[1];
  F.push({
    name: 'R3 · Huelle und App meinen dieselbe Marke',
    r: (javaMarke && javaMarke === jsMarke)
      ? { ok: true, info: javaMarke }
      : { ok: false, warum: 'MainActivity: ' + javaMarke + ' · index.html: ' + jsMarke },
  });

  // R4 — jede Berechtigung hat einen Anlass, und jeder Anlass eine Berechtigung.
  const rechte = (MANIFEST.match(/uses-permission android:name="android\.permission\.([A-Z_]+)"/g) || [])
    .map(x => x.replace(/.*permission\./, '').replace(/"$/, ''));
  const brauchtKamera = /getUserMedia\s*\(/.test(QUELLE_OHNE);
  const brauchtOrt = /navigator\.geolocation/.test(QUELLE_OHNE);
  const fehlend = [];
  if (brauchtKamera && rechte.indexOf('CAMERA') < 0) fehlend.push('CAMERA (die App ruft getUserMedia)');
  if (brauchtOrt && !rechte.some(r => /LOCATION/.test(r))) fehlend.push('ACCESS_*_LOCATION (die App ruft navigator.geolocation)');
  // Und die Gegenrichtung: eine Berechtigung, die keinen Anlass hat, ist eine
  // Frage zu viel an die Person.
  const ANLASS = { INTERNET: true, ACCESS_NETWORK_STATE: true, CAMERA: brauchtKamera,
    ACCESS_FINE_LOCATION: brauchtOrt, ACCESS_COARSE_LOCATION: brauchtOrt };
  const grundlos = rechte.filter(r => !ANLASS[r]);
  F.push({
    name: 'R4 · Jede Berechtigung hat einen Anlass in der App — und jeder Anlass eine Berechtigung',
    r: (!fehlend.length && !grundlos.length)
      ? { ok: true, info: rechte.length + ' Berechtigungen: ' + rechte.join(', ') }
      : { ok: false, warum: (fehlend.length ? 'fehlt: ' + fehlend.join(' · ') : '') + (grundlos.length ? ' ohne Anlass: ' + grundlos.join(', ') : '') },
  });

  // R5 — die drei Berechtigungs-Rueckrufe. Ohne sie tut eine WebView NICHTS,
  // und zwar lautlos: kein Fehler, kein Bild, kein Standort, kein Dateifeld.
  const rueckrufe = [
    ['onPermissionRequest', 'getUserMedia (der Scanner)'],
    ['onGeolocationPermissionsShowPrompt', 'navigator.geolocation'],
    ['onShowFileChooser', '<input type="file">'],
  ];
  const ohne = rueckrufe.filter(([m]) => MAINACT_OHNE.indexOf(m) < 0);
  F.push({
    name: 'R5 · Die drei Rueckrufe, ohne die eine WebView lautlos nichts tut',
    r: ohne.length ? { ok: false, warum: 'fehlt: ' + ohne.map(x => x[0] + ' → ' + x[1]).join(' · ') }
                   : { ok: true, info: rueckrufe.map(x => x[0]).join(', ') },
  });

  // R6 — der Zurueck-Knopf geht an den VERLAUF, nicht an eine eigene Regel.
  // Eine zweite Regel wuesste nichts von GS_VOLLBILD_OVERLAYS (v33.43).
  const zurueck = (MAINACT_OHNE.match(/public void onBackPressed\(\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  F.push({
    name: 'R6 · Der Zurueck-Knopf geht an den Verlauf — und damit an gsZurueck()',
    r: (/canGoBack\(\)/.test(zurueck) && /goBack\(\)/.test(zurueck) && /super\.onBackPressed\(\)/.test(zurueck))
      ? { ok: true, info: 'canGoBack → goBack → popstate → gsZurueck; sonst verlaesst er die App' }
      : { ok: false, warum: 'onBackPressed rechnet selbst statt den Verlauf zu fragen: ' + zurueck.replace(/\s+/g, ' ').slice(0, 120) },
  });

  // R9 — EIN Leser fuer die Registrierung. `navigator.serviceWorker.ready` ist
  // eine Zusage, die ohne registrierten Worker NIE zurueckkommt; fuenf Stellen
  // warteten darauf, der Test-Push haette fuer immer „⏳ Sende …" gezeigt.
  const readyRoh = (QUELLE_CODE.match(/navigator\.serviceWorker\.ready/g) || []).length;
  const leserRumpf = (QUELLE_CODE.match(/async function _gsSwReady\(\) \{([\s\S]*?)\n\}/) || ['', ''])[1];
  const imLeser = (leserRumpf.match(/navigator\.serviceWorker\.ready/g) || []).length;
  F.push({
    name: 'R9 · serviceWorker.ready hat EINEN Leser — sonst haengt ein await fuer immer',
    r: (imLeser >= 1 && readyRoh === imLeser)
      ? { ok: true, info: '_gsSwReady ist der einzige Leser (' + imLeser + '× darin, 0× daneben)' }
      : { ok: false, warum: (readyRoh - imLeser) + ' rohe Zugriffe ausserhalb von _gsSwReady' + (imLeser ? '' : ' — und der Leser liest selbst nicht') },
  });

  // R10 — die NAHT zwischen Huelle und App. Eine WebView feuert beim Beenden
  // der Activity weder pagehide noch beforeunload; ohne diesen Anstoss geht die
  // letzte Aenderung verloren, sobald jemand die App wegwischt.
  const rufImJava = /evaluateJavascript\("window\.gsHuellePause/.test(MAINACT_OHNE)
    && /protected void onPause\(\)[\s\S]{0,400}?gsHuellePause/.test(MAINACT_OHNE);
  const funktionInApp = /function gsHuellePause\(\)/.test(QUELLE_CODE)
    && /new Event\('pagehide'\)/.test((QUELLE_CODE.match(/function gsHuellePause\(\)[\s\S]{0,400}/) || [''])[0]);
  F.push({
    name: 'R10 · Beim Verlassen sichert die App — die Huelle ruft, die App hoert (beide Haelften)',
    r: (rufImJava && funktionInApp)
      ? { ok: true, info: 'onPause → gsHuellePause() → pagehide (kein sechster Sicherungsweg neben den fuenf)' }
      : { ok: false, warum: (!rufImJava ? 'die Huelle ruft nicht in onPause' : '') + (!funktionInApp ? ' die App hat kein gsHuellePause, das pagehide ausloest' : '') },
  });

  // R11 — der Netzzustand. Er wird in einer WebView NICHT von selbst gepflegt.
  F.push({
    name: 'R11 · Die Huelle treibt navigator.onLine — sonst steht die App im Wald auf „online"',
    r: (/setNetworkAvailable/.test(MAINACT_OHNE) && /registerNetworkCallback/.test(MAINACT_OHNE)
        && /ACCESS_NETWORK_STATE/.test(MANIFEST))
      ? { ok: true, info: 'NetworkCallback → setNetworkAvailable, Berechtigung erklaert' }
      : { ok: false, warum: 'setNetworkAvailable oder registerNetworkCallback fehlt — ' +
          (QUELLE_CODE.match(/navigator\.onLine/g) || []).length + ' Stellen der App fragen navigator.onLine' },
  });

  // ---------------------------------------------------------------- v33.53
  // R12 — die Weiche im Rand: der Kanal kommt VOR der Suche im Paket, bekommt
  // die KODIERTE Adresse (doppelt dekodiert wuerde „100%25" zu „abfrage"),
  // Methode, Hauptrahmen und Kopfzeilen aus der echten Anfrage, eine
  // monotone Uhr — und eine Ausnahme dort beendet die App nie.
  const AS_OHNE = ohneKommentare(ASSETSERVER);
  const asRumpf = (AS_OHNE.match(/WebResourceResponse beantworte\(Uri u[^)]*\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const iKanal = asRumpf.indexOf('startsWith(Export.WURZEL)');
  const iPaket = asRumpf.indexOf('pfadNormieren(');
  const kanalRumpf = (AS_OHNE.match(/private WebResourceResponse kanal\(Export\.Antwort a\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const r12 = [];
  if (!(iKanal > 0 && iPaket > iKanal)) r12.push('der Kanal steht nicht VOR der Suche im Paket');
  if (!/u\.getEncodedPath\(\)/.test(asRumpf) || !/u\.getEncodedQuery\(\)/.test(asRumpf)) r12.push('nicht die KODIERTE Adresse (getEncodedPath/getEncodedQuery)');
  if (!/SystemClock\.elapsedRealtime\(\)/.test(asRumpf)) r12.push('keine monotone Uhr (SystemClock.elapsedRealtime)');
  if (/return null;/.test(kanalRumpf) || !/new WebResourceResponse\(/.test(kanalRumpf)) r12.push('der Kanal-Zweig gibt null oder keine Antwort zurueck');
  if (!/catch \(Throwable/.test(kanalRumpf)) r12.push('kanal() faengt keine Ausnahme');
  if (!/anfrage\.getMethod\(\), anfrage\.isForMainFrame\(\),\s*anfrage\.getRequestHeaders\(\)/.test(MAINACT_OHNE)) r12.push('MainActivity reicht Methode/Hauptrahmen/Kopfzeilen nicht durch');
  F.push({
    name: 'R12 · Die Weiche im Rand: Kanal vor dem Paket, kodierte Adresse, echte Anfrage, monotone Uhr, nie eine Ausnahme',
    r: r12.length ? { ok: false, warum: r12.join(' · ') } : { ok: true, info: 'imUrsprung → Export.WURZEL → pfadNormieren; kanal() faengt Throwable' },
  });

  // R13 — die Druckansicht als geschlossener Kasten, gemessen an IHRER Klasse
  // (R2 sucht die Riegel in MainActivity und saehe die der App-WebView).
  const DR = ohneKommentare(DRUCK_JAVA);
  const r13 = [];
  ['s.setJavaScriptEnabled(false)', 's.setBlockNetworkLoads(true)', 's.setAllowFileAccess(false)', 's.setAllowContentAccess(false)',
   's.setAllowFileAccessFromFileURLs(false)', 's.setAllowUniversalAccessFromFileURLs(false)', 's.setDomStorageEnabled(false)']
    .forEach(x => { if (DR.indexOf(x) < 0) r13.push('fehlt: ' + x); });
  if (!/shouldOverrideUrlLoading\(WebView v, String url\) \{ return true; \}/.test(DR)) r13.push('sie darf navigieren (meta refresh wirkt auch ohne JavaScript)');
  const druckIntercept = (DR.match(/shouldInterceptRequest\(WebView v, WebResourceRequest r\) \{([\s\S]*?)\n      \}/) || ['', ''])[1];
  if (!/"data"\.equalsIgnoreCase/.test(druckIntercept) || (druckIntercept.match(/return null;/g) || []).length !== 1 || !/new WebResourceResponse\(/.test(druckIntercept)) r13.push('Unteranfragen gehen nicht alle ins Leere (nur data: darf durch)');
  if (!/loadDataWithBaseURL\(null,/.test(DR)) r13.push('Grundadresse ist nicht null — das Dokument laege im Ursprung der App');
  if (!/if \(gedruckt\) return;/.test(DR)) r13.push('kein Einmal-Riegel: ein zweites onPageFinished druckte noch einmal');
  if (!/activity\.getSystemService\(Context\.PRINT_SERVICE\)/.test(DR)) r13.push('PrintManager nicht von der Activity');
  if (!/onFinish\(\) \{\s*try \{ innen\.onFinish\(\); \} finally \{ wegraeumen\(\); \}/.test(DR)) r13.push('die Ansicht wird nach dem Druck nicht abgeraeumt');
  if (/addJavascriptInterface/.test(DR) || /AssetServer|beantworte\(/.test(DR)) r13.push('die Druckansicht hat eine Bruecke oder fragt den Paket-Server');
  F.push({
    name: 'R13 · Die Druckansicht ist ein geschlossener Kasten: kein JavaScript, kein Netz, keine Navigation, Grundadresse null, einmal drucken',
    r: r13.length ? { ok: false, warum: r13.join(' · ') } : { ok: true, info: '7 Riegel in DruckAnsicht.java, Unteranfragen leer ausser data:, onFinish raeumt ab' },
  });

  // R14 — „Speichern unter": eigener Anfrage-Code, „wt" vor „w", leere Datei
  // wird geloescht, geschrieben wird nicht auf dem UI-Faden, ein Dialog nur
  // von vorne, und die Kennung ueberlebt eine neue Activity.
  const r14 = [];
  const codes = [...MAINACT_OHNE.matchAll(/static final int (ANFRAGE_[A-Z]+) = (\d+);/g)].map(x => [x[1], x[2]]);
  const nummern = codes.map(x => x[1]);
  if (!codes.some(x => x[0] === 'ANFRAGE_SPEICHERN') || new Set(nummern).size !== nummern.length) r14.push('kein eigener Anfrage-Code fuer den Dialog');
  if (!/Intent\.ACTION_CREATE_DOCUMENT/.test(MAINACT_OHNE) || !/CATEGORY_OPENABLE/.test(MAINACT_OHNE)) r14.push('kein ACTION_CREATE_DOCUMENT/CATEGORY_OPENABLE');
  const iWt = MAINACT_OHNE.indexOf('openOutputStream(ziel, "wt")'), iW = MAINACT_OHNE.indexOf('openOutputStream(ziel, "w")');
  if (!(iWt > 0 && iW > iWt)) r14.push('nicht zuerst "wt" (beim Ersetzen bliebe der Rest der alten Datei stehen)');
  const schreiben = (MAINACT_OHNE.match(/private String schreiben\(Uri ziel, File spool, long bytes\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!/if \(!Export\.spoolPasst\(spool, bytes\)\) \{ dokumentLoeschen\(ziel\); return "fehler"; \}/.test(schreiben)) r14.push('fehlende Spool-Datei loescht das angelegte Dokument nicht');
  if (!/new Thread\(new Runnable\(\) \{\s*@Override public void run\(\) \{ abschluss\(id, schreiben\(ziel, spool, bytes\)\); \}/.test(MAINACT_OHNE)) r14.push('geschrieben wird nicht auf einem eigenen Faden');
  if (!/if \(!vorne\) \{ ausstehend = d; return; \}/.test(MAINACT_OHNE)) r14.push('ein Dialog kann aus dem Hintergrund starten (Android 10+ verwirft ihn still)');
  if (!/catch \(ActivityNotFoundException e\) \{\s*wartetId = null; wartetBytes = 0;\s*abschluss\(d\.id, "fehler"\);/.test(MAINACT_OHNE)) r14.push('kein Dialog-Programm → kein Ergebnis an die Seite');
  if (!/b\.putString\("gs_export_id", wartetId\)/.test(MAINACT_OHNE) || !/zustand\.getString\("gs_export_id"\)/.test(MAINACT_OHNE)) r14.push('die Kennung ueberlebt keine neue Activity');
  if (!/if \(ziel != null(?: && Geteilt\.quelleOk\(ziel\.getScheme\(\), ziel\.getAuthority\(\), getPackageName\(\)\))?\) dokumentLoeschen\(ziel\);/.test(MAINACT_OHNE)) r14.push('ein Ergebnis ohne Vorgang laesst das leere Dokument stehen');
  F.push({
    name: 'R14 · „Speichern unter": eigener Code, "wt" vor "w", nie eine leere Datei, Schreiben im Hintergrund, Dialog nur von vorne',
    r: r14.length ? { ok: false, warum: r14.join(' · ') } : { ok: true, info: codes.map(x => x[0] + '=' + x[1]).join(', ') },
  });

  // R15 — genau DREI Stellen fuehren JavaScript in der Seite aus: der
  // Pausen-Anstoss, der Rueckruf des Exports — aus Export.rueckruf (geprueft),
  // nie aus einer zusammengesetzten Zeichenkette — und (seit v33.56) der
  // Anstoss fuer ein geteiltes Foto, ein fester Text aus Geteilt.rueckruf.
  const evals = (MAINACT_OHNE.match(/evaluateJavascript\(/g) || []).length;
  const GT_OHNE = ohneKommentare(GETEILT_JAVA);
  const evalsAndere = [AS_OHNE, DR, ohneKommentare(EXPORT_JAVA), GT_OHNE].map(t => (t.match(/evaluateJavascript\(/g) || []).length).reduce((x, y) => x + y, 0);
  const rueckrufWeg = /final String js = Export\.rueckruf\(id, zustand\);\s*if \(js == null\) return;/.test(MAINACT_OHNE)
    && /w\.evaluateJavascript\(js, /.test(MAINACT_OHNE);
  const anstossWeg = /web\.evaluateJavascript\(Geteilt\.rueckruf\(\), null\)/.test(MAINACT_OHNE)
    && /public static String rueckruf\(\) \{\s*return "[^"+]*";\s*\}/.test(GT_OHNE);
  F.push({
    name: 'R15 · Genau drei Stellen fuehren JavaScript aus — der Rueckruf nur aus Export.rueckruf, der Anstoss nur aus Geteilt.rueckruf (fester Text)',
    r: (evals === 3 && evalsAndere === 0 && rueckrufWeg && anstossWeg)
      ? { ok: true, info: 'gsHuellePause + Export.rueckruf + Geteilt.rueckruf, sonst keine' }
      : { ok: false, warum: evals + '× evaluateJavascript in MainActivity, ' + evalsAndere + '× anderswo' + (rueckrufWeg ? '' : ' · der Rueckruf kommt nicht (nur) aus Export.rueckruf')
          + (anstossWeg ? '' : ' · der Anstoss kommt nicht aus Geteilt.rueckruf, oder der Text ist zusammengesetzt') },
  });

  // R16 — die NAHT: was Java und JavaScript voneinander erwarten, steht auf
  // beiden Seiten gleich da. Eine Umbenennung auf einer Seite liesse jeden
  // Export bis zur Frist haengen, ohne dass irgendetwas einen Fehler meldet.
  const EX = ohneKommentare(EXPORT_JAVA);
  const jv = (re) => (EX.match(re) || [])[1];
  const js = (re) => (QUELLE_CODE.match(re) || [])[1];
  const zahlJ = (s) => s == null ? NaN : Function('return (' + s.replace(/L/g, '') + ')')();
  const naht = [];
  if (jv(/WURZEL = "([^"]+)"/) !== js(/var GS_HUELLE_KANAL = '([^']+)'/)) naht.push('Kanal-Adresse: Java ' + jv(/WURZEL = "([^"]+)"/) + ' · JS ' + js(/var GS_HUELLE_KANAL = '([^']+)'/));
  const kopfJ = jv(/KOPF = "([^"]+)"/), wertJ = jv(/KOPF_WERT = "([^"]+)"/);
  if (!new RegExp("headers: \\{ '" + kopfJ + "': '" + wertJ + "' \\}").test(QUELLE_CODE)) naht.push('Kopfzeile ' + kopfJ + ': ' + wertJ + ' setzt die Seite nicht');
  if (zahlJ(jv(/MAX_BYTES = ([^;]+);/)) !== zahlJ(js(/var GS_HUELLE_DATEI_MAX = ([^;]+);/))) naht.push('Datei-Deckel verschieden');
  if (zahlJ(jv(/MAX_DRUCK_BYTES = ([^;]+);/)) !== zahlJ(js(/var GS_HUELLE_DRUCK_MAX = ([^;]+);/))) naht.push('Druck-Deckel verschieden');
  if (zahlJ(jv(/DIALOG_VERWAIST_MS = ([^;]+);/)) !== zahlJ(js(/var GS_HUELLE_ANTWORT_MS = ([^;]+);/))) naht.push('Frist fuer den Dialog verschieden');
  if (!(zahlJ(js(/var GS_HUELLE_TEIL = ([^;]+);/)) <= zahlJ(jv(/MAX_TEIL_BYTES = ([^;]+);/)))) naht.push('ein Teil der Seite ist groesser als Export.MAX_TEIL_BYTES');
  const rueckName = (EX.match(/window\.(gs\w+) && window\.\1\(/) || [])[1];
  if (!rueckName || !new RegExp('function ' + rueckName + '\\(id, zustand\\)').test(QUELLE_CODE)) naht.push('der Rueckruf ' + rueckName + ' hat in der Seite keine Funktion');
  const zustaende = [...(EX.match(/static boolean zustandOk\(String z\) \{([\s\S]*?)\n  \}/) || ['', ''])[1].matchAll(/"([a-z_]+)"\.equals/g)].map(x => x[1]);
  const angekommen = (QUELLE_CODE.match(/function _gsDateiAngekommen\(r\) \{([\s\S]*?)\n\}/) || ['', ''])[1];
  const nicht = (QUELLE_CODE.match(/function _gsDateiNichtGespeichert\(r, art\) \{([\s\S]*?)\n\}/) || ['', ''])[1];
  const unbedacht = zustaende.filter(z => angekommen.indexOf("'" + z + "'") < 0 && nicht.indexOf("'" + z + "'") < 0 && z !== 'fehler');
  if (zustaende.length < 4 || unbedacht.length) naht.push('Zustaende ohne Lesart in der Seite: ' + (unbedacht.join(', ') || 'Liste nicht gelesen'));
  const paramJ = [...new Set([...EX.matchAll(/q\.get\("([a-z]+)"\)/g)].map(x => x[1]))].sort();
  const paramSeite = [...(QUELLE_CODE.match(/async function _gsHuelleDatei\([\s\S]*?\n\}/) || [''])[0].matchAll(/\{ ([a-z]+: [^}]+) \}/g)]
    .map(x => x[1]).join(', ').match(/\b([a-z]+):/g) || [];
  const gesendet = new Set(paramSeite.map(x => x.slice(0, -1)));
  const ungesendet = paramJ.filter(x => !gesendet.has(x));
  if (paramJ.length < 8 || ungesendet.length) naht.push('Java liest Parameter, die die Seite nicht sendet: ' + (ungesendet.join(', ') || 'Liste nicht gelesen'));
  F.push({
    name: 'R16 · Die Naht: Adresse, Kopfzeile, Deckel, Frist, Rueckruf, Zustaende und Parameter stehen auf beiden Seiten gleich',
    r: naht.length ? { ok: false, warum: naht.join(' · ') }
                   : { ok: true, info: paramJ.length + ' Parameter (' + paramJ.join(',') + '), ' + zustaende.length + ' Zustaende, Rueckruf ' + rueckName },
  });

  // R17 — die NAHT des Teilens (v33.56): Adresse, Kopfzeile, Deckel, Fristen,
  // Schritte, Nummer, Antwort-Kopfzeilen und Anstoss stehen auf beiden Seiten
  // gleich. Eine Umbenennung auf einer Seite liesse jedes geteilte Foto still
  // liegen — die Seite saehe „kanal" und sagte nichts.
  const gj = (re) => (GT_OHNE.match(re) || [])[1];
  const n17 = [];
  if (gj(/WURZEL = "([^"]+)"/) !== js(/var GS_HUELLE_GETEILT = '([^']+)'/)) n17.push('Adresse: Java ' + gj(/WURZEL = "([^"]+)"/) + ' · JS ' + js(/var GS_HUELLE_GETEILT = '([^']+)'/));
  const gWert = gj(/KOPF_WERT = "([^"]+)"/);
  if (!gWert || gWert === wertJ || !new RegExp("headers: \\{ '" + kopfJ + "': '" + gWert + "' \\}").test(QUELLE_CODE)) n17.push('Kopfzeile ' + kopfJ + ': ' + gWert + ' setzt die Seite nicht (oder sie ist dieselbe wie die des Exports)');
  if (zahlJ(gj(/MAX_BYTES = ([^;]+);/)) !== zahlJ(js(/var GS_GETEILT_MAX = ([^;]+);/))) n17.push('Deckel verschieden');
  if (zahlJ(gj(/FRIST_MS = ([^;]+);/)) !== zahlJ(js(/var GS_GETEILT_FRISCH_MS = ([^;]+);/))) n17.push('Frist verschieden');
  if (zahlJ(gj(/KOMMT_MAX_MS = ([^;]+);/)) !== zahlJ(js(/var GS_HUELLE_KOMMT_MAX_MS = ([^;]+);/))) n17.push('Wartezeit fuer eine laufende Kopie verschieden');
  const schritteJ = [...GT_OHNE.matchAll(/"(holen|quittieren)"\.equals\(schritt\)/g)].map(x => x[1]);
  if (schritteJ.length !== 2 || !/_gsHuelleGeteiltFrage\('holen'\)/.test(QUELLE_CODE) || !/_gsHuelleGeteiltFrage\('quittieren'/.test(QUELLE_CODE)) n17.push('Schritte holen/quittieren nicht auf beiden Seiten');
  if (!/teil\.startsWith\("n="\)/.test(GT_OHNE) || !/'\?n=' \+ n/.test(QUELLE_CODE)) n17.push('die Nummer n= geht nicht von der Seite an die Huelle');
  ['X-Anzahl', 'X-Nummer'].forEach(h => {
    if (GT_OHNE.indexOf('k.put("' + h + '"') < 0 || QUELLE_CODE.indexOf("r.headers.get('" + h + "')") < 0) n17.push('Antwort-Kopfzeile ' + h + ' nicht auf beiden Seiten');
  });
  if (!/k\.put\("X-Anzahl", String\.valueOf\(anzahl\)\)/.test(GT_OHNE) || !/k\.put\("X-Nummer", String\.valueOf\(nummer\)\)/.test(GT_OHNE)) n17.push('X-Anzahl/X-Nummer tragen nicht Anzahl bzw. Nummer');
  const anstossName = (GT_OHNE.match(/window\.(gs\w+) && window\.\1\(\)/) || [])[1];
  if (!anstossName || !new RegExp('window\\.' + anstossName + ' = function\\(\\)').test(QUELLE_CODE)) n17.push('der Anstoss ' + anstossName + ' hat in der Seite keine Funktion');
  F.push({
    name: 'R17 · Die Naht des Teilens: Adresse, eigene Kopfzeile, Deckel, Fristen, Schritte, Nummer, Antwort-Kopfzeilen und Anstoss stehen auf beiden Seiten gleich',
    r: n17.length ? { ok: false, warum: n17.join(' · ') } : { ok: true, info: gj(/WURZEL = "([^"]+)"/) + ' · X-GS-Huelle: ' + gWert + ' · holen/quittieren?n= · X-Anzahl/X-Nummer · ' + anstossName },
  });

  // R18 — der RAND des Teilens: was die Huelle annimmt, wie sie liest, und wann
  // nicht. Die Rechnung (Geteilt.java) faehrt G1–G9; hier steht, dass der Rand
  // sie auch RUFT — eine Regel, die der Rand umgeht, gilt nicht.
  const r18 = [];
  const filter = [...MANIFEST.matchAll(/<intent-filter>([\s\S]*?)<\/intent-filter>/g)].map(x => x[1]);
  const typenWeb = (() => { try { return JSON.parse(fs.readFileSync(path.join(WURZEL, 'manifest.json'), 'utf8')).share_target.params.files[0].accept.slice().sort(); } catch (_) { return null; } })();
  ['SEND', 'SEND_MULTIPLE'].forEach(akt => {
    const f = filter.find(x => new RegExp('android\\.intent\\.action\\.' + akt + '"').test(x));
    if (!f) { r18.push('kein intent-filter fuer ' + akt); return; }
    if (!/android\.intent\.category\.DEFAULT/.test(f)) r18.push(akt + ' ohne CATEGORY_DEFAULT (dann bietet Android die App nicht an)');
    const typen = [...f.matchAll(/android:mimeType="([^"]+)"/g)].map(x => x[1]).sort();
    if (JSON.stringify(typen) !== JSON.stringify(typenWeb)) r18.push(akt + ': Typen ' + typen.join(',') + ' — manifest.json nimmt ' + (typenWeb || []).join(','));
  });
  if (/android:mimeType="image\/\*"/.test(MANIFEST)) r18.push('image/* angeboten — auch HEIC, das die App nicht lesen kann');
  if (!/android:launchMode="singleTask"/.test(MANIFEST)) r18.push('kein singleTask — ein Teilen bei laufender App kaeme nie in onNewIntent an');
  if (!/Geteilt\.sollAnnehmen\(zustand != null, getIntent\(\)\.getFlags\(\), getIntent\(\)\.getAction\(\),\s*Intent\.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY\)/.test(MAINACT_OHNE)) r18.push('onCreate fragt sollAnnehmen nicht (wiederhergestellt / aus der Liste der letzten Apps)');
  const neuRumpf = (MAINACT_OHNE.match(/protected void onNewIntent\(Intent neu\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!/Geteilt\.sollAnnehmen\(false, neu\.getFlags\(\), neu\.getAction\(\),\s*Intent\.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY\)/.test(neuRumpf)) r18.push('onNewIntent fragt sollAnnehmen nicht');
  if ((MAINACT_OHNE.match(/setIntent\(new Intent\(Intent\.ACTION_MAIN\)\)/g) || []).length < 2) r18.push('nach dem Annehmen traegt die Activity weiter die SEND-Absicht (ein Neuaufbau naehme noch einmal an)');
  const annehmen = (MAINACT_OHNE.match(/private void geteiltAnnehmen\(Intent i\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const iClip = annehmen.indexOf('getClipData()'), iExtra = annehmen.indexOf('EXTRA_STREAM');
  if (!(iClip >= 0 && iExtra > iClip)) r18.push('die Adresse kommt nicht zuerst aus ClipData (dort haengt die Leseerlaubnis)');
  if (!/new Thread\(new Runnable\(\) \{[\s\S]*?Geteilt\.annehmen\(fach, n,[\s\S]*?cr\.openInputStream\(uri\)[\s\S]*?\} finally \{\s*geteiltAnstossen\(\);/.test(annehmen)) r18.push('nicht: auf eigenem Faden Geteilt.annehmen mit openInputStream, Anstoss im finally');
  const iKommt = annehmen.indexOf('nr = fach.kommt(UHR.jetzt());'), iFaden = annehmen.indexOf('new Thread(');
  const zwischen = iKommt >= 0 && iFaden > iKommt ? annehmen.slice(iKommt, iFaden) : '';
  if (!(iKommt >= 0 && iFaden > iKommt)) r18.push('die Nummer wird nicht VOR dem Faden vergeben (die Reihenfolge der Faeden entschiede, welches Foto neuer ist)');
  else if (!/geteiltAnstossen\(\);/.test(zwischen)) r18.push('kein Anstoss beim START der Kopie (eine haengende Kopie bliebe in einer laufenden App still)');
  if (!/if \(nr > 0\) fach\.fehler\(nr, "fehler", UHR\.jetzt\(\)\); else Geteilt\.annehmenGescheitert\(fach, UHR\);/.test(annehmen)) r18.push('ein vergebener Platz wird bei einer Ausnahme nicht freigegeben');
  if (!/catch \(Throwable t\) \{[\s\S]*?Geteilt\.annehmenGescheitert\(fach, UHR\)[\s\S]*?geteiltAnstossen\(\);/.test(annehmen)) r18.push('ein Teilen, das sich nicht auspacken laesst, endet nicht in annehmenGescheitert + Anstoss');
  if (/new File\(|getPath\(\)|openFileInput|FileInputStream/.test(annehmen)) r18.push('der Rand liest Dateien selbst (nur ContentResolver.openInputStream ist erlaubt)');
  if (!/private static final Geteilt\.Fach fach = new Geteilt\.Fach\(\);/.test(MAINACT_OHNE)) r18.push('das Fach ist nicht EINES je Prozess (static final)');
  if (!/return SystemClock\.elapsedRealtime\(\);/.test(MAINACT_OHNE)) r18.push('die Uhr des Fachs ist nicht monoton');
  const anstossRumpf = (MAINACT_OHNE.match(/private void geteiltAnstossen\(\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!/\b(?:w|web)\.post\(/.test(anstossRumpf)) r18.push('der Anstoss kommt nicht auf den UI-Faden (web.post)');
  const iGeteilt = asRumpf.indexOf('startsWith(Geteilt.WURZEL)');
  if (!(iGeteilt > 0 && iPaket > iGeteilt)) r18.push('der Weg /__huelle/geteilt/ steht nicht VOR der Suche im Paket');
  if (!/Geteilt\.beantworte\(fach, methode, hauptRahmen, roh, u\.getEncodedQuery\(\),\s*kopfzeilenDerAnfrage, SystemClock\.elapsedRealtime\(\)\)/.test(asRumpf)) r18.push('AssetServer reicht Methode/Hauptrahmen/kodierte Adresse/Kopfzeilen/monotone Uhr nicht durch');
  const geteiltRumpf = (AS_OHNE.match(/private WebResourceResponse geteilt\(Geteilt\.Antwort a\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!geteiltRumpf || /return null;/.test(geteiltRumpf) || !/catch \(Throwable/.test(geteiltRumpf)) r18.push('geteilt(): null oder keine Ausnahme gefangen');
  // Der Rand baut Typ und Kopfzeilen NICHT selbst — er nimmt die aus Geteilt.Antwort,
  // die auch der Pruefstand der Seite liefert (sonst prueften T0–T10 eine Nachbildung).
  if (!/Map<String, String> kopf = a\.kopfzeilen\(\);/.test(geteiltRumpf) || (geteiltRumpf.match(/a\.mime\(\)/g) || []).length < 2 || /kopf\.put\("X-(Anzahl|Nummer)"/.test(geteiltRumpf)) r18.push('geteilt(): Typ/Kopfzeilen nicht aus Geteilt.Antwort (mime/kopfzeilen) — der Pruefstand saehe sie nie');
  if (!/k\.put\("Cache-Control", "no-store"\)/.test(GT_OHNE) || !/k\.put\("X-Content-Type-Options", "nosniff"\)/.test(GT_OHNE)) r18.push('Geteilt.Antwort.kopfzeilen ohne no-store/nosniff');
  // Und der Rand nimmt das Teilen WIRKLICH an: geteiltAnnehmen im sollAnnehmen-Zweig,
  // VOR dem Zuruecksetzen der Absicht — und der AssetServer bekommt DASSELBE Fach.
  if (!/Intent\.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY\)\) \{\s*geteiltAnnehmen\(getIntent\(\)\);\s*setIntent\(new Intent\(Intent\.ACTION_MAIN\)\);/.test(MAINACT_OHNE)) r18.push('onCreate: geteiltAnnehmen(getIntent()) fehlt im sollAnnehmen-Zweig oder steht nach setIntent (dann laese es die MAIN-Absicht)');
  if (!/Intent\.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY\)\) \{\s*geteiltAnnehmen\(neu\);\s*setIntent\(new Intent\(Intent\.ACTION_MAIN\)\);/.test(neuRumpf)) r18.push('onNewIntent: geteiltAnnehmen(neu) fehlt oder steht nach setIntent');
  if (!/new AssetServer\(getAssets\(\), sammler, fach\)/.test(MAINACT_OHNE)) r18.push('der AssetServer bekommt nicht dasselbe Fach');
  F.push({
    name: 'R18 · Der Rand des Teilens: dieselben vier Typen wie die PWA, ClipData zuerst, eigener Faden, Anstoss im finally, nie eine Datei selbst gelesen, Weg vor dem Paket',
    r: r18.length ? { ok: false, warum: r18.join(' · ') } : { ok: true, info: 'SEND + SEND_MULTIPLE · ' + (typenWeb || []).join(', ') + ' · singleTask · Fach static final, Uhr monoton' },
  });

  // ---------------------------------------------------------------- v33.59
  // R19 — Ergebnis-Adressen FREMDER Apps (android-huelle#1). GET_CONTENT und
  // CREATE_DOCUMENT sind implizit: jede App mit passendem Filter darf antworten.
  // Eine Antwort file:///data/data/ch.greenscan.app/… liesse die WebView die
  // EIGENEN Privatdateien lesen (Sitzung in Local Storage) bzw. dorthin schreiben.
  // Die Regel steht in Geteilt (quelleOk/auswahl, G1/G11); hier steht, dass der
  // Rand sie fuer BEIDE Ergebnisse ruft, bevor die WebView bzw. schreiben() sie sieht.
  const r19 = [];
  const ergebnis = (MAINACT_OHNE.match(/protected void onActivityResult\(int kennung, int ergebnis, Intent daten\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const datei = (ergebnis.split('if (kennung == ANFRAGE_DATEI) {')[1] || '');
  const iAusw = datei.indexOf('Geteilt.auswahl('), iGeben = datei.indexOf('offeneDateiwahl.onReceiveValue(');
  if (!(iAusw >= 0 && iGeben > iAusw)) r19.push('die Dateiauswahl reicht die Adressen ungeprueft an die WebView (kein Geteilt.auswahl VOR onReceiveValue)');
  if (!/getPackageName\(\)/.test(datei)) r19.push('die Dateiauswahl kennt das eigene Paket nicht');
  const speichern = (ergebnis.split('if (kennung == ANFRAGE_SPEICHERN) {')[1] || '').split('if (kennung == ANFRAGE_DATEI)')[0];
  const iQ = speichern.indexOf('if (!Geteilt.quelleOk('), iSchr = speichern.indexOf('schreiben(ziel, spool, bytes)');
  if (!(iQ >= 0 && iSchr > iQ)) r19.push('„Speichern unter" schreibt auf ein Ziel, dessen Quelle niemand geprueft hat');
  const vorSchreiben = iQ >= 0 ? speichern.slice(iQ, speichern.indexOf(';', speichern.indexOf('return', iQ)) + 1) : '';
  if (/dokumentLoeschen/.test(vorSchreiben)) r19.push('ein abgewiesenes Ziel wird geloescht — das waere ein Loeschen auf Zuruf einer fremden App');
  // Auch der Zweig „Ergebnis ohne Vorgang" loescht nur ein Ziel, das die Quellen-Regel durchlaesst.
  speichern.split('\n').filter(z => /dokumentLoeschen\(ziel\)/.test(z) && !/Geteilt\.quelleOk\(/.test(z))
    .forEach(() => r19.push('„Speichern unter" loescht ein Ziel ohne die Quellen-Regel (Loeschen auf Zuruf einer fremden App)'));
  if (/MediaStore\.ACTION_IMAGE_CAPTURE|EXTRA_OUTPUT/.test(MAINACT_OHNE)) r19.push('die Huelle baut eine eigene Kamera-Ausgabe — die braucht dann eine eigene Ausnahme in der Regel');
  F.push({
    name: 'R19 · Ergebnisse fremder Apps: Dateiauswahl und „Speichern unter" gehen durch die Quellen-Regel, bevor die WebView bzw. das Schreiben sie sieht',
    r: r19.length ? { ok: false, warum: r19.join(' · ') } : { ok: true, info: 'ANFRAGE_DATEI → Geteilt.auswahl → onReceiveValue (leer → null) · ANFRAGE_SPEICHERN → Geteilt.quelleOk → schreiben' },
  });

  // R20 — der Ursprung (android-huelle#3): Kamera und Standort nur fuer
  // https://green-scan.ch, der Port zaehlt mit, und der Hauptrahmen verlaesst
  // den eigenen Ursprung nie — weder ueber einen POST (an shouldOverrideUrlLoading
  // vorbei) noch ueber eine Weiterleitung (onPageStarted als zweite Schranke).
  const r20 = [];
  const perm = (MAINACT_OHNE.match(/public void onPermissionRequest\(final PermissionRequest anfrage\) \{([\s\S]*?)\n      \}/) || ['', ''])[1];
  const iUrs = perm.indexOf('AssetServer.imUrsprung(anfrage.getOrigin())'), iGrant = perm.indexOf('anfrage.grant(');
  if (!(iUrs >= 0 && iGrant > iUrs)) r20.push('onPermissionRequest gibt die Kamera frei, ohne den anfragenden Ursprung zu pruefen');
  const iOffen = perm.indexOf('rechte.stelle(');
  if (iOffen >= 0 && !(iUrs >= 0 && iOffen > iUrs)) r20.push('eine fremde Kamera-Anfrage wird fuer spaeter gemerkt');
  const geo = (MAINACT_OHNE.match(/public void onGeolocationPermissionsShowPrompt\((?:final )?String ursprung,[\s\S]*?\{([\s\S]*?)\n      \}/) || ['', ''])[1];
  const iGUrs = geo.indexOf('AssetServer.imUrsprung(Uri.parse(ursprung))'), iGJa = geo.search(/rueckruf\.invoke\(ursprung, (?:true|ja)\b/);
  if (!(iGUrs >= 0 && iGJa > iGUrs)) r20.push('der Standort wird freigegeben, ohne den Ursprung zu pruefen');
  if (!/static boolean imUrsprung\(Uri u\) \{[\s\S]*?Pfade\.imUrsprung\(u\.getScheme\(\), u\.getHost\(\), u\.getPort\(\)\)/.test(AS_OHNE)) r20.push('AssetServer.imUrsprung prueft den Port nicht (https://green-scan.ch:8443 bekaeme die App aus dem Paket)');
  const iWeiche = asRumpf.indexOf('Pfade.weiche(hauptRahmen, u.getScheme(), u.getHost(), u.getPort())');
  const iTor = asRumpf.indexOf('if (!imUrsprung(u)) return null;');
  if (!(iWeiche >= 0 && iTor > iWeiche)) r20.push('ein fremder Hauptrahmen (z. B. ein POST) geht ins Netz — die Weiche fragt Pfade.weiche nicht VOR dem Tor');
  const start = (MAINACT_OHNE.match(/public void onPageStarted\((?:final )?WebView v, String url, Bitmap[^)]*\) \{([\s\S]*?)\n      \}/) || ['', ''])[1];
  if (!/Pfade\.hauptRahmenOk\(/.test(start) || !/stopLoading\(\)/.test(start)) r20.push('keine zweite Schranke in onPageStarted (ein fremder Ursprung im Hauptrahmen bliebe stehen)');
  const notCsp = (AS_OHNE.match(/not\.put\("Content-Security-Policy", "([^"]+)"\)/) || [])[1] || '';
  if (!/form-action/.test(notCsp) || !/frame-src/.test(notCsp)) r20.push('die Not-CSP hat kein form-action/frame-src');
  F.push({
    name: 'R20 · Der Ursprung: Kamera und Standort nur fuer https://green-scan.ch (mit Port), der Hauptrahmen bleibt im eigenen Ursprung — auch bei POST und Weiterleitung',
    r: r20.length ? { ok: false, warum: r20.join(' · ') } : { ok: true, info: 'getOrigin/Uri.parse → imUrsprung(Schema, Wirt, Port) vor grant/invoke · Pfade.weiche vor dem Tor · onPageStarted → hauptRahmenOk' },
  });

  // R23 — die zwei Rueckrufe fragen NUR ueber Rechte (Brett e919), und das Ergebnis
  // geht dorthin zurueck: was erteilt ist, sagt checkSelfPermission, nicht das Feld
  // (ein leeres Ergebnis zaehlte sonst als „Nein").
  const r23 = [];
  if ((MAINACT_OHNE.match(/requestPermissions\(/g) || []).length !== 1 || !/public void fragen\(int kennung\) \{ requestPermissions\(/.test(MAINACT_OHNE)) r23.push('requestPermissions wird an Rechte vorbei gerufen');
  if (!/rechte\.stelle\(ANFRAGE_KAMERA, anfrage, /.test(perm)) r23.push('die Kamerafrage geht nicht durch Rechte');
  if (!/rechte\.stelle\(ANFRAGE_ORT, /.test(geo)) r23.push('die Standortfrage geht nicht durch Rechte');
  if (!/onPermissionRequestCanceled\(PermissionRequest anfrage\) \{\s*rechte\.zurueck\(anfrage\);/.test(MAINACT_OHNE)) r23.push('eine zurueckgezogene Frage bleibt liegen');
  const erg = (MAINACT_OHNE.match(/public void onRequestPermissionsResult\([^)]*\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!/rechte\.ergebnis\(kennung\)/.test(erg) || /ergebnis\[/.test(erg)) r23.push('das Ergebnis geht nicht (nur) an Rechte — ein leeres Feld zaehlte wieder als Nein');
  F.push({
    name: 'R23 · Kamera- und Standortfrage gehen durch EINE Reihe (Rechte), das Ergebnis liest das wirkliche Recht — nicht das Feld',
    r: r23.length ? { ok: false, warum: r23.join(' · ') } : { ok: true, info: 'stelle/zurueck/ergebnis · requestPermissions an einer Stelle' },
  });

  // R24 — das Ende der Activity (Brett bd8a). Ohne Abmelden haelt der
  // ConnectivityManager die Activity und ihre WebView bis zum Prozessende.
  // Und das Abraeumen darf nichts mitnehmen, was gerade noch laeuft: onPause hat
  // die Seite eben erst gebeten zu sichern (Cloud-Abgleich, XP) — sofort
  // zerstoert, braechen genau diese Anfragen ab.
  const r24 = [];
  const ende = (MAINACT_OHNE.match(/protected void onDestroy\(\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!ende) r24.push('kein onDestroy — WebView und NetworkCallback leben bis zum Prozessende');
  else {
    if (!/unregisterNetworkCallback\(netzRueckruf\)/.test(ende) || !/registerNetworkCallback\(anfrage, netzRueckruf\)/.test(MAINACT_OHNE)) r24.push('der NetworkCallback wird nicht (derselbe) abgemeldet');
    if (!/offeneDateiwahl\.onReceiveValue\(null\)/.test(ende)) r24.push('eine offene Dateiwahl bleibt ohne Antwort');
    if (!/rechte\.alleNein\(\)/.test(ende)) r24.push('eine offene Berechtigungsfrage bleibt ohne Antwort');
    if (!/final WebView w = web;\s*web = null;/.test(ende)) r24.push('das Feld web zeigt nach dem Ende weiter auf die alte Ansicht');
    if (!/removeView\(w\)/.test(ende)) r24.push('die WebView haengt beim Zerstoeren noch im Fenster');
    if (!/haupt\.postDelayed\(new Runnable\(\) \{\s*@Override public void run\(\) \{ try \{ w\.destroy\(\); \} catch \(Throwable ignored\) \{\} \}\s*\}, SICHERN_MS\)/.test(ende)) r24.push('destroy() fehlt oder kommt sofort (dann bricht es das Sichern aus onPause ab)');
    if (!/super\.onDestroy\(\);/.test(ende)) r24.push('super.onDestroy fehlt');
    if (!/SICHERN_MS = (?:[3-9]|1\d)000;/.test(MAINACT_OHNE)) r24.push('SICHERN_MS ist nicht zwischen 3 und 19 s');
    if (!/if \(ausstehend != null\) \{[^}]*abschluss\(d\.id, "fehler"\);/.test(ende)) r24.push('eine Datei, die niemand mehr anbietet, haelt den Export-Kanal besetzt');
  }
  // Wer von einem fremden Faden kommt, liest web EINMAL — zwischen Frage und Gebrauch kann onDestroy liegen.
  const netz = (MAINACT_OHNE.match(/private void netzMelden\(final boolean da\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (!/final WebView w = web;/.test(netz) || /\bweb\./.test(netz)) r24.push('netzMelden liest web zweimal (NullPointerException auf dem Netz-Faden)');
  const ab = (MAINACT_OHNE.match(/private void abschluss\(final String id, final String zustand\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  if (/\bweb\./.test(ab) || !/haupt\.post\(/.test(ab) || !/if \(w == null\) \{ ergebnisSagen\(zustand\); return; \}/.test(ab)) r24.push('abschluss schweigt, wenn die Seite nicht mehr da ist');
  F.push({
    name: 'R24 · Das Ende der Activity: Netz abgemeldet, offene Fragen beantwortet, die WebView zerstoert — aber erst, wenn das Sichern aus onPause Zeit hatte',
    r: r24.length ? { ok: false, warum: r24.join(' · ') } : { ok: true, info: 'netzRueckruf ab · Dateiwahl null · alleNein · web = null · destroy nach SICHERN_MS · Export-Ergebnis wird auch ohne Seite gesagt' },
  });

  // R21 — nach draussen (android-huelle#4): nur die Schemata aus Pfade.darfNachDraussen
  // (P7), mit CATEGORY_BROWSABLE, ohne Komponente, nie Intent.parseUri — und eine
  // SecurityException beendet die App nicht.
  const r21 = [];
  const raus = (MAINACT_OHNE.match(/private void nachDraussen\(Uri u\) \{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const iErl = raus.indexOf('Pfade.darfNachDraussen(u.getScheme())'), iStart = raus.indexOf('startActivity(');
  if (!(iErl >= 0 && iStart > iErl)) r21.push('kein Blick auf das Schema vor startActivity (jedes Schema startet einen VIEW-Intent)');
  if (!/addCategory\(Intent\.CATEGORY_BROWSABLE\)/.test(raus)) r21.push('ohne CATEGORY_BROWSABLE (erreicht auch Activities, die nie fuer das Web freigegeben wurden)');
  if (/setComponent|setClassName|setPackage|parseUri|setSelector/.test(raus) || /Intent\.parseUri/.test(MAINACT_OHNE)) r21.push('der Intent bekommt eine Komponente oder wird aus der Adresse entfaltet');
  if (!/catch \(RuntimeException e\)/.test(raus)) r21.push('nur ActivityNotFoundException gefangen — eine SecurityException beendet die App');
  F.push({
    name: 'R21 · Nach draussen nur erlaubte Schemata, mit CATEGORY_BROWSABLE, ohne Komponente — und keine Ausnahme beendet die App',
    r: r21.length ? { ok: false, warum: r21.join(' · ') } : { ok: true, info: 'Pfade.darfNachDraussen vor startActivity · BROWSABLE · catch RuntimeException → kein_ziel' },
  });

  // R22 — v33.72 (Audit „Android-Huelle", vier bestaetigte Funde).
  const r22 = [];
  const wahl = (MAINACT_OHNE.match(/public boolean onShowFileChooser\([\s\S]*?\n      \}/) || [''])[0];
  if (!wahl) r22.push('onShowFileChooser nicht gefunden');
  else {
    // Wer den Rueckruf beantwortet, gibt true zurueck — sonst antwortet die WebView ein zweites Mal.
    const faenge = wahl.split(/\bcatch\s*\(/).slice(1);
    if (!faenge.length) r22.push('onShowFileChooser faengt nichts — eine Ausnahme liesse den Rueckruf offen');
    faenge.forEach(c => { if (/onReceiveValue\(null\)/.test(c) && /return false;/.test(c)) r22.push('onShowFileChooser beantwortet den Rueckruf UND gibt false zurueck (die WebView antwortet dann ein zweites Mal)'); });
    if (!/catch\s*\(\s*RuntimeException\b/.test(wahl)) r22.push('onShowFileChooser faengt nur einen Ausnahmetyp — eine SecurityException liesse den Rueckruf offen');
  }
  // Die Rueckgabe von restoreState wird gelesen und fuehrt zu loadUrl.
  if (!/if \(zustand == null \|\| web\.restoreState\(zustand\) == null\) \{\s*web\.loadUrl\(/.test(MAINACT_OHNE)) r22.push('die Rueckgabe von restoreState wird nicht gelesen — scheitert die Wiederherstellung, bleibt die App leer');
  if (/^\s*web\.restoreState\(zustand\);/m.test(MAINACT_OHNE)) r22.push('restoreState steht als nackte Anweisung da');
  // build.sh: der Status von javac geht nicht hinter einem Filter verloren.
  const bs = BUILDSH.split('\n').filter(z => !/^\s*#/.test(z)).join('\n');
  if (/\bjavac\b[^\n]*(\\\n[^\n]*)*\|\s*grep/.test(bs)) r22.push('build.sh schickt javac durch eine Pipe — der Status geht verloren');
  if (!/\|\| JAVAC=\$\?/.test(bs) || !/\[ "\$JAVAC" -eq 0 \] \|\| \{[^}]*exit 1/.test(bs)) r22.push('build.sh haelt den Status von javac nicht fest oder prueft ihn nicht');
  if (!/MainActivity\.class/.test(bs)) r22.push('build.sh prueft nicht, dass MainActivity.class entstanden ist');
  // build.sh: das Release-Passwort steht nicht auf der Kommandozeile.
  const sign = (bs.match(/apksigner sign[^\n]*(\\\n[^\n]*)*/) || [''])[0];
  if (/pass:\$/.test(sign)) r22.push('apksigner sign traegt das Passwort woertlich auf der Kommandozeile (pass:$…)');
  // Seit dem Merge mit main (v33.59) gibt es EINE Signierstelle fuer beide Zweige: apksigner liest
  // das Passwort immer aus der Umgebung, und der Release-Zweig verlangt die Variable.
  if (!/--ks-pass env:GS_APK_KS_PASS --key-pass env:GS_APK_KS_PASS/.test(sign)) r22.push('apksigner liest das Passwort nicht aus der Umgebung (env:)');
  if (!/if \[ "\$RELEASE" = "1" \]; then[\s\S]{0,240}GS_APK_KS_PASS:\?/.test(bs)) r22.push('der Release-Zweig verlangt GS_APK_KS_PASS nicht');
  F.push({
    name: 'R22 · Vier kleine Zusagen: die Dateiwahl antwortet genau einmal, eine gescheiterte Wiederherstellung laedt die App, der Bau haelt den Status von javac fest, das Release-Passwort steht nicht auf der Kommandozeile',
    r: r22.length ? { ok: false, warum: r22.join(' · ') } : { ok: true, info: 'onShowFileChooser: catch RuntimeException → true · restoreState gelesen · JAVAC-Status + MainActivity.class · Release: env:GS_APK_KS_PASS' },
  });

  // R25 — „Kamera" oeffnet in der Huelle die Bildauswahl (Brett 2129). createIntent()
  // kann keine Aufnahme; eine eigene braeuchte einen Anbieter oder ein Recht im
  // Manifest. Also sagt die Huelle es — in der Liste UND in dem Moment, in dem
  // jemand „Kamera" antippt: an dem einen Tor, durch das alle diese Felder gehen.
  const r25 = [];
  const kameraFelder = (QUELLE_CODE.match(/capture="environment"|\.capture ?= ?'environment'/g) || []).length;
  const iKam = wahl.search(/if \(p\.isCaptureEnabled\(\)\) \{\s*Toast\.makeText\(MainActivity\.this, getString\(R\.string\.kamera_ist_auswahl\), Toast\.LENGTH_LONG\)\.show\(\);/);
  if (kameraFelder) {
    if (iKam < 0) r25.push(kameraFelder + ' Kamera-Felder in der App, und die Huelle sagt beim Oeffnen nicht, dass die Bildauswahl kommt');
    else if (iKam < wahl.indexOf('startActivityForResult(')) r25.push('der Satz kommt, bevor die Auswahl wirklich offen ist');
    if (!/schl: 'kamerafeld'/.test(QUELLE)) r25.push('der Unterschied steht nicht in GS_HUELLE_ANDERS');
    if (!/<string name="kamera_ist_auswahl">[^<]{20,}<\/string>/.test(fs.readFileSync(path.join(ANDROID, 'res/values/strings.xml'), 'utf8'))) r25.push('der Satz fehlt in strings.xml');
  }
  F.push({
    name: "R25 · GS_HUELLE_ANDERS 'kamerafeld': „Kamera“ oeffnet in der Huelle die Bildauswahl — und die Huelle sagt es beim Antippen",
    r: r25.length ? { ok: false, warum: r25.join(' · ') } : { ok: true, info: kameraFelder + ' Felder mit capture · EIN Tor (onShowFileChooser → isCaptureEnabled)' },
  });

  // R8 — die LISTE ist die Pruefung: ein Eintrag ohne Durchsetzung waere eine
  // Behauptung, eine Durchsetzung ohne Eintrag eine Aenderung, die niemand
  // erklaert bekommt. Gemessen wird der kommentarfreie Quelltext NICHT — die
  // Durchsetzungsstelle traegt ihre Kennung bewusst IM Kommentar, damit sie
  // beim Lesen auffindbar ist; gezaehlt wird darum im Originaltext.
  const andersSchl = [...QUELLE.matchAll(/schl:\s*'([a-z_]+)',\s*\n\s*titel:/g)].map(m => m[1]);
  // Durchgesetzt wird in der Seite ODER in der Huelle (kamerafeld: onShowFileChooser).
  const UEBERALL = ohneChangelog(QUELLE) + '\n' + MAINACT;
  const ohneStelle = andersSchl.filter(k => {
    const n = (UEBERALL.match(new RegExp("GS_HUELLE_ANDERS '" + k + "'", 'g')) || []).length;
    return n < 1;
  });
  // Und die Gegenrichtung (v33.56): eine Durchsetzungs-Kennung, deren Eintrag
  // es nicht (mehr) gibt, ist eine Stelle, die etwas abschaltet, das niemand
  // erklaert bekommt — oder ein Rest, der eine erledigte Sperre behauptet.
  // Gesucht im rohen Text (die Kennung steht im Kommentar), aber OHNE den
  // Changelog: der erzaehlt von Eintraegen, die es einmal gab.
  const kennungen = [...new Set([...UEBERALL.matchAll(/GS_HUELLE_ANDERS '([a-z_]+)'/g)].map(m => m[1]))];
  const verwaist = kennungen.filter(k => andersSchl.indexOf(k) < 0);
  F.push({
    name: 'R8 · Die Liste ist die Pruefung: jeder Eintrag in GS_HUELLE_ANDERS hat eine Durchsetzungsstelle — und jede Kennung einen Eintrag',
    r: (andersSchl.length >= 3 && !ohneStelle.length && !verwaist.length)
      ? { ok: true, info: andersSchl.length + ' Eintraege: ' + andersSchl.join(', ') + ' · ' + kennungen.length + ' Kennungen im Code, keine verwaist' }
      : { ok: false, warum: andersSchl.length < 3 ? 'nur ' + andersSchl.length + ' Eintraege gefunden — liest die Suche die Liste noch?'
          : [ohneStelle.length ? 'ohne Durchsetzung: ' + ohneStelle.join(', ') : '', verwaist.length ? 'Kennung ohne Eintrag: ' + verwaist.join(', ') : ''].filter(Boolean).join(' · ') },
  });

  // R7 — der Schluessel verlaesst das Repo nicht.
  const imRepo = spawnSync('git', ['ls-files', 'android'], { cwd: WURZEL, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const schluessel = imRepo.filter(f => /\.(keystore|jks|p12|pem|key)$/i.test(f));
  const ignoriert = fs.readFileSync(path.join(WURZEL, '.gitignore'), 'utf8');
  // v33.59 (android-huelle#7): das Passwort steht nie in einer Befehlszeile —
  // argv ist fuer jedes Konto der Maschine lesbar (ps, /proc/<pid>/cmdline), und
  // eine Anleitung mit dem Wert in der Zeile legt es in den Shell-Verlauf.
  const BUILD_OHNE = BUILDSH.split('\n').filter(z => !/^\s*#/.test(z)).join('\n');
  const README = fs.readFileSync(path.join(ANDROID, 'README.md'), 'utf8');
  const r7 = [];
  if (schluessel.length) r7.push('im Repo: ' + schluessel.join(', '));
  if (!/android\/\.keystore-dev\//.test(ignoriert) || !/android\/build\//.test(ignoriert)) r7.push('android/build/ oder android/.keystore-dev/ steht nicht in .gitignore');
  if (!/GS_APK_KS/.test(BUILDSH)) r7.push('der Schluessel kommt nicht aus GS_APK_KS');
  if (/["' ]pass:/.test(BUILD_OHNE)) r7.push('build.sh reicht ein Passwort als pass:… auf der Befehlszeile weiter');
  if (/-(?:store|key)pass\s/.test(BUILD_OHNE)) r7.push('build.sh reicht ein Passwort mit -storepass/-keypass auf der Befehlszeile weiter');
  if (!/--ks-pass env:GS_APK_KS_PASS/.test(BUILD_OHNE) || !/--key-pass env:GS_APK_KS_PASS/.test(BUILD_OHNE)) r7.push('apksigner bekommt das Passwort nicht ueber env:');
  if (/GS_APK_KS_PASS=['"]/.test(README) || /-(?:store|key)pass\s/.test(README)) r7.push('die Anleitung schreibt das Passwort in die Befehlszeile (Shell-Verlauf)');
  F.push({
    name: 'R7 · Kein Signatur-Schluessel im Repo, das Bauverzeichnis ist ignoriert — und das Passwort steht in keiner Befehlszeile',
    r: r7.length ? { ok: false, warum: r7.join(' · ') }
                 : { ok: true, info: 'Schluessel aus GS_APK_KS, Passwort ueber env: an apksigner, die Anleitung liest es mit read -s' },
  });
}

// ===========================================================================
// APP · Playwright ueber HTTP, mit und ohne die Kennung der Huelle
// ===========================================================================
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function server() {
  return new Promise((fertig) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const datei = path.join(WURZEL, path.normalize(p).replace(/^([/\\])+/, ''));
      if (!datei.startsWith(WURZEL) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) {
        res.writeHead(404); res.end('nicht da'); return;
      }
      res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei).toLowerCase()] || 'application/octet-stream',
        'Service-Worker-Allowed': '/' });
      fs.createReadStream(datei).pipe(res);
    });
    s.listen(0, '127.0.0.1', () => fertig({ s, port: s.address().port }));
  });
}

// ===========================================================================
// APP · der Kanal (v33.53) — die Seite spricht mit der ECHTEN Java-Rechnung
// ===========================================================================
// Die Huelle-Fahrt laeuft unter dem ECHTEN Ursprung https://green-scan.ch
// (geroutet, mit den Kopfzeilen aus _headers — also mit der CSP), und jede
// Anfrage an /__huelle/datei/ geht unveraendert an einen Java-Prozess mit dem
// echten Export.Sammler (scripts/apk/KanalFahrer.java). Keine Nachbildung des
// Sammlers in JavaScript: die waere eine zweite Regel, die eine Seite
// annimmt, die die echte abweist (Attrappe statt Ware, v33.00).
//
// Nur der RAND ist gestellt — der Dialog „Speichern unter" bzw. der
// Druckdialog. Node entscheidet, was die Person darin tut, und liefert das
// Ergebnis mit genau der Zeichenkette zurueck, die Export.rueckruf baut.

function kopfzeilenAusHeaders() {
  const roh = fs.readFileSync(path.join(WURZEL, '_headers'), 'utf8').split('\n');
  const h = {}; let drin = false;
  for (const z of roh) {
    if (!z.trim() || z.trim().startsWith('#')) continue;
    const ein = /^[ \t]/.test(z);
    if (!ein) { drin = z.trim() === '/*'; continue; }
    if (!drin) continue;
    const i = z.indexOf(':'); if (i <= 0) continue;
    const n = z.slice(0, i).trim(), w = z.slice(i + 1).trim();
    if (!n || !w || /^Strict-Transport-Security$/i.test(n)) continue;
    h[n.toLowerCase()] = w;
  }
  return h;
}

function kanalStarten() {
  if (!KANAL_KLASSEN) return null;
  const spool = path.join(TMP, 'kanal-spool');
  fs.mkdirSync(spool, { recursive: true });
  const kind = spawn('java', ['-cp', KANAL_KLASSEN, 'KanalFahrer', spool], { stdio: ['pipe', 'pipe', 'pipe'] });
  const warten = [];
  let puffer = '';
  kind.stdout.setEncoding('utf8');
  kind.stdout.on('data', (d) => {
    puffer += d;
    let i;
    while ((i = puffer.indexOf('\n')) >= 0) {
      const zeile = puffer.slice(0, i).replace(/\r$/, ''); puffer = puffer.slice(i + 1);
      const w = warten.shift(); if (w) w(zeile);
    }
  });
  const k = {
    kind, dateien: [], anfragen: [], quelle: {}, modus: 'java', geteilt: [],
    java(zeile) { return new Promise((f) => { warten.push(f); kind.stdin.write(zeile + '\n'); }); },
    ende() { try { kind.stdin.end(); kind.kill(); } catch (_) {} },
  };
  return k;
}

async function huelleRouten(ctx, k) {
  const KOPF = kopfzeilenAusHeaders();
  await ctx.route('**/*', (r) => r.abort());
  await ctx.route('https://green-scan.ch/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const ohneWirt = url.slice('https://green-scan.ch'.length);
    const qi = ohneWirt.indexOf('?');
    const pfad = (qi >= 0 ? ohneWirt.slice(0, qi) : ohneWirt).split('#')[0];
    const abfrage = qi >= 0 ? ohneWirt.slice(qi + 1).split('#')[0] : '';
    if (pfad.startsWith('/__huelle/')) {
      const h = await req.allHeaders();
      const a = { pfad, abfrage, methode: req.method(), haupt: req.isNavigationRequest(), marke: h['x-gs-huelle'] || null,
        referer: h['referer'] || null, origin: h['origin'] || null, wirt: new URL(url).origin };
      k.anfragen.push(a);
      if (k.modus === 'html') {
        // Was der Hoster im WEB unter dieser Adresse liefert: die Startseite.
        return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>GreenScan</title>' });
      }
      if (k.modus === 'ohne_marke') {
        // Gueltiges JSON mit „ok" und Schluessel — aber OHNE die Marke der
        // Huelle. Ohne diesen Fall waere die Marken-Pruefung ungeprueft: HTML
        // scheitert schon am JSON.parse.
        return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"k":"0123456789abcdef0123456789abcdef"}' });
      }
      // v33.56: das Abholen eines geteilten Fotos — an das ECHTE Geteilt.Fach.
      if (pfad.startsWith('/__huelle/geteilt/') && k.modus === 'java') {
        k.geteilt.push({ schritt: pfad.slice('/__huelle/geteilt/'.length), abfrage, marke: a.marke, haupt: a.haupt, methode: a.methode, t: Date.now() });
        const g = (await k.java(['REQG', req.method(), pfad, abfrage || '-', a.haupt ? '1' : '0',
          a.marke || '-', a.origin || '-', a.referer || '-'].join('\t'))).split('\t');
        if (g[0] === 'AUSNAHME') return route.fulfill({ status: 500, body: g.join(' ') });
        // Typ und Kopfzeilen GENAU so, wie Geteilt.Antwort sie baut (dieselben
        // setzt AssetServer) — keine eigene Liste hier.
        const kopf = {};
        (g[2] || '').split('|').filter(Boolean).forEach(z => { const i = z.indexOf(':'); kopf[z.slice(0, i).toLowerCase()] = z.slice(i + 1); });
        return route.fulfill({ status: +g[0], contentType: g[1], headers: kopf, body: Buffer.from(g[3] || '', 'base64') });
      }
      if (/\/start$/.test(pfad)) {
        const q = {}; abfrage.split('&').forEach(p => { const i = p.indexOf('='); if (i > 0) { try { q[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1)); } catch (_) {} } });
        if (q.id) k.quelle[q.id] = q.quelle || '(keine)';
      }
      const antwort = await k.java(['REQ', req.method(), pfad, abfrage || '-', a.haupt ? '1' : '0',
        a.marke || '-', a.origin || '-', a.referer || '-'].join('\t'));
      const teile = antwort.split('\t');
      if (teile[0] === 'AUSNAHME') return route.fulfill({ status: 500, body: antwort });
      if (teile[2] && teile[2] !== '-') {
        const d = teile[2].split('|');
        k.dateien.push({ id: d[0], ziel: d[1], name: d[2], typ: d[3], bytes: +d[4], inhalt: fs.readFileSync(d[5]), quelle: k.quelle[d[0]] });
      }
      return route.fulfill({ status: +teile[0], contentType: 'application/json',
        headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, body: teile[1] });
    }
    let p = pfad;
    try { p = decodeURIComponent(pfad); } catch (_) {}
    if (p === '/' || p === '') p = '/index.html';
    const datei = path.join(WURZEL, path.normalize(p).replace(/^([/\\])+/, ''));
    if (!datei.startsWith(WURZEL) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) {
      return route.fulfill({ status: 404, body: '' });
    }
    return route.fulfill({ status: 200, body: fs.readFileSync(datei),
      headers: Object.assign({ 'content-type': TYPEN[path.extname(datei).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }, KOPF) });
  });
}

async function warteAuf(fn, ms) {
  const bis = Date.now() + ms;
  while (Date.now() < bis) { const v = fn(); if (v) return v; await new Promise(r => setTimeout(r, 60)); }
  return null;
}

// Drei Meldewege der App — alle drei werden mitgeschrieben, mit Zeitpunkt.
async function meldungenAufzeichnen(p) {
  await p.evaluate(() => {
    window.__meldungen = [];
    ['gsToast', 'showProfileToast', 'showMarketNotif'].forEach(function (n) {
      var org = window[n]; if (typeof org !== 'function' || org.__mitgeschrieben) return;
      var neu = function (a, b) {
        var t;
        try { t = (a && typeof a === 'object') ? [a.title, a.body, a.msg].filter(Boolean).join(' ') : String(a); } catch (_) { t = '?'; }
        window.__meldungen.push({ fn: n, t: t, typ: (a && typeof a === 'object' && a.type) || b || '' });
        return org.apply(this, arguments);
      };
      neu.__mitgeschrieben = true;
      window[n] = neu;
    });
  });
}

const PAYLOAD = '<img src=x onerror="window.__pwned=1">';
const ANALYSE = {
  site_analysis: { size_m2: 6, shape: 'rechteckig', light: { level: 'sonnig' } },
  recommended_plants: [{ name: PAYLOAD + 'Tomate', lat: 'Solanum lycopersicum', qty: 2, category: 'gemüse', position: { x: 1, y: 1 } },
                       { name: 'Basilikum', lat: 'Ocimum basilicum', qty: 1, category: 'kräuter', position: { x: 2, y: 1 } }],
  monthly_calendar: { mai: ['Tomaten setzen ' + PAYLOAD] },
  tools_needed: ['Spaten'], warnings: [PAYLOAD + ' Spätfrost'], layout_grid: { width_m: 3, depth_m: 2 },
};
const GPX_SPUR = (jetzt) => [{ ts: jetzt - 3600e3, points: [
  { ll: [47.3769, 8.5417], alt: 410, t: jetzt - 3600e3 }, { ll: [47.3771, 8.5420], alt: 412, t: jetzt - 3500e3 }] }];
const utf8 = (b) => Buffer.from(b).toString('utf8');

// Die Exporte, wie die App sie ausloest — die ECHTEN Funktionen, mit dem
// Zustand, den jede braucht (ohne ihn steigen sie still aus und ein Fall
// waere „gruen fuer nichts").
const EXPORTE = [
  { k: 'E1', name: 'Backup', ziel: 'speichern', typ: 'application/json', nameRe: /^GreenScan-Backup-\d{4}-\d\d-\d\d\.json$/,
    aufruf: () => { exportUserData(); }, erfolg: /Backup gespeichert/,
    inhalt: (b) => { try { const o = JSON.parse(utf8(b)); return (o.version >= 16 && Array.isArray(o.messwerte)) ? null : 'Backup ohne version>=16 oder messwerte'; } catch (e) { return 'kein JSON: ' + e.message; } } },
  { k: 'E2', name: 'GPS-Spur (GPX)', ziel: 'speichern', typ: 'application/gpx+xml', nameRe: /^greenscan-track-\d{4}-\d\d-\d\d\.gpx$/,
    vor: (spur) => { localStorage.setItem('gs_gpx_tracks', JSON.stringify(spur)); return true; }, vorArg: () => GPX_SPUR(UHR.getTime()),
    aufruf: () => { gsTrackExportGPX(0); }, erfolg: /GPX gespeichert/,
    inhalt: (b) => (/^<\?xml/.test(utf8(b)) && /<trkpt lat="47\.3769" lon="8\.5417">/.test(utf8(b))) ? null : 'kein GPX mit der Spur' },
  { k: 'E3', name: 'Archiv', ziel: 'speichern', typ: 'application/json', nameRe: /^greenscan-archiv-\d{4}-\d\d-\d\d\.json$/,
    vor: async () => { if (!localStorage.getItem('gs_sb_uid')) localStorage.setItem('gs_sb_uid', 'pruef-uid'); return (await gsArchiveDropped('pruef', [{ a: 1 }, { b: 2 }])) === 2; },
    aufruf: () => { gsArchiveExport(); }, erfolg: /archivierte Einträge gespeichert/,
    inhalt: (b) => { try { const o = JSON.parse(utf8(b)); return (Array.isArray(o) && o.length >= 2) ? null : 'Archiv mit ' + (o && o.length) + ' Eintraegen'; } catch (e) { return 'kein JSON'; } } },
  { k: 'E4', name: 'Pflanzen (CSV)', ziel: 'speichern', typ: 'text/csv', nameRe: /^greenscan-pflanzen-\d{4}-\d\d-\d\d\.csv$/,
    aufruf: () => { gsExportPlantsCSV(); }, erfolg: /Export erstellt/,
    inhalt: (b) => (/Basilikum/.test(utf8(b)) && utf8(b).split('\r\n').length >= 3) ? null : 'CSV ohne die Pflanzen' },
  { k: 'E5', name: 'Tagebuch (CSV)', ziel: 'speichern', typ: 'text/csv', nameRe: /^greenscan-tagebuch-\d{4}-\d\d-\d\d\.csv$/,
    aufruf: () => { gsExportDiaryCSV(); }, erfolg: /Tagebuch exportiert/,
    inhalt: (b) => /^﻿?Datum,Pflanze/.test(utf8(b)) ? null : 'CSV ohne Kopfzeile Datum,Pflanze' },
  { k: 'E6', name: 'Messwerte (CSV)', ziel: 'speichern', typ: 'text/csv', nameRe: /^greenscan-messwerte-\d{4}-\d\d-\d\d\.csv$/,
    aufruf: () => { gsExportMesswerteCSV(); }, erfolg: /Export erstellt/,
    inhalt: (b) => /^﻿?Zeitpunkt,Ger/.test(utf8(b)) ? null : 'CSV ohne Kopfzeile Zeitpunkt,Gerät' },
  { k: 'E7', name: 'Gartenplan (Drucken / Als PDF)', ziel: 'drucken', typ: 'text/html', zustand: 'druck_offen',
    vor: (plan) => { _gsPP.plan = plan; return true; }, vorArg: (S) => S.MUSTERPLAN,
    aufruf: () => { gsPPexportPDF(); }, erfolg: /Druckdialog geöffnet/,
    inhalt: (b) => /Garten-Plan/.test(utf8(b)) ? null : 'Dokument ohne „Garten-Plan"',
    nach: () => ({ modal: !!document.getElementById('modal-pdf-fallback') }), nachOk: (n) => n.modal ? 'das Fenster mit den toten Druck-Knoepfen ging auf' : null },
  { k: 'E8', name: 'Giess-Zettel (Drucken)', ziel: 'drucken', typ: 'text/html', zustand: 'druck_offen',
    aufruf: () => { gsGiessZettelDrucken(); }, erfolg: null,
    inhalt: (b) => /Giess-Zettel/.test(utf8(b)) ? null : 'Dokument ohne „Giess-Zettel"',
    nach: () => ({ open: window.__openRufe, app: !!document.getElementById('app') && !!document.getElementById('screen-home') }),
    nachOk: (n) => (n.open !== 0 ? n.open + '× window.open' : null) || (!n.app ? 'die App ist nicht mehr da — ueberschrieben?' : null) },
  { k: 'E9', name: 'Garten-Scan (Drucken) — KI-Text kommt escaped an', ziel: 'drucken', typ: 'text/html', zustand: 'druck_offen',
    vor: (a) => { window._gsGardenScan = { analysis: a, plan_id: 'pruef' }; return true; }, vorArg: () => ANALYSE,
    aufruf: () => { gsGardenScanExportPDF(); }, erfolg: null,
    inhalt: (b) => { const s = utf8(b); return (s.indexOf('&lt;img src=x onerror=') >= 0 && s.indexOf('<img src=x onerror') < 0) ? null : 'der KI-Text steht ROH im Druck-Dokument'; } },
  { k: 'E10', name: '3D-Foto (PNG)', ziel: 'speichern', typ: 'image/png', nameRe: /^greenscan-plan-\d{4}-\d\d-\d\d\.png$/, frist: 90000,
    vor: async (a) => {
      try { await _gsLoadThree(); } catch (_) { return false; }
      const c = document.createElement('div'); c.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:240px;'; document.body.appendChild(c);
      try { gsRenderGardenScan3D(c, a); } catch (_) { return false; }
      return !!(window._gsGardenScan3DScene && typeof window._gsGardenScan3DScene.exportPhoto === 'function');
    }, vorArg: () => Object.assign({}, ANALYSE, { recommended_plants: [{ name: 'Tomate', qty: 1, category: 'gemüse', position: { x: 1, y: 1 } }] }),
    offen: 'Three.js/WebGL laesst sich hier nicht aufbauen — das 4K-Foto ist NICHT geprueft',
    aufruf: () => { gs3DExportPhoto(); }, erfolg: /4K-Foto gespeichert/,
    inhalt: (b) => (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ? null : 'kein PNG' },
  // Das Netz fuer kuenftige Stellen — ein Anker, den niemand umgestellt hat.
  { k: 'N1', name: 'Netz: losgeloester Anker, Adresse sofort freigegeben', ziel: 'speichern', typ: 'text/plain', quelle: 'tor',
    aufruf: () => { var b = new Blob(['hallo tor'], { type: 'text/plain' }); var u = URL.createObjectURL(b); var a = document.createElement('a'); a.href = u; a.download = 'tor-probe.txt'; a.click(); URL.revokeObjectURL(u); },
    erfolg: /Gespeichert/, inhalt: (b) => utf8(b) === 'hallo tor' ? null : 'Inhalt: ' + utf8(b) },
  { k: 'N2', name: 'Netz: angehaengter Anker, echtes Klick-Ereignis', ziel: 'speichern', typ: 'text/csv', quelle: 'tor',
    aufruf: () => { var b = new Blob(['x,y\n1,2'], { type: 'text/csv' }); var u = URL.createObjectURL(b); var a = document.createElement('a'); a.href = u; a.download = 'tor.csv'; a.textContent = 'x'; document.body.appendChild(a); a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); a.remove(); },
    erfolg: /Gespeichert/, inhalt: (b) => utf8(b) === 'x,y\n1,2' ? null : 'Inhalt: ' + utf8(b) },
  { k: 'N3', name: 'Netz: data:-Anker', ziel: 'speichern', typ: 'text/csv', quelle: 'tor',
    aufruf: () => { var a = document.createElement('a'); a.href = 'data:text/csv;base64,' + btoa('a,b\n3,4'); a.download = 'd.csv'; a.click(); },
    erfolg: /Gespeichert/, inhalt: (b) => utf8(b) === 'a,b\n3,4' ? null : 'Inhalt: ' + utf8(b) },
];

async function exportFall(p, k, def, SEED) {
  k.dateien = []; k.anfragen = [];
  await p.evaluate(() => { window.__meldungen = []; });
  if (def.vor) {
    const v = await p.evaluate(def.vor, def.vorArg ? def.vorArg(SEED) : null).catch((e) => 'FEHLER ' + e.message.split('\n')[0]);
    if (v !== true) return { def, offen: def.offen || ('Voraussetzung nicht hergestellt: ' + v) };
  }
  await p.evaluate(def.aufruf);
  const d = await warteAuf(() => k.dateien[0], def.frist || 20000);
  const res = { def, datei: d || null, anfragen: k.anfragen.slice() };
  if (!d) { res.meldungen = await p.evaluate(() => window.__meldungen.slice()); return res; }
  // Der Dialog ist „offen": laenger als jeder Zeitgeber der App (300/800 ms).
  await p.waitForTimeout(1500);
  res.vorher = await p.evaluate(() => window.__meldungen.slice());
  res.ende = await k.java('END\t' + d.id);
  res.js = await k.java('CB\t' + d.id + '\t' + (def.zustand || 'gespeichert'));
  res.rueck = res.js === 'NULL' ? 'NULL' : await p.evaluate(res.js);
  await p.waitForTimeout(800);
  res.nachher = await p.evaluate(() => window.__meldungen.slice());
  if (def.nach) res.nachWert = await p.evaluate(def.nach);
  return res;
}

function fallUrteil(f) {
  const def = f.def;
  if (f.offen) return { offen: true, warum: f.offen };
  if (!f.datei) return { ok: false, warum: 'keine Datei am Kanal angekommen · Anfragen: '
    + (f.anfragen.map(a => a.pfad.split('/').pop()).join(',') || 'keine') + ' · Meldungen: ' + JSON.stringify((f.meldungen || []).map(m => m.t)) };
  const d = f.datei, fehler = [];
  if (d.ziel !== def.ziel) fehler.push('Ziel ' + d.ziel + ' statt ' + def.ziel);
  if (def.typ && d.typ !== def.typ) fehler.push('Typ ' + d.typ + ' statt ' + def.typ);
  if (def.nameRe && !def.nameRe.test(d.name)) fehler.push('Name ' + d.name);
  if ((def.quelle || 'app') !== d.quelle) fehler.push('kam ueber ' + d.quelle + ' statt ' + (def.quelle || 'app') + (d.quelle === 'tor' ? ' — die Stelle ist nicht umgestellt, das Netz hat sie aufgefangen' : ''));
  const inh = def.inhalt ? def.inhalt(d.inhalt) : null; if (inh) fehler.push(inh);
  const fremd = f.anfragen.filter(a => a.wirt !== 'https://green-scan.ch');
  if (fremd.length) fehler.push('Anfrage an fremden Ursprung: ' + fremd[0].wirt);
  // Vor dem Ergebnis des Dialogs darf KEINE Zusage stehen — in keinem
  // Wortlaut. Die erste Fassung suchte nur nach dem neuen Satz der Stelle; die
  // Gegenprobe mit dem alten Backup zeigte „Backup erstellt und
  // heruntergeladen!" vor dem Dialog, und der Fall sah es nicht.
  const ZUSAGE = /gespeichert|heruntergeladen|exportiert|Export erstellt|geteilt|Druckdialog geöffnet/i;
  const zufrueh = f.vorher.filter(m => ZUSAGE.test(m.t) && !/Nicht gespeichert|Nicht gedruckt|Unklar/i.test(m.t));
  if (zufrueh.length) fehler.push('Zusage VOR dem Ergebnis des Dialogs: „' + zufrueh[0].t + '"');
  if (def.erfolg && !f.nachher.some(m => def.erfolg.test(m.t))) fehler.push('keine Erfolgsmeldung nach dem Ergebnis: ' + JSON.stringify(f.nachher.map(m => m.t)));
  if (f.rueck !== true) fehler.push('die Seite wartete nicht auf das Ergebnis (Rueckruf → ' + f.rueck + ')');
  if (def.nachOk) { const n = def.nachOk(f.nachWert || {}); if (n) fehler.push(n); }
  return fehler.length ? { ok: false, warum: fehler.join(' · ') }
    : { ok: true, info: d.name + ' · ' + d.typ + ' · ' + d.bytes + ' B · ' + f.anfragen.filter(a => /\/teil$/.test(a.pfad)).length + ' Teil(e)'
        + (def.erfolg ? ' · Meldung erst nach dem Dialog' : ' · keine Zusage vor dem Dialog') };
}

// In der Huelle: alle Faelle des Kanals.
async function kanalFaelle(p, k, SEED, dl) {
  const out = { exporte: [] };
  await p.evaluate(() => {
    document.documentElement.classList.remove('gs-preauth');
    window.gsRequire = () => true;
    var o = window.open; window.__openRufe = 0;
    window.open = function () { window.__openRufe++; return o.apply(this, arguments); };
  });
  await meldungenAufzeichnen(p);
  for (const def of EXPORTE) out.exporte.push(await exportFall(p, k, def, SEED));

  // Abbrechen und Fehler: KEINE Zusage.
  const abbruch = await exportFall(p, k, Object.assign({}, EXPORTE[4], { zustand: 'abgebrochen' }), SEED);
  const fehler = await exportFall(p, k, Object.assign({}, EXPORTE[5], { zustand: 'fehler' }), SEED);
  out.abbruch = { datei: !!abbruch.datei, rueck: abbruch.rueck, nachher: (abbruch.nachher || []).map(m => m.t) };
  out.fehler = { datei: !!fehler.datei, rueck: fehler.rueck, nachher: (fehler.nachher || []).map(m => m.t) };

  // Mehrere Teile, Grenzen der Teilung, jeder Byte-Wert — durch gsDateiSpeichern.
  out.viel = [];
  const TEIL = 192 * 1024;
  for (const n of [1, TEIL, TEIL + 1, 3 * TEIL + 7, 5 * 1024 * 1024 + 3]) {
    k.dateien = []; k.anfragen = [];
    const sha = await p.evaluate(async (n) => {
      const u = new Uint8Array(n);
      for (let i = 0; i < n; i++) u[i] = (i * 131 + (i >> 9)) & 255;
      if (n > 65536) crypto.getRandomValues(u.subarray(n - 65536));
      const h = await crypto.subtle.digest('SHA-256', u);
      window.__probeErg = null;
      gsDateiSpeichern(new Blob([u]), 'probe-' + n + '.json', 'application/json').then(r => { window.__probeErg = r; });
      return Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join('');
    }, n);
    const d = await warteAuf(() => k.dateien[0], 60000);
    let erg = null;
    if (d) {
      await k.java('END\t' + d.id);
      await p.evaluate(await k.java('CB\t' + d.id + '\tgespeichert'));
      erg = await p.waitForFunction(() => window.__probeErg, null, { polling: 100, timeout: 5000 }).then(() => p.evaluate(() => window.__probeErg)).catch(() => null);
    }
    out.viel.push({ n, ok: !!d && require('crypto').createHash('sha256').update(d.inhalt).digest('hex') === sha,
      teile: k.anfragen.filter(a => /\/teil$/.test(a.pfad)).length, erwartet: Math.ceil(n / TEIL), state: erg && erg.state });
  }

  // Grenzen auf der Seite: zu gross, Druck zu gross, eine Antwort ohne Marke, einer zur Zeit.
  k.dateien = []; k.anfragen = [];
  out.zuGross = await p.evaluate(() => gsDateiSpeichern(new Blob([new Uint8Array(33 * 1024 * 1024)]), 'gross.json', 'application/json'));
  out.zuGrossAnfragen = k.anfragen.length;
  out.druckZuGross = await p.evaluate(() => gsDrucken('x'.repeat(8 * 1024 * 1024 + 1), 'gross'));
  k.modus = 'html'; k.anfragen = [];
  out.ohneMarke = await p.evaluate(() => gsDateiSpeichern('abc', 'a.txt', 'text/plain'));
  out.ohneMarkeAnfragen = k.anfragen.map(a => a.pfad.split('/').pop());
  k.modus = 'ohne_marke'; k.anfragen = [];
  out.jsonOhneMarke = await p.evaluate(() => gsDateiSpeichern('abc', 'a.txt', 'text/plain'));
  out.jsonOhneMarkeAnfragen = k.anfragen.map(a => a.pfad.split('/').pop());
  k.modus = 'java'; k.dateien = []; k.anfragen = [];
  await p.evaluate(() => { window.__eins = null; gsDateiSpeichern('eins', 'eins.txt', 'text/plain').then(r => { window.__eins = r; }); });
  const eins = await warteAuf(() => k.dateien[0], 15000);
  out.zweiter = await p.evaluate(() => gsDateiSpeichern('zwei', 'zwei.txt', 'text/plain'));
  if (eins) { await k.java('END\t' + eins.id); await p.evaluate(await k.java('CB\t' + eins.id + '\tgespeichert')); }
  await p.waitForTimeout(300);
  out.ersterDanach = await p.evaluate(() => window.__eins && window.__eins.state);

  // Eine verschwundene Datei: ein blob:, den niemand angelegt hat.
  k.anfragen = [];
  await p.evaluate(() => { window.__meldungen = []; var a = document.createElement('a'); a.href = 'blob:https://green-scan.ch/00000000-0000-0000-0000-000000000000'; a.download = 'weg.txt'; a.click(); });
  await p.waitForTimeout(300);
  out.verschwunden = { anfragen: k.anfragen.length, meldungen: await p.evaluate(() => window.__meldungen.map(m => m.t)) };

  // window.print() in der App: ein Satz, kein Kanal.
  k.anfragen = [];
  await p.evaluate(() => { window.__meldungen = []; window.print(); });
  out.print = { anfragen: k.anfragen.length, meldungen: await p.evaluate(() => window.__meldungen.map(m => m.t)) };

  // Ein Satz je Grund — fuer JEDEN Code, den Export.java ausgibt, plus die der Seite.
  const codes = [...new Set([...EXPORT_JAVA.matchAll(/nein\("([a-z_]+)"\)/g)].map(m => m[1])
    .concat([...EXPORT_JAVA.matchAll(/http\(\d+, "([a-z_]+)"\)/g)].map(m => m[1]))
    .concat(['laeuft', 'leer', 'netz', 'keine_huelle']))];
  out.gruende = await p.evaluate((cs) => cs.map(c => [c, _gsDateiGrundSatz(c)]), codes);
  out.downloads = dl.length;
  return out;
}

// Im Browser: der Kanal schweigt, und dieselben Funktionen liefern Downloads —
// byte-gleich mit dem, was in der Huelle ankam.
// ===========================================================================
// APP · ein geteiltes Foto in der Huelle (v33.56) — gegen das ECHTE Geteilt.Fach
// ===========================================================================
// Node spielt die ANDERE App: es legt ein Foto mit `TEILEN` (bzw. `LANGSAM`)
// in das Fach des Java-Prozesses, genau wie der Faden der Huelle, und stoesst
// die Seite mit dem Text an, den Geteilt.rueckruf baut. Alles dazwischen —
// holen, quittieren, die Riegel — laeuft durch die echte Klasse.
async function teilenFaelle(p, k) {
  k.modus = 'java';
  const R = { caches: 0 };
  const zustand = async () => (await k.java('ZUSTAND')).split('\t');
  const anstoss = async () => p.evaluate(await k.java('ANSTOSS'));
  const bis = async (fn, arg, versuche) => {
    for (let i = 0; i < (versuche || 40); i++) {
      const v = await p.evaluate(fn, arg).catch(() => null);
      if (v) return v;
      await p.waitForTimeout(150);
    }
    return null;
  };
  const bild = (farbe) => p.evaluate(async (f) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 48;
    const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 64, 48);
    const ab = await (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer();
    const u = new Uint8Array(ab); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', ab))).map(b => b.toString(16).padStart(2, '0')).join('');
    return { b64: btoa(s), sha };
  }, farbe);
  const teilen = (b64, schema, aut, uri, anzahl) => k.java(['TEILEN', schema || 'content', aut || 'media', uri || '1', anzahl || 1, b64].join('\t'));
  const seite = () => p.evaluate(() => ({
    vorschau: document.querySelectorAll('#gs-teilen-vorschau').length,
    bild: !!document.querySelector('#gs-teilen-vorschau img'),
    meldungen: (window.__meldungen || []).map(m => m.t),
    caches: window.__geteiltCaches || 0,
    // Steht der Anmeldebildschirm, WARTET die Abholung (richtig so, PWA-Fall 36) —
    // dann misst ein Fall die Sperre, nicht das Teilen. Deshalb steht es dabei.
    anmeldung: (function () { var o = document.getElementById('gs-onboarding'); return document.documentElement.classList.contains('gs-preauth') || !!(o && getComputedStyle(o).display !== 'none'); })(),
  }));
  const neuLaden = async () => {
    R.caches += (await p.evaluate(() => window.__geteiltCaches || 0).catch(() => 0));
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
    await meldungenAufzeichnen(p);
    await p.evaluate(() => document.documentElement.classList.remove('gs-preauth'));
  };
  // Antippen, sobald der Knopf annimmt (GS_TEILEN_ANTIPP_MS) — und festhalten, WELCHE Bytes beim Scanner ankommen.
  const bestimmen = () => p.evaluate(async () => {
    const b = document.getElementById('gs-teilen-los');
    if (!b) return { fehler: 'keine Vorschau' };
    for (let i = 0; i < 60 && b.disabled; i++) await new Promise(r => setTimeout(r, 50));
    window.__teilenScans = window.__teilenScans || [];
    if (!window.__scanGewickelt) {
      window.__scanGewickelt = true;
      window.gsScanDatei = async function (f) {
        const ab = await f.arrayBuffer();
        window.__teilenScans.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', ab))).map(x => x.toString(16).padStart(2, '0')).join(''));
      };
    }
    b.click();
    await new Promise(r => setTimeout(r, 400));
    return { scans: window.__teilenScans.slice(), laeuft: window._gsTeilenScanLaeuft || null };
  });
  const verwerfen = () => p.evaluate(() => { const b = document.getElementById('gs-teilen-weg'); if (b) b.click(); return !!b; });
  const ruhe = async () => { await p.evaluate(() => { try { switchTab('home'); } catch (_) {} window.__meldungen = []; }); await p.waitForTimeout(500); };

  const A = await bild('#2e7d32'), B = await bild('#c62828');
  // Angemeldet ist, wer Token UND Kennung hat (sbIsLoggedIn). _seed.js setzt nur
  // einen Token gegen den Flash-Guard, und der hat keine drei Teile —
  // gsSecurityInit raeumt ihn 500 ms nach dem Start ab (gemessen, 21.10.2026),
  // und nach ein paar Sekunden steht der Anmeldebildschirm. Jede Abholung
  // wartet dann (zu Recht, PWA-Fall 36) — und ein Fall maesse die Sperre statt
  // des Teilens. Deshalb ein Init-Skript NACH dem Seed: der Seed schreibt
  // seinen Token bei JEDEM Laden neu.
  await p.addInitScript(() => {
    const bis = Date.now() + 3600 * 1000;
    localStorage.setItem('gs_sb_token', 'pruef.teilen.huelle');
    localStorage.setItem('gs_sb_uid', 'u-teilen');
    localStorage.setItem('gs_sb_expires', String(bis)); localStorage.setItem('gs_sb_expires_at', new Date(bis).toISOString());
  });

  // T0 — nichts geteilt: der Start fragt nach, und es bleibt still.
  await k.java('UHR\t0');
  k.geteilt = [];
  await neuLaden();
  await p.waitForTimeout(2500);
  const s0 = await seite();
  R.t0 = { holen: k.geteilt.filter(x => x.schritt === 'holen').length, marken: [...new Set(k.geteilt.map(x => x.marke))], s: s0 };

  // T1 — Kaltstart: das Foto liegt im Fach, BEVOR die Seite laedt (kein Anstoss erreicht sie).
  R.t1 = { teilen: await teilen(A.b64) };
  R.t1.frueherAnstoss = await p.evaluate((js) => { try { new Function('window', js)({}); return 'ok'; } catch (e) { return e.message; } }, await k.java('ANSTOSS'));
  k.geteilt = [];
  await neuLaden();
  R.t1.vorschau = !!(await bis(() => !!document.getElementById('gs-teilen-vorschau'), null, 60));
  R.t1.s = await seite();
  const z1 = await zustand();
  R.t1.best = await bestimmen();
  await p.evaluate(() => { try { _gsTeilenScanFertig(); } catch (_) {} });
  await p.waitForTimeout(400);
  R.t1.nachher = await zustand();
  R.t1.quitt = k.geteilt.filter(x => x.schritt === 'quittieren').map(x => x.abfrage);
  R.t1.nummer = z1[1];
  R.t1.sha = A.sha;
  await ruhe();

  // T2 — eine langsame Kopie: die Seite fragt in VERSUCHEN nach, bis das Foto da ist; der echte Anstoss danach macht keine zweite Vorschau.
  k.geteilt = [];
  // Gezaehlt wird, wie oft eine Vorschau ENTSTEHT — nicht, wie viele dastehen:
  // eine zweite ersetzt die erste, und „1 da" waere auch beim Flackern wahr.
  await p.evaluate(() => {
    window.__vorschauNeu = 0;
    if (window.__vorschauBeob) window.__vorschauBeob.disconnect();
    window.__vorschauBeob = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.id === 'gs-teilen-vorschau') window.__vorschauNeu++; })));
    window.__vorschauBeob.observe(document.body, { childList: true });
  });
  R.t2 = { start: await k.java('LANGSAM\t2500\t' + B.b64) };
  await p.evaluate(() => gsHuelleGeteilt());
  R.t2.vorschau = !!(await bis(() => !!document.getElementById('gs-teilen-vorschau'), null, 80));
  R.t2.holen = k.geteilt.filter(x => x.schritt === 'holen').length;
  await anstoss();
  await p.waitForTimeout(900);
  R.t2.s = await seite();
  R.t2.neu = await p.evaluate(() => window.__vorschauNeu);
  await verwerfen();
  await p.waitForTimeout(500);
  R.t2.nachher = await zustand();
  await ruhe();

  // T3 — schliesst die APP die Vorschau (switchTab), kommt sie wieder; „Verwerfen" quittiert mit der richtigen Nummer.
  k.geteilt = [];
  await teilen(A.b64); await anstoss();
  R.t3 = { vorher: !!(await bis(() => !!document.getElementById('gs-teilen-vorschau'))) };
  const n3 = (await zustand())[1];
  await p.evaluate(() => switchTab('wissen'));
  await p.waitForTimeout(1200);
  R.t3.wieder = (await seite()).vorschau;
  R.t3.zustand = (await zustand())[0];
  await verwerfen();
  await p.waitForTimeout(500);
  R.t3.nachher = (await zustand())[0];
  R.t3.quitt = k.geteilt.filter(x => x.schritt === 'quittieren').map(x => x.abfrage);
  R.t3.n = n3;
  await ruhe();

  // T4 — ein NEUERES Foto kommt, waehrend das erste bestimmt wird: das Ende des ersten Scans raeumt es nicht mit ab.
  await p.evaluate(() => { window.__teilenScans = []; });
  await teilen(A.b64); await anstoss();
  await bis(() => !!document.getElementById('gs-teilen-vorschau'));
  R.t4 = { a: await bestimmen() };
  await teilen(B.b64); await anstoss();
  R.t4.vorschauB = !!(await bis(() => !!document.getElementById('gs-teilen-vorschau')));
  const zB = await zustand();
  await p.evaluate(() => { try { _gsTeilenScanFertig(); } catch (_) {} });          // das Ergebnis des ERSTEN Scans steht da
  await p.waitForTimeout(500);
  R.t4.nachA = await zustand();
  R.t4.offen = (await seite()).vorschau;
  R.t4.b = await bestimmen();
  await p.evaluate(() => { try { _gsTeilenScanFertig(); } catch (_) {} });
  await p.waitForTimeout(500);
  R.t4.nachB = await zustand();
  R.t4.nB = zB[1]; R.t4.shaA = A.sha; R.t4.shaB = B.sha;
  await ruhe();

  // T10 — dasselbe Foto wird gerade bestimmt (es bleibt bis zum Ergebnis im Fach):
  // ein Anstoss — etwa von einer Kopie, die zu spaet fertig wurde — bietet es
  // NICHT noch einmal an. Ein zweites Antippen waere ein zweiter Scan.
  await p.evaluate(() => { window.__teilenScans = []; });
  await teilen(A.b64); await anstoss();
  await bis(() => !!document.getElementById('gs-teilen-vorschau'));
  R.t10 = { best: await bestimmen() };
  await p.evaluate(() => { window.__vorschauNeu = 0; });
  await anstoss();
  await p.waitForTimeout(1200);
  R.t10.neu = await p.evaluate(() => window.__vorschauNeu);
  R.t10.s = await seite();
  R.t10.zustand = (await zustand())[0];
  await p.evaluate(() => { try { _gsTeilenScanFertig(); } catch (_) {} });
  await p.waitForTimeout(400);
  R.t10.nachher = (await zustand())[0];
  await ruhe();

  // T12/T13 — gleich nach T10, solange die Seite frisch ist: am Ende des Laufs
  // (nach Neuladen, Abmelden und zwei Minuten anderer Faelle) kostete EIN Hin
  // und Her durch den Pruefstand gemessen 1,5 s statt unter 0,5 s, und die
  // Frist des Fachs lief mitten im Fall ab. Die zwei Kopien halten je zwei
  // Minuten — `LOS` beendet sie danach, damit die folgenden Faelle ihre Plaetze
  // haben.
  // Der Takt des Nachfragens wird auf 5 ms gestellt (GS_TEILEN_KOMMT_MS ist
  // eine globale Variable): die Versuche sind dieselben, nur schneller.
  // T12: gibt die Seite auf (eine Kopie, die laenger braucht als ihr Deckel),
  // sagt sie es — und raeumt NICHTS: quittieren ohne Nummer leerte das Fach
  // samt einer laufenden Kopie (gegnerische Pruefung v33.56).
  // Der Deckel der Seite ist 2 × GS_HUELLE_KOMMT_MAX_MS / GS_TEILEN_KOMMT_MS (im
  // Betrieb 240 Versuche). Verkleinert auf 2 × 2000 / 20 = 200: genug Abstand,
  // damit T13 sein zweites Teilen sicher VOR dem Deckel einschiebt, und kurz
  // genug, dass die Frist des Fachs (Java, 60 s) waehrend des Falls NICHT
  // ablaeuft — sonst maesse er sie statt der Seite. Dieselbe Regel, schneller.
  const budget = await p.evaluate(() => { window.__meldungen = []; window.__kommtTakt = [GS_TEILEN_KOMMT_MS, GS_HUELLE_KOMMT_MAX_MS]; GS_TEILEN_KOMMT_MS = 20; GS_HUELLE_KOMMT_MAX_MS = 2000;
    return 2 * Math.ceil(GS_HUELLE_KOMMT_MAX_MS / GS_TEILEN_KOMMT_MS); });
  k.geteilt = [];
  const t12ab = Date.now();
  await k.java('LANGSAM\t120000\t' + A.b64);
  const t12z0 = await zustand();
  await p.evaluate(() => gsHuelleGeteilt());
  await bis(() => (window.__meldungen || []).some(m => /nicht angekommen/.test(m.t)) ? true : null, null, 400);
  R.t12 = { budget, ms: Date.now() - t12ab, z0: t12z0, s: await seite(), zustand: await zustand(), holen: k.geteilt.filter(x => x.schritt === 'holen').length,
            quitt: k.geteilt.filter(x => x.schritt === 'quittieren').map(x => x.abfrage) };
  // T13: ein zweites Teilen waehrend „kommt" beginnt die Versuche von vorn (die
  // Nummer kommt mit) — sonst gaebe die Seite schon nach dem Deckel des ERSTEN auf.
  await p.evaluate(() => { window.__meldungen = []; });
  k.geteilt = [];
  await p.evaluate(() => gsHuelleGeteilt());
  await bis((h) => window._gsTeilenKommt && window._gsTeilenKommt.n >= h ? true : null, Math.round(budget * 0.6), 400);
  R.t13 = { budget, vorher: await p.evaluate(() => window._gsTeilenKommt ? window._gsTeilenKommt.n : null) };
  await k.java('LANGSAM\t120000\t' + B.b64);
  await bis(() => (window.__meldungen || []).some(m => /nicht angekommen/.test(m.t)) ? true : null, null, 500);
  R.t13.holen = k.geteilt.filter(x => x.schritt === 'holen').length;
  R.t13.s = await seite();
  await p.evaluate(() => { GS_TEILEN_KOMMT_MS = window.__kommtTakt[0]; GS_HUELLE_KOMMT_MAX_MS = window.__kommtTakt[1]; });
  R.t13.los = await k.java('LOS');                     // die zwei Kopien enden (fehler), die Plaetze sind frei
  await k.java('REQG\tGET\t/__huelle/geteilt/quittieren\t-\t0\tgeteilt\t-\t-');   // wie Abmelden: das Fach leer
  await ruhe();
  // T5 — die Frist laeuft ab, waehrend die Vorschau steht: kein stilles Verschwinden, ein Satz.
  await teilen(A.b64); await anstoss();
  R.t5 = { vorher: !!(await bis(() => !!document.getElementById('gs-teilen-vorschau'))) };
  await p.evaluate(() => { window.__meldungen = []; });
  await k.java('UHR\t' + (11 * 60 * 1000));
  await p.evaluate(() => switchTab('wissen'));
  await bis(() => (window.__meldungen || []).length > 0 ? true : null, null, 30);
  R.t5.s = await seite();
  R.t5.nachher = (await zustand())[0];
  await ruhe();

  // T6 — jeder Grund aus dem Fach wird ein Satz, und das Fach ist danach leer.
  const bombe = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
    0, 0, 0x9C, 0x40, 0, 0, 0x9C, 0x40, 8, 6, 0, 0, 0, 0, 0, 0, 0]).toString('base64');
  const heic = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypheic'), Buffer.alloc(40)]).toString('base64');
  const text = Buffer.from('Hallo, das ist kein Foto, sondern ein Text.').toString('base64');
  const GRUENDE = [
    ['leer', () => teilen('-', '-', '-', '0'), /kein Foto angekommen/],
    ['heic', () => teilen(heic), /HEIC/],
    // file://localhost/… — MIT Autoritaet: sonst hielte schon „keine Autoritaet",
    // und eine Huelle, die file:// annimmt, waere hier ebenfalls gruen.
    ['quelle', () => teilen(A.b64, 'file', 'localhost'), /darf diese Datei nicht lesen/],
    ['kein_bild', () => teilen(text), /kein Foto, das GreenScan lesen kann/],
    ['pixel', () => teilen(bombe), /200 Megapixel/],
  ];
  R.t6 = [];
  for (const [g, tu, re] of GRUENDE) {
    await p.evaluate(() => { window.__meldungen = []; });
    const zu = await tu();
    await anstoss();
    await bis(() => (window.__meldungen || []).length > 0 ? true : null, null, 30);
    const st = await seite();
    R.t6.push({ g, zu, satz: st.meldungen.find(t => re.test(t)) || null, meldungen: st.meldungen, vorschau: st.vorschau, nachher: (await zustand())[0] });
    await verwerfen();
  }
  await ruhe();

  // T11 — antwortet der Kanal NICHT wie die Huelle (HTML, JSON ohne Marke — eine
  // falsche Weiche, ein falscher Kopfzeilen-Wert): nach einem Anstoss ein Satz,
  // beim Start OHNE Anstoss Stille (sonst stuende er bei jedem Start da).
  k.modus = 'html';
  await p.evaluate(() => { window.__meldungen = []; });
  await anstoss();
  await bis(() => (window.__meldungen || []).length > 0 ? true : null, null, 20);
  R.t11 = { html: await seite() };
  k.modus = 'ohne_marke';
  await neuLaden();
  await p.waitForTimeout(2500);
  R.t11.start = await seite();
  k.modus = 'java';

  // T7 — jeder Grund, den Geteilt.java kennt und der bei der Seite ankommen kann, hat einen eigenen ganzen Satz.
  const javaGruende = ((GETEILT_JAVA.match(/g\.matches\("([a-z_|]+)"\)/) || [])[1] || '').split('|')
    .filter(g => g && ['nichts', 'kommt', 'methode', 'herkunft', 'pfad'].indexOf(g) < 0);
  R.t7 = await p.evaluate((gs) => {
    const vorgabe = _gsTeilenSatz('fehler');
    return gs.concat(['pixel']).map(g => ({ g, t: _gsTeilenSatz(g), eigen: g === 'fehler' || _gsTeilenSatz(g) !== vorgabe }));
  }, javaGruende);

  // T8 — Abmelden raeumt das Fach, auch eine Kopie, die noch laeuft.
  await teilen(A.b64);
  await p.evaluate(() => { try { gsClearUserDataKeys(); } catch (_) {} });
  await p.waitForTimeout(500);
  R.t8 = { liegend: (await zustand())[0] };
  await k.java('LANGSAM\t1200\t' + A.b64);
  await p.waitForTimeout(150);
  await p.evaluate(() => { try { gsClearUserDataKeys(); } catch (_) {} });
  await p.waitForTimeout(2000);
  R.t8.kopie = await zustand();

  R.caches += (await p.evaluate(() => window.__geteiltCaches || 0).catch(() => 0));
  return R;
}

// ===========================================================================
// APP · die Foto-Ansicht (11.11.2026) — derselbe Weg in der Huelle und im Browser
// ===========================================================================
// Gemessen davor: Rezeptfotos oeffneten per window.open. In der Huelle macht
// `_gsHuelleNetz` daraus `location.href = adresse` — ein fremdes https-Foto
// verlaesst die App (ACTION_VIEW), ein blob:/data:-Foto ergibt „kein Ziel", und
// ein Foto vom EIGENEN Ursprung ersetzt die App durch das Bild. Und das
// Tagebuchfoto wurde gar nicht gerendert (`e.photo_url` statt `e.photo`).
//
// Eine EIGENE Seite im selben Kontext: navigiert der alte Stand die Seite weg,
// reisst das nicht die Kanal- und Teilen-Faelle mit.
const FOTO_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAEUlEQVR4nGPQqzXCihgGUgIAJFopcWysNWAAAAAASUVORK5CYII=';
async function fotoFaelle(ctx, adresse, SEED) {
  const p = await ctx.newPage();
  const out = { dokumente: 0, fehler: [] };
  p.on('pageerror', e => out.fehler.push(e.message.split('\n')[0]));
  // Dokument-Ladungen, nicht framenavigated: das feuert auch fuer pushState (v33.43).
  p.on('domcontentloaded', () => { out.dokumente++; });
  try {
    await p.addInitScript(SEED);
    await p.goto(adresse, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(3500);
    const start = out.dokumente;
    out.r = await p.evaluate(async (PNG) => {
      const warte = (ms) => new Promise(r => setTimeout(r, ms));
      document.documentElement.classList.remove('gs-preauth');
      window.gsRequire = () => true;
      const R = { quellen: {}, huelle: (typeof gsAndroidHuelle === 'function') ? gsAndroidHuelle() : null };
      // window.open zaehlen — UEBER dem, was die Seite daraus gemacht hat (in der
      // Huelle ist es schon der Ersatz aus _gsHuelleNetz); gerufen wird es NICHT
      // weiter, sonst navigierte der alte Stand diese Seite weg.
      let hinaus = 0; window.open = function () { hinaus++; return null; };
      const ansicht = () => document.getElementById('gs-foto-ansicht');
      const zu = async () => { const a = ansicht(); if (a) { try { gsDismissOverlay(a); } catch (_) { a.remove(); } } await warte(80); };
      const messen = async (vorschau) => {
        const e = { vorschau: !!vorschau };
        if (!vorschau) return e;
        const vorher = hinaus;
        vorschau.click();
        await warte(350);
        const a = ansicht();
        e.hinaus = hinaus - vorher;
        e.offen = !!a;
        const gross = a && a.querySelector('img');
        if (gross) { for (let i = 0; i < 40 && !(gross.complete && gross.naturalWidth); i++) await warte(50); }
        e.geladen = !!(gross && gross.naturalWidth > 0);
        e.gleich = !!(gross && gross.src === vorschau.src);
        // der ECHTE Rueckweg: history.back → popstate → gsZurueck
        if (a) { history.back(); await warte(500); e.zurueckZu = !ansicht(); }
        await zu();
        return e;
      };
      const blob = URL.createObjectURL(new Blob([Uint8Array.from(atob(PNG.split(',')[1]), c => c.charCodeAt(0))], { type: 'image/png' }));
      const QUELLEN = { 'https (eigener Ursprung)': location.origin + '/icons/icon-192.png', 'data:': PNG };
      const rz = recipesData[0];
      for (const name of Object.keys(QUELLEN)) {
        rz.photo_urls = [QUELLEN[name]];
        openRecipeDetail(rz.id);
        await warte(450);
        R.quellen[name] = await messen(document.querySelector('#recipe-detail-body img'));
        try { closeModal('modal-recipe-detail'); } catch (_) {}
        await warte(350);
      }
      // blob: — so sieht ein Foto aus dem Ausgangskorb aus, nachdem
      // gsResolvePhotosIn den Platzhalter ersetzt hat. Heute traegt kein
      // Vorschaubild mit Antippen eine solche Adresse (Rezept und Tagebuch
      // lassen nur http(s) und data:image zu); gemessen wird deshalb die
      // Ansicht an einem Bild mit genau dem onclick, den die zwei Stellen setzen.
      const korb = document.createElement('img');
      korb.setAttribute('onclick', 'gsFotoAnsicht(this.src)');
      korb.src = blob;
      document.body.appendChild(korb);
      R.quellen['blob: (wie aus dem Ausgangskorb)'] = await messen(korb);
      korb.remove();
      // Das Tagebuch: ein Cloud-Eintrag MIT Foto (der Spiegel, den gsTagebuchAlle liest).
      localStorage.setItem('gs_garden_diary_cache', JSON.stringify([{ id: 'pruef-foto', entry_type: 'photo', title: 'ZZFOTOZZ', text: '', species_lat: '', harvest_kg: null,
        photo_url: PNG, created_at: new Date().toISOString() }]));
      window.gsCloudTagebuchLaden = async () => null;
      localStorage.removeItem('gs_tb_filter'); localStorage.removeItem('gs_tb_search');
      openGartenTagebuch();
      await warte(500);
      const mc = document.getElementById('modal-content');
      R.tagebuchText = !!(mc && /ZZFOTOZZ/.test(mc.textContent));
      R.tagebuch = await messen(mc ? Array.from(mc.querySelectorAll('img')).find(i => i.getAttribute('src') === PNG) : null);
      try { closeModal('detail-modal'); } catch (_) {}
      R.hinaus = hinaus;
      R.ort = location.pathname + location.search;
      return R;
    }, FOTO_PNG);
    await p.waitForTimeout(400);
    out.neuGeladen = out.dokumente - start;
  } catch (e) { out.ausnahme = e.message.split('\n')[0]; }
  await p.close().catch(() => {});
  return out;
}

function fotoUrteil(f) {
  if (!f) return 'lief nicht';
  if (f.ausnahme) return 'Ausnahme: ' + f.ausnahme + (f.dokumente > 1 ? ' — die Seite wurde ' + (f.dokumente - 1) + '× neu geladen/wegnavigiert' : '');
  const k = [];
  const r = f.r || {};
  Object.keys(r.quellen || {}).forEach(n => {
    const e = r.quellen[n];
    if (!e.vorschau) { k.push(n + ': kein Vorschaubild'); return; }
    if (e.hinaus) k.push(n + ': ' + e.hinaus + '× window.open');
    if (!e.offen) k.push(n + ': keine Foto-Ansicht in der App');
    else if (!e.geladen || !e.gleich) k.push(n + ': die Ansicht zeigt das Foto nicht (geladen ' + e.geladen + ', dasselbe ' + e.gleich + ')');
    else if (!e.zurueckZu) k.push(n + ': Zurueck schliesst die Ansicht nicht');
  });
  if (Object.keys(r.quellen || {}).length !== 3) k.push('nur ' + Object.keys(r.quellen || {}).length + ' von 3 Quellen gemessen');
  if (!r.tagebuchText) k.push('Tagebuch: der Eintrag steht nicht da — der Fall misst nichts');
  else if (!r.tagebuch || !r.tagebuch.vorschau) k.push('Tagebuch: der Eintrag hat ein Foto, das Tagebuch zeigt keines');
  else if (r.tagebuch.hinaus || !r.tagebuch.offen || !r.tagebuch.geladen || !r.tagebuch.zurueckZu) k.push('Tagebuch: ' + JSON.stringify(r.tagebuch));
  if (f.neuGeladen) k.push('die Seite wurde ' + f.neuGeladen + '× neu geladen');
  if (f.fehler && f.fehler.length) k.push('JS-Fehler: ' + f.fehler[0]);
  return k.length ? k.join(' · ') : null;
}

async function browserFaelle(p, SEED) {
  const out = { dateien: {} };
  await p.evaluate(() => { document.documentElement.classList.remove('gs-preauth'); window.gsRequire = () => true; });
  for (const def of EXPORTE.filter(d => ['E2', 'E4', 'E5', 'E6'].indexOf(d.k) >= 0)) {
    if (def.vor) await p.evaluate(def.vor, def.vorArg ? def.vorArg(SEED) : null);
    try {
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.evaluate(def.aufruf)]);
      out.dateien[def.k] = { name: dl.suggestedFilename(), inhalt: fs.readFileSync(await dl.path()) };
    } catch (e) { out.dateien[def.k] = { fehler: e.message.split('\n')[0] }; }
  }
  // Der Garten-Scan-Druck im Browser: das iframe hat den Ursprung der App —
  // ein roher KI-Text liefe dort mit Zugriff auf den Speicher.
  await p.evaluate((a) => { window.__pwned = undefined; window._gsGardenScan = { analysis: a, plan_id: 'pruef' }; gsGardenScanExportPDF(); }, ANALYSE);
  await p.waitForTimeout(900);
  out.xss = await p.evaluate(() => {
    var f = document.querySelector('iframe[aria-hidden="true"]');
    var t = f && f.contentDocument ? f.contentDocument.body.textContent : null;
    // Der Schadcode schreibt `window.__pwned` — im iframe ist das das iframe.
    // Beide Fenster ansehen, sonst bliebe ein echter Lauf unbemerkt.
    var imRahmen = false; try { imRahmen = !!(f && f.contentWindow && f.contentWindow.__pwned === 1); } catch (_) {}
    return { pwned: window.__pwned === 1 || imRahmen, alsText: !!t && t.indexOf('<img src=x onerror') >= 0, iframe: !!f };
  });
  return out;
}

async function app() {
  const { s, port } = await server();
  const br = await chromium.launch();
  const errs = [];
  const SEED = require('./_seed.js');

  // EIN Aufbau, zweimal gefahren: mit der Kennung der Huelle und ohne. Ohne die
  // zweite Fahrt waere ein Zweig, der IMMER greift, ebenfalls gruen.
  async function fahrt(alsHuelle, kanal) {
    const ctx = await br.newContext({
      viewport: { width: 412, height: 915 },
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) '
        + 'Chrome/127.0.0.0 Mobile Safari/537.36' + (alsHuelle ? ' GreenScanApp/' + GS_VERSION.replace(/^v/, '') : ''),
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
    // v33.53: in der Huelle darf KEIN Download entstehen (Playwright fuehrte
    // einen Anker-Download zu Ende, den eine WebView still verschluckt) — und
    // im Browser keine einzige Anfrage an den Kanal.
    const downloads = []; p.on('download', d => downloads.push(d));
    const huelleAnfragen = []; p.on('request', rq => { if (rq.url().indexOf('/__huelle/') >= 0) huelleAnfragen.push(rq.url()); });
    if (alsHuelle && kanal) await huelleRouten(ctx, kanal);
    else {
      // Auch der Browser-Lauf kappt alles ausser dem eigenen Pruefserver. Der
      // GitHub-Runner HAT Netz, diese Umgebung nicht: in CI holte die App das
      // Wetter, legte daraus Messwerte an, und der Messwerte-Export war im
      // Browser 4675 B gross, in der (gekappten) Huelle 1908 B — K9 rot in CI,
      // gruen hier. Ein Pruefstand, der das Netz nicht kappt, misst auf zwei
      // Maschinen zwei verschiedene Apps.
      const eigen = 'http://127.0.0.1:' + port + '/';
      await ctx.route('**/*', (r) => (r.request().url().startsWith(eigen) ? r.continue() : r.abort()));
    }
    await p.clock.setFixedTime(UHR);
    // Die Registrierung wird GEZAEHLT statt ausgefuehrt — ein echter Worker
    // wuerde den zweiten Lauf beeinflussen.
    await p.addInitScript(() => {
      // Die Registrierung wird GEZAEHLT statt ausgefuehrt. Der Ersatz muss sich
      // aber verhalten wie ein echter Browser: dort loest `ready` auf, SOBALD
      // ein Worker registriert ist. Ein Ersatz, dessen `ready` nie zurueckkommt,
      // misst den Ersatz und nicht die App — genau das war der erste Anlauf.
      window.__swRufe = 0;
      var _fertig, _bereit = new Promise(function (f) { _fertig = f; });
      var _reg = { pushManager: { getSubscription: function () { return Promise.resolve(null); },
                                 subscribe: function () { return Promise.resolve(null); } },
                   addEventListener: function () {}, waiting: null, installing: null };
      try {
        Object.defineProperty(navigator, 'serviceWorker', {
          configurable: true,
          value: { register: function () { window.__swRufe++; _fertig(_reg); return Promise.resolve(_reg); },
                   addEventListener: function () {}, ready: _bereit, controller: null },
        });
      } catch (_) {}
    });
    // v33.56: wie oft fasst die Seite den Cache des Teilen-Ziels an? Im Browser
    // gehoert er dazu (PWA), in der Huelle gibt es ihn nicht — dort ist das
    // Fach die Ablage, und ein Griff in den Cache waere ein zweiter Weg.
    await p.addInitScript(() => {
      window.__geteiltCaches = 0;
      try {
        ['has', 'open', 'delete'].forEach(function (n) {
          var org = caches[n].bind(caches);
          caches[n] = function (x) { if (x === 'gs-geteilt') window.__geteiltCaches++; return org.apply(null, arguments); };
        });
      } catch (_) {}
    });
    await p.addInitScript(SEED);
    await p.goto((alsHuelle && kanal) ? 'https://green-scan.ch/?source=app' : 'http://127.0.0.1:' + port + '/?source=app', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(4000);
    const r = await p.evaluate(() => {
      document.documentElement.classList.remove('gs-preauth');
      window.gsRequire = () => true;
      var out = {};
      out.huelle = (typeof gsAndroidHuelle === 'function') ? gsAndroidHuelle() : 'FUNKTION FEHLT';
      out.alsApp = (typeof gsLaeuftAlsApp === 'function') ? gsLaeuftAlsApp() : null;
      // sw: noch einmal ausdruecklich rufen, damit der Fall nicht davon
      // abhaengt, ob der Start es schon getan hat.
      window.__swRufe = 0;
      try { gsRegisterServiceWorker(); } catch (e) { out.swFehler = e.message; }
      out.swRufe = window.__swRufe;
      try { out.push = gsPushSupportStatus(); } catch (e) { out.push = { fehler: e.message }; }
      try { out.karteHtml = _gsHuelleHtml(); } catch (e) { out.karteHtml = 'FEHLER ' + e.message; }
      out.anders = (window.GS_HUELLE_ANDERS || []).map(function (a) { return a.schl; });
      out.geteiltCaches = window.__geteiltCaches || 0;
      out.titel = (window.GS_HUELLE_ANDERS || []).map(function (a) { return a.titel; });
      // 'sw' zweite Haelfte: _gsSwReady darf NIE haengen. Gemessen mit einem
      // Wettrennen gegen eine Frist — ein `await`, das nicht zurueckkommt,
      // sieht sonst aus wie ein Fall, der noch laeuft.
      out.readyVersprechen = (function () {
        var frist = new Promise(function (f) { setTimeout(function () { f('HAENGT'); }, 2500); });
        return Promise.race([_gsSwReady().then(function (r) { return r === null ? 'null' : 'reg'; },
                                               function () { return 'abgelehnt'; }), frist]);
      })();
      // 'zahlung': kein zweites Fenster in der Huelle.
      out.fenster = (function () {
        var gerufen = 0, alt = window.open;
        window.open = function () { gerufen++; return null; };
        var r = null;
        try { r = _gsCheckoutFenster('t', 520, 760); } catch (e) { r = 'FEHLER ' + e.message; }
        window.open = alt;
        return { gerufen: gerufen, rueck: (r === null ? 'null' : typeof r) };
      })();
      // Und das GERENDERTE Dokument, nicht das Objekt: steht die Karte wirklich da?
      try {
        if (typeof switchTab === 'function') switchTab('settings');
        if (typeof loadPrefs === 'function') loadPrefs();
      } catch (_) {}
      var el = document.getElementById('about-huelle');
      out.karteImDokument = el ? el.textContent.trim() : null;
      return Promise.resolve(out.readyVersprechen).then(function (v) {
        out.ready = v; delete out.readyVersprechen; return out;
      });
    });
    try { r.kanal = (alsHuelle && kanal) ? await kanalFaelle(p, kanal, SEED, downloads) : (alsHuelle ? null : await browserFaelle(p, SEED)); }
    catch (e) { r.kanalFehler = e.message.split('\n')[0]; }
    if (alsHuelle && kanal) {
      try { r.teilen = await teilenFaelle(p, kanal); }
      catch (e) { r.teilenFehler = e.message.split('\n')[0]; }
    }
    r.downloads = downloads.length; r.huelleAnfragen = huelleAnfragen.length;
    try { r.foto = await fotoFaelle(ctx, (alsHuelle && kanal) ? 'https://green-scan.ch/?source=app' : 'http://127.0.0.1:' + port + '/?source=app', SEED); }
    catch (e) { r.foto = { ausnahme: e.message.split('\n')[0] }; }
    await ctx.close();
    return r;
  }

  const kanal = kanalStarten();
  let h;
  try { h = await fahrt(true, kanal); } finally { if (kanal) kanal.ende(); }
  const b = await fahrt(false, null);
  await br.close();
  s.close();

  F.push({
    name: 'A1 · gsAndroidHuelle erkennt die Kennung — und im Browser ist sie null',
    r: (h.huelle === GS_VERSION.replace(/^v/, '') && b.huelle === null)
      ? { ok: true, info: 'Huelle: ' + h.huelle + ' · Browser: null' }
      : { ok: false, warum: 'Huelle: ' + JSON.stringify(h.huelle) + ' (erwartet ' + GS_VERSION.replace(/^v/, '') + ') · Browser: ' + JSON.stringify(b.huelle) },
  });
  F.push({
    name: 'A2 · gsLaeuftAlsApp ist in der Huelle wahr (EIN Praedikat, nicht zwei)',
    r: (h.alsApp === true && b.alsApp === false)
      ? { ok: true, info: 'Huelle true · Browser false' }
      : { ok: false, warum: 'Huelle ' + h.alsApp + ' · Browser ' + b.alsApp },
  });
  F.push({
    name: "A3 · GS_HUELLE_ANDERS 'sw': in der Huelle wird KEIN Service Worker registriert — im Browser schon",
    r: (h.swRufe === 0 && b.swRufe === 1)
      ? { ok: true, info: 'Huelle 0 Registrierungen · Browser 1' }
      : { ok: false, warum: 'Huelle ' + h.swRufe + ' · Browser ' + b.swRufe + ' (erwartet 0 / 1)' + (h.swFehler ? ' · ' + h.swFehler : '') },
  });
  F.push({
    name: "A4 · GS_HUELLE_ANDERS 'push': der Schalter sagt WARUM — statt in ein nie zurueckkommendes ready zu laufen",
    r: (h.push && h.push.ok === false && h.push.reason === 'huelle' && /Browser/.test(h.push.message || '')
        && b.push && b.push.reason !== 'huelle')
      ? { ok: true, info: 'Huelle: reason=huelle mit Satz · Browser: ' + (b.push.ok ? 'ok' : b.push.reason) }
      : { ok: false, warum: 'Huelle ' + JSON.stringify(h.push) + ' · Browser ' + JSON.stringify(b.push && b.push.reason) },
  });
  // Die LISTE ist die Pruefung: jeder Eintrag muss auf dem Bildschirm stehen —
  // nicht drei fest verdrahtete Woerter, sonst waechst der Fall nicht mit.
  const fehltAufDemSchirm = (h.titel || []).filter(t => String(h.karteImDokument || '').indexOf(t) < 0);
  F.push({
    name: "A5 · GS_HUELLE_ANDERS: JEDER Eintrag steht im DOKUMENT — im Browser ist die Karte leer",
    r: (h.karteImDokument && (h.titel || []).length >= 3 && !fehltAufDemSchirm.length
        && /Android-App/.test(h.karteImDokument) && (b.karteHtml === '') && !b.karteImDokument)
      ? { ok: true, info: (h.anders || []).length + ' Punkte (' + (h.anders || []).join(', ') + '), '
          + h.karteImDokument.length + ' Zeichen im Dokument · Browser leer' }
      : { ok: false, warum: fehltAufDemSchirm.length
          ? 'nicht auf dem Bildschirm: ' + fehltAufDemSchirm.join(' · ')
          : ('Huelle im Dokument: ' + JSON.stringify(String(h.karteImDokument).slice(0, 90))
             + ' · Browser: ' + JSON.stringify(String(b.karteImDokument || b.karteHtml).slice(0, 40))) },
  });
  // ---------------------------------------------------------------- v33.53
  // A6 — die Gegenrichtung zuerst: im Browser schweigt der Kanal, und dieselben
  // Funktionen laden herunter. Ohne sie waere ein Zweig, der IMMER den Kanal
  // nimmt, ebenfalls gruen.
  const bDl = (b.kanal && b.kanal.dateien) || {};
  const bDlOk = ['E2', 'E4', 'E5', 'E6'].filter(x => bDl[x] && bDl[x].inhalt);
  F.push({
    name: 'A6 · Im Browser schweigt der Kanal (0 Anfragen an /__huelle/) — und dieselben Exporte laden herunter',
    r: (b.huelleAnfragen === 0 && bDlOk.length === 4)
      ? { ok: true, info: '0 Anfragen · ' + bDlOk.length + ' Downloads (GPX, drei CSV)' }
      : { ok: false, warum: b.huelleAnfragen + ' Anfragen an den Kanal · Downloads: ' + JSON.stringify(Object.keys(bDl).map(x => x + ':' + (bDl[x].fehler || 'ok'))) + (b.kanalFehler ? ' · ' + b.kanalFehler : '') },
  });
  const K = h.kanal;
  const kanalOffen = (n) => F.push({ name: n, r: KANAL_KLASSEN ? { ok: false, warum: 'der Kanal-Teil lief nicht: ' + (h.kanalFehler || 'ohne Ergebnis') }
                                                               : { offen: true, warum: 'kein Java — der Kanal wurde NICHT gefahren' } });
  if (!K) {
    EXPORTE.forEach(d => kanalOffen(d.k + ' · ' + d.name + ' — kommt ueber den Kanal an'));
    ['K1 · Abbrechen', 'K2 · Fehler', 'K3 · Viele Teile', 'K4 · Grenzen', 'K5 · Verschwundene Datei', 'K6 · window.print', 'K7 · Saetze', 'K8 · 0 Downloads', 'K9 · Byte-gleich', 'K10 · KI-Text im Browser-Druck'].forEach(kanalOffen);
  } else {
    K.exporte.forEach(f => F.push({ name: f.def.k + ' · ' + f.def.name + ' — kommt ueber den Kanal an', r: fallUrteil(f) }));
    const nichtGesp = (l) => (l || []).some(t => /Nicht gespeichert/.test(t));
    F.push({
      name: 'K1 · Wer den Dialog schliesst, liest „Nicht gespeichert" — nie „exportiert"',
      r: (K.abbruch.datei && K.abbruch.rueck === true && nichtGesp(K.abbruch.nachher) && !K.abbruch.nachher.some(t => /Tagebuch exportiert/.test(t)))
        ? { ok: true, info: K.abbruch.nachher.join(' | ') }
        : { ok: false, warum: JSON.stringify(K.abbruch) },
    });
    F.push({
      name: 'K2 · Scheitert das Schreiben, sagt die App es — keine Erfolgsmeldung',
      r: (K.fehler.datei && K.fehler.rueck === true && nichtGesp(K.fehler.nachher) && !K.fehler.nachher.some(t => /Export erstellt/.test(t)))
        ? { ok: true, info: K.fehler.nachher.join(' | ') }
        : { ok: false, warum: JSON.stringify(K.fehler) },
    });
    const vielSchlecht = K.viel.filter(v => !v.ok || v.teile !== v.erwartet || v.state !== 'gespeichert');
    F.push({
      name: 'K3 · Viele Teile: 1 Byte, genau ein Teil, ein Teil + 1, jeder Byte-Wert, 5 MB — byte-gleich in der Datei',
      r: vielSchlecht.length ? { ok: false, warum: JSON.stringify(vielSchlecht) }
                             : { ok: true, info: K.viel.map(v => v.n + ' B/' + v.teile + 'T').join(', ') },
    });
    const g = [];
    if (!(K.zuGross && K.zuGross.state === 'abgelehnt' && K.zuGross.grund === 'zu_gross' && K.zuGrossAnfragen === 0)) g.push('33 MB: ' + JSON.stringify(K.zuGross) + ' / ' + K.zuGrossAnfragen + ' Anfragen');
    if (!(K.druckZuGross && K.druckZuGross.state === 'abgelehnt' && K.druckZuGross.grund === 'zu_gross')) g.push('Druck > 8 MB: ' + JSON.stringify(K.druckZuGross));
    if (!(K.ohneMarke && K.ohneMarke.state === 'abgelehnt' && K.ohneMarke.grund === 'keine_huelle' && JSON.stringify(K.ohneMarkeAnfragen) === '["start"]')) g.push('Web-Rueckfall (HTML): ' + JSON.stringify(K.ohneMarke) + ' nach ' + JSON.stringify(K.ohneMarkeAnfragen));
    if (!(K.jsonOhneMarke && K.jsonOhneMarke.state === 'abgelehnt' && K.jsonOhneMarke.grund === 'keine_huelle' && JSON.stringify(K.jsonOhneMarkeAnfragen) === '["start"]')) g.push('JSON ohne Marke: ' + JSON.stringify(K.jsonOhneMarke) + ' nach ' + JSON.stringify(K.jsonOhneMarkeAnfragen));
    if (!(K.zweiter && K.zweiter.state === 'abgelehnt' && K.zweiter.grund === 'laeuft' && K.ersterDanach === 'gespeichert')) g.push('zwei zugleich: ' + JSON.stringify(K.zweiter) + ' / erster ' + K.ersterDanach);
    F.push({
      name: 'K4 · Grenzen: zu gross, Druck zu gross, eine Antwort ohne Marke (HTML-Rueckfall und JSON), zwei zugleich',
      r: g.length ? { ok: false, warum: g.join(' · ') } : { ok: true, info: 'alle fuenf abgelehnt mit Grund — ohne Marke ging kein einziger Teil hinaus' },
    });
    F.push({
      name: 'K5 · Eine verschwundene Datei: kein Kanal, ein Satz',
      r: (K.verschwunden.anfragen === 0 && K.verschwunden.meldungen.some(t => /nicht mehr da/.test(t)))
        ? { ok: true, info: K.verschwunden.meldungen.join(' | ') } : { ok: false, warum: JSON.stringify(K.verschwunden) },
    });
    F.push({
      name: "K6 · window.print() in der App: ein Satz statt Stille, kein Kanal (GS_HUELLE_ANDERS 'drucken')",
      r: (K.print.anfragen === 0 && K.print.meldungen.some(t => /Drucken/.test(t)))
        ? { ok: true, info: K.print.meldungen.join(' | ') } : { ok: false, warum: JSON.stringify(K.print) },
    });
    const schlechtG = K.gruende.filter(([c, t]) => !t || t.length < 15 || new RegExp('\\b' + c + '\\b').test(t) || /_/.test(t) || !/[.!]$/.test(t));
    F.push({
      name: 'K7 · Jeder Grund aus Export.java und der Seite wird ein ganzer Satz — kein roher Code auf dem Bildschirm',
      r: schlechtG.length ? { ok: false, warum: schlechtG.map(x => x[0] + ' → ' + JSON.stringify(x[1])).join(' · ') }
                          : { ok: true, info: K.gruende.length + ' Gruende' },
    });
    F.push({
      name: 'K8 · In der Huelle entsteht ueber den GANZEN Lauf kein einziger Download',
      r: K.downloads === 0 ? { ok: true, info: '0 Downloads bei ' + K.exporte.length + ' Exporten' }
                           : { ok: false, warum: K.downloads + ' Downloads — eine Stelle geht am Kanal vorbei' },
    });
    const vergl = ['E2', 'E4', 'E5', 'E6'].map(x => {
      const sh = K.exporte.find(f => f.def.k === x), br = bDl[x];
      if (!sh || !sh.datei || !br || !br.inhalt) return x + ': fehlt';
      if (sh.datei.name !== br.name) return x + ': Name ' + sh.datei.name + ' vs ' + br.name;
      return Buffer.compare(sh.datei.inhalt, br.inhalt) === 0 ? null : x + ': Inhalt verschieden (' + sh.datei.inhalt.length + ' vs ' + br.inhalt.length + ' B)';
    }).filter(Boolean);
    F.push({
      name: 'K9 · Dieselbe App: was in der Huelle ankommt, ist byte-gleich mit dem Download im Browser',
      r: vergl.length ? { ok: false, warum: vergl.join(' · ') } : { ok: true, info: 'GPX und drei CSV, Name und Inhalt gleich' },
    });
    const x = (b.kanal && b.kanal.xss) || {};
    F.push({
      name: 'K10 · Der Garten-Scan-Druck im Browser: KI-Text steht als TEXT da und laeuft nicht',
      r: (x.iframe && x.alsText && !x.pwned) ? { ok: true, info: 'window.__pwned unberuehrt, der Text sichtbar' }
                                              : { ok: false, warum: JSON.stringify(x) },
    });
  }
  // ---------------------------------------------------------------- v33.56
  // T — ein geteiltes Foto in der Huelle, gegen das echte Geteilt.Fach.
  const T = h.teilen;
  const TN = [
    'T0 · Nichts geteilt: der Start fragt das Fach (X-GS-Huelle: geteilt) — und sagt nichts',
    'T1 · Kaltstart: ein Foto, das VOR der Seite ankam, steht als Vorschau da; „Bestimmen" gibt GENAU diese Bytes weiter und quittiert mit der Nummer',
    'T2 · Eine langsame Kopie: die Seite fragt in Versuchen nach, bis das Foto da ist — und der Anstoss danach macht keine zweite Vorschau',
    'T3 · Schliesst die APP die Vorschau, kommt sie wieder; „Verwerfen" leert das Fach',
    'T4 · Ein neueres Foto waehrend eines Scans: das Ende des ersten Scans raeumt es nicht mit ab',
    'T5 · Laeuft die Frist ab, waehrend die Vorschau steht: ein Satz statt eines stillen Verschwindens',
    'T6 · Jeder Grund aus dem Fach wird ein Satz (leer, HEIC, Quelle, kein Bild, 200 Megapixel) — das Fach ist danach leer',
    'T7 · Jeder Grund, den Geteilt.java kennt, hat einen eigenen ganzen Satz',
    'T8 · Abmelden leert das Fach — auch eine Kopie, die noch laeuft, legt danach nichts mehr ab',
    "T9 · In der Huelle fasst die Seite den Cache des Teilen-Ziels nie an — im Browser schon (die PWA-Haelfte)",
    'T10 · Waehrend ein geteiltes Foto bestimmt wird, bietet ein weiterer Anstoss es nicht noch einmal an',
    'T11 · Antwortet der Kanal nicht wie die Huelle: nach einem Anstoss ein Satz, beim Start ohne Anstoss Stille',
    'T12 · Gibt die Seite das Nachfragen auf, sagt sie es — und raeumt nichts (eine laufende Kopie bleibt)',
    'T13 · Ein zweites Teilen waehrend „kommt" beginnt die Versuche von vorn',
  ];
  if (!T) {
    TN.forEach(n => F.push({ name: n, r: KANAL_KLASSEN ? { ok: false, warum: 'die Teilen-Faelle liefen nicht: ' + (h.teilenFehler || 'ohne Ergebnis') }
                                                       : { offen: true, warum: 'kein Java — das Fach wurde NICHT gefahren' } }));
  } else {
    const keinSatz = (l) => !(l || []).some(t => /Foto|geteilt|teilen/i.test(t));
    F.push({ name: TN[0], r: (T.t0.holen >= 1 && JSON.stringify(T.t0.marken) === '["geteilt"]' && T.t0.s.vorschau === 0 && keinSatz(T.t0.s.meldungen))
      ? { ok: true, info: T.t0.holen + '× holen, Marke geteilt, keine Vorschau, kein Satz' } : { ok: false, warum: JSON.stringify(T.t0) } });
    const t1 = T.t1;
    F.push({ name: TN[1], r: (t1.teilen === 'bereit' && t1.frueherAnstoss === 'ok' && t1.vorschau && t1.s.bild && JSON.stringify(t1.best.scans) === JSON.stringify([t1.sha])
        && t1.nachher[0] === 'leer' && t1.quitt.indexOf('n=' + t1.nummer) >= 0)
      ? { ok: true, info: 'Anstoss vor der Seite ohne Fehler · Vorschau mit Bild · SHA-256 gleich · quittieren?n=' + t1.nummer + ' → leer' }
      : { ok: false, warum: JSON.stringify(t1).slice(0, 400) } });
    const t2 = T.t2;
    F.push({ name: TN[2], r: (t2.start === 'gestartet' && t2.vorschau && t2.holen >= 3 && t2.s.vorschau === 1 && t2.neu === 1 && t2.nachher[0] === 'leer')
      ? { ok: true, info: t2.holen + '× holen, bis die Kopie (2,5 s) fertig war · die Vorschau entstand 1× (auch nach dem Anstoss) · verworfen → leer' }
      : { ok: false, warum: JSON.stringify(t2).slice(0, 300) } });
    const t3 = T.t3;
    F.push({ name: TN[3], r: (t3.vorher && t3.wieder === 1 && t3.zustand === 'bereit' && t3.nachher === 'leer' && t3.quitt.indexOf('n=' + t3.n) >= 0)
      ? { ok: true, info: 'nach switchTab wieder da, Fach bereit · Verwerfen → quittieren?n=' + t3.n + ' → leer' } : { ok: false, warum: JSON.stringify(t3) } });
    const t4 = T.t4;
    F.push({ name: TN[4], r: (t4.vorschauB && t4.nachA[0] === 'bereit' && t4.nachA[1] === t4.nB && t4.offen === 1
        && JSON.stringify(t4.b.scans) === JSON.stringify([t4.shaA, t4.shaB]) && t4.nachB[0] === 'leer')
      ? { ok: true, info: 'Scan A fertig → Fach bleibt bei Foto ' + t4.nB + ' · danach B bestimmt (andere Bytes) → leer' } : { ok: false, warum: JSON.stringify(t4).slice(0, 400) } });
    const t5 = T.t5;
    F.push({ name: TN[5], r: (t5.vorher && t5.s.vorschau === 0 && t5.s.meldungen.some(t => /nicht mehr da/.test(t)) && t5.nachher === 'leer')
      ? { ok: true, info: t5.s.meldungen.filter(t => /nicht mehr da/.test(t))[0] } : { ok: false, warum: JSON.stringify(t5) } });
    const t6schlecht = T.t6.filter(x => !x.satz || x.vorschau !== 0 || x.nachher !== 'leer');
    F.push({ name: TN[6], r: t6schlecht.length ? { ok: false, warum: JSON.stringify(t6schlecht).slice(0, 400) }
                                               : { ok: true, info: T.t6.map(x => x.g).join(', ') + ' — je ein Satz, je leer' } });
    const t7schlecht = T.t7.filter(x => !x.t || x.t.length < 25 || !/[.!]$/.test(x.t) || /_/.test(x.t) || !x.eigen);
    F.push({ name: TN[7], r: (T.t7.length >= 8 && !t7schlecht.length) ? { ok: true, info: T.t7.length + ' Gruende: ' + T.t7.map(x => x.g).join(', ') }
                                                                       : { ok: false, warum: JSON.stringify(t7schlecht.length ? t7schlecht : T.t7).slice(0, 300) } });
    F.push({ name: TN[8], r: (T.t8.liegend === 'leer' && T.t8.kopie[0] === 'leer' && T.t8.kopie[2] === '0')
      ? { ok: true, info: 'liegendes Foto → leer · laufende Kopie → leer, laufend 0' } : { ok: false, warum: JSON.stringify(T.t8) } });
    const t10 = T.t10;
    F.push({ name: TN[10], r: (t10.best.scans && t10.best.scans.length === 1 && t10.neu === 0 && t10.s.vorschau === 0 && t10.zustand === 'bereit' && t10.nachher === 'leer')
      ? { ok: true, info: 'Foto bleibt waehrend des Scans im Fach (bereit), ein Anstoss baut 0 Vorschauen · Ergebnis → leer' } : { ok: false, warum: JSON.stringify(t10).slice(0, 300) } });
    const t11 = T.t11;
    F.push({ name: TN[11], r: (t11.html.vorschau === 0 && t11.html.meldungen.some(t => /nicht angekommen/.test(t)) && t11.start.vorschau === 0 && keinSatz(t11.start.meldungen))
      ? { ok: true, info: 'HTML nach Anstoss: „' + t11.html.meldungen.filter(t => /nicht angekommen/.test(t))[0] + '" · JSON ohne Marke beim Start: still' } : { ok: false, warum: JSON.stringify(t11).slice(0, 300) } });
    const t12 = T.t12, t13 = T.t13;
    // Der Deckel der Seite: 2 × 60 000 / 500 = 240 Versuche (im Fall verkleinert: 2 × 600 / 5).
    // „Raeumt nichts" heisst: weder leer noch eine neue Nummer — quittieren ohne
    // Nummer machte beides (nummer++, leer), die laufende Kopie legte danach nichts ab.
    F.push({ name: TN[12], r: (t12.s.meldungen.some(t => /nicht angekommen/.test(t)) && t12.zustand[0] === 'kommt' && t12.zustand[2] === '1'
        && t12.quitt.length === 0 && t12.holen >= t12.budget && t12.s.vorschau === 0)
      ? { ok: true, info: t12.holen + '× holen (Deckel ' + t12.budget + '), dann der Satz · Fach weiter „kommt" (Nummer ' + t12.zustand[1] + '), 1 Kopie laeuft · 0× quittieren' } : { ok: false, warum: JSON.stringify(t12).slice(0, 300) } });
    F.push({ name: TN[13], r: (typeof t13.vorher === 'number' && t13.vorher >= Math.round(t13.budget * 0.6) && t13.holen >= t13.vorher + t13.budget && t13.s.meldungen.some(t => /nicht angekommen/.test(t)) && t13.los === '0')
      ? { ok: true, info: 'nach ' + t13.vorher + ' Versuchen ein zweites Teilen → ' + t13.holen + ' Versuche bis zum Satz (≥ ' + (t13.vorher + t13.budget) + ')' } : { ok: false, warum: JSON.stringify(t13).slice(0, 300) } });
    F.push({ name: TN[9], r: (T.caches === 0 && b.geteiltCaches > 0)
      ? { ok: true, info: 'Huelle 0× · Browser ' + b.geteiltCaches + '×' } : { ok: false, warum: 'Huelle ' + T.caches + '× · Browser ' + b.geteiltCaches + '×' } });
  }
  // ---------------------------------------------------------------- 11.11.2026
  // A9 — die Foto-Ansicht: EIN Weg fuer PWA und Huelle. Beide Fahrten muessen
  // dasselbe ergeben; ohne die Browser-Fahrt waere ein Zweig, der nur in der
  // Huelle greift, ebenfalls gruen.
  const fh = fotoUrteil(h.foto), fb = fotoUrteil(b.foto);
  F.push({
    name: 'A9 · Ein Foto oeffnet IN der App — Rezept (https · data:), Tagebuch und ein blob: aus dem Ausgangskorb, in der Huelle wie im Browser: 0× window.open, kein Neuladen, Zurueck schliesst',
    r: (!fh && !fb && h.foto.r.huelle && !b.foto.r.huelle)
      ? { ok: true, info: 'Huelle ' + h.foto.r.huelle + ' und Browser: je 2 Rezeptfotos, 1 blob: und 1 Tagebuchfoto in der Ansicht geladen, ' + (h.foto.r.hinaus + b.foto.r.hinaus) + '× window.open, 0× neu geladen' }
      : { ok: false, warum: [fh ? 'Huelle — ' + fh : '', fb ? 'Browser — ' + fb : '',
          (!fh && !fb) ? 'die Fahrten sind nicht Huelle/Browser: ' + JSON.stringify([h.foto.r.huelle, b.foto.r.huelle]) : ''].filter(Boolean).join(' ║ ') },
  });
  F.push({
    name: "A8 · _gsSwReady haengt nicht: in der Huelle null, im Browser eine Antwort",
    r: (h.ready === 'null' && b.ready !== 'HAENGT')
      ? { ok: true, info: 'Huelle: null (sofort) · Browser: ' + b.ready }
      : { ok: false, warum: 'Huelle ' + h.ready + ' · Browser ' + b.ready + (h.ready === 'HAENGT' ? ' — genau der Fall, der den Test-Push fuer immer auf „Sende …" stehen liess' : '') },
  });
  F.push({
    name: "A7 · GS_HUELLE_ANDERS 'zahlung': in der Huelle wird KEIN zweites Fenster geoeffnet — im Browser schon",
    r: (h.fenster && h.fenster.gerufen === 0 && h.fenster.rueck === 'null'
        && b.fenster && b.fenster.gerufen === 1)
      ? { ok: true, info: 'Huelle 0 window.open · Browser 1' }
      : { ok: false, warum: 'Huelle ' + JSON.stringify(h.fenster) + ' · Browser ' + JSON.stringify(b.fenster) },
  });
  return errs;
}

// ===========================================================================
(async () => {
  console.log('\n=== apk_check — ist die Android-App dieselbe App?');
  rechnung();
  rechnungExport();
  rechnungGeteilt();
  rechnungRechte();
  paket();
  rand();
  let errs = [];
  try { errs = await app(); }
  catch (e) { F.push({ name: 'A · App-Haelfte', r: { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] } }); }

  for (const f of F) {
    if (f.r && f.r.ok) console.log('  ok   ' + f.name + (f.r.info ? '   [' + f.r.info + ']' : ''));
    else if (f.r && f.r.offen) { offen++; console.log('  ??   ' + f.name + '\n         → nicht pruefbar: ' + f.r.warum); }
    else { kaputt++; console.log('  !!   ' + f.name + '\n         → ' + ((f.r && f.r.warum) || 'unbekannt')); }
  }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}

  console.log('  ---');
  console.log('  Faelle geprueft: ' + F.length + ' · davon kaputt: ' + kaputt + (offen ? ' · nicht pruefbar: ' + offen : ''));
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  console.log('  GRENZE: hier laeuft kein Android. Geprueft sind der BAU, die RECHNUNG und die');
  console.log('  ENTSCHEIDUNG der App — nicht, wie sich ein Telefon verhaelt.');
  process.exitCode = (kaputt || errs.length) ? 1 : (offen ? 2 : 0);
})();
