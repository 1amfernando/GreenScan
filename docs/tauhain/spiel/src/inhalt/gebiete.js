// Landschaften als Daten: Regeln und Darstellung lesen sie, neue Kapitel sind neue Einträge.
// Schlüssel sind stabil (Spielstand). «warum» ist eine Spielregel, keine Naturangabe.
export const gebiete=[
 {id:'wiese',kapitel:2,name:'Wildblumenwiese',levels:[11,22],version:1,
  oeffnen:{vor:'garten',stufe:10,coins:40,wood:4,knopf:'Blumenweg anlegen',meldung:'Der Blumenweg ist gelegt. Die Wildblumenwiese ist offen.',text:'Lege einen Blumenweg an. Er öffnet die Wildblumenwiese mit Blühfolgen und Bestäubern.'},
  arten:{W022:0,P015:4,P069:6,P172:6,P043:6,P156:8},feld:{frei:'Frei zum Besäen',frage:'Wähle eine Blume. Die Blühzeit stammt aus dem GreenScan-Katalog.',tun:'ist ausgesät',zeit:'blüht'},
  monate:[3,4,5,6,7,8,9,10],start:5,
  bautenName:'Nisthilfe',frage:'Womit beginnst du? Deine Wahl verändert die Wiese und das nächste Ziel. Die andere bleibt später möglich.',
  bauten:{hecke:{name:'Wildhecke',text:'Für die Hummel, mit Blüten im April',wood:3,aufgabe:'Lass neben der Hecke etwas im April blühen.',gast:'bumblebee',meldung:'Die Wildhecke ist gepflanzt.'},
   sand:{name:'Sandfläche',text:'Für die Wildbiene, mit Blüten im Mai',wood:3,aufgabe:'Lass neben dem Sand etwas im Mai blühen.',gast:'wildbee',meldung:'Die Sandfläche ist angelegt.'}},
  gaeste:[{id:'bee',name:'Biene',reward:10,wenn:{gleich:2},warum:'Zwei deiner Blühflächen blühen zur selben Zeit. Die Biene pendelt dazwischen.'},
   {id:'butterfly',name:'Schmetterling',reward:12,wenn:{vielfalt:3},warum:'Drei verschiedene Blumen stehen auf der Wiese. Die Vielfalt lockt ihn an.'},
   {id:'bumblebee',name:'Hummel',reward:14,wenn:{bau:'hecke',monat:4},warum:'Deine Wildhecke bietet Schutz und daneben blüht im April etwas.'},
   {id:'wildbee',name:'Wildbiene',reward:14,wenn:{bau:'sand',monat:5},warum:'Deine Sandfläche dient als Nistplatz und daneben blüht im Mai etwas.'}],
  ziel:{pfad:[4,5,6,7,8,9],offen:'Blütenpfad: Von April bis September soll immer etwas blühen.',lueckeText:'Noch ohne Blüte',fertig:'Der Blütenpfad steht. Die Bienen verbinden deine Blühflächen.',kurz:'Blütenpfad steht'}},
 {id:'wald',kapitel:3,name:'Wald',levels:[23,34],version:1,
  oeffnen:{vor:'wiese',stufe:23,coins:80,wood:8,knopf:'Waldweg freilegen',meldung:'Der Waldweg ist frei. Im Schatten wartet der Wald.',text:'Lege den Weg in den Wald frei. Dort zählen Totholz, Moos und das Pilzgeflecht im Boden.'},
  arten:{M038:0,F012:8,F040:8,F041:10,F002:14,F001:16,M003:4,F008:12},feld:{frei:'Frei zum Ansiedeln',frage:'Wähle, was hier wachsen soll. Die Monate stammen aus dem GreenScan-Katalog. Im Spiel wird nichts gegessen.',tun:'ist angesiedelt',zeit:'sichtbar'},
  monate:[1,2,3,4,5,6,7,8,9,10,11,12],start:9,
  bautenName:'Rückzugsort',frage:'Was legst du zuerst an? Deine Wahl verändert den Wald und das nächste Ziel. Das andere bleibt später möglich.',
  bauten:{totholz:{name:'Totholzstamm',text:'Für Asseln, mit zwei Pilzfeldern',wood:6,aufgabe:'Siedle zwei Pilze neben dem Totholz an.',gast:'assel',meldung:'Der Totholzstamm liegt.'},
   laub:{name:'Laubhaufen',text:'Für den Igel, mit Leben im September',wood:5,aufgabe:'Lass neben dem Laubhaufen im September etwas sichtbar sein.',gast:'hedgehog',meldung:'Der Laubhaufen ist aufgeschichtet.'}},
  gaeste:[{id:'snail',name:'Schnecke',reward:12,wenn:{moos:1},warum:'Ein Moosfeld hält den Boden feucht. Die Schnecke zieht ein.'},
   {id:'beetle',name:'Käfer',reward:14,wenn:{vielfalt:3},warum:'Drei verschiedene Bewohner stehen im Wald. Die Vielfalt lockt den Käfer.'},
   {id:'assel',name:'Assel',reward:16,wenn:{bau:'totholz',pilze:2},warum:'Im Totholz neben deinen Pilzfeldern findet die Assel Unterschlupf.'},
   {id:'hedgehog',name:'Igel',reward:18,wenn:{bau:'laub',monat:9},warum:'Der Laubhaufen bietet dem Igel Schutz, und im September ist der Wald belebt.'}],
  ziel:{pfad:[8,9,10,11],bau:'totholz',pilze:3,offen:'Pilzpfad: Drei Pilzfelder, ein Totholzstamm und von August bis November immer etwas Sichtbares.',lueckeText:'Noch nichts sichtbar',fertig:'Der Pilzpfad leuchtet im Schatten.',kurz:'Pilzpfad steht'}}
]
