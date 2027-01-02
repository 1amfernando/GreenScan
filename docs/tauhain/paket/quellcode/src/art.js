import {Matrix4,Vector3,Quaternion,Euler,BoxGeometry,CylinderGeometry,IcosahedronGeometry,SphereGeometry,TorusGeometry} from 'three';
export const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
export function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export function rgb(c){if(typeof c!=='string')return c;let n=parseInt(c,16);return [n>>16,n>>8&255,n&255]}
export function tint(c,a){return rgb(c).map(v=>v*a)}
export function blend(a,b,t){return rgb(a).map((v,i)=>v*(1-t)+rgb(b)[i]*t)}
const cache=new Map(),pos=new Vector3(),rot=new Quaternion(),e=new Euler(),sc=new Vector3(),up=new Vector3(0,1,0)
function mesh(key,create){
 if(!cache.has(key)){
 let obj=create(),p=obj.index?obj.toNonIndexed():obj
 let a=p.attributes.position.array,n=p.attributes.normal.array
 if(key==='o0')n=a.map((v,i)=>v*.8+n[i]*.2)
 cache.set(key,[a,n]);obj.dispose();p.dispose()}
 return cache.get(key)
}
export function chunk(seed=1){
 let parent=new Matrix4(),local=new Matrix4(),world=new Matrix4(),rand=rng(seed),buf=new Float32Array(262144),k=0
 function grow(n){if(k+n>=buf.length){const b=new Float32Array(buf.length*2);b.set(buf);buf=b}}
 function matrix(x,y,z,w,h,d,a,b,c){local.compose(pos.set(x,y,z),rot.setFromEuler(e.set(a,b,c,'YXZ')),sc.set(w,h,d))}
 function emit([p,n],color){
  grow(p.length*2)
  const m=world.multiplyMatrices(parent,local).elements,c=rgb(color)
  let u=m[0],v=m[1],w=m[2],a=m[4],b=m[5],d=m[6],f=m[8],g=m[9],h=m[10]
  let U=Math.hypot(u,v,w)||1,V=Math.hypot(a,b,d)||1,W=Math.hypot(f,g,h)||1
  const A=(-.5*u+.806*v+.315*w)/U,B=(-.5*a+.806*b+.315*d)/V,C=(-.5*f+.806*g+.315*h)/W
  for(let i=0;i<p.length;i+=3){
   let x=p[i],y=p[i+1],z=p[i+2],l=n[i]*A+n[i+1]*B+n[i+2]*C,top=v/U*n[i]+b/V*n[i+1]+g/W*n[i+2]
   let L=.78+.25*Math.max(0,l)+.11*Math.min(0,l)+.094*top+.096*Math.min(0,y-.15)
   buf[k++]=x*u+y*a+z*f+m[12];buf[k++]=x*v+y*b+z*g+m[13];buf[k++]=x*w+y*d+z*h+m[14]
   buf[k++]=c[0]*L+4*l;buf[k++]=c[1]*L+8*(1-L);buf[k++]=c[2]*L+31*(1-L)
  }
 }
 function cube(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){matrix(x,y,z,w,h,d,rx,ry,rz);emit(mesh('b',()=>new BoxGeometry()),c)}
 function orb(x,y,z,w,h,d,c,t=0,rz=0,ry=0,rx=0){matrix(x,y,z,w,h,d,rx,ry,rz);emit(mesh('o'+t,()=>new IcosahedronGeometry(1,Math.max(0,t))),c)}
 function tube(r,n){return mesh('t'+r+','+n,()=>new CylinderGeometry(r,1,1,n))}
 function cyl(x,y,z,t,r,h,c,n=10,rx=0,rz=0,ry=0){matrix(x,y,z,r,h,r,rx,ry,rz);emit(tube(t/r,n),c)}
 function beam(x,y,z,a,b,d,w,c,t=w,n=7,sq=false){let v=new Vector3(a-x,b-y,d-z),h=v.length();local.compose(pos.set((x+a)/2,(y+b)/2,(z+d)/2),rot.setFromUnitVectors(up,v.normalize()),sc.set(w,h,sq?t:w));emit(sq?mesh('b',()=>new BoxGeometry()):tube(t/w,n),c)}
 function ring(x,y,z,r,t,c,rx=pi/2,ry=0,n=16){matrix(x,y,z,r,r,r,rx,ry,0);emit(mesh('r'+t/r+','+n,()=>new TorusGeometry(1,t/r,6,n)),c)}
 function group(x,y,z,a,fn,s=1,ax=0,az=0){let old=parent;matrix(x,y,z,s,s,s,ax,a,az);parent=new Matrix4().multiplyMatrices(old,local);fn();parent=old}
 function tri(a,b,c,A,B=A,C=A){grow(18);let j=0;for(let p of [a,b,c]){pos.fromArray(p).applyMatrix4(parent);buf[k++]=pos.x;buf[k++]=pos.y;buf[k++]=pos.z;buf.set(rgb([A,B,C][j++]),k);k+=3}}
 function quad(a,b,c,d,col,end=col){tri(a,b,c,col,col,end);tri(a,c,d,col,end,end)}
 return {group,cube,orb,cyl,beam,ring,spot(){},tri,quad,rand,pick:a=>a[Math.floor(rand()*a.length)],finish:()=>({geometry:buf.slice(0,k),shade:[]})}
}
