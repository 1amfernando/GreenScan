// Eigene Symbole des Spiels, von Hand als SVG geschrieben (02.01.2027, Claude für GreenScan).
// Sie ersetzen icons.webp aus dem Paket, dessen Herkunft nicht belegt ist. Keine fremden Vorlagen.
const L='stroke="#2c3a24" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"'
const p=(d,f)=>`<path d="${d}" fill="${f}" ${L}/>`,c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${L}/>`,e=(x,y,a,b,f,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${w} ${x} ${y})" fill="${f}" ${L}/>`
const ring=(n,x,y,r,a,b,f)=>Array.from({length:n},(_,i)=>{const w=360*i/n;return e(+(x+r*Math.cos(w*Math.PI/180)).toFixed(1),+(y+r*Math.sin(w*Math.PI/180)).toFixed(1),a,b,f,w)}).join('')
const erde=p('M7 40q17-9 34 0q-17 7-34 0Z','#7a4d2b')
export const symbole=[
 erde+p('M24 37V20','none')+p('M24 25C12 27 8 19 9 13c9-1 15 3 15 12Z','#6fbb3f')+p('M24 21c1-11 7-14 15-13c1 9-5 15-15 13Z','#8ed04c'),
 p('M13 19h19v20H13Z','#7fb4c9')+p('M13 24C3 22 4 36 13 34','none')+p('M32 27l11-12l3 4l-9 17l-5-2Z','#7fb4c9')+p('M16 19q7-12 13 0','none')+c(43,29,2,'#58c7f2'),
 p('M21 17l5-4l17 24l-5 4Z','#b9773f')+p('M9 18L24 7l8 10l-6 4l-3-3l-8 6Z','#9aa4a8'),
 p('M9 9q8-4 15 1v32q-7-5-15-1Z','#4f9a52')+p('M39 9q-8-4-15 1v32q7-5 15-1Z','#3f7f45')+p('M28 28q-2-10 8-12q1 10-8 12Z','#c8e36a'),
 c(24,25,18,'#f2cf7a')+c(24,25,13,'#fff6da')+p('M31 17l-4 11l-10 5l4-11Z','#e4573d')+c(24,25,2,'#2c3a24'),
 p('M10 9h28v34H10Z','#d9a35f')+p('M14 14h20v25H14Z','#fff8e4')+p('M19 6h10v7H19Z','#9aa4a8')+p('M18 21l2 2l4-4M18 30l2 2l4-4M27 22h4M27 31h4','none'),
 p('M7 22q0-13 17-13t17 13v18H7Z','#c9762f')+p('M7 24h34','none')+p('M14 11v29M34 11v29','none')+p('M20 21h8v9h-8Z','#ffd45a'),
 c(17,19,6,'#f25b4a')+c(29,17,6,'#ffb52e')+e(34,22,4,7,'#6fbb3f',35)+p('M6 23h36l-5 19H11Z','#c9904e')+p('M9 31h30M18 23l1 19M30 23l-1 19','none'),
 c(24,24,18,'#f6b526')+c(24,24,12,'#ffd65c')+p('M18 30c-1-10 5-13 12-13c1 9-4 15-12 13ZM18 30l7-8','#f0a716'),
 p('M24 5C33 19 39 25 39 31a15 14 0 0 1-30 0c0-6 6-12 15-26Z','#39b6ee')+p('M16 31q1 7 7 9','none'),
 p('M9 14h28v10H9ZM6 27h28v11H6Z','#a9662f')+e(37,19,5,5,'#e7b877')+e(34,32.500,5.500,5.500,'#e7b877')+e(34,32.5,2,2,'#c99352')+p('M12 19h15M10 33h14','none'),
 p('M24 3l6.300 13.200l14.500 1.900l-10.600 10l2.700 14.400L24 35.500l-12.900 7l2.700-14.400l-10.600-10l14.500-1.900Z','#ffc62e'),
 p('M24 30v14','none')+e(32,39,7,3.5,'#6fbb3f',-25)+ring(12,24,20,12,8,4,'#ffcc1f')+c(24,20,9,'#7a4a24'),
 p('M8 18q16-9 32 0q-2 18-16 26Q10 36 8 18Z','#e83b43')+p('M13 16l11-9l11 9l-11 3Z','#5aa83a')+[[17,24],[31,24],[24,30],[19,35],[29,35]].map(([x,y])=>c(x,y,1.2,'#ffe27a')).join(''),
 p('M24 44V18M24 44q-4-14-13-22M24 44q4-14 13-22','none')+[[24,8],[24,15],[24,22],[12,20],[14,27],[36,20],[34,27]].map(([x,y])=>e(x,y,4,5,'#9168d6')).join(''),
 p('M19 19q-7-10-3-15q7 3 8 13q1-10 9-13q3 8-6 16Z','#5aa83a')+p('M13 20q11-8 22 0L25 44q-1 2-2 0Z','#f58220')+p('M18 27h7M24 33h6M20 37h4','none')
]
