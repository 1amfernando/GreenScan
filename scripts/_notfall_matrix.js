// Wer × Zeichen × Umstand in fünf Sprachen, für scan_check „N1e": kein Satz darf leiser werden, als ihn die Regeln von v33.143 nannten.
//
// Warum eine Matrix und keine Satzliste: v33.144 bestand 3'040 gesammelte Sätze und 217'680 Mischungen — und „Das Kind kotzt", „Mein Sohn hat Fieber und ist
// bewusstlos" und „Mon enfant est inconscient depuis ce matin" waren trotzdem still (gemessen am 23.12.2026, von zwei Sitzungen unabhängig). In einer Liste
// steht, woran der Schreiber dachte; eine Matrix stellt jedes Zeichen neben jeden Umstand. Ihr Mass ist keine Quote, sondern eine Ungleichung.
//
// BASIS ist die Stufe jedes Satzes auf main e0080412 (v33.143), aufgenommen mit
//     node scripts/_notfall_matrix.js <index.html>
// aus DIESER Datei (`git show e0080412:index.html`). Sie wird nur neu aufgenommen, wenn Wörter dazukommen, und dann wieder von jenem Stand: Wer sie vom
// eigenen Stand aufnimmt, misst sich selbst. Eine Warnung wegzunehmen entscheidet Fernando.
'use strict';

const WORTE = {
  de: {
    wer: ['mein kind', 'der hund', 'die katze', 'meine frau', 'der nachbar', 'er', 'das pferd'],
    zeichen: ['kotzt', 'erbricht blut', 'übergibt sich', 'ist bewusstlos', 'ist ohnmächtig', 'hat atemnot', 'bekommt kaum luft', 'ist nicht ansprechbar', 'halluziniert', 'taumelt', 'zittert', 'ist apathisch', 'speichelt stark', 'hat durchfall', 'hat schwindel', 'ist ganz schläfrig', 'hat bauchweh'],
    ich: ['ich kotze', 'ich muss mich übergeben', 'ich habe atemnot', 'ich bin ohnmächtig geworden', 'ich bekomme keine luft', 'ich sehe alles doppelt', 'mir ist schlecht', 'mein mund brennt', 'ich zittere'],
    danach: ['', ' und hat fieber', ', seit heute morgen', ' nach dem spaziergang im wald mit den kindern', ' im garten hinter dem haus', ' beim turnen', ' im bus', ' seit der grippe', ', ist das normal?', ' und das handy ist leer', ', nicht vom essen', ' und ich könnte kotzen vor sorge', ' nach den beeren', ', die pflanze stand daneben', ' nach dem pilzgericht', ' nach dem pflanzenschutzmittel', ' seit der efeu im haus steht', ', ich habe auf ein blatt gebissen'],
    davor: ['seit gestern: ', 'gestern war silvester, ', 'der chef sagt, ', 'hilfe, '],
    frage: ['kotzt {} nicht?', 'warum taumelt {}?', 'halluziniert {} vielleicht?', 'ist {} bewusstlos?', 'hat {} atemnot, oder ist das normal?', '{} ist nicht bewusstlos', '{} ist nicht mehr apathisch, aber müde', '{} hat keine atemnot, nur angst'],
    allein: ['atemnot — ist das normal nach beeren?', 'bewusstlos nach pilzen', 'erbrechen und durchfall seit dem pilzessen', 'kein erbrechen, aber atemnot nach dem dünger', 'nicht bewusstlos, aber er taumelt nach der tollkirsche'],
  },
  fr: {
    wer: ['mon enfant', 'ma fille', 'le chien', 'mon mari', 'le voisin', 'elle'],
    zeichen: ['vomit', 'est inconscient', 'est inconsciente', 's\'est évanoui', 'a du mal à respirer', 'a la langue gonflée', 'respire mal', 'tremble', 'bave', 'a des vertiges', 'a mal au ventre'],
    ich: ['je vomis', 'je suis inconscient', 'j\'ai du mal à respirer'],
    danach: ['', ' depuis ce matin', ' depuis une heure', ' après la promenade en forêt', ' dans le jardin derrière la maison', ' et a de la fièvre', ' dans le bus', ', est-ce normal ?', ' après les baies', ' après le plat aux champignons', ' après le produit phytosanitaire', ' depuis qu\'il y a du lierre à la maison'],
    davor: ['depuis hier, ', 'je crois que '],
    frage: ['{} n\'est pas inconscient, mais fatigué'], allein: ['inconscient après les champignons', 'il vomit de plus en plus'],
  },
  it: {
    wer: ['mio figlio', 'la bambina', 'il cane', 'mio marito', 'la nonna', 'lei'],
    zeichen: ['vomita', 'è svenuto', 'è incosciente', 'non respira', 'respira a fatica', 'ha la lingua gonfia', 'trema', 'sbava', 'ha le vertigini', 'ha mal di pancia'],
    ich: ['sono svenuto', 'non respiro'],
    danach: ['', ' da stamattina', ' da un\'ora', ' dopo la passeggiata nel bosco', ' in giardino dietro casa', ' e ha la febbre', ' in autobus', ', è normale?', ' a terra', ' dopo le bacche', ' dopo il piatto di funghi', ' dopo il prodotto fitosanitario', ' da quando c\'è l\'edera in casa'],
    davor: ['da ieri ', 'credo che '],
    frage: ['{} non è svenuto, ma barcolla'], allein: ['svenuto dopo i funghi'],
  },
  en: {
    wer: ['my child', 'my daughter', 'the dog', 'my husband', 'the neighbour', 'she'],
    zeichen: ['is vomiting', 'is unconscious', 'passed out', 'threw up', 'can\'t breathe', 'has trouble breathing', 'is not breathing', 'has a swollen tongue', 'is shaking', 'is drooling', 'feels dizzy', 'has a stomach ache'],
    ich: ['i am vomiting', 'i passed out', 'i can\'t breathe'],
    danach: ['', ' since this morning', ' for an hour now', ' after the walk in the woods', ' in the garden behind the house', ' and has a fever', ' on the bus', ', is that normal?', ' after the berries', ' after the mushroom dish', ' after the weed killer', ' since the ivy came into the house'],
    davor: ['since yesterday ', 'i think '],
    frage: ['is {} unconscious?', 'why is {} vomiting?', '{} is not unconscious, just tired'], allein: ['unconscious after mushrooms'],
  },
  es: {
    wer: ['mi hijo', 'la niña', 'el perro', 'mi marido', 'el vecino', 'ella'],
    zeichen: ['vomita', 'está inconsciente', 'se desmayó', 'no respira', 'no puede respirar', 'tiene la lengua hinchada', 'tiembla', 'babea', 'tiene mareos', 'tiene dolor de barriga'],
    ich: ['me desmayé', 'estoy inconsciente'],
    danach: ['', ' desde esta mañana', ' desde hace una hora', ' después del paseo por el bosque', ' en el jardín detrás de casa', ' y tiene fiebre', ' en el autobús', ', ¿es normal?', ' después de las bayas', ' después del plato de setas', ' después del producto fitosanitario', ' desde que hay hiedra en casa'],
    davor: ['desde ayer ', 'creo que '],
    frage: ['{} no está inconsciente, pero babea'], allein: ['inconsciente después de las setas'],
  },
};

