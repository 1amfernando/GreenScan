# fall.py <worktree> — hängt FA1–FA38 in scan_check ein und gibt dem Helfer __ka das wirkliche Antippen
import io, sys, shutil
W=sys.argv[1].rstrip('/')+'/'; S='@@WERKSTATT@@/'
shutil.copy(S+'kz3/_fund_art.js', W+'scripts/_fund_art.js')
P=W+'scripts/scan_check.js'; t=io.open(P,encoding='utf-8').read()
def e(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:120]); t=t.replace(a,b)
if '_fund_art.js' not in t:
    a="FAELLE.push(...require('./_scan_weg.js').faelle);   // GL…: „Gelöscht heisst gelöscht“ (v33.173)\n"
    e(a,a+"  FAELLE.push(...require('./_fund_art.js').faelle);   // FA1–FA38: „Der Fund behält seinen Namen“ (v33.NEUZ)\n")
    e("      karte: (name) => K.karten().find((k) => k.name === name),\n","""      karte: (name) => K.karten().find((k) => k.name === name),
      // Wie laut warnt ein Text? Aus den Wörtern auf dem Bildschirm, nicht aus einer Rechnung der App
      stufe: (t) => { if (/Ungiftig/i.test(t)) return 0; const w = [[/Tödlich/i, 5], [/Stark giftig/i, 4], [/Mässig giftig/i, 2], [/Leicht giftig/i, 1], [/Giftig/i, 3], [/Noch nicht geprüft|Einstufung offen/i, 0.4]].find((x) => x[0].test(t)); return w ? w[1] : 0; },
      // Tippt eine Karteikarte wirklich an (Element oder Karte aus _gsKarteiLesen) und liest, was dahinter steht
      hinter: (el) => {
        const r = (x) => String((x && x.textContent) || '').replace(/\\s+/g, ' ').trim(), mc = document.getElementById('modal-content'), alt = document.getElementById('scan-detail-modal'); if (alt) alt.remove(); mc.textContent = '';
        if (!el.getAttribute) { const h = document.createElement('div'); h.innerHTML = _gsKarteiKarte(el); el = h.firstElementChild; }
        new Function(el.getAttribute('onclick'))();
        const d = document.getElementById('scan-detail-modal'), q = d || mc, aus = { karte: [...el.querySelectorAll('.gs-kk-marke:not(.gs-kk-neu)')].map(r).join(' '), wo: d ? 'scan' : mc.textContent ? 'seite' : 'nichts', titel: r(mc.querySelector('h2')), text: r(q), stufe: Math.max(0, ...[...q.querySelectorAll(d ? '.gs-kk-marke' : '.ak-stufe-w, .ak-kt')].map((x) => K.stufe(r(x)))), ungiftig: /Ungiftig/.test(r(q.querySelector('.ak-stufe-w'))), ziele: [...q.querySelectorAll('[onclick*="openDetail("]')].map(r) };
        if (d) d.remove(); closeModal('detail-modal'); return aus;
      },
""")
if '_gsTrefferMerkN:' not in t:
    e("""      const OHNE = { 'x.n': 'GS_SAE_DB.find(x => x.n === n) — Saatgut-Tabelle, nicht die Artenliste' };""","""      const OHNE = { 'x.n': 'GS_SAE_DB.find(x => x.n === n) — Saatgut-Tabelle, nicht die Artenliste',
        _gsTrefferMerkN: 'zählt die Liste OHNE die eigenen Arten (gsEigeneArtenLaden, nListe): Ein Kontowechsel ändert sie nicht, das Abmelden leert den Speicher (FA29)' };""")
a="const idAus = (el) => { const m = el && /openDetail\\('([^']+)'\\)/.exec("
if a in t:
    assert t.count(a)==2,t.count(a); t=t.replace(a,"const idAus = (el) => { const m = el && /openDetail\\('([^']+)'[,)]/.exec(")   # der Knopf im Scan-Fenster nennt auch die Karte, von der man kommt
io.open(P,'w',encoding='utf-8').write(t); print('ok')
