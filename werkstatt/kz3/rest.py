# ── 4 · Ergebniskarte: Eintrag, Garten, Foto
ers('_',"  var _dbMatch = DB ? gsMatchScanToDb(r.name, r.latin) : null;\n","  var _dbMatch = DB ? gsMatchScanToDb(r.name, r.latin) : null, _dieArt = _gsFundEintrag(r.latin, r.name, _dbMatch, _gsFundKiErg(r));   // v33.NEUZ: Warnungen von _dbMatch, Verweise nur zum Eintrag DIESER Art\n")
ers('eintrag',"""    (_dbMatch ? '<button type="button" class="sr2-cta sr2-cta-primary" onclick="openDetail(\\'' + _gsOcStr(_dbMatch.id) +""","""    (_dieArt ? '<button type="button" class="sr2-cta sr2-cta-primary" onclick="openDetail(\\'' + _gsOcStr(_dieArt.id) +""")
ers('vetter',"""onclick="gsShowScanSteckbrief()">📋 ' + escHtml(_gsSatz('KI-Antwort')) + '</button>') + '</div>';""","""onclick="gsShowScanSteckbrief()">📋 ' + escHtml(_gsSatz('KI-Antwort')) + '</button>' + _gsNamensvetterKnopf(_dbMatch || _gsFundListe(r.latin, r.name, null), '')) + '</div>';""")
ers('garten',"    (_pflanze ? '' : dbSp ? '<button type=\"button\" class=\"sr2-zeile\" onclick=\"gsAddSpeciesToGarden(\\'' + _gsOcStr(dbSp.id) +","    (_pflanze ? '' : _dieArt ? '<button type=\"button\" class=\"sr2-zeile\" onclick=\"gsAddSpeciesToGarden(\\'' + _gsOcStr(_dieArt.id) +")
ers('foto',"    if (_dbMatch && conf >= 80 && window._gsLastScanB64","    if (_dieArt && conf >= 80 && window._gsLastScanB64")
ers('foto',"onclick=\"gsContributeScanPhoto(\\'' + _gsOcStr(_dbMatch.id) +","onclick=\"gsContributeScanPhoto(\\'' + _gsOcStr(_dieArt.id) +")
ers('steckbrief',"gsMatchScanToDb(r.name, r.latin) : null; if (real && real.id) { openDetail(real.id); return; } } catch(_){}","gsMatchScanToDb(r.name, r.latin) : null; real = _gsFundEintrag(r.latin, r.name, real, _gsFundKiErg(r)); if (real && real.id) { openDetail(real.id); return; } } catch(_){}")
ers('vergleich',"""      return { sp: sp, latin: (sp && sp.lat) || k.art.latin || '', name: k.art.name || '' };
""","""      sp = _gsFundEintrag(k.art.latin, k.art.name, sp);   // v33.NEUZ: neben der Gartenrose stand das Bild einer Wildrose
      return { sp: sp, latin: (sp && _gsFundIstArt(sp, k.art.latin, k.art.name) !== 'gruppe' && sp.lat) || k.art.latin || '', name: k.art.name || '' };
""")
# ── 5 · Die gespeicherte Scan-Ansicht: genau drei Zeilen (Ja der Koordination, 25.12.2026). Giftzeile, „Essbar“ und alles andere bleibt. Das Bild lädt der Lader am Ende zu `sp`: Der Rahmen steht nur, wenn `sp` die Art IST
FE="_gsFundEintrag(e.latin, e.name, sp, _gsFundKi(e))"
ers('ansichtbild',"""        (sp ? '<div style="padding:10px 16px 0;"><div style="font-size:var(--fs-sm);font-weight:700;color:var(--muted);margin-bottom:5px;">📷 '""","""        (sp && """+FE+""" === sp ? '<div style="padding:10px 16px 0;"><div style="font-size:var(--fs-sm);font-weight:700;color:var(--muted);margin-bottom:5px;">📷 '""")
ers('ansichtdb',"""            (sp ? '<button onclick="closeScanDetail();closeScanHistory();openDetail(\\'' + _gsOcStr(sp.id) +""","""            ("""+FE+""" ? '<button onclick="closeScanDetail();closeScanHistory();openDetail(\\'' + _gsOcStr("""+FE+""".id) +""")
ers('ansichtgarten',"""          (sp ? '<button onclick="closeScanDetail();if(typeof closeScanHistory===\\'function\\')closeScanHistory();if(typeof gsAddSpeciesToGarden===\\'function\\')gsAddSpeciesToGarden(\\'' + _gsOcStr(sp.id) +""","""          ("""+FE+""" ? '<button onclick="closeScanDetail();if(typeof closeScanHistory===\\'function\\')closeScanHistory();if(typeof gsAddSpeciesToGarden===\\'function\\')gsAddSpeciesToGarden(\\'' + _gsOcStr("""+FE+""".id) +""")
# Eine andere Möglichkeit angetippt und zurück: Der Satz der KI war weg, an seiner Stelle stand der der Liste oder der App. Er liegt jetzt daneben; kein bestehender Text ändert sich
ers('kizurueck',"  var kiName = h.ki_name || r._ki_name || h.name || '';\n","  var kiName = h.ki_name || r._ki_name || h.name || '', kiText = h.ki_warnung || (h.geaendert ? '' : h.warning || '');   // v33.NEUZ: Was die KI schrieb, bleibt daneben und zählt wieder, sobald ihre Art dasteht (_gsFundKiText)\n")
ers('kizurueck',"  else { delete h.ki_name; delete h.geaendert; }\n","  else { delete h.ki_name; delete h.geaendert; }\n  if (kiText) h.ki_warnung = kiText;\n")
ers('kirette',"      if (e.warning && !ziel.warning) ziel.warning = e.warning;\n","      if (e.warning && !ziel.warning) ziel.warning = e.warning;\n      if (e.ki_warnung && !ziel.ki_warnung) ziel.ki_warnung = e.ki_warnung;   // v33.NEUZ\n")
# ── 6 · Das Fenster eines Scans (hierhin führt eine Karte ohne Art der Liste)
ers('_',"""  var dbMatch = _gsVerlaufArt(item);
  var eigenMatch = dbMatch ? null : _gsEigeneArtZu(item.name, item.lat != null ? item.lat : item.latin);   // Nachlese N2
""","""  var latein = item.lat != null ? item.lat : item.latin, ort = _gsKarteiOrt(item.name, latein, _gsFundKiTafel(all)(item.name, latein)), woher = karte || ort;   // v33.NEUZ: derselbe deutsche Name allein ist nicht dieselbe Art
  var dbMatch = """+Z('verlauf',"ort.sp","_gsVerlaufArt(item)")+""", eigenMatch = dbMatch ? null : ort.eigen;   // Nachlese N2
  // Was auf der Karte warnt, steht auch in diesem Fenster. Vorher führte „☠️ Tödlich giftig“ (Eisenhut, eine Art ausserhalb der Liste) hierher, und hier stand kein Wort davon.
  // Gleiches gilt für den Warntext des Namensvetters und für eine Form, die unsere Liste nicht führt: Der Knopf zur essbaren Mandel stand unter der Bittermandel.
  var nurArt = """+Z('fensterform',"dbMatch && ort.form ? _gsScanNurArt({ latin: latein }, dbMatch) : ''","''")+""", laut = """+Z('fensterlaut',"_gsKarteiLaut(woher)","false")+""", zweit = !!dbMatch && _gsNormLat(latein || '') !== _gsNormLat(dbMatch.lat), schl = """+Z('fensterschluessel',"woher.key","''")+""";
  // Führt nur ein Zweitname zum Eintrag, steht auf dessen Seite nichts von dem, was die KI und der deutsche Name dazu warnen
  var vetter = laut ? woher.nur : dbMatch ? ("""+Z('fensterzweit',"zweit && _gsWarnText(ort.nur) ? ort.nur : null","null")+""") : ort.nur || (karte && karte.nur) || null;
  var marke = _gsKarteiMarke("""+Z('fensterkarte',"karte || ")+"""Object.assign({}, ort, { ki: _gsFundKi(item) })), warner = vetter || (nurArt ? dbMatch : null), warnung = """+Z('fenstertext',"_gsWarnText(warner)","''")+""";
  var notruf = """+Z('fenster145',"marke && marke.rang >= 1 && !/145/.test(warnung) ? ((window.gsI18n && gsI18n.t) ? gsI18n.t : function (k, f) { return f; })('tox_warn_default', 'Nicht essen. Bei Vergiftung: Tox Info Suisse 145') : ''","''")+""";
  var kiText = """+Z('fensterkitext',"(!dbMatch"+Z('fensterkioffen'," || nurArt || _gsArtOffen(dbMatch)")+Z('fensterkizweit'," || zweit")+") ? _gsFundKiText(item) : ''","''")+""";   // was die KI bei diesem Scan schrieb, wenn kein geprüfter Eintrag mit genau diesem Namen für ihn steht
""")
ers('_',"  if (g && g.uid) gsScanHistoryOpen(g.uid);\n","  if (g && g.uid) gsScanHistoryOpen(g.uid, g);   // v33.NEUZ: Das Fenster zeigt dieselbe Warnung wie die Karte\n")
ers('_',"function gsScanHistoryOpen(uidOrIdx) {\n","function gsScanHistoryOpen(uidOrIdx, karte) {\n")
ers('fenstermarke',"      time: _gsScanZeit(h) || '',   // v33.33: EIN Leser fuer drei Zeitfelder\n","      time: _gsScanZeit(h) || '',   // v33.33: EIN Leser fuer drei Zeitfelder\n      tox: h.tox, toxic: h.toxic"+Z('fensterwort',", warning: h.warning, ki_warnung: h.ki_warnung, geaendert: h.geaendert")+",   // v33.NEUZ: für die Warnung im Scan-Fenster\n")
ers('fenstermarke',"      time: c.ts || c.scannedAt || c.timestamp || '',\n      emoji: c.emoji || '🔬',\n      thumb:","      time: c.ts || c.scannedAt || c.timestamp || '',\n      tox: c.tox, toxic: c.toxic"+Z('fensterwort',", warning: c.warning")+",\n      emoji: c.emoji || '🔬',\n      thumb:")
ers('_',"""  var actions = '';
  if (dbMatch) {
    actions = '<button onclick="closeScanDetail();closeScanHistoryFull();setTimeout(""","""  var actions = '';
  if (nurArt) {
    actions = '<div style="flex:1;padding:13px;background:var(--surface2);border:1.5px dashed var(--border);border-radius:var(--r-md);font-size:var(--fs-sm);color:var(--text2);text-align:center;line-height:1.45;">🧬 ' +
      _gsSatzZwei('Unsere Artenliste führt die Art, aber nicht „{1}“. Ihre Angaben gelten für die Art — für „{1}“ sind sie nicht geprüft.', escHtml(nurArt)).text + '</div>';
  } else if (dbMatch && laut) actions = _gsNamensvetterKnopf(dbMatch, 'closeScanDetail();closeScanHistoryFull();', '', schl);   // zwei Arten, beide mit ihrem Latein
  else if (dbMatch) {
    actions = '<button onclick="closeScanDetail();closeScanHistoryFull();setTimeout(""")