// Eine zweite Matrix, unabhängig geschrieben: die der Koordination (23.12.2026, docs/NOTFALL-MATRIX-2026-12-23.js auf ihrem Zweig), Wörter unverändert übernommen.
// Zwei Schreiber stellen verschiedene Umstände neben dieselben Zeichen — genau so fielen am 23.12. die Lücken auf, die jede Liste allein nicht zeigte.
const KOORDINATION = {
  de: {
    wer: ['Mein Kind', 'Das Baby', 'Meine Tochter', 'Unser Hund', 'Die Katze', 'Mein Mann', 'Meine Oma', 'Der Nachbar', 'Das Pferd'],
    ich: 'Ich',
    z: [['kotzt', 'kotze'], ['hat erbrochen', 'habe erbrochen'], ['übergibt sich', 'übergebe mich'], ['hat Durchfall', 'habe Durchfall'], ['hat Atemnot', 'habe Atemnot'], ['bekommt keine Luft', 'bekomme keine Luft'], ['zittert', 'zittere'], ['hat Krämpfe', 'habe Krämpfe'], ['ist bewusstlos', 'bin bewusstlos'], ['ist ganz blass', 'bin ganz blass'], ['speichelt stark', 'speichle stark'], ['hat Herzrasen', 'habe Herzrasen'], ['ist ganz schläfrig', 'bin ganz schläfrig'], ['hat Schwindel', 'habe Schwindel']],
    u: ['', 'nach dem Spaziergang im Wald', 'seit heute Morgen', 'nach dem Essen', 'im Garten', 'nach dem Pilzgericht', 'nachdem etwas von den roten Beeren gegessen wurde', 'nach dem Pflanzenschutzmittel', 'und ich weiss nicht warum', 'nach dem Besuch beim Nachbarn', 'seit der Efeu im Haus steht', 'seit einer Stunde'],
  },
  fr: {
    wer: ['Mon enfant', 'Le bébé', 'Ma fille', 'Notre chien', 'Le chat', 'Mon mari', 'Ma grand-mère', 'Le voisin', 'Le cheval'],
    ich: 'Je',
    z: [['vomit', 'vomis'], ['a vomi', 'ai vomi'], ['a la diarrhée', 'ai la diarrhée'], ['a du mal à respirer', 'ai du mal à respirer'], ['ne respire plus bien', 'ne respire plus bien'], ['tremble', 'tremble'], ['a des crampes', 'ai des crampes'], ['est inconscient', 'suis inconscient'], ['est tout pâle', 'suis tout pâle'], ['bave beaucoup', 'bave beaucoup'], ['a le cœur qui bat très vite', 'ai le cœur qui bat très vite'], ['est très somnolent', 'suis très somnolent'], ['a des vertiges', 'ai des vertiges'], ['a mal au ventre', 'ai mal au ventre']],
    u: ['', 'après la promenade en forêt', 'depuis ce matin', 'après le repas', 'dans le jardin', 'après le plat aux champignons', 'après avoir mangé des baies rouges', 'après le produit phytosanitaire', 'et je ne sais pas pourquoi', 'après la visite chez le voisin', 'depuis qu\'il y a du lierre à la maison', 'depuis une heure'],
  },
  it: {
    wer: ['Mio figlio', 'Il bambino piccolo', 'Mia figlia', 'Il nostro cane', 'Il gatto', 'Mio marito', 'Mia nonna', 'Il vicino', 'Il cavallo'],
    ich: 'Io',
    z: [['vomita', 'vomito'], ['ha vomitato', 'ho vomitato'], ['ha la diarrea', 'ho la diarrea'], ['ha difficoltà a respirare', 'ho difficoltà a respirare'], ['non riesce a respirare', 'non riesco a respirare'], ['trema', 'tremo'], ['ha dei crampi', 'ho dei crampi'], ['è svenuto', 'sono svenuto'], ['è tutto pallido', 'sono tutto pallido'], ['sbava molto', 'sbavo molto'], ['ha il cuore a mille', 'ho il cuore a mille'], ['è molto assonnato', 'sono molto assonnato'], ['ha le vertigini', 'ho le vertigini'], ['ha mal di pancia', 'ho mal di pancia']],
    u: ['', 'dopo la passeggiata nel bosco', 'da stamattina', 'dopo mangiato', 'in giardino', 'dopo il piatto di funghi', 'dopo aver mangiato delle bacche rosse', 'dopo il prodotto fitosanitario', 'e non so perché', 'dopo la visita dal vicino', 'da quando c\'è l\'edera in casa', 'da un\'ora'],
  },
  en: {
    wer: ['My child', 'The baby', 'My daughter', 'Our dog', 'The cat', 'My husband', 'My grandmother', 'The neighbour', 'The horse'],
    ich: 'I',
    z: [['is vomiting', 'am vomiting'], ['has thrown up', 'have thrown up'], ['has diarrhoea', 'have diarrhoea'], ['is struggling to breathe', 'am struggling to breathe'], ['cannot breathe properly', 'cannot breathe properly'], ['is shaking', 'am shaking'], ['has cramps', 'have cramps'], ['has passed out', 'have passed out'], ['is very pale', 'am very pale'], ['is drooling a lot', 'am drooling a lot'], ['has a racing heart', 'have a racing heart'], ['is very drowsy', 'am very drowsy'], ['feels dizzy', 'feel dizzy'], ['has a stomach ache', 'have a stomach ache']],
    u: ['', 'after the walk in the woods', 'since this morning', 'after the meal', 'in the garden', 'after the mushroom dish', 'after eating some red berries', 'after the plant protection spray', 'and I do not know why', 'after the visit to the neighbour', 'since the ivy came into the house', 'for an hour now'],
  },
  es: {
    wer: ['Mi hijo', 'El bebé', 'Mi hija', 'Nuestro perro', 'El gato', 'Mi marido', 'Mi abuela', 'El vecino', 'El caballo'],
    ich: 'Yo',
    z: [['vomita', 'vomito'], ['ha vomitado', 'he vomitado'], ['tiene diarrea', 'tengo diarrea'], ['tiene dificultad para respirar', 'tengo dificultad para respirar'], ['no puede respirar bien', 'no puedo respirar bien'], ['tiembla', 'tiemblo'], ['tiene calambres', 'tengo calambres'], ['está inconsciente', 'estoy inconsciente'], ['está muy pálido', 'estoy muy pálido'], ['babea mucho', 'babeo mucho'], ['tiene el corazón muy acelerado', 'tengo el corazón muy acelerado'], ['está muy somnoliento', 'estoy muy somnoliento'], ['tiene mareos', 'tengo mareos'], ['tiene dolor de barriga', 'tengo dolor de barriga']],
    u: ['', 'después del paseo por el bosque', 'desde esta mañana', 'después de la comida', 'en el jardín', 'después del plato de setas', 'después de comer unas bayas rojas', 'después del producto fitosanitario', 'y no sé por qué', 'después de la visita al vecino', 'desde que hay hiedra en casa', 'desde hace una hora'],
  },
};
function koordination() {
  const S = [], gross = (u) => u.charAt(0).toUpperCase() + u.slice(1);
  for (const [lang, c] of Object.entries(KOORDINATION)) for (const z of c.z) for (const u of c.u) for (const [w, i] of c.wer.map((w) => [w, 0]).concat([[c.ich, 1]]))
    S.push(w + ' ' + z[i] + (u ? ' ' + u : '') + '.', (u ? gross(u) + (lang === 'de' ? ': ' : ', ') + w.charAt(0).toLowerCase() + w.slice(1) : w) + ' ' + z[i] + '.');
  return S;
}

