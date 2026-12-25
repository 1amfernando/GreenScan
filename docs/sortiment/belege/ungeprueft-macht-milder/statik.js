const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } }); const p = await ctx.newPage();
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const o = await p.evaluate(() => {
    const o = { version: GS_VERSION, db: DB.length };
    const U = DB.filter((s) => s && s._unverified);
    o.unverified = U.length;
    o.quelle_einlese = U.filter((s) => s._quelle_einlese).length;
    o.idPraefix = {}; U.forEach((s) => { const k = String(s.id).replace(/\d+$/, ''); o.idPraefix[k] = (o.idPraefix[k] || 0) + 1; });
    o.tox = {}; U.forEach((s) => { const k = String(s.tox) + '/' + typeof s.tox; o.tox[k] = (o.tox[k] || 0) + 1; });
    o.toxicFlag = U.filter((s) => s.toxic === true).length;
    o.mitWarning = U.filter((s) => String(s.warning || '').trim()).length;
    o.mitLookalike = U.filter((s) => String(s.lookalike || '').trim()).length;
    o.edibleTrue = U.filter((s) => s.edible === true).length;
    // Anzeige-Korrektur?
    o.anzeigeKorr = U.filter((s) => { try { const a = _gsArtAnzeige(s); return a && (a._korrigiert || Number(a.tox) !== Number(s.tox) || String(a.warning||'') !== String(s.warning||'')); } catch (e) { return false; } }).map((s) => { const a = _gsArtAnzeige(s); return [s.id, s.name, s.lat, s.tox, a.tox, a.warning]; });
    const z = (s) => s ? { id: s.id, name: s.name, lat: s.lat, tox: s.tox, toxic: s.toxic, edible: s.edible, unv: !!s._unverified, warning: s.warning || '', lookalike: s.lookalike || '', uses: s.uses, desc: String(s.desc || '').slice(0, 200), cat: s.cat, fam: s.fam } : null;
    o.genannt = ['FD0204', 'FD0964', 'FD0991', 'FD1076'].map((id) => z(DB.find((x) => x.id === id)));
    const re = /nicotiana|fritillaria imperialis|narcissus|arum |aconitum|digitalis|colchicum|taxus|datura|atropa|conium|ricinus|nerium|daphne|convallaria|veratrum|euphorbia|helleborus|delphinium|laburnum|brugmansia|hyoscyamus|solanum|cicuta|oenanthe|ranunculus|heracleum|dieffenbachia|rhododendron|ilex|ligustrum|lonicera|sambucus ebulus|bryonia|paris quadrifolia|actaea|cytisus|wisteria|lupinus|lantana|phytolacca|gloriosa|kalmia|buxus|hedera|thuja|juniperus sabina|chelidonium|papaver|senecio|jacobaea|symphytum|aristolochia|asarum|anemone|pulsatilla|clematis|caltha|aquilegia|consolida|adonis|corydalis|dicentra|lamprocapnos|galanthus|leucojum|hyacinthus|scilla|ornithogalum|tulipa|iris |amaryllis|hippeastrum|clivia|zantedeschia|caladium|philodendron|monstera|spathiphyllum|anthurium|alocasia|colocasia|cyclamen|primula obconica|ruta |robinia|euonymus|rhamnus|frangula|viburnum|symphoricarpos|prunus laurocerasus|cotoneaster|pieris|andromeda|ledum|mandragora|scopolia|physalis alkekengi|lycium|cestrum|nicandra|strychnos|abrus|cerbera|thevetia|oleander|vinca|catharanthus|adenium|plumeria|asclepias|calotropis|digitalis|gratiola|melia|cycas|zamia|podophyllum|sanguinaria|veratrum|zigadenus|schoenocaulon|urginea|drimia|dioscorea|tamus|arisaema|dracunculus|calla |lysichiton|symplocarpus|croton|codiaeum|jatropha|hura|manihot|ricinus|sapium|aleurites|hippomane/i;
    o.verdacht = U.filter((s) => re.test(String(s.lat || '') + ' ')).map((s) => [s.id, s.name, s.lat, s.tox, s.edible, String(s.desc || '').slice(0, 90)]);
    // Text nennt Gift
    o.descGift = U.filter((s) => /giftig|toxisch|tödlich|toedlich|nicht essbar|ungeniessbar|haut­reiz|reizt/i.test(String(s.desc || '') + ' ' + String(s.care || '') + ' ' + String(s.medicinalUse || ''))).map((s) => [s.id, s.name, s.lat, s.tox, String(s.desc || '').slice(0, 160)]);
    return o;
  });
  fs.writeFileSync(path.join(__dirname, 'statik.out.json'), JSON.stringify(o, null, 1));
  const k = Object.assign({}, o); k.verdachtN = o.verdacht.length; k.descGiftN = o.descGift.length; delete k.verdacht; delete k.descGift;
  console.log(JSON.stringify(k, null, 1));
  await br.close();
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
