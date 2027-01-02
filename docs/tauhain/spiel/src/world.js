import {chunk,cos,sin,pi,tau,tint,blend,clamp} from './art.js'
export const plotAngle=-.41
const C=cos(plotAngle),S=sin(plotAngle)
export const plots=Array.from({length:6},(_,i)=>{const x=(i%3-1)*3.05,z=i<3?-1.45:1.45;return [.76+C*x+S*z,1.64-S*x+C*z]})
export const house=[-4.17,-3.43],well=[-5.66,.43],hive=[4.69,-2.92],tree=[.33,-5.11]
export function radius(a){return 1+.029*sin(5*a+.9)+.043*sin(3*a+2)+.01*sin(11*a)}
export function shore(x,z){return Math.hypot(x/9.2,z/7.25)/radius(Math.atan2(z/7.25,x/9.2))}
export function landscape(){
const g=chunk(734),{orb,cyl,tri,quad,group,cube,beam,rand:R,pick}=g
function fir(x,z,H,y=0){
 cyl(x,y+.34*H,z,.04*H,.066*H,.68*H,'78452a',7)
 let c=pick(['187352','248056','438c39','186655'])
 for(let i=0;i<4;i++){
 let r=H*(.242-.035*i),Y=y+H*(.246+i*.159)
 for(let j=0;j<9;j++){
 let a=j*tau/9+i,b=a+tau/9,f=tint(c,1+.083*i+.21*sin(a)-.19*cos(a))
 tri([x+r*cos(a),Y,z+r*sin(a)],[x+r*cos(b),Y,z+r*sin(b)],[x,Y+.316*H,z],f,f,tint(f,i===3?1.42:.59))
 }}}
function bush(x,z,r,c,y=0){
 orb(x,y+.48*r,z,r,.88*r,r,c,1)
 for(let j=0;j<7;j++){let a=j*2.4;orb(x+.68*r*cos(a),y+r*(.35+R()*.54),z+.71*r*sin(a),r*.55,r*.5,r*.55,tint(c,.87+R()*.31),0,0,a)}
}
function crown(x,z,H,pink){
 let c=pink?'ff99b5':'7bbc30',r=H*.345
 cyl(x,H*.366,z,H*.034,H*.089,H*.735,'703c22',8)
 for(let j=0;j<7;j++){
 let a=j*tau/7,X=x+cos(a)*r*.84,Z=z+sin(a)*r*.84
 beam(x,H*.35,z,X,H*.65,Z,.15,'723a25',.09)
 bush(X,Z,r*.76,blend(c,pink?'ffd7ca':'c4dc3f',R()*.45),H*(.49+.09*R()))
 for(let i=0;i<5;i++){let d=a+R()-.5;orb(x+r*1.54*cos(d),H*(.55+.27*R()),z+r*1.54*sin(d),.105,.103,.095,pink?'ffe3e1':'f34224')}
 }
 bush(x,z,r*1.02,tint(c,1.06),H*.69)
}
quad([-42,-.67,-42],[42,-.67,-42],[42,-.67,42],[-42,-.67,42],'36c5ce','25b9ca')
for(let i=0;i<230;i++){
 let a=R()*tau,r=12.45+R()*9,x=r*cos(a),z=r*.9*sin(a)
 orb(x,-.93,z,2.85,1.44,2.5,pick(['83b943','429b5e','69b54e']),1)
 if(z>3&&x< -4&&x> -12)continue
 fir(x,z,(z>4?1.6:2.9)+R()*(z>4?2.7:3.4),.17)
}
const path=[[-6.3,5.3],[-4.36,3.66],[-4.45,1.7],[-3.18,-1.74],[-.26,-2.58],[2.21,-2.35],[4.42,-1.14],[6.17,.86]]
function dist(x,z){let m=30;for(let i=1;i<path.length;i++){let [a,b]=path[i-1],u=path[i][0]-a,v=path[i][1]-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));m=Math.min(m,Math.hypot(x-a-u*t,z-b-v*t))}return m}
function color(x,z){let n=.5+.22*sin(x*1.2+z)+.17*cos(z*2-x)+.15*sin(z*.69-x*.62)
 return blend(blend('68ae39','bddd50',n),blend('edb86b','ffe197',n),clamp((.875-dist(x,z)+.075*sin(x*5+z*2))/.45))}
