// Aufruf: node stufe.js <saetze.json> <main-Arbeitsbaum> <kopf-Arbeitsbaum> [<ausgabe.json>]
// Satzliste (Array von Zeichenketten) durch _gsNotfallStufe UND _gsNotfallNurFrage, einmal im main-Baum, einmal im Kopf-Baum.
// Ausgabe: Zusammenfassung + je "LEISER | …" (main dringend, Kopf nicht: ein verlorener Notruf?), "LAUTER | …" (neu dringend: Fehlalarm?),
// "NURFRAGE_NEU_TRUE | …". Vorher: export GS_PW=/opt/node-tools/node_modules/playwright TZ=UTC
const fs = require('fs'); const L = require('./lib.js');
const [, , datei, mainDir, kopfDir, ausgabe] = process.argv;
const saetze = JSON.parse(fs.readFileSync(datei, 'utf8'));
async function lauf(dir) {
  const { br, p, errs } = await L.start(dir);
  const res = await p.evaluate((liste) => liste.map(t => {
    const l = String(t).toLowerCase(); let a = null, b = null;
    try { a = _gsNotfallStufe(l); } catch (e) { a = 'FEHLER ' + e.message; }
    try { b = _gsNotfallNurFrage(String(t)); } catch (e) { b = 'FEHLER ' + e.message; }
    return [a, b]; }), saetze);
  await br.close(); return { res, errs };
}
(async () => {
  const m = await lauf(mainDir), k = await lauf(kopfDir);
  const out = saetze.map((t, i) => ({ t, main: m.res[i][0], kopf: k.res[i][0], nurFrageMain: m.res[i][1], nurFrageKopf: k.res[i][1] }));
  const leiser = out.filter(o => o.main === 'dringend' && o.kopf !== 'dringend');
  const lauter = out.filter(o => o.main !== 'dringend' && o.kopf === 'dringend');
  const nf = out.filter(o => o.nurFrageMain === false && o.nurFrageKopf === true);
  console.log(JSON.stringify({ anzahl: out.length, mainDringend: out.filter(o => o.main === 'dringend').length, kopfDringend: out.filter(o => o.kopf === 'dringend').length, leiser: leiser.length, lauter: lauter.length, nurFrageNeuTrue: nf.length, jsFehlerMain: m.errs.length, jsFehlerKopf: k.errs.length }));
  leiser.forEach(o => console.log('LEISER | ' + o.t)); lauter.forEach(o => console.log('LAUTER | ' + o.t)); nf.forEach(o => console.log('NURFRAGE_NEU_TRUE | ' + o.t));
  if (ausgabe) fs.writeFileSync(ausgabe, JSON.stringify({ out }, null, 1));
})();