ers('_',"""setTimeout(function(){openDetail(\\'' + _gsOcStr(dbMatch.id) + '\\');},200);""","""setTimeout(function(){openDetail(\\'' + _gsOcStr(dbMatch.id) + '\\',\\'' + _gsOcStr(schl) + '\\');},200);""")
ers('_',"""setTimeout(function(){openDetail(\\'' + _gsOcStr(eigenMatch.id) + '\\');},200);""","""setTimeout(function(){openDetail(\\'' + _gsOcStr(eigenMatch.id) + '\\',\\'' + _gsOcStr(schl) + '\\');},200);""")
ers('fensterliste',"""  } else {
    // SCANNER-6: nur, was die App weiss. „Dein Scan wurde automatisch zur Prüfung vorgeschlagen"
""","""  } else if (ort.liste) actions = _gsNamensvetterKnopf(ort.liste, 'closeScanDetail();closeScanHistoryFull();', '', schl);   // die Liste führt die Art, warnt aber leiser: kein „steht nicht in unserer Artenliste“
  else {
    // SCANNER-6: nur, was die App weiss. „Dein Scan wurde automatisch zur Prüfung vorgeschlagen"
""")
ers('fenstermarke',"""(typeof escHtml==='function'?escHtml(item.lat):item.lat) + '</div>' : '') +
          '</div>' +
          '<button onclick="closeScanDetail()" style="background:var(--surface2);border:none;width:34px;""","""(typeof escHtml==='function'?escHtml(item.lat):item.lat) + '</div>' : '') +
            (marke ? '<span class="gs-kk-marke" style="display:inline-block;background:' + marke.bg + ';color:' + marke.color + '">' + marke.sym + ' ' + escHtml(_gsToxWort(marke)) + '</span>' : '') +
          '</div>' +
          '<button onclick="closeScanDetail()" style="background:var(--surface2);border:none;width:34px;""")
