# q2_patch.py <worktree mit Quiz-Paket 1> [ohne=…] — Quiz-Paket 2 (v33.NEUQ): jede Frage hat eine richtige Antwort · die Karte der Startseite hat einen Schreiber · richtige Antworten zählen im Profil
import io, sys
W = sys.argv[1].rstrip('/') + '/'; P = W + 'index.html'; ohne = set(x for x in (sys.argv[2].split('=')[1] if len(sys.argv) > 2 else '').split(',') if x)
S = '@@WERKSTATT@@/'; t = io.open(P, encoding='utf-8').read(); regeln = io.open(S + 'q2p/regeln2.js', encoding='utf-8').read(); benutzt = set()
def eins(a, b, n=1):
    global t; assert t.count(a) == n, (t.count(a), a[:120]); t = t.replace(a, b)
def weg(von, bis, mind, hoch, ersatz=''):   # von (einschliesslich) bis bis (ausschliesslich)
    global t; assert t.count(von) == 1, (t.count(von), von[:90]); i = t.index(von); j = t.index(bis, i); assert mind <= j - i <= hoch, (j - i, von[:90]); t = t[:i] + ersatz + t[j:]
def reg(name, a, b):   # Rückbau in der Rechnung selbst (Gegenprobe)
    global regeln; benutzt.add(name)
    if name in ohne: assert regeln.count(a) == 1, (name, regeln.count(a), a[:120]); regeln = regeln.replace(a, b)
def aus(name): benutzt.add(name); return name in ohne
reg('ort', "return !o[1].test(alles) && !o[2].test(alles);", "return o[0] !== erst.n;")
reg('orttext', "alles = h + ' ' + [sp.cat, sp.name, sp.desc, sp.uses].join(' ').toLowerCase()", "alles = h")
reg('saison', "z.filter(function (x) { return !x.w; })", "z.filter(function (x) { return x !== best; })")
reg('verrat', "!kat || sp.name.toLowerCase().indexOf(sp.cat) >= 0 ? null", "!kat ? null")
reg('dreh', "k = f.length ? dreh % f.length : 0", "k = 0")
# 1 · die Rechnung: „giftig?“ und „essbar?“ aus Paket 1 bleiben, wie sie sind
eins("// ══ „Essbar?“ und „giftig?“ im Quiz ══ (v33.", regeln + "// ══ „Essbar?“ und „giftig?“ im Quiz ══ (v33.")
eins("function _gsQuizFrage(sp, typ) {   // typ 2: „Wie giftig ist …?“ · typ 5: „Ist … essbar?“\n", "function _gsQuizFrage(sp, typ) {   // typ 2: „Wie giftig ist …?“ · typ 5: „Ist … essbar?“ · die übrigen: _gsQuizFrageFeld\n  if (!sp || !sp.name) return null;\n  if (typ !== 2 && typ !== 5) return _gsQuizFrageFeld(sp, typ);\n")
eins("  if (!_gsQuizArt(sp) || !sp.name) return null;\n", "  if (!_gsQuizArt(sp)) return null;\n")
eins("  if (typ !== 5) return null;\n  if (art.edible) {\n    if (stufe >= 3) return null;", "  if (art.edible) {\n    if (stufe >= 3) return null;")
weg("// Canonical Buckets — nutzen für Saison/Habitat statt freier Strings\n", "// S2 (08.12.2026): das Quiz WERTET — eine eigene Art", 1300, 2600)
bau = """// Hier bauen die Ersatzfrage des Tagesquiz, Battle und „Üben“ ihre Fragen. Name, Binomen, Gruppe, Saison und Standort sind die des Eintrags; Giftstufe und Essbarkeit kommen von
// der ART (_gsArtAnzeige, v33.27: das Quiz WERTET). Hat der gewünschte Fragetyp bei dieser Art keine eindeutige Antwort, kommt der nächste, der eine hat.
function dqBuildQuestion(sp, typeIdx, others) {
  var typ = typeIdx % 7, fr = _gsQuizFrage(sp, typ);
  for (var v = 1; v < 7 && !fr; v++) fr = _gsQuizFrage(sp, typ = (typeIdx + v) % 7);
  if (!fr) return null;
  // Dieselbe Art unter einem anderen Namen ist keine falsche Antwort: „Herbsttrompete“ und „Totentrompete“ sind ein Pilz
  var norm = _gsNormLat(sp.lat || ''), andere = (others || []).filter(function (s) { return s && s.name && s.name !== sp.name && !(norm && _gsNormLat(s.lat || '') === norm); });
  // Das Zeichen gehört zum Fragetyp. Vorher stand ☠️ über „Wie giftig ist …?“ und 🍽️ über „Ist … essbar?“ und verriet die Antwort
  var F = [
    { icon: sp.emoji || '🌿', q: 'Was ist das für eine Art?', hint: sp.lat ? '(' + sp.lat + ')' : '', w: andere.map(function (s) { return s.name; }) },
    { icon: '🗂️', q: 'Zu welcher Gruppe gehört ' + sp.name + '?' },
    { icon: '🧪', q: 'Wie giftig ist ' + sp.name + '?' },
    { icon: '🔬', q: 'Lateinischer Name von ' + sp.name + '?', w: andere.map(function (s) { return s.lat; }).filter(Boolean) },
    { icon: '📅', q: 'Wann hat ' + sp.name + ' Hauptsaison?' },
    { icon: '🍽️', q: 'Ist ' + sp.name + ' essbar?' },
    { icon: '🌍', q: 'Wo wächst ' + sp.name + ' typischerweise?' }
  ][typ];
  return { icon: F.icon, q: F.q, hint: F.hint || '', a: fr.a, wrong: F.w || fr.f };
}
"""
def bauers(name, a, b):
    global bau
    if aus(name): assert bau.count(a) == 1, a[:80]; bau = bau.replace(a, b)
