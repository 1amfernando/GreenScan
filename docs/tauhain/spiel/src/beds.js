import {chunk,cos,sin,tau,tint} from './art.js'
import {plots,plotAngle} from './world.js'
const greens=['397f37','4f963c','6aad43','2f7138','8dbb45'],wood=['99562b','ad6b37','85502e']
export function bed(index,species,stage=3,open=true){
 const g=chunk(9137+index*719+(species?.length||0)*29+stage*31),{group,spot,cube,orb,cyl,tri,rand:R,pick}=g
 const s=Math.max(0,Math.min(3,stage|0)),scale=[.3,.55,.78,1][s],[x,z]=plots[index]
 group(x,0,z,plotAngle,()=>{
 spot(0,0,1.7,.48,1.2);cube(0,.02,0,2.42,.12,2.16,'60402a')
 for(const side of [-1,1]){for(let row=0;row<2;row++){let y=.10+row*.125;cube(side*1.255,y,0,.105,.12,2.38,pick(wood));cube(0,y,side*1.125,2.58,.12,.105,pick(wood))}for(const zz of [-1.08,1.08]){cube(side*1.255,.16,zz,.18,.32,.18,'80502f');orb(side*1.255,.245,zz,.035,.035,.035,'e5bd78',0)}}
 cube(0,.285,0,2.39,.095,2.09,'352d25');for(let i=0;i<45;i++)orb((R()-.5)*2.25,.33,(R()-.5)*1.95,.04+R()*.08,.018,.05,pick(['45372a','51402d','302b25']),0)
 if(!open){for(let i=0;i<30;i++){let a=R()*tau,r=R();orb(cos(a)*r,.40,sin(a)*r,.15,.12,.13,pick(greens),0)}for(let xx of [-.7,.7]){cyl(xx,.5,-.8,.02,.03,.36,'a5743e',6);cube(xx,.56,-.8,.32,.22,.05,'d5ad70')}return}
 if(!species){for(let zz of [-.65,0,.65])for(let xx of [-.8,-.4,0,.4,.8])orb(xx,.36,zz,.13,.035,.1,'67533a',0);return}
 const cover=(px,pz,w)=>{orb(px,.40,pz,w,.12,w*.8,pick(greens),0);for(let j=0;j<5;j++){let a=tau*j/5+R(),l=w*(.7+R()*.4);orb(px+cos(a)*l*.45,.43,pz+sin(a)*l*.4,l*.62,.06,l*.3,pick(greens),0,0,-a)}}
 const grid=(cols,rows,count)=>{let a=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)a.push([(c+.5)/cols*1.9-.95+(R()-.5)*.12,(r+.5)/rows*1.6-.8+(R()-.5)*.12]);return a.slice(0,count)}
 if(species==='sunflower')for(const [px,pz] of grid(3,2,s===0?4:s===1?5:6)){let h=(.5+R()*.08)*scale/.3;cyl(px,.37+h*.47,pz,.03,.045,h*.9,'427d36',7);for(let k=0;k<7;k++){let a=k*2.4;orb(px+cos(a)*.2,.4+h*(.2+k*.08),pz+sin(a)*.16,.23,.07,.13,pick(greens),0,0,-a)}cover(px,pz,.34);if(s>=2)group(px,.37+h,pz,.4,()=>{orb(0,0,0,.19,.19,.11,'754328',1);for(let i=0;i<15;i++){let t=i*tau/15;orb(.3*cos(t),.3*sin(t),0,.163,.079,.069,'ffcf18',0,t)}},1,-.69)}
 else if(species==='lavender')for(const [px,pz] of grid(4,3,12)){cover(px,pz,.25);if(s>=2)for(let k=0;k<5;k++){let top=.4+.315*scale/.3;cyl(px+(R()-.5)*.16,(top+.4)/2,pz+(R()-.5)*.16,.018,.022,top-.4,'45813c',5);for(let j=0;j<9;j++)orb(px+(R()-.5)*.08,.43+j*(top-.44)/9,pz+(R()-.5)*.08,.05,.045,.05,pick(['8052c1','9b68d7','b187e5']),0)}}
 else if(species==='pumpkin')for(const [px,pz] of grid(3,2,6)){cover(px,pz,.34);if(s>=2){let r=.14*scale/.3;orb(px,.39+r*.64,pz,r,r*.83,r,pick(['e67519','f28a1f','d85d13']),1);for(let j=0;j<6;j++){let a=tau*j/6;orb(px+cos(a)*r*.45,.39+r*.67,pz+sin(a)*r*.45,r*.22,r*.66,r*.23,'ffad36',0,0,-a)}}}
 else for(const [px,pz] of grid(5,3,20)){cover(px,pz,.24);if(species==='carrot'&&s>0){orb(px,.395,pz,.15*scale,.19*scale,.15*scale,'fa7924',1);for(let j=-1;j<=1;j++)orb(px+j*.06,.41+.22*scale,pz,.05,.19*scale,.055,pick(greens),0,-j*.52)}
 if(species==='mushroom'&&s>0){cyl(px,.46,pz,.055,.073,.22,'ffe5bd',8);orb(px,.575,pz,.19*scale,.135*scale,.19*scale,'ca895d',1)}
 if(species==='blueberry'&&s>=2)for(let j=0;j<3;j++)orb(px+.085*cos(j*2),.51+.04*j,pz+.085*sin(j*2),.095,.09,.095,pick(['484598','373673','666bb7']),1)
 if(species==='strawberry'&&s>=2&&R()>.45)orb(px,.48,pz,.105,.14,.105,'df3330',1);if((species==='poppy'||species==='edelweiss')&&s>=2){for(let j=0;j<7;j++){let a=tau*j/7;orb(px+cos(a)*.08,.55,pz+sin(a)*.08,.07,.03,.04,species==='poppy'?'eb3540':'fff8e6',0)}orb(px,.57,pz,.04,.04,.04,'d9b848',0)}}
 })
 return g.finish()
}
