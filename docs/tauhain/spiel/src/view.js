import {landscape,plots,house,well,hive,tree,plotAngle} from './world.js'
import {bed} from './beds.js'
import {buildings} from './houses.js'
import {chunk} from './art.js'
import {stage,wild} from './rules.js'
import {meadowLand,meadowFields,flowerPath,felder,nistplatz,ausgang} from './meadow.js'
const {cos,sin,abs,hypot}=Math,clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
// Shared depth buffer for sunlight and CPU fallback.
function triangles(a,w,h,Z,proj,paint){
 let p=new Float64Array(9)
 for(let i=0;i<a.length;i+=18){
  for(let j=0;j<3;j++){let k=i+j*6;proj(a[k],a[k+1],a[k+2],p,j*3)}
  let x=p[0],y=p[1],z=p[2],X=p[3],Y=p[4],A=p[6],B=p[7],d=(X-x)*(B-y)-(Y-y)*(A-x)
  if(abs(d)<.0001)continue
  let l=Math.max(0,Math.ceil(Math.min(x,X,A))),r=Math.min(w-1,Math.max(x,X,A)),t=Math.max(0,Math.ceil(Math.min(y,Y,B))),b=Math.min(h-1,Math.max(y,Y,B))
  if(l>r||t>b)continue
  let u1=(B-y)/d,u2=(x-A)/d,v1=(y-Y)/d,v2=(X-x)/d
  for(let j=t;j<=b;j++){
   let u=(l-x)*u1+(j-y)*u2,v=(l-x)*v1+(j-y)*v2
   for(let k=l,id=j*w+l;k<=r;k++,id++,u+=u1,v+=v1){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    let depth=z+u*(p[5]-z)+v*(p[8]-z)
    if(Z[id]>depth)continue
    Z[id]=depth;if(paint)paint(i,id,1-u-v,u,v)
   }
  }
 }
}
function light(a,z){triangles(a,1280,1280,z,(x,y,v,p,j)=>{p[j]=(x+.62*y+16)*40;p[j+1]=(v-.39*y+16)*40;p[j+2]=y})}
function gpu(canvas){
 const g=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:true,alpha:false})
 if(!g)return
 const pr=g.createProgram()
 function shader(type,code){
 let sh=g.createShader(type);g.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+code);g.compileShader(sh)
 if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
 g.attachShader(pr,sh)}
 shader(g.VERTEX_SHADER,`layout(location=0) in vec3 pos; layout(location=1) in vec3 rgb; uniform vec4 cam,rot; out vec3 v,c;
 void main(){v=pos;c=rgb/255.;vec2 a=v.xz-cam.xy;float x=dot(a,vec2(rot.x,-rot.y)),z=dot(a,rot.yx);gl_Position=vec4(x*cam.z,(pos.y*rot.w-z*rot.z)*cam.w,-(z*rot.w+pos.y*rot.z)*.015,1.);}`)
 shader(g.FRAGMENT_SHADER,`in vec3 v,c;uniform highp sampler2D shadow;out vec4 result;
 void main(){vec2 uv=(v.xz+vec2(.62,-.39)*v.y+16.)/32.;float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=smoothstep(.045,.13,texture(shadow,uv+vec2(float(i),float(j))*.0012).r-v.y)/9.;
 vec3 col=c*(1.-vec3(.36,.285,.16)*s)+vec3(.008,.024,.072)*s;result=vec4(mix(col,vec3(.65,.865,.89),smoothstep(8.6,23.,length(v.xz))*.85),1.);}`)
 g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr))
 g.useProgram(pr);g.enable(g.DEPTH_TEST)
 let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t)
 for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST)
 let buffers=new Map()
 return {update(arr,z){
  for(let [a,b] of buffers)if(!arr.includes(a)){g.deleteBuffer(b);buffers.delete(a)}
  for(let a of arr)if(!buffers.has(a)){let b=g.createBuffer();buffers.set(a,b);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW)}
  g.texImage2D(g.TEXTURE_2D,0,g.R32F,1280,1280,0,g.RED,g.FLOAT,z)
 },draw(x,z,sz,w,h,c,s,e,f){
  g.viewport(0,0,canvas.width,canvas.height);g.clearColor(.65,.865,.89,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  g.uniform4f(g.getUniformLocation(pr,'cam'),x,z,2*sz/w,2*sz/h);g.uniform4f(g.getUniformLocation(pr,'rot'),c,s,e,f)
  for(let [a,b] of buffers){g.bindBuffer(g.ARRAY_BUFFER,b);for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,24,12*i)}g.drawArrays(g.TRIANGLES,0,a.length/6)}
 }}
}
function decorations(state){
 const g=chunk(281),{cube,orb,cyl,beam}=g
 let days=state.stats.days||0
 if(days){
 for(let j of [-1,1])for(let k of [-1,1])cube(-2+j*.76,.25,4.6+k*.22,.105,.51,.105,'794627')
 for(let j=-1;j<=1;j++)cube(-2,.52,4.6+.21*j,2,.1,.2,'d78b45')
 for(let j of [-1,1])cube(-2+j*.76,.72,4.85,.12,.76,.1,'814521')
 cube(-2,.96,4.85,2,.25,.13,'ce7a34')}
 if(days>=3){cyl(2,1,-3.6,.067,.08,2,'854725');cube(2,1.88,-3.6,.52,.68,.55,'ffab27');cube(2,2.24,-3.6,.72,.14,.76,'227474');orb(2,1.95,-3.315,.11,.11,.04,'412832')}
 if(days>=7)for(let x of [-5.4,5.3]){cyl(x,.77,3.6,.064,.082,1.54,'734519');cyl(x,1.54,3.6,.2,.16,.41,'ffdf5c');cyl(x,1.83,3.6,.05,.29,.22,'2e5d40')}
 if(days>=14){for(let x of [3,6])cyl(x,1.38,-4,.04,.052,2.76,'73462e');beam(3,2.72,-4,6,2.72,-4,.02,'ffffff');for(let i=0;i<9;i++){let x=3+i/3;g.tri([x,2.72,-4],[x+.31,2.72,-4],[x+.15,2.29,-4],['ff7350','fff6a1','43accc'][i%3])}}
 for(let id of state.found){
 let [x,y,z,c]=({bee:[4.9,1.88,-2.5,'ffce14'],butterfly:[3,1.31,-2,'26bbff'],ladybug:[-4,.22,3.4,'fd361f'],hedgehog:[-4,.32,2,'8b5131'],bird:[-1,1.2,5.4,'ff5c36'],snail:[1,.24,5,'c17a36']})[id]
 g.group(x,y,z,.56,()=>{orb(0,0,0,.32,.28,.39,c,1);orb(0,.02,.285,.232,.213,.253,id==='hedgehog'?'ffcfa4':'34283a',1)
 for(let j of [-1,1]){orb(.1*j,.09,.5,.038,.041,.03,'fff6d2');if(['bee','butterfly','bird'].includes(id))orb(j*.302,.14,0,.212,.083,.33,id==='bee'?'def5ff':c,1,j*.61);if(id==='ladybug')for(let k of [-1,1])orb(j*.17,.223,.11*k,.059,.04,.062,'34283a')}})
 }
 return g.finish().geometry
}
export function garden(root,state,prefs,pick,markers){
 let canvas=root.querySelector('#garden'),gl
 try{gl=gpu(canvas)}catch{let b=canvas.cloneNode();canvas.replaceWith(b);canvas=b}
 const ctx=gl?null:canvas.getContext('2d'),sky=root.querySelector('#life'),fx=sky.getContext('2d')
 // Jede Landschaft wird erst beim ersten Besuch gebaut; ihr fester Schattenwurf bleibt im Speicher.
 const lands={},shadow=new Float32Array(1280**2)
 function landFor(ort){if(!lands[ort]){const mesh=(ort==='wiese'?meadowLand():landscape()).geometry,base=new Float32Array(1280**2).fill(-30);light(mesh,base);lands[ort]={mesh,base}}return lands[ort]}
 let meshes,ort,signature='',w,h,sz,flat=false,dirty=true
 let a=0,e=0,x=0,z=0,zoom=1,T={},drag,pts=new Map()
 function center(){T={a:a-Math.atan2(sin(a),cos(a)),e:flat?Math.PI/2:h>w?.856:.675,x:0,z:0,zoom:1};dirty=true}
 function size(){w=root.clientWidth;h=root.clientHeight;sky.width=w*2;sky.height=h*2;fx.setTransform(2,0,0,2,0,0);center();e=T.e}
 size();new ResizeObserver(size).observe(root)
 function refresh(){
  let b=state(),m=b.meadow,key=JSON.stringify(b.ort==='wiese'?[b.ort,m.fields,m.nest,m.month,m.guests]:[b.ort,b.beds.map(q=>q&&[q.id,stage(q)]),b.open,b.levels,b.found,b.stats.days,m.open])
  if(ort&&ort!==b.ort)center();ort=b.ort
  if(signature!==key){signature=key;const land=landFor(ort);meshes=ort==='wiese'?[land.mesh,meadowFields(m)]:[land.mesh,buildings(b.levels).geometry,...b.beds.map((q,i)=>bed(i,q?.id||null,q?stage(q):0,i<b.open).geometry),decorations(b),...(m.open?[flowerPath()]:[])]
   shadow.set(land.base);for(let m of meshes.slice(1))light(m,shadow)
   gl?.update(meshes,shadow)}
  dirty=true
 }
 refresh()
 function point(X,Y,Z){return [w/2+sz*((X-x)*cos(a)-(Z-z)*sin(a)),h/2+sz*(((X-x)*sin(a)+(Z-z)*cos(a))*sin(e)-Y*cos(e))]}
 function draw(){
  let k=!prefs().motion?1:gl?.33:drag?1:.73
  function go(u,v){if(abs(u-v)<.001)return v;dirty=true;return u+k*(v-u)}
  dirty=false;a=go(a,T.a);e=go(e,T.e);x=go(x,T.x);z=go(z,T.z);zoom=go(zoom,T.zoom)
  sz=Math.min(w/(w<h?14.8:18.4),h/(w<h?16:13.25))*zoom*(flat?.91:1)
  let r=Math.min(prefs().quality==='eco'?1:prefs().quality==='ultra'?Math.max(1.6,devicePixelRatio):Math.max(1.18,Math.min(2,devicePixelRatio)),Math.sqrt((gl?(dirty?1700000:6400000):dirty?225000:2350000)/(w*h)))
  const W=Math.round(w*r),H=Math.round(h*r),c=cos(a),s=sin(a),u=sin(e),v=cos(e)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  if(gl)gl.draw(x,z,sz,w,h,c,s,u,v)
  else{
   let Z=new Float32Array(W*H).fill(-100),frame=ctx.createImageData(W,H),D=frame.data;D.fill(210)
   function project(X,Y,L,p,j){let t=(X-x)*s+(L-z)*c;p[j]=W/2+((X-x)*c-(L-z)*s)*sz*r;p[j+1]=H/2+(t*u-Y*v)*sz*r;p[j+2]=Y*u+t*v}
   for(let m of meshes)triangles(m,W,H,Z,project,(i,id,b,f,g)=>{
    let X=m[i]*b+m[i+6]*f+m[i+12]*g,Y=m[i+1]*b+m[i+7]*f+m[i+13]*g,L=m[i+2]*b+m[i+8]*f+m[i+14]*g
    let j=Math.round((X+.62*Y+16)*40)+1280*Math.round((L-.39*Y+16)*40),limit=Y+.063
    let l=((shadow[j]>limit)*2+(shadow[j+1281]>limit)+(shadow[j-1281]>limit)+(shadow[j+1279]>limit)+(shadow[j-1279]>limit))/6
    let fog=clamp((Math.sqrt(X*X+L*L)-8.6)/14.4,0,1);fog=fog*fog*(3-2*fog)*.85
    for(let n=0;n<3;n++)D[id*4+n]=((b*m[i+3+n]+f*m[i+9+n]+g*m[i+15+n])*(1-l*(n===0?.36:n===1?.285:.16))+l*(n===0?2:n===1?6:18))*(1-fog)+fog*(n===0?166:n===1?221:228)
    D[id*4+3]=255
   });ctx.putImageData(frame,0,0)
  }
  markers({w,h},point,flat)
 }
 function hit(px,py){
  function at(y){let U=(px-w/2)/sz,V=((py-h/2)/sz+y*cos(e))/sin(e);return [x+cos(a)*U+sin(a)*V,z+cos(a)*V-sin(a)*U]}
  let [X,Z]=at(.44)
  if(ort==='wiese'){for(let [i,[A,B]] of felder.entries())if(hypot(X-A,Z-B)<1.6)return pick('field',i)
   for(let [key,[A,B]] of [['nest',nistplatz],['exit',ausgang]])if(hypot((X-A)/(key==='nest'?2.2:1),Z-B)<1.4)return pick(key)
   return pick('clear')}
  for(let [i,[A,B]] of plots.entries())if(abs((X-A)*cos(plotAngle)-(Z-B)*sin(plotAngle))<1.45&&abs((X-A)*sin(plotAngle)+(Z-B)*cos(plotAngle))<1.34)return pick('bed',i)
  for(let [key,[A,B]] of Object.entries({house,hive,well,tree,explore:[-6,5]})){
   for(let y of [0,1,2,3]){let [U,V]=at(y);if(hypot(U-A,V-B)<(key==='house'||key==='tree'?2:1.22))return pick(key)}
  }
  pick('clear')
 }
 function scale(k){T.zoom=clamp(T.zoom*k,.76,2.52);dirty=true}
 root.oncontextmenu=e=>e.preventDefault()
 root.onpointerdown=q=>{root.setPointerCapture(q.pointerId);pts.set(q.pointerId,[q.clientX,q.clientY]);drag={x:q.clientX,y:q.clientY,pan:q.button!==0||q.shiftKey||flat,moved:pts.size>1}}
 root.onpointermove=q=>{
  if(!drag||!pts.has(q.pointerId))return
  const [oldX,oldY]=pts.get(q.pointerId);let dx=q.clientX-oldX,dy=q.clientY-oldY
  if(hypot(q.clientX-drag.x,q.clientY-drag.y)>5)drag.moved=true
  if(!drag.moved)return
  if(pts.size>1){let [X,Y]=[...pts].find(([id])=>id!==q.pointerId)[1];scale(hypot(q.clientX-X,q.clientY-Y)/Math.max(1,hypot(oldX-X,oldY-Y)));dx/=2;dy/=2}
  if(drag.pan||pts.size>1){T.x=clamp(T.x-(cos(a)*dx+sin(a)*dy/sin(e))/sz,-7,7);T.z=clamp(T.z-(cos(a)*dy/sin(e)-sin(a)*dx)/sz,-6,6)}
  else{T.a-=dx*.007;T.e=clamp(T.e+dy*.005,.46,1.27)}
  pts.set(q.pointerId,[q.clientX,q.clientY]);dirty=true
 }
 root.onpointercancel=root.onpointerup=q=>{if(drag&&!drag.moved&&q.type==='pointerup')hit(q.clientX,q.clientY);pts.delete(q.pointerId);if(!pts.size)drag=null;dirty=true}
 root.addEventListener('wheel',q=>{q.preventDefault();scale(Math.exp(-clamp(q.deltaY,-125,125)*.002))},{passive:false})
 let last=0
 function loop(ms){
  requestAnimationFrame(loop);if(document.hidden)return
  let redraw=dirty;if(dirty)draw()
  if(!redraw&&(!prefs().motion||ms-last<32))return
  last=ms;fx.clearRect(0,0,w,h)
  if(!prefs().motion)return
  let t=ms/1000
  function dot(X,Y,r,b,col,rot=0){fx.fillStyle=col;fx.beginPath();fx.ellipse(X,Y,r*sz,b*sz,rot,0,Math.PI*2);fx.fill()}
  for(let i=0;i<45;i++){
   let [p,q]=point(7*cos(i*3.12+.11*t),1+sin(i+t*.4),6*sin(i*7.43+t*.09))
   dot(p,q,.021,.021,'#fffcbeae')}
  // Auf der Wiese pendeln Bienen zwischen den Feldern, die im gezeigten Monat gleichzeitig blühen.
  const m=state().meadow,open=ort==='wiese'&&m.guests.includes('bee')?felder.filter((_,i)=>m.fields[i]&&wild(m.fields[i]).months.includes(m.month)):[]
  if(open.length>1)for(let i=0;i<6;i++){let u=(t*.22+i/6)%open.length,n=u|0,f=u-n,[A,B]=open[n],[C,D]=open[(n+1)%open.length],[p,q]=point(A+(C-A)*f,.75+sin(f*Math.PI)*.8+.08*sin(t*9+i),B+(D-B)*f)
   for(let j of [-1,1])dot(p+j*.05*sz,q-.07*sz,.06,.035,'#ffffffd0',.5*j);dot(p,q,.1,.07,'#ffc416');dot(p,q,.028,.068,'#3a2a20')}
  if(ort!=='wiese')for(let i=0;i<5;i++){
   let [p,q]=point((i%2?3:-2)+cos(i+t*.62)*1.45,1.5+.21*sin(t*2+i),1.8*sin(i*8+t*.7))
   dot(p,q,.108,.056,'#532f1b');for(let j of [-1,1])dot(p+j*.067*sz,q-.04*sz,.055,.04+.073*abs(sin(t*11+i)),i%2?'#fffde4':i===2?'#69dafa':'#ffb31c',.46*j)
  }
 }
 requestAnimationFrame(loop)
 return {mode:gl?'WebGL 2':'CPU 3D',center,refresh,zoom:scale,turn(d){T.a+=d;dirty=true},togglePlan(){flat=!flat;center();return flat},markers(){if(sz)markers({w,h},point,flat)},photo(){let link=document.createElement('a');link.href=canvas.toDataURL();link.download='Tauhain.png';link.click()}}
}
