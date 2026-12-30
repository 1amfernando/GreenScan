// _tab_oeffnen.js — öffnet einen Tab für contrast_check, touch_check und a11y_check. Ein `_` vorn heisst: Helfer, kein Prüfstand. Läuft IN der Seite (p.evaluate).
// Der Scanner hat zwei Bilder: die Kamera-Ansicht, solange der Browser fragt (`scanner`), und das Fehlerbild nach einem Nein (`scanner-nein`). Hier gibt es keine Kamera:
// Ohne gestellte Antwort hinge es an Millisekunden, welches von beiden gemessen wird. Das Fehlerbild war bis v33.163 nie vermessen, und im Dunkelmodus stand der Grund mit 2,1 : 1 da.
module.exports = async (t) => {
  const nein = t === 'scanner-nein';
  if (nein || t === 'scanner') {
    switchTab('home');
    navigator.mediaDevices.getUserMedia = nein ? () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })) : () => new Promise(() => {});
  }
  const einst = t === 'settings' || t === 'settings-dunkel';
  switchTab(nein ? 'scanner' : einst ? 'settings' : t);
  if (einst) {
    applyDarkMode(t === 'settings-dunkel');
    if (document.body.classList.contains('dark') !== (t === 'settings-dunkel')) throw new Error(t + ': das Farbschema stimmt nicht');
    // Die Gruppen sind zugeklappt, das Push-Feld erscheint erst mit einem Abo: ohne beides sähe der Lauf fast nichts.
    await new Promise((r) => setTimeout(r, 400));
    if (document.querySelector('#screen-settings .gs-acc-h.gs-collapsed')) gsSettingsToggleAll();
    const push = document.getElementById('push-detail-settings');
    if (push) push.style.display = 'block';
    const zu = document.querySelectorAll('#screen-settings .gs-acc-h.gs-collapsed').length;
    const offen = [...document.querySelectorAll('#screen-settings .settings-toggle')].filter((e) => e.offsetWidth > 2).length;
    if (zu || !push || offen < 5) throw new Error('settings: nicht aufgeklappt (zu=' + zu + ', Schalter sichtbar=' + offen + ')');
  }
  for (let i = 0; nein && document.getElementById('upload-section').style.display !== 'block'; i++) {
    if (i > 50) throw new Error('scanner-nein: Das Fehlerbild kam nicht');
    await new Promise((r) => setTimeout(r, 100));
  }
};
