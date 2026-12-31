# ── A · Rufnummer: wen === 'leben' ────────────────────────────────────────
# A1 · der Satz
ersetze(r"""  var was = wen && _gsSatz('Sag, was gestochen oder gebissen hat, wann und wo.');
  if (wen === 'mensch') return _gsSatz('🆘 **SOFORT den Notruf {1} anrufen!**', N.notruf) + '\n\nEU: **' + N.eu + '**\n\n' + was;""",
r"""  var was = wen === 'leben' ? _gsSatz('Sag am Telefon: welche Pflanze oder welcher Pilz, wann und wie viel.') : wen && _gsSatz('Sag, was gestochen oder gebissen hat, wann und wo.');
  if (wen === 'mensch' || wen === 'leben') return _gsSatz('🆘 **SOFORT den Notruf {1} anrufen!**', N.notruf) + '\n\n' + (wen === 'leben' ? 'Tox Info Suisse: **' + N.tox + '** | ' : '') + 'EU: **' + N.eu + '**\n\n' + was;""")
# A2 · die eine Antwort auf „wen ruft man an?“
ersetze(r"""/** Wen ruft man an? '' Tox Info Suisse (Vergiftung, die Vorgabe) · 'mensch' der Notruf · 'tier' die Tierarztpraxis (beides bei Stich oder Biss). EINE Antwort für den Satz
    in den Chats, das Fenster gsNotfallOeffnen und den Eintrag der zwei Suchen. */
function _gsNotfallWen(frage, vonKi) {""",
r"""// Ein Mensch ist bewusstlos oder bekommt keine Luft: Dann steht die 144 vor der 145, auch nach etwas Giftigem. Hier steht nur, was die Listen für Stich und Stufe nicht kennen
// (`schwer`, `luft`, `reglos`) und was ohne ein Subjekt auskommt; wer blau wird oder sich nicht bewegt, liest _gsNotfallAmLeib („der Pilz wird blau" ist kein Mensch).
var GS_NOTFALL_LEBEN = new RegExp(['ohnmacht', 'gesicht[^.,;!?]* blau(?![a-zà-ÿ])|blau im gesicht', '(?:verlor|verlier)[^.,;!?]*bewusstsein', 'bewusstsein (?:ist )?(?:verlor|weg)', '(?:nicht|kaum) (?:mehr |noch |richtig )*(?:bei bewusstsein|ansprechbar|wach(?![a-zà-ÿ]))', 'ohne bewusstsein', 'bewusstlosigkeit',
  '(?:reagier|antworte)(?:t|en) (?:[a-zäöü]+ ){0,2}(?:nicht|kaum)', 'keine? antwort', 'krampfanf[aä]ll|krampft(?![a-zà-ÿ])|epilep', 'zuckt (?:[a-zäöü]+ ){0,3}am ganzen? (?:körper|leib)|zuckungen',
  'erstick', 'nach luft', '(?:nicht|kaum) (?:mehr |noch |richtig |recht |gut |genug ){0,3}(?:atmen|(?:zu |an )?luft)', 'atmet (?:[a-zäöü]+ ){0,2}(?:komisch|seltsam)', '(?:kämpf|müh|problem|schwierigkeit)[^.,;!?]{0,20}atmen', 'atem(?:problem|beschwerde|schwierigkeit|stillstand)', 'zu atmen',
  'kein(?:en)? puls(?![a-zà-ÿ])', 'herzstillstand|kreislaufstillstand', 'inconscient', '(?:perdu|perte de) connaissance', 'ne (?:se )?(?:réveill|réagi|répond)[a-z]* (?:plus|pas)', 'effondr', '(?:plus|pas) à (?:bien )?respirer', 'convuls',
  'incoscient', 'pers[oa] (?:conoscenza|i sensi)', 'non (?:si sveglia|reagisce|risponde)', 'non riesce a respirare', 'crollat', 'faint(?:ed|s)(?![a-z])', '(?:lost|loses) consciousness', '(?:won[\'’]?t|not|can[\'’]?t) wak', '(?:not|stopped) breathing', 'unresponsive|not respond', 'collapsed', 'chok(?:ing|ed)', 'seizure',
  'perdi[oó] el conocimiento', 'no (?:se )?(?:despierta|reacciona|responde|respira)(?![a-zà-ÿ])', 'desplom', '(?:dificultad|problemas) para respirar'].join('|'));
function _gsNotfallLeben(t) {
  var r = _gsNotfallRegeln(), k = _gsNotfallStichRegeln(), T = k.tierOpfer.source, arten = function (x) { try { return (_gsArtenTreffer(x).arten || []).length > 0; } catch (_) { return false; } };
  var zeichen = function (x) { return k.schwer.test(x) || k.luft.test(x) || r.reglos.test(x) || GS_NOTFALL_LEBEN.test(x) || _gsNotfallAmLeib(x, arten, true); };
  // Die 144 hilft keinem Tier. Steht eines im Satz, muss auch ein Mensch genannt sein, der nicht nur erzählt („ich habe gesehen, wie mein Hund …", „mein kleiner Hund", „der Hund meiner Mutter") — oder „ich bekomme keine Luft"
  var mensch = function (x) {
    return !k.tierOpfer.test(x) || k.mensch.test(x.replace(/(?<![a-zà-ÿ])(?:ich|mir|mich|i(?:['’][a-z]+)?|me|je|j['’]ai|m['’]a|mi|ho|tengo)(?![a-zà-ÿ])/g, ' ').replace(new RegExp('(?:(?:klein|jung)[a-zäöü]*|[a-z]+[\'’]s) (?=' + T + ')', 'g'), '').replace(new RegExp('(' + T + ') (?:(?:mein|dein|sein|ihr|unser)e[rs]|der|des|vom) [a-zäöü]+', 'g'), '$1'))
      || x.split(/[.,;:!?\n]| und /).some(function (s) { return /(?<![a-zà-ÿ])(?:ich|mir|bekomme|kriege|i|je|j['’]ai|mi|me)(?![a-zà-ÿ])/.test(s) && !k.tierOpfer.test(s) && zeichen(s); });
  };
  return [t, _gsMundart(t)].some(function (y, i) { return [y, _gsNotfallErForm(y, !!i)].some(function (x) {
    x = _gsNotfallText(x).replace(r.verneint, ' ').replace(/(?:keine?|ohne) (?:atemnot|luftnot|atemproblem)|atmet (?:[a-zäöü]+ )?(?:normal|ruhig|gut|regelmässig)/g, ' ');
    return zeichen(x) && mensch(x);
  }); });
}
/** Wen ruft man an? '' Tox Info Suisse (Vergiftung, die Vorgabe) · 'leben' zuerst der Notruf, daneben Tox Info Suisse (ein Mensch ist bewusstlos oder bekommt keine Luft) · 'mensch' der
    Notruf · 'tier' die Tierarztpraxis (beides bei Stich oder Biss). EINE Antwort für den Satz in den Chats, das Fenster gsNotfallOeffnen und den Eintrag der zwei Suchen. */
function _gsNotfallWen(frage, vonKi) {""")
ersetze(r"""      var s = _gsNotfallStichRegeln(); wen = s.tierOpfer.test(h) && !s.mensch.test(h) ? 'tier' : 'mensch';
    }
  } catch (_) {}
  return wen;""",
r"""      var s = _gsNotfallStichRegeln(); wen = s.tierOpfer.test(h) && !s.mensch.test(h) ? 'tier' : 'mensch';
    }
    if (!wen && _gsNotfallLeben(t)) wen = 'leben';
  } catch (_) {}
  return wen;""")
