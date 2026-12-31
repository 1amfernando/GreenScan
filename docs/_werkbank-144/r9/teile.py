# 1) die Funktion, vor der Kernfunktion
ersetze("function _gsNotfallMehr(t, stufe, kontextRegel, verzehr) {\n", io.open(S+'leib.js',encoding='utf-8').read()+"function _gsNotfallMehr(t, stufe, kontextRegel, verzehr) {\n")
# 2) der Aufruf
ARTEN="  var arten = function (x) { try { return (_gsArtenTreffer(x).arten || []).length > 0; } catch (_) { return false; } };\n"
ersetze(ARTEN, "")
ersetze("  if (_gsNotfallStich(t)) return 'dringend';\n  var kontext = kontextRegel.test(t)", "  if (_gsNotfallStich(t)) return 'dringend';\n"+ARTEN+"  if (_gsNotfallAmLeib(t, arten)) return 'dringend';\n  var kontext = kontextRegel.test(t)")
# 3) Wörter in den Listen
ersetze("|schreit vor schmerz|", "|(?:schrei|wein|brüll|wimmer|jaul|winsel)(?:t|en) vor (?:[a-zäöü]+ )?(?:bauch)?(?:schmerz|weh)|")
ersetze("|passed out|throwing up|threw up|vomiting|desmay|inconsciente');", """|passed out|throwing up|threw up|vomiting|desmay|inconsciente'
    // Blut aus Mund und Magen, Imperfekt und Ich-Form, dieselben Formen in den anderen Sprachen
    + '|' + G + '(?:spuck|hust|pinkel)(?:t|e|en|et) (?:(?!kein|und)[a-zäöü]+ ){0,4}blut' + E + '|' + G + 'blut (?:ge)?(?:spuckt|hustet|pinkelt)' + E + '|' + G + 'blut(?:et|en)? (?:[a-zäöü]+ ){0,2}aus (?:dem|der|den) (?:mund|maul|schnauze|ohr)|blut im erbrochenen|erbrochenen(?: [a-zäöü]+){0,3} blut|blutige[nr]? (?:durchfall|schaum)'
    + '|' + G + '(?:erbrach(?:en)?|taume?le|torke?le)' + E + '|' + G + '(?:crach|touss)[a-zé]* du sang|' + G + '(?:sput|toss)[a-z]* sangue|' + G + '(?:cough|spit)[a-z]* (?:up )?blood|' + G + '(?:escup|tos)[a-z]* sangre'
    + '|' + G + 'a (?:[a-z]+ )?vomi' + E + '|' + G + 'vomit(?:ed|ó)' + E + '|je vomis' + E + '(?! ce genre)');""")
ersetze("  r.koerper = R('", "  r.koerper = R('hyperventilier(?:t|en)' + E + '|(?:hält|halten|fasst|greift) sich (?:[a-zäöü]+ ){0,2}(?:den|die) (?:hals|kehle)' + E + '(?! warm)|(?:hat|bekommt) (?:(?!im)[a-zäöü]+ ){0,2}zuckungen' + E + '(?! (?:in|im|am) )'\n    + '|(?<!(?:schlaf|traum|freude|kälte)' + N + '{0,40})' + G + '(?:zuckt|zittert|zittern) (?:(?!im|beim)[a-zäöü]+ ){0,3}am ganzen (?:körper|leib)' + E + '(?!' + N + '*(?:vor (?:freude|kälte|angst|aufregung)|schlaf|gewitter|donner|feuerwerk|,? wenn ))|(?:ist|sind) (?:[a-zäöü]+ ){0,2}weggetreten' + E + '(?!,? wenn)|")
ersetze("  r.gegenwart = R(G + '(?:isst|", "  r.gegenwart = R(G + '(?:beisst(?= in )|isst|")
# 4) Vornamen
ersetze("  // Kind, Haustier und Verwandte · andere Erwachsene", """  // „Tim ist bewusstlos“, „Tim und Anna erbrechen“: ein Vorname steht in keiner Liste. Nur vor einem Zeichen, das nur Lebende haben, und nie bei einer Art, einem Fund oder einem Schädling
  var name = t.match(r.vorname); if (name && !r.fund.test(name[0]) && !r.keinVorname.test(name[0]) && !arten(name[1])) return 'dringend';
  // Kind, Haustier und Verwandte · andere Erwachsene""")
ersetze("  r.andere = R(G + '(?:er|sie|he|she|", """  var vorname = '(?!(?:wer|was|das|man|niemand|keiner?)' + E + ')[a-zà-ÿ]{2,14}';
  r.vorname = R('(?:^|[.,;:!?\\n] *|hilfe )(' + vorname + ')(?: (?:und ' + vorname + ' (?:sind (?:[a-zäöü]+ ){0,2}bewusstlos|erbrechen|haben (?:(?!kein)[a-zäöü]+ ){0,3}(?:krämpfe|erbrochen))|(?:ist|liegt) (?:[a-zäöü]+ ){0,2}bewusstlos|erbr(?:icht|ach)(?! man )|(?:spuckt|hustet) (?:(?!kein)[a-zäöü]+ ){0,2}blut|hat (?!man )(?:(?!kein)[a-zäöü]+ ){0,3}(?:krämpfe|erbrochen)|wacht nicht (?:mehr )?auf))' + E);
  r.keinVorname = /schneck|raupe|eule|igel|motor|computer|handy|garten|natur|rasen|hummel|biene|strauch|blume|staude|kaktus|knospe|frühling|boden/;
  r.andere = R(G + '(?:er|sie|he|she|""")