bauers('zeichen', "icon: '🧪'", "icon: (sp.tox >= 3 ? '☠️' : sp.tox >= 1 ? '⚠️' : '✅')")
bauers('zwilling', " && !(norm && _gsNormLat(s.lat || '') === norm)", "")
bauers('ausweg', "  for (var v = 1; v < 7 && !fr; v++) fr = _gsQuizFrage(sp, typ = (typeIdx + v) % 7);\n", "")
weg("function dqBuildQuestion(sp, typeIdx, others) {\n", "function dqCalcPoints(correct, timeUsed, streak) {", 3500, 6000, bau + "\n")
# 2 · Battle und „Üben“ fragen jetzt auch nach Gift und Essbarkeit; gefragt wird nur, was eine eindeutige Antwort hat, und nichts gilt als geübt, was niemand gesehen hat
if not aus('battle'): eins("    if (typeIdx === 2 || typeIdx === 5) continue;   // wie bisher: Battle fragt nicht nach Gift und Essbarkeit\n", "")
eins("""// Ein Fragetyp wird nur gestellt, wenn die Art das Feld auch HAT. Gemessen am
// 12.09.2026: `season` steht bei 67 %, `habitat` bei 78 % der Eintraege — und
// `dqBuildQuestion` faellt bei beiden auf einen Vorgabewert zurueck
// (`sp.season || 'Ganzjaehrig'`, `sp.habitat || 'Verschiedene Standorte'`).
// Fuer das Tagesquiz ist das ein Rueckfall; hier waere es etwas anderes: eine
// Karte, die jemand auswendig lernt, obwohl die Antwort nur bedeutet, dass das
// Feld leer ist — 1'435 bzw. 951 Eintraege. Wer eine Antwort UEBT, uebt sie
// richtig oder gar nicht.
""", """// Ein Fragetyp wird nur gestellt, wenn die Art eine eindeutige Antwort hat (_gsQuizFrage, v33.NEUQ). Wer eine Antwort UEBT, uebt sie richtig oder gar nicht.
""")
eins("""  var da = function (v) { return v != null && String(v).trim() !== '' && String(v).trim() !== '\\u2013'; };
  if (typ === 4) return da(sp.season);
  if (typ === 6) return da(sp.habitat);
  if (typ === 3 || typ === 0) return da(sp.lat) && da(sp.name);
  return true;   // Kategorie, Giftstufe und Essbarkeit stehen an jedem Eintrag
}
""", """  if (typ === 0) typ = 3;   // „Was ist das für eine Art?“ zeigt das Binomen als Hinweis und braucht es darum wie die Frage danach
  var k = sp.id + '|' + typ; if (!(k in _gsTrTypMerk)) _gsTrTypMerk[k] = !!_gsQuizFrage(sp, typ);
  return _gsTrTypMerk[k];
}
var _gsTrTypMerk = Object.create(null);   // gsTrainingLaden fragt bei jeder fälligen Karte, dreimal je Antwort; _gsArtenListeNeu leert ihn
""")
KM = "  try { _gsKarteiMerk = Object.create(null); _gsKarteiMerkN = -1; setTimeout(_gsKarteiAuffrischen, 0); } catch (_) {}   // v33.169: welche Art ein Scan meint\n"
eins(KM, KM + ("  try { _gsTrTypMerk = Object.create(null); } catch (_) {}   // v33.NEUQ: welche Fragen „Üben“ zu einer Art stellt\n" if not aus('merker') else ""))
if not aus('karteileiche'):
    eins("""      if (_gsTrainingArtZuSchluessel(k)) return;
""", """      var sp = _gsTrainingArtZuSchluessel(k);
      // v33.NEUQ: Auch eine fällige Karte, deren Frage nicht mehr gestellt wird, ruht. Sie stünde sonst für immer als „heute fällig“ da
      if (sp) { if (String(t.karten[k].faellig || '') <= heute && !_gsTrainingTypOk(sp, parseInt(String(k).split('|')[1], 10) || 0)) ruht[k] = 1; return; }
""")
    eins("""  faellig = faellig.filter(function (k) { return _gsTrainingTypOk(_gsTrainingArtZuSchluessel(k), parseInt(String(k).split('|')[1], 10) || 0); });
""", """  faellig = faellig.filter(function (k) { return !t.ruht[k]; });
""")
import re as _re
P1 = _re.search(r"    if \(typ === 2 \|\| typ === 5 \|\| !_gsTrainingTypOk\(sp, typ\)\) continue;   // (v33\.\w+): nach Gift", t); assert P1, 'Paket 1 fehlt'; V1 = P1.group(1)
eins("    if (typ === 2 || typ === 5 || !_gsTrainingTypOk(sp, typ)) continue;   // " + V1 + ": nach Gift und Essbarkeit fragt „Üben“ nicht, also auch keine neue Karte dazu\n", "    if ((kat && typ === 1) || !_gsTrainingTypOk(sp, typ)) continue;   // wer „Pilze“ übt, wird nicht gefragt, ob es ein Pilz ist\n" if not aus('gruppe') else "    if (!_gsTrainingTypOk(sp, typ)) continue;\n")
UEB = "  if (falsch.length < 3 || n.typ === 2 || n.typ === 5) {   // eine Frage ohne drei echte Ablenker ist keine Frage; nach Gift und Essbarkeit fragt „Üben“ wie bisher nicht\n"
eins(UEB, "  if (falsch.length < 3) {   // eine Frage ohne drei echte Ablenker ist keine Frage\n" if not aus('ueben') else UEB)
if not aus('still'):
    eins("function _gsTrainingRender() {\n", "function _gsTrainingRender(versuch) {\n")
    eins("function gsTrainingBuchen(schluessel, richtig, still) {   // still (" + V1 + "): weggelegt, ohne dass sie jemand gesehen hat\n", "function gsTrainingBuchen(schluessel, richtig) {\n")
    eins("if (!still) k.r = (k.r | 0) + 1; }", "k.r = (k.r | 0) + 1; }"); eins("  if (!still) t.heute = (t.heute | 0) + 1;\n", "  t.heute = (t.heute | 0) + 1;\n")
    eins("""    gsTrainingBuchen(n.karte, true, true);   // still wegsortieren, nicht dem Spieler vorlegen
    return _gsTrainingRender();
""", """    // v33.NEUQ: neu ziehen statt buchen. Vorher zählte so eine Karte als „richtig“, ohne dass sie jemand gesehen hatte: Nach 60 gezeigten Karten standen 80 im Lernstand
    if ((versuch | 0) < 5) return _gsTrainingRender((versuch | 0) + 1);
    window._gsTr = null; frage.textContent = _gsSatz('Diese Karte lässt sich gerade nicht bauen.'); opts.innerHTML = '';
    return;
""")
# 3 · die Karte der Startseite hat EINEN Schreiber: renderDailyQuizTeaser. Das alte Schnell-Quiz und sein Fenster ohne Zugang sind weg
if not aus('karte'):
    weg("// ── Täglich-Quiz ───────────────────────────────────────────\nlet _quizAnswered = false;\n", "// WETTER: HOME WIDGET + GARTEN DETAIL + STURMWARNUNG\n", 9000, 16000)
    weg("<!-- ─── QUIZ MODAL ──────────────────────────────────────── -->\n", "<!-- ═══ RECHTLICHE TEXTE MODAL ══════════════════════════════ -->\n", 1200, 3000)
    i = t.index("  // Quiz auf Home-Screen initialisieren\n"); j = t.index("    }, 100);\n  }\n", i) + len("    }, 100);\n  }\n") if "    }, 100);\n  }\n" in t[i:i + 900] else -1
    assert 200 < j - i < 700, j - i; t = t[:i].rstrip("\n") + "\n" + t[j:]
    weg("    // Daily Quiz initialisieren\n    setTimeout(function(){\n      try { if (typeof initQuiz", "    // Profile-Bar sofort aktualisieren (für auto-login)\n", 100, 260)
    weg("function gsUpdateQuizCard() {\n", "// Legacy fallbacks\n", 300, 700)
    eins("    function(){ if (typeof gsUpdateQuizCard === 'function') gsUpdateQuizCard(); },     // Pkt/Tage\n", "")
    eins("  'quiz_pts':'Pkt',\n  'quiz_days':'Tage',\n", "")
    eins("    var rEl = document.getElementById('quiz-result');\n    var stEl = document.getElementById('quiz-streak');\n", "    var stEl = document.getElementById('quiz-streak');\n")
    eins("""      if (rEl) rEl.style.display = 'none';
      try { if (typeof gsBattleBadgeRefresh === 'function') gsBattleBadgeRefresh(); } catch(_){}
      return;
""", """      if (!vorab) try { if (typeof gsBattleBadgeRefresh === 'function') gsBattleBadgeRefresh(); } catch(_){}
      return;
""")
    eins("""    if (rEl) rEl.style.display = 'none';
    try { if (typeof gsBattleBadgeRefresh === 'function') gsBattleBadgeRefresh(); } catch(_){}
  } catch(e) { console.log('[GS] renderDailyQuizTeaser:', e.message); }
""", """    if (!vorab) try { if (typeof gsBattleBadgeRefresh === 'function') gsBattleBadgeRefresh(); } catch(_){}
  } catch(e) { console.log('[GS] renderDailyQuizTeaser:', e.message); }
""")
    i = t.index('      <div id="quiz-result" '); j = t.index('\n', i) + 1; assert 100 < j - i < 400; t = t[:i] + t[j:]
    eins("""// ── Quizduell-Style Teaser (zeigt nur den Lock-in-Button oder "schon beantwortet")
function renderDailyQuizTeaser() {
""", """// ── Quizduell-Style Teaser (zeigt nur den Lock-in-Button oder "schon beantwortet")
// v33.NEUQ: der EINE Schreiber der Quiz-Karte. Bis dahin baute initQuiz beim Start eine zweite, andere Frage in dieselbe Karte: Mit Netz blitzte sie bis zu 1,7 s auf und
// verschwand unter dem Finger; ohne Netz blieb sie und verdeckte „Jetzt starten“, „Battle“ und „Üben“, und ihr Knopf „Nächste ›“ brachte immer dieselbe Frage.
// `vorab`: initHomeBoard zeichnet die Karte sofort, der Lader danach noch einmal, dann mit der Zahl der offenen Battles vom Server.
function renderDailyQuizTeaser(vorab) {
""")
    eins("    if (!qEl || !oEl) return;\n    var _t = (window.gsI18n && gsI18n.t) ? gsI18n.t : function(k, f){ return f; };\n\n    // v26.97: Quiz-Battle-Einstieg", "    if (!qEl || !oEl) return;\n    var _t = (window.gsI18n && gsI18n.t) ? gsI18n.t : function(k, f){ return f; };\n    var setz = function (el, html) { if (el._gsHtml !== html) { el.innerHTML = html; el._gsHtml = html; } };   // nur was sich ändert: sonst verschwände die Battle-Zahl bei jedem Weg hierher\n\n    // v26.97: Quiz-Battle-Einstieg" if not aus('blinken') else "    if (!qEl || !oEl) return;\n    var _t = (window.gsI18n && gsI18n.t) ? gsI18n.t : function(k, f){ return f; };\n    var setz = function (el, html) { el.innerHTML = html; };\n\n    // v26.97: Quiz-Battle-Einstieg")
    eins("      qEl.innerHTML = icon + ' ' + _t('quiz_already_answered','Heute schon beantwortet');\n      oEl.innerHTML =\n        '<div style=", "      setz(qEl, icon + ' ' + _t('quiz_already_answered','Heute schon beantwortet'));\n      setz(oEl,\n        '<div style=")
    eins("(_nf.zeit ? ' (' + _nf.zeit + ')' : '') + '</div>' +\n        battleBtn + uebenBtn;\n", "(_nf.zeit ? ' (' + _nf.zeit + ')' : '') + '</div>' +\n        battleBtn + uebenBtn);\n")
    eins("    qEl.innerHTML = '🎯 ' + _t('quiz_ready','Tägliche Frage bereit');\n    oEl.innerHTML =\n", "    setz(qEl, '🎯 ' + _t('quiz_ready','Tägliche Frage bereit'));\n    setz(oEl,\n")
    eins("App verlassen = verloren') + '</div>' +\n      battleBtn + uebenBtn;\n", "App verlassen = verloren') + '</div>' +\n      battleBtn + uebenBtn);\n")
    eins("    try { if (typeof gsUpdateQuizCard === 'function') gsUpdateQuizCard(); } catch(e) { console.log('QuizCard:', e.message); }\n", "    renderDailyQuizTeaser(true);\n" if not aus('sofort') else "")
    # Die Serie des Schnell-Quiz schreibt und liest niemand mehr: Sie reist nicht weiter mit (in GS_USER_KEYS bleibt sie, damit das Abmelden den Altbestand räumt)
    eins("  'gs_quiz_streak':         { blob: 'state', feld: 'quiz_streak',         regel: 'ganz', abmelden: 'geht' },\n", "")
    eins(" 'gs_quiz_streak': sd.quiz_streak,", "")
    eins("    try { data.quiz_streak = JSON.parse(gsStore.get('gs_quiz_streak', null)||'null'); } catch(_){}\n", "")
    eins("'gs_dq_stats','gs_quiz_streak','gs_dq_training',", "'gs_dq_stats','gs_dq_training',")
    weg("// Shuffle array using Fisher-Yates\nfunction shuffleArray(arr) {\n", "// Shuffled facts list", 200, 420)   # nur das Schnell-Quiz und sein Fenster riefen sie
    eins("// PFLANZE DES TAGES + QUIZ + FAKTEN-SHUFFLE\n", "// PFLANZE DES TAGES + FAKTEN-SHUFFLE\n")