# A3 · das Fenster
ersetze(r"""var N = GS_NOTFALL_NUMMERN, stich = wen === 'mensch' || wen === 'tier';""",r"""var N = GS_NOTFALL_NUMMERN, stich = wen === 'mensch' || wen === 'tier', leben = wen === 'leben';""")
ersetze(r"""  var h =
    '<div id="gs-notfall" data-notfall-wen="' + (stich ? wen : '') + '" style="padding:2px 2px 4px;">' +""",
r"""  var ausland = '<div style="font-size:var(--fs-sm);color:var(--text2);text-align:center;line-height:1.5;margin-bottom:14px;">' + escHtml(_gsSatz('Aus dem Ausland oder wenn 145 nicht geht:')) +
    ' <a href="' + tel(N.tox_ausland) + '" style="display:inline-block;min-height:24px;padding:3px 2px;color:var(--text);font-weight:800;white-space:nowrap;">' + escHtml(N.tox_ausland) + '</a></div>';
  var h =
    '<div id="gs-notfall" data-notfall-wen="' + (stich || leben ? wen : '') + '" style="padding:2px 2px 4px;">' +""")
ersetze(r"""        : wen === 'mensch' ? zeile(_gsSatz('Ruf sofort den Notruf an — rund um die Uhr.')) + f(gross, ruf)
        : zeile(_gsSatz('Ruf sofort Tox Info Suisse an — rund um die Uhr.')) + f(gross, tox) +
          '<div style="font-size:var(--fs-sm);color:var(--text2);text-align:center;line-height:1.5;margin-bottom:14px;">' + escHtml(_gsSatz('Aus dem Ausland oder wenn 145 nicht geht:')) +
            ' <a href="' + tel(N.tox_ausland) + '" style="display:inline-block;min-height:24px;padding:3px 2px;color:var(--text);font-weight:800;white-space:nowrap;">' + escHtml(N.tox_ausland) + '</a></div>') +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">' + (wen === 'tier' ? [ruf, tox, eu] : wen === 'mensch' ? [tox, eu] : [ruf, eu]).map(function (x) { return f(klein, x); }).join('') + '</div>' +""",
r"""        : wen === 'mensch' || leben ? zeile(_gsSatz('Ruf sofort den Notruf an — rund um die Uhr.')) + f(gross, ruf)
        : zeile(_gsSatz('Ruf sofort Tox Info Suisse an — rund um die Uhr.')) + f(gross, tox) + ausland) +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">' + (wen === 'tier' ? [ruf, tox, eu] : wen === 'mensch' || leben ? [tox, eu] : [ruf, eu]).map(function (x) { return f(klein, x); }).join('') + '</div>' + (leben ? ausland : '') +""")
