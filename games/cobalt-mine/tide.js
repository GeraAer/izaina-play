import {distance,roomAt,rng,walkable} from './map.js'
export const ports=[
 ['沉钟楼','回声','记住三声钟，依次走过发亮的钟座','每次震荡额外打晕附近小怪'],
 ['蚌神殿','逐珠','追上移动的珍珠，贴身点亮它','每隔十秒获得护盾'],
 ['巨鲸寝宫','终钟','点亮三座盐灯，击败吞钟巨鲸','带回鲸歌'],
 ['破浪坞','摆渡','贴着纸船护送，躲开落锚','主攻每第八次命中触发舷炮'],
 ['鲸骨庭','踏浪','待在外环，翻滚穿过旋转的红浪三次','翻滚后震开近敌的飞弹'],
 ['白盐场','运盐','拾起四捧盐，回中央交货。挨打会掉落','击杀额外获得银币'],
 ['盐灯码头','归港','走进蓝门，守住三秒带走装备','点一灯开放'],
 ['海草园','雨季','靠近浇水，保持三棵幼苗同时湿润','喝药清除翻滚冷却'],
 ['沉书库','摹影','让两秒前的影子和你各站一座书台','弹反或战技命中后获得能量']
]
export const lightIds=[0,1,3,4,5,7,8]
const {cos,sin,PI}=Math
const at=(c,x,z)=>({x:c.x+x,z:c.z+z})
const circle=(c,n,r,o=0)=>Array.from({length:n},(_,i)=>at(c,r*sin(o+i*2*PI/n),-r*cos(o+i*2*PI/n)))
const emit=(s,c,value)=>s.events.push({kind:'encounter',x:c.x,z:c.z,value})
const glow=(s,c,value=1.8,element='light')=>s.events.push({kind:'element',x:c.x,z:c.z,element,value})
const injury=(s,hurt,c,r)=>{if(distance(c,s.p)<r)hurt(s,11,s.p,null,{x:c.x,z:c.z,reason:'落锚',tip:'红圈固定后，侧移避开，再追上纸船。'})}
function adversary(s,room,tag,x,z,hp){
 const c=s.m.rooms[room],max=Math.round(hp*(1+.25*(s.tier-1)+.08*s.level))
 const a={id:s.foes.length,tag,room,...at(c,x,z),max,hp:max,angle:0,wind:0,stun:0,cool:26,series:0,walk:false,flash:0,step:0}
 s.foes.push(a)
 return a
}
export function enterCity(s){
 const rooms=ports.map(([title],id)=>{
   const x=id%3*32,z=Math.floor(id/3)*32
   const links=ports.map((_,i)=>i).filter(i=>Math.abs(i%3-id%3)+Math.abs(Math.floor(i/3)-Math.floor(id/3))===1)
   const solids=[]
   for(const a of [-6,6])for(const b of [-6,6])solids.push({x:x+a,z:z+b,w:.93,d:.93})
   return {id,x,z,links,title,kind:id===2?'boss':id===6?'home':'normal',solids,theme:'cobalt',seen:id===6,rim:21}
 })
 const seed=s.m.seed
 const m=s.m={seed,rooms,h:3,w:3,start:6,boss:2,tide:1,chests:[],stairs:[],spawns:[],rocks:[],caches:[],gates:[6,4,2].map(room=>({room,...at(rooms[room],0,8),on:false}))}
 s.tide={mask:0,count:0,task:null,turn:0,times:0}
 s.floor=1;s.bestFloor=1;s.encounters=null;s.nav=17;s.foes=[]
 Object.assign(s.p,{...at(rooms[6],0,1.5),angle:Math.PI,immune:25})
 for(const c of rooms){
   if(c.id===2)continue
   const home=c.id===6
   m.chests.push({...at(c,home?1.5:4,home?.65:-2),room:c.id,starter:home,rich:!home,open:false})
   if(home)continue
   adversary(s,c.id,c.id===4||c.id===8?'elite':'guard',-4,-3,c.id===4||c.id===8?159:84)
   adversary(s,c.id,c.id%2?'bow':'guard',4,4,65)
 }
 // Inert until three beacons. Reserve the actor id across replays.
 const whale=adversary(s,2,'boss',0,0,1650)
 whale.hp=whale.max=Math.round(1650*(1+.12*s.level)*(1+.21*(s.tier-1)))
 whale.whale=1
 s.tide.whale=whale.id
}
export const seaHere=s=>roomAt(s.m,s.p)?.id
export function goal(s,id){
 const c=s.m.rooms[id]
 if(!c)return
 return {...at(c,0,0),room:id,objective:ports[id][0],color:'#ffe18e'}
}
function activate(s,id){
 s.nav=10+id
 const c=s.m.rooms[id],roll=rng(s.m.seed^id^Math.imul(++s.tide.turn,271))
 const q=s.tide.task={id,x:c.x,z:c.z,age:0,score:0,pads:[]}
 switch(id){
 case 0:
   q.pads=circle(c,3,4.2)
   q.seq=[0,1,2]
   for(let i=2;i>0;i--){const j=Math.floor(roll()*(i+1));[q.seq[i],q.seq[j]]=[q.seq[j],q.seq[i]]}
   q.wait=105;break
 case 1:q.pads=circle(c,1,4);q.angle=roll()*6.28;break
 case 3:q.pads=[at(c,0,0)];q.spots=[];break
 case 4:q.angle=0;break
 case 5:q.pads=circle(c,4,5);q.cargo=[];break
 case 7:q.pads=circle(c,3,4);for(const o of q.pads)o.water=0;break
 case 8:q.pads=[at(c,-3.7,0),at(c,3.7,0)];q.tape=[];break
 }
 emit(s,q,ports[id][2])
 return q
}
function win(s,q,give){
 const {tide:v,m}=s
 v.task=null;v.mask|=1<<q.id;v.count++;s.bag[4]++
 m.gates[0].on=true;m.gates[1].on=v.count>=2
 if(v.count===3){v.live=true;s.nav=3}
 else if(s.nav===10+q.id)s.nav=nextLight(s)
 s.p.charge=100
 s.p.hp=Math.min(s.p.max,s.p.hp+21)
 glow(s,q,5.2);emit(s,q,'点亮'+ports[q.id][0]+' · '+ports[q.id][3])
 if(v.count===2)give(s,42)
 if(v.count===5)give(s,43)
}
function testTask(s,q,hurt){
 const {id,pads:a}=q,p=s.p,t=++q.age
 const d=distance(p,q)
 switch(id){
 case 0:{
   if(t<=q.wait){
     q.shine=t%35<25?q.seq[Math.floor((t-1)/35)]:-1
     if(t%35===1)glow(s,a[q.shine],1.9)
     q.prev=a.findIndex(o=>distance(p,o)<1.4)
     return
   }
   q.shine=-1
   const k=a.findIndex(o=>distance(p,o)<1.4)
   if(k>=0&&k!==q.prev){
     if(k===q.seq[q.score]){q.score++;glow(s,a[k])}
     else{q.score=0;q.age=0;emit(s,q,'错了一声 · 再听一次')}
   }
   q.prev=k;return q.score===3
 }
 case 1:{
   q.angle+=.027
   const r=4.5+1.4*cos(t*.045)
   a[0]=at(q,sin(q.angle)*r,cos(q.angle)*r)
   if(distance(p,a[0])<1.95)q.score++
   return q.score>=90
 }
 case 3:{
   const boat=a[0]
   if(distance(p,boat)<3.2)q.score++
   const k=q.score/225
   Object.assign(boat,at(q,6.4*sin(PI*2*k),-6.4*sin(PI*k)))
   if(t%41===3)q.spots.push({...at(p,0,0),left:27,r:2.06,delay:27})
   q.spots=q.spots.filter(o=>{
     if(--o.left>0)return true
     injury(s,hurt,o,o.r);glow(s,o,2.3,'steel')
   })
   return q.score>=225
 }
 case 4:{
   q.angle+=PI/69
   const side=(p.x-q.x)*cos(q.angle)-(p.z-q.z)*sin(q.angle)
   if(d>=2.25&&d<=8.6&&side*q.last<=0&&t>(q.next||20)){
     if(p.roll){q.score++;glow(s,p,2.1,'wind')}
     else hurt(s,12,p,null,{x:q.x,z:q.z,reason:'红浪',tip:'在白圈外等红线转到身边，翻滚穿过去。'})
     q.next=t+34
   }
   q.last=side;return q.score===3
 }
 case 5:{
   if(p.flash===6&&q.cargo.length){
     const n=q.cargo.pop();a[n].taken=false;emit(s,p,'掉了一捧盐 · 回去拾起')
   }
   for(const [i,o] of a.entries())if(!o.taken&&distance(o,p)<1.48){o.taken=true;q.cargo.push(i);glow(s,o)}
   if(d<1.9&&q.cargo.length){q.score+=q.cargo.length;q.cargo=[];glow(s,q)}
   return q.score===4
 }
 case 7:{
   for(const o of a){
     o.water=distance(o,p)<1.62?Math.min(180,o.water+11):Math.max(0,o.water-1)
   }
   q.score=a.filter(o=>o.water>=36).length;return q.score===3
 }
 case 8:{
   q.tape.push(at(p,0,0))
   if(q.tape.length>60)q.echo=q.tape.shift()
   if(q.echo&&a.some((o,i)=>distance(o,p)<1.48&&distance(a[1-i],q.echo)<1.48))q.score++
   else q.score=0
   return q.score===10
 }
 }
}
export function tideStep(s,k,hit,hurt,give){
 const v=s.tide,{p,m,tick:t}=s,down=(k&(16<<17))!==0,press=down&&!v.down
 v.down=down
 if(s.done||p.hp<=0)return
 const id=seaHere(s),c=m.rooms[id]
 if(v.task&&(id!==v.task.id||distance(p,c)>11.95)){
   v.task=null;emit(s,p,'已离开灯塔 · 可回去重试')
 }
 if(!v.task&&press&&lightIds.includes(id)&&!(v.mask&1<<id)&&distance(c,p)<2.1&&!s.events.some(e=>e.kind==='chest'))activate(s,id)
 if(v.task&&testTask(s,v.task,hurt))win(s,v.task,give)
 if(v.live&&!v.won&&s.foes[v.whale].hp<=0){
   v.won=true;give(s,44);m.gates[2].on=true;s.nav=0
   emit(s,p,'钟声重回沉城 · 从北门带走鲸歌')
 }
 if((v.mask&2)&&t%300===0)s.forge.shield=Math.min(36,s.forge.shield+13)
 for(const e of s.events.slice()){
   if(e.kind==='burst'&&v.mask&1)for(const o of s.foes)if(o.hp>0&&o.tag!=='boss'&&distance(o,p)<8)o.stun=44
   if(e.kind==='hit'&&(e.source==='slash'||e.source==='bolt')&&(v.mask&8)&&++v.times%8===0){
     for(const o of s.foes)if(o.hp>0&&distance(e,o)<3.1)hit(s,o,58,'machine',true)
     glow(s,e,3.1,'fire')
   }
   if(e.kind==='dash'&&(v.mask&16))for(const b of s.shots)if(!b.friendly&&distance(b,p)<5)b.defused=true
   if(e.kind==='kill'&&(v.mask&32))s.bag[3]++
   if(e.kind==='heal'&&(v.mask&128))p.dash=0
   if((e.kind==='deflect'||e.kind==='hit'&&e.source==='element')&&(v.mask&256)&&!(v.ink>t)){
     p.charge=Math.min(100,p.charge+16);v.ink=t+21
   }
 }
}

export function routes(s){
 const v=s.tide
 const list=lightIds.filter(id=>!(v.mask&1<<id)).sort((a,b)=>distance(s.p,s.m.rooms[a])-distance(s.p,s.m.rooms[b])).map(id=>10+id)
 if(v.live&&!v.won)list.push(3)
 if(v.count)list.push(0)
 return list
}
export const nextLight=s=>routes(s)[0]??0
export const tideName=id=>id===3?'吞钟巨鲸':ports[id-10]?.[0]||'蓝门撤离'
export const nextRoute=s=>{const a=routes(s);return a[(a.indexOf(s.nav)+1)%a.length]}
export function tideTarget(s){
 const q=s.tide.task
 if(q&&s.nav===10+q.id){
   if(q.id===3||q.id===1){
     const o=q.pads[0]
     return {...goal(s,q.id),x:o.x,z:o.z,objective:q.id===3?'护送纸船':'追逐珍珠'}
   }
   return {...goal(s,q.id),x:s.p.x,z:s.p.z,objective:ports[q.id][1]}
 }
 if(s.nav===3&&s.tide.live&&!s.tide.won)return goal(s,2)
 if(s.nav>=10&&!(s.tide.mask&1<<(s.nav-10)))return goal(s,s.nav-10)
}