ers('_',"""          '</div>' +
        '</div>' +
        (item.category ? '<div style="display:inline-block;padding:5px 11px;background:var(--bg-success-soft)""","""          '</div>' +
        '</div>' +
        (warnung || notruf || kiText ? '<div style="margin-bottom:14px;padding:10px 12px;border-radius:var(--r-md);background:var(--bg-danger-soft);color:var(--c-danger-d);font-size:var(--fs-sm);line-height:1.5;">⚠️ ' + [warnung ? escHtml(_gsWarnSatz(warner, warnung)) : '', kiText ? '<b>' + _gsSatzHtml('Hinweis der KI · nicht geprüft:') + '</b> ' + escHtml(kiText) : '', escHtml(notruf)].filter(Boolean).join('<br>') + '</div>' : '') +
        (item.category ? '<div style="display:inline-block;padding:5px 11px;background:var(--bg-success-soft)""")
ers('vetterfenster',"""        '<div style="display:flex;gap:8px;">' + actions + '</div>' +
      '</div>' +
    '</div>';

  var wrap = document.createElement('div');
  wrap.id = 'scan-detail-modal';
""","""        '<div style="display:flex;gap:8px;">' + actions + '</div>' +
        (nurArt ? _gsNamensvetterKnopf(dbMatch, 'closeScanDetail();closeScanHistoryFull();', _gsSatz('Die Art in der Liste: {1}', dbMatch.lat), schl) : _gsNamensvetterKnopf(vetter, 'closeScanDetail();closeScanHistoryFull();', '', schl)) +
      '</div>' +
    '</div>';

  var wrap = document.createElement('div');
  wrap.id = 'scan-detail-modal';
""")
# ── 7 · Wahl einer Alternative und Korrektur: Beschreibung, Standort und Latein nur von DIESER Art
NUTZ=re.search(r"\n    (if \(db\.uses[^\n]*\n)",h).group(1)   # seit v33.172 mit der Bedingung _gsScanNurArt
ers('korrektur',"""  if (db) {
    if (!neu.latin && db.lat) neu.latin = db.lat;
    neu.category = db.cat || neu.category;
    neu.family = db.fam || undefined;
    if (db.desc) neu.description = db.desc;
    if (db.habitat) neu.habitat = db.habitat;
    if (db.season) neu.season = db.season;
    """+NUTZ,"""  if (db) {
    neu.category = db.cat || neu.category;
    var _seine = _gsFundEintrag(neu.latin, neu.name, db);
    if (_seine) {   // v33.NEUZ: Wer „Rose“ eintippt, meint nicht Rosa elliptica. Die Warnungen unten gelten trotzdem.
      if (!neu.latin && _seine.lat) neu.latin = _seine.lat;
      neu.family = _seine.fam || undefined;
      if (_seine.desc) neu.description = _seine.desc;
      if (_seine.habitat) neu.habitat = _seine.habitat;
      if (_seine.season) neu.season = _seine.season;
      """+NUTZ.replace('db','_seine')+"""    }"""+Z('korrekturname',""" else if (!neu.latin) neu.latin = _gsNameEinzig(neu.name);   // „Winterling“ führt die Liste nur ungeprüft, aber nur eine Art heisst so
""","\n"))
# ── 8 · Lernen
def FN(t): return "_gsFundEintrag(a.lat, a.name, "+Z('lerntreffer',t,'null')+", ki)"   # dieselbe Antwort wie die Karte: Was in der Liste steht, wird nicht gelernt
ers('schonda',"""    if (!((binom && _gsNormLat(s.lat || '') === k) || (n && String(s.name || '').toLowerCase().trim() === n))) continue;
    if (s._community && !s._eigen && warnt) continue;
    return s;
  }
  return null;
}
window._gsArtSchonDa = _gsArtSchonDa;
""","""    if (s._community && !s._eigen && warnt) continue;
    if (s._eigen ? q.indexOf(' ') > 0 && _gsLatArt(s.lat) === q : binom && _gsNormLat(s.lat || '') === k) return s;
    if (!nachName && n && String(s.name || '').toLowerCase().trim() === n && _gsNameDeckt(s, a)"""+Z('lernlaut'," && (s._eigen || !_gsFundLauter(s, a.lat, a.name, t, ki))")+""") nachName = s;   // v33.NEUZ
  }
  return nachName;
}
window._gsArtSchonDa = _gsArtSchonDa;
""")
ers('schonda',"  var binom = !!(k && k.indexOf(' ') > 0), warnt = _gsEigeneArtWarnt(a);\n","  var binom = !!(k && k.indexOf(' ') > 0), warnt = _gsEigeneArtWarnt(a), q = _gsLatArt(a.lat), nachName = null;\n"+"  var t = gsMatchScanToDb(a.name, a.lat), ki = _gsFundKi(a);\n"+Z('schoninliste',"  var liste = "+FN('t')+";   // v33.NEUZ: dieselbe Antwort wie die Karte\n  if (liste"+Z('lerncommunity'," && !(liste._community && warnt)")+") return liste;\n"))
ers('lader',"        if (n && !nam[n]) nam[n] = sp;\n      };\n","        if (n) (nam[n] = nam[n] || []).push(sp);\n      };\n      // v33.NEUZ: Unter „Rose“ stehen Rosa elliptica und die Gartenrose. Derselbe Name zählt nur, wenn er dieselbe Art meint\n      var unter = function (nam, n, a) { return ((n && nam[n]) || []).find(function (s) { return _gsNameDeckt(s, a); }) || null; };\n")
ers('lader',"        var k = nl(a), n = nn(a), binom = !!(k && k.indexOf(' ') > 0);\n        var da = (binom && latEigen[k]) || (n && nameEigen[n]) || null;   // dieselbe Art zweimal in den eigenen Ablagen\n","        var k = nl(a), n = nn(a), binom = !!(k && k.indexOf(' ') > 0), q = _gsLatArt(a.lat);\n        var da = (q.indexOf(' ') > 0 && latEigen[q]) || unter(nameEigen, n, a);   // dieselbe Art zweimal in den eigenen Ablagen\n")
ers('lader',"          da = (binom && latDa[k]) || (n && nameDa[n]) || null;\n","          var t = _gsListenTreffer(a, nListe), ki = _gsFundKi(roh);\n          da = "+Z('schoninliste',FN('t')+" || ")+"(binom && latDa[k]) || unter(nameDa, n, a);\n"+Z('lernlaut',"          if (da && _gsFundLauter(da, a.lat, a.name, t, ki)) da = null;   // nur ein alter Name führt hierher, und die KI oder der Namensvetter warnt lauter: Sie bleibt eine eigene Art mit ihrer Warnung\n"))
ers('lader',"        neu.push(a); merke(a, latEigen, nameEigen); erg.geladen++;\n","        neu.push(a); if (q.indexOf(' ') > 0) latEigen[q] = a; if (n) (nameEigen[n] = nameEigen[n] || []).push(a); erg.geladen++;\n")
# Heisst sie wie eine giftige Art der Liste, gilt deren Warnung auch auf ihrer Seite
ers('_',"        neu.push(a); "+("merke(a, latEigen, nameEigen); erg" if 'lader' in OHNE else "if (q.indexOf"),Z('vetterstufe',"        vetterAn(a, a);\n")+"        neu.push(a); "+("merke(a, latEigen, nameEigen); erg" if 'lader' in OHNE else "if (q.indexOf"))
ers('_',"      var nimm = function (roh, quelle) {\n        var a = _gsEigeneArt(roh, quelle);\n","""      // Heisst sie wie eine andere Art der Liste (`von` ist sie selbst oder ein zweiter Name für sie), gilt deren Warnung auch auf ihrer Seite: die Stufe, oder der Text („LEBENSGEFAHR: Verwechslung mit Herbstzeitlose“)
      var vetterRang = Object.create(null), vetterAn = function (ziel, von) {
        var vet = _gsAffArt(von.name, von.lat, _gsListenTreffer(von, nListe)), r = _gsKarteiStufe(vet), s = Math.round(r);
        if (r > 0.4 && r > (vetterRang[ziel.id] || 0)) { vetterRang[ziel.id] = r; ziel._vetter = vet.id; if (s >= 1 && s >= (ziel.tox || 0)) { ziel.tox = s; ziel._vetterStufe = true; } }
      };
      var nimm = function (roh, quelle) {
        var a = _gsEigeneArt(roh, quelle);
""")
ers('zweitname',"          erg.doppelt++;\n","          if (da._eigen) {   // Der Name, der hier wegfällt, oder die zweite Antwort der KI kann das sein, was warnt\n            vetterAn(da, a);\n            if (a.tox > (da.tox || 0)) { da.tox = da.ki_tox = a.tox; delete da._vetterStufe; } if (a.toxic === true) da.toxic = true;\n            if (!da.warning && a.warning) da.warning = a.warning;\n          }\n          erg.doppelt++;\n")
ers('merkweg',"    if (opts && opts.niemand) _gsEigeneSitzung = [];\n","    if (opts && opts.niemand) { _gsEigeneSitzung = []; _gsTrefferMerk = Object.create(null); }\n")
ers('_',"function gsEigeneArtenLaden(anlass, opts) {\n","""// v33.NEUZ: Wen nimmt die Erkennung zu einer gelernten Art? Ist es die Art selbst, wird sie nicht gelernt. Heisst sie nur gleich wie eine giftige („Blauer Eisenhut“, Aconitum carmichaelii), warnt ihre Karte,
// und ihre Seite auch; eine Entwarnung kommt nie von dort. Zu suchen kostet Millisekunden: einmal je Name, solange die Liste (`n` Einträge) dieselbe ist.
var _gsTrefferMerk = Object.create(null), _gsTrefferMerkN = -1, _gsTrefferWort = null;
// Bei einem fremden Namen geht gsMatchScanToDb die ganze Liste durch (4 ms), und beim Start fragt jede gelernte Art. Ob es etwas finden kann, sagt ein Verzeichnis aller Namen und Namensteile.
function _gsTrefferMoeglich(a) {
  var klein = function (x) { return '=' + String(x || '').toLowerCase().trim(); }, teile = function (x) { return String(x || '').split(/[\\/,()]+/).map(function (y) { return _gsNorm(y); }).filter(function (y) { return y && y.length >= 5; }); };
  if (!_gsTrefferWort) { _gsTrefferWort = Object.create(null); DB.forEach(function (s) { if (_gsListenEintrag(s) && s.name) teile(s.name).concat(klein(s.name)).forEach(function (w) { _gsTrefferWort[w] = 1; }); }); }
  return !!(_gsTrefferWort[klein(a.name)] || (_gsLatIndex()[_gsNormLat(a.lat)] || []).some(_gsListenEintrag) || teile(a.name).some(function (w) { return _gsTrefferWort[w]; }) || _gsSynZiele((window.GS_SYNONYMS || {})[_gsSearchNorm(a.name)]).length);
}
function _gsListenTreffer(a, n) {
  var k = a.name + '|' + (a.lat || ''), t;
  if (_gsTrefferMerkN !== n) { _gsTrefferMerk = Object.create(null); _gsTrefferMerkN = n; _gsTrefferWort = null; }
  if (_gsTrefferMerk[k] === undefined) {
    t = ("""+Z('verzeichnis','_gsTrefferMoeglich(a) && ')+"""gsMatchScanToDb(a.name, a.lat)) || null;
"""+Z('treffereigen',"""    if (t && t._eigen) t = _gsVorsichtigste(_gsArtGruppe(t, a.lat).filter(_gsListenEintrag)) || null;   // die gelernte Art selbst, neben einer Community-Art: Sie ist nicht ihr eigener Namensvetter
""")+"""    _gsTrefferMerk[k] = t;
  }
  return _gsTrefferMerk[k];
}
function gsEigeneArtenLaden(anlass, opts) {
""")
ers('vettertext',"  if (kiStufe != null && kiStufe >= 1 && kiStufe <= 5) zeilen.push(","  var vet = sp._vetter ? DB.find(function (x) { return x && x.id === sp._vetter; }) : null;   // v33.NEUZ: Die Stufe oben kommt aus der Liste, nicht von der KI\n  if (vet && sp._vetterStufe) zeilen.push(li('⚠️', escHtml(_gsSatz('Die Warnung oben stammt aus unserer Liste, von „{1}“ ({2}). Ob deine Art genauso giftig ist, hat niemand geprüft.', vet.name, vet.lat || '–')) + _gsNamensvetterKnopf(vet, '')));\n  else if (kiStufe != null && kiStufe >= 1 && kiStufe <= 5) zeilen.push(")
ers('schreiber1',"    if (userDb.find(function(s){ return (s.name||'').toLowerCase() === (r.name||'').toLowerCase() && (!s.uid || s.uid === _wer); })) return;\n","    if (userDb.find(function(s){ return (s.name||'').toLowerCase() === (r.name||'').toLowerCase() && (!s.uid || s.uid === _wer) && !_gsZweiArten(s.lat, r.latin); })) return;\n")
ers('schreiber2',"""  var already = DB && DB.find(function(s) {
    return (s.name || '').toLowerCase() === (r.name || '').toLowerCase();
  });
""","""  var already = _gsArtSchonDa(_gsBelegAusScan(r) || { name: r.name, lat: r.latin, tox: null });   // v33.NEUZ: dieselbe Regel wie der Lader
""")
ers('schreiber2',"  if (confirmed.find(function(s){ return s.name === r.name; })) return;\n","  if (confirmed.find(function(s){ return s.name === r.name && !_gsZweiArten(s.lat, r.latin); })) return;\n")
ers('zu',"""  var k = (typeof _gsNormLat === 'function') ? _gsNormLat(lat || '') : '', n = String(name || '').toLowerCase().trim();
  for (var i = 0; i < DB.length; i++) {
    var sp = DB[i];
    if (!sp || !sp._eigen) continue;
    if ((k && k.indexOf(' ') > 0 && _gsNormLat(sp.lat || '') === k) || (n && String(sp.name || '').toLowerCase().trim() === n)) return sp;
  }
  return null;
}
""","""  var k = _gsLatArt(lat), n = String(name || '').toLowerCase().trim(), nachName = null;
  for (var i = 0; i < DB.length; i++) {
    var sp = DB[i];
    if (!sp || !sp._eigen || _gsZweiArten(sp.lat, lat)) continue;
    if (k.indexOf(' ') > 0 && _gsLatArt(sp.lat) === k) return sp;   // das genaue Binomen geht einem anderen Gattungsnamen vor
    if (n && String(sp.name || '').toLowerCase().trim() === n) { """+Z('zuzwei',"if (nachName && k.indexOf(' ') < 0) return null; ")+Z('zugenau',"nachName = nachName || sp;","return sp;")+""" }   // „Palme“ ohne Latein: Zwei gelernte Palmen, und niemand weiss, welche
  }
  return nachName;
}
""")
# ── 9 · Entfernen: nur die eine Art, nicht jede mit demselben deutschen Namen
ers('weg',"    if (!roh || typeof roh !== 'object') return false;\n    var n = _gsArtEingangName(roh.name || '').toLowerCase().trim();   // a946: gefaltet wie der Name in der Liste (sp.name)\n    var l = (typeof _gsNormLat === 'function') ? _gsNormLat(roh.lat || '') : '';\n",
  "    if (!roh || typeof roh !== 'object' || _gsZweiArten(roh.lat, sp.lat)) return false;\n    var n = _gsArtEingangName(roh.name || '').toLowerCase().trim();   // a946: gefaltet wie der Name in der Liste (sp.name)\n    var l = _gsLatArt(roh.lat);\n")