# A4 · der Eintrag der zwei Suchen
ersetze(r"""  return !wen ? e : Object.assign({}, e, { label:""",r"""  if (wen === 'leben') return Object.assign({}, e, { sub: _gsSatz('Notruf {1} · rund um die Uhr', N.notruf), action: "closeMainMenu();gsNotfallOeffnen('leben')" });
  return !wen ? e : Object.assign({}, e, { label:""")
# A5 · die Knöpfe des Sprachmodus
ersetze(r"""/** Die Nummern aus dem Notfall-Satz zum Antippen. Bei einem Stich steht die 145 nicht im Satz, also auch hier nicht: Dann ist die 144 die erste. */
function _gsNotfallWaehlen(satz) {
  var N = GS_NOTFALL_NUMMERN, s = String(satz || '');
  return '<div style="display:flex;gap:8px;margin-top:10px;">' + [N.tox, N.notruf, N.eu].filter(function (n) { return new RegExp('(?<![0-9])' + n + '(?![0-9])').test(s); }).map(function (n) {""",
r"""/** Die Nummern aus dem Notfall-Satz zum Antippen, in der Reihe, in der sie dort stehen. Bei einem Stich steht die 145 nicht im Satz, also auch hier nicht: Dann ist die 144 die erste. */
function _gsNotfallWaehlen(satz) {
  var N = GS_NOTFALL_NUMMERN, s = String(satz || ''), ort = function (n) { return s.search(new RegExp('(?<![0-9])' + n + '(?![0-9])')); };
  return '<div style="display:flex;gap:8px;margin-top:10px;">' + [N.tox, N.notruf, N.eu].filter(function (n) { return ort(n) >= 0; }).sort(function (a, b) { return ort(a) - ort(b); }).map(function (n) {""")
# ── B · Stufe: dieselben Zeichen, die bis hier still blieben ──────────────
ersetze(r"""kollabiert|bewusstsein verloren|verlor das bewusstsein|nicht (?:mehr )?bei bewusstsein|ohne bewusstsein""",r"""kollabiert|bewusstsein verloren|verl(?:or|ier)(?:t|en)? [^.,;!?]{0,24}bewusstsein(?! (?:für|über|von|der|des))|kein(?:en)? puls' + E + '|(?:aufgehört|hör(?:t|en) auf) zu atmen|nicht (?:mehr )?bei bewusstsein|ohne bewusstsein""")
ersetze(r"""(?:kann|können|konnte[n]?|lässt sich|liess sich|ist) ' + N + '{0,30}(?:nicht|kaum) (?:mehr )?(?:auf|wach)?(?:zu)?wecken|(?:nicht|kaum) (?:mehr )?wach (?:zu )?(?:kriegen|bekommen|halten)""",r"""(?:kann|können|konnte[n]?|l[aä]ss(?:t|en) sich|liess sich|ist) ' + N + '{0,30}(?:nicht|kaum) (?:mehr )?(?:auf|wach)?(?:zu)?wecken|(?:nicht|kaum) (?:mehr |richtig )*wach (?:zu )?(?:kriegen|bekommen|halten)""")
ersetze(r"""atmet (?:nur |so |ganz |sehr )?(?:schwer|kaum|nicht|schlecht|komisch|seltsam|flach|schnell)""",r"""atmet (?:nur |noch |so |ganz |sehr )*(?:schwer|kaum|nicht|schlecht|komisch|seltsam|flach|schnell)""")
ersetze(r"""luft|nicht (?:mehr )?ansprechbar|reagiert nicht mehr|' + G""",r"""luft|(?:nicht|kaum) (?:mehr |noch )*ansprechbar|reagiert nicht mehr|' + G""")
ersetze(r"""'|respire (?:mal|plus|difficilement)|respira (?:male|a fatica)|non respira|sbava""",r"""'|respire (?:mal|plus|difficilement)|(?<!(?:terre|sol|plante|arbre|compost|gazon|pelouse) ne )respire pas|respira (?:male|a fatica)|non respira|sbava""")
# Mehrzahl: „meine Kinder geben keine Antwort mehr"
ersetze(r"""|bekommen|kriegen|sehen|sprechen|reden|können|haben)' + E""",r"""|bekommen|kriegen|geben|sehen|sprechen|reden|können|haben)' + E""")
ersetze(r"""haben: 'hat', 'können': 'kann' };""",r"""haben: 'hat', geben: 'gibt', 'können': 'kann' };""")
# Mundart: „isch nümm bi Bewusstsii" — „bi" ist sonst „bin"
ersetze(r"""  // „nüt me", „nöd me" heisst nicht mehr — „me" allein ist „man"; wer beim Umgraben schwer schnauft, hat gearbeitet
  t = t.replace(""",r"""  // „nüt me", „nöd me" heisst nicht mehr — „me" allein ist „man"; wer beim Umgraben schwer schnauft, hat gearbeitet; „bi Bewusstsii" ist bei, nicht „bin"
  t = t.replace(/(?<![a-zà-ÿ])bi bewuss[a-zäöüß]+/g, 'bei bewusstsein').replace(""")
