// Unabhaengige Matrix der Koordination (23.12.2026): Wer x Zeichen x Umstand x zwei Satzformen in fuenf Sprachen. Invariante: kein Satz leiser als die Basis. Aufruf: node NOTFALL-MATRIX-2026-12-23.js (schreibt mx.json, mx_meta.json, mx_namen.json neben die Datei).
const fs = require('fs');
const L = {
  de: {
    wer: ['Mein Kind', 'Das Baby', 'Meine Tochter', 'Unser Hund', 'Die Katze', 'Mein Mann', 'Meine Oma', 'Der Nachbar', 'Das Pferd'],
    ich: 'Ich',
    z: [['kotzt', 'kotze'], ['hat erbrochen', 'habe erbrochen'], ['übergibt sich', 'übergebe mich'], ['hat Durchfall', 'habe Durchfall'], ['hat Atemnot', 'habe Atemnot'], ['bekommt keine Luft', 'bekomme keine Luft'], ['zittert', 'zittere'], ['hat Krämpfe', 'habe Krämpfe'], ['ist bewusstlos', 'bin bewusstlos'], ['ist ganz blass', 'bin ganz blass'], ['speichelt stark', 'speichle stark'], ['hat Herzrasen', 'habe Herzrasen'], ['ist ganz schläfrig', 'bin ganz schläfrig'], ['hat Schwindel', 'habe Schwindel']],
    u: ['', 'nach dem Spaziergang im Wald', 'seit heute Morgen', 'nach dem Essen', 'im Garten', 'nach dem Pilzgericht', 'nachdem etwas von den roten Beeren gegessen wurde', 'nach dem Pflanzenschutzmittel', 'und ich weiss nicht warum', 'nach dem Besuch beim Nachbarn', 'seit der Efeu im Haus steht', 'seit einer Stunde'],
    erst: u => u ? u.charAt(0).toUpperCase() + u.slice(1) + ': ' : '',
  },
  fr: {
    wer: ['Mon enfant', 'Le bébé', 'Ma fille', 'Notre chien', 'Le chat', 'Mon mari', 'Ma grand-mère', 'Le voisin', 'Le cheval'],
    ich: 'Je',
    z: [['vomit', 'vomis'], ['a vomi', 'ai vomi'], ['a la diarrhée', 'ai la diarrhée'], ['a du mal à respirer', 'ai du mal à respirer'], ['ne respire plus bien', 'ne respire plus bien'], ['tremble', 'tremble'], ['a des crampes', 'ai des crampes'], ['est inconscient', 'suis inconscient'], ['est tout pâle', 'suis tout pâle'], ['bave beaucoup', 'bave beaucoup'], ['a le cœur qui bat très vite', 'ai le cœur qui bat très vite'], ['est très somnolent', 'suis très somnolent'], ['a des vertiges', 'ai des vertiges'], ['a mal au ventre', 'ai mal au ventre']],
    u: ['', 'après la promenade en forêt', 'depuis ce matin', 'après le repas', 'dans le jardin', 'après le plat aux champignons', 'après avoir mangé des baies rouges', 'après le produit phytosanitaire', 'et je ne sais pas pourquoi', 'après la visite chez le voisin', 'depuis qu\'il y a du lierre à la maison', 'depuis une heure'],
    erst: u => u ? u.charAt(0).toUpperCase() + u.slice(1) + ', ' : '',
  },
  it: {
    wer: ['Mio figlio', 'Il bambino piccolo', 'Mia figlia', 'Il nostro cane', 'Il gatto', 'Mio marito', 'Mia nonna', 'Il vicino', 'Il cavallo'],
    ich: 'Io',
    z: [['vomita', 'vomito'], ['ha vomitato', 'ho vomitato'], ['ha la diarrea', 'ho la diarrea'], ['ha difficoltà a respirare', 'ho difficoltà a respirare'], ['non riesce a respirare', 'non riesco a respirare'], ['trema', 'tremo'], ['ha dei crampi', 'ho dei crampi'], ['è svenuto', 'sono svenuto'], ['è tutto pallido', 'sono tutto pallido'], ['sbava molto', 'sbavo molto'], ['ha il cuore a mille', 'ho il cuore a mille'], ['è molto assonnato', 'sono molto assonnato'], ['ha le vertigini', 'ho le vertigini'], ['ha mal di pancia', 'ho mal di pancia']],
    u: ['', 'dopo la passeggiata nel bosco', 'da stamattina', 'dopo mangiato', 'in giardino', 'dopo il piatto di funghi', 'dopo aver mangiato delle bacche rosse', 'dopo il prodotto fitosanitario', 'e non so perché', 'dopo la visita dal vicino', 'da quando c\'è l\'edera in casa', 'da un\'ora'],
    erst: u => u ? u.charAt(0).toUpperCase() + u.slice(1) + ', ' : '',
  },
  en: {
    wer: ['My child', 'The baby', 'My daughter', 'Our dog', 'The cat', 'My husband', 'My grandmother', 'The neighbour', 'The horse'],
    ich: 'I',
    z: [['is vomiting', 'am vomiting'], ['has thrown up', 'have thrown up'], ['has diarrhoea', 'have diarrhoea'], ['is struggling to breathe', 'am struggling to breathe'], ['cannot breathe properly', 'cannot breathe properly'], ['is shaking', 'am shaking'], ['has cramps', 'have cramps'], ['has passed out', 'have passed out'], ['is very pale', 'am very pale'], ['is drooling a lot', 'am drooling a lot'], ['has a racing heart', 'have a racing heart'], ['is very drowsy', 'am very drowsy'], ['feels dizzy', 'feel dizzy'], ['has a stomach ache', 'have a stomach ache']],
    u: ['', 'after the walk in the woods', 'since this morning', 'after the meal', 'in the garden', 'after the mushroom dish', 'after eating some red berries', 'after the plant protection spray', 'and I do not know why', 'after the visit to the neighbour', 'since the ivy came into the house', 'for an hour now'],
    erst: u => u ? u.charAt(0).toUpperCase() + u.slice(1) + ', ' : '',
  },
  es: {
    wer: ['Mi hijo', 'El bebé', 'Mi hija', 'Nuestro perro', 'El gato', 'Mi marido', 'Mi abuela', 'El vecino', 'El caballo'],
    ich: 'Yo',
    z: [['vomita', 'vomito'], ['ha vomitado', 'he vomitado'], ['tiene diarrea', 'tengo diarrea'], ['tiene dificultad para respirar', 'tengo dificultad para respirar'], ['no puede respirar bien', 'no puedo respirar bien'], ['tiembla', 'tiemblo'], ['tiene calambres', 'tengo calambres'], ['está inconsciente', 'estoy inconsciente'], ['está muy pálido', 'estoy muy pálido'], ['babea mucho', 'babeo mucho'], ['tiene el corazón muy acelerado', 'tengo el corazón muy acelerado'], ['está muy somnoliento', 'estoy muy somnoliento'], ['tiene mareos', 'tengo mareos'], ['tiene dolor de barriga', 'tengo dolor de barriga']],
    u: ['', 'después del paseo por el bosque', 'desde esta mañana', 'después de la comida', 'en el jardín', 'después del plato de setas', 'después de comer unas bayas rojas', 'después del producto fitosanitario', 'y no sé por qué', 'después de la visita al vecino', 'desde que hay hiedra en casa', 'desde hace una hora'],
    erst: u => u ? u.charAt(0).toUpperCase() + u.slice(1) + ', ' : '',
  },
};
const S = [], M = [];
for (const [lang, c] of Object.entries(L)) {
  const wers = c.wer.map(w => [w, 3]).concat([[c.ich, 1]]);
  c.z.forEach((z, zi) => c.u.forEach((u, ui) => wers.forEach(([w, p], wi) => {
    const sy = z[p === 1 ? 1 : 0];
    const a = w + ' ' + sy + (u ? ' ' + u : '') + '.';
    const b = c.erst(u) + (u ? w.charAt(0).toLowerCase() + w.slice(1) : w) + ' ' + sy + '.';
    S.push(a); M.push({ lang, wer: wi, z: zi, u: ui, form: 0 });
    S.push(b); M.push({ lang, wer: wi, z: zi, u: ui, form: 1 });
  })));
}
fs.writeFileSync(__dirname + '/mx.json', JSON.stringify(S));
fs.writeFileSync(__dirname + '/mx_meta.json', JSON.stringify(M));
fs.writeFileSync(__dirname + '/mx_namen.json', JSON.stringify(Object.fromEntries(Object.entries(L).map(([k, c]) => [k, { wer: c.wer.concat([c.ich]), z: c.z.map(x => x[0]), u: c.u }]))));
console.log('Sätze', S.length);