# 4 · eine richtige Tagesantwort zählt im Profil
if not aus('profil'):
    weg("function profileTrackQuizCorrect() {\n", "// ── Splash Screen mit App-Check ──", 500, 1100, """// v33.NEUQ: eine richtige Tagesantwort zählt im Profil. Vorher rief das nur ein Fenster, das niemand öffnen konnte: „Quiz korrekt“ blieb für alle auf 0, und die Meilensteine
// Quiz-Starter, Natur-Akademiker und Quiz-Champion waren nicht zu erreichen. Punkte gibt es hier keine, die bucht das Quiz selbst.
function profileTrackQuizCorrect(dq) {
  if (!sbIsLoggedIn()) return;
  var serie = dqSerie(dq);
  try { if (typeof gsAchBump === 'function') gsAchBump('quiz_streak', serie, true); } catch (_) {}
  if (!_sbProfile || _sbProfile._ungelesen) return;   // 19.11.2026: stats ist EINE Spalte — nie ueber ein ungelesenes Profil schreiben; die nächste richtige Antwort holt es nach
  var stats = _sbProfile.stats || {};
  stats.quiz_correct = Math.max((stats.quiz_correct || 0) + 1, dqRichtigGesamt());
  stats.quiz_streak = serie;
  _sbProfile.stats = stats;
  checkMilestones(stats);
  sbSaveProfile({stats: stats});
}

""")
    eins("window.dqSerie = dqSerie;\n", """// Alle richtigen Tagesantworten: das laufende Jahr und die archivierten (im ersten Jahr gibt es kein Archiv)
function dqRichtigGesamt() { return (_gsListeLesen('gs_dq_archive') || []).reduce(function (n, j) { return n + ((j && j.correct) | 0); }, dqGetStats().correct | 0); }
window.dqSerie = dqSerie;
""" if not aus('archiv') else """function dqRichtigGesamt() { return _gsListeLesen('gs_dq_archive').reduce(function (n, j) { return n + ((j && j.correct) | 0); }, dqGetStats().correct | 0); }
window.dqSerie = dqSerie;
""")
    ZAEHL = "  if (%s) try { profileTrackQuizCorrect(stats); } catch (e) { console.warn('[GS] Quiz im Profil:', e.message); }   // Beiwerk: Ein Fehler hier darf die Antwort nicht aufhalten\n" if not aus('halt') else "  if (%s) profileTrackQuizCorrect(stats);\n"
    a = "  dqSaveToday({ answered: true, correct: correct, points: pts, timeMs: Math.round((Date.now()-_dqStartTime)) });\n"; eins(a, a + ZAEHL % 'correct')
    a = "  dqSaveToday({ answered: true, correct: isCorrect, points: pts, timeMs: Math.round((Date.now()-_dqStartTime)), quizId: window._dqSupaQuizId });\n"; eins(a, a + ZAEHL % 'isCorrect')
    eins("_t('prof_stat_quiz','Quiz korrekt'), _statZahl(stats.quiz_correct)),", "_t('prof_stat_quiz','Quiz korrekt'), Math.max(_statZahl(stats.quiz_correct), dqRichtigGesamt())),")
assert not ohne - benutzt, ohne - benutzt
io.open(P, 'w', encoding='utf-8').write(t); print('ok ohne', ','.join(sorted(ohne)) or '-')