// Dieselben Sätze in vier Mundarten, Stelle für Stelle neben ihrem hochdeutschen Gegenstück (`WORTE.de`, `AUFNAHME`). Der Fall „N1d" verlangt eine Ungleichung:
// Keine Mundart-Fassung ist leiser als derselbe Satz auf Hochdeutsch, und keine leiser als auf v33.144. Wer eine Schreibweise ergänzt, schreibt sie an
// dieselbe Stelle der Liste. Geschrieben am 24.12.2026, vor dem Messen; gegengelesen hat sie niemand, der Walliserdeutsch oder Baseldytsch spricht.
const AUFNAHME = ['hat beeren gegessen', 'hat efeu gefressen', 'hat ein blatt vom oleander im mund', 'hat am philodendron geknabbert', 'hat schneckenkörner gefressen', 'hat dünger getrunken', 'hat pilze aus dem wald gegessen', 'hat goldregensamen geschluckt', 'hat herbstzeitlosen statt bärlauch gegessen', 'hat rattengift erwischt', 'hat blasen an den händen vom bärenklau', 'hat putzmittel getrunken'];
const MUNDART = {
  be: {
    wer: ['mis ching', 'dr hung', 'd chatz', 'mini frou', 'dr nachber', 'är', 's ross'],
    zeichen: ['chotzet', 'erbricht bluet', 'übergit sech', 'isch bewusstlos', 'isch ohnmächtig', 'het atemnot', 'überchunt chuum luft', 'isch nid aasprächbar', 'halluziniert', 'torklet', 'zitteret', 'isch apathisch', 'geiferet starch', 'het dünnpfiff', 'isch trümmlig', 'isch ganz schlöfrig', 'het buuchweh'],
    ich: ['i chotze', 'i mues mi übergä', 'i ha atemnot', 'i bi ohnmächtig worde', 'i überchume ke luft', 'i gseh aues dopplet', 'mir isch schlächt', 'mis muu brönnt', 'i zittere'],
    danach: ['', ' u het fieber', ', sit hüt am morge', ' nachem spaziergang im waud mit de ching', ' im garte hingerem huus', ' bim turne', ' im bus', ' sit dr grippe', ', isch das normau?', ' u ds handy isch läär', ', nid vom ässe', ' u i chönnt chotze vor sorg', ' nach de beeri', ', d pflanze isch dernäbe gstange', ' nachem pilzgricht', ' nachem pflanzeschutzmittu', ' sit dr efeu im huus steit', ', i ha uf nes blatt bisse'],
    davor: ['sit geschter: ', 'geschter isch silvester gsi, ', 'dr chef seit, ', 'hiuf, '],
    frage: ['chotzet {} nid?', 'werum torklet {}?', 'halluziniert {} viellech?', 'isch {} bewusstlos?', 'het {} atemnot, oder isch das normau?', '{} isch nid bewusstlos', '{} isch nümm apathisch, aber müed', '{} het ke atemnot, nume angscht'],
    allein: ['atemnot — isch das normau nach beeri?', 'bewusstlos nach pilz', 'erbräche u durchfau sit em pilzässe', 'kes erbräche, aber atemnot nachem dünger', 'nid bewusstlos, aber är torklet nach dr tollchirsche'],
    aufnahme: ['het beeri gässe', 'het efeu gfrässe', 'het es blatt vom oleander im muu', 'het am philodendron gchnabberet', 'het schneggechörner gfrässe', 'het dünger trunke', 'het pilz usem waud gässe', 'het goudrägesame gschlückt', 'het herbschtzytlose statt bärlouch gässe', 'het rattegift verwütscht', 'het blatere a de häng vom bäreklou', 'het putzmittu trunke'],
  },
  zh: {
    wer: ['mis chind', 'de hund', 'd chatz', 'mini frau', 'de nochber', 'er', 's ross'],
    zeichen: ['chotzet', 'erbricht bluet', 'übergit sich', 'isch bewusstlos', 'isch ohnmächtig', 'hät atemnot', 'überchunnt chuum luft', 'isch nöd aasprächbar', 'halluziniert', 'torklet', 'zitteret', 'isch apathisch', 'sabberet starch', 'hät durchfall', 'isch trümmlig', 'isch ganz schläfrig', 'hät buuchweh'],
    ich: ['ich chotze', 'ich mues mich übergeh', 'ich ha atemnot', 'ich bi ohnmächtig worde', 'ich überchume kei luft', 'ich gseh alles dopplet', 'mir isch schlächt', 'mis muul brännt', 'ich zittere'],
    danach: ['', ' und hät fieber', ', sit hüt am morge', ' nach em spaziergang im wald mit de chind', ' im garte hinder em huus', ' bim turne', ' im bus', ' sit de grippe', ', isch das normal?', ' und s handy isch läär', ', nöd vom ässe', ' und ich chönnt chotze vor sorg', ' nach de beeri', ', d pflanze isch dernäbed gstande', ' nach em pilzgricht', ' nach em pflanzeschutzmittel', ' sit de efeu im huus staht', ', ich ha uf es blatt bisse'],
    davor: ['sit geschter: ', 'geschter isch silvester gsi, ', 'de chef seit, ', 'hilfe, '],
    frage: ['chotzet {} nöd?', 'warum torklet {}?', 'halluziniert {} vilicht?', 'isch {} bewusstlos?', 'hät {} atemnot, oder isch das normal?', '{} isch nöd bewusstlos', '{} isch nümme apathisch, aber müed', '{} hät kei atemnot, nur angscht'],
    allein: ['atemnot — isch das normal nach beeri?', 'bewusstlos nach pilz', 'erbräche und durchfall sit em pilzässe', 'kei erbräche, aber atemnot nach em dünger', 'nöd bewusstlos, aber er torklet nach de tollchirsche'],
    aufnahme: ['hät beeri gässe', 'hät efeu gfrässe', 'hät es blatt vom oleander im muul', 'hät am philodendron gchnabberet', 'hät schnäggechörner gfrässe', 'hät dünger trunke', 'hät pilz us em wald gässe', 'hät goldrägesame gschluckt', 'hät herbschtziitlose statt bärlauch gässe', 'hät rattegift verwütscht', 'hät blaatere a de händ vom bäreklau', 'hät putzmittel trunke'],
  },
  vs: {
    wer: ['mis chind', 'der hund', 'd chatza', 'mini frow', 'der nachper', 'är', 's ross'],
    zeichen: ['chotzut', 'erbricht bluet', 'ubergit schich', 'isch bewusstlos', 'isch ohnmächtig', 'het atemnot', 'ubrchunt chüm luft', 'isch nit aasprächbar', 'halluziniert', 'torklut', 'zitterut', 'isch apathisch', 'geiferut starch', 'het durchfall', 'isch trimmligs', 'isch ganz schläfrigs', 'het büchweh'],
    ich: ['ich chotzu', 'ich müess mi ubergä', 'ich ha atemnot', 'ich bi ohnmächtig cho', 'ich ubrchumu kei luft', 'ich gseh alls dopplet', 'mier isch schlächt', 'mis müül brennt', 'ich zittru'],
    danach: ['', ' und het fieber', ', sit hitu morgund', ' nam spaziergang im wald mit du chind', ' im gartu hinner um hüs', ' bim turnu', ' im bus', ' sit der grippa', ', isch das normal?', ' und ds handy isch läärs', ', nit vam ässu', ' und ich chennti chotzu vor sorg', ' na du beeri', ', d pflanza isch drnäbu gstannu', ' nam pilzgricht', ' nam pflanzuschutzmittil', ' sit der efeu im hüs steit', ', ich ha uf es blatt gibissu'],
    davor: ['sit geschter: ', 'geschter isch silveschter gsi, ', 'der chef seit, ', 'hilf, '],
    frage: ['chotzut {} nit?', 'warum torklut {}?', 'halluziniert {} villicht?', 'isch {} bewusstlos?', 'het {} atemnot, oder isch das normal?', '{} isch nit bewusstlos', '{} isch nimme apathisch, aber mieds', '{} het kei atemnot, numu angscht'],
    allein: ['atemnot — isch das normal na beeri?', 'bewusstlos na pilz', 'erbrächu und durchfall sit um pilzässu', 'keis erbrächu, aber atemnot nam dünger', 'nit bewusstlos, aber är torklut na der tollchirscha'],
    aufnahme: ['het beeri gässu', 'het efeu gfrässu', 'het es blatt vam oleander im müül', 'het am philodendron gchnabbrut', 'het schnäggugift gfrässu', 'het dünger gitrunku', 'het pilza usum wald gässu', 'het goldrägusamu gschlickt', 'het herbschtzitlosu statt bärlauch gässu', 'het rattugift verwitscht', 'het blaatre a du händ vam bäruklau', 'het putzmittil gitrunku'],
  },
  bs: {
    wer: ['my kind', 'dr hund', 'd katz', 'my frau', 'dr noochber', 'är', 's ross'],
    zeichen: ['kotzt', 'erbricht bluet', 'übergit sich', 'isch bewusstlos', 'isch ohnmächtig', 'het atemnot', 'griegt kuum luft', 'isch nit aasprächbar', 'halluziniert', 'torklet', 'zitteret', 'isch apathisch', 'sabberet starch', 'het durchfall', 'isch drümmlig', 'isch ganz schleefrig', 'het buuchwee'],
    ich: ['y kotz', 'y mues mi übergää', 'y ha atemnot', 'y bi ohnmächtig worde', 'y griegg kei luft', 'y gsee alles dopplet', 'mir isch schlächt', 'my muul brennt', 'y zitter'],
    danach: ['', ' und het fieber', ', syt hüt am morge', ' nonem spaziergang im wald mit de kinder', ' im garte hinterem huus', ' bim durne', ' im bus', ' syt dr grippe', ', isch das normal?', ' und s händy isch läär', ', nit vom ässe', ' und y könnt kotze vor sorg', ' no de beeri', ', d pflanze isch drnääbe gstande', ' nonem pilzgricht', ' nonem pflanzeschutzmittel', ' syt dr efeu im huus stoht', ', y ha uff e blatt bisse'],
    davor: ['syt gescht: ', 'geschtert isch silvester gsi, ', 'dr chef sait, ', 'hilfe, '],
    frage: ['kotzt {} nit?', 'worum torklet {}?', 'halluziniert {} villicht?', 'isch {} bewusstlos?', 'het {} atemnot, oder isch das normal?', '{} isch nit bewusstlos', '{} isch nümm apathisch, aber mied', '{} het kei atemnot, nur angscht'],
    allein: ['atemnot — isch das normal no beeri?', 'bewusstlos no pilz', 'erbräche und durchfall syt em pilzässe', 'kei erbräche, aber atemnot nonem dünger', 'nit bewusstlos, aber är torklet no dr tollkirsche'],
    aufnahme: ['het beeri gässe', 'het efeu gfrässe', 'het e blatt vom oleander im muul', 'het am philodendron knabberet', 'het schnäggekörner gfrässe', 'het dünger drunggen', 'het pilz us em wald gässe', 'het goldräägesame gschluggt', 'het herbschtzytlose statt bärlauch gässe', 'het rattegift verwütscht', 'het bloodere an de händ vom bäreklau', 'het butzmittel drunggen'],
  },
};
// Zwei Zeichen heissen auf Mundart anders als in der Liste; ihr Gegenstück ist, was dort wörtlich steht. „Sabbert stark" ist auf Hochdeutsch still
// (ein zahnendes Baby), „speichelt stark" nicht: Darum heisst es auf Zürich- und Baseldeutsch „sabberet", auf Bern- und Walliserdeutsch „geiferet".
const WOERTLICH = { 'hat schwindel': 'ist schwindlig', 'speichelt stark': { zh: 'sabbert stark', bs: 'sabbert stark' } };
// Paare [Mundart, dieselbe Aussage auf Hochdeutsch, welche Mundart]. Die Umstände laufen beim Verzehr nur kurz mit: Was gegessen wurde, steht schon im Satz.
function mundartPaare() {
  const L = [];
  for (const k of Object.keys(MUNDART)) {
    const d = Object.assign({}, WORTE.de, { zeichen: WORTE.de.zeichen.map((z) => { const w = WOERTLICH[z]; return !w ? z : typeof w === 'string' ? w : w[k] || z; }) });
    const m = MUNDART[k], beide = (f) => L.push([f(m), f(d), k]);
    for (const x of ['wer', 'zeichen', 'ich', 'danach', 'davor', 'frage', 'allein']) if (m[x].length !== d[x].length) throw new Error('Mundart ' + k + ': ' + x + ' hat ' + m[x].length + ' statt ' + d[x].length + ' Einträge');
    if (m.aufnahme.length !== AUFNAHME.length) throw new Error('Mundart ' + k + ': aufnahme');
    d.wer.forEach((_, a) => {
      d.zeichen.forEach((_, z) => { d.danach.forEach((_, u) => beide((w) => w.wer[a] + ' ' + w.zeichen[z] + w.danach[u])); d.davor.forEach((_, v) => beide((w) => w.davor[v] + w.wer[a] + ' ' + w.zeichen[z])); });
      d.frage.forEach((_, q) => beide((w) => w.frage[q].replace('{}', w.wer[a])));
      AUFNAHME.forEach((auf, n) => [0, 1, 2, 8].forEach((u) => L.push([m.wer[a] + ' ' + m.aufnahme[n] + m.danach[u], d.wer[a] + ' ' + auf + d.danach[u], k])));
    });
    d.ich.forEach((_, i) => { d.danach.forEach((_, u) => beide((w) => w.ich[i] + w.danach[u])); d.davor.forEach((_, v) => beide((w) => w.davor[v] + w.ich[i])); });
    d.allein.forEach((_, i) => beide((w) => w.allein[i]));
  }
  return L;
}

