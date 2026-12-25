/* GreenScan · Atelier · Kern
 *
 * Die Buehne, auf der alle Szenen spielen (docs/ATELIER.md): Kamera und Gesten, Teile als echte Knoepfe, das Blatt unten,
 * Massstab-Leiste, Hineingehen und Zurueck als ein durchgehender Zoom, Reisen, „Finde das Teil", Qualitaetsregelung,
 * Rueckfall ohne WebGL, Pruefhaken.
 *
 * Oeffentlich (die App ruft nur das):
 *   GSAtelier.oeffnen({ szene, sprache, basis, regler, ruhig, speicher: { lies, schreib }, amEnde, ereignis }) → Promise<{ ok, szene, grund? }>
 *   GSAtelier.schliessen() · GSAtelier.zurueck() → true/false · GSAtelier.stufen() · GSAtelier.offen
 * Fuer Szenen:  GSAtelier.szene(def) · GSAtelier.texte({ schluessel: { de, fr, it, en, es } }) · GSAtelier.reise(def) · GSAtelier.H
 * Fuer den Pruefstand:  GSAtelier._pruef() · GSAtelier._still(t)
 *
 * Drei Regeln, an denen alles haengt:
 *   1. Je Bild wird nichts angelegt. Alle Vektoren unten sind einmal gebaut.
 *   2. Was `oeffnen` anlegt, traegt es in eine Liste ein (Zuhoerer, Zeitgeber, Elemente) — `schliessen` geht die Listen durch.
 *   3. Text kommt nur ueber textContent auf den Bildschirm.
 */
