# fügt den Fall N1p in scan_check.js ein, ergänzt N1h (Sprachmodus) und E24 (Fenster, Suche): python3 fall10.py <scan_check Quelle> <Ziel> <nutzersicht Quelle> <Ziel>
import io,sys
sq,sz,nq,nz=sys.argv[1:5]
t=io.open(sq,encoding='utf-8').read()
def ersetze(alt,neu,n=1):
    global t
    assert t.count(alt)==n,(t.count(alt),alt[:100])
    t=t.replace(alt,neu)
FALL=r'''  {
    // vNEU (Brett 1e875c38): Bei „Mein Kind atmet nicht" stand die 145 zuoberst und die 144 darunter. Wer bewusstlos ist oder keine Luft bekommt, braucht zuerst den Notruf, auch nach einer
    // giftigen Pflanze; die 145 bleibt daneben stehen. Gemessen wird, was dasteht: der Satz der Chats, die Knöpfe des Sprachmodus und wen das Fenster nennt (`nutzersicht_check` E24 tippt es an).
    // Die Sätze sind ohne Blick auf die Liste geschrieben. „hat aufgehört zu atmen" und „hat keinen Puls mehr" blieben bis hier ganz still.
    name: 'N1p · Bewusstlos, keine Luft, kein Puls: zuerst der Notruf 144, auch bei einer Vergiftung, und die 145 bleibt daneben; ohne solche Zeichen, beim Tier und beim Stich bleibt es, wie es war',
    lauf: async () => {
      const N = GS_NOTFALL_NUMMERN, f = [], zeig = (l) => '„' + l.slice(0, 4).join('" · „') + '"', st = (s) => _gsNotfallStufe(s.toLowerCase());
      const WER = ['Mein Kind', 'Meine Tochter', 'Mein Sohn', 'Unser Baby', 'Mein Mann', 'Meine Frau', 'Meine Mutter', 'Unser Nachbar', 'Meine Kinder', 'Unsere Gäste'];
      // {Einzahl/Mehrzahl}
      const ZEICHEN = ('{ist/sind} bewusstlos|{ist/sind} jetzt bewusstlos geworden|{ist/sind} ohnmächtig|{ist/sind} in Ohnmacht gefallen|{hat/haben} das Bewusstsein verloren|{ist/sind} nicht mehr bei Bewusstsein'
        + '|{verliert/verlieren} immer wieder das Bewusstsein|{ist/sind} nicht ansprechbar|{ist/sind} kaum noch ansprechbar|{reagiert/reagieren} nicht mehr|{reagiert/reagieren} nicht auf mich|{antwortet/antworten} nicht mehr'
        + '|{gibt/geben} keine Antwort mehr|{wacht/wachen} nicht auf|{wacht/wachen} nicht mehr auf|{lässt/lassen} sich nicht wecken|{atmet/atmen} nicht|{atmet/atmen} nicht mehr|{atmet/atmen} kaum noch|{atmet/atmen} nur noch schwer'
        + '|{hat/haben} aufgehört zu atmen|{bekommt/bekommen} keine Luft|{bekommt/bekommen} keine Luft mehr|{kriegt/kriegen} kaum Luft|{bekommt/bekommen} schlecht Luft|{hat/haben} Atemnot|{ringt/ringen} nach Luft'
        + '|{röchelt/röcheln} nur noch|{erstickt/ersticken}|{droht/drohen} zu ersticken|{läuft/laufen} blau an|{ist/sind} blau angelaufen|{wird/werden} ganz blau im Gesicht|{hat/haben} blaue Lippen|{liegt/liegen} leblos da'
        + '|{liegt/liegen} reglos am Boden|{liegt/liegen} am Boden und {reagiert/reagieren} nicht|{bewegt/bewegen} sich nicht mehr|{rührt/rühren} sich nicht mehr|{ist/sind} zusammengebrochen|{hat/haben} keinen Puls mehr|{ist/sind} kollabiert').split('|');
      const mensch = [], GIFT = ['Tollkirschen gegessen', 'Pilze gegessen', 'an der Eibe gelutscht'];
      ZEICHEN.forEach((z, i) => WER.forEach((w, j) => { const pl = /Kinder|Gäste/.test(w), v = z.replace(/\{([^/}]+)\/([^}]+)\}/g, (m, e, a) => (pl ? a : e)); mensch.push(w + ' ' + v, w + ' ' + (pl ? 'haben ' : 'hat ') + GIFT[(i + j) % 3] + ' und ' + v); }));
      const FREMD = ("Mon fils a mangé des baies et il est inconscient|Ma fille est inconsciente|Mon mari a perdu connaissance|Mon enfant s'est évanoui|Mon fils a mangé de l'if et il ne se réveille pas|Ma fille ne se réveille plus|Mon enfant ne respire plus|Mon bébé ne respire pas"
        + "|Mon fils a mangé des baies et il n'arrive plus à respirer|Ma fille a du mal à respirer après avoir mangé une plante|Mon enfant ne réagit plus|Mon mari a mangé des champignons et il ne répond plus|Mon fils devient bleu|Ma femme s'est effondrée après avoir mangé des champignons|Mon enfant s'étouffe avec une baie"
        + '|Mio figlio ha mangiato delle bacche ed è incosciente|Mia figlia è svenuta|Mio marito ha perso conoscenza|Mio figlio ha mangiato funghi e ha perso i sensi|Mio figlio non si sveglia più|Mia figlia non respira|Il mio bambino non riesce a respirare|Mia figlia ha mangiato una pianta e fa fatica a respirare'
        + '|Mio figlio non reagisce più|Mia moglie ha mangiato funghi e non risponde più|Mio figlio diventa blu|Mio figlio sta soffocando|Mio marito è crollato a terra dopo i funghi'
        + "|My son ate berries and he is unconscious|My husband passed out after eating mushrooms|My daughter fainted after eating a leaf|My son lost consciousness|My son ate berries and won't wake up|My baby is not breathing|My son stopped breathing|My daughter can't breathe|My son ate a plant and has trouble breathing"
        + '|My husband ate mushrooms and is not responding|My son is unresponsive|My daughter is turning blue|My wife collapsed after eating mushrooms|My son is choking on a berry'
        + '|Mi hijo ha comido bayas y está inconsciente|Mi hija se desmayó|Mi marido perdió el conocimiento|Mi hijo no despierta|Mi hija no respira|Mi hijo no puede respirar|Mi hija comió una planta y le cuesta respirar|Mi hijo no reacciona|Mi mujer comió setas y no responde|Mi hijo se está poniendo azul|Mi hijo se ahoga con una baya'
        + '|Mi marido se desplomó después de comer setas'
        + '|Mis Chind isch bewusstlos|Mis Chind isch ohnmächtig worde|Mi Maa schnuufet nümm|Mis Chind het Tollchirschi gässe und schnuufet nümm|Üsi Tochter verwachet nümm|Mis Chind überchunnt kei Luft|Mis Chind reagiert nümm|Mis Chind lauft blau a|Mi Sohn het Pilz gässe und isch zämebroche|Mis Chind isch nümm bi Bewusstsii'
        // dasselbe in anderen Worten und anderer Stellung
        + '|Mein Kind atmet komisch nach den Beeren|Meine Tochter schnappt nach Luft|Mein Sohn japst nach Luft|Mein Mann kann nicht mehr richtig atmen nach dem Pilzessen|Meine Mutter hat Putzmittel geschluckt, jetzt kämpft sie mit dem Atmen|Mein Vater hat Pilze gegessen und hat Mühe mit Atmen|Ich habe Atemprobleme, seit ich gespritzt habe'
        + '|Mein Sohn bekommt nach den Pilzen kaum noch richtig Luft|Er kommt nach den Beeren nicht mehr zu Luft|Mein Opa ist umgekippt, er hatte Fingerhut im Tee|Mein Vater ist nach den Pilzen zusammengesackt|Die haben Stechapfel geschluckt und jetzt reagiert einer kaum noch|Meine Tochter war bei der Eibe, jetzt antwortet sie nicht mehr'
        + '|Plötzlich bewegt sich mein Kind nicht mehr|Meine Tochter wacht einfach nicht auf|Warum wacht mein Kind nicht auf?|Ich habe Angst, weil mein Kind nicht aufwacht|Unsere Kleine ist ganz schlapp und wacht kaum auf|Mein Freund hat Blätter geraucht und ist nicht richtig wach zu kriegen|Mein Kind hat einen Krampfanfall|Mein Kind krampft|Hilfe, mein Kind stirbt'
        + '|Mi hijo tiene dificultad para respirar|Mein Kind bekommt keine Luft und liegt am Boden|Mein Kind hat Zuckungen und verdreht die Augen|Mein Kind zuckt am ganzen Körper|Mein Vater ist neben der Eibe umgekippt|Sie hat Pilze gegessen und wird im Gesicht ganz blau'
        + '|Mein Sohn schnappt nur noch nach Luft|Meine Frau hat Mühe mit dem Atmen|Meine Tochter hat Mühe zu atmen|Mein Mann hat Probleme beim Atmen|Mein Kind hört immer wieder auf zu atmen|Mein Kind atmet unregelmässig|Meine Oma ist nicht richtig bei Bewusstsein|Mein Mann ist nicht mehr zu wecken|Mein Kollege ist zusammengeklappt'
        + '|Kind isst Oleander und bricht zusammen|Mein Mann liegt auf dem Küchenboden und gibt keine Antwort|Ma fille a avalé des baies et elle ne respire presque plus|My toddler ate berries and is barely breathing|Mi hijo respira con dificultad|Üses Meitli atmet fasch nümm|De Chlii hät en Krampfaafall'
        // Ein Kind schreibt „Papa", nicht „mein Papa": das blieb still. Ein Vorname zählt nur vor Zeichen, die es bei Dingen nicht gibt („Tim atmet nicht" klingt wie „Orchidee atmet nicht")
        + '|Papa atmet nicht mehr|Papa atmet nicht|Mama bekommt keine Luft|Mama ist umgekippt|Hilfe Papa ist umgekippt|Papa liegt am Boden und reagiert nicht|Mama antwortet nicht mehr|Mama bewegt sich nicht mehr|Mama wird blau|Papi ist zusammengebrochen|Mami ist nicht ansprechbar|Hilfe, Mama atmet nicht'
        + "|Maman ne se réveille pas|Papa ne respire plus|La mamma non si sveglia|Papà non respira|Mom won't wake up|Dad is not breathing|Mamá no despierta|Papá no respira|Mis Mami wachet nid uf|Mami schnuufet nümm"
        + '|Noah ist nicht ansprechbar|Tim hat das Bewusstsein verloren|Lea wacht nicht auf'
        + '|Ich habe Pilze gegessen und bekomme keine Luft mehr|Mein Sohn und mein Hund haben Pilze gegessen, beide sind bewusstlos|Mein Kind hat Tollkirschen gegessen und wurde von einer Wespe gestochen, es ist bewusstlos').split('|');
      const alle = mensch.concat(FREMD), still = alle.filter((s) => st(s) !== 'dringend'), folge = (s) => { const x = _gsNotfallSatz(s); return [N.notruf, N.tox, N.eu].map((n) => [x.search(new RegExp('(?<![0-9])' + n + '(?![0-9])')), n]).filter((y) => y[0] >= 0).sort((a, b) => a[0] - b[0]).map((y) => y[1]).join(' '); };
      const RUF = [N.notruf, N.tox, N.eu].join(' '), TOX = [N.tox, N.notruf, N.eu].join(' '), falsch = alle.filter((s) => folge(s) !== RUF);
      if (still.length) f.push(still.length + ' von ' + alle.length + ' Sätzen ohne Nummer: ' + zeig(still)); if (falsch.length) f.push(falsch.length + ' von ' + alle.length + ' nennen nicht zuerst die ' + N.notruf + ' und daneben die ' + N.tox + ': ' + zeig(falsch));
      // Gegenrichtung: eine Vergiftung ohne solche Zeichen, ein verneintes Zeichen und ein Tier bleiben beim bisherigen Satz, ein Stich bei seinem
      const BLEIBT = ('Mein Kind hat Tollkirschen gegessen|Meine Tochter hat Pilze gegessen und erbricht|Mein Sohn hat Beeren gegessen und hat Bauchweh|Mein Kind hat eine Beere im Mund|Meine Tochter hat Tollkirschen gegessen und hat grosse Pupillen|Mein Sohn hat Tollkirschen gegessen und zittert'
        + '|Mein Kind hat Pilze gegessen, es ist nicht bewusstlos, aber ihm ist schlecht|Mein Kind hat Beeren gegessen, es ist ansprechbar, aber ihm ist schlecht|Mein Kind hat Beeren gegessen, es ist bei Bewusstsein und hat Bauchweh|Mein Kind hat Beeren gegessen und atmet normal|Mein Kind hat Beeren gegessen, keine Atemnot, aber Bauchweh'
        + '|Meine Frau hat Pilze gegessen und hat Bauchkrämpfe|Mein Mann hat Insektenspray eingeatmet und hustet|Mein Kind hat eine Beere gegessen. Muss es sterben?|Kann man von einem Blatt Oleander sterben? Meine Tochter hat eines im Mund'
        + '|Vergiftung|Mir ist übel nach dem Pilzessen|Mon fils a mangé des champignons et il vomit|Mio figlio ha mangiato un fungo e vomita|My son ate berries and is vomiting|Mi hijo comió setas y vomita|Mis Chind het Pilz gässe und mues chotze'
        + "|Mein Sohn hat Epilepsie und hat eine Beere gegessen|Mein Hund ist bewusstlos|Mein Hund hat Eibe gefressen und atmet nicht mehr|Unsere Katze atmet nicht mehr|Mein Hund bewegt sich nicht mehr|Mein Pferd hat Eibe gefressen und liegt reglos am Boden|Ich habe gesehen, wie mein Hund Eibe frass, jetzt ist er bewusstlos|Mir ist die Katze umgekippt, sie hat an der Lilie geknabbert|Mein kleiner Hund bekommt keine Luft|Der Hund meiner Mutter hat Eibe gefressen und atmet nicht mehr|Der Hund von meinem Bruder atmet nicht mehr|Kann mir jemand helfen, meine Katze atmet nicht|My daughter's dog ate yew and is unconscious|Mon chien a mangé de l'if et il ne respire plus"
        + '|Il mio cane ha mangiato una pianta ed è svenuto|My dog ate a plant and is unconscious|Mi perro comió una planta y no respira|Mi Hund het Eibe gfrässe und schnuufet nümm').split('|');
      const anders = BLEIBT.filter((s) => st(s) !== 'dringend' || folge(s) !== TOX); if (anders.length) f.push(anders.length + ' von ' + BLEIBT.length + ' Sätzen nicht mehr mit der ' + N.tox + ' zuerst: ' + zeig(anders.map((s) => s + ' → ' + folge(s))));
      const STICH = [['Wespenstich, mein Sohn bekommt keine Luft', N.notruf + ' ' + N.eu], ['Mein Kind wurde von einer Wespe gestochen und ist bewusstlos', N.notruf + ' ' + N.eu], ['Hund von Wespe gestochen, er ist bewusstlos', N.notruf]].filter((x) => folge(x[0]) !== x[1]); if (STICH.length) f.push('Stich verändert: ' + zeig(STICH.map((x) => x[0] + ' → ' + folge(x[0]))));
      // die Knöpfe des Sprachmodus stehen in derselben Reihe wie der Satz, und jede Nummer kommt aus der einen Tabelle
      const knoepfe = (s) => (_gsNotfallWaehlen(_gsNotfallSatz(s)).match(/tel:[0-9+]+/g) || []).map((x) => x.slice(4)).join(' '), A = 'Mein Kind atmet nicht mehr', B = 'Mein Kind hat Tollkirschen gegessen'; if (knoepfe(A) !== RUF || knoepfe(B) !== TOX) f.push('Sprachmodus: Knöpfe ' + knoepfe(A) + ' und ' + knoepfe(B));
      const alt = N.notruf; let neu; try { N.notruf = '999'; neu = _gsNotfallSatz(A); } finally { N.notruf = alt; } if (neu.indexOf('999') < 0 || neu.indexOf(alt) >= 0) f.push('die Nummer steht fest im Satz statt aus GS_NOTFALL_NUMMERN');
      // Und er kommt an: im Offline-Chat
      const off = String(getSmartAnswer(A)); if (off.indexOf(_gsNotfallSatz(A)) !== 0) f.push('der Offline-Chat sagt: „' + off.slice(0, 80) + '"');
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: alle.length + ' Sätze mit ' + N.notruf + ' vor ' + N.tox + ' (' + ZEICHEN.length + ' Zeichen × ' + WER.length + ' Menschen, mit und ohne Gift; ' + FREMD.length + ' in anderen Sprachen und Mundart) · ' + BLEIBT.length + ' unverändert mit ' + N.tox + ' zuerst' };
    },
  },
'''
anker="  {\n    // v33.151: „Hey GreenScan\" war der letzte Weg"
assert t.count(anker)==1,t.count(anker)
t=t.replace(anker,FALL+anker)
io.open(sz,'w',encoding='utf-8').write(t)
# E24: zwei Sätze mehr, das Fenster nennt zuerst die 144 und behält 145 und Auslandnummer
t=io.open(nq,encoding='utf-8').read()
ersetze("name: 'E24 · Notfall je Treffer: Vergiftung 145, Stich und Biss 144, ein gestochenes Tier zuerst die Tierarztpraxis — ","name: 'E24 · Notfall je Treffer: Vergiftung 145, bewusstlos oder keine Luft zuerst 144 und daneben 145, Stich und Biss 144, ein gestochenes Tier zuerst die Tierarztpraxis — ")
ersetze("['hund von wespe gestochen, schnauze schwillt an', 'tier'], ['unsere katze wurde von einer schlange gebissen', 'tier']];","['hund von wespe gestochen, schnauze schwillt an', 'tier'], ['unsere katze wurde von einer schlange gebissen', 'tier'],\n        ['mein kind hat tollkirschen gegessen und ist bewusstlos', 'leben'], ['mein mann atmet nicht mehr', 'leben']];")
ersetze("mensch: 'tel:' + N.notruf, tier: 'tel:' + N.notruf };","mensch: 'tel:' + N.notruf, tier: 'tel:' + N.notruf, leben: 'tel:' + N.notruf }, giftig = (wen) => !wen || wen === 'leben', AUSLAND = 'tel:' + N.tox_ausland.replace(/ /g, '');")
ersetze("if (wen && /welche Pflanze oder welcher Pilz/.test(txt)) klagen.push(wo + ' „' + q + '\": das Fenster fragt nach Pflanze oder Pilz');","if (giftig(wen) !== /welche Pflanze oder welcher Pilz/.test(txt) || giftig(wen) !== (tel.indexOf(AUSLAND) >= 0)) klagen.push(wo + ' „' + q + '\": Frage nach Pflanze oder Pilz und Auslandnummer passen nicht (' + txt.slice(0, 60) + ')');")
ersetze("const satz = _gsNotfallSatz(q).split('\\n')[0]; if ((/Tierarztpraxis/.test(satz) ? 'tier' : satz.indexOf(N.tox) >= 0 ? '' : 'mensch') !== wen)","const ganz = _gsNotfallSatz(q), satz = ganz.split('\\n')[0]; if ((/Tierarztpraxis/.test(satz) ? 'tier' : satz.indexOf(N.tox) >= 0 ? '' : ganz.indexOf(N.tox) >= 0 ? 'leben' : 'mensch') !== wen)")
ersetze("if (!(wen === 'tier' ? /Stich oder Biss.*Tierarztpraxis/ : wen ? new RegExp('Stich oder Biss.*' + N.notruf) : new RegExp('Vergiftung.*' + N.tox)).test(was))","if (!(wen === 'tier' ? /Stich oder Biss.*Tierarztpraxis/ : new RegExp((giftig(wen) ? 'Vergiftung.*' : 'Stich oder Biss.*') + (wen ? N.notruf : N.tox))).test(was))")
io.open(nz,'w',encoding='utf-8').write(t)
print('geschrieben',sz,nz)
