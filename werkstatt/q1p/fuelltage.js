// 372 Tage ab 1. Januar 2026: an wie vielen zeigt die Ersatzfrage des Tagesquiz ein Füllwort als Antwort? (dieselbe Rechnung wie qzp/matrix.js)
const tag = window.dqDayKey, fr = window._gsTodayQuiz, erg = { tage: 0, fuell: 0, frage: {} };
try { for (let i = 0; i < 372; i++) { const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10); window.dqDayKey = () => d; window._gsTodayQuiz = null; _openDailyQuizLocal(); erg.tage++;
  if ([...document.querySelectorAll('#dq-options .dq-opt')].some((x) => /^(Unbekannt|Sonstiges|Keine Angabe)$/.test(x.dataset.ans))) { erg.fuell++; const el = document.getElementById('dq-question') || document.getElementById('dq-q') || {}; const t = String(el.textContent || '').replace(/„[^“]*“/g, '…').replace(/^(Wie giftig|Zu welcher|Wann|Wo wächst|Ist|Welche|Wie heisst).*/, '$1'); erg.frage[t] = (erg.frage[t] || 0) + 1; } } } finally { window.dqDayKey = tag; window._gsTodayQuiz = fr; closeDailyQuiz(); }
return JSON.stringify(erg);