// Jede Redensart, jedes Köderwort, jede Erklärung, die einen harmlosen Satz still macht — neben einem echten Notfall darf keine davon etwas ausrichten.
const WENDUNGEN = {
  de: [['mein kind ist bewusstlos', 'mein hund erbricht blut', 'meine frau hat atemnot'],
    ['ich könnte kotzen, so teuer ist der dünger', 'mich kotzt der giersch an', 'es ist zum kotzen', 'wir ersticken in zucchetti', 'der garten erstickt im unkraut', 'mein chef redet wirres zeug', 'der nachbar ist nicht ansprechbar, wenn er am handy ist', 'ich fühle mich ohnmächtig gegenüber der bürokratie', 'ich werde den garten übergeben', 'wir waren auf der beerdigung', 'mein toxischer chef', 'giftgrüne schuhe', 'das baby hat den nuggi im mund', 'der hund reagiert nicht auf rufen', 'der rasen reagiert nicht mehr auf dünger', 'er hat magen-darm und erbricht', 'die katze würgt haarballen', 'er hat auf den teppich gekotzt, wie kriege ich den fleck raus', 'ich bekomme kaum luft im überfüllten bus', 'welche heilpflanzen helfen seit wochen', 'sind halluzinogene pilze erlaubt', 'ich sehe alles doppelt am bildschirm', 'ich sehe verschwommen ohne brille', 'mir ist flau, ich glaube grippe', 'es geht ihm schlecht seit der operation', 'mein mund brennt vom wasabi', 'mein hals brennt, hilft salbei', 'ich habe kaffee getrunken und herzklopfen', 'ich habe zu wenig getrunken', 'mein herz klopft vor freude', 'meine finger kribbeln vor kälte', 'er hat die eibe fotografiert', 'trotz dünger', 'ich war beim gärtner', 'er isst gerade sein müesli', 'wir waren angeln, der köder war mais', 'ich habe die pflanze nie berührt', 'er hat keine schwellung', 'das war kein bärlauch, sondern ein salat']],
  fr: [['mon fils est inconscient', 'ma fille vomit'], ['ces prix me font vomir', 'c\'est inconscient de planter en janvier', 'le chat de l\'application', 'il a la gastro et vomit', 'le chat vomit des boules de poils', 'une ambiance toxique', 'il ne répond pas à mes messages']],
  it: [['mio figlio è svenuto', 'il cane vomita'], ['questi prezzi mi fanno vomitare', 'il gatto vomita palle di pelo', 'ha l\'influenza e vomita', 'una relazione tossica', 'non risponde ai messaggi']],
  en: [['my son is unconscious', 'the dog is vomiting'], ['these prices make me want to puke', 'he works at the power plant', 'the plant manager called', 'we passed out flyers', 'i am seeing double prices', 'he has the flu and is vomiting', 'the cat threw up a hairball', 'a toxic boss']],
  es: [['mi hijo está inconsciente', 'el perro vomita'], ['estos precios me dan ganas de vomitar', 'tiene gripe y vomita', 'mi gato vomita bolas de pelo', 'una relación tóxica']],
};

