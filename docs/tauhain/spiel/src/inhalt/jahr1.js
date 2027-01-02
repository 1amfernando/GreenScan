// Versionierte Inhaltsdaten, getrennt von Regeln und Darstellung. Schlüssel sind stabil.
export const kapitel=[
 {id:'jahr1.garten',version:1,requires:[],levels:[1,10],name:'Garteninsel'},
 {id:'jahr1.wiese',version:1,requires:['jahr1.garten'],levels:[11,22],name:'Wildblumenwiese',entryQuest:'wiese.blumenweg',species:['W022','P015','P069','P172','P043','P156']}
]
// Bedingungen für den Abschluss von Kapitel 1 (Mischkultur und Brunnen).
export const kapitel1={stufe:10,arten:3,wasser:3,gaeste:1,weg:{coins:40,wood:4}}
export const wiese={saatgut:{W022:0,P015:4,P069:6,P172:6,P043:6,P156:8},nest:{coins:0,wood:3},pfad:[4,5,6,7,8,9],monate:[3,4,5,6,7,8,9,10]}
// Gäste der Wiese. «warum» ist eine Spielregel, keine Naturangabe.
export const gaeste=[
 {id:'bee',name:'Biene',reward:10,warum:'Zwei deiner Blühflächen blühen zur selben Zeit. Die Biene pendelt dazwischen.'},
 {id:'butterfly',name:'Schmetterling',reward:12,warum:'Drei verschiedene Blumen stehen auf der Wiese. Die Vielfalt lockt ihn an.'},
 {id:'bumblebee',name:'Hummel',reward:14,warum:'Deine Wildhecke bietet Schutz und daneben blüht im April etwas.'},
 {id:'wildbee',name:'Wildbiene',reward:14,warum:'Deine Sandfläche dient als Nistplatz und daneben blüht im Mai etwas.'}
]
