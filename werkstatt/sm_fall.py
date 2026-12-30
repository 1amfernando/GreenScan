# nb_fall.py <repo> — touch_check sieht jetzt auch in Fenstern, was seitlich hinausragt
import io, sys
P = sys.argv[1].rstrip('/') + '/scripts/touch_check.js'; t = io.open(P, encoding='utf-8').read()
def ers(alt, neu, n=1):
    global t
    assert t.count(alt) == n, (t.count(alt), alt[:120]); t = t.replace(alt, neu)
ers("""    // Ein waagrecht scrollender Vorfahre ist Absicht (Chip-Leisten).
    let sc = el.parentElement;
    while (sc && sc !== document.body) {
      if (/(auto|scroll)/.test(getComputedStyle(sc).overflowX)) return;
      sc = sc.parentElement;
    }
""", """    // Ein waagrecht scrollender Vorfahre ist Absicht (Chip-Leisten).
    let sc = el.parentElement;
    while (sc && sc !== document.body) {
      if (window.__leiste(sc)) return;
      sc = sc.parentElement;
    }
""")
# Auch die Fenster hinter `_gsNlOpen(` und `window.X = function(){…}`: die Regel hier sah 42 von 60, wiring_check und contrast_check 58
ers("""    const re = /(?:async\\s+)?function\\s+((?:gsOpen|open|show|gsShow)[A-Za-z0-9_]*|gs[A-Za-z0-9_]*Oeffnen)\\s*\\(\\s*\\)\\s*\\{/g;
    let m;""", """    // v33.NEUW: auch `window.gsOpenX = function(){…}` und die Fenster hinter `_gsNlOpen(`. Bis dahin sah diese Regel 42 von 60 Fenstern.
    const re = /(?:(?:async\\s+)?function\\s+((?:gsOpen|open|show|gsShow)[A-Za-z0-9_]*|gs[A-Za-z0-9_]*Oeffnen)|window\\.((?:gsOpen|open|show|gsShow)[A-Za-z0-9_]*|gs[A-Za-z0-9_]*Oeffnen)\\s*=\\s*(?:async\\s+)?function)\\s*\\(\\s*\\)\\s*\\{/g;
    let m;""")
ers("""slice(re.lastIndex, ende).indexOf('openModal(') >= 0) out.push(m[1]);""", """slice(re.lastIndex, ende).search(/openModal\\(|_gsNlOpen\\(/) >= 0) out.push(m[1] || m[2]);""")
# Das Artenblatt braucht eine Art und hat deshalb nie jemand hier gemessen: eine mit langen Nachbarn, eine mit kurzen
ers("""    const f = window[nm];
    if (typeof f !== 'function') return null;""", """    const art = /^Art: (.+)$/.exec(nm), f = art ? () => openDetail(DB.find(x => x.name === art[1]).id) : nm === 'Glocke' ? () => gsOpenNotifCenter() : window[nm];
    if (typeof f !== 'function') return null;""")
ers("""return [...new Set(out)].sort().concat(['gsLinaFotoWegOeffnen']);""", """return [...new Set(out)].sort().concat(['gsLinaFotoWegOeffnen', 'Art: Fliegenpilz', 'Art: Bärlauch', 'Art: Frühlingsknollenblätterpilz', 'Glocke']);""")
ers("""    if (!sel) { fensterLeer++; continue; }
    fensterGemessen++;""", """    if (!sel) { fensterLeer++; continue; }
    fensterGemessen++;
    await p.waitForTimeout(120);   // manche Fenster füllen sich erst nach einer Antwort (Meine Sammlungen)""")