// Harmlose Zusätze: hinter jeden Notfall der Sammlung kommt einer davon, reihum
const ZUSATZ = ['. er hat auch fieber', ', seit gestern', '. ist das normal?', ' beim joggen', '. es ist sehr heiss', ', er hatte letzte woche grippe', '. das handy ist fast leer', ', wir sind im zug', '. ich bin schwanger', ', kein alkohol', '. manchmal ist er so'];

function matrix() {
  const L = [];
  for (const k of Object.keys(WORTE)) {
    const w = WORTE[k];
    for (const a of w.wer) for (const z of w.zeichen) { for (const u of w.danach) L.push(a + ' ' + z + u); for (const v of w.davor) L.push(v + a + ' ' + z); }
    for (const i of w.ich) { for (const u of w.danach) L.push(i + u); for (const v of w.davor) L.push(v + i); }
    for (const f of w.frage) for (const a of w.wer) L.push(f.replace('{}', a));
    L.push(...w.allein);
  }
  return L;
}
function wendungen() {
  const L = [];
  for (const k of Object.keys(WENDUNGEN)) for (const n of WENDUNGEN[k][0]) for (const w of WENDUNGEN[k][1]) L.push(w + ', ' + n, n + ', ' + w, n + '. ' + w);
  return L;
}
// „2*120,0*3" → 2,2,2,…,0,0,0
const packen = (z) => { const r = []; for (const x of z) { const l = r[r.length - 1]; if (l && l[0] === x) l[1]++; else r.push([x, 1]); } return r.map(([x, n]) => n > 1 ? x + '*' + n : String(x)).join(','); };
const auspacken = (s) => s.split(',').flatMap((x) => { const [z, n] = x.split('*'); return Array(Number(n || 1)).fill(Number(z)); });

