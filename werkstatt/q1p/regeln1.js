// ══ „Essbar?“ und „giftig?“ im Quiz ══ (v33.NEUP)
// Das Quiz wertete „Nur gekocht“ bei jedem Speisepilz als falsch und „Essbar“ als richtig, auch bei der roh giftigen Morchel. Jetzt sagt EINE Rechnung, was bei dieser ART richtig ist
// (`a`) und welche drei Antworten sicher falsch sind (`f`). Gibt die Liste keine eindeutige Antwort her, kommt `null`, und das Quiz fragt etwas anderes.
// Keine Antwort klingt harmloser als vorher: Das Schnell-Quiz sagte bei Stufe 2 „Mässig giftig“, die Ersatzfrage bei Stufe 3 „Stark giftig“. Es gilt je das stärkere Wort.
var GS_QUIZ_VORBEHALT = /(?:^|[^a-zäöü])roh|gekocht|gegart|durchgar|erhitz|abkoch|gift|toxisch|blausäure|solanin|oxals|alkaloid|cumarin|glykosid|schädig|unverträglich|in (?:kleinen|geringen|grossen|grösseren) mengen|schwanger|nur (?:die |reife|junge|gewürz|dekor)/i;
var GS_QUIZ_TEE = /(?:^|[^a-zäöü])tee|aufguss|absud/i, GS_QUIZ_TIERE = /futter|tiere|vieh|pferd|rinder|schafe|ziegen|hunde(?!rt)|katzen|kaninchen|geflügel|schweine/i;
var GS_QUIZ_KOST = /(?:^|[^a-zäöü])tee|tee(?![a-zäöü])|aufguss|essbar|geniessbar|speise|gekocht|gegart|gemüse|würz|küche|kulinar|futter/i;
// Eine Speise, die der Eintrag nennt. Tee, Öl oder „Zimmerpflanze“ allein machen keine Antwort „Essbar“
var GS_QUIZ_SPEISE = /essbar|geniessbar|speise|salat|gemüse|würz|marmelade|konfitüre|gelee|kompott|sirup|küche|kulinar|mehl|kaffee|suppe|pesto|spinat|dessert|likör|schnaps|smoothie|rohkost|kuchen|gebäck|püree|sauce|limonade|früchte|beeren|saft|oliven/i;
// Hier ist nur ein Teil essbar oder ein Teil giftig, auch wenn der Eintrag es nicht sagt: Blausäure in den Kernen von Steinobst (Prunus), die Samen des Ahorns, die Beeren des Spargels, Samen und
// Schale der Indianerbanane, beim Bocksdorn alles ausser den reifen Beeren, von der Waldkiefer nimmt man nur die Triebe. Hahnenfuss, Mohn und Schachtelhalm haben giftige Verwandte, Blaualgen bilden Gifte.
var GS_QUIZ_TEIL_LAT = /^(?:prunus|acer|asparagus|asimina|lycium|ranunculus|batrachium|papaver|equisetum|nostoc|oscillatoria|rivularia)\b|^pinus sylvestris\b/i;
// Hat die Art einen gefährlichen Doppelgänger? Gefragt sind alle ihre Einträge: Vor dem Schierling warnt nur einer der Fenchel. Es zählen nur Einträge der Liste und keine Vorlage (sie kommt
// erst zwei Sekunden nach dem Start dazu), sonst wäre die Frage des Tages auf zwei Geräten oder zweimal am selben Tag eine andere.
function _gsQuizDoppel(sp) {
  return _gsGiftNennt(sp, true) || _gsArtGruppe(sp, sp.lat).some(function (e) {
    if (e._eigen || e._lookalike_tpl || !_gsWarnungEcht(e.lookalike)) return false;
    return GS_SAMMEL_GEFAHR.test(e.lookalike) || String(e.lookalike).replace(/\([^)]*\)/g, ' ').split(/[,;\/]|\bund\b|\boder\b/i).some(function (w) {
      var x = w.trim().length > 2 ? gsMatchScanToDb(w.trim(), '') : null;
      return !!x && !_gsIstPilz(x) && (Number((_gsArtAnzeige(x) || x).tox) || 0) >= 3;
    });
  });
}
// So heisst auch eine giftige Art: Roter und Blutroter Hartriegel haben giftige Beeren, die Gewöhnliche Fetthenne hat Stufe 2, Berg-Wohlverleih ist die Arnika.
// Die Frage nennt nur den deutschen Namen, „Nicht giftig“ wäre darum keine sichere Antwort
var GS_QUIZ_ZWEI_NAMEN = /hartriegel|wohlverleih|^fetthenne/i;
function _gsQuizFrage(sp, typ) {   // typ 2: „Wie giftig ist …?“ · typ 5: „Ist … essbar?“
  // Was niemand geprüft hat, beantwortet auch das Quiz nicht: Aus der Stufe 0 einer ungeprüften Rotbuche würde sonst „Nicht giftig ✅“, gleich von welchem Weg die Art kommt
  if (!_gsQuizArt(sp) || !sp.name) return null;
  // Graukappe und Grauer Tintling stehen in der Liste noch einmal unter ihrem heutigen lateinischen Namen, dort als giftig: zwei Antworten auf dieselbe Frage
  if (/^(?:lepista nebularis|coprinellus atramentarius)\b/i.test(sp.lat || '')) return null;
  // Eine Zusage gilt nur, wenn sie jeder Eintrag der Art trägt: Vor grossen Mengen Ackersenf warnt nur einer von vieren
  var art = _gsArtAnzeige(sp) || sp, alle = [art].concat(_gsArtGruppe(sp, sp.lat).filter(function (e) { return e !== sp; })), stufe = Math.max(0, Math.min(5, Math.round(Number(art.tox) || 0))), pilz = sp.cat === 'pilz';
  // „Nicht essbar“ und „ungiftig“ sind klare Antworten, kein Vorbehalt
  var klar = function (s) { return String(s || '').replace(/(?:nicht|kein\S*|kaum|un)\s*-?\s*(?:für\s+)?(?:essbar|g?eniessbar|giftig|speise\S*|bekannte\s+(?:kulinarische\s+)?(?:verwendung|nutzung))/gi, ' ').trim(); }, text = klar(alle.map(function (e) { return [e.desc, e.uses, e.warning].join(' · '); }).join(' · ')), name = _gsLinaNorm(sp.name);
  // Sagt der Eintrag gar nichts zu Risiken, ist Stufe 0 nur ein Platzhalter: „Rainweide“ ist Liguster und trug sie aus einem Bestimmungsbuch.
  // Bei Rhabarber, Kartoffel, Bohne, Holunder, Tomate und Aprikose ist ein Teil giftig oder die rohe Frucht (GS_LINA_TEILE)
  var vorbehalt = alle.some(function (e) { return !!e.toxic || _gsWarnungEcht(klar(e.warning)); }) || !String(art.warning || '').trim() || GS_QUIZ_VORBEHALT.test(text) || GS_QUIZ_TEIL_LAT.test(sp.lat || '') || GS_LINA_TEILE.some(function (T) { return T.wer.test(name); });
  // Was die Liste selbst sagt, ist keine falsche Antwort: Tee und Heilanwendung („Nur als Tee“), Tiere („Nur als Tierfutter“, „Nur für Tiere giftig“)
  var tee = GS_QUIZ_TEE.test(text) || alle.some(function (e) { var h = String(e.medicinalUse || '').trim(); return !!h && !/^(?:kein|nicht|–|-)/i.test(h); }), tiere = GS_QUIZ_TIERE.test(text);
  var falsch = function (l) { l = l.filter(Boolean).slice(0, 3); return l.length === 3 ? l : null; },
    // Garen macht einen Giftpilz nicht essbar: Die bedingte Zusage steht darum auch als falsche Antwort da, ausser sein Text oder ein zweiter Eintrag spricht vom Kochen
    f = falsch(['Essbar ✅', pilz && stufe && !/koch|gegart|durchgar/i.test(text) && !alle.some(function (e) { return e.edible; }) ? 'Nur gut durchgegart, nach Pilzkontrolle ⚠️' : '', tee ? '' : 'Nur als Tee 🍵', tiere ? '' : 'Nur als Tierfutter 🐄', 'Auch roh essbar ✅']);
  if (typ === 2) {
    if (!stufe) return vorbehalt || pilz || GS_QUIZ_ZWEI_NAMEN.test(sp.name) ? null : { a: 'Nicht giftig ✅', f: ['Leicht giftig ⚠️', 'Stark giftig ☠️', 'Tödlich giftig ☠️'] };
    if (stufe <= 2) return { a: stufe === 2 ? 'Mässig giftig ⚠️' : 'Leicht giftig ⚠️', f: ['Nicht giftig ✅', 'Stark giftig ☠️', 'Tödlich giftig ☠️'] };
    if (/weidevieh|weidetier/i.test(text) && !/leber/i.test(text)) return null;   // „Giftig für Weidevieh“ steht beim Sumpf-Schachtelhalm, von Menschen steht dort nichts. Beim Jakobskreuzkraut schon: Es schädigt die Leber
    return { a: stufe === 5 ? 'Tödlich giftig ☠️' : 'Stark giftig ☠️', f: ['Nicht giftig ✅', 'Leicht giftig ⚠️', tiere ? 'Mässig giftig ⚠️' : 'Nur für Tiere giftig 🐄'] };
  }
  if (typ !== 5) return null;
  if (art.edible) {
    if (stufe >= 3) return null;   // „essbar“ und „giftig“ im selben Eintrag
    // Tintlinge, Hexen-Röhrlinge und Morcheln vertragen keinen Alkohol (dieselbe Regel wie bei den Rezepten): Der Antwort fehlte die Hälfte, dagegen hilft kein Garen.
    // Und sagt nur einer der Einträge „Nicht essbar“ wie beim Schwefelporling auf Nadelholz, ist die Antwort nicht eindeutig
    if (pilz && (_gsPilzOhneAlkohol({ plant: sp.name, plantLat: sp.lat }) || alle.some(function (e) { return (!e.edible && !e._unverified) || /nicht essbar/i.test(e.uses || ''); }))) return null;
    // „Pilze nie roh essen“ sagt die App bei jedem Speisepilz (pilz_garen). Einige wenige isst man trotzdem oft roh: Dort wäre „Auch roh essbar“ keine klar falsche Antwort
    if (pilz) return !/trüffel/i.test(sp.name) && !/^(?:agaricus bisporus|amanita caesarea|fistulina|pseudohydnum)\b/i.test(sp.lat || '') ? { a: 'Nur gut durchgegart, nach Pilzkontrolle ⚠️', f: ['Auch roh essbar ✅', 'Nur als Tee 🍵', 'Nicht essbar ❌'] } : null;
    // „Essbar“ ohne Zusatz gilt nur ohne gefährlichen Doppelgänger. Algen sammelt niemand vom Teich für die Küche, eine Salbe isst niemand
    return stufe || vorbehalt || sp.cat === 'alge' || GS_QUIZ_ZWEI_NAMEN.test(sp.name) || GS_SAISON_PRODUKT.test(sp.name) || !GS_QUIZ_SPEISE.test(klar(art.uses)) || _gsQuizDoppel(sp) ? null : { a: 'Essbar ✅', f: ['Giftig ☠️', 'Nicht essbar ❌', 'Nur als Tierfutter 🐄'] };
  }
  if (stufe) return f && { a: 'Giftig ☠️', f: f };   // „Nicht essbar“ stimmt hier auch und steht darum nicht als falsch da
  // „Nicht als essbar geführt“ heisst nicht „ungeniessbar“: Die Hagebutten der Kartoffelrose isst man. Gefragt wird das nur bei Pilzen und Moosen
  return (pilz || sp.cat === 'moos') && !GS_QUIZ_KOST.test(text) && f ? { a: 'Nicht essbar ❌', f: f } : null;
}
window._gsQuizFrage = _gsQuizFrage;