# Und der TEXT in Fenstern: was rechts abgeschnitten wird, ist kein Bedienelement und fiel hier nie auf
ers("""// ── Bildpruefung 22.12.2026 (Punkt 4): die SEITEN selbst""", """// v33.NEUW: Text in einem Fenster, der rechts über den Rand oder über den Ausschnitt seines Fensters hinausgeht. Ein „…" (eigener Ausschnitt) ist Absicht, eine Leiste auch.
const TEXT_RAUS = (wurzelSel) => {
  const wurzel = document.querySelector(wurzelSel), out = []; if (!wurzel) return out;
  wurzel.querySelectorAll('*').forEach(e => {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) return;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.height < 2 || s.visibility === 'hidden') return;
    let rand = innerWidth, frei = /absolute|fixed/.test(s.position);
    for (let v = e.parentElement; v && v !== document.body && !frei; v = v.parentElement) {
      const c = getComputedStyle(v); if (c.position === 'absolute') frei = true;
      if (window.__leiste(v)) frei = true;
      if (c.overflowX !== 'visible') rand = Math.min(rand, v.getBoundingClientRect().right);
    }
    if (frei) return;
    let rechts = r.right; if (s.overflowX === 'visible') { const g = document.createRange(); g.selectNodeContents(e); rechts = Math.max(rechts, g.getBoundingClientRect().right); }
    if (rechts > rand + 2) out.push({ fehlt: Math.round(rechts - rand), txt: e.textContent.trim().slice(0, 24), el: 'Text ' + e.tagName });
  });
  return out;
};

// v33.NEUW: Text, der unter der Schliess-Taste liegt. Die Taste ist rund und liegt fest in der Ecke; was in einem eigenen Ausschnitt darunter durchrollt, zählt nicht.
const UNTER_X = (wurzelSel) => {
  const wurzel = document.querySelector(wurzelSel), out = []; if (!wurzel) return out;
  wurzel.querySelectorAll('.modal-close-btn').forEach(x => {
    const q = x.getBoundingClientRect(); if (!q.width) return; const rad = Math.min(q.width, q.height) / 2, mx = q.left + q.width / 2, my = q.top + q.height / 2, fenster = x.parentElement;
    fenster.querySelectorAll('*').forEach(e => {
      if (x.contains(e) || e.contains(x)) return;
      for (let v = e; v && v !== fenster; v = v.parentElement) if (/auto|scroll/.test(getComputedStyle(v).overflowY) && v.scrollHeight > v.clientHeight + 4) return;
      for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) {
        const g = document.createRange(); g.selectNodeContents(n);
        for (const r of g.getClientRects()) { const tief = rad - Math.hypot(Math.max(r.left - mx, 0, mx - r.right), Math.max(r.top + 3 - my, 0, my - r.bottom + 3)); if (tief > 1) { out.push({ fehlt: Math.round(tief), txt: n.data.trim().slice(0, 24), el: 'unter ✕ ' + e.tagName }); return; } }
      }
    });
  });
  return out;
};

// ── Bildpruefung 22.12.2026 (Punkt 4): die SEITEN selbst""")
ers("""    (await p.evaluate(AUSSERHALB, sel)).forEach(""", """    (await p.evaluate(AUSSERHALB, sel)).concat(await p.evaluate(TEXT_RAUS, sel), await p.evaluate(UNTER_X, sel)).forEach(""")
ers("""  console.log('Bedienelemente, die seitlich aus dem Bildschirm ragen:', rausL.length);""", """  console.log('Bedienelemente (in Fenstern auch Texte), die seitlich hinausragen, abgeschnitten sind oder unter der Schliess-Taste liegen:', rausL.length);""")
ers("""const AUSSERHALB = (wurzelSel) => {""", """// v33.NEUW: Was ist eine LEISTE? Bis dahin: jeder Vorfahre, der waagrecht `auto` rechnet. Ein Fenster mit `overflow-y:auto` tut das auch (der Browser macht aus
// `visible` dann `auto`), also galt jedes Feld in jedem Fenster als Teil einer Leiste, und die Frage konnte dort nie rot werden. Eine Leiste ist eine Zeile, die breiter ist als ihr
// Ausschnitt und nur waagrecht rollt: eine Flex- oder Rasterzeile, oder sie ist niedrig.
const LEISTE = () => { window.__leiste = (v) => { const c = getComputedStyle(v); return /auto|scroll/.test(c.overflowX) && v.scrollWidth > v.clientWidth + 2 && v.scrollHeight <= v.clientHeight + 4 && (/flex|grid/.test(c.display) || v.clientHeight < 120); }; };
const AUSSERHALB = (wurzelSel) => {""")
ers("""  await p.addInitScript(SEED);""", """  await p.addInitScript(SEED); await p.addInitScript(LEISTE);""")
io.open(P, 'w', encoding='utf-8', newline='').write(t); print('ok')