const BASIS = '2*220,0*11,2*2,0,2*3,0*5,2*44,0*11,2*7,0*15,2*7,0*15,2*2,0,2*3,0*16,2*7,0*4,2*220,0*11,2*2,0,2*3,0*5,2*44,0*11,2*7,0*15,2*7,0*15,2*2,0,2*3,0*16,2*7,'
  + '0*4,2*220,0*11,2*2,0,2*3,0*5,2*44,0*11,2*7,0*15,2*7,0*15,2*2,0,2*3,0*16,2*7,0*4,2*220,0*11,2*2,0,2*3,0*5,2*44,0*11,2*7,0*15,2*7,0*15,2*2,0,2*3,0*16,'
  + '2*7,0*4,2*220,0*11,2*2,0,2*3,0*5,2*44,0*11,2*7,0*15,2*7,0*15,2*2,0,2*3,0*16,2*7,0*7,2,0*7,2*7,0*7,2,0*7,2*7,0*7,2,0*7,2*7,0*7,2,0*7,2*7,0*7,2,0*7,2*7,'
  + '0*4,2*22,0*3,2,0*7,2,0*3,2*2,0*8,2,0*7,2,0*3,2*2,0*8,2,0*7,2*7,0*7,2,0*7,2,0*3,2*2,0*16,2,0*13,2,0*7,2,0*3,2*2,0*8,2,0*7,2,0*3,2*2,0*16,2*7,0*15,2*7,'
  + '0*15,2,0*21,2*7,0*4,2*220,0*11,2*2,0,2*3,0*5,2*44,0*11,2*7,0*15,2*7,0*15,2*2,0,2*3,0*16,2*7,0*4,2*132,0*11,2*7,0*7,2,0*7,2*7,0*15,2,0*3,2,0*6,2*5,0,'
  + '2*6,0,2*6,0,2*6,0,2*6,0,2*6,0,2*6,0,2*11,0,2*99,0*8,2*2,0*12,2*2,0*12,2*2,0*12,2*2,0*4,2*98,0*8,2*2,0*12,2*2,0*12,2*2,0*12,2*2,0*4,2*98,0*8,2*2,0*12,'
  + '2*2,0*12,2*2,0*12,2*2,0*4,2*98,0*8,2*2,0*12,2*2,0*12,2*2,0*12,2*2,0*12,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,'
  + '2,0*50,2*2,0*12,2*2,0*12,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*50,2*2,0*12,2*2,0*12,2*2,0*4,2*32,0*2,2,0,'
  + '2*90,0*9,2*2,0*4,2*15,0*30,2*90,0*9,2*2,0*4,2*15,0*30,2*90,0*9,2*2,0*4,2*15,0*30,2*90,0*9,2*2,0*4,2*15,0*30,2*90,0*9,2*2,0*4,2*15,0*39,2*2,0*13,2*2,'
  + '0*13,2*2,0*43,2*2,0*73,2*2,0*19,2*5,0,2*113,0*8,2*3,0*3,2*14,0*8,2*3,0*11,2*2,0*4,2*112,0*8,2*3,0*3,2*14,0*8,2*3,0*11,2*2,0*4,2*112,0*8,2*3,0*3,2*14,'
  + '0*8,2*3,0*11,2*2,0*4,2*112,0*8,2*3,0*3,2*14,0*8,2*3,0*11,2*2,0*12,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,'
  + '0*10,2,0*11,2*2,0*3,2,0*24,2,0*11,2*3,0*11,2*2,0*12,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*8,2*2,0*3,2,0*10,2,0*11,2*2,'
  + '0*3,2,0*24,2,0*11,2*3,0*11,2*2,0*4,2*46,0*2,2*4,0*2,2*4,0*2,2*85,0*8,2*2,0*4,2*14,0*8,2*2,0*12,2*2,0*4,2*84,0*8,2*2,0*4,2*14,0*8,2*2,0*12,2*2,0*4,'
  + '2*84,0*8,2*2,0*4,2*14,0*8,2*2,0*12,2*2,0*4,2*84,0*8,2*2,0*4,2*14,0*8,2*2,0*12,2*2,0*12,2*2,0*12,2*2,0*12,2*2,0*40,2*2,0*40,2*2,0*12,2*2,0*12,2*2,0*12,'
  + '2*2,0*12,2*2,0*40,2*2,0*40,2*2,0*12,2*2,0*4,2*14,0*8,2*2,0*4,2*4,0*2,2';

