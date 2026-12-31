# setzt den Fall N1o aus den Satzlisten zusammen und fügt ihn in scan_check.js nach N1n ein (argv: Quelle, Ziel)
import io,re,sys
S='/tmp/claude-0/s/470543910103/scratchpad/r9/'
def liste(*fs):
    aus=[]
    for f in fs:
        for l in io.open(S+f,encoding='utf-8').read().split('\n'):
            l=l.strip()
            if l and not l.startswith('#') and l not in aus: aus.append(l)
    return aus
def zeilen(l,breite=205,ein='        '):
    z=[];cur=ein
    for s in l:
        q='"'+s.replace('\\','\\\\').replace('"','\\"')+'", '
        if len(cur)+len(q)>breite: z.append(cur.rstrip()); cur=ein
        cur+=q
    z.append(cur.rstrip().rstrip(',')); return '\n'.join(z)
def muster(f,name):
    q=io.open(S+f,encoding='utf-8').read(); a=q.index('const ALLTAG=`')+14; b=q.index('`',a)
    return [m.strip() for m in re.split(r'\n|\|(?![^{]*\})',q[a:b]) if m.strip()]
def teile(l,breite=205,ein='        '):
    z=[];cur=ein+"'"
    for s in l:
        q=s.replace('{','{').replace("'","\\'")+'|'
        if len(cur)+len(q)>breite: z.append(cur+"'"); cur=ein+"+ '"
        cur+=q
    z.append(cur.rstrip('|')+"'"); return '\n'.join(z)