function bank(i,k){let a=i*tau/128,r=radius(a)*k/33;return [9.2*r*cos(a),-.03,7.25*r*sin(a)]}
for(let i=0;i<128;i++){
 for(let j=0;j<33;j++){
 let p=bank(i,j),q=bank(i+1,j),r=bank(i+1,j+1),s=bank(i,j+1),[a,b,c,d]=[p,q,r,s].map(v=>color(v[0],v[2]))
 tri(p,q,r,a,b,c);tri(r,s,p,c,d,a)}
 let p=bank(i,33),q=bank(i+1,33),[x,,z]=p
 quad(p,q,[q[0]*1.04,-.91,q[2]*1.04],[x*1.04,-.91,z*1.04],'98764b','565848')
 if(i%2===0)orb(x*1.029,-.43,z*1.029,.39+R()*.26,.32+R()*.3,.45,tint('a6a18b',.88+R()*.3),-1,.25,i)
 if(i%4===0&&R()<.8)bush(x*.951,z*.951,.35+R()*.43,pick(['54a338','70b431','398747']))
 if(i%3===1)orb(x*1.155,-.659,z*1.155,.21,.012,.038,'acf3e3')
}
for(let [x,z,h] of [[-7,-3,3.73],[-5.86,-4.8,4.3],[-2.3,-5.94,3.46],[2.3,-5.86,3.74],[6.44,-3.85,4.06],[7.7,-2.65,3.3],[8.13,1.39,2.5],[-7.9,1.86,2.78],[-7.8,-.04,2.94],[-3.91,5.36,1.38]])fir(x,z,h)
crown(...tree,3.71,true);crown(7.24,-.59,2.87);crown(-7.12,-1.38,2.57)
for(let i=0;i<2600;i++){
 let x=R()*18-9,z=R()*14-7;if(shore(x,z)>.975)continue
 if(dist(x,z)<.55){if(i%3===0)orb(x,-.014,z,.13+R()*.156,.042,.122,pick(['ffe5a7','e3b774','f4d992']),0,0,i);continue}
 for(let k=0;k<4;k++)tri([x-.027,0,z],[x+.031,0,z+.04],[x+R()*.26-.13,.061+R()*.18,z+R()*.21-.1],'6b9d25','679f33','c9de4a')
 if(i%8===0){let color=pick(['fff9ed','ff6856','ffaa19','fffdd1','a781ff']);for(let j=0;j<5;j++){let a=j*1.257;tri([x,.15,z],[x+.111*cos(a-.48),.18,z+.111*sin(a-.48)],[x+.111*cos(a+.48),.18,z+.111*sin(a+.48)],color)}orb(x,.178,z,.038,.036,.038,'ffc331')}
}
for(let [x,z] of [[4.9,4],[6.2,3],[.35,6.18],[-2.6,5.89],[3.8,-4.66],[-6.96,2],[6,-1.3],[-1.32,-4.98]])bush(x,z,.631,'55a533')
for(let [x,z] of [[7.2,5.98],[-2.44,8.1],[9.4,-3.25],[4.84,-7.95]])for(let i=0;i<7;i++){
 let X=x+R()*1.5-.75,Z=z+R()-.5;cyl(X,-.635,Z,.212,.21,.019,'80c84d',10)
 if(i%3===0)orb(X,-.57,Z,.151,.131,.154,'ff94ca',1)}
for(let [x,z] of [[-4.88,3.14],[6.66,-.12],[-2.96,5.22],[3.62,-4.67]])for(let j=0;j<3;j++){
 let X=x+.28*j,Z=z+.18*sin(j*4)
 cyl(X,.108,Z,.054,.081,.26,'ffefcf',7);orb(X,.27,Z,.165,.118,.165,'fa4023',1);orb(X,.365,Z,.052,.03,.045,'fffbe8')}
for(let [x,z,a,n] of [[-3.75,5.37,-.32,4],[4.8,4.96,.78,2],[-7,2.6,-.75,1],[2.86,-4.25,-.131,3],[5.89,-3.94,-1.23,2]])group(x,0,z,a,()=>{
 for(let j=0;j<=n;j++){cube(j,.4,0,.154,.82,.151,'ad6529');cyl(j,.835,0,.11,.13,.092,'e59d51',7)}
 for(let y of [.31,.59])cube(n/2,y,0,n,.115,.08,'d78c47')})
group(-7.65,0,6.63,-.817,()=>{for(let j=-10;j<=10;j++){
 let z=j*.32,h=.398*(1-z*z/10.24)
 cube(0,h,z,2.113,.172,.302,j%3?'cf8b4b':'e39f52',.087*z)
 for(let x of [-.936,.936])if(j%2===0){
 cube(x,h+.12,z,.15,1.32,.14,'72402a');cyl(x,h+.82,z,.124,.122,.091,'ce8745')
 if(j<10)for(let y of [.32,.67])beam(x,h+y,z,x,y+.398*(1-(z+.64)**2/10.24),z+.64,.061,'e4a154')
 }}})
return g.finish()
}
