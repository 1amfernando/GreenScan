const fs=require('fs');const acorn=require('/opt/node-tools/node_modules/acorn');
const NAMES=process.argv.slice(4);
function bodies(file){const html=fs.readFileSync(file,'utf8');const out={};const re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;let m;
 while((m=re.exec(html))){const code=m[1];if(code.trim().length<50)continue;let ast;try{ast=acorn.parse(code,{ecmaVersion:'latest',allowReturnOutsideFunction:true,allowAwaitOutsideFunction:true})}catch(e){continue}
  const walk=(n)=>{ if(!n||typeof n.type!=='string')return;
   if(n.type==='FunctionDeclaration'&&n.id){out[n.id.name]=code.slice(n.start,n.end)}
   if(n.type==='VariableDeclarator'&&n.id&&n.id.name&&n.init&&/Function|Arrow|Literal|Array|Object/.test(n.init.type)){out[n.id.name]=code.slice(n.start,n.end)}
   if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&n.left.object.name==='window'&&n.left.property.name&&n.right.type==='FunctionExpression'){out[n.left.property.name]=out[n.left.property.name]||code.slice(n.start,n.end)}
   for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v.type==='string')walk(v)} };
  ast.body.forEach(walk);}
 return out;}
const A=bodies(process.argv[2]),B=bodies(process.argv[3]);
let geaendert=0,fehlen=0;
for(const n of NAMES){ if(!(n in A)&&!(n in B)){console.log('  ? nicht gefunden:',n);fehlen++;continue}
 if(A[n]===B[n]) console.log('  = unveraendert :',n,'('+(A[n]||'').length+' Zeichen)'); else {console.log('  ! GEAENDERT    :',n,(A[n]||'').length,'->',(B[n]||'').length);geaendert++;} }
console.log('geaendert:',geaendert,'nicht gefunden:',fehlen);
