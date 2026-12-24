// _tab_oeffnen.js — öffnet einen Tab für contrast_check, touch_check und a11y_check. Ein `_` vorn heisst: Helfer, kein Prüfstand. Läuft IN der Seite (p.evaluate).
// Der Scanner hat zwei Bilder: die Kamera-Ansicht, solange der Browser fragt (`scanner`), und das Fehlerbild nach einem Nein (`scanner-nein`). Hier gibt es keine Kamera:
// Ohne gestellte Antwort hinge es an Millisekunden, welches von beiden gemessen wird. Das Fehlerbild war bis v33.163 nie vermessen, und im Dunkelmodus stand der Grund mit 2,1 : 1 da.
module.exports = async (t) => {
  const nein = t === 'scanner-nein';
  if (nein || t === 'scanner') {
    switchTab('home');
    navigator.mediaDevices.getUserMedia = nein ? () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })) : () => new Promise(() => {});
  }
  switchTab(nein ? 'scanner' : t);
  for (let i = 0; nein && document.getElementById('upload-section').style.display !== 'block'; i++) {
    if (i > 50) throw new Error('scanner-nein: Das Fehlerbild kam nicht');
    await new Promise((r) => setTimeout(r, 100));
  }
};
