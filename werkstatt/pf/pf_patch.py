# pf_patch.py <dir> [ohne=a,b] [--liste] — „Das Pflanzen-Formular beginnt leer“ (v33.NEUP)
import io, sys
GENUTZT = set(); W = sys.argv[1].rstrip('/') + '/'; OHNE = set(x for a in sys.argv[2:] if a.startswith('ohne=') for x in a[5:].split(',')); P = W + 'index.html'; t = io.open(P, encoding='utf-8').read()
def ers(i, alt, neu, n=1):
    global t; GENUTZT.add(i)
    assert t.count(alt) == n, (i, t.count(alt), alt[:140])
    if i not in OHNE: t = t.replace(alt, neu)
# 1 · EINE Funktion leert das Formular, und jeder Weg zu einer NEUEN Pflanze ruft sie
ers('_', """function openAddPlant(){
  editingPlantId = null;
  // v26.87:""", """// v33.NEUP: Das Formular beginnt leer und ohne die Pflanze, die zuletzt bearbeitet wurde. Nur „Hinzufügen“ in „Meine Pflanzen“ tat das. Wer eine Pflanze bearbeitet hatte und danach in der
// Infokarte oder im Scan eine neue Art in die Wohnung legte, überschrieb die bearbeitete: Aus der Monstera wurde das Basilikum, mit ihrem Tagebuch.
function _gsPflanzeFormularNeu(){
  editingPlantId = null;
""" + ('' if 'foto' in OHNE else """  try { gsClearPlantPhoto(); } catch(_){}   // ein gewähltes und nicht gespeichertes Foto gehört nicht der nächsten Pflanze
""") + """  // v26.87:"""); GENUTZT.add('foto')
ers('_', """  var cs = document.getElementById('mp-companion-score');
  if (cs) cs.innerHTML = '';
  openModal('modal-addplant');
}
""", """  var cs = document.getElementById('mp-companion-score');
  if (cs) cs.innerHTML = '';
}
function openAddPlant(){
  _gsPflanzeFormularNeu();
  openModal('modal-addplant');
}
""")
ers('fotobearbeiten', """  if(!p) return;
  editingPlantId = id;
  document.getElementById('addplant-title').textContent = 'Pflanze bearbeiten';
""", """  if(!p) return;
  try { gsClearPlantPhoto(); } catch(_){}   // v33.NEUP: … und nicht dieser
  editingPlantId = id;
  document.getElementById('addplant-title').textContent = 'Pflanze bearbeiten';
""")
ers('infokarte', """  // Öffne Add-Plant Modal mit vorausgefüllten Daten
  var nameEl = document.getElementById('mp-name');
""", """  // Öffne Add-Plant Modal mit vorausgefüllten Daten
  _gsPflanzeFormularNeu();   // v33.NEUP
  var nameEl = document.getElementById('mp-name');
""")
ers('scan', """  gsHaptic('medium');
  try { var nameEl = document.getElementById('mp-name'); if (nameEl) nameEl.value = nm; } catch(_){}
""", """  gsHaptic('medium');
  _gsPflanzeFormularNeu();   // v33.NEUP
  try { var nameEl = document.getElementById('mp-name'); if (nameEl) nameEl.value = nm; } catch(_){}
""")
assert not OHNE - GENUTZT, OHNE - GENUTZT
io.open(P, 'w', encoding='utf-8').write(t); print('ok ohne', ','.join(sorted(OHNE)) or '-')
if '--liste' in sys.argv: print(' '.join(sorted(GENUTZT)))
