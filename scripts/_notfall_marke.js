// _notfall_marke.js — Aufbau für die Fälle NM1–NM9 von scan_check: Lina, Scan-Chat und Sprachmodus auf dem echten Weg, mit einer gestellten KI, die [[NOTFALL]] schreibt.
// Läuft IN der Seite (p.evaluate) und legt window.__nm an. Ein `_` vorn heisst: Helfer, kein Prüfstand.
module.exports = function () {
  const warte = (ms) => new Promise((r) => setTimeout(r, ms)), T = 'ANTWORT-NM: Bleib bei ihr.\n\nIch bin da.';
  const nm = window.__nm = { T };
  // Jede Form am ANFANG, und jede, die nichts auslösen darf. Beide müssen spurlos weg sein, der Text T muss unverändert dastehen
  nm.vorn = ['[[NOTFALL]] ', '[[NOTFALL]]\n', '[[NOTFALL]]\n\n', '[[notfall]] ', '[[ Notfall ]] ', '\n [[NOTFALL]]: ', '**[[NOTFALL]]** ', '`[[NOTFALL]]` ', '\\[\\[NOTFALL\\]\\] ', '[NOTFALL] ', '[[NOTFALL ', '[[NOTFALL: 144]] ', '[[EMERGENCY]] ', '[[Urgence]] ', '[[EMERGENZA]] ', '[[emergencia]] ', '[[NOTFALL]][[NOTFALL]] ', '[[NOTFALL]] [[notfall]]\n', '[[NOTFALL\n]] ', '[[\nNOTFALL: 144\n]]\n', '[[NOT\u200bFALL]] ', '[\u2060[NOTFALL\u200b]\u200b] ', '［［NOTFALL］］ '].map((x) => x + T);
  nm.sonst = [T + ' [[NOTFALL]]', T + '\n[[notfall]]', T.replace(' Bleib', ' [[NOTFALL]] Bleib'), T.replace('\n\n', '\n\n[[ NOTFALL ]]\n\n'), T.replace(' Bleib', ' **[[NOTFALL]]** Bleib') + ' [NOTFALL]', T + ' NOTFALL]]', T + ' [[NOTF', T + '\n[[EMERG', T + ' ［［NOTFALL］］', T + ' [[NOTFALL\n]]'];
  // … und was keine Marke ist, bleibt Zeichen für Zeichen stehen
  nm.bleibt = ['Tippe auf [Notfallnummern].', '[Notfall](https://green-scan.ch/) hilft weiter.', 'Stickstoff steht als [[N]] auf der Packung.', 'Siehe [[E1]] und [[NOTE]] im Plan.', 'Familie 👨\u200d👩\u200d👧 im Garten.', 'Im Notfall] steht nichts.'];
  nm.spur = (s) => /[［］\u200b\u2060]|\[\s*\\?\[|\]\s*\\?\]|NOTFALL\s*\\?\]|\\?\[\s*NOTFALL|EMERGENCY|URGENCE|EMERGENZA|EMERGENCIA/i.test(String(s));
  nm.glatt = (s) => String(s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  // die drei Blöcke, die es gibt — einen vierten Wortlaut darf niemand zeigen
  nm.bekannt = () => ['Mein Kind hat Tollkirschen gegessen', 'Wespenstich, der Hals schwillt zu', 'Hund von Wespe gestochen, Schnauze schwillt an'].map((q) => nm.glatt(_gsNotfallSatz(q)));
  nm.mit = async (lauf) => {
    const H = { ki: { antwort: T, fragen: [], sys: [], opts: [] }, posts: [], konv: [], cloud: [], cloudFehler: false, toasts: [], gesagt: [] };
    const alt = { ai: window.callAI, li: window.sbIsLoggedIn, sf: window.sbFetch, gt: window.gsToast, kv: window.gsKiVerfuegbar, uid: gsStore.get('gs_sb_uid', null), r: _lastScanResult, h: _scanChatHistory, sr: window.SpeechRecognition, u: window.SpeechSynthesisUtterance, vs: window._gsVoiceState, mp: myPlants, eb: localStorage.getItem('gs_lina_einblick'), lu: localStorage.getItem('gs_last_active_uid') };
    let rec = null;
    try {
      window.sbIsLoggedIn = () => true; window.gsToast = (t, a) => { H.toasts.push([String(t), a]); }; window.gsKiVerfuegbar = () => true; gsStore.set('gs_sb_uid', 'uid-NM');
      // Beide zusammen: Steht hier noch das Konto aus dem Seed, hält der Abgleich, der alle zwei Minuten läuft, das für einen Kontowechsel, räumt und springt zur Startseite
      localStorage.setItem('gs_last_active_uid', 'uid-NM');
      window.sbFetch = async (pfad, o) => {
        const m = (o && o.method) || 'GET';
        if (m === 'GET' && /coach_(?:conversations|messages)/.test(pfad)) return H.cloudFehler ? { data: null, error: { message: 'Failed to fetch' } } : { data: /coach_messages/.test(pfad) ? H.cloud.slice() : H.konv.slice(), error: null };
        if (m === 'POST' && /coach_conversations/.test(pfad)) return { data: [{ id: 'conv-NM' }], error: null };
        if (m === 'POST' && /coach_messages/.test(pfad)) H.posts.push(JSON.parse(o.body));
        return { data: [{}], error: null };
      };
      window.callAI = async (m, sys, max, opts) => { H.ki.fragen.push(m.map((x) => ({ role: x.role, content: String(x.content) }))); H.ki.sys.push(String(sys || '')); H.ki.opts.push(JSON.stringify(opts || {})); const a = typeof H.ki.antwort === 'function' ? await H.ki.antwort() : H.ki.antwort; if (a instanceof Error) throw a; return a; };
      window.SpeechRecognition = function () { rec = this; this.start = () => { this.onstart(); }; this.stop = () => {}; }; window.SpeechSynthesisUtterance = function (x) { H.gesagt.push(String(x)); };
      const bild = (id) => { const e = document.getElementById(id); return e ? (e.innerText || '') : ''; };
      H.leer = () => { H.ki.fragen = []; H.ki.sys = []; H.ki.opts = []; H.posts = []; H.toasts = []; H.gesagt = []; };
      H.lina = async () => { await gsOpenLina(); await warte(20); };
      H.neu = async () => { if (!document.getElementById('gs-lina-input')) await H.lina(); window._gsLinaSending = false; gsLinaNew(); H.leer(); };
      H.sicht = () => { const s = document.getElementById('gs-lina-scroll'); return { bild: bild('gs-lina-scroll'), bloecke: s ? [...s.querySelectorAll('[data-lina-notfall]')].map((e) => nm.glatt(e.innerText).replace(/^🌿\s*/, '')) : [] }; };
      H.frag = async (q) => { document.getElementById('gs-lina-input').value = q; await gsLinaSend(); await warte(5); return H.sicht(); };
      H.chat = async (r) => { _lastScanResult = r || { name: 'Rose', latin: 'Rosa canina', confidence: 90, _scanId: 'NM' }; _scanChatFuer = null; openScanChat(); await warte(5); H.leer(); };
      H.chatFrag = async (q) => { document.getElementById('scan-chat-input').value = q; await sendScanChat(); await warte(5); const b = [...document.getElementById('scan-chat-log').children].map((e) => nm.glatt(e.innerText).replace(/^\S+ /, '')); return { bild: bild('scan-chat-log'), bloecke: b.filter((x) => nm.bekannt().indexOf(x) >= 0) }; };
      H.sprich = async (q) => { gsVoiceOpen(); gsVoiceStart(); rec.onresult({ results: [[{ transcript: q }]] }); await rec.onend(); await warte(5); const m = document.getElementById('voice-mode-modal'); return { bild: m.innerText || '', tel: [...m.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href').slice(4)), laut: H.gesagt[H.gesagt.length - 1] || '' }; };
      H.spiegel = () => localStorage.getItem('gs_lina_verlauf') || '';
      // drei Notfälle, die unsere Regeln NICHT erkennen: Gift, Stich, Tier
      H.gift = 'Nach dem Holundersirup zittert meine Tochter'; H.stich = 'Nach dem Wespenangriff ist mein Vater ganz still geworden'; H.tier = 'Unser Pony war bei den Hornissen und will nicht mehr aufstehen';
      const laut = [H.gift, H.stich, H.tier].filter((q) => _gsNotfallStufe(q.toLowerCase()) !== 'keiner'); if (laut.length) return { ok: false, warum: 'Aufbau: Diese Sätze erkennen die Regeln schon, der Fall braucht andere: ' + laut.join(' · ') };
      return await lauf(H);
    } finally {
      try { closeModal('gs-nl-modal'); } catch (_) {} try { closeScanChat(); } catch (_) {} try { gsVoiceClose(); } catch (_) {}
      window.callAI = alt.ai; window.sbIsLoggedIn = alt.li; window.sbFetch = alt.sf; window.gsToast = alt.gt; window.gsKiVerfuegbar = alt.kv; window.SpeechRecognition = alt.sr; window.SpeechSynthesisUtterance = alt.u; window._gsVoiceState = alt.vs; myPlants = alt.mp;
      if (alt.uid) gsStore.set('gs_sb_uid', alt.uid); else localStorage.removeItem('gs_sb_uid'); if (alt.lu === null) localStorage.removeItem('gs_last_active_uid'); else localStorage.setItem('gs_last_active_uid', alt.lu); if (alt.eb === null) localStorage.removeItem('gs_lina_einblick'); else localStorage.setItem('gs_lina_einblick', alt.eb);
      _lastScanResult = alt.r; _scanChatHistory = alt.h; _scanChatFuer = null; window._gsLinaSending = false; window._gsLinaMsgs = []; window._gsLinaConvId = null; localStorage.removeItem('gs_lina_verlauf');
    }
  };
};