(function () {
  'use strict';
  if (window.GSAtelier && window.GSAtelier.oeffnen) return;            // kam die Datei zweimal an (langsames Netz, zweiter Versuch), gilt die erste
  var A = window.GSAtelier = window.GSAtelier || {};
  var SZ = A._szenen = A._szenen || {};           // angemeldete Szenen
  var TX = A._texte = A._texte || {};             // alle Texte
  var RS = A._reisen = A._reisen || [];           // angemeldete Reisen
  var SPRACHEN = ['de', 'fr', 'it', 'en', 'es'];
  var Z = null;                                   // die offene Sitzung (null = geschlossen)
  var NR = 0;                                     // Sitzungsnummer: was nach einem await ankommt, fragt sie ab
  var THREE = null;
  var FEHLT = {};                                 // Szenendateien, die da sind, aber keine Szene anmelden: nicht bei jedem Tipp neu fragen

  A.offen = false;
  A.szene = function (def) { if (def && def.id) { SZ[def.id] = def; delete FEHLT[def.id]; } };
  A.texte = function (o) { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) TX[k] = o[k]; };
  A.reise = function (def) {
    if (!def || !def.id) return;
    for (var i = 0; i < RS.length; i++) if (RS[i].id === def.id) { RS[i] = def; return; }
    RS.push(def);
  };

  /* ================================================================ Texte des Kerns */
  A.texte({
    k_atelier: { de: 'Atelier', fr: 'Atelier', it: 'Atelier', en: 'Studio', es: 'Taller' },
    k_zu: { de: 'Schliessen', fr: 'Fermer', it: 'Chiudi', en: 'Close', es: 'Cerrar' },
    k_zurueck: { de: 'Zurück', fr: 'Retour', it: 'Indietro', en: 'Back', es: 'Atrás' },
    k_menue: { de: 'Menü', fr: 'Menu', it: 'Menu', en: 'Menu', es: 'Menú' },
    k_hinein: { de: 'Hineingehen', fr: 'Entrer', it: 'Entra', en: 'Go inside', es: 'Entrar' },
    k_folgt: { de: 'Diese Ansicht folgt bald', fr: 'Cette vue arrive bientôt', it: 'Questa vista arriva presto', en: 'This view is coming soon', es: 'Esta vista llegará pronto' },
    k_mehr: { de: 'Mehr dazu', fr: 'En savoir plus', it: 'Scopri di più', en: 'More', es: 'Más' },
    k_weniger: { de: 'Weniger', fr: 'Moins', it: 'Meno', en: 'Less', es: 'Menos' },
    k_namen: { de: 'Namen zeigen', fr: 'Afficher les noms', it: 'Mostra i nomi', en: 'Show names', es: 'Mostrar nombres' },
    k_bewegung: { de: 'Bewegung', fr: 'Mouvement', it: 'Movimento', en: 'Motion', es: 'Movimiento' },
    k_steht: { de: 'Die Bewegung ist aus, wie auf deinem Gerät. Im Menü kannst du sie einschalten.', fr: 'Le mouvement est désactivé, comme sur ton appareil. Tu peux l’activer dans le menu.', it: 'Il movimento è spento, come sul tuo dispositivo. Puoi attivarlo nel menu.', en: 'Motion is off, as set on your device. You can turn it on in the menu.', es: 'El movimiento está desactivado, como en tu dispositivo. Puedes activarlo en el menú.' },
    k_drehen: { de: 'Sanft drehen', fr: 'Rotation douce', it: 'Rotazione lenta', en: 'Gentle rotation', es: 'Giro suave' },
    k_reisen: { de: 'Reisen', fr: 'Voyages', it: 'Viaggi', en: 'Journeys', es: 'Viajes' },
    k_finde: { de: 'Finde das Teil', fr: 'Trouve la partie', it: 'Trova la parte', en: 'Find the part', es: 'Encuentra la parte' },
    k_alle: { de: 'Alle Teile', fr: 'Toutes les parties', it: 'Tutte le parti', en: 'All parts', es: 'Todas las partes' },
    k_quellen: { de: 'Quellen', fr: 'Sources', it: 'Fonti', en: 'Sources', es: 'Fuentes' },
    k_ueberblick: { de: 'Überblick', fr: 'Vue d’ensemble', it: 'Panoramica', en: 'Overview', es: 'Vista general' },
    k_laedt: { de: 'Das Atelier öffnet sich …', fr: 'L’atelier s’ouvre …', it: 'L’atelier si apre …', en: 'Opening the studio …', es: 'El taller se abre …' },
    k_fehlt: { de: 'Diese Ansicht liess sich nicht laden. Prüfe die Verbindung und versuch es noch einmal.', fr: 'Cette vue n’a pas pu être chargée. Vérifie la connexion et réessaie.', it: 'Non è stato possibile caricare questa vista. Controlla la connessione e riprova.', en: 'This view could not be loaded. Check your connection and try again.', es: 'No se pudo cargar esta vista. Comprueba la conexión e inténtalo de nuevo.' },
    k_laedt_an: { de: 'Die Ansicht wird geladen …', fr: 'La vue se charge …', it: 'La vista si sta caricando …', en: 'Loading the view …', es: 'Cargando la vista …' },
    k_fehler: { de: 'Das hat nicht geklappt. Bitte versuch es noch einmal.', fr: 'Cela n’a pas fonctionné. Réessaie, s’il te plaît.', it: 'Non ha funzionato. Riprova, per favore.', en: 'That did not work. Please try again.', es: 'No ha funcionado. Inténtalo de nuevo.' },
    k_ohne3d: { de: 'Dieses Gerät kann die 3D-Ansicht gerade nicht zeigen. Hier sind alle Teile zum Lesen.', fr: 'Cet appareil ne peut pas afficher la vue 3D pour le moment. Voici toutes les parties à lire.', it: 'Questo dispositivo ora non può mostrare la vista 3D. Ecco tutte le parti da leggere.', en: 'This device cannot show the 3D view right now. Here are all parts to read.', es: 'Este dispositivo no puede mostrar la vista 3D ahora. Aquí están todas las partes para leer.' },
    k_massstab: { de: 'Massstab', fr: 'Échelle', it: 'Scala', en: 'Scale', es: 'Escala' },
    k_bildbreite: { de: 'Bildbreite rund {1}', fr: 'Largeur de l’image : environ {1}', it: 'Larghezza dell’immagine: circa {1}', en: 'Image width about {1}', es: 'Ancho de la imagen: unos {1}' },
    k_stoffe: { de: 'Stoffe', fr: 'Substances', it: 'Sostanze', en: 'Substances', es: 'Sustancias' },
    k_folge: { de: 'Folge dem Stoff: {1}', fr: 'Suis la substance : {1}', it: 'Segui la sostanza: {1}', en: 'Follow the substance: {1}', es: 'Sigue la sustancia: {1}' },
    k_einstellen: { de: 'Einstellungen der Ansicht', fr: 'Réglages de la vue', it: 'Impostazioni della vista', en: 'View settings', es: 'Ajustes de la vista' },
    k_weiter: { de: 'Weiter', fr: 'Suivant', it: 'Avanti', en: 'Next', es: 'Siguiente' },
    k_fertig: { de: 'Fertig', fr: 'Terminer', it: 'Fine', en: 'Done', es: 'Listo' },
    k_abspielen: { de: 'Abspielen', fr: 'Lecture', it: 'Riproduci', en: 'Play', es: 'Reproducir' },
    k_pause: { de: 'Pause', fr: 'Pause', it: 'Pausa', en: 'Pause', es: 'Pausa' },
    k_beenden: { de: 'Beenden', fr: 'Quitter', it: 'Esci', en: 'End', es: 'Terminar' },
    k_reise: { de: 'Reise', fr: 'Voyage', it: 'Viaggio', en: 'Journey', es: 'Viaje' },
    k_schritt: { de: 'Schritt {1} von {2}', fr: 'Étape {1} sur {2}', it: 'Passo {1} di {2}', en: 'Step {1} of {2}', es: 'Paso {1} de {2}' },
    k_reise_leer: { de: 'Diese Reise ist noch nicht bereit.', fr: 'Ce voyage n’est pas encore prêt.', it: 'Questo viaggio non è ancora pronto.', en: 'This journey is not ready yet.', es: 'Este viaje aún no está listo.' },
    k_finde_frage: { de: 'Wo ist das?', fr: 'Où est-ce ?', it: 'Dov’è?', en: 'Where is it?', es: '¿Dónde está?' },
    k_finde_tipp: { de: 'Tippe auf den passenden Punkt.', fr: 'Touche le point qui convient.', it: 'Tocca il punto giusto.', en: 'Tap the matching dot.', es: 'Toca el punto correcto.' },
    k_finde_richtig: { de: 'Richtig!', fr: 'Exact !', it: 'Giusto!', en: 'Correct!', es: '¡Correcto!' },
    k_finde_falsch: { de: 'Das ist: {1}. Versuch es noch einmal.', fr: 'C’est : {1}. Essaie encore.', it: 'Questo è: {1}. Riprova.', en: 'That is: {1}. Try again.', es: 'Es: {1}. Inténtalo otra vez.' },
    k_finde_fertig: { de: 'Geschafft! {1} von {2} beim ersten Versuch.', fr: 'Bravo ! {1} sur {2} du premier coup.', it: 'Fatto! {1} su {2} al primo colpo.', en: 'Done! {1} of {2} on the first try.', es: '¡Hecho! {1} de {2} a la primera.' },
    k_zeig: { de: 'Zeig es mir', fr: 'Montre-moi', it: 'Mostramelo', en: 'Show me', es: 'Muéstramelo' },
    k_nochmal: { de: 'Noch einmal', fr: 'Encore une fois', it: 'Ancora una volta', en: 'Once more', es: 'Otra vez' },
    k_entdeckt: { de: '{1} von {2} entdeckt', fr: '{1} sur {2} découvertes', it: '{1} di {2} scoperte', en: '{1} of {2} discovered', es: '{1} de {2} descubiertas' },
    k_tiefer: { de: 'hier geht es tiefer', fr: 'on peut entrer ici', it: 'qui si può entrare', en: 'you can go deeper here', es: 'aquí se puede entrar' },
    k_hilfe: { de: 'Ein Finger dreht, zwei Finger zoomen. Tippe auf einen Punkt.', fr: 'Un doigt pour tourner, deux pour zoomer. Touche un point.', it: 'Un dito per ruotare, due per zoomare. Tocca un punto.', en: 'One finger turns, two fingers zoom. Tap a dot.', es: 'Un dedo para girar, dos para ampliar. Toca un punto.' },
    k_buehne: { de: '3D-Ansicht. Pfeiltasten drehen, Plus und Minus zoomen.', fr: 'Vue 3D. Les flèches font tourner, plus et moins zooment.', it: 'Vista 3D. Le frecce fanno ruotare, più e meno zoomano.', en: '3D view. Arrow keys turn, plus and minus zoom.', es: 'Vista 3D. Flechas para girar, más y menos para ampliar.' },
    k_pflanze: { de: 'Pflanze', fr: 'Plante', it: 'Pianta', en: 'Plant', es: 'Planta' },
    k_pilz_hinweis: {
      de: 'Ein Modell ersetzt keine Bestimmung. Gesammelte Pilze gehören in die Pilzkontrolle.', fr: 'Un modèle ne remplace pas une identification. Fais contrôler les champignons récoltés.',
      it: 'Un modello non sostituisce una determinazione. Fai controllare i funghi raccolti.', en: 'A model is no substitute for identification. Have collected mushrooms inspected.',
      es: 'Un modelo no sustituye una identificación. Haz revisar las setas recogidas en un punto de control.'
    },
    k_pilz: { de: 'Pilz', fr: 'Champignon', it: 'Fungo', en: 'Fungus', es: 'Hongo' },
    k_s_licht: { de: 'Licht', fr: 'Lumière', it: 'Luce', en: 'Light', es: 'Luz' },
    k_s_wasser: { de: 'Wasser', fr: 'Eau', it: 'Acqua', en: 'Water', es: 'Agua' },
    k_s_co2: { de: 'CO₂', fr: 'CO₂', it: 'CO₂', en: 'CO₂', es: 'CO₂' },
    k_s_o2: { de: 'Sauerstoff', fr: 'Oxygène', it: 'Ossigeno', en: 'Oxygen', es: 'Oxígeno' },
    k_s_zucker: { de: 'Zucker', fr: 'Sucre', it: 'Zucchero', en: 'Sugar', es: 'Azúcar' },
    k_s_mineral: { de: 'Mineralstoffe', fr: 'Minéraux', it: 'Minerali', en: 'Minerals', es: 'Minerales' },
    k_s_elektron: { de: 'Elektronen', fr: 'Électrons', it: 'Elettroni', en: 'Electrons', es: 'Electrones' },
    k_s_proton: { de: 'Protonen', fr: 'Protons', it: 'Protoni', en: 'Protons', es: 'Protones' },
    k_s_atp: { de: 'ATP', fr: 'ATP', it: 'ATP', en: 'ATP', es: 'ATP' },
    k_s_nadph: { de: 'NADPH', fr: 'NADPH', it: 'NADPH', en: 'NADPH', es: 'NADPH' },
    k_s_spore: { de: 'Sporen', fr: 'Spores', it: 'Spore', en: 'Spores', es: 'Esporas' }
  });

  /** Text in der Sprache der Sitzung; {1} {2} werden eingesetzt. Fehlt etwas, faellt es auf Deutsch zurueck und wird vermerkt. */
  function t(k, a, b) {
    var e = TX[k], sp = Z ? Z.sprache : 'de', s;
    if (!e) { if (Z && k) Z.fehlend[k + ':*'] = 1; return k ? String(k) : ''; }
    s = e[sp];
    if (s === undefined || s === '') { if (Z) Z.fehlend[k + ':' + sp] = 1; s = e.de || k; }
    if (a !== undefined) s = s.split('{1}').join(String(a));
    if (b !== undefined) s = s.split('{2}').join(String(b));
    return s;
  }

  /* ================================================================ kleine Werkzeuge */
  function el(tag, klasse, text) { var e = document.createElement(tag); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; }
  function an(ziel, art, fn, opt) { ziel.addEventListener(art, fn, opt); Z.zuhoerer.push([ziel, art, fn, opt]); }
  function spaeter(fn, ms) {
    var s = Z, id = setTimeout(function () { if (Z === s) { var i = s.zeitgeber.indexOf(id); if (i >= 0) s.zeitgeber.splice(i, 1); fn(); } }, ms);
    Z.zeitgeber.push(id); return id;
  }
  function melde(name, daten) { if (Z && Z.opt.ereignis) { try { Z.opt.ereignis(name, daten || {}); } catch (e) { /* die App darf uns nicht stoppen */ } } }
  function fehler(wo, e) {
    if (Z) Z.fehler.push(wo + ': ' + (e && e.message ? e.message : String(e)));
    if (window.console && console.warn) console.warn('[Atelier] ' + wo, e);
  }
  function klemm(x, a, b) { return x < a ? a : x > b ? b : x; }
  function gleiten(x) { x = klemm(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
  function samenAus(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /** Laedt ein Skript aus `basis`. Loest mit true/false auf, wirft nie. Das <script> wird danach wieder entfernt. */
  var LAEUFT = {};
  function skript(url) {
    if (LAEUFT[url]) return LAEUFT[url];
    var p = new Promise(function (gut) {
      var s = document.createElement('script'), fertig = false;
      function ende(ok) { if (fertig) return; fertig = true; clearTimeout(zeit); if (s.parentNode) s.parentNode.removeChild(s); delete LAEUFT[url]; gut(ok); }
      var zeit = setTimeout(function () { ende(false); }, 30000);
      s.async = true; s.src = url; s.onload = function () { ende(true); }; s.onerror = function () { ende(false); };
      document.head.appendChild(s);
    });
    LAEUFT[url] = p; return p;
  }
  function szeneLaden(id) {
    if (SZ[id]) return Promise.resolve(true);
    if (!id || FEHLT[id] || !/^[a-z0-9-]+$/.test(id)) return Promise.resolve(false);
    var basis = Z ? Z.basis : '';
    return skript(basis + 's-' + id + '.js').then(function (ok) { if (ok && !SZ[id]) FEHLT[id] = 1; return !!SZ[id]; });   // kam sie gar nicht an (kein Empfang), gilt der nächste Versuch wieder
  }

  /* ================================================================ Aussehen der Bedienflaechen (feste Farben, ueberall gleicher Kontrast) */
  var STIL = [
    '#gs-atelier{position:fixed;inset:0;z-index:8900;overflow:hidden;color:#f3f6ef;font-family:"DM Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15px;line-height:1.4;',
    'background:radial-gradient(120% 85% at 50% 28%,#1d3d32 0%,#0e221c 42%,#050d0b 100%);-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;outline:none;opacity:0;transition:opacity .28s ease}',
    '#gs-atelier.ga-da{opacity:1}',
    '#gs-atelier *{box-sizing:border-box}',
    /* :where zaehlt nicht mit: sonst schluege die Kennung jede eigene Regel der Knoepfe (Innenabstand, Schrift) */
    ':where(#gs-atelier) button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;touch-action:manipulation}',
    '#gs-atelier button:focus{outline:none}',
    '#gs-atelier button:focus-visible,#gs-atelier input:focus-visible,#gs-atelier .ga-buehne:focus-visible{outline:3px solid #ffe9a8;outline-offset:2px;border-radius:14px}',
    '.ga-buehne{position:absolute;inset:0;touch-action:none;cursor:grab}',
    '.ga-buehne.ga-zieht{cursor:grabbing}',
    '.ga-buehne canvas{display:block;width:100%;height:100%}',
    '.ga-schatten{position:absolute;inset:0;pointer-events:none;background:radial-gradient(95% 75% at 50% 42%,rgba(0,0,0,0) 55%,rgba(0,0,0,.5) 100%)}',
    '.ga-blende{z-index:0;position:absolute;inset:0;pointer-events:none;opacity:0;will-change:opacity}',
    '.ga-blende.ga-hell{background:radial-gradient(70% 55% at 50% 42%,#f4f7e6 0%,#dbe8c4 45%,#7fa37c 100%)}',
    '.ga-blende.ga-dunkel{background:radial-gradient(70% 55% at 50% 42%,#12261f 0%,#07120f 60%,#030807 100%)}',
    /* Kopf */
    '.ga-kopf{z-index:4;position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:2px;padding:calc(6px + env(safe-area-inset-top,0px)) calc(6px + env(safe-area-inset-right,0px)) 6px calc(6px + env(safe-area-inset-left,0px));pointer-events:none;',
    'background:linear-gradient(180deg,rgba(4,10,8,.72) 0%,rgba(4,10,8,0) 100%)}',
    '.ga-kopf>*{pointer-events:auto}',
    '.ga-rund{width:44px;height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:center;border-radius:50%}',
    '.ga-rund>span{width:38px;height:38px;border-radius:50%;background:rgba(9,20,17,.86);border:1px solid rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center}',
    '.ga-rund svg{width:18px;height:18px;stroke:#f3f6ef;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round}',
    '.ga-rund[hidden]{display:none}',
    '.ga-kopftitel{flex:1 1 auto;min-width:0;padding:0 6px;pointer-events:none;text-shadow:0 1px 8px rgba(0,0,0,.8)}',
    '.ga-pfad{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#c3d1c6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ga-ktitel{font-family:"Playfair Display",Georgia,"Times New Roman",serif;font-weight:700;font-size:19px;line-height:1.15;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    /* Teile */
    '.ga-teile{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1}',
    '#gs-atelier .ga-teil{touch-action:none}',
    '#gs-atelier.ga-lupe .ga-buehne,#gs-atelier.ga-lupe .ga-teil{touch-action:auto}',
    '.ga-teil{position:absolute!important;left:0;top:0;width:44px;height:44px;pointer-events:auto;border-radius:50%;will-change:transform;transition:opacity .25s ease}',
    '.ga-teil.ga-blass{opacity:.42}',
    '.ga-teil.ga-fort{visibility:hidden}',
    '.ga-punkt{position:absolute;left:15px;top:15px;width:14px;height:14px;border-radius:50%;background:#fff6d6;border:2px solid #14221a;box-shadow:0 0 0 2px rgba(255,246,214,.55),0 2px 8px rgba(0,0,0,.6);transition:transform .2s ease}',
    '.ga-teil.ga-tief .ga-punkt{background:#ffd76a}',
    '.ga-teil.ga-tief .ga-punkt::after{content:"";position:absolute;left:3px;top:3px;width:4px;height:4px;border-radius:50%;background:#14221a}',
    '.ga-teil.ga-gewaehlt .ga-punkt{transform:scale(1.35);box-shadow:0 0 0 3px #ffe9a8,0 0 0 9px rgba(255,233,168,.28),0 2px 10px rgba(0,0,0,.6)}',
    '.ga-teil.ga-gesehen .ga-punkt{background:#cfe7b4}',
    '.ga-teil.ga-gesehen.ga-tief .ga-punkt{background:#e7d98a}',
    '.ga-teil.ga-treffer .ga-punkt{background:#9fe08f;transform:scale(1.5)}',
    '.ga-teil.ga-daneben .ga-punkt{background:#ff9d8a}',
    '.ga-name{position:absolute;left:38px;top:50%;transform:translateY(-50%);width:max-content;max-width:min(42vw,230px);padding:5px 10px;border-radius:13px;background:rgba(7,16,13,.86);border:1px solid rgba(255,255,255,.13);',
    'font-size:13px;font-weight:600;line-height:1.15;white-space:normal;text-align:left;color:#f3f6ef;transition:opacity .22s ease}',
    '.ga-teil.ga-links .ga-name{left:auto;right:38px;text-align:right}',
    '.ga-teil.ga-ohne .ga-name,.ga-ohnenamen .ga-name{opacity:0;pointer-events:none}',
    '.ga-teil.ga-gewaehlt .ga-name{background:#efe3bd;color:#14221a;border-color:#efe3bd;opacity:1}',
    /* Massstab */
    '.ga-mass{z-index:2;position:absolute;left:calc(4px + env(safe-area-inset-left,0px));width:58px;pointer-events:none;font-size:10px;color:#c3d1c6;font-weight:500}',
    '.ga-mass i{position:absolute;left:8px;width:7px;height:1px;background:rgba(255,255,255,.42)}',
    '.ga-mass i.ga-klein{width:4px;background:rgba(255,255,255,.22)}',
    '.ga-mass b{position:absolute;left:19px;transform:translateY(-50%);font-weight:500;white-space:nowrap;text-shadow:0 0 2px #04100c,0 0 3px #04100c,0 0 5px #04100c,0 0 8px #04100c}',
    '.ga-mass .ga-schiene{position:absolute;left:8px;top:0;bottom:0;width:1px;background:rgba(255,255,255,.28)}',
    '.ga-mass .ga-zeiger{position:absolute;left:3px;top:0;height:0;will-change:transform}',
    '.ga-mass .ga-zeiger::before{content:"";position:absolute;left:0;top:-6px;width:11px;height:11px;border-radius:50%;background:#ffe9a8;border:2px solid #14221a;box-shadow:0 0 0 2px rgba(255,233,168,.35)}',
    '.ga-mass .ga-wert{position:absolute;left:17px;top:-11px;padding:3px 8px;border-radius:10px;background:#efe3bd;color:#14221a;font-size:12px;font-weight:700;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.5)}',
    /* Hinweis */
    '.ga-sag{z-index:5;position:absolute;left:50%;transform:translate(-50%,-8px);width:max-content;max-width:min(88vw,420px);padding:9px 14px;border-radius:14px;background:rgba(7,16,13,.94);border:1px solid rgba(255,255,255,.16);font-size:14px;line-height:1.35;text-align:center;opacity:0;pointer-events:none;transition:opacity .3s ease,transform .3s ease;-webkit-user-select:text;user-select:text}',
    '.ga-sag.ga-an{opacity:1;transform:translate(-50%,0)}',
    /* Blatt unten */
    '.ga-blatt{z-index:3;position:absolute;left:0;right:0;bottom:0;max-height:calc(100% - 150px);display:flex;flex-direction:column;pointer-events:none;padding:0 8px calc(8px + env(safe-area-inset-bottom,0px))}',
    '.ga-blatt.ga-offen{max-height:max(50%,376px)}',
    '.ga-blatt>*{pointer-events:auto;position:relative}',
    '.ga-blatt::before{content:"";position:absolute;left:0;right:0;top:-18px;bottom:0;background:linear-gradient(180deg,rgba(4,10,8,0) 0,rgba(4,10,8,.62) 46px,rgba(4,10,8,.8) 100%);pointer-events:none}',
    '.ga-reihe{display:flex;gap:2px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;flex:0 0 auto;margin:0 -8px;padding:0 6px;align-items:center}',
    '.ga-reihe::-webkit-scrollbar{display:none}',
    /* Mehr Regler, als nebeneinander passen: sie brechen um. Auf niedrigen Bildschirmen bleibt eine Zeile, und der Rand verblasst, solange rechts noch etwas liegt. */
    '.ga-reihe.ga-regler{flex-wrap:wrap}',
    '.ga-reihe.ga-viele{display:grid;grid-auto-flow:column;grid-template-rows:auto auto;grid-auto-columns:max-content;justify-content:start;column-gap:6px}',
    '.ga-reihe.ga-viele .ga-gruppe{width:max-content;margin-right:0}',      /* ab drei Reglern: nie mehr als zwei Zeilen, der Rest liegt rechts */
    '.ga-reihe.ga-viele .ga-zug{width:236px}',
    '.ga-reihe[hidden]{display:none}',
    /* Auf einer Reise gehoert der Platz dem Bild: keine Regler, und von den Stoffen steht nur der da, dem man gerade folgt */
    '.ga-reise .ga-reihe.ga-regler,.ga-suche .ga-reihe.ga-regler,.ga-reise .ga-chip[aria-pressed="false"]{display:none}',
    '.ga-reihe.ga-weiter{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent)}',
    '.ga-chip{flex:0 0 auto;min-height:44px;min-width:44px;display:flex;align-items:center;padding:0 2px;border-radius:22px}',
    '.ga-chip>span{display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:17px;background:rgba(7,16,13,.86);border:1px solid rgba(255,255,255,.15);font-size:13px;font-weight:600;white-space:nowrap}',
    '.ga-chip[aria-pressed="true"]>span{background:#efe3bd;color:#14221a;border-color:#efe3bd}',
    '.ga-chip .ga-farbe{width:11px;height:11px;border-radius:50%;flex:0 0 11px;box-shadow:0 0 0 1.5px rgba(20,34,26,.9)}',
    '.ga-gruppe{display:flex;align-items:center;flex:0 0 auto;margin-right:8px;border:0;padding:0;min-width:0}',
    '.ga-gruppe>legend,.ga-gruppe>label{float:left;padding:0 6px 0 4px;font-size:12px;color:#c3d1c6;font-weight:500;white-space:nowrap;text-shadow:0 1px 4px #000}',
    '.ga-gruppe .ga-chip{padding:0 1px}',
    '.ga-zahl{flex:0 0 auto;min-width:62px;padding-right:4px;font-size:13px;font-weight:600;color:#f3f6ef;white-space:nowrap;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px #000}',
    '.ga-gruppe.ga-zug{flex:1 1 150px;max-width:270px}',
    '.ga-gruppe input[type=range]{flex:1 1 72px;width:72px;min-width:72px;height:44px;margin:0 6px;accent-color:#efe3bd;background:transparent;touch-action:pan-y}',
    '.ga-karte{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;margin-top:2px;padding:12px 14px 12px;border-radius:20px;background:rgba(7,16,13,.92);border:1px solid rgba(255,255,255,.13);box-shadow:0 10px 40px rgba(0,0,0,.5)}',
    '.ga-oben{flex:0 0 auto;display:flex;align-items:baseline;gap:8px}',
    '.ga-zeile{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#c3d1c6;margin:0 0 2px}',
    '.ga-zeile:empty{display:none}',
    '.ga-titel{font-family:"Playfair Display",Georgia,"Times New Roman",serif;font-weight:700;font-size:21px;line-height:1.15;margin:0 0 4px;-webkit-user-select:text;user-select:text}',
    '.ga-text{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-user-select:text;user-select:text;scrollbar-width:thin}',
    '.ga-text.ga-weiter,.ga-text.ga-davor{--o:0px;--u:0px;-webkit-mask-image:linear-gradient(180deg,transparent,#000 var(--o),#000 calc(100% - var(--u)),transparent);mask-image:linear-gradient(180deg,transparent,#000 var(--o),#000 calc(100% - var(--u)),transparent)}',
    '.ga-text.ga-weiter{--u:26px}.ga-text.ga-davor{--o:18px}',
    '.ga-satz{margin:0;font-size:15px;color:#e6ede4}',
    '.ga-mehr{margin:6px 0 0;font-size:14px;color:#cdd8cf}',
    '.ga-hinweis{margin:8px 0 0;padding-left:9px;border-left:3px solid #e0a83f;font-size:13px;line-height:1.35;color:#e6ede4}',
    /* In der Karte steht er in der Fusszeile, rechts vom Knopf: Dort wird nichts geschoben und nichts gekuerzt, auf keiner Hoehe */
    '.ga-fuss.ga-mit{flex-wrap:wrap}.ga-fuss .ga-hinweis{order:1;flex:1 1 9.5em;min-width:0;margin:0;-webkit-user-select:text;user-select:text}',
    '.ga-mehr[hidden]{display:none}',
    /* Kleines Telefon quer oder grosse Schrift: Neben dem Hinweis bliebe fuer den Text nichts uebrig. Dann rollt die ganze Karte, und der Hinweis klebt oben */
    '.ga-eng .ga-karte{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-top:0}.ga-eng .ga-text{flex:none;overflow:visible}',
    '.ga-eng .ga-karte.ga-weiter{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 26px),transparent)}',
    '.ga-fuss{flex:0 0 auto;display:flex;gap:8px;align-items:center;margin-top:8px;min-height:44px}',
    '.ga-fuss:empty{display:none}',
    '.ga-eng .ga-fuss{display:contents}.ga-eng .ga-fuss .ga-knopf{flex:none;align-self:flex-start;margin-top:8px}',
    '.ga-eng .ga-fuss .ga-hinweis{order:-1;flex:none;position:sticky;top:0;z-index:1;margin:0 0 4px;padding:9px 0 5px 9px;background:#07100d;box-shadow:0 7px 7px -1px #07100d}',
    '.ga-lose .ga-fuss .ga-hinweis{position:relative;box-shadow:none}',
    '.ga-knopf{min-height:44px;padding:0 16px;border-radius:22px;font-weight:700;font-size:15px;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}',
    '#gs-atelier .ga-knopf.ga-haupt{background:#efe3bd;color:#14221a;flex:1 1 auto;min-width:0;white-space:normal;line-height:1.12;text-align:center;padding:4px 14px}',
    /* Drei Tasten in einer Zeile: Auf dem Telefon zeigt „Überblick“ nur den Pfeil (der Name bleibt für den Bildschirmleser), sonst quetscht es „Hineingehen“ */
    '@media (max-width:480px),(max-height:430px){.ga-knopf.ga-kurz{padding:0 13px}.ga-knopf.ga-kurz>span{display:none}}',
    '@media (max-width:480px){.ga-sag{left:calc(50% + 30px);max-width:calc(100vw - 84px)}}',
    '@media (max-width:380px){.ga-knopf{padding:0 13px}}',
    '@media (max-width:350px){#gs-atelier .ga-knopf.ga-rein{padding:4px 8px}#gs-atelier .ga-knopf.ga-rein svg{display:none}}',
    '#gs-atelier .ga-knopf.ga-haupt[disabled]{background:rgba(255,255,255,.12);color:#c3d1c6;cursor:default}',
    '#gs-atelier .ga-knopf.ga-neben{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);color:#f3f6ef;font-weight:600}',
    '.ga-knopf[hidden]{display:none}',
    '.ga-knopf svg{flex:none;width:16px;height:16px;stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round}',
    /* Menue */
    '.ga-menue{z-index:8;position:absolute;top:0;right:0;bottom:0;width:min(88vw,340px);background:#0a1612;border-left:1px solid rgba(255,255,255,.13);box-shadow:-20px 0 60px rgba(0,0,0,.55);display:flex;flex-direction:column;',
    'transform:translateX(105%);transition:transform .28s cubic-bezier(.2,.8,.2,1);visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 0}',
    '.ga-menue.ga-auf{transform:none;visibility:visible}',
    '.ga-ruhig .ga-menue,.ga-ruhig .ga-sag,.ga-ruhig .ga-teil,.ga-ruhig .ga-punkt,.ga-ruhig#gs-atelier{transition:none}',
    '.ga-mkopf{display:flex;align-items:center;gap:4px;padding:6px;border-bottom:1px solid rgba(255,255,255,.1)}',
    '.ga-mtitel{flex:1;font-family:"Playfair Display",Georgia,serif;font-weight:700;font-size:19px;margin:0;padding-left:8px}',
    '.ga-mliste{flex:1;overflow-y:auto;padding:6px 8px calc(12px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}',
    '.ga-mpunkt{display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:8px 10px;border-radius:14px;text-align:left;font-size:15px;font-weight:600}',
    '.ga-mpunkt:hover{background:rgba(255,255,255,.06)}',
    '.ga-mpunkt small{display:block;font-weight:400;font-size:13px;color:#c3d1c6;line-height:1.3}',
    '.ga-mpunkt .ga-mtext{flex:1;min-width:0}',
    '.ga-schalter{flex:0 0 42px;width:42px;height:24px;border-radius:12px;background:rgba(255,255,255,.2);position:relative;transition:background .2s}',
    '.ga-schalter::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#f3f6ef;transition:transform .2s}',
    '[aria-pressed="true"]>.ga-schalter{background:#b9cf8a}',
    '[aria-pressed="true"]>.ga-schalter::after{transform:translateX(18px);background:#14221a}',
    '.ga-mabsatz{margin:8px 10px;font-size:14px;color:#dbe4da;-webkit-user-select:text;user-select:text}',
    '.ga-mhaken{flex:0 0 12px;width:12px;height:12px;border-radius:50%;border:2px solid #c3d1c6}',
    '.ga-mhaken.ga-ja{background:#cfe7b4;border-color:#cfe7b4}',
    /* Ladebild und Rueckfall */
    '.ga-mitte{z-index:7;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-size:16px;color:#dbe4da;pointer-events:none}',
    '.ga-mitte[hidden]{display:none}',
    '.ga-rueckfall{z-index:3;position:absolute;inset:0;overflow-y:auto;padding:calc(64px + env(safe-area-inset-top,0px)) 18px 32px;-webkit-user-select:text;user-select:text}',
    '.ga-rueckfall>div{max-width:640px;margin:0 auto}',
    '.ga-rueckfall h2{font-family:"Playfair Display",Georgia,serif;font-size:26px;line-height:1.15;margin:0 0 8px}',
    '.ga-rueckfall h3{font-family:"Playfair Display",Georgia,serif;font-size:18px;margin:18px 0 4px}',
    '.ga-rueckfall p{margin:0 0 6px;color:#e0e8de}',
    '.ga-rueckfall .ga-notiz{padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);margin:10px 0 6px;color:#f3f6ef}',
    '.ga-rueckfall .ga-knopf{margin:6px 8px 0 0}',
    /* Der Titel der Ansicht steht auch auf einem schmalen Telefon ganz da (fuenfzehn Titel, fuenf Sprachen, ab 320 px) */
    '@media (max-width:380px){.ga-kopftitel{padding:0 2px}.ga-ktitel{font-size:17px}}',
    '@media (max-width:345px){.ga-ktitel{font-size:15.5px}}',
    '@media (min-width:820px){.ga-blatt{left:16px;right:auto;bottom:8px;width:400px;max-height:calc(100% - 72px)}.ga-blatt.ga-offen{max-height:max(62%,300px)}.ga-blatt::before{display:none}.ga-ktitel{font-size:22px}.ga-titel{font-size:24px}.ga-name{font-size:14px}}',
    '@media (max-height:700px){.ga-blatt .ga-chip{min-height:40px}.ga-blatt .ga-chip>span{height:32px}.ga-karte{padding:9px 12px 9px}.ga-titel{font-size:19px;margin-bottom:2px}.ga-satz{font-size:14px}.ga-fuss{margin-top:6px}.ga-gruppe input[type=range]{height:40px}.ga-reihe.ga-regler{display:flex;flex-wrap:nowrap}.ga-reihe.ga-regler .ga-gruppe{flex:0 0 auto;width:max-content;margin-right:8px}.ga-reihe.ga-regler .ga-zug{width:210px}.ga-reihe[hidden]{display:none}}',
    '@media (max-height:700px) and (max-width:819px){.ga-blatt.ga-offen{max-height:max(50%,300px)}}',
    '@media (max-height:430px){.ga-blatt{left:env(safe-area-inset-left,0px);right:auto;width:min(60vw,400px)}.ga-blatt,.ga-blatt.ga-offen{max-height:calc(100% - 60px - env(safe-area-inset-top,0px))}}',
    '@media (prefers-reduced-motion:reduce){#gs-atelier,#gs-atelier *{transition:none!important}}'
  ].join('\n');

  var SVG = {
    zu: 'M5 5l14 14M19 5L5 19', zurueck: 'M14 5l-7 7 7 7', menue: 'M4 7h16M4 12h16M4 17h16', hinein: 'M12 4v16M5 13l7 7 7-7',
    vor: 'M10 5l7 7-7 7', spiel: 'M7 5l12 7-12 7z', pause: 'M8 5v14M16 5v14'
  };
  function bild(name) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); p.setAttribute('d', SVG[name]); s.appendChild(p); return s;
  }
  function rund(name, etikett, fn) {
    var b = el('button', 'ga-rund'), sp = el('span'); b.type = 'button'; b.setAttribute('aria-label', etikett); b.title = etikett; sp.appendChild(bild(name)); b.appendChild(sp);
    an(b, 'click', fn); return b;
  }

  function ding(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }

  /* ================================================================ Oeffnen */
  A.oeffnen = function (opt) {
    opt = opt || {};
    if (Z) A.schliessen(true);
    var nr = ++NR;
    var sprache = SPRACHEN.indexOf(opt.sprache) >= 0 ? opt.sprache : 'de';
    var basis = opt.basis === undefined ? '/assets/atelier/1/' : String(opt.basis);
    if (basis && basis.charAt(basis.length - 1) !== '/') basis += '/';
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    Z = {
      nr: nr, opt: opt, sprache: sprache, basis: basis, ruhig: opt.ruhig === undefined ? !!(mq && mq.matches) : !!opt.ruhig,
      zuhoerer: [], zeitgeber: [], fehler: [], fehlend: {}, gebaut: {}, pfad: [], reglerWerte: {}, startRegler: opt.regler || {},
      inst: null, teil: null, folge: null, modus: null, flug: null, menueAuf: false, raf: 0, steht: !!opt._steh, fest: opt._fest || null,
      zeit: 0, letzt: 0, bilder: 0, ohne3d: false, lader: null, vorFokus: document.activeElement, gesehenHilfe: false,
      stimmung: { hell: 1, ton: null }, stimmungIst: 1, folgeIst: 1, sp: {}, namen: true, drehen: true, bewegt: true, uhr: 0, setze: 0, takt: 0.016
    };
    try { Z.sp = (opt.speicher && opt.speicher.lies && opt.speicher.lies()) || {}; } catch (e) { Z.sp = {}; }
    /* Gespeichertes kann alt oder verdorben sein: Es gilt nur, was die bekannte Form hat */
    if (!ding(Z.sp)) Z.sp = {};
    var alt = ding(Z.sp.entdeckt) ? Z.sp.entdeckt : {}, id; Z.sp.entdeckt = {};
    for (id in alt) if (Object.prototype.hasOwnProperty.call(alt, id) && /^[a-z0-9-]+$/.test(id) && ding(alt[id])) Z.sp.entdeckt[id] = alt[id];
    if (Z.sp.namen === false) Z.namen = false;
    if (Z.sp.drehen === false) Z.drehen = false;
    Z.bewegt = typeof Z.sp.bewegung === 'boolean' ? Z.sp.bewegung : !Z.ruhig;      // wer weniger Bewegung will, bekommt ein ruhendes Bild; ein Schalter im Menue setzt es in Gang
    A.offen = true;
    baueOberflaeche();
    var start = opt.szene || (typeof Z.sp.letzte === 'string' && Z.sp.letzte) || 'baum';

    function da() { return Z && Z.nr === nr; }
    function los() {
    var kette = Promise.resolve(true);
    if (!window.THREE) kette = kette.then(function () { return skript(basis + '../../three.min.js'); });
    return kette.then(function () {
      if (!da()) return { ok: false, grund: 'zu' };
      THREE = window.THREE;
      if (!THREE) { rueckfall(null, 'k_fehler'); return { ok: false, grund: 'three' }; }
      return (A.H && A.H.strom ? Promise.resolve(true) : skript(basis + 'helfer.js')).then(function () {
        if (!da()) return { ok: false, grund: 'zu' };
        if (!A.H || !A.H.strom) { rueckfall(null, 'k_fehler'); return { ok: false, grund: 'helfer' }; }
        A.H._start(THREE); A.H.tempoFaktor = Z.ruhig ? 0.4 : 1; A.H.dichte = 1;
        return Promise.all([szeneLaden(start), RS.length ? true : skript(basis + 'reisen.js')]).then(function (r) {
          if (!da()) return { ok: false, grund: 'zu' };
          if (!r[0]) { rueckfall(null, 'k_fehlt'); melde('fehler', { was: 'szene_fehlt', szene: start }); return { ok: false, grund: 'szene_fehlt', szene: start }; }
          if (!starteBuehne()) { Z.ohne3d = true; rueckfall(start, 'k_ohne3d'); melde('ohne3d', { szene: start }); return { ok: true, szene: start, ohne3d: true }; }
          var inst = baueSzene(start);
          if (!inst) { rueckfall(null, 'k_fehler'); return { ok: false, grund: 'bau', szene: start }; }
          aktiviere(inst, null);
          Z.dom.mitte.hidden = true;
          Z.letzt = performance.now();
          if (!Z.steht) Z.raf = requestAnimationFrame(schleife); else einBild(0);
          Z.hinweise = Z.sp.hilfe ? [] : [['k_hilfe', 5200, 'hilfe']];
          if (!Z.bewegt && Z.sp.bewegung === undefined && !Z.sp.steht) Z.hinweise.push(['k_steht', 7000, 'steht']);
          if (!Z.steht) hinweisEinmal(1400);
          return { ok: true, szene: start };
        });
      });
    }).catch(function (e) { fehler('oeffnen', e); if (da()) rueckfall(null, 'k_fehler'); return { ok: false, grund: 'fehler' }; });
    }
    Z.nochmal = function () { if (!da()) return; var d = Z.dom, i, w = [d.blatt, d.mass, d.buehne, d.teile]; if (d.rueck && d.rueck.parentNode) d.rueck.parentNode.removeChild(d.rueck); d.rueck = null; for (i = 0; i < w.length; i++) w[i].style.display = ''; d.menueKnopf.hidden = false; d.mitte.hidden = false; los(); };
    return los();
  };

  /* ================================================================ Oberflaeche bauen */
  function baueOberflaeche() {
    var stil = document.getElementById('gs-atelier-stil');
    if (!stil) { stil = el('style'); stil.id = 'gs-atelier-stil'; stil.textContent = STIL; document.head.appendChild(stil); }
    var w = el('div'); w.id = 'gs-atelier'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', t('k_atelier')); w.tabIndex = -1;
    w.lang = Z.sprache; if (Z.ruhig) w.className = 'ga-ruhig';
    if (Z.steht) { w.style.transition = 'none'; w.style.opacity = '1'; }          // Pruefbild: nichts blendet ein
    var d = Z.dom = { wurzel: w };
    d.buehne = el('div', 'ga-buehne'); d.buehne.tabIndex = 0; d.buehne.setAttribute('role', 'application'); d.buehne.setAttribute('aria-label', t('k_buehne'));
    d.schatten = el('div', 'ga-schatten');
    d.teile = el('div', 'ga-teile');
    d.blende = el('div', 'ga-blende ga-hell');
    d.mitte = el('div', 'ga-mitte', t('k_laedt')); d.mitte.setAttribute('role', 'status');
    /* Kopf */
    d.kopf = el('div', 'ga-kopf');
    d.zurueck = rund('zurueck', t('k_zurueck'), function () { if (!A.zurueck()) ende(); });
    d.pfad = el('div', 'ga-pfad'); d.ktitel = el('h1', 'ga-ktitel');
    var kt = el('div', 'ga-kopftitel'); kt.appendChild(d.pfad); kt.appendChild(d.ktitel);
    d.menueKnopf = rund('menue', t('k_menue'), function () { menue(!Z.menueAuf); }); d.menueKnopf.setAttribute('aria-expanded', 'false');
    d.zu = rund('zu', t('k_zu'), function () { ende(); });
    d.kopf.appendChild(d.zurueck); d.kopf.appendChild(kt); d.kopf.appendChild(d.menueKnopf); d.kopf.appendChild(d.zu);
    /* Massstab */
    d.mass = el('div', 'ga-mass'); d.mass.setAttribute('role', 'img'); d.mass.setAttribute('aria-label', t('k_massstab'));
    d.mass.appendChild(el('span', 'ga-schiene'));
    d.massMarken = [];
    for (var i = 0; i < MARKEN.length; i++) { var m = { strich: el('i'), text: el('b', '', MARKEN[i][1]) }; d.mass.appendChild(m.strich); d.mass.appendChild(m.text); d.massMarken.push(m); }
    d.zeiger = el('span', 'ga-zeiger'); d.wert = el('span', 'ga-wert'); d.zeiger.appendChild(d.wert); d.mass.appendChild(d.zeiger);
    /* Hinweis */
    d.sag = el('div', 'ga-sag'); d.sag.setAttribute('role', 'status'); d.sag.setAttribute('aria-live', 'polite');
    /* Blatt */
    d.blatt = el('div', 'ga-blatt');
    d.stoffe = el('div', 'ga-reihe'); d.stoffe.setAttribute('role', 'group'); d.stoffe.setAttribute('aria-label', t('k_stoffe'));
    d.regler = el('div', 'ga-reihe ga-regler'); d.regler.setAttribute('role', 'group'); d.regler.setAttribute('aria-label', t('k_einstellen'));
    d.karte = el('div', 'ga-karte');
    d.zeile = el('p', 'ga-zeile'); d.titel = el('h2', 'ga-titel'); d.text = el('div', 'ga-text'); d.text.tabIndex = -1;
    d.satz = el('p', 'ga-satz'); d.mehr = el('p', 'ga-mehr'); d.mehr.hidden = true; d.text.appendChild(d.satz); d.text.appendChild(d.mehr); d.hinweis = el('p', 'ga-hinweis');
    d.fuss = el('div', 'ga-fuss');
    d.karte.appendChild(d.zeile); d.karte.appendChild(d.titel); d.karte.appendChild(d.text); d.karte.appendChild(d.fuss);
    d.blatt.appendChild(d.stoffe); d.blatt.appendChild(d.regler); d.blatt.appendChild(d.karte);
    [d.stoffe, d.regler].forEach(function (r) { an(r, 'scroll', function () { reihenrand(r); }, { passive: true }); });
    an(d.text, 'scroll', textrand, { passive: true }); an(d.karte, 'scroll', textrand, { passive: true });
    /* Menue */
    d.menue = el('div', 'ga-menue'); d.menue.setAttribute('role', 'dialog'); d.menue.setAttribute('aria-label', t('k_menue'));
    var mk = el('div', 'ga-mkopf');
    d.mzurueck = rund('zurueck', t('k_zurueck'), function () { menueSeite('haupt'); });
    d.mtitel = el('h2', 'ga-mtitel');
    d.mzu = rund('zu', t('k_zu'), function () { menue(false); });
    mk.appendChild(d.mzurueck); mk.appendChild(d.mtitel); mk.appendChild(d.mzu);
    d.mliste = el('div', 'ga-mliste'); d.menue.appendChild(mk); d.menue.appendChild(d.mliste);

    w.appendChild(d.buehne); w.appendChild(d.schatten); w.appendChild(d.kopf); w.appendChild(d.teile); w.appendChild(d.mass); w.appendChild(d.blatt);
    w.appendChild(d.sag); w.appendChild(d.blende); w.appendChild(d.mitte); w.appendChild(d.menue);
    d.blatt.style.visibility = 'hidden'; d.mass.style.visibility = 'hidden';
    document.body.appendChild(w);

    /* Scrollen dahinter sperren */
    Z.vorUeberlauf = [document.documentElement.style.overflow, document.body.style.overflow];
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';

    an(document, 'keydown', taste, true);
    an(document, 'visibilitychange', function () {
      if (!Z || Z.steht || Z.ohne3d || !Z.renderer) return;
      if (document.hidden) { cancelAnimationFrame(Z.raf); Z.raf = 0; } else if (Z.verloren) ohneGrafik(); else if (!Z.raf) { Z.letzt = performance.now(); Z.raf = requestAnimationFrame(schleife); }
    });
    an(window, 'resize', function () { if (Z) Z.massNeu = true; });
    /* Ist die Seite mit zwei Fingern vergroessert, gehoeren die Finger dem Browser: Sonst kaeme man auf der Buehne nicht mehr zurueck */
    var vv = window.visualViewport, lupe = function () { w.classList.toggle('ga-lupe', vv.scale > 1.02); };
    if (vv) { an(vv, 'resize', lupe); lupe(); }
    an(document, 'focusin', function (e) { if (Z && Z.dom && !Z.dom.wurzel.contains(e.target) && obenauf()) { try { Z.dom.wurzel.focus(); } catch (x) { /* egal */ } } });
    an(w, 'contextmenu', function (e) { e.preventDefault(); });
    Z.massNeu = true;
    /* Einblenden im naechsten Bild (ohne rAF, damit es auch bei stehendem Pruefbild kommt) */
    spaeter(function () { if (Z.dom) { Z.dom.wurzel.classList.add('ga-da'); try { Z.dom.wurzel.focus({ preventScroll: true }); } catch (e) { /* egal */ } } }, 20);
  }

  /* ================================================================ Buehne: Renderer, Licht, Staub */
  var MARKEN = [[1, '10 m'], [0, '1 m'], [-1, '10 cm'], [-2, '1 cm'], [-3, '1 mm'], [-4, '0,1 mm'], [-5, '10 µm'], [-6, '1 µm'], [-7, '0,1 µm'], [-8, '10 nm']];
  var DPR_STUFEN = [0.6, 0.75, 1, 1.25, 1.5, 2];
  var FOV = 36;
  var v1, v2, v3, vOrt, vAuf, farbA, farbB;

  /** Das Telefon hat die Grafik weggenommen (meist fuer eine andere App). Kommt sie nicht zurueck, steht der Text da statt einer schwarzen Flaeche. */
  function ohneGrafik() {
    spaeter(function () {
      if (!Z.verloren || Z.ohne3d || document.hidden) return;                          // im Hintergrund warten wir: sichtbar geworden, fragt visibilitychange neu
      /* Mitten im Flug gilt das Ziel: Dorthin wollte die Person, und so steht es auch im Pfad. Ein Flug, der nie landet, haette „Zurueck" gesperrt. */
      var id = Z.flug ? Z.flug.nach : Z.inst && Z.inst.id;
      Z.flug = null; schleier(0); Z.ohne3d = true; if (id) { rueckfall(id, 'k_ohne3d'); melde('ohne3d', { szene: id }); stand(); }
    }, 5000);
  }
  /** Umgebung fuer Glanzlichter: ein gerechneter Himmel, kein Bild. Auch nach einem Verlust der Grafik neu — was dort gerechnet lag, ist dann weg. */
  function himmel() {
    if (Z.q.stufe < 1) return;
    if (Z.umgebung) { Z.umgebung.dispose(); Z.umgebung = null; }
    try {
      var THREE = window.THREE, i, pm = new THREE.PMREMGenerator(Z.renderer), us = new THREE.Scene(), kg = new THREE.SphereGeometry(10, 24, 12), kf = new Float32Array(kg.attributes.position.count * 3), y, f;
      for (i = 0; i < kg.attributes.position.count; i++) {
        y = kg.attributes.position.getY(i) / 10; f = y > 0 ? 0.1 + 0.6 * Math.pow(y, 1.5) : 0.1 * (1 + y) + 0.015;
        kf[i * 3] = f * 0.95; kf[i * 3 + 1] = f * 1.0; kf[i * 3 + 2] = f * 0.9;
      }
      kg.setAttribute('color', new THREE.BufferAttribute(kf, 3));
      var km = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), kugel = new THREE.Mesh(kg, km); us.add(kugel);
      var lm = new THREE.MeshBasicMaterial({ color: 0xfff1d0 }), lg = new THREE.PlaneGeometry(7, 5), lampe = new THREE.Mesh(lg, lm);
      lm.color.multiplyScalar(5); lampe.position.set(-4, 7, 4); lampe.lookAt(0, 0, 0); us.add(lampe);
      /* three r128 zeichnet ohne Hintergrund einen eigenen Wuerfel vor die Szene, den niemand mehr entsorgen kann.
         Ein Hintergrund, der weder Farbe noch Textur ist, laesst ihn weg; unsere Kugel fuellt das Bild ohnehin. */
      us.background = { atelier: true };
      Z.umgebung = pm.fromScene(us, 0.03); Z.welt.environment = Z.umgebung.texture;
      kg.dispose(); km.dispose(); lg.dispose(); lm.dispose(); pm.dispose();
    } catch (e) { fehler('umgebung', e); }
  }
  function starteBuehne() {
    var c = document.createElement('canvas'), r = null;
    if (Z.opt._ohneWebgl) return false;
    if (Z.buehneSteht) return true;                                 // „Noch einmal" nach einem Fehler beim Bau der Ansicht: die Buehne ist schon da
    try { r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }); } catch (e) { r = null; }
    if (!r || !r.getContext()) return false;
    Z.renderer = r; Z.canvas = c;
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
    r.setClearColor(0x000000, 0);
    /* Startqualitaet: vorsichtig schaetzen, die Regelung korrigiert in den ersten Sekunden */
    var kerne = navigator.hardwareConcurrency || 4, sp = navigator.deviceMemory || 4, fein = window.matchMedia && window.matchMedia('(pointer:fine)').matches;
    var stufe = fein && kerne >= 4 ? 2 : (kerne >= 8 && sp >= 6 ? 2 : (kerne >= 4 ? 1 : 0));
    var dprMax = Math.min(2, window.devicePixelRatio || 1), di = 0, i;
    for (i = 0; i < DPR_STUFEN.length; i++) if (DPR_STUFEN[i] <= Math.min(dprMax, stufe === 2 ? 2 : 1.5) + 0.01) di = i;
    Z.q = { stufe: stufe, teilchen: [0.35, 0.7, 1][stufe], schatten: stufe === 2, seg: function (n) { return Math.max(3, Math.round(n * [0.5, 0.75, 1][Z.q.stufe])); } };
    Z.regel = { di: di, dprMax: dprMax, ema: 16, langsam: 0, schnell: 0, ruhe: 2, sperre: 0, gesperrtAb: 99, dichte: 1 };
    if (Z.fest) {
      if (Z.fest.stufe !== undefined) { Z.q.stufe = Z.fest.stufe; Z.q.teilchen = [0.35, 0.7, 1][Z.fest.stufe]; Z.q.schatten = Z.fest.stufe === 2; }
      if (Z.fest.schatten !== undefined) Z.q.schatten = !!Z.fest.schatten;
    }
    r.shadowMap.enabled = !!Z.q.schatten; r.shadowMap.type = THREE.PCFSoftShadowMap;

    v1 = new THREE.Vector3(); v2 = new THREE.Vector3(); v3 = new THREE.Vector3(); vOrt = new THREE.Vector3(); vAuf = new THREE.Vector3(0, 1, 0);
    farbA = new THREE.Color(); farbB = new THREE.Color();
    var s = Z.welt = new THREE.Scene();
    s.fog = new THREE.Fog(0x0b1a16, 5, 30);
    Z.kamera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);
    Z.himmel = new THREE.HemisphereLight(0xdff0e6, 0x16261e, 0.5);
    Z.haupt = new THREE.DirectionalLight(0xfff3dc, 1.25); Z.haupt.position.set(-3.2, 7, 4.2);
    Z.kante = new THREE.DirectionalLight(0xbfe6ff, 0.9);
    Z.fuell = new THREE.DirectionalLight(0xcfe8c8, 0.28);
    s.add(Z.himmel); s.add(Z.haupt); s.add(Z.haupt.target); s.add(Z.kante); s.add(Z.kante.target); s.add(Z.fuell); s.add(Z.fuell.target);
    if (Z.q.schatten) {
      Z.haupt.castShadow = true; Z.haupt.shadow.mapSize.set(1024, 1024); Z.haupt.shadow.bias = -0.0015; Z.haupt.shadow.normalBias = 0.02; Z.haupt.shadow.radius = 3;
      var sc = Z.haupt.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 1; sc.far = 24;
    }
    himmel();
    /* Staub im Licht */
    var n = Math.round(260 * Z.q.teilchen), pos = new Float32Array(n * 3), zf = A.H.zufall(4711);
    for (i = 0; i < n; i++) { pos[i * 3] = (zf() - 0.5) * 2; pos[i * 3 + 1] = (zf() - 0.5) * 2; pos[i * 3 + 2] = (zf() - 0.5) * 2; }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var st = A.H.schein({}).material.map;
    Z.staubMat = new THREE.PointsMaterial({ size: 0.05, map: st, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff0cf, sizeAttenuation: true, fog: false });
    Z.staub = new THREE.Points(sg, Z.staubMat); Z.staub.frustumCulled = false; Z.staub.renderOrder = 9; s.add(Z.staub);

    Z.dom.buehne.appendChild(c);
    an(c, 'webglcontextlost', function (e) { e.preventDefault(); if (Z && !Z.schliesst) { cancelAnimationFrame(Z.raf); Z.raf = 0; Z.verloren = true; c.style.visibility = 'hidden'; ohneGrafik(); } });      // sonst stuende da eine weisse Flaeche
    an(c, 'webglcontextrestored', function () {
      if (!Z || !Z.verloren || Z.ohne3d) return;
      Z.verloren = false; c.style.visibility = ''; himmel(); Z.letzt = performance.now(); Z.massNeu = true;
      if (!Z.steht && !Z.raf) Z.raf = requestAnimationFrame(schleife);
    });
    Z.cam = { x: 0, y: 0, z: 0, abstand: 5, winkel: 0, hoehe: 15 };
    Z.ziel = { x: 0, y: 0, z: 0, abstand: 5, winkel: 0, hoehe: 15 };
    Z.zug = { finger: {}, zahl: 0, vw: 0, vh: 0, letzteBeruehrung: -99, tippZeit: 0, tippX: 0, tippY: 0, bewegt: 0, zugEnde: 0, d0: 0, mx: 0, my: 0 };
    Z.versatz = { x: 0, y: 0, zx: 0, zy: 0 };
    gesten();
    return Z.buehneSteht = true;
  }

  /* ================================================================ Szenen bauen und aufraeumen */
  /** `leise`: im Voraus gebaut. Dann bleibt alles kalt, und `vorarbeit` bringt es Stueck fuer Stueck auf die Grafik. */
  function baueSzene(id, leise) {
    if (Z.gebaut[id]) return Z.gebaut[id];
    var def = SZ[id]; if (!def) return null;
    var H = A.H, t0 = performance.now(), gruppe = new THREE.Group(), ret = null, inst;
    H.q = Z.q;
    var w = {
      THREE: THREE, gruppe: gruppe, H: H, q: Z.q, rnd: H.zufall(samenAus(id)), t: t, ruhig: Z.ruhig, regler: {},
      sag: function (k) { if (Z && Z.inst === inst && !(Z.modus && Z.modus.art === 'reise')) sag(k); },      // auf einer Reise sagt es schon der Satz
      stimmung: function (o) { if (!Z) return; inst.stimmung = { hell: o && o.hell !== undefined ? o.hell : 1, ton: (o && o.ton) || null }; if (Z.inst === inst) Z.stimmung = inst.stimmung; }
    };
    var k; for (k in Z.startRegler) if (Object.prototype.hasOwnProperty.call(Z.startRegler, k)) w.regler[k] = Z.startRegler[k];
    inst = { id: id, def: def, gruppe: gruppe, w: w, ret: null, teile: [], stimmung: { hell: 1, ton: null }, bauMs: 0, dreiecke: 0 };
    try { ret = def.baue(w) || {}; } catch (e) { fehler('baue ' + id, e); raeume(gruppe); return null; }
    inst.ret = ret;
    var ka = ret.kamera || {};
    inst.start = {
      x: (ka.auf || [0, 0, 0])[0], y: (ka.auf || [0, 0, 0])[1], z: (ka.auf || [0, 0, 0])[2], abstand: ka.abstand || 6, winkel: ka.winkel || 0, hoehe: ka.hoehe === undefined ? 15 : ka.hoehe
    };
    inst.grenzen = {
      min: ka.min || inst.start.abstand * 0.35, max: ka.max || inst.start.abstand * 1.8, hoeheMin: ka.hoeheMin === undefined ? 2 : ka.hoeheMin, hoeheMax: ka.hoeheMax === undefined ? 80 : ka.hoeheMax,
      radius: ka.schwenk === undefined ? inst.start.abstand * 0.4 : ka.schwenk, boden: ka.boden, rundum: !!ka.rundum, nebel: ka.nebel || [0.6, 2.6]
    };
    var liste = ret.teile || [], i;
    for (i = 0; i < liste.length; i++) inst.teile.push({ def: liste[i], id: liste[i].id, x: 0, y: 0, tiefe: 0, sicht: false, blass: false, breite: 0, hoch: 0, links: false, ohne: false, knopf: null, ort: new THREE.Vector3() });
    /* Regler: Startwerte einmal anwenden — die Szene hat so nur EINEN Weg, einen Wert zu setzen */
    var rg = ret.regler || [];
    for (i = 0; i < rg.length; i++) {
      var wert = w.regler[rg[i].id]; if (wert === undefined) wert = rg[i].start;
      wert = reglerWert(rg[i], wert); w.regler[rg[i].id] = wert;
      try { rg[i].wechsel(wert, w); } catch (e2) { fehler('regler ' + rg[i].id, e2); }
    }
    pruefeDa(inst);
    gruppe.visible = false; Z.welt.add(gruppe);
    gruppe.updateMatrixWorld(true);
    Z.welt.traverse(function (o) { if (o.isLight) o.layers.enable(WARM); });
    inst.dreiecke = zaehle(gruppe);
    if (leise) { inst.kalt = []; gruppe.traverse(function (o) { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) inst.kalt.push(o); }); }
    else {
      /* Ein Programm gilt fuer eine bestimmte Zahl Lichter, und manche Ansicht bringt eigene mit: Uebersetzt wird darum, waehrend nur sie in der Welt steht */
      var weg = []; for (k in Z.gebaut) if (Object.prototype.hasOwnProperty.call(Z.gebaut, k) && Z.gebaut[k].gruppe.parent) { weg.push(Z.gebaut[k].gruppe); Z.welt.remove(Z.gebaut[k].gruppe); }
      gruppe.visible = true; try { Z.renderer.compile(Z.welt, Z.kamera); } catch (e3) { fehler('compile', e3); }
      gruppe.visible = false; for (i = 0; i < weg.length; i++) Z.welt.add(weg[i]);
    }
    inst.bauMs = Math.round(performance.now() - t0);
    Z.gebaut[id] = inst;
    return inst;
  }
  /** Manche Teile gibt es nur in einem bestimmten Zustand (Laub nicht im Winter): `nur: { regler: wert | [werte] | { von, bis } }`, oder eine Liste davon — eines genuegt. */
  function gilt(b, w) {
    for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) { var v = b[k]; if (Array.isArray(v) ? v.indexOf(w[k]) < 0 : v && typeof v === 'object' ? w[k] < v.von || w[k] > v.bis : v !== w[k]) return false; }
    return true;
  }
  function istDa(p, w) { var n = p.def.nur, i; if (!n) return true; if (!Array.isArray(n)) return gilt(n, w); for (i = 0; i < n.length; i++) if (gilt(n[i], w)) return true; return false; }
  function pruefeDa(inst) { for (var i = 0; i < inst.teile.length; i++) inst.teile[i].da = istDa(inst.teile[i], inst.w.regler); }
  /** Wer ein Teil waehlt, das es gerade nicht gibt, bekommt zuerst den Zustand, in dem es da ist. */
  function stelleHer(p) {
    var n = p.def.nur, b = Array.isArray(n) ? n[0] : n, w = Z.inst.w.regler, k, v; Z.stelltHer = true;
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) { v = b[k]; if (Array.isArray(v)) { if (v.indexOf(w[k]) < 0) stelle(k, v[0]); } else if (v && typeof v === 'object') stelle(k, klemm(w[k], v.von, v.bis)); else stelle(k, v); }
    Z.stelltHer = false;
  }
  function reglerWert(r, w) {
    var i;
    if (r.art === 'schalter') return w === true || w === 'true' || w === 1 || w === '1' || w === 'an';
    if (r.art === 'schieber') { w = Number(w); if (isNaN(w)) w = r.start; return klemm(w, r.min === undefined ? 0 : r.min, r.max === undefined ? 1 : r.max); }
    for (i = 0; i < (r.werte || []).length; i++) if (r.werte[i].id === w) return w;
    return r.start;
  }
  function zaehle(g) {
    var n = 0;
    g.traverse(function (o) {
      if (!o.geometry || !(o.isMesh)) return;
      var c = o.geometry.index ? o.geometry.index.count : (o.geometry.attributes.position ? o.geometry.attributes.position.count : 0);
      n += c / 3 * (o.isInstancedMesh ? o.count : 1);
    });
    return Math.round(n);
  }
  var TEXFELDER = ['map', 'bumpMap', 'normalMap', 'emissiveMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'aoMap'];
  function raeume(g) {
    g.traverse(function (o) {
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      var m = o.material, i, j;
      if (m) {
        m = Array.isArray(m) ? m : [m];
        for (i = 0; i < m.length; i++) { for (j = 0; j < TEXFELDER.length; j++) if (m[i][TEXFELDER[j]] && m[i][TEXFELDER[j]].dispose) m[i][TEXFELDER[j]].dispose(); if (m[i].dispose) m[i].dispose(); }
      }
      if (o.isInstancedMesh && o.dispose) o.dispose();
    });
    if (g.parent) g.parent.remove(g);
  }
  function verwirf(id) {
    var inst = Z.gebaut[id]; if (!inst) return;
    try { if (inst.ret && inst.ret.weg) inst.ret.weg(); } catch (e) { fehler('weg ' + id, e); }
    raeume(inst.gruppe); delete Z.gebaut[id];
  }
  /** Behaelt nur, was gleich wieder gebraucht wird: die Szene selbst, ihre Eltern auf dem Weg und ein vorgebautes Ziel. */
  function lichte(behalte) {
    var k; for (k in Z.gebaut) if (Object.prototype.hasOwnProperty.call(Z.gebaut, k) && behalte.indexOf(k) < 0) verwirf(k);
  }

  /* ================================================================ Szene aktivieren: Knoepfe, Blatt, Regler, Legende */
  function aktiviere(inst, alt) {
    if (Z.regel) { Z.regel.rechnet = false; Z.regel.probe = null; Z.regel.verdacht = Z.regel.unten = Z.regel.pruefe = 0; }      // was in der einen Ansicht bremst, sagt nichts ueber die andere
    Z.tausch = 4;                                                   // die Bilder rund um einen Tausch dauern auf jedem Telefon einmal laenger
    var d = Z.dom, i;
    if (alt) alt.gruppe.visible = false;
    if (Z.teil) hebeHervor(null);
    Z.inst = inst; Z.teil = null; Z.folge = null; Z.stimmung = inst.stimmung; Z.setze = 40;
    inst.gruppe.visible = true;
    if (inst.ret.folge) { try { inst.ret.folge(null); } catch (e) { fehler('folge', e); } }
    if (inst.ret.zeigen) { try { inst.ret.zeigen(null); } catch (e2) { fehler('zeigen', e2); } }
    /* Kamera auf den Startblick */
    var s = inst.start; setzeKamera(s.x, s.y, s.z, s.abstand, s.winkel, s.hoehe, true);
    Z.zug.vw = Z.zug.vh = 0; Z.dreh = { basis: s.winkel, phase: 0, aktiv: false };
    Z.mass0 = Math.log(inst.def.breite || 1) / Math.LN10;
    /* Teile-Knoepfe */
    while (d.teile.firstChild) d.teile.removeChild(d.teile.firstChild);
    var ent = Z.sp.entdeckt[inst.id] || {};
    for (i = 0; i < inst.teile.length; i++) baueTeilKnopf(inst, inst.teile[i], !!ent[inst.teile[i].id]);
    d.teile.classList.toggle('ga-ohnenamen', !Z.namen);
    /* Kopf */
    var pf = t(inst.def.reihe === 'pilz' ? 'k_pilz' : 'k_pflanze');
    d.pfad.textContent = t('k_atelier') + ' · ' + pf;
    d.ktitel.textContent = t(inst.def.titel);
    d.wurzel.setAttribute('aria-label', t('k_atelier') + ': ' + t(inst.def.titel));
    baueStoffe(inst); baueRegler(inst);
    zeigeKarte();
    if (Z.menueAuf) menueSeite(Z.menueSeite);                       // die offene Liste nennt sonst noch die Teile der alten Ansicht
    d.blatt.style.visibility = ''; d.mass.style.visibility = '';
    Z.massNeu = true; Z.legeNeu = true;
    Z.sp.letzte = inst.id; merke();
    melde('szene', { szene: inst.id }); stand();
    /* Nachbarn im Hintergrund holen (nur die Datei, kein Bau): so weiss „Hineingehen", ob es das Ziel gibt */
    var gesehen = {};
    for (i = 0; i < inst.teile.length; i++) { var z = inst.teile[i].def.tiefer; if (z && !gesehen[z]) { gesehen[z] = 1; holeNachbar(z); } }
    if (inst.def.eltern) holeNachbar(inst.def.eltern);
  }
  function holeNachbar(id) { var s = Z; szeneLaden(id).then(function () { if (Z === s && Z.inst) { stand(); if (Z.teil && Z.teil.def.tiefer === id) zeigeKarte(); } }); }      // eine Ansicht mehr darueber: eine Stufe mehr

  function baueTeilKnopf(inst, p, gesehen) {
    var b = el('button', 'ga-teil ga-fort'), name = t(p.def.titel);
    b.type = 'button';
    b.setAttribute('aria-label', name + (p.def.tiefer ? ' – ' + t('k_tiefer') : ''));
    if (p.def.tiefer) b.classList.add('ga-tief');
    if (gesehen) b.classList.add('ga-gesehen');
    b.appendChild(el('span', 'ga-punkt')); p.nameEl = el('span', 'ga-name', name); b.appendChild(p.nameEl);
    an(b, 'click', function () {
      if (!Z || Z.flug) return;
      if (Z.zug && Z.zug.zugEnde && performance.now() - Z.zug.zugEnde < 350) return;      // das war ein Zug ueber den Punkt hinweg, kein Tipp
      if (Z.modus && Z.modus.art === 'finde') findeTipp(p); else waehle(p);
    });
    Z.dom.teile.appendChild(b); p.knopf = b; p.breite = 0;
  }

  /** Ein umbrochener Name ist so breit wie seine laengste Zeile, nicht so breit wie erlaubt. */
  function nameMass(p) {
    var e = p.nameEl, b; e.style.width = '';
    if (e.offsetHeight > 36) { var s = document.createRange(); s.selectNodeContents(e); b = s.getBoundingClientRect().width; if (b > 0) e.style.width = Math.ceil(b) + 23 + 'px'; }
    p.breite = e.offsetWidth; p.hoch = e.offsetHeight;
  }
  function chip(text, farbe) {
    var b = el('button', 'ga-chip'), s = el('span'); b.type = 'button';
    if (farbe) { var f = el('i', 'ga-farbe'); f.style.background = farbe; s.appendChild(f); }
    s.appendChild(document.createTextNode(text)); b.appendChild(s); return b;
  }
  /** Liegt rechts in der Reihe noch etwas, verblasst ihr Rand. */
  function reihenrand(r) { r.classList.toggle('ga-weiter', !r.hidden && r.scrollWidth - r.clientWidth - r.scrollLeft > 6); }
  function textrand() { [Z.dom.text, Z.dom.karte].forEach(function (x) { x.classList.toggle('ga-weiter', x.scrollHeight - x.clientHeight - x.scrollTop > 3); x.classList.toggle('ga-davor', x.scrollTop > 3); }); }
  /** Bleiben neben dem Hinweis keine drei Zeilen Text, rollt die ganze Karte. Nimmt er mehr als die Haelfte davon, klebt er nicht oben, sondern rollt mit. */
  function passe() {
    var d = Z.dom, b = d.blatt.classList, x = d.text, k = d.karte, gelesen = k.scrollTop; b.remove('ga-eng', 'ga-lose');
    if (d.hinweis.parentNode !== d.fuss || x.scrollHeight - x.clientHeight <= 3 || x.clientHeight >= 2.8 * (parseFloat(getComputedStyle(d.satz).lineHeight) || 21)) return;
    b.add('ga-eng'); b.toggle('ga-lose', d.hinweis.offsetHeight * 2 > k.clientHeight); k.scrollTop = gelesen;                          // wer schon gescrollt hat, liest an derselben Stelle weiter (Chromium merkt sie sich selbst, darauf soll es nicht ankommen)
  }
  function baueStoffe(inst) {
    var d = Z.dom.stoffe, liste = inst.ret.stoffe || [], i;
    while (d.firstChild) d.removeChild(d.firstChild);
    d.hidden = !liste.length || !inst.ret.folge;
    inst.stoffChips = {};
    for (i = 0; i < liste.length; i++) (function (st) {
      var name = t('k_s_' + st), b = chip(name, A.H.farbe[st] || '#fff');
      b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', t('k_folge', name));
      an(b, 'click', function () { if (!Z.modus || Z.modus.art !== 'reise') folge(Z.folge === st ? null : st); });
      d.appendChild(b); inst.stoffChips[st] = b;
    })(liste[i]);
  }
  function folge(st) {
    var inst = Z.inst, k; if (!inst) return;
    Z.folge = st || null; Z.setze = 40;
    for (k in inst.stoffChips) if (Object.prototype.hasOwnProperty.call(inst.stoffChips, k)) inst.stoffChips[k].setAttribute('aria-pressed', k === Z.folge ? 'true' : 'false');
    if (inst.ret.folge) { try { inst.ret.folge(Z.folge); } catch (e) { fehler('folge', e); } }
    melde('folge', { szene: inst.id, stoff: Z.folge });
  }
  function baueRegler(inst) {
    var d = Z.dom.regler, liste = inst.ret.regler || [], i;
    while (d.firstChild) d.removeChild(d.firstChild);
    d.hidden = !liste.length; inst.reglerEl = {}; d.classList.toggle('ga-viele', liste.length > 2);
    for (i = 0; i < liste.length; i++) (function (r) {
      var wert = inst.w.regler[r.id], name = t(r.titel), g, j;
      if (r.art === 'schalter') {
        g = chip(name); g.setAttribute('aria-pressed', wert ? 'true' : 'false');
        an(g, 'click', function () { stelle(r.id, !inst.w.regler[r.id]); });
        inst.reglerEl[r.id] = { art: r.art, el: g };
      } else if (r.art === 'schieber') {
        g = el('div', 'ga-gruppe ga-zug'); var lb = el('label', '', name), inp = el('input'); inp.type = 'range';
        inp.min = r.min === undefined ? 0 : r.min; inp.max = r.max === undefined ? 1 : r.max; inp.step = r.schritt === undefined ? 'any' : r.schritt; inp.value = wert;
        inp.id = 'ga-r-' + r.id; lb.htmlFor = inp.id; inp.setAttribute('aria-label', name);
        an(inp, 'input', function () { stelle(r.id, Number(inp.value), true); });
        g.appendChild(lb); g.appendChild(inp);
        var zahl = r.wert ? el('span', 'ga-zahl') : null; if (zahl) { zahl.setAttribute('aria-hidden', 'true'); g.appendChild(zahl); }
        inst.reglerEl[r.id] = { art: r.art, el: inp, zahl: zahl, r: r }; sagWert(inst.reglerEl[r.id], wert);
      } else {
        g = el('fieldset', 'ga-gruppe'); g.appendChild(el('legend', '', name)); var kn = {};
        for (j = 0; j < (r.werte || []).length; j++) (function (wt) {
          var b = chip(t(wt.titel)); b.setAttribute('aria-pressed', wt.id === wert ? 'true' : 'false');
          an(b, 'click', function () { stelle(r.id, wt.id); }); g.appendChild(b); kn[wt.id] = b;
        })(r.werte[j]);
        inst.reglerEl[r.id] = { art: 'wahl', knoepfe: kn };
      }
      d.appendChild(g);
    })(liste[i]);
  }
  /** Was am Schieber steht und was der Bildschirmleser sagt: der Wert in Worten der Ansicht, sonst der Anteil. */
  function sagWert(e, v) {
    var r = e.r, a = r.min === undefined ? 0 : r.min, b = r.max === undefined ? 1 : r.max, s = r.wert ? t(r.wert, Math.round(v)) : Math.round((v - a) / (b - a) * 100) + ' %';
    e.el.setAttribute('aria-valuetext', s); if (e.zahl) e.zahl.textContent = s;
  }
  /** Setzt einen Regler (von der Oberflaeche, aus einer Reise oder vom Pruefstand). */
  function stelle(id, wert, vomSchieber) {
    var inst = Z.inst, liste = (inst && inst.ret.regler) || [], i, r = null, k;
    for (i = 0; i < liste.length; i++) if (liste[i].id === id) r = liste[i];
    if (!r) return;
    wert = reglerWert(r, wert);
    if (inst.w.regler[id] === wert && !vomSchieber) return;
    inst.w.regler[id] = wert;
    var e = inst.reglerEl[id];
    if (e) {
      if (e.art === 'schalter') e.el.setAttribute('aria-pressed', wert ? 'true' : 'false');
      else if (e.art === 'schieber') { if (!vomSchieber) e.el.value = wert; sagWert(e, wert); }
      else for (k in e.knoepfe) if (Object.prototype.hasOwnProperty.call(e.knoepfe, k)) e.knoepfe[k].setAttribute('aria-pressed', k === wert ? 'true' : 'false');
    }
    try { r.wechsel(wert, inst.w); } catch (x) { fehler('regler ' + id, x); }
    pruefeDa(inst); Z.legeNeu = true; Z.setze = 40;
    if (Z.teil && !Z.teil.da && !Z.stelltHer) waehle(null);
    if (!vomSchieber) melde('regler', { szene: inst.id, regler: id, wert: wert });
  }

  /* ================================================================ Das Blatt: Karte fuer Szene, Teil, Reise, Finde */
  function knopf(text, klasse, fn, symbol) {
    var b = el('button', 'ga-knopf ' + klasse); b.type = 'button';
    if (symbol === 'zurueck') b.appendChild(bild('zurueck'));
    b.appendChild(el('span', '', text));
    if (symbol && symbol !== 'zurueck') b.appendChild(bild(symbol));
    an(b, 'click', fn); return b;
  }
  function leereFuss() { var f = Z.dom.fuss; while (f.firstChild) f.removeChild(f.firstChild); }
  function zeigeKarte() {
    var d = Z.dom, inst = Z.inst, p = Z.teil, m = Z.modus;
    if (!inst) return;
    leereFuss(); d.mehr.hidden = true; d.blatt.classList.remove('ga-offen'); d.text.scrollTop = d.karte.scrollTop = 0;
    /* Bei jedem Pilz steht im Ueberblick, was das Modell nicht kann — im Kern, damit es keine Szene vergisst */
    if (!p && !m && inst.def.reihe === 'pilz') { d.hinweis.textContent = t('k_pilz_hinweis'); d.fuss.appendChild(d.hinweis); }
    d.fuss.classList.toggle('ga-mit', d.hinweis.parentNode === d.fuss);
    if (m && m.art === 'reise') { karteReise(); Z.massNeu = true; return; }
    if (m && m.art === 'finde') { karteFinde(); Z.massNeu = true; return; }
    var mehrText = '';
    if (p) {
      d.zeile.textContent = t(inst.def.titel);
      d.titel.textContent = t(p.def.titel); d.satz.textContent = t(p.def.satz); mehrText = p.def.mehr ? t(p.def.mehr) : '';
    } else {
      var n = inst.teile.length, e = 0, ent = Z.sp.entdeckt[inst.id] || {}, i;
      for (i = 0; i < n; i++) if (ent[inst.teile[i].id]) e++;
      d.zeile.textContent = n ? t('k_entdeckt', e, n) : '';
      d.titel.textContent = t(inst.def.titel); d.satz.textContent = t(inst.def.satz); mehrText = inst.def.mehr ? t(inst.def.mehr) : '';
    }
    d.mehr.textContent = mehrText;
    if (p) { var ub = knopf(t('k_ueberblick'), 'ga-neben ga-kurz', function () { waehle(null); }, 'zurueck'); ub.setAttribute('aria-label', t('k_ueberblick')); d.fuss.appendChild(ub); }
    if (mehrText) {
      var mb = knopf(t('k_mehr'), 'ga-neben', function () {
        d.mehr.hidden = !d.mehr.hidden; d.blatt.classList.toggle('ga-offen', !d.mehr.hidden); mb.setAttribute('aria-expanded', d.mehr.hidden ? 'false' : 'true');
        mb.firstChild.textContent = t(d.mehr.hidden ? 'k_mehr' : 'k_weniger'); passe(); Z.massNeu = true;
        if (!d.mehr.hidden) { d.text.scrollTop = d.satz.offsetHeight; d.karte.scrollTop = d.mehr.offsetTop - (d.blatt.classList.contains('ga-lose') ? 8 : d.hinweis.offsetHeight); }      // es rollt immer nur eines von beiden
      });
      mb.setAttribute('aria-expanded', 'false'); d.fuss.appendChild(mb);
    }
    if (p && p.def.tiefer) {
      var ziel = p.def.tiefer, gibt = !!SZ[ziel] || !FEHLT[ziel];
      var hb = knopf(t(gibt ? 'k_hinein' : 'k_folgt'), 'ga-haupt ga-rein', function () { hinein(p); }, gibt ? 'hinein' : null);
      if (!gibt) hb.disabled = true;
      d.fuss.appendChild(hb);
    }
    passe(); Z.massNeu = true;
  }

  /** Waehlt ein Teil (oder mit null: zurueck zum Ueberblick). */
  function waehle(p, opt) {
    var inst = Z.inst; if (!inst) return;
    if (Z.flug) { Z.flug.dann = p; return; }                        // unterwegs aus der Liste gewaehlt: gemerkt bis zur Landung
    opt = opt || {};
    if (p && !p.da) stelleHer(p);
    if (Z.teil && Z.teil.knopf) Z.teil.knopf.classList.remove('ga-gewaehlt');
    Z.teil = p || null; Z.wunsch = null; hebeHervor(Z.teil);
    Z.dreh.aktiv = false; Z.zug.letzteBeruehrung = Z.zeit;
    if (p) {
      p.knopf.classList.add('ga-gewaehlt', 'ga-gesehen');
      var ent = Z.sp.entdeckt[inst.id] = Z.sp.entdeckt[inst.id] || {};
      if (!ent[p.id]) { ent[p.id] = 1; merke(); }
      var b = p.def.blick || {}, o = ortVon(p, v1), g = inst.grenzen;
      var auf = b.auf || [o.x, o.y, o.z];
      setzeKamera(auf[0], auf[1], auf[2], klemm(b.abstand || Math.max(g.min, inst.start.abstand * 0.62), g.min * 0.5, g.max),
        b.winkel === undefined ? Z.ziel.winkel : naechster(b.winkel, Z.ziel.winkel), b.hoehe === undefined ? Z.ziel.hoehe : b.hoehe, Z.ruhig || opt.sofort);
      melde('teil', { szene: inst.id, teil: p.id });
      /* Das Ziel schon bauen, solange die Person liest: dann ruckelt der Flug nicht */
      if (p.def.tiefer && !Z.steht) { var s = Z; spaeter(function () { if (Z === s && Z.teil === p && !Z.flug) wuensche(p.def.tiefer, function () { return Z.teil === p; }); }, 500); }
    } else {
      var st = inst.start; setzeKamera(st.x, st.y, st.z, st.abstand, naechster(st.winkel, Z.ziel.winkel), st.hoehe, Z.ruhig || opt.sofort);
      Z.dreh.basis = st.winkel;
    }
    try { if (inst.ret.zeigen) inst.ret.zeigen(p ? p.id : null); } catch (e) { fehler('zeigen', e); }
    if (!opt.still) zeigeKarte();
    Z.legeNeu = true; Z.setze = 40; stand();
  }
  /* ---------------- Leerlauf: vorarbeiten, solange nichts fliegt und niemand zieht ----------------
     Je Bild ein kleines Stueck: zuerst die Oberflaechen, die die naechste Ansicht braucht, dann ihr Bau (sobald die Kamera ruht), danach Teil fuer Teil Programme, Texturen und Formen
     auf die Grafik. So steht beim Hineingehen alles bereit, und das Bild haelt beim Lesen nicht an. Ohne Wunsch rechnet er die uebrigen Oberflaechen voraus. */
  var WARM = 7;                                                   // eigene Ebene der Kamera: beim Aufwaermen sieht sie nur das eine Teil und die Lichter
  function wuensche(id, gilt) { var s = Z; szeneLaden(id).then(function (ok) { if (ok && Z === s && Z.inst && !Z.flug && gilt()) Z.wunsch = id; }); }
  function ruht() {
    var c = Z.cam, z = Z.ziel; if (Z.zeit - Z.zug.letzteBeruehrung < 0.5) return false;
    return Math.abs(z.winkel - c.winkel) < 0.5 && Math.abs(z.hoehe - c.hoehe) < 0.5 && Math.abs(Math.log(z.abstand / c.abstand)) < 0.012 && Math.abs(z.x - c.x) + Math.abs(z.y - c.y) + Math.abs(z.z - c.z) < 0.012 * c.abstand;
  }
  function vorarbeit() {
    if (Z.steht || Z.flug || Z.zug.zahl || Z.verloren || Z.misst || Z.ohneVorarbeit || Z.zeit < 0.8) return;
    var w = Z.wunsch, inst = w && Z.gebaut[w], def = w && SZ[w], mal = klemm(Z.takt / 0.02, 1, 12);      // kommen die Bilder selten, darf je Bild mehr getan werden: Sonst laege die naechste Ansicht auf einem langsamen Telefon erst nach einer Minute bereit
    if (inst && inst.kalt && inst.kalt.length) { var t0 = performance.now(); do waerme(inst); while (inst.kalt.length && performance.now() - t0 < 5 * mal); Z.nebenbei = true; return; }
    if ((def && !inst || Z.zeit > 4) && A.H.vorrat(2.5 * mal, def && !inst ? def.flaechen || [] : null)) { Z.nebenbei = true; return; }   // ohne Wunsch erst nach vier Sekunden: Bis dahin misst `regle`, was das Geraet schafft
    if (def && !inst && ruht()) { lichte(Z.pfad.map(function (x) { return x.szene; }).concat([Z.inst.id])); if (!baueSzene(w, true)) Z.wunsch = null; Z.letzt = performance.now(); Z.nebenbei = true; }
  }
  /** Zeichnet EIN Teil der kommenden Ansicht in einen einzigen Bildpunkt, bevor das richtige Bild darueber kommt: Programm, Texturen und Form liegen danach auf der Grafik. */
  function waerme(inst) {
    var o = inst.kalt.shift(), r = Z.renderer, k = Z.kamera, sieb = o.frustumCulled, jetzt = Z.inst.gruppe;
    o.layers.enable(WARM); o.frustumCulled = false; jetzt.visible = false; inst.gruppe.visible = true; k.layers.set(WARM); r.setScissorTest(true); r.setScissor(0, 0, 1, 1);
    try { r.render(Z.welt, k); } catch (e) { fehler('waerme ' + inst.id, e); inst.kalt.length = 0; }
    r.setScissorTest(false); k.layers.set(0); inst.gruppe.visible = false; jetzt.visible = true; o.frustumCulled = sieb; o.layers.disable(WARM);
  }
  function naechster(w, bezug) { var d = (w - bezug) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return bezug + d; }
  function ortVon(p, ziel) {
    var o = p.def.ort;
    if (!o) return ziel.set(0, 0, 0);
    if (o.isVector3) return ziel.copy(o);
    if (o.isObject3D) return o.getWorldPosition(ziel);
    if (typeof o === 'function') { var r = o(ziel); return r && r.isVector3 ? (r === ziel ? ziel : ziel.copy(r)) : ziel; }
    if (o.length === 3) return ziel.set(o[0], o[1], o[2]);
    return ziel.set(0, 0, 0);
  }

  /* Hervorheben: die Materialien der Objekte in `hell` pulsieren leicht. Vorher merken, danach genau zuruecksetzen. */
  function hebeHervor(p) {
    var i, h = Z.hell || [];
    for (i = 0; i < h.length; i++) { h[i].m.emissive.copy(h[i].e); h[i].m.emissiveIntensity = h[i].i; }
    Z.hell = [];
    if (!p || !p.def.hell) return;
    var liste = p.def.hell, gesehen = [];
    for (i = 0; i < liste.length; i++) if (liste[i] && liste[i].traverse) liste[i].traverse(function (o) {
      var m = o.material; if (!m) return; m = Array.isArray(m) ? m : [m];
      for (var j = 0; j < m.length; j++) if (m[j].emissive && gesehen.indexOf(m[j]) < 0) {
        gesehen.push(m[j]);
        var e = { m: m[j], e: m[j].emissive.clone(), i: m[j].emissiveIntensity, ziel: new THREE.Color() };
        /* Zielton: eigene Farbe, etwas waermer — nie Neon */
        e.ziel.copy(m[j].color).lerp(farbA.set(0xfff0b0), 0.35);
        e.schwarz = e.e.r + e.e.g + e.e.b < 0.02;
        Z.hell.push(e);
      }
    });
  }

  /* ================================================================ Kamera */
  function setzeKamera(x, y, z, abstand, winkel, hoehe, sofort) {
    var zl = Z.ziel, c = Z.cam;
    zl.x = x; zl.y = y; zl.z = z; zl.abstand = abstand; zl.winkel = winkel; zl.hoehe = hoehe;
    if (sofort) { c.x = x; c.y = y; c.z = z; c.abstand = abstand; c.winkel = winkel; c.hoehe = hoehe; }
  }
  function begrenze() {
    var g = Z.inst.grenzen, s = Z.inst.start, zl = Z.ziel, dx, dy, dz, l;
    zl.abstand = klemm(zl.abstand, g.min * (Z.teil ? 0.5 : 1), g.max);
    zl.hoehe = klemm(zl.hoehe, g.hoeheMin, g.hoeheMax);
    if (!Z.teil) { dx = zl.x - s.x; dy = zl.y - s.y; dz = zl.z - s.z; l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > g.radius) { l = g.radius / l; zl.x = s.x + dx * l; zl.y = s.y + dy * l; zl.z = s.z + dz * l; } }
  }
  function rechneKamera(dt) {
    var c = Z.cam, zl = Z.ziel, k = 1 - Math.exp(-dt * (Z.zug.zahl ? 16 : 5.5)), kam = Z.kamera, g = Z.inst.grenzen;
    if (!Z.flug) {
      begrenze();
      c.x += (zl.x - c.x) * k; c.y += (zl.y - c.y) * k; c.z += (zl.z - c.z) * k;
      c.abstand *= Math.pow(zl.abstand / c.abstand, k);
      c.winkel += (zl.winkel - c.winkel) * k; c.hoehe += (zl.hoehe - c.hoehe) * k;
    }
    var d = c.abstand * Z.passFaktor, w = c.winkel * Math.PI / 180, h = c.hoehe * Math.PI / 180;
    var px = c.x + d * Math.cos(h) * Math.sin(w), py = c.y + d * Math.sin(h), pz = c.z + d * Math.cos(h) * Math.cos(w);
    if (g.boden !== undefined && py < g.boden + 0.04) py = g.boden + 0.04;
    kam.position.set(px, py, pz); v1.set(c.x, c.y, c.z); kam.up.copy(vAuf); kam.lookAt(v1);
    kam.near = Math.max(0.01, d * 0.02); kam.far = d * 6 + 40;
    /* Bildmitte in die freie Flaeche schieben (das Blatt unten verdeckt sonst die Szene) */
    var vs = Z.versatz, kv = 1 - Math.exp(-dt * 7);
    vs.x += (vs.zx - vs.x) * kv; vs.y += (vs.zy - vs.y) * kv;
    if (Z.steht || Z.ruhig) { vs.x = vs.zx; vs.y = vs.zy; }
    kam.setViewOffset(Z.breite, Z.hoch, -vs.x, -vs.y, Z.breite, Z.hoch);
    kam.updateMatrixWorld();
    /* Nebel und Licht wandern mit: die Tiefe bleibt in jedem Massstab gleich */
    var rs = Z.inst.start.abstand * 0.4; Z.welt.fog.near = Math.max(0.05, d - rs * g.nebel[0]); Z.welt.fog.far = d + rs * g.nebel[1];
    Z.kante.position.set(c.x - (px - c.x) * 0.9 + Math.cos(w) * d * 0.5, c.y + d * 0.75, c.z - (pz - c.z) * 0.9 - Math.sin(w) * d * 0.5); Z.kante.target.position.set(c.x, c.y, c.z);
    Z.fuell.position.set(px, py - d * 0.3, pz); Z.fuell.target.position.set(c.x, c.y, c.z);
    var r = Z.inst.start.abstand;
    Z.haupt.position.set(Z.inst.start.x - r * 0.55, Z.inst.start.y + r * 1.25, Z.inst.start.z + r * 0.75); Z.haupt.target.position.set(Z.inst.start.x, Z.inst.start.y, Z.inst.start.z);
    Z.staub.position.set(c.x, c.y, c.z); Z.staub.scale.setScalar(Math.max(c.abstand, r * 0.6) * 0.95); Z.staubMat.size = c.abstand * Z.passFaktor * 0.011;
  }

  /* ================================================================ Gesten (Pointer Events) */
  function gesten() {
    var b = Z.dom.buehne, zg = Z.zug;
    function zwei() { var a = null, c = null, k; for (k in zg.finger) if (Object.prototype.hasOwnProperty.call(zg.finger, k)) { if (!a) a = zg.finger[k]; else if (!c) c = zg.finger[k]; } return [a, c]; }
    /* Auch ein Zug, der auf einem Teile-Punkt beginnt, dreht die Buehne: sonst klebt der Finger an den Punkten fest.
       Darum hoeren Buehne UND Teile-Ebene zu; ob es ein Tipp oder ein Zug war, entscheidet der Weg (zg.zugEnde). */
    var tl = Z.dom.teile;
    function ab(e) {
      if (!Z.inst || Z.flug) return;
      if (e.pointerType === 'mouse' && e.button > 2) return;
      if (e.currentTarget === b) { try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } }
      zg.finger[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: zeitVon(e), schieb: e.button === 2 || e.button === 1 || e.shiftKey };
      zg.zahl++; zg.vw = zg.vh = 0; zg.bewegt = 0; zg.zugEnde = 0; Z.dreh.aktiv = false; zg.letzteBeruehrung = Z.zeit;      // ein neuer Finger: Was er antippt, gilt, auch gleich nach einem Zug
      b.classList.add('ga-zieht');
      if (zg.zahl === 2) { var p = zwei(); zg.d0 = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1; zg.mx = (p[0].x + p[1].x) / 2; zg.my = (p[0].y + p[1].y) / 2; }
    }
    an(b, 'pointerdown', ab); an(tl, 'pointerdown', ab);
    function zieh(e) {
      var f = zg.finger[e.pointerId]; if (!f || !Z.inst || Z.flug) return;
      var dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; zg.bewegt += Math.abs(dx) + Math.abs(dy); zg.letzteBeruehrung = Z.zeit;
      if (zg.zahl === 1) {
        if (f.schieb) schiebe(dx, dy);
        else {
          var gw = -dx * 0.32, gh = dy * 0.26, jetzt = zeitVon(e), zdt = Math.max(0.008, (jetzt - (zg.zeitZug || jetzt - 16)) / 1000); zg.zeitZug = jetzt;
          Z.ziel.winkel += gw; Z.ziel.hoehe += gh;
          zg.vw = klemm(zg.vw * 0.6 + gw / zdt * 0.4, -320, 320); zg.vh = klemm(zg.vh * 0.6 + gh / zdt * 0.4, -200, 200);      // Grad je Sekunde, geglaettet
        }
      } else if (zg.zahl === 2) {
        var p = zwei(), dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
        Z.ziel.abstand *= zg.d0 / dist; zg.d0 = dist;
        schiebe(mx - zg.mx, my - zg.my); zg.mx = mx; zg.my = my;
      }
    }
    an(b, 'pointermove', zieh); an(tl, 'pointermove', zieh);
    function los(e) {
      var f = zg.finger[e.pointerId]; if (!f) return;
      if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 9) zg.zugEnde = performance.now();
      delete zg.finger[e.pointerId]; zg.zahl = Math.max(0, zg.zahl - 1);
      if (!zg.zahl) b.classList.remove('ga-zieht');
      if (zg.zahl === 1) { zg.vw = zg.vh = 0; }
      if (!Z.inst || Z.flug) return;
      var jetzt = zeitVon(e), kurz = jetzt - f.t0 < 320 && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 9;
      if (kurz && zg.zahl === 0 && e.type === 'pointerup') {
        if (jetzt - zg.tippZeit < 340 && Math.hypot(e.clientX - zg.tippX, e.clientY - zg.tippY) < 30) { doppeltipp(); zg.tippZeit = 0; }
        else { zg.tippZeit = jetzt; zg.tippX = e.clientX; zg.tippY = e.clientY; }
        zg.vw = zg.vh = 0;
      }
      if (Z.ruhig || jetzt - (zg.zeitZug || 0) > 90) zg.vw = zg.vh = 0;                // wer vor dem Loslassen stillhaelt, will keinen Schwung
    }
    an(b, 'pointerup', los); an(b, 'pointercancel', los); an(window, 'pointerup', los); an(window, 'pointercancel', los);
    function rad(e) {
      if (!Z.inst || Z.flug) return; e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 30 : 1); Z.ziel.abstand *= Math.exp(klemm(d, -240, 240) * 0.0016); zg.letzteBeruehrung = Z.zeit; Z.dreh.aktiv = false;
    }
    an(b, 'wheel', rad, { passive: false }); an(tl, 'wheel', rad, { passive: false });
  }
  /** Wann der Finger da war, nicht wann wir dazu kamen: Auf einem langsamen Telefon liegt dazwischen ein ganzes Bild. */
  function zeitVon(e) { return e.timeStamp > 0 ? e.timeStamp : performance.now(); }
  /** Verschiebt den Blickpunkt in der Bildebene um dx, dy Bildpunkte. */
  function schiebe(dx, dy) {
    var kam = Z.kamera, c = Z.cam, je = 2 * Math.tan(FOV * Math.PI / 360) * c.abstand * Z.passFaktor / Z.hoch;
    v2.setFromMatrixColumn(kam.matrixWorld, 0); v3.setFromMatrixColumn(kam.matrixWorld, 1);
    Z.ziel.x += (-dx * v2.x + dy * v3.x) * je; Z.ziel.y += (-dx * v2.y + dy * v3.y) * je; Z.ziel.z += (-dx * v2.z + dy * v3.z) * je;
  }
  function doppeltipp() {
    var g = Z.inst.grenzen, s = Z.inst.start;
    if (Z.ziel.abstand <= g.min * 1.15) { if (Z.teil) waehle(null); else setzeKamera(s.x, s.y, s.z, s.abstand, Z.ziel.winkel, Z.ziel.hoehe, Z.ruhig); }
    else Z.ziel.abstand = Math.max(g.min * (Z.teil ? 0.5 : 1), Z.ziel.abstand * 0.6);
  }
  /** Liegt das Atelier zuoberst? Darueber kann eine Rueckfrage der App aufgehen: Dann gehoeren Escape, Tab und Fokus ihr. */
  function obenauf() {
    var o = document.elementFromPoint(Math.round(window.innerWidth / 2), Math.round(window.innerHeight / 2));
    return !o || Z.dom.wurzel.contains(o);
  }
  function taste(e) {
    if (!Z || !Z.dom || !obenauf()) return;
    var k = e.key, ziel = e.target, inFeld = ziel && (ziel.tagName === 'INPUT' || ziel.tagName === 'TEXTAREA' || ziel.tagName === 'SELECT');
    if (k === 'Escape' || k === 'Esc') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && !A.zurueck()) ende(); return; }
    if (k === 'Tab') { fangeTab(e); return; }
    if (inFeld || Z.menueAuf || !Z.inst || Z.flug || e.ctrlKey || e.metaKey || e.altKey) return;
    var zl = Z.ziel, tat = true;
    if (k === 'ArrowLeft') zl.winkel -= 12; else if (k === 'ArrowRight') zl.winkel += 12;
    else if (k === 'ArrowUp') zl.hoehe += 8; else if (k === 'ArrowDown') zl.hoehe -= 8;
    else if (k === '+' || k === '=') zl.abstand *= 0.84; else if (k === '-' || k === '_') zl.abstand *= 1.19;
    else if (k === 'Home' || k === '0') { if (Z.teil) waehle(null); else { var s = Z.inst.start; setzeKamera(s.x, s.y, s.z, s.abstand, naechster(s.winkel, zl.winkel), s.hoehe, Z.ruhig); } }
    else tat = false;
    if (tat) {
      /* Pfeile auf einem Knopf scrollen sonst die Chip-Reihe: nur uebernehmen, wenn die Buehne oder nichts Bedienbares den Fokus hat */
      if (ziel && ziel.tagName === 'BUTTON' && (k === ' ' || k === 'Enter')) return;
      e.preventDefault(); Z.zug.letzteBeruehrung = Z.zeit; Z.dreh.aktiv = false; Z.zug.vw = Z.zug.vh = 0;
    }
  }
  function fangeTab(e) {
    var w = Z.menueAuf ? Z.dom.menue : Z.dom.wurzel, alle = w.querySelectorAll('button,input,[tabindex="0"]'), sicht = [], i;
    for (i = 0; i < alle.length; i++) { var a = alle[i]; if (a.disabled || a.hidden || a.offsetParent === null) continue; if (!Z.menueAuf && Z.dom.menue.contains(a)) continue; if (getComputedStyle(a).visibility === 'hidden') continue; sicht.push(a); }
    if (!sicht.length) return;
    var er = sicht[0], le = sicht[sicht.length - 1], akt = document.activeElement;
    if (e.shiftKey && (akt === er || !w.contains(akt))) { e.preventDefault(); le.focus(); }
    else if (!e.shiftKey && (akt === le || !w.contains(akt))) { e.preventDefault(); er.focus(); }
  }

  /* ================================================================ Masse: freie Flaeche, Massstab-Leiste */
  function messe() {
    var d = Z.dom, w = d.wurzel.clientWidth || window.innerWidth || 360, h = d.wurzel.clientHeight || window.innerHeight || 640;
    Z.breite = w; Z.hoch = h; passe();
    var kopf = d.kopf.offsetHeight || 56, br = d.blatt.getBoundingClientRect(), wr = d.wurzel.getBoundingClientRect();
    var breit = w >= 820 || h <= 430, frei, kerbe = Math.max(0, (parseFloat(getComputedStyle(d.kopf).paddingRight) || 6) - 6);      // quer gehalten liegt rechts vielleicht die Kerbe
    if (breit) frei = { x0: br.right - wr.left + 8, x1: w - kerbe, y0: kopf, y1: h - 6 };
    else frei = { x0: 0, x1: w, y0: kopf, y1: (d.blatt.style.visibility === 'hidden' ? h : br.top - wr.top) - 4 };
    if (frei.y1 - frei.y0 < 80) frei.y1 = frei.y0 + 80;
    Z.frei = frei;
    var fw = frei.x1 - frei.x0, fh = frei.y1 - frei.y0;
    Z.passFaktor = 1 / Math.min(1, fw / h * 0.98, fh / h);
    Z.versatz.zx = (frei.x0 + frei.x1) / 2 - w / 2; Z.versatz.zy = (frei.y0 + frei.y1) / 2 - h / 2;
    if (Z.renderer) {
      var pr = Z.fest && Z.fest.dpr ? Z.fest.dpr : DPR_STUFEN[Z.regel.di];
      Z.renderer.setPixelRatio(pr); Z.renderer.setSize(w, h, false); Z.kamera.aspect = w / h; Z.kamera.updateProjectionMatrix();
    }
    /* Massstab-Leiste: links, zwischen Kopf und Blatt */
    var oben = kopf + 8, unten = (breit ? h - 14 : frei.y1 - 8), hoehe = Math.max(120, unten - oben), i, y, m;
    d.mass.style.top = oben + 'px'; d.mass.style.height = hoehe + 'px';
    d.mass.style.left = breit ? (frei.x0 + 6) + 'px' : '';
    Z.massH = hoehe;
    var eng = hoehe / 9 < 19;
    for (i = 0; i < MARKEN.length; i++) {
      m = d.massMarken[i]; y = (1 - MARKEN[i][0]) / 9 * hoehe;
      m.strich.style.top = y + 'px'; m.text.style.top = y + 'px';
      m.text.textContent = Z.sprache === 'en' ? MARKEN[i][1].replace(',', '.') : MARKEN[i][1];
      m.text.style.display = eng && i % 2 ? 'none' : '';
    }
    d.sag.style.top = (kopf + 6) + 'px';
    reihenrand(d.stoffe); reihenrand(d.regler); textrand();
    for (i = 0; Z.inst && i < Z.inst.teile.length; i++) nameMass(Z.inst.teile[i]);
    Z.massNeu = false; Z.legeNeu = true;
  }
  function einheit(m) {
    var w, e, s;
    if (m >= 1) { w = m; e = 'm'; } else if (m >= 0.01) { w = m * 100; e = 'cm'; } else if (m >= 1e-4) { w = m * 1e3; e = 'mm'; } else if (m >= 1e-7) { w = m * 1e6; e = 'µm'; } else { w = m * 1e9; e = 'nm'; }
    s = w >= 10 ? String(Math.round(w)) : String(Math.round(w * 10) / 10);
    if (Z.sprache !== 'en') s = s.replace('.', ',');
    return s + '\u00a0' + e;
  }
  function zeigeMass(log10) {
    var d = Z.dom, y = klemm((1 - log10) / 9, 0, 1) * Z.massH, txt;
    d.zeiger.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    var gerundet = Math.round(log10 * 20);
    if (gerundet !== Z.massText) { Z.massText = gerundet; txt = einheit(Math.pow(10, log10)); d.wert.textContent = txt; d.mass.setAttribute('aria-label', t('k_massstab') + ': ' + t('k_bildbreite', txt)); }
  }

  /* ================================================================ Teile: Ort am Bildschirm, kein Verdecken */
  var rechtecke = new Float32Array(4 * 80);
  function legeTeile(neu) {
    var inst = Z.inst, kam = Z.kamera, n = inst.teile.length, i, p, f = Z.frei, c = Z.cam, W = Z.breite, Hh = Z.hoch;
    var mitteTiefe = v2.set(inst.start.x, inst.start.y, inst.start.z).distanceTo(kam.position), rad = inst.start.abstand * 0.28, finde = Z.modus && Z.modus.art === 'finde';
    var schmal = (f.x1 - f.x0) < 520, nah = !!Z.teil || c.abstand < inst.start.abstand * 0.8;
    for (i = 0; i < n; i++) {
      p = inst.teile[i]; ortVon(p, vOrt); p.ort.copy(vOrt);
      p.tiefe = vOrt.distanceTo(kam.position);
      vOrt.project(kam);
      var x = (vOrt.x * 0.5 + 0.5) * W, y = (-vOrt.y * 0.5 + 0.5) * Hh, sicht = p.da && vOrt.z < 1 && x > f.x0 + 14 && x < f.x1 - 14 && y > f.y0 + 6 && y < f.y1 - 8;
      if (sicht && schmal && !nah && !finde && p !== Z.teil && (p.def.rang || 2) >= 3) sicht = false;        // schmal und von weitem: Einzelheiten erst beim Naeherkommen
      if (p.def.seite) { v3.set(p.def.seite[0], p.def.seite[1], p.def.seite[2]); v1.copy(kam.position).sub(p.ort); p.blassNeu = v3.dot(v1) < 0; }
      else p.blassNeu = p.tiefe > mitteTiefe + rad;
      if (sicht !== p.sicht) { p.sicht = sicht; p.knopf.classList.toggle('ga-fort', !sicht); neu = true; }
      if (sicht && (Math.abs(x - p.x) > 0.2 || Math.abs(y - p.y) > 0.2)) { p.x = x; p.y = y; p.knopf.style.transform = 'translate3d(' + (x - 22).toFixed(1) + 'px,' + (y - 22).toFixed(1) + 'px,0)'; }
      if (p.blassNeu !== p.blass && p !== Z.teil) { p.blass = p.blassNeu; p.knopf.classList.toggle('ga-blass', p.blass); }
      if (p === Z.teil && p.blass) { p.blass = false; p.knopf.classList.remove('ga-blass'); }
    }
    if (!neu) return;
    /* Reihenfolge: gewaehltes Teil, dann kleiner Rang, dann naeher an der Kamera */
    var ord = inst.ordnung = inst.ordnung || [], k = 0, j, nr = 0;
    ord.length = 0; for (i = 0; i < n; i++) if (inst.teile[i].sicht) ord.push(inst.teile[i]);
    ord.sort(function (a, b) { return (a === Z.teil ? -9 : (a.def.rang || 2)) - (b === Z.teil ? -9 : (b.def.rang || 2)) || a.tiefe - b.tiefe; });
    function frei(x0, y0, x1, y1) { for (var q = 0; q < nr; q++) { var o = q * 4; if (x0 < rechtecke[o + 2] && x1 > rechtecke[o] && y0 < rechtecke[o + 3] && y1 > rechtecke[o + 1]) return false; } return true; }
    function nimm(x0, y0, x1, y1) { if (nr >= 80) return; var o = nr * 4; rechtecke[o] = x0; rechtecke[o + 1] = y0; rechtecke[o + 2] = x1; rechtecke[o + 3] = y1; nr++; }
    for (k = 0; k < ord.length; k++) nimm(ord[k].x - 9, ord[k].y - 9, ord[k].x + 9, ord[k].y + 9);              // die Punkte selbst zuerst
    var links0 = f.x0 + (f.x0 < 8 ? 62 : 4), rangMax = (f.x1 - f.x0) < 520 ? 1 : ((f.x1 - f.x0) < 900 ? 2 : 3);        // schmal: nur die Hauptteile tragen Namen, der Rest sind Punkte                                                                  // links steht die Massstab-Leiste
    for (k = 0; k < ord.length; k++) {
      p = ord[k]; if (!p.breite) { p.breite = p.nameEl.offsetWidth; p.hoch = p.nameEl.offsetHeight; }
      var bw = p.breite + 4, bh = (p.hoch || 26) + 2, ohne = finde || !Z.namen || (p !== Z.teil && (p.def.rang || 2) > rangMax), li = p.links, dy = p.dy || 0, passt = false;
      if (!ohne) {
        /* sechs Plaetze: zuerst der bisherige (kein Springen), dann die andere Seite, dann leicht nach oben oder unten versetzt */
        for (j = 0; j < 6 && !passt; j++) {
          var seite = (j % 2 === 0) ? p.links : !p.links, vy = j < 2 ? (p.dy || 0) : (j < 4 ? ((p.dy || 0) === 0 ? -19 : 0) : ((p.dy || 0) > 0 ? -19 : 19));
          var x0 = seite ? p.x - 15 - bw : p.x + 15, x1 = x0 + bw, y0 = p.y + vy - bh / 2, y1 = y0 + bh;
          if (x0 >= links0 && x1 <= f.x1 - 4 && y0 >= f.y0 && y1 <= f.y1 && frei(x0, y0, x1, y1)) { passt = true; li = seite; dy = vy; nimm(x0, y0, x1, y1); }
        }
        if (!passt && p === Z.teil) {                                // das gewaehlte Teil traegt seinen Namen immer: auf der Seite mit mehr Platz
          li = p.x + 15 + bw > f.x1 - 4; dy = 0; passt = true; nimm(li ? p.x - 15 - bw : p.x + 15, p.y - bh / 2, li ? p.x - 15 : p.x + 15 + bw, p.y + bh / 2);
        }
        if (!passt) ohne = true;
      }
      if (li !== p.links) { p.links = li; p.knopf.classList.toggle('ga-links', li); }
      if (dy !== (p.dy || 0)) { p.dy = dy; p.nameEl.style.marginTop = dy ? dy + 'px' : ''; }
      if (ohne !== p.ohne) { p.ohne = ohne; p.knopf.classList.toggle('ga-ohne', ohne); }
      p.knopf.style.zIndex = String(60 - k);
    }
  }

  /* ================================================================ Hineingehen und Zurueck: ein durchgehender Zoom */
  function hinein(p) {
    if (!Z || Z.flug || !p || !p.def.tiefer) return;
    var ziel = p.def.tiefer, s = Z, wartet = SZ[ziel] ? 0 : setTimeout(function () { if (Z === s && !Z.flug) sag('k_laedt_an'); }, 500);
    szeneLaden(ziel).then(function (ok) {
      clearTimeout(wartet); if (Z !== s || Z.flug || Z.teil !== p || Z.modus) return;       // inzwischen ein anderes Teil, eine Reise oder das Suchspiel: Der letzte Wunsch gilt
      if (!ok) { sag('k_fehlt'); zeigeKarte(); melde('fehler', { was: 'szene_fehlt', szene: ziel }); return; }
      Z.pfad.push({ szene: Z.inst.id, teil: p.id });
      melde('tiefer', { von: Z.inst.id, nach: ziel, teil: p.id });
      wechsle(ziel, 'tiefer', p, null);
    });
  }
  /** Wechselt die Szene. art: 'tiefer' (Flug auf das Teil zu) · 'hoch' (Flug hinaus) · 'schnitt' (kurze Blende). */
  function wechsle(id, art, teil, danach) {
    if (Z.ruhig || Z.steht) art = 'schnitt';
    Z.wunsch = null;
    var c = Z.cam, o = teil ? ortVon(teil, v1) : null;
    if (Z.teil && Z.teil.knopf) Z.teil.knopf.classList.remove('ga-gewaehlt');
    Z.flug = {
      art: art, nach: id, danach: danach, phase: 1, t: 0, d1: art === 'schnitt' ? 0.22 : 0.95, d2: art === 'schnitt' ? 0.3 : 1.05, warte: 0,
      a0: c.abstand, x0: c.x, y0: c.y, z0: c.z, tx: o ? o.x : c.x, ty: o ? o.y : c.y, tz: o ? o.z : c.z,
      m0: Z.mass0 + Math.log(c.abstand / Z.inst.start.abstand) / Math.LN10, m1: Math.log((SZ[id] && SZ[id].breite) || 1) / Math.LN10, von: Z.inst.id, vonTeil: teil ? teil.id : null
    };
    Z.dom.blende.className = 'ga-blende ' + (art === 'hoch' ? 'ga-dunkel' : 'ga-hell');
    Z.dom.teile.style.opacity = '0'; Z.dom.teile.style.pointerEvents = 'none';
    Z.zug.vw = Z.zug.vh = 0; Z.dreh.aktiv = false;
    if (Z.steht) { while (Z && Z.flug) flugSchritt(0.2); }
  }
  /** Der Schleier liegt nur ueber der Buehne; Blatt und Titel treten solange zurueck, damit der Textwechsel nicht springt. */
  function schleier(o) {
    var d = Z.dom, r = o <= 0 ? '' : String(1 - o * 0.9);
    d.blende.style.opacity = String(o); d.karte.style.opacity = r; d.stoffe.style.opacity = r; d.regler.style.opacity = r; d.ktitel.style.opacity = r;
  }
  function flugSchritt(dt) {
    var f = Z.flug, c = Z.cam, e, k, inst;
    f.t += dt;
    if (f.phase === 1) {
      e = klemm(f.t / f.d1, 0, 1);
      if (f.art === 'tiefer') {
        k = gleiten(Math.min(1, e * 1.5)); c.x = f.x0 + (f.tx - f.x0) * k; c.y = f.y0 + (f.ty - f.y0) * k; c.z = f.z0 + (f.tz - f.z0) * k;
        c.abstand = f.a0 * Math.pow(0.1, e * e);
      } else if (f.art === 'hoch') c.abstand = f.a0 * Math.pow(3.2, e * e);
      schleier(gleiten((e - (f.art === 'schnitt' ? 0 : 0.42)) / (f.art === 'schnitt' ? 1 : 0.58)));
      zeigeMass(f.m0 + (f.m1 - f.m0) * gleiten(e * 0.5));
      if (e >= 1) {
        /* Mitte des Flugs: unter der vollen Blende wird getauscht. Hier darf es einmal dauern. */
        schleier(1);
        inst = baueSzene(f.nach);
        if (!inst) { Z.flug = null; schleier(0); Z.dom.teile.style.opacity = ''; Z.dom.teile.style.pointerEvents = ''; if (f.art === 'tiefer') Z.pfad.pop(); sag('k_fehler'); return; }
        var alt = Z.inst; aktiviere(inst, alt);
        var behalte = [inst.id, alt.id], i; for (i = 0; i < Z.pfad.length; i++) behalte.push(Z.pfad[i].szene);
        lichte(behalte.slice(-4).concat([inst.id]));
        var s = inst.start, an0 = null;
        if (f.art === 'hoch') {                                 // dort auftauchen, wo man hineingegangen ist
          for (i = 0; i < inst.teile.length; i++) if (inst.teile[i].def.tiefer === f.von && (!f.zielTeil || inst.teile[i].id === f.zielTeil)) { an0 = inst.teile[i]; break; }
          if (an0) { ortVon(an0, v1); f.x0 = v1.x; f.y0 = v1.y; f.z0 = v1.z; } else { f.x0 = s.x; f.y0 = s.y; f.z0 = s.z; }
          f.a0 = s.abstand * 0.12;
        } else { f.x0 = s.x; f.y0 = s.y; f.z0 = s.z; f.a0 = s.abstand * (f.art === 'tiefer' ? 2.6 : 1); }
        setzeKamera(f.x0, f.y0, f.z0, f.a0, s.winkel, s.hoehe, true);
        Z.dom.teile.style.opacity = '0'; Z.dom.teile.style.pointerEvents = 'none';
        f.phase = 2; f.t = 0; f.warte = 2; Z.letzt = performance.now();
      }
      return;
    }
    if (f.warte > 0) { f.warte--; f.t = 0; return; }             // zwei Bilder unter der Blende: Texturen und Programme sind dann oben
    e = klemm(f.t / f.d2, 0, 1); inst = Z.inst; var st = inst.start; k = gleiten(e);
    k = 1 - Math.pow(1 - e, 3);
    c.x = f.x0 + (st.x - f.x0) * k; c.y = f.y0 + (st.y - f.y0) * k; c.z = f.z0 + (st.z - f.z0) * k;
    c.abstand = f.a0 * Math.pow(st.abstand / f.a0, k);
    schleier(1 - gleiten(e / (f.art === 'schnitt' ? 1 : 0.6)));
    zeigeMass(f.m0 + (f.m1 - f.m0) * gleiten(0.5 + e * 0.5));
    if (e >= 1) {
      setzeKamera(st.x, st.y, st.z, st.abstand, st.winkel, st.hoehe, true);
      schleier(0); Z.dom.teile.style.opacity = ''; Z.dom.teile.style.pointerEvents = '';
      Z.flug = null; Z.zug.letzteBeruehrung = Z.zeit; Z.legeNeu = true;
      try { Z.dom.buehne.focus({ preventScroll: true }); } catch (x) { /* egal */ }
      if (f.danach) { try { f.danach(); } catch (x2) { fehler('danach', x2); } }
      if (f.dann && Z.inst.teile.indexOf(f.dann) >= 0) waehle(f.dann);
      for (var n = f.zurueck || 0, s0 = Z; n > 0 && Z === s0; n--) if (!A.zurueck()) { ende(); break; }
    }
  }

  /** Wie oft `zurueck()` von hier aus noch true gaebe. Die App haelt so viele Schritte im Verlauf bereit: ein Druck, eine Stufe. */
  A.stufen = function () {
    if (!Z) return 0;
    var n = Z.menueAuf ? (Z.menueSeite !== 'haupt' ? 2 : 1) : 0, i = Z.pfad.length, id, v, k;
    if (Z.ohne3d || !Z.inst) return n;
    if (Z.modus) n++;
    if (Z.teil) n++;
    for (id = Z.inst.id, k = 0; k < 30; k++, n++) { v = i > 0 ? Z.pfad[--i].szene : SZ[id] && SZ[id].eltern; if (!v || !SZ[v]) break; id = v; }
    /* Bis zur ersten Ankunft einer Reise gilt die Zahl von vorher: Naehme die App dazwischen Schritte aus dem Verlauf, duerfte sie danach ohne neuen Tipp keine mehr anlegen */
    return Z.modus && Z.modus.vorher && (Z.flug || Z.modus.i < 0) ? Math.max(n, Z.modus.vorher) : n;
  };
  /** Meldet der App, wenn sich diese Zahl geaendert hat. */
  function stand() { if (!Z) return; var n = A.stufen(); if (n !== Z.stufen) { Z.stufen = n; melde('stand', { stufen: n }); } }

  /** Eine Stufe zurueck. true = es ging etwas zurueck; false = am Anfang, die App schliesst. */
  A.zurueck = function () {
    if (!Z) return false;
    if (Z.menueAuf) { if (Z.menueSeite !== 'haupt') menueSeite('haupt'); else menue(false); return true; }
    if (Z.flug) { Z.flug.zurueck = (Z.flug.zurueck || 0) + 1; return true; }        // mitten im Flug: gemerkt, nach der Landung geht es zurueck
    if (Z.ohne3d || !Z.inst) return false;
    if (Z.modus) { beendeModus(); return true; }
    if (Z.teil) { waehle(null); return true; }
    var von = Z.pfad.length ? Z.pfad[Z.pfad.length - 1] : null, ziel = von ? von.szene : Z.inst.def.eltern;
    if (!ziel || !SZ[ziel]) return false;
    if (von) Z.pfad.pop();
    melde('hoch', { von: Z.inst.id, nach: ziel });
    wechsle(ziel, 'hoch', null, null);
    if (Z.flug && von) Z.flug.zielTeil = von.teil;
    return true;
  };

  /* ================================================================ Hinweis */
  function sag(k, ms) {
    var d = Z.dom.sag; still(); d.textContent = t(k); d.classList.add('ga-an');
    Z.sagZeit = spaeter(function () { still(); }, ms || 4200);
  }
  function still() {
    if (Z.sagZeit) { clearTimeout(Z.sagZeit); var i = Z.zeitgeber.indexOf(Z.sagZeit); if (i >= 0) Z.zeitgeber.splice(i, 1); }
    Z.sagZeit = 0; Z.hinweis = null; Z.dom.sag.classList.remove('ga-an');
  }
  /** Hinweise, die nur einmal kommen, der Reihe nach: Der zweite wartet auf den ersten. Auf einer Reise, im Suchspiel, im Flug und solange etwas anderes
      dasteht, warten sie. [Text, Dauer, Merker] je Hinweis. */
  function hinweisEinmal(nach) {
    if (!Z.hinweise.length || Z.hinweisUhr) return;
    Z.hinweisUhr = spaeter(function () {
      Z.hinweisUhr = 0;
      if (Z.modus || Z.flug || Z.sagZeit) { hinweisEinmal(800); return; }
      var h = Z.hinweise.shift(); sag(h[0], h[1]); Z.hinweis = h; Z.sp[h[2]] = 1; merke(); hinweisEinmal(h[1] + 600);
    }, nach);
  }
  /** Eine Reise oder das Suchspiel beginnt: Was ueber dem Bild steht, geht. War es ein Hinweis, der nur einmal kommt, kommt er danach noch einmal: Gelesen hat ihn kaum jemand. */
  function raeumeAnsage() {
    var h = Z.hinweis; still();
    if (h) { Z.hinweise.unshift(h); delete Z.sp[h[2]]; merke(); hinweisEinmal(800); }
  }
  function merke() {
    if (!Z || !Z.opt.speicher || !Z.opt.speicher.schreib) return;
    Z.sp.namen = Z.namen; Z.sp.drehen = Z.drehen;
    try { Z.opt.speicher.schreib(Z.sp); } catch (e) { /* voller Speicher ist nicht unser Fehler */ }
  }

  /* ================================================================ Menue */
  function menue(auf) {
    var d = Z.dom; Z.menueAuf = !!auf;
    d.menue.classList.toggle('ga-auf', Z.menueAuf); d.menueKnopf.setAttribute('aria-expanded', Z.menueAuf ? 'true' : 'false');
    if (auf) { menueSeite('haupt'); try { d.mzu.focus(); } catch (e) { /* egal */ } } else { try { d.menueKnopf.focus(); } catch (e2) { /* egal */ } }
    stand();
  }
  function mpunkt(titel, unter, fn, art, an_) {
    var b = el('button', 'ga-mpunkt'), tx = el('span', 'ga-mtext'); b.type = 'button';
    tx.appendChild(document.createTextNode(titel)); if (unter) tx.appendChild(el('small', '', unter));
    if (art === 'haken') { var h = el('span', 'ga-mhaken' + (an_ ? ' ga-ja' : '')); h.setAttribute('aria-hidden', 'true'); b.appendChild(h); }
    b.appendChild(tx);
    if (art === 'schalter') { b.setAttribute('aria-pressed', an_ ? 'true' : 'false'); b.appendChild(el('span', 'ga-schalter')); }
    an(b, 'click', fn); return b;
  }
  /** Kamen die Reisen beim Oeffnen nicht an (Funkloch), holt sie das Menue nach und zeigt sie, sobald sie da sind. */
  function holeReisen() {
    var s = Z; skript(Z.basis + 'reisen.js').then(function () { if (Z === s && RS.length && Z.menueAuf && Z.menueSeite === 'haupt') menueSeite('haupt'); });
  }
  function menueSeite(name) {
    var d = Z.dom, l = d.mliste, inst = Z.inst, i;
    Z.menueSeite = name;
    while (l.firstChild) l.removeChild(l.firstChild);
    d.mzurueck.hidden = name === 'haupt';
    if (name === 'haupt') {
      d.mtitel.textContent = t('k_menue');
      var bn = mpunkt(t('k_namen'), null, function () { Z.namen = !Z.namen; bn.setAttribute('aria-pressed', Z.namen ? 'true' : 'false'); d.teile.classList.toggle('ga-ohnenamen', !Z.namen); Z.legeNeu = true; merke(); }, 'schalter', Z.namen);
      l.appendChild(bn);
      var bb = mpunkt(t('k_bewegung'), null, function () { Z.bewegt = !Z.bewegt; Z.sp.bewegung = Z.bewegt; Z.setze = 40; Z.dreh.aktiv = false; merke(); menueSeite('haupt'); try { Z.dom.mliste.children[1].focus(); } catch (e) { /* egal */ } }, 'schalter', Z.bewegt); l.appendChild(bb);
      if (!Z.ruhig && Z.bewegt) { var bd = mpunkt(t('k_drehen'), null, function () { Z.drehen = !Z.drehen; bd.setAttribute('aria-pressed', Z.drehen ? 'true' : 'false'); Z.dreh.aktiv = false; merke(); }, 'schalter', Z.drehen); l.appendChild(bd); }
      if (RS.length) l.appendChild(mpunkt(t('k_reisen'), null, function () { menueSeite('reisen'); }));
      else holeReisen();
      if (inst && inst.teile.length > 1) l.appendChild(mpunkt(t('k_finde'), null, function () { menue(false); starteFinde(); }));
      if (inst && inst.teile.length) l.appendChild(mpunkt(t('k_alle'), null, function () { menueSeite('teile'); }));
      if (inst && inst.def.quellen && inst.def.quellen.length) l.appendChild(mpunkt(t('k_quellen'), null, function () { menueSeite('quellen'); }));
    } else if (name === 'reisen') {
      d.mtitel.textContent = t('k_reisen');
      for (i = 0; i < RS.length; i++) (function (r) { l.appendChild(mpunkt(t(r.titel), r.satz ? t(r.satz) : null, function () { var n = A.stufen(); menue(false); starteReise(r.id, 0, n); })); })(RS[i]);
    } else if (name === 'teile') {
      d.mtitel.textContent = t('k_alle');
      var ent = Z.sp.entdeckt[inst.id] || {};
      for (i = 0; i < inst.teile.length; i++) (function (p) { l.appendChild(mpunkt(t(p.def.titel), t(p.def.satz), function () { menue(false); if (Z.modus) beendeModus(); waehle(p); }, 'haken', !!ent[p.id])); })(inst.teile[i]);
    } else if (name === 'quellen') {
      d.mtitel.textContent = t('k_quellen');
      for (i = 0; i < inst.def.quellen.length; i++) l.appendChild(el('p', 'ga-mabsatz', t(inst.def.quellen[i])));
    }
    if (name !== 'haupt') { try { d.mzurueck.focus(); } catch (e) { /* egal */ } }
    stand();
  }

  /* ================================================================ Reisen: gefuehrt, je Schritt ein Satz */
  function starteReise(id, bei, vorher) {
    var r = null, i; for (i = 0; i < RS.length; i++) if (RS[i].id === id) r = RS[i];
    if (!r || !r.schritte || !r.schritte.length) { sag('k_reise_leer'); return; }
    if (Z.modus) beendeModus(true);
    raeumeAnsage();
    Z.modus = { art: 'reise', reise: r, i: -1, spielt: false, uhr: 0, vorher: vorher || 0 };
    Z.dom.wurzel.classList.add('ga-reise'); Z.massNeu = true;
    melde('reise', { reise: id, schritt: 0 }); stand();
    reiseSchritt(bei || 0, 1);
  }
  function reiseSchritt(i, richtung) {
    var m = Z.modus; if (!m || m.art !== 'reise' || Z.flug) return;
    var r = m.reise, n = r.schritte.length;
    if (i >= n) { beendeModus(); return; }
    if (i < 0) i = 0;
    var s = r.schritte[i], sitz = Z;
    szeneLaden(s.szene).then(function (ok) {
      if (Z !== sitz || Z.modus !== m) return;
      if (!ok) {                                                  // Szene fehlt noch: diesen Schritt ueberspringen statt stehen zu bleiben
        var j = i + (richtung < 0 ? -1 : 1);
        if (j < 0 || j >= n) { if (m.i < 0) { beendeModus(true); sag('k_reise_leer'); } else if (j >= n) beendeModus(); return; }
        reiseSchritt(j, richtung); return;
      }
      m.i = i; m.uhr = 0;
      function an_() {
        var inst = Z.inst, k, p = null, q;
        if (s.regler) for (k in s.regler) if (Object.prototype.hasOwnProperty.call(s.regler, k)) stelle(k, s.regler[k]);
        if (s.teil) for (q = 0; q < inst.teile.length; q++) if (inst.teile[q].id === s.teil) p = inst.teile[q];
        waehle(p, { still: true });
        folge(s.folge || null);
        zeigeKarte();
        melde('reise_schritt', { reise: r.id, schritt: i });
        var j2 = i + 1; while (r.schritte[j2] && r.schritte[j2].szene === s.szene) j2++;                    // die naechste ANDERE Ansicht dieser Reise
        if (r.schritte[j2] && !Z.steht) spaeter(function () { if (Z === sitz && Z.modus === m && m.i === i && !Z.flug) wuensche(r.schritte[j2].szene, function () { return Z.modus === m && m.i === i; }); }, 500);
      }
      if (Z.inst.id === s.szene) an_();
      else {
        var art = 'schnitt', teil = null, q2;
        for (q2 = 0; q2 < Z.inst.teile.length; q2++) if (Z.inst.teile[q2].def.tiefer === s.szene) { art = 'tiefer'; teil = Z.inst.teile[q2]; break; }
        if (art === 'schnitt' && SZ[s.szene]) { var liste = null; void liste; if (Z.inst.def.eltern === s.szene) art = 'hoch'; }
        Z.pfad.length = 0;
        wechsle(s.szene, art, teil, function () { if (Z.modus === m) an_(); });      // unterwegs beendet: dann ist es keine Reise mehr
        if (Z.modus === m) zeigeKarte();
      }
    });
  }
  function karteReise() {
    var d = Z.dom, m = Z.modus, r = m.reise, n = r.schritte.length, i = Math.max(0, m.i), s = r.schritte[i];
    d.zeile.textContent = t('k_reise') + ' · ' + t('k_schritt', i + 1, n);
    d.titel.textContent = t(r.titel); d.satz.textContent = s ? t(s.satz) : ''; d.mehr.textContent = '';
    var zb = knopf(t('k_zurueck'), 'ga-neben', function () { m.spielt = false; reiseSchritt(m.i - 1, -1); }, 'zurueck'); if (i === 0) zb.disabled = true;
    zb.setAttribute('aria-label', t('k_zurueck')); zb.removeChild(zb.lastChild); zb.style.padding = '0 12px';
    d.fuss.appendChild(zb);
    if (!Z.ruhig) {
      var sb = knopf('', 'ga-neben', function () { m.spielt = !m.spielt; m.uhr = 0; zeigeKarte(); }, m.spielt ? 'pause' : 'spiel');
      sb.removeChild(sb.firstChild); sb.setAttribute('aria-label', t(m.spielt ? 'k_pause' : 'k_abspielen')); sb.style.padding = '0 14px'; d.fuss.appendChild(sb);
    }
    var eb = knopf(t('k_beenden'), 'ga-neben', function () { beendeModus(); }); d.fuss.appendChild(eb);
    d.fuss.appendChild(knopf(t(i >= n - 1 ? 'k_fertig' : 'k_weiter'), 'ga-haupt', function () { m.spielt = false; reiseSchritt(m.i + 1, 1); }, i >= n - 1 ? null : 'vor'));
  }
  function beendeModus(stumm) {
    var m = Z.modus; if (!m) return;
    Z.modus = null;
    if (m.art === 'finde') { var i, ts = Z.inst.teile; for (i = 0; i < ts.length; i++) ts[i].knopf.classList.remove('ga-treffer', 'ga-daneben'); Z.dom.teile.classList.remove('ga-finde'); Z.dom.wurzel.classList.remove('ga-suche'); Z.massNeu = true; }
    if (m.art === 'reise') { Z.dom.wurzel.classList.remove('ga-reise'); Z.massNeu = true; melde('reise_ende', { reise: m.reise.id, schritt: m.i }); }
    folge(null);
    if (!stumm) { waehle(null); zeigeKarte(); }
    Z.legeNeu = true; stand();
  }

  /* ================================================================ Finde das Teil */
  function starteFinde() {
    var inst = Z.inst; if (!inst || inst.teile.length < 2) return;
    if (Z.modus) beendeModus(true);
    raeumeAnsage(); waehle(null, { still: true });
    var ord = [], i, zf = A.H.zufall((Date.now() & 0xffff) + 3), j, x;
    for (i = 0; i < inst.teile.length; i++) if (inst.teile[i].da) ord.push(inst.teile[i]);
    for (i = ord.length - 1; i > 0; i--) { j = Math.floor(zf() * (i + 1)); x = ord[i]; ord[i] = ord[j]; ord[j] = x; }
    Z.dom.wurzel.classList.add('ga-suche'); Z.massNeu = true;          // beim Suchen bleibt der Zustand, wie er ist
    Z.modus = { art: 'finde', ord: ord, i: 0, gut: 0, fehlversuch: false, meldung: '', fertig: false };
    zeigeKarte(); Z.legeNeu = true; melde('finde', { szene: inst.id }); stand();
  }
  function karteFinde() {
    var d = Z.dom, m = Z.modus, n = m.ord.length;
    if (m.fertig) {
      d.zeile.textContent = t('k_finde'); d.titel.textContent = t('k_finde_fertig', m.gut, n); d.satz.textContent = ''; d.mehr.textContent = '';
      d.fuss.appendChild(knopf(t('k_nochmal'), 'ga-neben', function () { starteFinde(); }));
      d.fuss.appendChild(knopf(t('k_fertig'), 'ga-haupt', function () { beendeModus(); }));
      return;
    }
    var p = m.ord[m.i];
    d.zeile.textContent = t('k_finde') + ' · ' + (m.i + 1) + '/' + n + ' · ' + t('k_finde_frage');
    d.titel.textContent = t(p.def.titel); d.satz.textContent = m.meldung || t('k_finde_tipp'); d.mehr.textContent = '';
    d.fuss.appendChild(knopf(t('k_beenden'), 'ga-neben', function () { beendeModus(); }));
    d.fuss.appendChild(knopf(t('k_zeig'), 'ga-neben', function () { m.fehlversuch = true; findeTipp(p, true); }));
  }
  function findeTipp(p, gezeigt) {
    var m = Z.modus; if (!m || m.fertig || m.sperre) return;
    var soll = m.ord[m.i], inst = Z.inst;
    if (p === soll) {
      if (!m.fehlversuch) m.gut++;
      p.knopf.classList.remove('ga-daneben'); p.knopf.classList.add('ga-treffer', 'ga-gesehen');
      var ent = Z.sp.entdeckt[inst.id] = Z.sp.entdeckt[inst.id] || {}; ent[p.id] = 1; merke();
      m.meldung = gezeigt ? t(p.def.satz) : t('k_finde_richtig') + ' ' + t(p.def.satz); zeigeKarte(); m.sperre = true;
      spaeter(function () {
        if (Z.modus !== m) return;
        p.knopf.classList.remove('ga-treffer'); m.sperre = false; m.i++; m.fehlversuch = false; m.meldung = '';
        if (m.i >= m.ord.length) { m.fertig = true; melde('finde_fertig', { szene: inst.id, gut: m.gut, von: m.ord.length }); }
        zeigeKarte();
      }, gezeigt ? 2600 : 1700);
    } else {
      m.fehlversuch = true; p.knopf.classList.add('ga-daneben');
      spaeter(function () { if (p.knopf) p.knopf.classList.remove('ga-daneben'); }, 900);
      m.meldung = t('k_finde_falsch', t(p.def.titel)); zeigeKarte();
    }
  }

  /* ================================================================ Qualitaet regeln: Bildzeit messen, in Schritten nachstellen */
  /** Was EIN Bild wirklich kostet: rechnen, zeichnen und warten, bis die Grafik fertig ist. Die Bildrate sagt das nicht, wenn das Telefon sie selbst klein haelt. */
  function bildkosten(dt) {
    var gl = Z.renderer.getContext(), p = new Uint8Array(4), t0;
    function fertig() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); }
    fertig(); t0 = performance.now(); Z.misst = true; einBild(dt || 0); Z.misst = false; fertig(); return performance.now() - t0;
  }
  function schoener(r) {
    if (r.dichte < 1) { r.dichte = Math.min(1, r.dichte + 0.3); A.H.dichte = r.dichte; }
    else if (r.di < DPR_STUFEN.length - 1 && DPR_STUFEN[r.di + 1] <= r.dprMax + 0.01 && !(r.sperre > 0 && r.di + 1 >= r.gesperrtAb)) { r.di++; r.zuletztHoch = Z.zeit; Z.massNeu = true; }
  }
  /** Groeber, so weit die Messung es verlangt: Kostet ein Bild das Fuenffache, hilft EIN Schritt nichts, und bis zum letzten saesse jemand zwanzig Sekunden vor einem stockenden Bild. */
  function groeber(r, ms, jetzt) {
    var war = r.di, soll = DPR_STUFEN[war] * Math.sqrt(16 / ms);
    if (r.di > 0 && !r.rechnet) {
      do r.di--; while (r.di > 0 && DPR_STUFEN[r.di] > soll);
      r.probe = { ms: ms, di: war }; Z.massNeu = true; if (ms < 60) return;
    }
    if (r.dichte > 0.4) { r.dichte = ms < 60 ? Math.max(0.4, r.dichte - 0.3) : 0.4; A.H.dichte = r.dichte; }
    else if (r.di < war) return;
    else if (Z.renderer.shadowMap.enabled) { Z.renderer.shadowMap.enabled = false; Z.haupt.castShadow = false; if (Z.q.stufe > 0) { Z.q.stufe--; Z.q.teilchen = [0.35, 0.7, 1][Z.q.stufe]; Z.q.schatten = false; } }
    else if (Z.q.stufe > 0) { Z.q.stufe--; Z.q.teilchen = [0.35, 0.7, 1][Z.q.stufe]; }             // gilt fuer die naechste gebaute Szene
    else r.unten = jetzt + 30000;                                     // groeber geht es nicht: nur noch selten nachmessen, denn jede Messung ist ein kleiner Ruck
  }
  /** Die Pause zwischen zwei sehr teuren Bildern. Ob sie noch noetig ist, zeigt nur eine Messung: Unter ihr kommt jedes Bild spaet, auch wenn das Telefon laengst wieder schnell ist. */
  function bremse(r, ms, jetzt) {
    var war = r.luft; r.luft = ms > (war ? 90 : 120) ? Math.min(ms * 1.6, 1500) : 0; r.pruefe = jetzt + 1200;
    if (war && !r.luft) { r.unten = 0; r.ema = 16; r.langsam = 0; }
  }
  function regle(dtRoh, jetzt) {
    var r = Z.regel; if (Z.fest || Z.flug) return;
    if (Z.nebenbei) { Z.nebenbei = false; return; }                 // Vorarbeit im letzten Bild: Die Qualitaet haengt am Zeichnen, nicht daran
    var ms = Math.min(dtRoh * 1000, 400);                           // (war der Tab weg, hat visibilitychange die Uhr neu gestellt)
    dtRoh = ms / 1000;
    /* Gleich nach dem Oeffnen einmal messen: Ohne Grafikchip kostet ein Bild das Zehnfache, und dann soll niemand warten, bis die Regel Schritt fuer Schritt unten ist */
    if (!r.gestartet && Z.bilder > 2) { r.gestartet = true; ms = bildkosten(); if (ms > 60) ms = Math.min(ms, bildkosten()); if (ms > 60) { r.ruhe = 1.6; groeber(r, ms, jetzt); } return; }
    r.ema += (ms - r.ema) * (1 - Math.exp(-dtRoh / 0.4));           // Mittel ueber rund 0,4 s, gleich bei jeder Bildrate
    if (r.ruhe > 0) { r.ruhe -= dtRoh; r.langsam = r.schnell = 0; return; }
    if (r.sperre > 0) r.sperre -= dtRoh;
    if (r.ema > 23.5) { r.langsam += dtRoh; r.schnell = 0; }
    else { r.langsam = 0; r.verdacht = 0; r.probe = null; if (r.ema < 18.2) r.schnell += dtRoh; else r.schnell = 0; }
    if (r.langsam > 1.1) {
      r.langsam = 0; if (jetzt < r.unten) { r.ruhe = 1.6; return; }
      ms = bildkosten();
      /* Eine Messung allein gilt nicht: Stockt das Telefon gerade wegen etwas anderem, kostet jedes Bild viel, und das Bild wuerde fuer nichts unscharf. Erst wenn die zweite dasselbe sagt */
      if (ms >= 12) { if (!r.verdacht) { r.verdacht = ms; r.langsam = 0.7; return; } ms = Math.min(ms, r.verdacht); }
      r.verdacht = 0; r.ruhe = 1.6;
      bremse(r, ms, jetzt);
      /* Fertig waere das Bild laengst, es kommt nur selten: Im Stromsparmodus zeigt ein Telefon 30 Bilder statt 60. Weniger Qualitaet braechte dort nichts, das Bild wuerde nur unscharf */
      if (ms < 12) { r.ruhe = 5; r.probe = null; if (ms < 6) schoener(r); return; }
      /* Hat die kleinere Flaeche kaum etwas gebracht, haengt es am Rechnen und nicht an den Bildpunkten: Die Schaerfe kommt zurueck, und in dieser Ansicht bleibt sie */
      if (r.probe && ms > r.probe.ms * (0.7 + 0.3 * Math.pow(DPR_STUFEN[r.di] / DPR_STUFEN[r.probe.di], 2))) { r.di = r.probe.di; r.rechnet = true; Z.massNeu = true; }
      r.probe = null;
      if (r.zuletztHoch && Z.zeit - r.zuletztHoch < 8) { r.gesperrtAb = r.di; r.sperre = 45; }   // eben erst erhoeht und schon zu langsam: diese Stufe eine Weile meiden
      groeber(r, ms, jetzt);
    } else if (r.schnell > 4) {
      r.schnell = 0; r.ruhe = 1.2; schoener(r);
    }
  }

  /* ================================================================ Das Bild */
  function schleife(jetzt) {
    if (!Z || !Z.renderer) return;
    Z.raf = requestAnimationFrame(schleife);
    var roh = (jetzt - Z.letzt) / 1000, hoechst = Math.max(0.05, Math.min(0.25, Z.takt * 1.5));
    /* Dauert ein Bild auch ganz unten laenger als eine Zehntelsekunde, bleibt zwischen zweien Zeit fuer alles andere: Eine Meldung der App erscheint, ein Knopf antwortet. Im Flug, unter dem Finger, kurz danach und nach einem Regler nicht */
    var r = Z.regel; if (r.luft && roh * 1000 < r.luft && !Z.flug && !Z.zug.zahl && !Z.setze && Z.zeit - Z.zug.letzteBeruehrung > 0.6) return;
    Z.letzt = jetzt; if (roh < 0) roh = 0;
    /* Ein einzelner Aussetzer laesst nichts springen. Kommt aber JEDES Bild spaet, zaehlt die echte Zeit: Sonst dauerte ein Flug auf einem langsamen Telefon eine halbe Minute, in Zeitlupe */
    if (Z.tausch > 0) Z.tausch--; else Z.takt += (Math.min(roh, 0.4) - Z.takt) * (1 - Math.exp(-Math.min(roh, 0.4) / 0.4));
    regle(roh, jetzt); roh = Math.min(roh, hoechst);
    if (r.luft && !Z.flug && jetzt >= r.pruefe) bremse(r, bildkosten(roh), jetzt); else einBild(roh);      // gemessen wird dieses Bild selbst, keines zusaetzlich
  }
  function einBild(dt) {
    var inst = Z.inst, zg = Z.zug, i; if (!inst) return;
    Z.zeit += dt; Z.bilder++;
    if (Z.massNeu) messe();
    /* Schwung nach dem Loslassen, sanftes Pendeln im Leerlauf */
    if (!Z.flug) {
      if (!zg.zahl && (Math.abs(zg.vw) > 0.5 || Math.abs(zg.vh) > 0.5)) { Z.ziel.winkel += zg.vw * dt; Z.ziel.hoehe += zg.vh * dt; var ab = Math.exp(-dt * 3.2); zg.vw *= ab; zg.vh *= ab; }
      var dr = Z.dreh;
      if (Z.drehen && Z.bewegt && !Z.ruhig && !Z.steht && !Z.teil && !Z.modus && !Z.menueAuf && !zg.zahl && Z.zeit - zg.letzteBeruehrung > 6) {
        if (!dr.aktiv) { dr.aktiv = true; dr.basis = Z.ziel.winkel; dr.phase = 0; }
        dr.phase += dt;
        if (inst.grenzen.rundum) Z.ziel.winkel = dr.basis + dr.phase * 5; else Z.ziel.winkel = dr.basis + Math.sin(dr.phase * 0.22) * 16;
      }
      /* Reise laeuft von selbst weiter */
      var m = Z.modus;
      if (m && m.art === 'reise' && m.spielt && m.i >= 0 && !Z.menueAuf) { m.uhr += dt; if (m.uhr > (m.reise.schritte[m.i].dauer || 8)) { m.uhr = 0; if (m.i >= m.reise.schritte.length - 1) { m.spielt = false; zeigeKarte(); } else reiseSchritt(m.i + 1, 1); } }
    } else { flugSchritt(dt); if (!Z) return; }                    // ein „Zurueck" von unterwegs kann nach der Landung geschlossen haben
    inst = Z.inst;
    rechneKamera(dt);
    /* Stimmung (Tag, Nacht …): Licht weich nachfuehren */
    var st = Z.stimmung, ks = 1 - Math.exp(-dt * 2.5); if (Z.steht || !Z.bewegt) ks = 1;
    Z.stimmungIst += (st.hell - Z.stimmungIst) * ks; Z.folgeIst += ((Z.folge ? 0.5 : 1) - Z.folgeIst) * ks;
    var hs = Z.stimmungIst, hl = hs * Z.folgeIst;                                       // wer einem Stoff folgt, sieht den Rest wie in der Daemmerung; der Stoff selbst leuchtet
    Z.haupt.intensity = 1.25 * hl; Z.himmel.intensity = 0.5 * (0.3 + 0.7 * hl); Z.kante.intensity = 0.9 * (0.45 + 0.55 * hl); Z.fuell.intensity = 0.28 * (0.5 + 0.5 * hl);
    farbA.set(0xfff3dc); if (st.ton) { farbB.set(st.ton); farbA.lerp(farbB, 1 - hs); } Z.haupt.color.lerp(farbA, ks);
    farbA.set(0xdff0e6); if (st.ton) { farbB.set(st.ton); farbA.lerp(farbB, (1 - hs) * 0.8); } Z.himmel.color.lerp(farbA, ks);
    Z.renderer.toneMappingExposure = 0.95 * (0.72 + 0.28 * hs) * (0.5 + 0.5 * Z.folgeIst);
    Z.staubMat.opacity = 0.38 * (0.35 + 0.65 * hl);
    if (Z.steht) Z.uhr = Z.zeit; else if (Z.bewegt) Z.uhr += dt;     // eine eigene Uhr: Ruht das Bild, steht sie genau (zwei wachsende Summen voneinander abgezogen wackelten in der letzten Stelle)
    Z.staub.rotation.y = Z.uhr * 0.012; Z.staub.rotation.x = Math.sin(Z.uhr * 0.05) * 0.05;
    /* Hervorhebung pulsiert */
    var h = Z.hell, puls = Z.bewegt ? 0.5 + 0.5 * Math.sin(Z.zeit * 2.6) : 0.5;
    if (h) for (i = 0; i < h.length; i++) { if (h[i].schwarz) { h[i].m.emissive.copy(h[i].ziel); h[i].m.emissiveIntensity = 0.1 + 0.16 * puls; } else h[i].m.emissiveIntensity = h[i].i * (1.25 + 0.5 * puls); }
    /* Die Szene bewegt sich. Ruht sie, rechnet sie nur nach einer Aenderung: vier Sekunden auf einmal, damit jeder Uebergang sofort am Ziel ist, ohne dass man eine Bewegung sieht */
    if (inst.ret.bild) {
      try {
        if (Z.bewegt || Z.steht) inst.ret.bild(dt, Z.uhr);
        else for (; Z.setze > 0; Z.setze--) { Z.uhr += 0.1; inst.ret.bild(0.1, Z.uhr); }
      } catch (e) { if (!inst.bildFehler) { inst.bildFehler = true; fehler('bild ' + inst.id, e); } }
    }
    Z.setze = 0;
    try { vorarbeit(); } catch (e2) { Z.ohneVorarbeit = true; Z.wunsch = null; A.H._halb = {}; fehler('vorarbeit', e2); }      // dann entsteht die naechste Ansicht eben erst beim Hineingehen
    Z.renderer.render(Z.welt, Z.kamera);
    if (!Z.flug) { zeigeMass(Z.mass0 + Math.log(Z.cam.abstand / inst.start.abstand) / Math.LN10); }
    var neu = Z.legeNeu || Z.bilder % 6 === 0; Z.legeNeu = false;
    legeTeile(neu);
  }

  /* ================================================================ Rueckfall: ohne WebGL alle Teile als Text */
  function rueckfall(id, grund) {
    var d = Z.dom; d.mitte.hidden = true;
    if (d.rueck && d.rueck.parentNode) d.rueck.parentNode.removeChild(d.rueck);
    var r = d.rueck = el('div', 'ga-rueckfall'), in_ = el('div'); r.appendChild(in_); r.tabIndex = 0;
    d.blatt.style.display = 'none'; d.mass.style.display = 'none'; d.menueKnopf.hidden = true; d.buehne.style.display = 'none'; d.teile.style.display = 'none';
    d.wurzel.insertBefore(r, d.sag);
    var def = id ? SZ[id] : null;
    d.ktitel.textContent = def ? t(def.titel) : t('k_atelier'); d.pfad.textContent = t('k_atelier');
    in_.appendChild(el('p', 'ga-notiz', t(grund)));
    if (!def) { in_.appendChild(knopf(t('k_nochmal'), 'ga-haupt', function () { Z.nochmal(); })); in_.appendChild(document.createTextNode(' ')); in_.appendChild(knopf(t('k_zu'), 'ga-neben', function () { ende(); })); Z.rueckSzene = null; return; }
    Z.rueckSzene = id;
    in_.appendChild(el('h2', '', t(def.titel))); in_.appendChild(el('p', '', t(def.satz)));
    if (def.reihe === 'pilz') in_.appendChild(el('p', 'ga-hinweis', t('k_pilz_hinweis')));
    var teile = [], i;
    try {                                                           // die Szene wird nur gebaut, um ihre Teile zu lesen; gezeichnet wird nichts
      var H = A.H, g = new THREE.Group(); H.q = Z.q || { stufe: 0, teilchen: 0.35, schatten: false, seg: function (n) { return Math.max(3, Math.round(n / 2)); } };
      var ret = def.baue({ THREE: THREE, gruppe: g, H: H, q: H.q, rnd: H.zufall(samenAus(id)), t: t, ruhig: true, regler: {}, sag: function () {}, stimmung: function () {} }) || {};
      teile = ret.teile || [];
      try { if (ret.weg) ret.weg(); } catch (e0) { /* egal */ }
      raeume(g);
    } catch (e) { fehler('rueckfall ' + id, e); }
    var ziele = [];
    for (i = 0; i < teile.length; i++) {
      in_.appendChild(el('h3', '', t(teile[i].titel))); in_.appendChild(el('p', '', t(teile[i].satz)));
      if (teile[i].mehr) in_.appendChild(el('p', '', t(teile[i].mehr)));
      if (teile[i].tiefer && ziele.indexOf(teile[i].tiefer) < 0) ziele.push(teile[i].tiefer);
    }
    for (i = 0; i < ziele.length; i++) (function (z) {
      var s = Z; szeneLaden(z).then(function (ok) { if (Z !== s || !ok || Z.rueckSzene !== id) return; in_.appendChild(knopf(t(SZ[z].titel), 'ga-neben', function () { Z.pfad.push({ szene: id }); rueckfall(z, 'k_ohne3d'); }, 'vor')); });
    })(ziele[i]);
    if (Z.pfad.length) in_.insertBefore(knopf(t('k_zurueck'), 'ga-neben', function () { var v = Z.pfad.pop(); rueckfall(v.szene, 'k_ohne3d'); }, 'zurueck'), in_.firstChild);
    r.scrollTop = 0;
  }

  /* ================================================================ Schliessen: alles abraeumen */
  function ende() { var cb = Z && Z.opt.amEnde; A.schliessen(true); if (cb) { try { cb(); } catch (e) { /* egal */ } } }
  A.schliessen = function (ohneRuf) {
    if (!Z) return;
    var s = Z, i, k, cb = s.opt.amEnde;
    s.schliesst = true;
    melde('zu', { szene: s.inst ? s.inst.id : null });
    if (s.raf) cancelAnimationFrame(s.raf);
    for (i = 0; i < s.zeitgeber.length; i++) clearTimeout(s.zeitgeber[i]);
    for (i = 0; i < s.zuhoerer.length; i++) s.zuhoerer[i][0].removeEventListener(s.zuhoerer[i][1], s.zuhoerer[i][2], s.zuhoerer[i][3]);
    s.rest = null;
    if (s.renderer) {
      try {
        hebeHervor(null);
        for (k in s.gebaut) if (Object.prototype.hasOwnProperty.call(s.gebaut, k)) verwirf(k);
        if (s.staub) { s.staub.geometry.dispose(); if (s.staubMat.map) s.staubMat.map.dispose(); s.staubMat.dispose(); }
        if (s.umgebung) s.umgebung.dispose();
        if (s.haupt && s.haupt.shadow.map) { s.haupt.shadow.map.dispose(); s.haupt.shadow.map = null; }
        s.welt.environment = null;
        s.renderer.renderLists.dispose();
        s.rest = { geometrien: s.renderer.info.memory.geometries, texturen: s.renderer.info.memory.textures, programme: s.renderer.info.programs ? s.renderer.info.programs.length : 0 };
        s.renderer.dispose(); s.renderer.forceContextLoss();
      } catch (e) { fehler('schliessen', e); }
      s.renderer.domElement.width = s.renderer.domElement.height = 1;
    }
    A._rest = s.rest; if (A.H) A.H._halb = {};
    if (s.dom && s.dom.wurzel && s.dom.wurzel.parentNode) s.dom.wurzel.parentNode.removeChild(s.dom.wurzel);
    var stil = document.getElementById('gs-atelier-stil'); if (stil && stil.parentNode) stil.parentNode.removeChild(stil);
    if (s.vorUeberlauf) { document.documentElement.style.overflow = s.vorUeberlauf[0]; document.body.style.overflow = s.vorUeberlauf[1]; }
    A.H && (A.H.dichte = 1, A.H.tempoFaktor = 1);
    Z = null; A.offen = false;
    try { if (s.vorFokus && s.vorFokus.focus && document.contains(s.vorFokus)) s.vorFokus.focus({ preventScroll: true }); } catch (e2) { /* egal */ }
    if (!ohneRuf && cb) { try { cb(); } catch (e3) { /* egal */ } }
  };

  /* ================================================================ Pruefhaken */
  /** Zustand fuer den Pruefstand. Aendert nichts. */
  A._pruef = function () {
    if (!Z) return { offen: false, rest: A._rest || null, szenen: Object.keys(SZ), reisen: RS.map(function (r) { return r.id; }) };
    var inst = Z.inst, teile = [], i, p, info = Z.renderer ? Z.renderer.info : null, fehlend = Object.keys(Z.fehlend);
    for (i = 0; inst && i < inst.teile.length; i++) { p = inst.teile[i]; teile.push({ id: p.id, name: p.nameEl.textContent, x: Math.round(p.x), y: Math.round(p.y), da: p.da, sichtbar: p.sicht, blass: p.blass, ohneName: p.ohne, links: p.links, tiefer: p.def.tiefer || null }); }
    return {
      offen: true, szene: inst ? inst.id : null, sprache: Z.sprache, ohne3d: Z.ohne3d, ruhig: Z.ruhig, bewegt: Z.bewegt, flug: !!Z.flug, teil: Z.teil ? Z.teil.id : null, folge: Z.folge, modus: Z.modus ? Z.modus.art : null,
      pfad: Z.pfad.map(function (x) { return x.szene; }), teile: teile, regler: inst ? JSON.parse(JSON.stringify(inst.w.regler)) : {},
      kamera: Z.cam ? { abstand: Z.cam.abstand, winkel: Z.cam.winkel, hoehe: Z.cam.hoehe, auf: [Z.cam.x, Z.cam.y, Z.cam.z] } : null, frei: Z.frei || null,
      zaehler: {
        dreiecke: inst ? inst.dreiecke : 0, dreieckeBild: info ? info.render.triangles : 0, aufrufe: info ? info.render.calls : 0, geometrien: info ? info.memory.geometries : 0, texturen: info ? info.memory.textures : 0,
        programme: info && info.programs ? info.programs.length : 0, bauMs: inst ? inst.bauMs : 0, bildMs: Z.regel ? Math.round(Z.regel.ema * 10) / 10 : 0, dpr: Z.renderer ? Z.renderer.getPixelRatio() : 0, stufe: Z.q ? Z.q.stufe : -1,
        dichte: A.H ? A.H.dichte : 1, bilder: Z.bilder, uhr: Z.zeit, laeuft: !!Z.raf, zuhoerer: Z.zuhoerer.length, zeitgeber: Z.zeitgeber.length, gebaut: Object.keys(Z.gebaut),
        kommt: Z.wunsch ? [Z.wunsch, Z.gebaut[Z.wunsch] ? (Z.gebaut[Z.wunsch].kalt || []).length : -1] : null        // die naechste Ansicht und wie viele Teile noch kalt sind (−1: noch nicht gebaut)
      },
      reglerListe: inst ? (inst.ret.regler || []).map(function (r) { return { id: r.id, art: r.art, werte: (r.werte || []).map(function (x) { return x.id; }), min: r.min, max: r.max, schritt: r.schritt, start: r.start }; }) : [],
      stoffe: inst ? (inst.ret.stoffe || []).slice() : [],
      fehler: Z.fehler.slice(), fehlendeTexte: fehlend, szenen: Object.keys(SZ), reisen: RS.map(function (r) { return r.id; })
    };
  };
  /** Haelt die Uhr an und rechnet ein Bild zur festen Zeit t (Sekunden). Gibt den Zustand zurueck. */
  A._still = function (zeit) {
    if (!Z || !Z.renderer || !Z.inst) return A._pruef();
    if (Z.raf) { cancelAnimationFrame(Z.raf); Z.raf = 0; }
    Z.steht = true;
    var n = Math.max(1, Math.round(((zeit || 0) - Z.zeit) * 30)), i;
    for (i = 0; i < n; i++) {
      Z.zeit += 1 / 30;
      if (Z.flug) flugSchritt(1 / 30);
      if (Z.inst.ret.bild && i < n - 1) { try { Z.inst.ret.bild(1 / 30, Z.zeit); } catch (e) { fehler('bild', e); break; } }
    }
    Z.zeit -= 1 / 30;
    var c = Z.cam, zl = Z.ziel; begrenze(); c.x = zl.x; c.y = zl.y; c.z = zl.z; c.abstand = zl.abstand; c.winkel = zl.winkel; c.hoehe = zl.hoehe;
    Z.massNeu = true; Z.legeNeu = true;
    einBild(1 / 30); Z.legeNeu = true; einBild(0);
    return A._pruef();
  };
  /** Nur fuer den Pruefstand: womit die offene Szene gebaut ist (Textschluessel statt Texte). */
  A._bauplan = function () {
    var r = Z && Z.inst ? Z.inst.ret : {}, i, x, aus = { teile: [], regler: [], stoffe: (r.stoffe || []).slice() };
    for (i = 0; i < (r.teile || []).length; i++) { x = r.teile[i]; aus.teile.push({ id: x.id, titel: x.titel, satz: x.satz, mehr: x.mehr || null, tiefer: x.tiefer || null }); }
    for (i = 0; i < (r.regler || []).length; i++) {
      x = r.regler[i];
      aus.regler.push({ id: x.id, titel: x.titel, art: x.art, ids: (x.werte || []).map(function (w) { return w.id; }), werte: (x.werte || []).map(function (w) { return w.titel; }), min: x.min, max: x.max });
    }
    return aus;
  };
  /** Nur fuer den Pruefstand: Rechenzeit von `bild()` je Bild in Millisekunden, ohne Zeichnen, gemittelt ueber n Bilder. */
  A._rechenzeit = function (n) {
    if (!Z || !Z.inst || !Z.inst.ret.bild) return 0;
    var i, t0 = performance.now(); n = n || 60;
    for (i = 0; i < n; i++) { Z.zeit += 1 / 30; Z.inst.ret.bild(1 / 30, Z.zeit); }
    return (performance.now() - t0) / n;
  };
  /** Nur fuer den Pruefstand: bedienen ohne Finger. */
  A._tu = function (was, a, b) {
    if (!Z || !Z.inst) return false;
    var i, ts = Z.inst.teile;
    if (was === 'teil') { for (i = 0; i < ts.length; i++) if (ts[i].id === a) { waehle(ts[i], { sofort: true }); return true; } if (!a) { waehle(null, { sofort: true }); return true; } return false; }
    if (was === 'regler') { stelle(a, b); return true; }
    if (was === 'folge') { folge(a || null); return true; }
    if (was === 'hinein') { if (Z.teil) hinein(Z.teil); return !!Z.teil; }
    if (was === 'reise') { starteReise(a, b); return true; }
    if (was === 'finde') { starteFinde(); return true; }
    if (was === 'menue') { menue(true); if (a) menueSeite(a); return true; }
    if (was === 'kamera') { var c = Z.ziel; setzeKamera(a.auf ? a.auf[0] : c.x, a.auf ? a.auf[1] : c.y, a.auf ? a.auf[2] : c.z, a.abstand || c.abstand, a.winkel === undefined ? c.winkel : a.winkel, a.hoehe === undefined ? c.hoehe : a.hoehe, true); return true; }
    return false;
  };
})();
