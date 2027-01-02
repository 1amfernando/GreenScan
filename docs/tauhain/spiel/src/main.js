import {ArrowLeft,Camera,Volume2,VolumeX,Settings,Pencil,Plus,Minus,X,Crosshair,Box,Grid2X2,Check,Lock,Sun,Wind,CloudRain,Download,Upload,CircleHelp,House,Droplets,Fence,Leaf,Waves,Trees,Mountain,Flower2,ChevronRight,Maximize,Minimize} from 'lucide'
import {XP,harvestXp,crops,animals,routes,fresh,restore,tick,level,progress,capacity,stage,missions,weather,upgrade,yieldOf,act,growTime,visitors,opening,task,gaps,wild,wildArten,guest,gebiet,gebiete} from './rules.js'
import {laden,KEYS} from './speicher.js'
import {felder,bauplatz,gastplatz,farbe} from './landschaft.js'
import {symbole} from './icons.js'
import {garden} from './view.js'
import {plots} from './world.js'
import {clamp} from './art.js'
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],now=Date.now
const hud=$('#hud'),sheet=$('#sheet'),veil=$('#veil'),tip=$('#tip'),pins=$('#pins'),notice=$('#notice')
const STORE=KEYS.v2,OPTIONS=KEYS.options,SCAN=KEYS.scan
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const emoji={poppy:'🌺',pumpkin:'🎃',mushroom:'🍄‍🟫',blueberry:'🫐',edelweiss:'🌼',butterfly:'🦋',bee:'🐝',bumblebee:'🐝',wildbee:'🐝',beetle:'🪲',ladybug:'🐞',hedgehog:'🦔',bird:'🐦',snail:'🐌'}
function svg(icon,n=22){return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon.map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`}
const assel=`<svg class="emoji" viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="17" rx="13" ry="9" fill="#9a9ea8" stroke="#3a3d45" stroke-width="1.5"/><path d="M9 9.5v15M13 8.2v17.6M17 8v18M21 8.6v16.8M25 11v12M4 14l-3-4M4 20l-3 4" fill="none" stroke="#3a3d45" stroke-width="1.3"/></svg>`
const art=i=>i==='assel'?assel:typeof i==='number'?`<i class="art"><svg viewBox="0 0 48 48" aria-hidden="true">${symbole[i]}</svg></i>`:`<span class="emoji">${emoji[i]}</span>`
const qty=(i,n)=>`<span class="qty">${art(i)}${n}</span>`
const dur=t=>{let n=Math.ceil(t/1000);return n>=3600&&n%3600===0?n/3600+' Std.':n>=60?Math.floor(n/60)+' Min. '+(n%60?n%60+' Sek.':''):n+' Sek.'}
const countdown=end=>{let t=Math.max(0,Math.ceil((end-now())/1000));return !t?'Bereit':(t>=3600?Math.floor(t/3600)+':':'')+String(Math.floor(t/60)%60).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
const timer=end=>`<span data-time="${end}">${countdown(end)}</span>`
const button=(k,l,c='primary',d=false,t='')=>`<button class="${c}" data-action="${k}" ${d?'disabled':''} ${t?`aria-label="${esc(t)}" title="${esc(t)}"`:''}>${l}</button>`
const bar=v=>`<div class="bar"><i style="width:${clamp(v)*100}%"></i></div>`
const line=(t,b)=>`<span class="rowtext"><b>${t}</b><small>${b}</small></span>`
const card=(t,b='')=>`<div class="card discovered">${t}<small>${b}</small></div>`
const row=(ic,t,b,k,end=svg(ChevronRight,18),c='')=>button(k,ic+line(t,b)+end,'row '+c)
const shop={bed:['Sechstes Beet',Fence],well:['Brunnen',Droplets],hive:['Bienenstand',Flower2],house:['Gartenhaus',House]}
const MONATE=['Jan','Feb','März','April','Mai','Juni','Juli','Aug','Sept','Okt','Nov','Dez']
// Eigene Symbole je Lebensform: Blüte, Pilz, Moos.
const blume=(id,n=34)=>{const c=farbe(id),r='stroke="#315233" stroke-width=".8"',cat=wild(id).cat
 const form=cat==='pilz'?`<path d="M-3 1h6l1 9h-8z" fill="#f4ead2" ${r}/><path d="M-11 1Q-10-10 0-10T11 1Z" fill="${c}" ${r}/>`:cat==='moos'?[[-5,4,5],[5,4,5],[0,-1,6.5],[0,6,5]].map(([x,y,k])=>`<circle cx="${x}" cy="${y}" r="${k}" fill="${c}" ${r}/>`).join(''):[0,1,2,3,4,5].map(i=>`<circle cx="${(6*Math.cos(i*1.047)).toFixed(1)}" cy="${(6*Math.sin(i*1.047)).toFixed(1)}" r="4.6" fill="${c}" ${r}/>`).join('')+'<circle r="3.6" fill="#f3a712"/>'
 return `<svg width="${n}" height="${n}" viewBox="-12 -12 24 24" aria-hidden="true">${form}</svg>`}
const spanne=a=>a.months.length===12?'ganzes Jahr':a.months.length>1?MONATE[a.months[0]-1]+' bis '+MONATE[a.months.at(-1)-1]:MONATE[a.months[0]-1]
const names={coins:'Münzen',wood:'Holz',water:'Wasser'}
let s=fresh(),prefs={motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,quality:'auto',sound:true},g,modal=null,pending=null,saved=true,broken=false,status='neu',timeout,plan=false,context,selected='',lastPhase='',newTrip=false
function load(){
 try{const r=laden(localStorage);s=r.state;status=r.status;broken=!r.writable
 const o=JSON.parse(localStorage.getItem(OPTIONS)||'{}')
 for(const k of ['sound','motion'])if(typeof o[k]==='boolean')prefs[k]=o[k]
 if(['eco','auto','ultra'].includes(o.quality))prefs.quality=o.quality
 }catch{saved=false}
}
function save(){if(!broken)try{localStorage.setItem(STORE,JSON.stringify(s));localStorage.setItem(OPTIONS,JSON.stringify(prefs));saved=true}catch{saved=false}}
function say(t,ms=2750){clearTimeout(timeout);notice.textContent=t;notice.hidden=false;timeout=setTimeout(()=>notice.hidden=true,ms)}
function fx(type){
 if(!prefs.sound)return
 try{context??=new AudioContext();context.resume();let t=context.currentTime,o=context.createOscillator(),v=context.createGain()
 o.frequency.value=type==='water'?725:432;o.frequency.exponentialRampToValueAtTime(type?1150:275,t+.099);v.gain.value=.038;v.gain.exponentialRampToValueAtTime(.0001,t+.15);o.connect(v);v.connect(context.destination);o.start();o.stop(t+.16)}catch{}
}
function renderHud(){
 let ready=missions(s).filter(m=>m.value>=m.goal&&!m.claimed).length
 const land=gebiet(s.ort),z=land&&s.gebiete[land.id],tools=land?[['ort/garten',2,'Garten'],['land',0,'Felder'],['bau',6,land.bautenName],['album',3,'Artenbuch']]:[['plant',0,'Pflanzen'],['water',1,'Giessen'],['build',2,'Bauen'],['album',3,'Artenbuch'],['explore',4,'Erkunden']]
 const ziel=nextChapter(),goalKey=land?(z.done?'map':'land'):ziel?'chapter/'+ziel.g.id:'map'
 const goalText=land?(z.done?land.ziel.kurz:'Ziel'):ziel?(ziel.c.ready?'Neu: '+ziel.g.name:'Kapitel '+ziel.kapitel+' · '+ziel.c.tasks.filter(t=>t.done).length+'/'+ziel.c.tasks.length):'Orte'
 hud.innerHTML=button('profile',`<span class="star">${art(11)}<b>${level(s)}</b></span><span class="player">${esc(s.name)} ${svg(Pencil,14)}${bar(progress(s).ratio)}</span>`,'profile glass')+
 `<div class="resources">${[['coins',8],['water',9],['wood',10]].map(([k,i])=>button('resource/'+k,art(i)+(s[k]>9999?Math.floor(s[k]/1000)+'k':s[k])+(k==='water'?'<small>/'+capacity(s)+'</small>':''),'resource glass',false,names[k]+' · '+s[k])).join('')}</div>
 <div class="system">${returnToApp()?button('backApp',svg(ArrowLeft),'round',false,'Zurück zu GreenScan'):button('sound',svg(prefs.sound?Volume2:VolumeX),'round',false,prefs.sound?'Ton ausschalten':'Ton einschalten')}${button('settings',svg(Settings),'round',false,'Einstellungen')}</div>
 ${button(goalKey,svg(land||!ziel?Flower2:Leaf,18)+goalText,'goal glass')}
 ${s.gebiete.wiese.open?button('map',svg(Trees,20),'round travel',false,'Orte wechseln'):''}
 ${land?`<div class="month glass" role="group" aria-label="Monat in dieser Landschaft">${button('month/'+(z.month-1),'‹','',z.month<=land.monate[0],'Früherer Monat')}<b aria-live="polite">${MONATE[z.month-1]}</b>${button('month/'+(z.month+1),'›','',z.month>=land.monate.at(-1),'Späterer Monat')}</div>`:''}
 ${land?'':button('quests',art(missions(s).every(m=>m.claimed)&&!s.daily.chest?6:5)+'Aufträge'+(ready?'<span class="badge">'+ready+'</span>':''),'quest')}
 <div class="maptools">${button('plan',svg(plan?Box:Grid2X2,20)+(plan?'3D':'2D'),'round mode')+button('center',svg(Crosshair),'round',false,'Garten zentrieren')}<div class="zoom glass">${button('in',svg(Plus),'',false,'Vergrössern')+button('out',svg(Minus),'',false,'Verkleinern')}</div></div>
 <nav class="tools glass">${tools.map(([a,i,t])=>button(a,art(i)+t+(a==='explore'&&s.trip&&s.trip.end<=now()?'<span class="badge">!</span>':''),'tool '+(a===selected?'on':''))).join('')}</nav>`
 $('#game').classList.toggle('off',!prefs.motion)
 const marker=([x,y,z],html,i='')=>`<div class="marker" data-i="${i}" data-x="${x}" data-y="${y}" data-z="${z}">${html}</div>`
 if(land){
  pins.innerHTML=felder.map(([x,y],i)=>{const a=z.fields[i]&&wild(z.fields[i]);return marker([x,.9,y],button('field/'+i,a?blume(a.id,28):svg(Plus),'pin',false,a?'Feld '+(i+1)+': '+a.name:'Feld '+(i+1)+' besiedeln'),i)}).join('')+
  marker([bauplatz[0],1,bauplatz[1]],button('bau',svg(z.bauten.length?Check:House),'pin '+(z.bauten.length?'':'gold'),false,land.bautenName))+
  z.guests.map(id=>{const [x,y,w]=gastplatz[id];return marker([x,y+.35,w],button('guest/'+id,art(id),'pin guest',false,guest(id).name+' ist zu Besuch'))}).join('')
  g?.markers();return}
 pins.innerHTML=s.beds.map((b,i)=>{
 let free=!b,lock=i>=s.open,ripe=b&&stage(b)===3,clock=b&&!ripe&&b.watered
 if(clock&&!plan&&selected!=='water')return ''
 let icon=free?svg(Plus):ripe?art(7):clock?timer(b.end):art(9)
 let title=lock?'Sechstes Beet freischalten':free?'Beet '+(i+1)+' bepflanzen':crops[b.id].name+(ripe?' ernten':clock?' ansehen':' giessen')
 const [x,z]=plots[i]
 return marker([x,b?.id==='sunflower'?1.98:b?1.04:.44,z],button((free||clock?'bed/':ripe?'harvest/':'waterOne/')+i,icon,'pin '+(lock?'gold':clock?'clock':''),false,title),i)
 }).join('')
 g?.markers()
}
function movePins(v,project){for(let el of pins.children){const [X,Y]=project(+el.dataset.x,+el.dataset.y,+el.dataset.z);el.style.transform=`translate(${X}px,${Y}px)`;el.hidden=Y<60||Y>v.h-42}}
function setTool(k='',t=''){selected=k;tip.hidden=!t;tip.innerHTML=esc(t)+button('clear',svg(X,18),'');renderHud()}
function show(type,arg,refresh=false){
 let scroll=refresh?$('.content')?.scrollTop||0:0
 let [name,ic,body]=panel(type,arg)
 modal={type,arg};notice.hidden=true
 sheet.innerHTML=`<header>${Array.isArray(ic)?svg(ic,26):art(ic)}<h2>${name}</h2>${button('close',svg(X),'close',false,'Schliessen')}</header><div class="content">${body}</div>`
 veil.hidden=sheet.hidden=false
 for(let el of [hud,pins,$('#scene'),tip])el.inert=true
 $('.content').scrollTop=scroll;$('.close').focus({preventScroll:true})
}
function close(){modal=null;veil.hidden=sheet.hidden=true;sheet.innerHTML='';for(let el of [hud,pins,$('#scene'),tip])el.inert=false}
function requestBed(i){let b=s.beds[i];if(i>=s.open)return show('upgrade','bed');if(!b)return show('seeds',i);if(stage(b)===3)return perform('harvest',i);if(selected==='water'&&!b.watered)return perform('water',i);show('crop',i)}
function pick(key,i){if(modal)return;if(key==='clear')return setTool();if(key==='exit')return dispatch('ort/garten');if(key==='field')return show('field',i);if(key==='bed')return requestBed(i);if(key in shop)return show('upgrade',key);show(key)}
function perform(type,arg){
 let born=s.found.length,before=level(s),r=act(s,type,arg)
 if(!r.ok){say(r.message);return false}
 save();fx(type);close();setTool();g.refresh()
 if(type==='mission')show('quests')
 else if(type==='chest')show('tree')
 else if(type==='plant'&&s.found.length>born)show('visitor',animals.filter(a=>s.found.slice(born).includes(a.id)))
 else say((before<level(s)?'Stufe '+level(s)+' erreicht! ':'')+r.message)
 return true
}
function arrivals(born){const neu=s.gebiete[s.ort].guests.slice(born);if(neu.length)say(neu.map(id=>guest(id).name).join(' und ')+' ist zu Besuch. Tippe auf den Gast.',5000)}
const stack=t=>'<div class="stack">'+t+'</div>'
const rows=mode=>stack(s.beds.map((b,i)=>i>=s.open?row(svg(Fence),'Sechstes Beet','Freischalten','upgrade/bed',qty(8,20)):!b?row(art(0),'Beet '+(i+1),'Frei zum Bepflanzen','bed/'+i):row(art(crops[b.id].icon),crops[b.id].name,'Beet '+(i+1)+' · '+timer(b.end),(stage(b)===3?'harvest/':mode==='water'&&!b.watered?'waterOne/':'crop/')+i,stage(b)===3?art(7):b.watered?svg(Check):qty(9,1))).join(''))
const wide=(k,t)=>button(k,t,'primary wide')
function panel(type,arg){
 let i=+arg,b=s.beds[i],lv=level(s),w=weather(s),wx=card(w.name,w.bonus)
 switch(type){
 case 'profile':return ['Mein Garten',11,card('Stufe '+lv+' · '+(progress(s).ueber?progress(s).ueber+' XP darüber':progress(s).xp+' / 100 XP'),s.stats.harvested+' Ernten · '+s.found.length+' Gäste')+wx+`<div class="spread"><input id="name" maxlength="18" aria-label="Gartenname" value="${esc(s.name)}">${button('rename','Speichern')}</div><h3>Alle Beete</h3>`+rows()]
 case 'resource':return [names[arg],{coins:8,water:9,wood:10}[arg],card(s[arg]+' '+names[arg],{coins:'Ernte Pflanzen und erfülle Aufträge, um Saatgut und Gebäude zu finanzieren.',wood:'Sammle Holz auf Erkundungen und aus der Tagestruhe.',water:'Der Brunnen liefert alle '+dur(120000/s.levels.well)+' einen Tropfen.'}[arg])+wide({coins:'quests',wood:'explore',water:'upgrade/well'}[arg],'Mehr erfahren')]
 case 'plant':return ['Pflanzen',0,'<p>Ernte reife Beete mit dem Korb. Danach kannst du sie neu bepflanzen.</p>'+rows()]
 case 'water':return ['Giessen',1,card('Wasser · '+s.water+'/'+capacity(s),'Ein Tropfen verkürzt die Restzeit einmalig um 40 %. Auch ohne Giessen wächst alles weiter.')+rows('water')]
 case 'seeds':return ['Beet '+(i+1)+' bepflanzen',0,`<div class="spread">Saatgut wählen ${qty(8,s.coins)}</div>`+stack(Object.entries(crops).map(([id,c])=>{
 let locked=c.level>lv,v=visitors(s,i,id).map(x=>animals.find(a=>a.id===x).name)
 return row(art(c.icon),c.name,locked?'Ab Stufe '+c.level:[dur(growTime(s,id)),harvestXp(s,id)+' XP',...v].join(' · '),locked?'species/'+id:'sow/'+i+'/'+id,locked?svg(Lock,17):c.price?qty(8,c.price):'Gratis',v.length&&!locked?'discovered':'')
 }).join(''))+'<p>Grün markierte Arten locken einen neuen Gast an.</p>']
 case 'crop':{
 if(!b)return panel('seeds',i)
 let c=crops[b.id]
 return ['Beet '+(i+1),c.icon,`<div class="hero">${art(c.icon)}<strong>${c.name}</strong><i>${c.latin}</i></div><div class="card"><div class="spread">Ernte in ${timer(b.end)}</div><div data-grow="${i}">${bar((now()-b.start)/(b.end-b.start))}</div><div class="spread">Aktueller Ertrag ${qty(8,yieldOf(s,i))}</div></div>`+(stage(b)===3?wide('harvest/'+i,'Jetzt ernten'):b.watered?card('Bereits gegossen','Deine Pflanze wächst auch bei geschlossener App weiter.'):wide('waterOne/'+i,'Giessen · 40 % weniger Restzeit'))+'<p>Verschiedene Arten in den Nachbarbeeten erhöhen den Ertrag.</p>'+button('species/'+b.id,'Im Artenbuch ansehen','soft wide')]}
 case 'build':return ['Bauen',2,`<div class="spread">Vorrat ${qty(8,s.coins)} ${qty(10,s.wood)}</div>`+stack(Object.entries(shop).map(([k,[n,ic]])=>{let u=upgrade(s,k);return row(svg(ic),n,k==='bed'?s.open+'/6 Beete':'Stufe '+s.levels[k]+'/3','upgrade/'+k,u?qty(8,u.coins)+(u.wood?qty(10,u.wood):''):svg(Check))}).join('')+wide('explore','Holz sammeln'))]
 case 'upgrade':{
 let [n,ic]=shop[arg],u=upgrade(s,arg)
 return [n,ic,card({house:'Pro Stufe 20 % mehr XP bei der Ernte.',well:'Zwei zusätzliche Tropfen Kapazität und schnellere Regeneration.',hive:'Jede Stufe bringt 15 % mehr Münzen pro Ernte.',bed:'Ein weiteres Beet für neue Pflanzenpaare.'}[arg])+stack((u?`<div class="spread">Kosten ${qty(8,u.coins)} ${qty(10,u.wood)}</div><div class="spread">Vorrat ${qty(8,s.coins)} ${qty(10,s.wood)}</div>`+wide('buy/'+arg,arg==='bed'?'Beet freischalten':'Jetzt ausbauen'):'Vollständig ausgebaut')+button('build','Alle Bauprojekte','soft wide'))]}
 case 'quests':{
 let ms=missions(s),n=ms.filter(m=>m.claimed).length
 return ['Tagesaufträge',5,wx+card('Ernte-Erfahrung heute: '+Object.values(s.daily.xp).reduce((a,b)=>a+b,0)+' / '+XP.tag+' XP','Jede Art bringt am Tag höchstens '+XP.art+' XP. Mischkultur lohnt sich.')+ms.map(m=>`<div class="card"><div class="spread">${m.name} ${qty(8,m.reward)}</div>${bar(m.value/m.goal)}<div class="spread">${m.value}/${m.goal}${m.claimed?'Abgeholt':m.value>=m.goal?button('mission/'+m.id,'Abholen'):button(m.id==='water'?'water':'plant','Los','soft')}</div></div>`).join('')+`<div class="row discovered">${art(6)}${line('Tagestruhe','25 Münzen · 2 Holz')}${s.daily.chest?svg(Check):button('chest',n===3?'Öffnen':n+'/3','primary',n<3)}</div>`+button('tree','Dein Lebensbaum','soft wide')]}
 case 'tree':return ['Dein Lebensbaum',0,card(s.stats.days+' Gartentag'+(s.stats.days===1?'':'e'),'Jede Tagestruhe zählt einmal. Pausen kosten dich keinen Fortschritt.')+stack(['Gartenbank','Nistkasten','Gartenlaternen','Wimpelkette'].map((n,i)=>{let d=[1,3,7,14][i];return `<div class="row">${svg(s.stats.days>=d?Check:Lock)}${line(n,s.stats.days>=d?'Im Garten':'Ab Gartentag '+d)}</div>`}).join('')+wide('quests','Tagesaufträge'))]
 case 'explore':{
 let r=routes.find(x=>x.id===s.trip?.id),done=r&&s.trip.end<=now()
 return ['Erkunden',4,r?`<div class="hero">${art(4)}<b>${r.name}</b>${timer(s.trip.end)}</div><div data-trip>${bar(1-(s.trip.end-now())/1000/r.seconds)}</div><div class="spread">Ausbeute ${qty(10,r.wood)} ${qty(8,r.coins)}</div>`+wide(done?'return':'close',done?'Ausbeute abholen':'Im Garten weiterspielen'):'<p>Wähle eine Route. Dein Team sammelt auch bei geschlossener App weiter.</p>'+stack(routes.map((r,j)=>row(svg([Waves,Trees,Mountain][j]),r.name,lv<r.level?'Ab Stufe '+r.level:dur(r.seconds*1000),lv<r.level?'profile':'go/'+r.id,lv<r.level?svg(Lock):qty(10,r.wood)+qty(8,r.coins))).join(''))]}
 default:return meadowPanel(type,arg)||extraPanel(type,arg)
 }
}

function meadowPanel(type,arg){
 const m=s.meadow,i=+arg
 switch(type){
 case 'chapter':{const g=gebiet(arg),c=opening(s,arg),genug=s.coins>=c.cost.coins&&s.wood>=c.cost.wood,kap=g.kapitel-1
  return ['Kapitel '+kap,0,`<p>${g.oeffnen.text}</p>`+stack(c.tasks.map(t=>`<div class="row ${t.done?'discovered':''}">${svg(t.done?Check:Lock)}${line(t.label,t.nutzen)}<b>${t.value}/${t.goal}</b></div>`).join(''))+`<div class="spread">${g.oeffnen.knopf} ${qty(8,c.cost.coins)} ${qty(10,c.cost.wood)}</div>`+button(c.done?'ort/'+g.id:'open/'+g.id,c.done?g.name+' besuchen':!c.ready?'Noch nicht bereit':genug?g.oeffnen.knopf:'Münzen oder Holz fehlen','primary wide',!c.done&&(!c.ready||!genug))]}
 case 'map':return ['Orte',4,stack([row(svg(House),'Garteninsel','Kapitel 1',s.ort==='garten'?'close':'ort/garten'),...gebiete.map(g=>{const z=s.gebiete[g.id];return row(svg(g.id==='wald'?Trees:Flower2),g.name,'Kapitel '+g.kapitel+(z.done?' · '+g.ziel.kurz:z.open?' · offen':''),z.open?(s.ort===g.id?'close':'ort/'+g.id):'chapter/'+g.id,z.open?(z.done?svg(Check):svg(ChevronRight,18)):svg(Lock))})].join(''))]
 case 'land':{const g=gebiet(s.ort),z=s.gebiete[s.ort],t=task(s,g.id),offen=t.offen||[]
  return [g.name,0,card('Nächstes Ziel',t.text+(offen.length?' '+g.ziel.lueckeText+': '+offen.map(n=>MONATE[n-1]).join(', ')+'.':''))+stack(z.fields.map((id,j)=>{const a=id&&wild(id);return row(a?blume(id):svg(Plus),a?a.name:'Feld '+(j+1),a?g.feld.zeit+': '+spanne(a):g.feld.frei,'field/'+j)}).join(''))+`<p>Gäste: ${z.guests.length}/${g.gaeste.length}</p>`]}
 case 'field':{const g=gebiet(s.ort),z=s.gebiete[s.ort]
  return ['Feld '+(i+1),0,`<p>${g.feld.frage}</p>`+stack(Object.entries(g.arten).map(([id,price])=>{const a=wild(id);return row(blume(id),a.name,`<i>${a.latin}</i> · ${g.feld.zeit}: ${spanne(a)}`,'wild/'+i+'/'+id,z.fields[i]===id?svg(Check):price?qty(8,price):'Gratis')}).join(''))]}
 case 'bau':{const g=gebiet(s.ort),z=s.gebiete[s.ort],fehlt=Object.entries(g.bauten).some(([k,b])=>!z.bauten.includes(k)&&s.wood<b.wood)
  return [g.bautenName,2,'<p>'+(z.bauten.length?'Das andere kannst du jederzeit dazubauen.':g.frage)+'</p>'+stack(Object.entries(g.bauten).map(([k,b])=>row(svg(k==='hecke'||k==='totholz'?Trees:Leaf),b.name,b.text,z.bauten.includes(k)?'land':'nestBuild/'+k,z.bauten.includes(k)?svg(Check):qty(10,b.wood))).join(''))+`<div class="spread">Vorrat ${qty(10,s.wood)}</div>`+(fehlt?'<p>Holz sammelst du im Garten unter «Erkunden».</p>':'')]}
 case 'guest':{const g=guest(arg);return [g.name,0,`<div class="hero">${art(g.id)}<strong>${g.name}</strong></div>`+card('Was den Besuch angelockt hat',g.warum)+'<p>Das ist eine Spielregel und keine Naturkunde.</p>'+button('close','Zurück','primary wide')]}
 }
}
function extraPanel(type,arg){
  const cropCount=Object.keys(crops).length
  const albumTabs=`<div class="tabs">${button('album','Flora '+s.collection.length+'/'+cropCount,type==='album'?'active':'')}${button('visitors','Tiere '+(s.found.length+landGuests().filter(([g,o])=>o.guests.includes(g.id)&&!s.found.includes(g.id)).length)+'/'+(animals.length+landGuests().length),type==='visitors'?'active':'')}</div>`
  switch(type){
    case 'album':
      return ['Artenbuch',3,albumTabs+`<p>Die erste Ernte jeder Art färbt ihren Eintrag ein.</p><div class="albumgrid">${Object.entries(crops).map(([id,c])=>{
        const has=s.collection.includes(id)
        return button('species/'+id,art(c.icon)+c.name+(has?svg(Check,18):c.level>level(s)?svg(Lock,15):''),'species '+(has?'discovered':'missing'))
      }).join('')}</div><h3>Deine Gartenbesucher</h3><p>Bestimmte Nachbarn locken neue Tiere an.</p>${button('visitors','Pflanzenpaare entdecken','soft wide')}`]
    case 'visitors':return ['Artenbuch',3,albumTabs+`<p>Pflanze die beiden Arten direkt nebeneinander oder hintereinander. Beim ersten Besuch gibt es Münzen.</p><div class="stack">${animals.map(a=>{
      const has=s.found.includes(a.id)
      return `<div class="row ${has?'discovered':''}">${art(a.id)}${line(a.name,a.needs.map(k=>crops[k].name).join(' + '))}${has?svg(Check):qty(8,a.reward)}</div>`
    }).join('')+landGuests().map(([g,o])=>{const has=o.guests.includes(g.id);return `<div class="row ${has?'discovered':''}">${art(g.id)}${line(g.name,o.name)}${has?svg(Check):qty(8,g.reward)}</div>`}).join('')}</div>`]
    case 'species':{
      const c=crops[arg],friends=animals.filter(a=>a.needs.includes(arg)),has=s.collection.includes(arg)
      return [c.name,c.icon,`<div class="hero">${art(c.icon)}<b><i>${c.latin}</i></b><small>${has?'Geerntet und im Artenbuch erfasst':level(s)<c.level?'Saatgut ab Stufe '+c.level:'Noch nicht geerntet'}</small></div>
      <div class="card"><div class="spread"><span>Wachstumszeit heute</span><b>${dur(growTime(s,arg))}</b></div><div class="spread"><span>Saatgut</span>${qty(8,c.price)}</div><div class="spread"><span>Grundertrag</span><div class="line">${qty(8,c.coins)} +${Math.min(c.xp,XP.art)} XP</div></div></div>
      ${friends.length?`<h3>Passende Nachbarn</h3><div class="stack">${friends.map(a=>row(art(a.id),crops[a.needs.find(k=>k!==arg)].name,'Lockt an · '+a.name,'visitors')).join('')}</div>`:''}
      <h3>Artenbuch</h3>${button('album','Alle Arten','soft wide')}`]
    }
    case 'visitor':
      return ['Neuer Besuch!',3,arg.map(a=>`<div class="hero">${art(a.id)}<strong>${a.name}</strong><span>${a.needs.map(id=>crops[id].name).join(' + ')}</span>${qty(8,a.reward)}<small>Im Artenbuch eingetragen</small></div>`).join('')+button('close','Zurück in den Garten','primary wide')]
    case 'settings':{
      const toggle=(key,title)=>`<div class="spread"><b>${title}</b>${button('toggle/'+key,'','switch '+(prefs[key]?'on':''),false,title+(prefs[key]?' ausschalten':' einschalten'))}</div>`
      return ['Einstellungen',Settings,`<div class="card">${toggle('sound','Klangeffekte')}\n${toggle('motion','Animationen')}</div>
      <div class="spread" style="margin-bottom:8px"><b>Auflösung</b><small>${g.mode}</small></div><div class="tabs">${[['eco','Sparsam'],['auto','Auto'],['ultra','Ultra']].map(([k,l])=>button('quality/'+k,l,prefs.quality===k?'active':'')).join('')}</div>
      <div class="stack">${row(svg(Camera),'Gartenfoto','Ansicht als PNG sichern','photo')+row(svg(CircleHelp),'Spielhilfe','Steuerung und Gartenregeln','help')}
      ${row(svg(Download),'Spielstand sichern',saved&&!broken?'Lokal gespeichert · JSON exportieren':'Nur in dieser Sitzung · bitte exportieren','export')}
      ${row(svg(Upload),'Spielstand laden','Sicherung von einem anderen Gerät','import')}
      ${hasOld()?row(svg(Download),'Alten Garten sichern','Unveränderter Stand vor dem Umzug','exportOld'):''}
      ${document.fullscreenEnabled?row(svg(document.fullscreenElement?Minimize:Maximize),'Vollbild',document.fullscreenElement?'Vollbild verlassen':'Bildschirm ausfüllen','full'):''}
      ${returnToApp()?row(svg(Leaf),'Zu GreenScan','Garten speichern und zurückkehren','backApp'):''}</div>
      <div class="center" style="margin-top:15px"><small>GreenScan · Tauhain, Kapitel 1 bis 3</small></div>`]
    }
    case 'importConfirm':return ['Garten übernehmen?',Upload,`<p>Die Sicherung ersetzt den Garten auf diesem Gerät. Sichere ihn bei Bedarf zuerst.</p>${card(esc(pending.name)+' · Stufe '+level(pending),pending.stats.harvested+' Ernten · '+pending.found.length+' Gäste')}<div class="stack">${button('confirm','Spielstand übernehmen','primary wide')}${button('export','Aktuellen Garten sichern','soft wide')}${button('close','Abbrechen','soft wide')}</div>`]
    case 'help':return ['Spielhilfe',CircleHelp,`<h3>Deine erste Ernte</h3><p>Tippe auf den Korb über den Rüebli. Wähle dann das leere Beet und pflanze Erdbeeren neben die Sonnenblumen. So lockst du eine Biene an.</p><h3>Deine Kamera</h3><p>Ziehe zum Drehen und Neigen. Mit zwei Fingern verschiebst und zoomst du. Am PC funktionieren Mausrad, rechte Maustaste zum Verschieben sowie die Pfeiltasten für die Drehung. Die Zielscheibe setzt die Ansicht zurück.</p><h3>Garten ausbauen</h3><p>Tippe auf ein Gebäude oder auf «Bauen». Aufträge und Erkundungen bringen Holz und Münzen. Das Wetter im Spiel wechselt täglich.</p><h3>Wachstum und Speichern</h3><p>Deine Pflanzen wachsen nach der Gerätezeit. Ohne Wasser brauchen sie länger. Dein Garten bleibt in diesem Browser gespeichert. Für ein anderes Gerät kannst du ihn als Datei mitnehmen.</p>${button('settings','Zu den Einstellungen','soft wide')}`]
  }
}
// Gäste der offenen Landschaften, die es nicht schon im Garten gibt.
const landGuests=()=>gebiete.filter(g=>s.gebiete[g.id].open).flatMap(g=>g.gaeste.filter(x=>!animals.some(a=>a.id===x.id)).map(x=>[x,{name:g.name,guests:s.gebiete[g.id].guests}]))
function nextChapter(){const g=gebiete.find(g=>!s.gebiete[g.id].open);return g&&{g,c:opening(s,g.id),kapitel:g.kapitel-1}}
const hasOld=()=>{try{return localStorage.getItem(KEYS.v1)!==null}catch{return false}}
function returnToApp(){return location.pathname.startsWith('/assets/tauhain/')}
function exportGame(text=JSON.stringify(s,null,2),name='Tauhain-'+s.day+'.json'){
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
  const link=document.createElement('a');link.href=url;link.download=name
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
$('#file').addEventListener('change',async e=>{
  pending=null
  try{
    const file=e.target.files[0];if(!file)return
    if(file.size>65536)throw Error('Datei zu gross')
    pending=restore(JSON.parse(await file.text()));show('importConfirm')
  }catch{say('Ungültige Sicherung. Dein Garten bleibt unverändert.',4000)}
  finally{e.target.value=''}
})
function dispatch(key){
  const [cmd,arg,id]=key.split('/')
  const i=Number(arg)
  const refresh=()=>{save();renderHud();show('settings',null,true);g.refresh()}
  switch(cmd){
    case 'sound':prefs.sound=!prefs.sound;fx();save();renderHud();say(prefs.sound?'Klangeffekte an':'Klangeffekte aus',1350);return
    case 'close':close();return
    case 'clear':setTool();return
    case 'center':g.center();return
    case 'plan':plan=g.togglePlan();renderHud();say(plan?'Draufsicht · Ziehen zum Verschieben':'3D · Ziehen zum Drehen',1600);return
    case 'in':g.zoom(1.23);return
    case 'out':g.zoom(.81);return
    case 'bed':requestBed(i);return
    case 'harvest':perform('harvest',i);return
    case 'waterOne':perform('water',i);return
    case 'sow':perform('plant',{i,id});return
    case 'buy':if(perform('upgrade',arg)&&arg==='bed')show('seeds',5);return
    case 'mission':case 'chest':case 'return':perform(cmd,arg);return
    case 'go':perform('explore',arg);return
    case 'plant':{
      const free=s.beds.slice(0,s.open).flatMap((p,j)=>p?[]:[j])
      if(free.length===1)return show('seeds',free[0])
      show('plant');return
    }
    case 'water':{
      const active=s.beds.filter(p=>p&&!p.watered&&stage(p)<3)
      if(!active.length||!s.water||modal)return show('water')
      setTool(selected==='water'?'':'water',selected==='water'?'':'Tippe auf einen Tropfen zum Giessen.')
      return
    }
    case 'rename':{
      const name=$('#name').value.trim();if(!name)return say('Bitte gib einen Gartennamen ein.')
      s.name=name.slice(0,18);save();close();renderHud();say('Dein Garten heisst jetzt '+s.name+'.');return
    }
    case 'toggle':prefs[arg]=!prefs[arg];refresh();if(arg==='sound')fx();return
    case 'quality':prefs.quality=arg;refresh();return
    case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>say('Vollbild ist hier nicht verfügbar.'));close();return
    case 'photo':close();g.photo();return
    case 'export':exportGame();return
    case 'exportOld':exportGame(localStorage.getItem(KEYS.v1),'Tauhain-vor-dem-Umzug.json');return
    case 'open':if(perform('open',arg))show('chapter',arg);return
    case 'ort':perform('ort',arg);return
    case 'field':show('field',i);return
    case 'wild':{const born=s.gebiete[s.ort].guests.length;if(perform('sow',{i,id}))arrivals(born);return}
    case 'nestBuild':{const born=s.gebiete[s.ort].guests.length;if(perform('build',arg))arrivals(born);return}
    case 'month':if(act(s,'month',i).ok){save();g.refresh();renderHud()}return
    case 'import':$('#file').click();return
    case 'confirm':if(pending){s=pending;pending=null;broken=false;save();close();g.refresh();setTool();say('Garten übernommen.')}return
    case 'backApp':if(returnToApp()){save();location.assign('/')}return
    default:fx();show(cmd,arg)
  }
}
document.addEventListener('click',e=>{
  if(e.target===veil)return close()
  const btn=e.target.closest('[data-action]');if(!btn||btn.disabled)return
  dispatch(btn.dataset.action)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(modal)close();else setTool();return}
  if(modal){
    if(e.key==='Enter'&&e.target.id==='name')dispatch('rename')
    if(e.key==='Tab'){
      const items=[...sheet.querySelectorAll('button:not(:disabled),input')],a=items[0],b=items[items.length-1]
      if(e.shiftKey&&document.activeElement===a){b.focus();e.preventDefault()}
      else if(!e.shiftKey&&document.activeElement===b){a.focus();e.preventDefault()}
    }
    return
  }
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(!g)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){g.turn(e.key==='ArrowLeft'?-.17:.17);e.preventDefault()}
  if(['+','=','-','0'].includes(e.key))dispatch(e.key==='0'?'center':e.key==='-'?'out':'in')
  if(s.ort!=='garten'){if(/^[1-4]$/.test(e.key))show('field',+e.key-1)}
  else if(/^[1-6]$/.test(e.key))requestBed(+e.key-1)
})
function heartbeat(){
  if(!g||document.hidden)return
  const old=s.day,water=s.water;tick(s)
  const phase=s.ort+s.beds.map(b=>b?stage(b):'x').join(''),over=Boolean(s.trip&&s.trip.end<=now())
  const change=lastPhase!==phase||newTrip!==over||old!==s.day||s.water!==water
  if(change){
    if(old!==s.day||s.water!==water)save()
    if(over&&!newTrip)say('Dein Gartenteam ist zurück.')
    lastPhase=phase;newTrip=over;renderHud();g.refresh()
    if(modal&&['explore','crop','plant','water','quests','profile','seeds','chapter'].includes(modal.type))show(modal.type,modal.arg,true)
  }
  for(const el of all('[data-time]'))el.textContent=countdown(+el.dataset.time)
  const prog=$('[data-grow]')
  if(prog){
    const b=s.beds[+prog.dataset.grow]
    if(b)prog.querySelector('i').style.width=(clamp((now()-b.start)/(b.end-b.start))*100)+'%'
  }
  if(s.trip&&$('[data-trip] i')){
    const r=routes.find(x=>x.id===s.trip.id)
    $('[data-trip] i').style.width=clamp(1-(s.trip.end-now())/(r.seconds*1000))*100+'%'
  }
}
function scan(latin){
  if(typeof latin!=='string'||latin.length>100)return false
  const r=act(s,'scan',latin)
  if(r.ok){save();renderHud();say(r.message)}
  return r.ok
}
function start(){
  load();save()
  g=garden($('#scene'),()=>s,()=>prefs,pick,movePins)
  renderHud();heartbeat()
  setInterval(heartbeat,1000)
  document.addEventListener('visibilitychange',heartbeat)
  window.addEventListener('pageshow',heartbeat)
  window.addEventListener('greenscan:species',e=>scan(e.detail?.latin))
  window.addEventListener('storage',e=>{
    if(e.key===STORE&&e.newValue)try{s=restore(JSON.parse(e.newValue));close();setTool();g.refresh()}catch{}
  })
  try{
    const entry=JSON.parse(sessionStorage.getItem(SCAN)||'null')
    if(entry){sessionStorage.removeItem(SCAN);if(Math.abs(now()-entry.at)<86400000)scan(entry.latin)}
  }catch{}
  if(status==='neuer')say('Dein Garten stammt aus einer neueren Version. Er bleibt unverändert, hier wird nicht gespeichert.',9000)
  else if(status==='unspeicherbar')say('Der Umzug konnte nicht gespeichert werden. Dein alter Garten ist unverändert, bitte exportieren.',9000)
  else if(broken)say('Spielstand nicht lesbar. Das Original bleibt erhalten, hier wird nicht gespeichert.',7200)
  else if(!saved)say('Speichern blockiert. Sichere deinen Garten über die Einstellungen.',6000)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{$('#loading').hidden=true}))
}
try{start()}catch(e){console.error(e);$('#loading').innerHTML='<strong>Tauhain</strong><span>Der Garten konnte nicht geladen werden. Öffne das Spiel in einem aktuellen Browser.</span>'}

