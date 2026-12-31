// „wird blau", „bewegt sich nicht", „antwortet nicht", „bricht": das tun auch Blüten, Pilze, Raupen und Nachbarn. Dringend nur, wenn der Satz es von einem Menschen oder Tier
// sagt. Wer gemeint ist, wird zu „§" („Die Zunge meiner Katze" zu „¤"), Umstände („plötzlich", „seit gestern") zu „~", ein Nebensatz fällt weg („Der Pilz, den mein Kind gefunden hat,
// wird blau"), und übrig bleiben muss „§ wird blau". „er/sie/es" meint das letzte Hauptwort davor, dessen Artikel passt („Mein Sohn hat einen Pilz gefunden, er wird blau": der Pilz);
// „¿" ist ein „er/sie", von dem der Satz nicht sagt, wer es ist. Was man sonst jeden Tag sagt („ist ganz müde", „frisst nichts mehr"), zählt erst „seit den Beeren".
var _gsAmLeibCache = null;
function _gsNotfallAmLeib(t, arten) {
  var r = _gsNotfallRegeln(), c = _gsAmLeibCache || (_gsAmLeibCache = (function () {
    var G = '(?<![a-zà-ÿ§¤])', E = '(?![a-zà-ÿ])', R = function (s) { return new RegExp(s, 'g'); };
    var ein = '(?:[mds]?ein|unser|ihr)', art = '(?:' + ein + '(?:e[nmrs]?)?|d(?:er|ie|as|en|em|es))', adj = '(?:(?!' + art + ' )[a-zäöüß0-9-]+e[mnrs]? ){0,4}', rest = ' (?=([^.,;:!?\\n]*))';
    var am = '(?:gesicht|zunge|zahnfleisch|lippen)', wann = '(?: (?:morgen|früh|[a-zäöü]*mittag|abend|nacht))?', nk = '(?:nicht|kaum)', los = '(?:reglos|leblos|(?:reg|beweg)ungslos)', davor = '(?<=[^\\s.,;:!?]\\s*)', W = '(?:w[iu]rde?|werden|läuft|laufen|lief|(?:ver)?färb(?:t|en) sich)';
    var ende = '(?= *(?:$|[.,;:!?\\n])| (?:und(?! (?!hat)[a-zäöü]+t (?:die|den|das|ein))|aber|was|hilfe|bitte)' + E + ')';
    // Lücke: ein paar Wörter, in denen kein neues Hauptwort als Subjekt oder Objekt beginnt („wird beim Trinken blau", nicht „fragt, ob der Pilz blau wird")
    var L = '(?: (?:(?:bei|mit|in|an|auf|von|vor) de[mnr] |um (?:den|die) )?(?!(?:und|dass|wenn|ob|wie|wann|warum|welche|d(?:er|ie|as|en))' + E + ')[a-zäöüß0-9~]+){0,4}';
    var speise = '(?: (?!kein|(?:un)?gern|oft|nie|viel|täglich)[a-zäöüß~]+){0,2} (pilze?|(?:vogel)?beeren?)' + E + '(?! (?:nicht|nie|kaum|(?:un)?gern))';
    // zwischen zwei Wörtern dürfen Umstände stehen; „…, wenn" danach ist Gewohnheit („rührt sich nicht, wenn ich ihn rufe"), ausser jemand weckt oder schüttelt
    var M = function (l) { return new RegExp('(?:' + l.join('|').replace(/ /g, '(?: ~)* ') + ')(?!(?: ~)*,? (?:wenn(?! (?:ich|wir|man) [^.,;:!?]*(?:schüttl|rüttl|weck|kneif|berühr|ansprech))|damit) )'); };
    return {
      wesen: R([r.wer, r.kind2, r.jemand, r.weide].map(function (x) { return '(?:' + x.source + ')'; }).join('|') + '|' + G + 'eine? (?:mann|frau|mensch|person)' + E), artikel: new RegExp('^' + art + ' (?=.)'), vorn: new RegExp('^' + adj + '§'),
      amKoerper: R('(?<!(?:im|blaue[sn]?) )' + G + '(?:' + art + ' )?' + am + '(?: (?:von )?' + art + ' ' + adj + '§)?' + E), genitiv: R('([a-zäöüß]+) (?:' + ein + 'e[sr]|des) ' + adj + '§'), vonWem: R('§ (?:' + ein + 'e[sr]|des) [a-zäöüß]+'),
      neben: R(G + '(?:von|bei|mit|für|wegen|zu|neben|an|auf|unter|vor) (?:' + art + ' )?' + adj + '§'), vorWesen: R(G + '(?:' + art + ' ){1,2}' + adj + '§'),
      nochmal: R('§,? d(?:er|ie|as) (?=(?!nicht)[a-zäöü]+t' + E + '|wird)'), nebensatz: R(', (?:d(?:er|ie|as|en)|welche[nrs]?) (?!(?!' + art + ' )' + adj + '§)[^,.;:!?\\n]*? (?:haben|[a-zäöü]+(?<!nich)t) *,'),
      ort: R(G + '(?:im|am|beim|zum|(?:in|an|bei|auf|unter|mit|von|nach|seit)(?: ' + art + ')?) [a-zäöüß-]+'),
      passt: { er: R(G + '(?:' + ein + '(?:en)?|de[rn]|diese[rn])' + rest), sie: R(G + '(?:' + ein + 'e|die)' + rest), es: R(G + '(?:' + ein + '|das|dieses)' + rest) },
      ding: /raupe|käfer|schneck|larve|biene|hummel|spinne|schmetterling|igel|fr[oö]sch|fisch|kaulquapp|heuschreck|ameise|vögel|hortensi|roboter|mäher/, hut: /(?:de[nmr]|eine[nm]) [a-zäöü]*(?:pilz|röhrling|hut|stiel)(?![a-zà-ÿ])|(?<![a-zà-ÿ])ihn(?![a-zà-ÿ])/,
      umstand: R(G + '(?:beide|plötzlich|auf einmal|jetzt|gerade|(?:so)?eben|ganz|schon|bereits|immer|wieder|noch|auch|leider|einfach|total|völlig|komplett|richtig|sehr|so|etwas|leicht|langsam|fast|nun|(?:an)?dauernd|ständig|pausenlos|überhaupt|gar|extrem|stark|nur|mehrmals|[a-zäöü]+mal|mehr|seitdem|danach|inzwischen|vorhin'
        + '|(?:heute|gestern)' + wann + '|(?:die|den) ganzen? [a-zäöü]+|(?:seit|nach|vor) (?:ein paar|[a-zäöü0-9]+) (?:halben )?(?:minuten?|stunden?|tag(?:en)?|wochen?)|(?:seit|nach) (?:de[mnr] )?[a-zäöüß]+' + wann + ')' + E),
      weiter: R('([§¿])((?: [a-zäöüß0-9~-]+){0,14}?)( und|,) (?=(?:' + W + '|ist|sind|(?:beweg|rühr|wach|reagier|lieg|brich|spuck|antworte)(?:t|en|n))' + E + ')'), sagt: /(?:sagt|meint|findet|glaubt|schreibt|fragt|denkt)(?![a-zà-ÿ]| nichts)|zeigt(?![a-zà-ÿ]| auf (?:den|ihren|seinen) )/,
      blau: M(['[§¤] ' + W + L + ' blau(?:er)?' + E + '(?! [a-zäöü]*(?:mal|str[ei]+ch|färb|schmink|kleid|zogen|blüh)[a-z]*)', davor + '(?:' + W + ' [§¤]|(?:ist|sind) ¤)' + L + ' blau' + E, '¤ (?:ist|sind)' + L + ' blau' + E, '[§¿] (?:ist|sind|wird)' + L + ' blau (?:im gesicht|um )',
        '§' + L + ' blau (?:w[iu]rd|werden|an(?:läuft|laufen|gelaufen))(?! lassen)', '§ (?:hat|bekommt|kriegt)' + L + ' (?:eine? )?blaue?s? ' + am,
        '§ (?:devient|est devenue?) (?:toute? )?bleue?', '§ (?:(?:is|are) )?(?:turn(?:ing|ed|s)|going) (?:all )?blue', '§ (?:diventa|sta diventando|è diventat[oa]) (?:tutt[oa] )?blu', '§ se (?:pone|está poniendo|puso) azul']), kindBlau: M(['§ (?:ist|sind)(?: ~)* blau' + ende]),
      // gefärbt statt krank: „blau vom Malen", eine blaue Zunge vom Sirup oder von Heidelbeeren — aber „blau vom Husten", „beim Spielen", eine blaue Zunge „von den Beeren"
      gefaerbt: new RegExp('(?<![a-zà-ÿ])färb(?:t|en)(?! sich)|heidelbeer|blaubeer|brombeer|holunder|glace|chow|beim (?:mal|streich|schmink|bastel)|blau (?:vor (?:neid|ärger|wut)|(?:von|vom|durch|mit) (?:de[mnr] |die )?(?:mal|farb|tint|kreid|stift))'
        + '|(?:blaue|zunge(?: [a-zäöü]+){0,3} blau)(?: zunge)? (?:von|vom|durch|mit) (?!(?:d(?:e[mnr]|ie) )?(?:beere|pilz|hust))'), erstickt: /(?:läuft|lief)(?: [a-zäöü]+){0,3} blau|blau an(?:läuft|gelaufen)|im hals/,
      wach: M(['[§¿] (?:wach(?:e?t|en)' + L + ' ' + nk + ' auf|(?:er|ver)wache?t' + L + ' ' + nk + ')(?! (?:vom(?! [a-zäöü]*schlaf)|von|wegen|bei|durch) )', davor + 'wacht § ' + nk + ' auf', '(?<!(?:damit|sodass|~ dass) )[§¿] ' + nk + ' (?:aufwach(?:t|en)|erwacht|wach (?:wird|werden))', '(?:krieg|bekomm|bring)[a-zäöü]* (?:ich |wir )?(?:[§¿]|ihn|es) ' + nk + ' wach' + E]),
      // Harmlos nur in genau dieser Lage, nie, weil das Wort irgendwo steht: „Ich schreibe vom Handy, mein Kind bewegt sich nicht", „hatte in der Nacht Fieber und wacht nicht auf"
      schlaeft: /hoffentlich wach|(?:nachts|in der nacht|am morgen|morgens|am wochenende) (?:wach|(?:nicht|kaum) (?:auf|wach))|(?:nachts|in der nacht) (?:nicht|kaum) mehr auf|schläft (?:durch|(?:gut|wie)[^.,;]* wacht nicht auf)|wacht (?:vom|von|bei|durch|wegen) (?![a-zäöü]*schlaf)|winter(?:schlaf|starre)/,
      still: M(['[§¿] (?:beweg|rühr|reg)(?:t|en) sich ' + nk + '(?! (?:genug|gern|viel|oft|draussen|auf|vom|von))', davor + '(?:beweg|rühr|reg)(?:t|en) sich § ' + nk, '§ sich ' + nk + ' (?:beweg|rühr|reg)(?:t|en)',
        '(?:§ ne bouge(?:nt)? (?:plus|pas)|§ (?:(?:is|are) not|(?:is|are)n[\'’]?t|stopped) moving|§ non si muove|§ no se mueven?)(?! (?:de|da|to|the) )']), faul: /^(?![^]*nicht mehr)[^]*(?:(?:sitzt|spielt|schaut|hängt|mag|macht)[^.;]*(?:bildschirm|fernseh|handy|computer|sport)|hat (?:[a-zäöü]+ )?angst vor)/,
      reglos: M(['[§¿] (?:lieg|lag|ist|war|sitz|häng)[a-z]*' + L + ' ' + los + E, '§ ' + los + E]), lauert: /sonnt sich|schläft|beobachtet|(?:katz|kater|büsi)[^.;]*(?:sonne|lauer|mauseloch|jag[dt])/,
      stumm: M(['§ antworte[tn](?: mir| uns)? ' + nk + '(?!,? (?:auf|ob|wann|warum) )', '§ gibt(?: mir| uns)? keine? antwort(?! auf)', '[§¿] reagiert ' + nk + '(?! auf)', davor + '(?:antwortet|reagiert) § ' + nk + '(?! auf)']), post: /mail|nachricht|brief|whatsapp|sms|(?:am|ans|aufs) (?:telefon|handy)|(?:ihn|sie) angerufen|lehrer(?:in)? (?:meine|unsere|von)/, amBoden: /liegt|boden|gefallen|gestürzt|plötzlich/,
      bricht: M(['§ bricht' + ende, '¿ bricht(?: ~)+' + ende, davor + 'bricht §' + ende, '[§¿] hat gebrochen' + ende, '§ gebrochen hat', '§ (?:hat|bekommt|kriegt) einen krampf' + ende]), spuckt: M(['[§¿] spuck(?:t|en)(?: ~)+' + ende]), speiKind: /baby|säugling|lama|alpaka/,
      // Sagt man sonst jeden Tag: ein Zeichen erst „seit den Beeren", „nach der Eibe" — nicht „nach der Gartenarbeit", „nach dem Pilzesammeln"
      matt: M(('verdreh(?:t|en) # die augen;(?:hält|halten) sich # den bauch;lieg(?:t|en) # (?:auf der seite|am boden);zieh(?:t|en) # die (?:hinter)?beine nach;(?:kann|können) # nicht (?:(?:auf)?stehen|laufen|gehen);steh(?:t|en) # nicht auf;(?:fällt|fallen) # um;'
        + 'sieht # doppelt;redet # (?:komisch|wirr);(?:ist|sind|war|w[iu]rde?|sieht|wirkt) # (?:still|müde|schlapp|matt|heiss|komisch|[a-z]*(?:blass|bleich|fahl|bläulich))(?: aus| im gesicht)?;(?:trinkt|(?:fr)?isst) # nichts?;(?:wein|winsel|jammer|jaul|wimmer)(?:t|n|en) #')
        .split(';').map(function (x) { x = x.split(' #'); return '(?:§ ' + x[0] + '|' + davor + x[0] + ' §)' + L + x[1] + ende; }).concat('(?:§ (?:schläft|schlafen|schwitzt|glüh(?:t|en))|' + davor + '(?:schläft|schlafen|schwitzt|glüh(?:t|en)) §)' + ende)),
      seit: R(G + '(?:seit|nach) (?!dem [a-zäöü]*pflanzen)' + art + ' (?:[a-zäöüß]+e[nmrs] ){0,2}[a-zäöüß-]+'), essbar: new RegExp('(?:' + r.fund.source + ')[a-zäöü]{0,2}' + E + '|(?:pilz|beeren)(?:essen|gericht|risotto|suppe|pfanne|sauce|kuchen)|bärlauch'),
      isst: M(['§ (?:fr)?isst' + speise, davor + 'isst §' + speise]), tier: /hund|hünd|welpe|katz|kater|pferd|pony|esel|kaninchen|hase|meerschwein|hamster|chinchilla/,
      draussen: /wald|(?<![a-zà-ÿ])park(?![a-zà-ÿ])|wegrand|boden|strauch|busch|hecke|wiese|rasen|spielplatz|draussen/, kueche: /markt|gekauft|gekocht|gebraten/
    };
  })());
  var natur = function (x) { x = x.replace(c.ort, ' '); return r.fund.test(x) || c.ding.test(x) || arten(x); };
  var kind = /kind|baby|säugling|sohn|söhne|tochter|töchter|bub|mädchen|enkel|zwilling/.test(t), tier = c.tier.test(t), klein = kind || tier;
  var vorher = t.replace(c.wesen, function (m) { return (m.match(c.artikel) || [''])[0] + '§'; }).replace(c.amKoerper, '¤').replace(c.genitiv, '$1').replace(c.vonWem, '§').replace(c.neben, ' ').replace(c.nochmal, '§ ').replace(c.nebensatz, ' ').replace(/ {2,}/g, ' ');
  var urteil = function (fuerwort) {
    var i, z = vorher.replace(/(?<![a-zà-ÿ])(?:er|sie|es)(?![a-zà-ÿ])/g, fuerwort).replace(c.vorWesen, '§').replace(c.umstand, '~').replace(/ {2,}/g, ' ');
    for (i = 0; i < 3; i++) z = z.replace(c.weiter, function (m, wer, x, w) { return c.sagt.test(x) || (w === ',' && natur(x)) ? m : wer + x + '. ' + wer + ' '; });
    if (!klein) z = z.replace(/sich(?: ~)* kaum|einen krampf/g, ' ');
    if (((c.blau.test(z) || (kind && c.kindBlau.test(z))) && (!c.gefaerbt.test(t) || c.erstickt.test(t))) || (c.wach.test(z) && !c.schlaeft.test(t)) || (c.still.test(z) && !c.faul.test(t)) || (c.reglos.test(z) && !c.lauert.test(t))
      || (c.stumm.test(z) && (c.amBoden.test(t) || (!c.post.test(t) && (klein || /mehr/.test(t))))) || c.bricht.test(z) || (c.spuckt.test(z) && !c.speiKind.test(t))) return true;
    // „isst Pilze im Garten", „isst Beeren vom Strauch und wir wissen nicht welche": gegessen wäre es dringend, also auch jetzt gerade
    var isst = z.match(c.isst), was = isst && (isst[1] || isst[2]), fraglich = r.unsicher.test(t) || r.unsicher2.test(t);
    if (was && !c.kueche.test(t) && (fraglich || (klein && (/^vogel/.test(was) || c.draussen.test(t) || (/^pilz/.test(was) && (tier || /garten/.test(t))))))) return true;
    var seit = c.matt.test(z) ? (t.match(c.seit) || []).join(', ') : '';
    return !!seit && (c.essbar.test(seit) || r.chemie.test(seit) || r.chemie2.test(seit) || !!_gsNotfallGiftArt(seit));
  };
  // Zuerst gilt jedes „er/sie/es" als Mensch oder Tier: Bleibt es auch so still, ist nichts nachzuschlagen. Dann keines („¡" passt in kein Muster): Ist es auch so laut, ebenso wenig
  // (ein langer Text mit vielen „sie" fragte sonst für jedes die Artenliste und hielt die App sekundenlang an)
  return urteil('§') && (urteil('¡') || urteil(function (w, p) {
    var satz = vorher.slice(Math.max(0, p - 300), p), x = satz.replace(c.ort, ' '), rx = c.passt[w], m, wer = null; rx.lastIndex = 0; while ((m = rx.exec(x))) wer = m[1];
    if (c.sagt.test(satz.split(/[.;:!?\n]/).pop()) || /(?:bis|damit) $/.test(satz)) return w;                       // „Mein Sohn meint, er wird blau", „giesst sie, damit sie blau wird"
    if (wer === null ? w !== 'es' && natur(x) : !c.vorn.test(wer) || (w === 'sie' && natur(wer))) return w;       // „Meine Kinder sammeln Raupen, sie bewegen sich nicht"
    if (wer === null && !/(?<!e )§/.test(x)) return w === 'es' ? w : '¿';                                         // „Meine Tochter kocht Rotkohl, er wird blau": „er" ist nicht die Tochter
    return w === 'er' && c.hut.test(satz) ? '¿' : '§';                                                            // „Mein Kind drückt auf den Hut, er wird blau"
  }));
}