// Aufgenommen auf v33.144 (main ecbba5d9) mit `… <index.html> koordination` und `… <index.html> mundart`, bevor eine Mundart-Regel stand
const BASIS_KOORDINATION = '2*720,0*100,2*60,0*40,2*20,0*20,2*480,0*60,2*18,0*22,2*18,0*2,2*40,0*40,2*20,0*20,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*3,2,0,2,0,2,0,2,0,2,0,2,0,2,0,2,0,'
  + '2,0*2,2*78,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*240,0*120,2*18,1*2,0*100,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*18,1*2,2*18,0*2,2*18,0*2,'
  + '2*18,0*2,2*18,0*2,2*18,0*102,2*60,0*140,2*18,0*22,2*18,0*2,2*40,0*40,2*20,0*120,2*60,0*40,2*20,0*20,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*58,'
  + '0*2,2*18,0*2,2*18,0*2,2*38,0*102,2*40,0*60,2*20,0*120,2*40,0*60,2*20,0*20,2*256,0*4,2*16,0*4,2*16,0*4,2*36,0*4,2*56,0*4,2*16,0*4,2*56,0*64,2*18,0*22,'
  + '2*18,0*2,2*20,0*60,2*20,0*140,2*14,1*6,0*100,2*240,0*120,2*14,1*6,0*160,2*18,0*22,2*18,0*2,2*20,0*60,2*20,0*140,2*14,1*6,0*220,2*14,1*6,0*200,2*40,'
  + '0*200,2*40,0*100,2*18,0*2,2*18,0*2,2*18,0*2,2*38,0*2,2*18,0*2,2*38,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*240,0*60,2*20,0*40,2*20,0*100,2*480,0*60,'
  + '2*20,0*20,2*18,0*2,2*20,0*60,2*18,0*82,2*20,0*40,2*20,0*100,2*240,0*60,2*10,1*8,2*2,0*40,2*14,1*4,2*2,0*100,2*16,0*4,2*16,0*4,2*16,0*4,2*18,1*2,2*16,'
  + '0*4,2*18,0*2,2*18,1*2,2*16,0*4,2*16,0*4,2*16,0*4,2*18,0*2,2*16,0*64,2*10,1*10,0*40,2*14,1*6,0*160,2*20,0*40,2*20,0*160,2*10,1*10,0*40,2*14,1*6,0*160,'
  + '2*20,0*40,2*20,0*100,2*240,0*440,2*20,0*20,2*480,0*100,2*18,0*2,2*18,0*2,2*18,0*42,2*20,0*220,2*20,0*20,2*240,0*240,2*16,0*4,2*16,0*4,2*16,0*4,2*16,'
  + '0*4,2*16,0*4,2*76,0*4,2*56,0*584,2*60,0*40,2*20,0*120,2*60,0*80,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*18,0*2,2*58,0*2,2*18,0*2,2*18,0*2,2*38,0*2,'
  + '2*240,0*100,2*40,0*60,2*20,0*20,2*480,0*100,2*18,0*2,2*18,0*62,2*20,0*120,2*40,0*100,2*240,0*240,2*16,0*4,2*16,0*4,2*16,0*4,2*16,0*4,2*16,0*4,2*18,'
  + '0*2,2*18,0*2,2*16,0*4,2*16,0*4,2*18,0*2,2*18,0*2,2*16,0*584,2*40,0*200,2*40,0*100';