ers('entfernen',"    return !!((n && n === name) || (lk && lk.indexOf(' ') > 0 && l === lk));\n","    if (!((n && n === name) || (lk && lk.indexOf(' ') > 0 && l === lk))) return false;\n    if (_gsLatWort(roh.lat) === _gsLatWort(sp.lat)) return true;\n    // v33.NEUZ: Nur ein alter Name oder der deutsche führt hierher. Steht für diesen Fund eine Art der Liste, ist er ein anderer und bleibt: Wer den Gifthäubling (Pholiota mutabilis) entfernt, behält das Stockschwämmchen\n    var a = _gsEigeneArt(roh, 'scan'), da = a && _gsArtSchonDa(a);\n    return !da || !!da._eigen;\n")
ers('weg',"  var lk = (typeof _gsNormLat === 'function') ? _gsNormLat(sp.lat || '') : '';\n  var trifft = function (roh) {\n","  var lk = _gsLatArt(sp.lat);\n  var trifft = function (roh) {\n")
ers('vergessen',"function _gsEigeneArtVergessen(quelle, name) {\n","function _gsEigeneArtVergessen(quelle, name, lat) {\n")
ers('vergessen',"    return !!(name && _gsArtEingangName((s.roh && s.roh.name) || '') !== _gsArtEingangName(name));   // a946","    return !!(name && (_gsArtEingangName((s.roh && s.roh.name) || '') !== _gsArtEingangName(name) || _gsZweiArten(s.roh && s.roh.lat, lat)));   // a946")
ers('vergessen',"  _gsEigeneArtVergessen(null, sp.name);\n","  _gsEigeneArtVergessen(null, sp.name, sp.lat);\n")
ers('vergessen',"_gsEigeneArtVergessen('scan', e.name || e);","_gsEigeneArtVergessen('scan', e.name || e, e.lat);")
ers('vergessen',"_gsEigeneArtVergessen('scan', x.c.name);","_gsEigeneArtVergessen('scan', x.c.name, x.c.lat);")
ers('mitart',"    var a = liste.find(function (h) { return h && !_gsScanIst(h, k) && _gsScanNameGleich(c, h); });","    var a = liste.find(function (h) { return h && !_gsScanIst(h, k) && _gsScanNameGleich(c, h) && !(String(c.name || '').toLowerCase().trim() === String(h.name || '').toLowerCase().trim() && _gsZweiArten(c.lat, h.latin)); });")
# ── 10 · Die Seite hinter der Karte: Was die Karte warnt, steht auch hier
ers('_',"function openDetail(id){\n","function openDetail(id, karte){   // v33.NEUZ: `karte`: der Schlüssel der Karteikarte, die hierher führt, wenn sie mehr weiss als diese Seite\n")
ers('favoritkarte',"DB.some(s => s && s.id === _ziel)) return openDetail(_ziel); }","DB.some(s => s && s.id === _ziel)) return openDetail(_ziel, karte || _gsKarteiZu(idStr)); }   // v33.NEUZ: mit der Warnung ihrer Karte")
ers('_',"  var warnHtml = nameBox + unvBox + korrBox + giftBox + _gsPilzSatz(sp, _unv);\n","""  // Eine gelernte Art, die heisst wie eine der Liste: Was die Liste unter diesem Namen warnt, steht auch hier. „Bärlauch (Allium tricoccum)“ verschwieg die Herbstzeitlose
  var _vet = sp._eigen && sp._vetter ? DB.find(function (x) { return x && x.id === sp._vetter; }) : null, _vetText = _gsWarnText(_vet);
  var vetterBox = """+Z('vetterkasten',"_vetText ? _gsAkKasten('⚠️', '', escHtml(_gsWarnSatz(_vet, _vetText)) + (sp._vetterStufe ? '' : _gsNamensvetterKnopf(_vet, '')), 'warn-box') : ''","''")+""";
  var warnHtml = (karte ? _gsKarteiKasten(karte, sp) : '') + nameBox + unvBox + korrBox + giftBox + vetterBox + _gsPilzSatz(sp, _unv);
""")
# „giftig“ ohne Zahl zählt wie überall als 3: Auch diese Seite nennt die 145 (nur gelernte Arten, die Liste führt keine ohne Zahl)
ers('ohnestufe145',"_stark = !(sp.tox < 3), _toedlich","_stark = !(sp.tox < 3) || (sp.toxic === true && !(+sp.tox >= 1)), _toedlich")
unbekannt=OHNE-GENUTZT; assert not unbekannt, unbekannt
io.open(P,'w',encoding='utf-8').write(h); print('ok ohne',','.join(sorted(OHNE)) or '-')
if '--liste' in sys.argv: print(' '.join(sorted(GENUTZT)))