# wer: _gsNotfallAmLeib sagt auf Wunsch nur, ob es um Bewusstsein, Atem oder Leben geht
ersetze(r"""function _gsNotfallAmLeib(t, arten) {""",r"""function _gsNotfallAmLeib(t, arten, nurLeben) {""")
ersetze(r"""(c.amBoden.test(t) || (!c.post.test(t) && (klein || /mehr/.test(t))))) || c.bricht.test(z) || (c.spuckt.test(z) && !c.speiKind.test(t))) return true;""",
r"""(c.amBoden.test(t) || (!c.post.test(t) && (klein || /mehr/.test(t))))) || c.stirbt.test(z)) return true;
    if (nurLeben) return c.kippt.test(z);
    if (c.bricht.test(z) || (c.spuckt.test(z) && !c.speiKind.test(t))) return true;""")
ersetze(r"""      bricht: M(['§ bricht' + ende,""",r"""      stirbt: M(['(?<!(?:wenn|falls|bevor|bis|ob|sobald|muss|kann|soll|wird) )§ (?:stirbt|sterben)' + ende]), kippt: M(['[§¿] (?:ist|sind|war|waren)[^.,;:!?]{0,40} (?:umgekippt|umgefallen|zusammengesackt|zusammengeklappt)' + E]),
      bricht: M(['§ bricht' + ende,""")
# „hat Tollkirschen gegessen und hat blaue Lippen": auch „hat" beginnt einen neuen Teil
ersetze(r"""( und|,) (?=(?:' + W + '|ist|sind|(?:beweg""",r"""( und|,) (?=(?:' + W + '|ist|sind|hat|(?:beweg""")
# „Papa atmet nicht mehr": Ein Kind schreibt „Papa", nicht „mein Papa" (nie „la papa", die Kartoffel)
ersetze(r"""  t = t.replace(/[^\s]{60,}/g, ' ').replace(r.redensart, ' ');
""",r"""  t = t.replace(/[^\s]{60,}/g, ' ').replace(r.redensart, ' ')
    // Ein Kind schreibt „Papa atmet nicht mehr", nicht „mein Papa" (nie „la papa", die Kartoffel)
    .replace(/(^|[.,;:!?\n] ?|(?<![a-zà-ÿ])(?:hilfe|help|aiuto|ayuda|und|aber|jetzt|dass|weil) )(?:(?:la(?= mam)|il(?= pap)|mia|mio|my|ma|mon|mi) )?(?:mam[aá]|pap[aáà]|mami|papi|mutti|vati|maman|mamma|mom|mum|mommy|mummy|dad|daddy)(?= )/g, '$1mein papa');
""")
# Vornamen: nur vor Zeichen, die es bei Dingen nicht gibt. „Tim atmet nicht" klingt wie „Orchidee atmet nicht" und bleibt eine Grenze
ersetze(r"""|wacht nicht (?:mehr )?auf))' + E);
  r.keinVorname = /""",r"""|wacht nicht (?:mehr )?auf|ist nicht (?:mehr )?ansprechbar|hat das bewusstsein verloren))' + E);
  r.keinVorname = /support|""")
# „Mis Mami wachet nid uf": „mis" vor einem Menschen gibt es so nur auf Mundart
ersetze(r"""mis (?:ross|chind|ching|büsi|""",r"""mis (?:ross|chind|ching|mami|papi|grosi|büsi|""")
