// _saat.js — hält die Beispieldaten aus _seed.js über alle Fälle EINER Seite. Ein `_` vorn heisst: Helfer, kein Prüfstand.
// Läuft IN der Seite (p.evaluate), nach dem Laden der App; ab da steht window.__saat bereit.
// Anlass (brett 27f30859): Ein Fall, der abmeldet, räumt sie (gsClearUserDataKeys), wie es sein soll. Danach liefen in scan_check 51 von 171 Fällen der Hauptliste
// und 43 von 47 Fällen des SL-Blocks, in sensor_check 35 von 99, ohne Pflanzen, Gärten und Geräte und massen etwas anderes, als ihr Name sagt — ohne dass etwas rot war.
module.exports = function () {
  const zahl = (k) => { try { return (JSON.parse(localStorage.getItem(k) || '[]') || []).length; } catch (_) { return 0; } };
  const saat = window.__saat = { stand: {}, runden: 0 }, LISTEN = ['ps_myplants', 'gs_gardens', 'gs_plantings', 'gs_geraete', 'gs_geraete_regeln', 'gs_messwerte'];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^gs_(?:sb_|last_active_uid)/.test(k)) saat.stand[k] = localStorage.getItem(k); }
  const leer = LISTEN.filter((k) => !zahl(k)); if (leer.length) throw new Error('_saat.js: Schon beim Start fehlen Beispieldaten (' + leer.join(', ') + ')');
  saat.fehlt = () => LISTEN.some((k) => !zahl(k));   // jede der sechs Listen aus _seed.js muss da sein
  // nur wenn eine Liste LEER ist: Ein Fall, der sie für sich ändert und zurückstellt, bleibt unberührt. true heisst: Es war nötig
  saat.zurueck = () => {
    if (!saat.fehlt()) return false;
    for (const [k, v] of Object.entries(saat.stand)) {
      if (GS_LISTEN_EINGANG[k]) _gsListeEinspielen(k, JSON.parse(v)); else if (localStorage.getItem(k) === null || (LISTEN.indexOf(k) >= 0 && !zahl(k))) localStorage.setItem(k, v);   // auch eine geleerte: Kommt nach dem Abmelden noch die Antwort eines Zeitgebers (gsGeraeteCloudAbgleich, 8 s nach dem Start), schreibt die App „gs_geraete: []“
    }
    saat.runden++;
    return true;
  };
};
