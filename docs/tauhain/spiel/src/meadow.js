// Wildblumenwiese: eigene Grafik aus Grundkörpern. Keine Bilder, keine Naturangaben.
import {chunk,cos,sin,tau,tint,blend} from './art.js'
import {wild} from './rules.js'
export const felder=[[-2.7,-1.4],[2.7,-1.4],[-2.7,2.1],[2.7,2.1]]
export const nistplatz=[0,-4.4],ausgang=[0,5.3],gastplatz={bee:[0,1.7,.3],butterfly:[-.4,2.1,-1.9],bumblebee:[-2,1.5,-4],wildbee:[2,.9,-4]}
const farben={Gelb:'ffd21f','Blau-Violett':'7357d6','Weiss-Gelb':'fffbea','Rosa-Rot':'e8568c','Rosa-Violett':'c45ac9','':'fff4f6'}
export const farbe=id=>'#'+farben[wild(id).color]
const form={W022:'stern',P015:'stern',P172:'stern',P069:'aehre',P043:'kugel',P156:'kugel'}
export function meadowLand(){
 const g=chunk(512),{orb,cyl,tri,quad,rand:R,pick}=g
 quad([-42,-.67,-42],[42,-.67,-42],[42,-.67,42],[-42,-.67,42],'36c5ce','25b9ca')
 for(let i=0;i<180;i++){let a=R()*tau,r=12.6+R()*9;orb(r*cos(a),-.93,r*.9*sin(a),2.85,1.4,2.5,pick(['a9c54b','83b943','bccb5c']),1)}
 const rand=a=>(1+.03*sin(5*a)+.04*sin(3*a+1)),bank=(i,k)=>{let a=i*tau/96,r=rand(a)*k/20;return [9*r*cos(a),-.03,7.2*r*sin(a)]}
 const color=(x,z)=>Math.abs(x-.5*sin(z*.7))<.5&&z>-3.6?[231,202,132]:blend('8fbf3c','d3d86a',.5+.3*sin(x*1.1+z*.7)+.18*cos(z*1.7-x))
 for(let i=0;i<96;i++){for(let j=0;j<20;j++){let p=bank(i,j),q=bank(i+1,j),r=bank(i+1,j+1),s=bank(i,j+1),[a,b,c,d]=[p,q,r,s].map(v=>color(v[0],v[2]));tri(p,q,r,a,b,c);tri(r,s,p,c,d,a)}
  let p=bank(i,20),q=bank(i+1,20);quad(p,q,[q[0]*1.04,-.91,q[2]*1.04],[p[0]*1.04,-.91,p[2]*1.04],'98764b','565848')}
 for(let i=0;i<2200;i++){let x=R()*17-8.5,z=R()*13.6-6.8;if(Math.hypot(x/9,z/7.2)>.95||Math.abs(x-.5*sin(z*.7))<.5)continue
  for(let k=0;k<3;k++)tri([x-.025,0,z],[x+.03,0,z+.035],[x+R()*.3-.15,.09+R()*.25,z+R()*.22-.11],'7ca324','76a035','e3e27a')}
 for(const [x,z,h] of [[-7.4,-2.6,2.8],[-5.6,-4.5,3.4],[6,-4.3,3],[7.5,-1.5,2.4],[-7.2,2.8,2]]){cyl(x,h*.25,z,.12,.18,h*.5,'703c22',8);orb(x,h*.68,z,h*.33,h*.36,h*.33,pick(['55a338','6bb432']),1)}
 for(const [x,z] of felder)for(let i=0;i<22;i++){let a=tau*i/22;orb(x+1.55*cos(a),.03,z+1.35*sin(a),.17,.09,.14,pick(['b9b29d','a39c88']),0,0,a)}
 for(let x of [-.75,.75])cyl(ausgang[0]+x,.55,ausgang[1],.08,.1,1.1,'794627',8)
 cyl(ausgang[0],1.1,ausgang[1],.07,.07,1.7,'d78b45',8,0,Math.PI/2)
 return g.finish()
}
function flower(g,art,x,z,h,open){
 const {cyl,orb,rand:R,pick}=g,color=farben[wild(art).color]
 for(let j=0;j<3;j++){let a=R()*tau;orb(x+cos(a)*.1,.05+R()*.07,z+sin(a)*.1,.13,.03,.065,pick(['4f963c','6aad43','397f37']),0,0,-a)}
 if(!open){orb(x,.14,z,.07,.08,.07,'5c9a3c',0);return}
 cyl(x,h/2,z,.014,.022,h,'467f31',5)
 if(form[art]==='aehre')for(let j=0;j<6;j++)orb(x+.045*cos(j*2.4),h*.62+j*.075,z+.045*sin(j*2.4),.075,.05,.075,color,0)
 else if(form[art]==='kugel'){orb(x,h,z,.12,.13,.12,color,1);orb(x,h+.08,z,.07,.06,.07,tint(color,1.12),0)}
 else{for(let j=0;j<8;j++){let a=tau*j/8;orb(x+cos(a)*.09,h,z+sin(a)*.09,.085,.022,.035,color,0,0,-a)}orb(x,h+.02,z,.055,.04,.055,art==='P015'?'f0a20a':'ffc62e',0)}
}
export function meadowFields(m){
 const g=chunk(77),{cube,orb,cyl,beam,rand:R,pick}=g
 m.fields.forEach((art,i)=>{const [x,z]=felder[i]
  orb(x,-.02,z,1.45,.06,1.25,art?'7ea338':'9a7a4b',1)
  if(!art){for(let j=0;j<18;j++)orb(x+(R()-.5)*2,.06,z+(R()-.5)*1.7,.08,.03,.06,'6d5335',0);return}
  const open=wild(art).months.includes(m.month)
  for(let j=0;j<34;j++){let a=j*2.39996,r=Math.sqrt((j+.5)/34)*1.25;flower(g,art,x+r*cos(a)+(R()-.5)*.12,z+r*.85*sin(a)+(R()-.5)*.12,.38+R()*.22,open)}
 })
 const [nx,nz]=nistplatz
 if(m.nest.includes('hecke'))for(let i=0;i<9;i++){let x=nx-3.4+i*.34,r=.38+R()*.2;orb(x,r*.8,nz+(R()-.5)*.3,r,r,r,pick(['397f37','2f7138','4f963c']),1);for(let j=0;j<4;j++)orb(x+(R()-.5)*r*1.6,r*.8+R()*r*.8,nz+r*.8,.06,.06,.06,pick(['fff3e8','d9435b']),0)}
 else for(const dx of [-2.9,-1.4])cyl(nx+dx,.2,nz,.03,.04,.4,'a5743e',6)
 if(m.nest.includes('sand')){orb(nx+2,.02,nz,1.5,.2,1,'efd08c',2);for(let i=0;i<11;i++){let x=nx+2+(R()-.5)*1.9,z=nz+(R()-.2)*1.1;orb(x,.21,z,.07,.035,.07,'8a6a3a',1)}beam(nx+1,.24,nz-.6,nx+3,.3,nz-.3,.09,'9a6a3c')}
 else for(const dx of [1.2,2.8])cyl(nx+dx,.2,nz,.03,.04,.4,'a5743e',6)
 for(const id of m.guests){const [x,y,z]=gastplatz[id],bee=id!=='butterfly',c=id==='butterfly'?'26bbff':'ffce14',s=id==='bumblebee'?.75:.55
  g.group(x,y,z,.5,()=>{orb(0,0,0,.32,.28,.39,c,1);orb(0,.02,.285,.232,.213,.253,'34283a',1);if(bee){orb(0,0,-.16,.33,.29,.09,'34283a',1);if(id==='bumblebee')orb(0,0,.1,.34,.3,.08,'34283a',1)}
   for(let j of [-1,1]){orb(.1*j,.09,.5,.038,.041,.03,'fff6d2');orb(j*.302,.14,0,.212,.083,.33,bee?'def5ff':c,1,j*.61)}},s)}
 return g.finish().geometry
}
// Der bepflanzte Weg im Garten: sichtbarer Abschluss von Kapitel 1.
export function flowerPath(){
 const g=chunk(93),{orb,cyl,rand:R,pick}=g
 for(const [a,b] of [[[-6.3,5.3],[-4.36,3.66]],[[-4.36,3.66],[-4.45,1.7]]])for(let i=0;i<12;i++)for(const side of [-1,1]){
  let t=i/12,x=a[0]+(b[0]-a[0])*t+side*.66,z=a[1]+(b[1]-a[1])*t+side*.2,h=.22+R()*.16
  cyl(x,h/2,z,.014,.02,h,'467f31',5);orb(x,h,z,.11,.07,.11,pick(['fffbea','ffd21f','7357d6','e8568c']),0);orb(x,.07,z,.16,.07,.14,'4f963c',0)}
 for(const x of [-7,-5.75])cyl(x,.9,5.75,.07,.09,1.8,'794627',8)
 for(let i=0;i<13;i++){let a=Math.PI*i/12;orb(-6.375-.64*cos(a),1.8+.5*sin(a),5.75,.17,.15,.16,pick(['4f963c','e8568c','fffbea']),0)}
 return g.finish().geometry
}
