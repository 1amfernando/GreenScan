  {
    // v33.NEUP: Eine neue Pflanze überschrieb die zuletzt bearbeitete. `editingPlantId` und ein gewähltes Foto blieben im Formular stehen; nur openAddPlant räumte sie weg. Gefahren wird über die
    // ECHTEN Knöpfe: Bearbeiten → Speichern, dann die Haupttaste der Infokarte bzw. „Zu Garten/Wohnung“ nach einem Scan, „Wohnung“ und noch einmal Speichern.
    name: 'Neue Pflanze nach dem Bearbeiten (Infokarte, Scan, „Hinzufügen“): Die bearbeitete Pflanze bleibt, wie sie ist, und ein abgebrochenes Foto klebt an keiner anderen',
    lauf: async () => {
      const w = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (id) => document.getElementById(id), alt = JSON.stringify(myPlants), f = [], FOTO = 'https://vowbiueikwrauuceilhc.supabase.co/storage/v1/object/public/user-plant-photos/x/a.jpg';
      const knopf = (wo, text) => [...wo.querySelectorAll('button')].find((b) => b.textContent.indexOf(text) >= 0), speichern = async () => { knopf($('modal-addplant'), 'Speichern').click(); await w(120); };
      const offen = async () => { for (let i = 0; i < 40 && !$('modal-addplant').classList.contains('open'); i++) await w(50); return $('modal-addplant').classList.contains('open'); };
      const start = () => { myPlants.length = 0; [['p1', 'Monstera', 'Berta', 'Monstera deliciosa'], ['p2', 'Efeutute', 'Emil', 'Epipremnum aureum']].forEach(([id, name, nick, lat]) => myPlants.push({ id, name, nick, lat, emoji: '🪴', notes: 'steht am Fenster', water: 3, sun: 1, photo: null, tasks: {}, diary: [{ ts: 1, note: 'neues Blatt' }] })); savePlantsToStorage(); };
      const lies = () => JSON.parse(localStorage.getItem('ps_myplants') || '[]'), kurz = () => lies().map((p) => p.name + '/' + p.nick + (p.photo ? '/Foto' : '')).join(' | ');
      const wohnung = () => { const r = document.querySelector('input[name="mp-location"][value="indoor"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); };
      try {
        const basil = DB.find((s) => s && s.name === 'Basilikum' && !s._eigen); if (!basil) return { ok: false, warum: 'Aufbau: kein Basilikum in der Liste' };
        // 1 · Bearbeiten und speichern, danach eine neue Art aus der Infokarte
        start(); editPlant('p1'); if (!await offen() || $('mp-name').value !== 'Monstera') f.push('Aufbau: „Bearbeiten“ öffnet die Monstera nicht'); await speichern();
        openDetail(basil.id); await w(100); const taste = $('detail-modal').querySelector('.ak-haupt'); taste.click(); await w(200); if (!await offen()) f.push('Aufbau: Die Haupttaste der Infokarte öffnet das Formular nicht');
        if ($('addplant-title').textContent !== 'Neue Pflanze') f.push('das Formular heisst „' + $('addplant-title').textContent + '“'); if ($('mp-nick').value || $('mp-water').value !== '2' || $('mp-sun').value !== '2') f.push('im Formular stehen noch „' + $('mp-nick').value + '“, Wasser ' + $('mp-water').value + ', Licht ' + $('mp-sun').value + ' der Monstera');
        wohnung(); await speichern(); if (kurz() !== 'Monstera/Berta | Efeutute/Emil | Basilikum/') f.push('nach „Basilikum hinzufügen“: ' + kurz()); const m = lies()[0] || {}; if (m.lat !== 'Monstera deliciosa' || m.notes !== 'steht am Fenster' || !(m.diary || []).length) f.push('die Monstera hat sich verändert: ' + JSON.stringify(m).slice(0, 160));
        // 2 · Bearbeiten und abbrechen, danach ein Scan
        start(); editPlant('p2'); await offen(); closeModal('modal-addplant'); window._gsLastScanForAdd = { name: 'Rosmarin', latin: 'Salvia rosmarinus', emoji: '🌿' }; gsAddScanToGarden(); await w(200); if (!await offen()) f.push('Aufbau: Der Scan öffnet das Formular nicht'); wohnung(); await speichern(); if (kurz() !== 'Monstera/Berta | Efeutute/Emil | Rosmarin/') f.push('nach dem Scan: ' + kurz());
        // 3 · Ein Foto gewählt und abgebrochen: Es gehört weder der nächsten bearbeiteten noch einer neuen Pflanze
        start(); editPlant('p1'); await offen(); window._gsPlantPhotoUrl = FOTO; closeModal('modal-addplant'); editPlant('p2'); await offen(); await speichern(); if (/Foto/.test(kurz())) f.push('das Foto der Monstera klebt an der Efeutute: ' + kurz());
        start(); editPlant('p1'); await offen(); window._gsPlantPhotoUrl = FOTO; closeModal('modal-addplant'); openAddPlant(); await offen(); $('mp-name').value = 'Kaktus'; await speichern(); if (/Foto/.test(kurz()) || !/Kaktus/.test(kurz())) f.push('das Foto der Monstera klebt am Kaktus: ' + kurz());
        // Die Gegenrichtung: Bearbeiten ändert weiter genau diese Pflanze, mit ihrem Foto
        start(); editPlant('p2'); await offen(); $('mp-nick').value = 'Ernst'; window._gsPlantPhotoUrl = FOTO; await speichern(); if (kurz() !== 'Monstera/Berta | Efeutute/Ernst/Foto') f.push('Bearbeiten: ' + kurz());
      } finally { try { closeModal('modal-addplant'); closeModal('detail-modal'); gsClearPlantPhoto(); } catch (_) {} delete window._gsLastScanForAdd; myPlants.length = 0; JSON.parse(alt).forEach((x) => myPlants.push(x)); savePlantsToStorage(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Infokarte und Scan legen neu an · Foto gehört nur seiner Pflanze · Bearbeiten ändert genau eine' };
    },
  },