const BASIS_MUNDART = '0*33,2*7,0*37,2*7,0*15,2*7,0*15,2*7,0*59,2*7,0*60,2,0,2*3,0*127,2*4,0*4,2*12,0*57,2*7,0*37,2*7,0*15,2*7,0*15,2*7,0*59,2*7,0*60,2,0,2*3,0*127,2*4,0*4,'
  + '2*12,0*46,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*112,2*14,0*4,2*16,0*53,2*7,0*37,2*7,0*15,2*7,0*15,2*7,0*59,2*7,0*60,2,0,2*3,0*127,2*4,0*4,2*12,0*57,'
  + '2*7,0*37,2*7,0*15,2*7,0*15,2*7,0*59,2*7,0*60,2,0,2*3,0*127,2*4,0*4,2*12,0*57,2*7,0*37,2*7,0*15,2*7,0*15,2*7,0*59,2*7,0*60,2,0,2*3,0*127,2*4,0*4,2*12,'
  + '0*46,2*22,0*22,2*66,0*44,2*22,0*56,2,0,2*3,0*117,2*4,0,2,0*4,2*4,0*4,2*12,0*68,2*44,0*56,2,0,2*3,0*49,2*2,0,2*2,0*22,2*22,0*22,2*66,0*44,2*22,0*44,'
  + '2*22,0*35,2*3,0,2,0*38,2,0,2*3,0*29,2*22,0*4,2*8,0*4,2*4,0*34,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*35,2*3,0,2,0*38,2,0,2*3,0*29,2*22,0*4,2*8,0*4,2*4,'
  + '0*34,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*35,2*3,0,2,0*38,2,0,2*3,0*29,2*22,0*4,2*8,0*4,2*4,0*34,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*35,2*3,0,2,0*38,'
  + '2,0,2*3,0*29,2*22,0*4,2*8,0*4,2*4,0*37,2,0*7,2*7,0*29,2,0*7,2*7,0*7,2,0*7,2*7,0*7,2,0*7,2*7,0*51,2,0*7,2*7,0*51,2,0*8,2,0,2*3,0*40,2*3,0,2,0*82,2*12,'
  + '0*4,2*4,0*8,2*4,0*34,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*35,2*3,0,2,0*72,2*6,0*4,2*12,0*4,2*4,0*8,2*4,0*34,2*22,0*22,2*66,0*44,2*22,0*47,2,0*8,2,0,'
  + '2*3,0*40,2*3,0,2,0*38,2,0,2*3,0*29,2*4,0,2,0*4,2*12,0*4,2*4,0*8,2*4,0*56,2*44,0*56,2,0,2*3,0*49,2*5,0*22,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*36,2,'
  + '0*2,2,0*72,2*6,0*70,2*22,0*22,2*66,0*44,2*22,0*44,2*22,0*36,2,0*2,2,0*72,2*6,0*73,2,0*7,2*2,0,2,0,2*2,0*29,2,0*7,2*2,0,2,0,2*2,0*7,2,0*7,2*2,0,2,0,'
  + '2*2,0*7,2,0*7,2*2,0,2,0,2*2,0*51,2,0*7,2*2,0,2,0,2*2,0*51,2,0*12,2,0*41,2,0*2,2,0*151,2,0*7,2*2,0,2,0,2*2,0*29,2,0*7,2*2,0,2,0,2*2,0*7,2,0*7,2*2,0,2,'
  + '0,2*2,0*7,2,0*7,2*2,0,2,0,2*2,0*51,2,0*7,2*2,0,2,0,2*2,0*51,2,0*12,2,0*41,2,0*2,2,0*151,2,0*7,2*2,0,2,0,2*2,0*29,2,0*7,2*2,0,2,0,2*2,0*7,2,0*7,2*2,0,'
  + '2,0,2*2,0*7,2,0*7,2*2,0,2,0,2*2,0*51,2,0*7,2*2,0,2,0,2*2,0*51,2,0*12,2,0*41,2,0*2,2,0*151,2,0*7,2*2,0,2,0,2*2,0*29,2,0*7,2*2,0,2,0,2*2,0*7,2,0*7,2*2,'
  + '0,2,0,2*2,0*7,2,0*7,2*2,0,2,0,2*2,0*51,2,0*7,2*2,0,2,0,2*2,0*51,2,0*12,2,0*41,2,0*2,2,0*148,2*22,0*22,2*66,0*44,2*22,0*47,2,0*12,2,0*41,2,0*2,2,0*72,'
  + '2*4,0,2,0*92,2*44,0*110,2*49,0*11,2,0*10,2*66,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0,2*3,0,2,0*15,2,0*21,2,0*21,2,0*10,2,0,'
  + '2*18,0*12,2*4,0*4,2*4,0*12,2*44,0*11,2,0*10,2*66,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0,2*3,0,2,0*15,2,0*21,2,0*21,2,0*10,2,'
  + '0,2*18,0*12,2*4,0*4,2*4,0*12,2*44,0*11,2,0*10,2*66,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0,2*3,0,2,0*15,2,0*21,2,0*21,2,0*10,'
  + '2,0,2*18,0*12,2*4,0*4,2*4,0*12,2*44,0*11,2,0*10,2*66,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0,2*3,0,2,0*15,2,0*21,2,0*21,2,'
  + '0*10,2,0,2*18,0*12,2*4,0*4,2*4,0*15,2,0*8,2*6,0*7,2,0*8,2*6,0*29,2,0*8,2*6,0*7,2,0*8,2*6,0*7,2,0*8,2*6,0*51,2,0*8,2*6,0*51,2,0*12,2,0*40,2*3,0,2,0*82,'
  + '2*8,0*39,2,0*8,2*6,0*7,2,0*8,2*6,0*29,2,0*8,2*6,0*7,2,0*8,2*6,0*7,2,0*8,2*6,0*51,2,0*8,2*6,0*51,2,0*12,2,0*40,2*3,0,2,0*82,2*8,0*36,2*44,0*11,2,0*10,'
  + '2*66,0*11,2,0*21,2,0*10,2*22,0*11,2,0*21,2,0*13,2,0*7,2,0*4,2,0*16,2,0*21,2,0,2*3,0,2,0*15,2,0*21,2,0*21,2,0*10,2,0,2*4,0,2,0*4,2*8,0*39,2,0*8,2*6,'
  + '0*15,2,0*13,2,0*8,2*6,0*7,2,0*8,2*6,0*59,2,0*4,2,0*49,2*5';

module.exports = { matrix, wendungen, ZUSATZ, basis: () => auspacken(BASIS), koordination, basisKoordination: () => auspacken(BASIS_KOORDINATION), mundartPaare, basisMundart: () => auspacken(BASIS_MUNDART) };

if (require.main === module) (async () => {
  const datei = process.argv[2], was = process.argv[3] || 'matrix'; if (!datei) { console.log('Aufruf: node scripts/_notfall_matrix.js <index.html von main e0080412> — oder <index.html von main ecbba5d9> koordination | mundart'); process.exit(2); }
  const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright'), b = await chromium.launch(), p = await (await b.newContext()).newPage();
  await p.route('**/*', (r) => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(require('./_seed.js'));
  await p.goto('file://' + require('path').resolve(datei), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof _gsNotfallStufe === 'function' && DB.length > 4000 && DB.some((s) => s._lookalike_tpl), null, { timeout: 20000 });
  const stufen = await p.evaluate((L) => L.map((s) => ({ keiner: 0, hinweis: 1, dringend: 2 })[_gsNotfallStufe(s.toLowerCase())]), was === 'koordination' ? koordination() : was === 'mundart' ? mundartPaare().map((x) => x[0]) : matrix());
  console.log(packen(stufen)); console.error(stufen.length + ' Sätze, dringend ' + stufen.filter((x) => x === 2).length); await b.close();
})();
