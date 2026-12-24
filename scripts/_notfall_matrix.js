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

module.exports = { matrix, wendungen, ZUSATZ, basis: () => auspacken(BASIS) };

if (require.main === module) (async () => {
  const datei = process.argv[2]; if (!datei) { console.log('Aufruf: node scripts/_notfall_matrix.js <index.html von main e0080412>'); process.exit(2); }
  const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright'), b = await chromium.launch(), p = await (await b.newContext()).newPage();
  await p.route('**/*', (r) => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(require('./_seed.js'));
  await p.goto('file://' + require('path').resolve(datei), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof _gsNotfallStufe === 'function' && DB.length > 4000 && DB.some((s) => s._lookalike_tpl), null, { timeout: 20000 });
  const stufen = await p.evaluate((L) => L.map((s) => ({ keiner: 0, hinweis: 1, dringend: 2 })[_gsNotfallStufe(s)]), matrix());
  console.log(packen(stufen)); console.error(stufen.length + ' Sätze, dringend ' + stufen.filter((x) => x === 2).length); await b.close();
})();