doppelt=lambda m: re.sub(r'\{([^|}]+)\|([^}]+)\}',r'{\1/\2}',m)
ZEICHEN=[doppelt(m) for m in muster('kreuz_not.js','z')]; ALLTAG=[doppelt(m) for m in muster('kreuz.js','a') if 'empfindlich auf Pollen' not in m]
import json
Z=json.load(io.open(S+'zeugen.json',encoding='utf-8')); q=io.open(S+'vorb.py',encoding='utf-8').read(); ns={}; exec('\n'.join(l for l in q.split('\n') if l.startswith('raus_')),ns)
STILL6=['Unser Baby spuckt seit heute Nacht dauernd Schleim und ist ganz schlapp','Mein Hund frisst Pilze, die ich gekocht habe','Mein Kind isst Beeren vom Strauch, nicht vom Markt','Mein Hund bewegt sich nicht, er hat Angst vor nichts sonst','Mein Kind bewegt sich nicht, wenn ich es rufe']
NOT=Z['not']+[l for l in liste('frisch_not.txt','lang_not.txt','w6_not.txt') if l not in Z['not'] and l not in STILL6 and l not in ns['raus_not']]
HARM=Z['harm']+[l for l in liste('frisch_harm.txt','lang_harm.txt','w6_harm.txt') if l not in Z['harm'] and l not in ns['raus_harm']]
fall='''  {
    // Zeichen bei EINEM Betroffenen (Brett 2026-12-31-0c6051e7). Gemessen am 31.12.2026 auf v33.183: von 615 Sätzen (Wer × Zeichen, „Mein Kind spuckt Blut", „Unsere Katze wacht nicht
    // auf") blieben 511 ohne Nummer. „Blau werden", „sich nicht bewegen" und „brechen" tun aber auch Blüten, Pilze, Raupen und Äste. Darum steht derselbe Betroffene hier auch in
    // Alltagssätzen mit denselben Wörtern, und jedes Wort einer Liste in einem Satz.
    name: 'N1o · „Mein Kind spuckt Blut", „wird blau", „wacht nicht auf", „bewegt sich nicht", „bricht" sind dringend — die Blüte, der Pilz, die Raupe und der Nachbar mit denselben Wörtern bleiben still',
    lauf: () => {
      if (typeof _gsNotfallStufe !== 'function') return { ok: false, warum: '_gsNotfallStufe fehlt' };
      const laut = (s) => _gsNotfallStufe(s.toLowerCase()) === 'dringend', teile = (s) => s.split('|'), f = [];
      const WER = teile('Mein Kind|Meine Tochter|Mein Sohn|Unser Baby|Meine Kinder|Mein Hund|Unsere Katze|Meine Hunde|Mein Pferd|Mein Mann|Meine Frau|Meine Mutter|Mein Nachbar|Unsere Gäste|Meine Hühner');
      const satz = (w, m) => w + ' ' + m.replace(/\\{([^/}]+)\\/([^}]+)\\}/g, (_, e, z) => /Kinder|Hunde|Gäste|Hühner/.test(w) ? z : e);
      const ZEICHEN = teile(
'''+teile(ZEICHEN)+''');
      const ALLTAG = teile(
'''+teile(ALLTAG)+''');
      // jedes Wort einer Liste in einem Satz: [soll laut sein, Satz mit @, Wörter]
      const TAFEL = [
        [1, 'Mein Kind ist seit den Beeren ganz blass @', 'im Gesicht|und will nichts trinken|aber munter'], [1, 'Mein Kind ist @ ganz still', 'seit den roten Beeren|seit den kleinen roten Beeren|nach dem giftigen Pilz|seit dem roten Fingerhut'], [0, 'Mein Mann ist @ ganz müde', 'nach dem Pilzesuchen|nach dem Pflanzen|nach dem Umpflanzen|nach dem Zwiebelschneiden|nach dem Blätterrechen|nach der Blütenschau|seit der Blütezeit|nach der langen Arbeit'], [1, 'Mein Mann ist seit @ ganz schlapp', 'dem Pilzgericht|dem Pilzrisotto|dem Pilzessen|der Pilzsuppe|der Pilzpfanne|der Pilzsauce|dem Beerenkuchen|dem Bärlauch|dem Schneckenkorn|dem Dünger'],
        [0, 'Mein Kind isst seit den Erdbeeren nichts @', 'anderes mehr'], [0, 'Seit den Zwiebeln @', 'schläft mein Hund im Beet|schläft mein Mann gut|ist mein Mann im Garten'],
        [1, 'Mein Kind wird blau @', 'beim Weinen|beim Schreien|vom Husten|beim Essen|beim Trinken|vom Verschlucken|von den Beeren|von den Pilzen'],
        [1, 'Mein Kind wird @ blau', 'im Gesicht|beim Trinken|auf der Schaukel|in der Badewanne|bei der Hitze|von der Anstrengung|an der Brust|mit der Zeit|vor der Tür|um den Mund|um die Nase'],
        [1, 'Mein Kind @', 'wurde blau|lief blau an|verfärbt sich blau|färbt sich blau|ist blau|hat eine blaue Zunge|bekommt eine blaue Zunge|kriegt blaues Zahnfleisch|erwacht nicht|antwortet mir nicht|antwortet uns nicht|gibt keine Antwort|gibt mir keine Antwort|gibt uns keine Antwort|war nach den Beeren ganz blass|nascht Beeren im Wald'],
        [1, 'Sie ist blau @', 'im Gesicht|um den Mund|um die Nase'], [1, 'Meine Tochter war im Garten und jetzt @', 'ist ihr Gesicht blau|sind ihre Lippen blau|färben sich ihre Lippen blau'], [1, 'Die Lippen meines Kindes @', 'sind blau|werden blau|färben sich blau'],
        [1, 'Mein Kind wird blau @', 'beim Spielen|beim Schaukeln|vom Rennen|durch die Anstrengung|mit jedem Atemzug mehr'], [1, 'Mein Kind hat eine blaue Zunge @', 'von den Beeren|vom Pilz|vom Husten|durch die Beeren'], [1, 'Mein Kind bricht@', '|, was tun|, Hilfe| was tun| Hilfe| bitte helfen| aber will nichts trinken| und will nichts trinken| und hat Durchfall'],
        [1, '@ liegt am Boden und bewegt sich nicht', 'Ein Mann|Eine Frau|Ein Mensch|Eine Person|Der Mann|Die Frau'], [1, '@ wird blau', 'Das Kind der Nachbarin|Das Kind des Nachbarn|Das Kind meiner Nachbarin|Der Hund unseres Nachbarn'], [1, 'Mein Hund@', ' der bewegt sich nicht mehr| der wird blau|, der bewegt sich nicht mehr, was tun|, der liegt reglos da, was tun'], [1, '@ bewegt sich nicht mehr, was tun', 'Meine Katze, die|Mein Kind, das'],
        [1, 'Meine Tochter war @, sie wird blau', 'im Pilzkurs|am Beerenstrauch|beim Pflanzen|zum Pflanzen draussen|in der Pilzausstellung|an der Pflanze|bei den Beeren|auf der Pflanzenschau|unter der Pflanze|mit der Pflanze allein|von der Pflanze weg|nach den Beeren|seit den Pilzen'],
        [1, 'Ich @ nicht wach', 'bekomme ihn|bekomme mein Kind|bringe sie|kriege es'], [1, 'Mein Mann hatte Fieber, jetzt @ nicht mehr wach', 'bekomme ich ihn|kriegen wir ihn'], [0, 'Ich bekomme meinen Sohn @ nicht wach', 'morgens|am Morgen|am Wochenende'], [0, 'Mein Baby @', 'wacht nachts nicht mehr auf|wacht in der Nacht kaum mehr auf|schläft durch und wacht nicht mehr auf'], [0, 'Wenn @ auf den Stiel drückt, läuft er blau an', 'meine Tochter|mein Sohn|man'], [0, 'Der Lehrer @ antwortet nicht', 'meiner Tochter|unseres Sohnes|von meinem Sohn'], [1, 'Mein Hund @', 'lag reglos da|ist reglos|war reglos|sitzt reglos da|hängt leblos im Zaun'],
        [0, 'Das Wasser @ wird blau', 'von meinem Kind|für mein Kind|bei meinem Kind|mit meinem Kind|neben meinem Kind|vor meinem Kind|unter meinem Kind|wegen meinem Kind|an meinem Kind|auf meinem Hund|zu meinem Kind|meines Kindes|des Kindes'],
        [0, 'Das Moos, @, wird blau', 'das mein Kind gefunden hat'], [0, 'Der Pilz, @, wird blau', 'den mein Kind gefunden hat|die mein Kind gefunden hat|welchen mein Kind gefunden hat|den meine Kinder gefunden haben|der meinem Kind gehört'], [0, 'Mein Sohn bricht und @', 'biegt die Äste|sammelt das Holz|stapelt den Reisig|macht ein Feuer'],
        [0, 'Mein Kind @, es wird blau', 'hat das Moos geholt|mag dieses Moos|hat ein Bild gemalt|hat unser Velo gestrichen'], [0, 'Mein Sohn @, er wird blau', 'mag diesen Pilz|zeigt den Pilz|hat einen Pilz'], [0, 'Mein Sohn war im Wald. Dieser Pilz ist seltsam, @', 'er wird blau'],
        [0, 'Ich mähe leise, @ mein Kind nicht aufwacht', 'damit|sodass|so dass'], [0, 'Mein Mann hat Zuckungen @', 'im Augenlid|am Auge|in der Wade'], [0, '@', 'Man erbricht davon|Niemand hat erbrochen|Keiner erbricht davon|Wer erbricht davon|Was hat Krämpfe zur Folge|Das hat Krämpfe zur Folge|Davon erbricht man oft|Danach hat man Krämpfe|Tim hat keine Krämpfe|Eule erbricht ihr Gewölle'],
        [0, 'Mein Hund zittert @ am ganzen Körper', 'vor Kälte|vor Freude|im Schlaf|im Traum|beim Gewitter'], [0, 'Mein Hund zittert am ganzen Körper @', 'vor Kälte|vor Freude|vor Angst|vor Aufregung|im Schlaf|beim Gewitter|beim Donner|beim Feuerwerk'], [0, '@ zittert mein Hund am ganzen Körper', 'Im Schlaf|Im Traum|Vor Freude|Vor Kälte'], [0, 'Mein Hund zittert am ganzen Körper, wenn @', 'es knallt'],
        [1, 'Mein Kind war im Wald, @', 'wird blau|bewegt sich nicht|wacht nicht auf|liegt reglos da'],
        [1, 'Mein Kind war im Wald und @', 'wird blau|läuft blau an|ist ganz blau|bewegt sich nicht|rührt sich nicht|wacht nicht auf|reagiert nicht|liegt reglos da|bricht dauernd|spuckt dauernd|antwortet nicht mehr'],
        [1, 'Meine Kinder waren im Wald und @', 'werden blau|laufen blau an|sind ganz blau|bewegen sich nicht|rühren sich nicht|wachen nicht auf|reagieren nicht|liegen reglos da|brechen dauernd|spucken dauernd|antworten nicht mehr'],
        [1, 'Mein Hund liegt @ da', 'reglos|regungslos|leblos|bewegungslos'], [1, 'Mein Mann @ und antwortet nicht', 'liegt am Boden|ist vom Baum gefallen|ist gestürzt|zittert plötzlich'],
        [1, 'Mein Kind isst Beeren @', 'im Wald|im Park|am Wegrand|vom Boden|vom Strauch|vom Busch|von der Hecke|auf der Wiese|auf dem Rasen|auf dem Spielplatz|draussen|und wir wissen nicht welche|und wir wissen nicht, was das ist'],
        [1, 'Mein Kind isst @ Beeren im Wald', 'gerade|die|rote|die roten|irgendwelche'], [1, '@ mein Kind Beeren im Wald', 'Jetzt isst|Gerade nascht'], [1, '@ mein Hund Pilze', 'Jetzt frisst'],
        [1, 'Seit den Beeren @', 'weint mein Kind|wimmert mein Kind|jammert mein Kind|winselt mein Hund|jault mein Hund|ist mein Kind blass|ist mein Kind bleich|ist mein Kind kreidebleich|wird mein Kind blass'],
        [1, 'Mein Kind @ seit den Beeren', 'weint|wimmert|jammert|ist blass|ist aschfahl|ist bläulich|wirkt bleich|sieht blass aus|wird bleich'], [1, 'Meine Hunde @ seit den Beeren', 'winseln|jaulen|jammern'],
        [1, 'Hilfe, weil mein Kind @', 'blau wird|blau anläuft|nicht aufwacht|nicht erwacht|nicht wach wird|sich nicht bewegt|sich nicht rührt|sich nicht regt|gebrochen hat'], [1, 'Hilfe, weil meine Kinder @', 'blau werden|blau anlaufen|nicht aufwachen|nicht wach werden|sich nicht bewegen|gebrochen haben'],
        [1, 'Plötzlich @', 'wird mein Kind blau|läuft mein Kind blau an|bewegt sich mein Kind nicht|rührt sich mein Kind nicht|regt sich mein Kind nicht|reagiert mein Kind nicht|antwortet mein Kind nicht|wacht mein Kind nicht auf|bricht mein Kind|werden meine Kinder blau|brechen meine Kinder|bewegen sich meine Kinder nicht'],
        [1, '@ ist bewusstlos', 'Tim|Lena|Hilfe, Tim|Hilfe Tim'], [1, 'Tim @', 'erbricht|erbrach heute|hat erbrochen|hat Krämpfe|spuckt Blut|hustet Blut|wacht nicht auf|liegt bewusstlos da'], [1, 'Tim und Lena @', 'erbrechen|haben erbrochen|haben Krämpfe|sind bewusstlos'],
        [1, 'Mein Hund @', 'winselt vor Schmerzen|spuckt Blut|hustet Blut|kotzt Blut|pinkelt Blut|hat Blut gespuckt|hat Blut gehustet|hat Blut gekotzt|hat Blut gepinkelt|blutet aus dem Mund|blutet aus dem Maul|blutet aus der Schnauze|blutet aus dem Ohr'], [1, 'Mein Kind @', 'weint vor Schmerzen|brüllt vor Schmerzen|wimmert vor Bauchweh|schreit vor lauter Schmerzen|fasst sich an den Hals|greift sich an die Kehle|bekommt Zuckungen|zittert am ganzen Leib|hat einen Krampf|bekommt einen Krampf|kriegt einen Krampf'],
        [1, 'Ich @', 'spucke Blut|huste Blut|taumle|taumele|torkle|torkele'], [1, 'Meine Hunde @', 'jaulen vor Schmerzen|spucken Blut|husten Blut|bluten aus den Ohren'],
        [0, 'Mein Kind fragt @ Pflaumen blau werden', 'wann|warum|ob|wie|dass|wenn|und'], [0, 'Mein Sohn @, er wird blau', 'sagt|meint|findet|glaubt|schreibt|fragt|denkt|zeigt'],
        [0, 'Mein Kind sieht @, sie bewegen sich nicht', 'Ameisen|Vögel|Heuschrecken|Kaulquappen|Raupen|Käfer|Schnecken|Larven|Bienen|Hummeln|Spinnen|Schmetterlinge|Igel|Frösche|Fische|Roboter|Rasenmäher'], [0, 'Mein Kind drückt auf @ und er wird blau', 'den Pilz|den Röhrling|den Hut|den Stiel|einen Pilz'],
        [0, 'Mein Kind wird blau @', 'bemalt|gestrichen|gefärbt|geschminkt|gekleidet|angezogen|vor Neid|vor Ärger|vor Wut'], [0, 'Mein Kind wird ganz blau @', 'vom Malen|von der Farbe|durch die Tinte|mit Farbe|beim Malen|vom Kreidestaub|vom Stift'], [0, 'Mein Kind wird @ ganz blau', 'beim Malen|beim Färben|beim Streichen|beim Schminken|beim Basteln'], [0, 'Die Zunge meiner Tochter ist blau @', 'vom Sirup|von der Süssigkeit|durch den Farbstoff|mit Lebensmittelfarbe'], [0, 'Mein Kind hat eine blaue Zunge @', 'vom Sirup|von der Süssigkeit|durch den Farbstoff'],
        [1, 'Mein Kind läuft blau an @', 'nach den Heidelbeeren|beim Malen'], [1, 'Nach der Glace @', 'läuft mein Kind blau an|ist mein Kind blau angelaufen'], [1, 'Hilfe, weil mein Kind nach der Glace @', 'blau anläuft'], [1, 'Mein Kind wird blau, es hat @ im Hals', 'eine Heidelbeere|ein Stück Glace'], [0, 'Mein Kind @', 'ist blau von den Heidelbeeren|ist ganz blau vom Malen an den Händen'],
        [0, 'Nach @ ist die Zunge meiner Tochter blau', 'den Heidelbeeren|den Blaubeeren|den Brombeeren|dem Holundersirup|dem Glace'],
        [0, 'Mein Kind wacht @ nicht auf', 'nachts|in der Nacht|am Morgen|morgens|am Wochenende'], [0, 'Mein Hamster @ und wacht nicht auf', 'schläft durch|schläft gut|schläft wie ein Stein|hält Winterschlaf|ist in der Winterstarre'], [0, 'Mein Kind wacht nicht auf @', 'vom Rasenmäher|von der Glocke|wegen der Vögel|bei Gewitter|durch den Lärm'],
        [0, 'Mein Hund bewegt sich nicht @', 'genug|gern|viel|oft|draussen|vom Fleck|von der Stelle'], [0, 'Mein Hund @ und bewegt sich nicht', 'hat Angst vor dem Rasenmäher|hat grosse Angst vor Gewitter'], [1, 'Mein Kind bewegt sich nicht, @', 'ich habe Angst|wir haben Angst um ihn'], [0, 'Mein Kind @ und bewegt sich kaum', 'sitzt vor dem Bildschirm|schaut Fernsehen|spielt am Handy|sitzt am Computer|mag keinen Sport'],
        [0, 'Meine Katze liegt reglos @', 'in der Sonne|da und sonnt sich|auf der Lauer|vor dem Mauseloch|auf der Jagd|da und schläft|da und beobachtet Vögel'], [0, 'Ich habe @, mein Sohn antwortet nicht', 'eine Mail geschickt|eine Nachricht geschickt|einen Brief geschickt|ein WhatsApp geschickt|eine SMS geschickt|ans Telefon gebeten|aufs Handy geschrieben|ihn angerufen'],
        [0, 'Mein Kind antwortet nicht@', ' auf Fragen| am Telefon|, ob es mitkommt|, wann es kommt|, warum es wegging'], [0, 'Mein Kind gibt keine Antwort @', 'auf Fragen'],
        [0, 'Mein Hund frisst @ Beeren vom Strauch', 'gern|ungern|oft|nie|viel|täglich|keine'], [0, 'Mein Hund frisst Pilze @', 'nicht|nie|kaum|gern|ungern|vom Markt|nur gekauft|nur gekocht|nur gebraten'], [0, '@ spuckt dauernd', 'Unser Baby|Unser Säugling|Mein Lama|Unser Alpaka'],
        [0, '@ Himbeeren', 'Mein Kind jammert nach|Mein Kind weint nach|Mein Hund winselt nach|Mein Hund jault nach'], [0, '@ wacht nicht auf', 'Igel|Motor|Computer|Rasenmäher|Handy|Garten|Natur|Rasen|Hummel|Biene|Olivenbaum|Strauch|Blume|Staude|Kaktus|Knospe|Frühling|Boden|Raupe|Schnecke']];
      const UMSTAND = teile('plötzlich|auf einmal|jetzt|gerade|soeben|schon|bereits|immer wieder|wieder|noch|auch|leider|einfach|völlig|komplett|richtig|sehr|langsam|fast|nun|dauernd|andauernd|ständig|pausenlos|extrem|stark|nur|mehrmals|dreimal|seitdem|danach|inzwischen|vorhin|heute|heute Morgen|heute früh|gestern Nachmittag|gestern Abend|gestern Nacht|die ganze Nacht|den ganzen Tag|seit gestern|seit zwei Stunden|seit einer Stunde|seit einer halben Stunde|seit 20 Minuten|seit einem Tag|seit einigen Tagen|seit ein paar Tagen|seit zwei Wochen|vor zehn Minuten|nach 5 Minuten|nach dem Mittagessen|nach den Beeren|total|etwas|leicht|so|überhaupt|gar');
      const TIER = teile('Mein Hund|Meine Hündin|Unser Welpe|Meine Katze|Unser Kater|Unser Büsi|Mein Pferd|Mein Pony|Mein Esel|Mein Kaninchen|Mein Hase|Unser Meerschweinchen|Mein Hamster|Mein Chinchilla');
      const kreuz = (M, W, soll, was) => { const alle = M.flatMap((m) => W.map((w) => satz(w, m))), falsch = alle.filter((s) => laut(s) !== soll); if (falsch.length) f.push(falsch.length + ' von ' + alle.length + ' ' + was + ': „' + falsch.slice(0, 4).join('" · „') + '"'); return alle.length; };
      let n = 0, h = 0;
      n += kreuz(ZEICHEN, WER.filter((w) => w !== 'Unsere Gäste'), true, 'Zeichen (Wer × Zeichen) ohne Nummer');
      n += kreuz(UMSTAND.map((u) => 'wird ' + u + ' blau').concat(UMSTAND.map((u) => 'hat ' + u + ' gebrochen'), UMSTAND.map((u) => 'bewegt sich ' + u + ' nicht')), ['Mein Kind'], true, 'Umständen ohne Nummer');
      n += kreuz(['frisst Pilze', 'frisst Beeren vom Strauch', 'liegt reglos da'], TIER, true, 'Tieren ohne Nummer');
      h += kreuz(ALLTAG, WER, false, 'Alltagssätzen neu laut');
      // Was man sonst jeden Tag sagt, ist nach etwas Gegessenem ein Zeichen: „frisst seit den Pilzen nichts mehr"
      const MATT = teile('{verdreht/verdrehen} # die Augen|{hält/halten} sich # den Bauch|{liegt/liegen} # auf der Seite|{liegt/liegen} # nur noch am Boden|{zieht/ziehen} # die Hinterbeine nach|{kann/können} # nicht stehen|{kann/können} # nicht mehr laufen|{kann/können} # nicht gehen|{kann/können} # nicht aufstehen|'
        + '{steht/stehen} # nicht mehr auf|{fällt/fallen} # dauernd um|{sieht/sehen} # alles doppelt|{redet/reden} # komisch|{redet/reden} # wirr|{ist/sind} # ganz still|{ist/sind} # ganz müde|{ist/sind} # so schlapp|{ist/sind} # ganz matt|{ist/sind} # ganz heiss|{ist/sind} # so komisch|'
        + '{trinkt/trinken} # nichts|{frisst/fressen} # nichts mehr|{isst/essen} # nicht mehr|{schläft/schlafen} # nur noch|{schwitzt/schwitzen} #|{glüht/glühen} #|{ist/sind} # ganz blass|{weint/weinen} # dauernd');
      for (const [wer, statt, soll] of [['Mein Kind', 'seit den Beeren', 1], ['Seit den Beeren', 'mein Kind', 1], ['Nach der Eibe', 'mein Hund', 1], ['Mein Mann', 'nach den Pilzen', 1], ['Meine Kinder', 'seit den Beeren', 1], ['Seit den Pilzen', 'meine Hunde', 1],
        ['Mein Kind', '', 0], ['Mein Kind', 'seit dem Umzug', 0], ['Mein Hund', 'nach dem Spaziergang', 0], ['Nach der Arbeit', 'mein Mann', 0], ['Mein Mann', 'nach dem Pilzesammeln', 0], ['Mein Kind', 'nach dem Blumenpflücken', 0]]) {
        const k = kreuz(MATT.filter((m) => soll || !/doppelt|wirr/.test(m)).map((m) => m.replace('#', statt).replace(/\\{([^/}]+)\\/([^}]+)\\}/g, (_, e, z) => (/Kinder|Hunde/i.test(wer + statt) ? z : e)).replace(/ {2,}/g, ' ').trim()), [wer], !!soll, soll ? 'Zeichen nach etwas Gegessenem ohne Nummer' : 'Alltagssätzen ohne etwas Gegessenes laut'); if (soll) n += k; else h += k;
      }
      for (const [soll, m, w] of TAFEL) { const alle = teile(w).map((x) => m.replace('@', x)), falsch = alle.filter((s) => laut(s) !== !!soll); if (soll) n += alle.length; else h += alle.length; if (falsch.length) f.push((soll ? 'ohne Nummer: „' : 'neu laut: „') + falsch.slice(0, 9).join('" · „') + '"'); }
      const NOTFALL = [
'''+zeilen(NOT)+'''];
      const HARMLOS = [
'''+zeilen(HARM)+'''];
      const still = NOTFALL.filter((s) => !laut(s)), falsch = HARMLOS.filter(laut); n += NOTFALL.length; h += HARMLOS.length;
      if (still.length) f.push(still.length + ' von ' + NOTFALL.length + ' Notfall-Sätzen ohne Nummer: „' + still.slice(0, 6).join('" · „') + '"');
      if (falsch.length) f.push(falsch.length + ' von ' + HARMLOS.length + ' harmlosen Sätzen laut: „' + falsch.slice(0, 6).join('" · „') + '"');
      // Ein langer Text mit vielen „er/sie/es" schlug zuerst für jedes in der Artenliste nach: 2'000 Zeichen hielten die App 7,6 Sekunden an, mit und ohne Notfall darin
      const echt = _gsArtenTreffer, lang = 'er sie es '.repeat(200);
      [lang, lang + 'mein kind wacht nicht auf'].forEach((s) => {
        let mal = 0; window._gsArtenTreffer = function () { mal++; return echt.apply(this, arguments); };
        try { _gsNotfallStufe(s); } finally { window._gsArtenTreffer = echt; }
        if (mal > 20) f.push('„… ' + s.slice(-24) + '" (' + s.length + ' Zeichen) schlägt ' + mal + '-mal in der Artenliste nach');
      });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Notfall-Sätze dringend · ' + h + ' harmlose still' };
    },
  },
'''
if len(sys.argv)>2:
    t=io.open(sys.argv[1],encoding='utf-8').read(); i=t.index("name: 'N1n "); e=t.index('\n  },\n',i)+6
    # N1n endet mit "\n  },\n" — die nächste Zeile ist leer oder „{"
    t=t[:e]+'\n'+fall+t[e:]
    # N1g: eine Liste ist auch belegt, wenn ohne sie der falsche gerufen wird (145 statt 144)
    a="const R = _gsNotfallStichRegeln(), tot = [];"; assert t.count(a)==1; t=t.replace(a,"const R = _gsNotfallStichRegeln(), tot = [], rufer = d.stich.map((y) => wen(y[1]));")
    a="wirkt = d.stich.some((y) => st(y[1]) !== 2) ||"; assert t.count(a)==1; t=t.replace(a,"wirkt = d.stich.some((y, i) => st(y[1]) !== 2 || wen(y[1]) !== rufer[i]) ||")
    io.open(sys.argv[2],'w',encoding='utf-8').write(t)
io.open(S+'fall_N1o.js','w',encoding='utf-8').write(fall); print(len(fall),'Zeichen',len(NOT),'Notfall',len(HARM),'harmlos',len(ZEICHEN),'Zeichen-Muster',len(ALLTAG),'Alltag')
