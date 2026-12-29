import {cadenceCounter} from './cadence.js'
import {branchWeapons} from './branch-weapons.js'
import {legacyWeapons} from './legacy-weapons.js'
import {raidWeapons} from './raid-weapons.js'
import {heldOath,advanceOath,useOath,breakOath} from './oaths.js'
import {engrave,reactionName} from './reactions.js'
import {distance,walkable} from './map.js'
import {weapons,ripostes} from './weapons.js'
import {inflict,chill,prepareVolley} from './forge-combat.js'
import {hasRelic} from './relics.js'
import {evoke} from './keepsakes.js'
import {disciplineMeter,disciplines,earnDiscipline,spendDiscipline} from './discipline.js'

const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const near=(s,o,r,fn)=>{for(const e of s.foes)if(e.hp>0&&distance(o,e)<r)fn(e)}
const shield=(s,n)=>s.forge.shield=Math.min(36,s.forge.shield+n)
const heal=(p,n)=>{if(p.hp>0)p.hp=Math.min(p.max,p.hp+n)}
const charge=(p,n)=>p.charge=Math.min(100,p.charge+n)
const announce=(s,value)=>s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value})
const branch=branchWeapons({fx,announce,bolt,clearPath,pin})
const legacy=legacyWeapons({fx,announce,clearPath,pin,heal})
const raid=raidWeapons({fx,announce,bolt,clearPath,pin})
function fx(s,o,r,w,from,element=w.element){
 s.events.push({kind:'element',weapon:w.id,x:o.x,z:o.z,value:r,element,fromX:from?.x,fromZ:from?.z})
}
function push(s,o,a,d){
 for(let i=0;i<d;i+=.16){
   const x=o.x+Math.sin(a)*.16,z=o.z+Math.cos(a)*.16
   if(!walkable(s.m,x,z))break
   o.x=x;o.z=z
 }
}
function closest(s,o,r,test){
 let t
 for(const e of s.foes)if(e.hp>0&&(!test||test(e))){
   const d=distance(o,e)
   if(d<r){t=e;r=d}
 }
 return t
}
function zone(s,o,w,r,damage,n=1,delay=1,period=12,type='blast'){
 s.weaponState.zones.push({x:o.x,z:o.z,r,damage,n,at:s.tick+delay,period,type,id:w.id})
 fx(s,o,r,w)
 // The placement cue precedes damage. Reserve the thunder for the zone tick.
 if(type==='hammer')s.events.at(-1).charging=true
}
// Displacement follows a clear, body-width path, including the end points.
// Sampling with padding also respects stair locks and low cover.
function clearPath(s,a,b){
 const n=Math.max(1,Math.ceil(distance(a,b)/.16))
 for(let i=0;i<=n;i++){
   if(!walkable(s.m,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 }
 return true
}
function hook(s,w,hit){
 const {p}=s
 const target=closest(s,p,11.01,e=>{
   const a=angle(p,e)-p.angle,d=distance(p,e)
   return !e.ward&&d<=11&&Math.cos(a)>.72&&Math.abs(Math.sin(a))*d<(e.tag==='boss'?1.95:1.15)&&clearPath(s,p,e)
 })
 if(!target)return false
 const heavy=target.tag==='elite'||target.tag==='boss'
 const mover=heavy?p:target,fixed=heavy?target:p
 const gap=target.tag==='boss'?2.45:1.65
 fx(s,target,1.2,w,p)
 push(s,mover,angle(mover,fixed),Math.max(0,distance(p,target)-gap))
 if(heavy)p.immune=Math.max(p.immune,12)
 else pin(target,23)
 fx(s,mover,1.8,w)
 hit(s,target,heavy?52:30,'element',true,angle(p,target))
 announce(s,heavy?'绞盘 · 飞身近敌':'绞盘 · 收锚')
 return true
}
// The field renderer already has a cross and a beacon. These are pickups
// and fixed marks, so they never run the shrine or coil damage pulse.
function marker(s,o,w,star){
 const zones=s.weaponState.zones,key=star?'star':'bud',period=star?150:210
 const active=zones.filter(z=>z[key])
 if(active.length>=(star?2:3))zones.splice(zones.indexOf(active[0]),1)
 const r=star?1.9:1.42
 zones.push({x:o.x,z:o.z,id:w.id,r,type:star?'coil':'shrine',[key]:true,period,at:s.tick+period})
 const other=star&&active.at(-1)
 fx(s,o,r,w,other&&clearPath(s,o,other)?other:null)
}
function sow(s,e,hops){
 const v=s.weaponState,seeds=v.seeds??=[]
 const old=seeds.find(q=>q.id===e.id)
 if(old){
   old.at=s.tick+120
   if(!old.hops){old.hops=hops;old.jump=s.tick+12}
 }else seeds.push({id:e.id,at:s.tick+120,jump:s.tick+12,hops})
}
function growSeeds(s){
 const {weaponState:v,tick:t}=s,w=weapons[34]
 // Each seed passes its remaining jumps to a single neighbour. New hosts
 // wait twelve frames before the next transfer, even on a lethal hit.
 for(let i=v.seeds.length-1;i>=0;i--){
   const q=v.seeds[i],e=s.foes.find(u=>u.id===q.id)
   if(!e||q.at<t){v.seeds.splice(i,1);continue}
   if(q.hops&&(t>=q.jump||e.hp<=0)){
     const u=closest(s,e,4.6,u=>!u.ward&&distance(e,u)<4.6&&!v.seeds.some(seed=>seed.id===u.id)&&clearPath(s,e,u))
     if(u){
       sow(s,u,q.hops-1);q.hops=0
       inflict(s,u,'poison',7,4);fx(s,u,1,w,e)
     }else q.jump=t+12
   }
   if(e.hp<=0){marker(s,e,w,false);v.seeds.splice(i,1)}
   else if((q.at-t)%24===0)fx(s,e,.76,w)
 }
}
function harvest(s,w,hit){
 const {weaponState:v,p}=s
 let count=0
 for(let i=(v.seeds?.length||0)-1;i>=0;i--){
   const q=v.seeds[i],e=s.foes.find(u=>u.id===q.id)
   if(!e||e.hp<=0||e.ward||q.at<s.tick||distance(p,e)>17)continue
   v.seeds.splice(i,1);count++
   marker(s,e,w,false)
   hit(s,e,43,'element',true,angle(p,e))
 }
 if(count)announce(s,'催芽 × '+count+' · 靠近绿芽回血')
 return count
}
function stoke(s,w){
 const {weaponState:v,tick:t}=s
 if(v.heatAt===t||v.heat===3)return
 v.heatAt=t;v.heat=(v.heat||0)+1
 const full=v.heat===3
 v.heatUntil=t+(full?30:120)
 fx(s,s.p,full?2.1:.8,w,null,full?'light':'fire')
 if(full)announce(s,'满炉 · 一秒内右键喷发')
}
function vent(s,w,hit){
 const {weaponState:v,p}=s,heat=v.heat,full=heat===3
 const range=full?9:4+heat,width=full?1.58:1.05
 for(let d=1;d<=range;d+=1.4){
   const o=point(p,p.angle,d)
   if(!clearPath(s,p,o))break
   fx(s,o,width,w,p)
 }
 near(s,p,range,e=>{
   const a=angle(p,e)-p.angle
   if(e.ward||Math.cos(a)<=0||Math.abs(Math.sin(a))*distance(p,e)>width||!clearPath(s,p,e))return
   inflict(s,e,'burn',full?16:9,3)
   if(full)pin(e,16)
   hit(s,e,full?108:16+heat*15,'element',true,p.angle)
 })
 v.heat=v.heatUntil=0
 announce(s,full?'开炉 · 白焰贯穿':'开炉 · 提前排热')
}
function exchange(s,w,hit,stars){
 const [a,b]=stars,dx=b.x-a.x,dz=b.z-a.z
 fx(s,a,a.r,w,b);fx(s,b,b.r,w,a)
 for(const e of s.foes){
   if(e.hp<=0||e.ward)continue
   const da=distance(e,a),db=distance(e,b),atStar=Math.min(da,db)<a.r
   const k=Math.max(0,Math.min(1,((e.x-a.x)*dx+(e.z-a.z)*dz)/(dx*dx+dz*dz||1)))
   if(!atStar&&Math.hypot(e.x-a.x-k*dx,e.z-a.z-k*dz)>1.13)continue
   const from=da<db?a:b,to=da<db?b:a
   if(!clearPath(s,from,e))continue
   if(atStar&&e.tag!=='boss'){
     const end={x:e.x+to.x-from.x,z:e.z+to.z-from.z}
     if(clearPath(s,e,end)){e.x=end.x;e.z=end.z;pin(e,17)}
   }
   hit(s,e,atStar?69:47,'element',true,angle(from,to))
 }
 s.weaponState.zones=s.weaponState.zones.filter(z=>!z.star)
 announce(s,'移星 · 双梭交剪')
}
function bolt(s,w,shot,a,dmg,count=0,side=false,origin=s.p){
 const b=shot(s,origin,a,true,dmg,!!count,side)
 b.weapon=w.id;b.owner=s.p.slot
 b.limit=count+(side?0:s.forge.pierce)
 if(b.limit)b.struck=[]
 return b
}
// Copy only the trigger pull. Extra arrows, ricochets and the discipline's
// automated turret must never overwrite a position in the three-shot reel.
function recordEcho(s){
 const {p,weaponState:v}=s,marks=v.echoMarks??=[]
 if(marks.length===3)marks.shift()
 marks.push({x:p.x,z:p.z,a:p.angle})
}
function deployEcho(s,w,retry){
 const {weaponState:v,tick:t}=s,marks=v.echoMarks
 if(marks?.length!==3)return retry('先用主攻记录三发 · '+(marks?.length||0)+'/3')
 if(marks.some(q=>!walkable(s.m,q.x,q.z,0)))return retry('旧射位被挡住了 · 重新射击')
 const echoes=v.echoes??=[]
 for(let i=0;i<3;i++){
   const q=marks[2-i]
   echoes.push({...q,born:t,fire:t+5+i*6})
   fx(s,q,.73,w)
 }
 marks.length=0
 return true
}
function stepEcho(s,shot){
 const {weaponState:v,tick:t}=s,w=weapons[37]
 for(let i=v.echoes.length-1;i>=0;i--){
   const q=v.echoes[i]
   if(t>=q.fire+8||!walkable(s.m,q.x,q.z,0)){v.echoes.splice(i,1);continue}
   if(t!==q.fire)continue
   const b=bolt(s,w,shot,q.a,52,12,true,q)
   b.machine=b.echo=true
   v.echoUntil=t+b.life
   s.events.push({kind:'bolt',x:q.x,z:q.z,weapon:w.id,angle:q.a,empowered:true})
 }
 // The normal shot loop checks the endpoint. Sweep the interior too so a
 // thin rail entering the path after deployment can still block the shot.
 if(v.echoUntil>=t)for(const b of s.shots)if(b.echo){
   for(let i=0;i<8;i++)if(!walkable(s.m,b.x+b.vx*i/8,b.z+b.vz*i/8,0)){
     // Keep the impact point for the same wall sparks as an ordinary bolt.
     b.x+=b.vx*i/8;b.z+=b.vz*i/8;b.defused=true;break
   }
 }
}
function resetEcho(s){
 const v=s.weaponState
 if(v.echoMarks)v.echoMarks.length=0
 if(v.echoes){
   v.echoes.length=0;v.echoUntil=0
   for(const b of s.shots)if(b.echo)b.defused=true
 }
}
// One round per thrust, even when the spear skewers a whole column.
function reloadMast(s,w){
 const v=s.weaponState
 if(v.loadedAt===s.tick||v.shells===2)return
 v.loadedAt=s.tick;v.shells=(v.shells||0)+1
 fx(s,s.p,.56,w,null,'light')
 if(v.shells===2)announce(s,'炮膛已满 · 右键轰退')
}
function fireMast(s,w,hit){
 const {p,weaponState:v}=s,a=p.angle,dx=Math.sin(a),dz=Math.cos(a)
 v.shells--
 // Trace the centreline independently of enemy order. The shell bursts
 // against cover, or on the last body it passes in open space.
 let end=p,last=0
 for(let i=1;i<=75;i++){
   const o=point(p,a,i*.16)
   if(!walkable(s.m,o.x,o.z))break
   end=o
 }
 const range=distance(p,end)
 near(s,p,range+1,e=>{
   const x=e.x-p.x,z=e.z-p.z,d=x*dx+z*dz
   if(e.ward||d<0||d>range||Math.abs(x*dz-z*dx)>(e.tag==='boss'?1.6:.92)||!clearPath(s,p,e))return
   last=Math.max(d,last)
   inflict(s,e,'burn',10,3);hit(s,e,36,'element',true,a)
 })
 if(last&&range>11.99)end=point(p,a,last)
 fx(s,end,2.7,w,p)
 near(s,end,2.7,e=>{
   if(e.ward||!clearPath(s,end,e))return
   pin(e,12);hit(s,e,38,'element',true,angle(end,e))
 })
 const from={x:p.x,z:p.z}
 push(s,p,a+Math.PI,2.56)
 p.immune=Math.max(p.immune,7)
 fx(s,p,.78,w,from,'wind')
}
function stitchedFoes(s){
 const v=s.weaponState
 if(!v.stitches?.length||v.seamUntil<s.tick)return []
 return v.stitches.map(id=>s.foes.find(e=>e.id===id&&e.hp>0&&!e.ward)).filter(Boolean)
}
function sew(s,w,e,amount,hit){
 const v=s.weaponState,group=[e]
 while(group.length<3){
   const other=closest(s,e,4.6,u=>!u.ward&&!group.includes(u)&&distance(e,u)<4.6&&clearPath(s,e,u))
   if(!other)break
   group.push(other)
   fx(s,other,.65,w,e)
   // Element damage cannot trigger another stitch.
   hit(s,other,Math.round(amount*.45),'element',true,angle(e,other))
 }
 v.stitches=group.filter(u=>u.hp>0).map(u=>u.id)
 v.seamUntil=s.tick+120
 if(v.stitches.length===1)fx(s,group.find(u=>u.hp>0),.78,w)
}
function snip(s,w,hit){
 const v=s.weaponState,group=stitchedFoes(s)
 if(!group.length||group.some(e=>distance(s.p,e)>13||!clearPath(s,s.p,e)))return false
 const c={x:0,z:0}
 for(const e of group){c.x+=e.x/group.length;c.z+=e.z/group.length}
 if(!clearPath(s,s.p,c)||!group.every(e=>clearPath(s,e,c)))return false
 v.stitches=[]
 fx(s,c,1.9,w)
 for(const e of group){
   const a=angle(e,c)
   fx(s,e,1.05,w,c)
   if(e.tag!=='boss'){
     push(s,e,a,Math.max(0,distance(e,c)-.38))
     pin(e,16)
   }
   hit(s,e,group.length===1?86:58,'element',true,a)
 }
 announce(s,group.length===1?'剪雨 · 穿心':'剪雨 · 收线 × '+group.length)
 return true
}
function turnSun(q){
 if(!q.back){q.back=true;q.seen=[]}
}
function stepSun(s,q,hit){
 const {p,tick:t,weaponState:v}=s,w=weapons[40]
 const returning=q.recall!=null,age=t-q.born,elapsed=returning?t-q.recall:0
 if(age>=15)turnSun(q)
 const from={x:q.x,z:q.z},d=distance(q,p)
 q.prevX=q.x;q.prevZ=q.z
 // A snap recall crosses one fifth of the line each tick. Steering the
 // player bends the remaining path, including the last burst.
 const speed=returning?d/Math.max(1,5-elapsed):.74
 const a=q.back?angle(q,p):q.a
 const target=point(q,a,q.back?Math.min(d,speed):.64)
 if(!clearPath(s,q,target)){
   fx(s,q,.9,w)
   if(q.back)v.sunAxe=null
   else turnSun(q)
   return
 }
 q.x=target.x;q.z=target.z
 const len=distance(from,q),dx=Math.sin(a),dz=Math.cos(a)
 near(s,q,len+1.55,e=>{
   if(e.ward||q.seen.includes(e.id))return
   const x=e.x-from.x,z=e.z-from.z,h=Math.max(0,Math.min(len,x*dx+z*dz))
   if(Math.hypot(x-h*dx,z-h*dz)>(e.tag==='boss'?1.5:.99)||!clearPath(s,q,e))return
   q.seen.push(e.id)
   hit(s,e,q.back?29:34,'element',true,a)
 })
 if(returning&&elapsed%2===0){
   fx(s,q,2.36,w,from)
   near(s,q,2.36,e=>{
     if(!e.ward&&clearPath(s,q,e))hit(s,e,27,'element',true,a)
   })
 }else if(age%4===0)fx(s,q,.63,w,from)
 if(q.back&&(returning?elapsed>=4:distance(q,p)<.45||age>=55)){
   fx(s,p,1.4,w,q)
   v.sunAxe=null
   if(returning){p.blade=0;p.swing=4;announce(s,'归日 · 接斧再斩')}
 }
}
function clearSkyArms(s,reset=false){
 const {p,weaponState:v}=s
 if(reset||p.weapon!==42)v.pearls=undefined
 if(reset||p.weapon!==43)v.curtain=undefined
 if(reset||p.weapon!==44)v.bell=undefined
 if((reset||p.weapon!==38)&&v.shells){v.shells=0;v.loadedAt=0}
 if((reset||p.weapon!==39)&&v.stitches?.length)v.stitches=[]
 if((reset||p.weapon!==40)&&v.sunAxe)v.sunAxe=null
}
// The return stroke uses the final *damaged* victim, not the nearest
// target selected by aim assist. A blocked chain cannot grant a free hit.
function returnArc(s,w,targets,hit){
 if(targets.length<2||!heldOath(s,w.id)?.unlocked)return
 const p=s.p,last=targets.at(-1),d=distance(p,last)
 if(!clearPath(s,p,last)||!useOath(s,w.id))return
 const x=(last.x-p.x)/(d||1),z=(last.z-p.z)/(d||1)
 function touched(o){
   const dx=o.x-p.x,dz=o.z-p.z,u=Math.max(0,Math.min(d,dx*x+dz*z))
   return Math.hypot(dx-u*x,dz-u*z)<1.03
 }
 fx(s,p,1.3,w,last)
 for(const b of s.shots)if(!b.friendly&&touched(b)){b.defused=true;fx(s,b,.67,w)}
 for(const e of s.foes)if(e.hp>0&&touched(e))hit(s,e,42,'element',true,angle(last,p))
}
function passFlame(s,w,origin){
 if(!heldOath(s,w.id)?.unlocked)return
 const touched=[origin]
 for(let i=0;i<2;i++){
   const e=closest(s,origin,7,u=>!touched.includes(u)&&!u.ward&&clearPath(s,origin,u))
   if(!e)break
   if(i===0)useOath(s,w.id)
   touched.push(e)
   fx(s,e,1,w,origin)
   inflict(s,e,'burn',12,3)
   zone(s,e,w,2.1,26,1,12)
   s.weaponState.zones.at(-1).echoZone=true
 }
}
function link(s,w,o,hit,n,dmg,range=4,except=[]){
 let at=o
 const seen=new Set([o,...except])
 for(let i=0;i<n;i++){
   const t=closest(s,at,range,e=>!seen.has(e))
   if(!t)break
   fx(s,t,1,w,at,'storm');hit(s,t,dmg,'arc',true,angle(at,t));seen.add(t);at=t
 }
}
export function reaches(w,p,e,r,s){
 const d=distance(p,e),dot=Math.cos(angle(p,e)-p.angle)
 if(d>=r+(e.tag==='boss'?.85:0))return false
 if(w.id>=38&&s&&!clearPath(s,p,e))return false
 if(d<1.25||w.kind==='scythe'||p.combo===3&&['hammer','greatsword','axe','sword'].includes(w.kind))return true
 if(w.kind==='spear'||w.kind==='rapier')return dot>0&&d*Math.abs(Math.sin(angle(p,e)-p.angle))<(w.kind==='spear'?1.2:.94)+(e.tag==='boss'?.65:0)
 return dot>(w.kind==='dagger'||w.kind==='gauntlet'?.14:-.08)
}
export function primary(s,w,shot,kit){
 const {p,forge:f}=s,v=prepareVolley(s),prime=p.prime
 p.prime=false
 p.combo=p.comboWindow?p.combo%3+1:1;p.comboWindow=f.comboWindow;p.shoot=12
 p.blade=Math.max(5,w.period-f.boltCut-(w.perks?.speed||0))
 const amount=w.power*(1+kit.bow/100)*(prime?2:1)*(v.steady?1.5:1)
 const pierce=w.id===50&&p.walk?1:w.id===32?12:w.id===28?127:w.id===18||w.id===36?1:w.id===23?5:w.id===8&&p.combo===3?4:0
 const first=s.shots.length
 const lead=bolt(s,w,shot,p.angle,amount,pierce)
 if(w.id===50||w.id===51)branch.primary(s,w,lead)
 if(w.id===46||w.id===47)raid.primary(s,w,shot,lead,amount)
 if(w.id===37)recordEcho(s)
 if(w.id===32)lead.lantern=0
 if(w.id===28){
   const origin={x:p.x+.35*Math.cos(p.angle),z:p.z-.35*Math.sin(p.angle)}
   bolt(s,w,shot,p.angle-.026,amount,127,true,origin).blue=true
 }
 if(v.twin||hasRelic(s,7))for(const sign of [-1,1])bolt(s,w,shot,p.angle+sign*.17,amount*(v.twin?.55:.4),0,true)
 if(s.cadence){
   const seq=++s.cadence.seq
   for(let i=first;i<s.shots.length;i++)s.shots[i].cadence=seq
 }
 evoke(s,'bolt',null,shot)
 s.events.push({kind:'bolt',x:p.x,z:p.z,weapon:w.id,angle:p.angle,empowered:prime||v.steady})
}
export function adjustStrike(s,w,e,strike,roll){
 const v=s.weaponState,p=s.p,id=w.id,t=s.tick
 const back=Math.cos(angle(e,p)-e.angle)<-.16
 if(id===49&&distance(p,e)>=3){strike.damage*=1.35;strike.empowered=true}
 if((id===19||id===30)&&(back||v.focus>=t))strike.damage*=id===19?2:1.5
 if(id===27&&e.burnUntil>=t){
   let n=0;near(s,p,15,u=>{if(u.burnUntil>=t)n++})
   strike.damage*=1+Math.min(10,n*.15)
 }
 if(id===25&&v.offer>0){strike.damage*=1.55;v.offer--;if(s.oathState)strike.offered=true}
 if(id===27&&v.fire&&v.next>=t){strike.damage*=1+Math.min(20,v.fire*.30);strike.blast=true;v.fire=0}
 if(v.riposte>=t){strike.damage*=1.35;strike.empowered=true}
 if(w.perks){
   strike.damage+=w.perks.edge
   if(roll<.14+w.perks.crit/100)strike.critical=true
   strike.energy+=w.perks.energy
 }
}
export function onContact(s,w,e,amount,strike,hit,shot,source,pre){
 const {p,tick:t,weaponState:v}=s,id=w.id
 const live=e.hp>0,third=p.combo===3&&source==='slash'
 const elem=w.element
 if(id===52&&p.weapon===52&&source==='slash')legacy.contact(s,w,e)
 if(id>=48&&id<=51&&p.weapon===id)branch.contact(s,w,e,source,pre)
 if((id===45||id===47)&&p.weapon===id)raid.contact(s,w,e,source,pre)
 if(id===42&&source==='bolt'&&p.weapon===42){
   const a=v.pearls??=[]
   if(a.length>=3)a.shift()
   a.push({x:e.x,z:e.z,end:t+144})
   fx(s,e,1,w)
 }
 if(id===41&&source==='slash'&&live){
   const bearing=angle(e,p)
   if(e.tooth?.until>t&&Math.cos(bearing-e.tooth.bearing)<-.15){
     e.tooth=null
     jawShock(s,e,w,hit)
   }else if(!(e.tooth?.until>t)){
     e.tooth={until:t+120,bearing}
     fx(s,e,1,w,p,'storm')
   }
 }
 if(id===33&&third&&live&&(e.tag==='bow'||e.tag==='guard')){pin(e,15);fx(s,e,1.3,w,p)}
 if(id===34)sow(s,e,2)
 if(id===35&&source==='slash')stoke(s,w)
 if(id===36)marker(s,e,w,true)
 if(id===38&&source==='slash')reloadMast(s,w)
 if(id===39&&source==='slash')sew(s,w,e,amount,hit)
 if(id===25){
   if(!v.drain||v.drain.at<=t)v.drain={at:t+30,left:16}
   const n=Math.min(v.drain.left,Math.round(Math.min(amount,e.hp+amount)*.2))
   const before=p.hp
   heal(p,n);v.drain.left-=n
   if(strike.offered){
     advanceOath(s,id,p.hp-before)
     if(!v.offer&&useOath(s,id)){
       zone(s,p,w,3.6,17,6,15,15,'shrine')
       v.zones.at(-1).echoZone=true
     }
   }
 }
 if(!live&&id===6)charge(p,17)
 if(!live&&w.perks)shield(s,w.perks.kill)
 if(id===28){
   if(s.oathState&&source==='bolt'&&distance(p,e)>=7)advanceOath(s,id)
   e.feather=t+120
   zone(s,e,w,2.2,8,4,1,8,'feather')
 }
 if(id===14)zone(s,e,w,2.2,14)
 if(id===5)link(s,w,e,hit,1,13,4.8)
 if(strike.blast){
   zone(s,e,w,2.5,Math.round(amount*.75),1,1,1,'inferno')
   if(s.oathState&&id===27){advanceOath(s,id);passFlame(s,w,e)}
 }
 if(id===29&&v.oathCounter>=t&&useOath(s,id)){
   v.oathCounter=0;v.cool=p.dash=0;fx(s,p,1.9,w)
 }
 if(id===1&&third)zone(s,e,w,2,14)
 if(id===3&&third)zone(s,e,w,2.7,18)
 if(id===13&&third)heal(p,5)
 if(id===7&&third)shield(s,4)
 if(elem==='storm'&&[3,15,22].includes(id))link(s,w,e,hit,2,10)
 if(!live)return
 if(elem==='fire')inflict(s,e,'burn',9,3)
 if(elem==='blood')inflict(s,e,'bleed',7,3)
 if(elem==='venom')inflict(s,e,'poison',10,4)
 if(elem==='ice'){
   chill(s,e,3)
   if(id===24){
     e.frost=(e.weakUntil>=t?Math.min(3,(e.frost||0)+1):1);e.weakUntil=t+100
     if(e.frost===3&&e.tag!=='boss')e.stun=24
   }else if(id===21&&e.tag!=='boss'){e.stun=18;e.wind=0}
 }
 if(id===30){
   e.souls=Math.min(10,(e.souls||0)+1)
   if(e.souls===6)announce(s,'六印已满 · 右键吸魂')
 }
 if(id===16&&e.tag!=='boss')push(s,e,angle(p,e),.85)
 elementReaction(s,w,e,pre,hit)
}
export function elementReaction(s,w,e,pre,hit){
 const {p,tick:t,weaponState:v}=s
 // Read the pre-strike state. Reactions shared by melee, projectiles and
 // forge effects always consume a status. Passive damage cannot recurse.
 const reaction=reactionName(w,pre)
 if(!reaction)return
 let bonus=0
 switch(reaction){
   case '汽爆':bonus=27;e.burnUntil=e.coldUntil=0;zone(s,e,w,2.9,16);break
   case '超导':bonus=18;e.coldUntil=0;link(s,w,e,hit,3,21,6);break
   case '毒爆':e.poisonUntil=e.burnUntil=0;zone(s,e,w,3.8,30);break
   case '扩散':near(s,e,4,u=>inflict(s,u,pre.poison?'poison':'burn',12,3));break
   case '碎冰':e.coldUntil=0;bonus=27;break
   case '净血':e.bleedUntil=0;heal(p,9);shield(s,4);break
   case '献祭':e.bleedUntil=0;charge(p,24);bonus=16;break
 }
 engrave(s,reaction,e,w,hit,zone,fx)
 fx(s,e,1.75,w)
 if(!v.reactAt||v.reactAt<=t){announce(s,reaction+' · '+w.name);v.reactAt=t+25}
 if(bonus)hit(s,e,bonus,'element',true,angle(p,e))
 return reaction
}
export function finisher(s,w,shot){
 const {p}=s
 if(w.id===40&&!s.weaponState.sunAxe){
   s.weaponState.sunAxe={x:p.x,z:p.z,prevX:p.x,prevZ:p.z,a:p.angle,born:s.tick,back:false,seen:[]}
   fx(s,p,1.7,w)
 }
 if(w.id===9)for(const a of [-.28,0,.28])bolt(s,w,shot,p.angle+a,19,3,true)
 if(w.id===10)s.shots=s.shots.filter(b=>b.friendly||distance(p,b)>4.8)
 if([3,9,10,16,21,22].includes(w.id))fx(s,p,w.reach,w)
}
export function riposte(s,attacker,hit){
 const {p,weaponState:v}=s
 if(!p.parry||!v)return false
 if(p.weapon===52)return legacy.parry(s)
 cadenceCounter(s)
 const e=attacker||closest(s,p,12)
 p.parry=0;p.immune=17;v.riposte=s.tick+24
 const w=weapons[p.weapon]
 if(w.id===29){
   if(e){
     const damage=Math.min(100,Math.ceil(e.hp*.25))
     fx(s,e,2.7,w,p,'storm');hit(s,e,damage,'judgement',true)
   }
   v.cool=60
 }else{
   if(w.id===10)shield(s,20)
   near(s,p,5,u=>hit(s,u,43,'counter',true))
 }
 fx(s,p,3.1,w);announce(s,'完美招架 · 反击')
 if(w.id===29&&s.oathState){
   advanceOath(s,w.id)
   if(heldOath(s,w.id)?.unlocked)v.oathCounter=s.tick+24
 }
 return true
}
function jawShock(s,e,w,hit){
 const o={x:e.x,z:e.z}
 fx(s,o,3.25,w,s.p,'storm')
 for(const u of s.foes)if(u.hp>0&&distance(u,o)<3.25&&clearPath(s,o,u)){
   hit(s,u,u===e?77:35,'element',true,angle(s.p,u))
   fx(s,u,1,w,o,'storm')
 }
 announce(s,'磁牙合闸')
}
export function secondary(s,w,hit,shot){
 const {p,weaponState:v,tick:t}=s,id=w.id,a=p.angle
 // Snapshot before resolving hits. A kill which fills the gauge arms the
 // next skill. Failed teleports, empty marks and lost offerings keep it.
 let ready=s.expedition?.quarry===1&&disciplineMeter(s).ready
 const start=ready?{x:p.x,z:p.z}:null
 const blocked=hint=>{
   if(ready&&!(v.hintUntil>t)){
     announce(s,'宗师保留 · '+hint)
     v.hintUntil=t+45
   }
   ready=false
 }
 const retry=hint=>{
   if(ready)blocked(hint)
   else if(!(v.hintUntil>t)){announce(s,hint);v.hintUntil=t+36}
   v.cool=v.duration=5
 }
 const at=d=>({x:p.x+Math.sin(a)*d,z:p.z+Math.cos(a)*d})
 const boom=(o,n,r,wait=1,type)=>zone(s,o,w,r,n,1,wait,12,type)
 const fan=(n,gap,damage,pierce=0)=>{for(let j=0;j<n;j++)bolt(s,w,shot,a+(j-(n-1)/2)*gap,damage,pierce,true)}
 const radial=(r,fn)=>near(s,p,r,fn)
 const strike=(u,n)=>hit(s,u,n,'element',true,angle(p,u))
 const nearAim=closest(s,at(4.5),4.2)
 let cd=75
 switch(id){
  case 1:{
    const from={x:p.x,z:p.z};push(s,p,a,3.8);p.immune=8
    for(const z of [from,p])zone(s,z,w,2,13,3,1,10,'fire')
    cd=54;break
  }
  case 2:fan(5,.23,22,2);cd=54;break
  case 3:boom(nearAim||at(4.5),79,3.1,13,'hammer');break
  case 4:push(s,p,a+Math.PI,2.2);p.immune=8;fan(5,.17,23);cd=48;break
  case 5:zone(s,nearAim||at(4),w,3.2,11,7,1,12,'venom');break
  case 6:radial(7,e=>{if(e.tag!=='boss')push(s,e,angle(e,p),Math.max(0,distance(e,p)-1.3));strike(e,24)});break
  case 7:case 10:case 29:p.parry=id===29?18:14;cd=id===29?75:48;break
  case 8:fan(7,.145,16,1);cd=62;break
  case 9:fan(1,0,59,8);cd=40;break
  case 11:{
    let used=false
    radial(7,e=>{if(e.poisonUntil>=t){used=true;e.poisonUntil=0;strike(e,Math.max(45,e.poisonDamage*6))}})
    if(!used)blocked('先刺伤敌人施毒')
    cd=48;break
  }
  case 12:fan(7,.19,24,3);break
  case 13:
    if(p.hp<=9)return blocked('需要至少 10 生命')
    p.hp-=9;charge(p,48);boom(p,57,4.4);break
  case 14:for(let i=0;i<3;i++)boom(at(2.4+i*2),44,2.65,9+11*i,'fire');break
  case 15:zone(s,nearAim||at(4.1),w,4.4,23,6,1,14,'coil');cd=99;break
  case 16:fan(3,.29,45,6);break
  case 17:{
    const from={x:p.x,z:p.z};push(s,p,a,4.7);p.immune=10
    bolt(s,w,shot,angle(p,from),69,7,true)
    fx(s,p,2,w,from);cd=54;break
  }
  case 18:zone(s,p,w,4,12,7,1,11,'web');break
  case 19:case 30:{
    const e=closest(s,p,id===19?7:12,u=>id===19||u.souls>=6)
    if(!e){v.cool=12;announce(s,id===19?'附近没有目标':'命中目标六次再吸魂');return}
    const x=e.x-Math.sin(e.angle)*1.36,z=e.z-Math.cos(e.angle)*1.36
    if(!walkable(s.m,x,z)){v.cool=10;return blocked('背刺落点被挡住了')}
    const o={x:p.x,z:p.z}
    p.x=x;p.z=z;p.angle=angle(p,e);p.immune=12;p.comboWindow=p.blade=0
    v.focus=t+18
    cd=39
    if(id===30){
      const souls=e.souls,hp=e.hp
      charge(p,4*souls);e.souls=0;chill(s,e,2);strike(e,57)
      if(e.hp<hp&&s.oathState){
        advanceOath(s,id)
        if(heldOath(s,id)?.unlocked&&!(v.lentUntil>t)){
          const next=closest(s,e,4,u=>u!==e&&!u.ward&&clearPath(s,e,u))
          if(next&&useOath(s,id)){
            next.souls=Math.max(6,next.souls||0)
            fx(s,next,1.65,w,e);v.lentUntil=t+120;cd=0
          }
        }
      }
    }else strike(e,28)
    fx(s,p,2,w,o);break
  }
  case 20:{
    let used=false
    radial(6,e=>{if(e.bleedUntil>=t){used=true;e.bleedUntil=0;heal(p,8);strike(e,53)}})
    if(!used)blocked('先让敌人流血')
    break
  }
  case 21:case 24:{
    const shattered=id===24&&heldOath(s,id)?[]:null
    radial(6.2,e=>{if(e.coldUntil>=t){
      const hp=e.hp
      e.coldUntil=0;strike(e,29+(e.frost||1)*13)
      if(shattered&&e.frost>0&&e.weakUntil>=t&&e.hp<hp)shattered.push(e)
      e.frost=0;e.weakUntil=0
      if(id===21)for(let j=0;j<5;j++)bolt(s,w,shot,j*Math.PI*.4,17,3,true,e)
    }else chill(s,e,3)})
    if(shattered?.length){
      advanceOath(s,id,shattered.length)
      if(useOath(s,id))for(const origin of shattered){
        fx(s,origin,3.6,w)
        near(s,origin,3.6,u=>{if(!u.ward&&clearPath(s,origin,u)){chill(s,u,2);pin(u,24)}})
      }
    }
    cd=51;break
  }
  case 22:zone(s,nearAim||at(4),w,4.6,9,6,1,7,'well');break
  case 23:zone(s,p,w,3.8,13,7,1,15,'shrine');cd=132;break
  case 25:
    if(p.hp<=14)return blocked('需要至少 15 生命')
    p.hp-=14;v.offer=3;cd=93;break
  case 26:{
    const seen=[],targets=heldOath(s,id)?[]:null
    const chain=targets?((state,e,...args)=>{
      const hp=e.hp
      hit(state,e,...args)
      if(e.hp<hp&&!targets.includes(e))targets.push(e)
    }):hit
    radial(4.51,e=>{if(Math.cos(angle(p,e)-a)>=Math.cos(Math.PI*2/9)){
      seen.push(e);fx(s,e,1,w,p);chain(s,e,w.power*.6,'element',true,angle(p,e))
    }})
    if(seen.length)link(s,w,seen[0],chain,7,w.power*.6,4,seen)
    if(targets){advanceOath(s,id,targets.length);returnArc(s,w,targets,hit)}
    cd=180;break
  }
  case 27:{
    let n=0
    radial(15,e=>{if(e.burnUntil>=t){n++;e.burnUntil=0;fx(s,p,1,w,e)}})
    v.fire=n;v.next=t+450;cd=n?60:12
    if(!n)ready=false
    announce(s,n?'金焰 · '+n+' 团火':'先点燃敌人');break
  }
  case 28:{
    let used=false
    radial(16,e=>{if(e.feather>=t){used=true;fx(s,e,1,w,p);strike(e,52);e.feather=0}})
    if(!used)blocked('先射中敌人留下羽印')
    else if(s.oathState&&useOath(s,id))fan(3,.208,22,4)
    cd=66;break
  }
  case 32:{
    if(!v.lamp||v.lamp.at<t||v.lamp.floor!==s.floor){
      if(p.y>.2||s.channel||!walkable(s.m,p.x,p.z))return
      v.lamp={x:p.x,z:p.z,floor:s.floor,at:t+180}
      ready=false
      cd=14;announce(s,'矿灯点亮 · 再按战技归位')
    }else{
      const l=v.lamp,n=distance(l,p)
      if(n>11||p.y>.2){announce(s,'回到灯火 11 米内');v.cool=9;return}
      const dx=(l.x-p.x)/(n||1),dz=(l.z-p.z)/(n||1)
      // No recall through barriers or over the edge of a bridge.
      for(let d=0;d<n;d+=.16)if(!walkable(s.m,p.x+d*dx,p.z+d*dz)){
        announce(s,'灯路被挡住了');v.cool=8;return
      }
      for(const e of s.foes)if(e.hp>0){
        const f=Math.max(0,Math.min(n,(e.x-p.x)*dx+(e.z-p.z)*dz))
        if(Math.hypot(e.x-p.x-f*dx,e.z-p.z-f*dz)<1.9){
           inflict(s,e,'burn',13,3);strike(e,59)
        }
      }
      for(let d=0;d<n;d+=1.6)fx(s,{x:p.x+dx*d,z:p.z+dz*d},1.5,w,null,'fire')
      p.x=l.x;p.z=l.z;p.immune=15;v.lamp=null
      cd=110;announce(s,'交班 · 归灯')
    }
    break
  }
  case 33:
    if(!hook(s,w,hit))return retry('瞄准 11 米内无遮挡的敌人')
    cd=52;break
  case 34:
    if(!harvest(s,w,hit))return retry('先用毒箭寄生附近敌人')
    cd=69;break
  case 35:
    if(!v.heat)return retry('先挥锤命中敌人蓄热')
    vent(s,w,hit);cd=39;break
  case 36:{
    const stars=v.zones.filter(z=>z.star&&z.at>=t)
    if(stars.length<2)return retry('先用星梭命中两次')
    if(!clearPath(s,stars[0],stars[1]))return retry('星线被挡住了 · 重新布星')
    exchange(s,w,hit,stars);cd=60;break
  }
  case 37:
    if(!deployEcho(s,w,retry))return
    cd=75;break
  case 38:
    if(!v.shells)return retry('先突刺命中敌人装填炮弹')
    fireMast(s,w,hit);cd=18;break
  case 39:
    if(!snip(s,w,hit))return retry('先缝住敌人，再靠近剪线')
    cd=51;break
  case 40:{
    const q=v.sunAxe
    if(!q||q.recall!=null)return retry('第三击掷斧 · 趁日轮在外回收')
    if(!clearPath(s,q,p))return retry('日轮归途被挡住了')
    turnSun(q);q.recall=t
    fx(s,q,1.1,w,p)
    cd=39;break
  }
  case 42:{
    if(!v.pearls?.length){
      v.pearls=[{x:p.x,z:p.z,end:t+144}]
      cd=18;break
    }
    for(const o of v.pearls){
      fx(s,o,3.35,w,p)
      if(distance(p,o)<=3.35&&clearPath(s,p,o))heal(p,6)
      near(s,o,3.35,e=>{if(clearPath(s,o,e))strike(e,66)})
    }
    v.pearls=[];cd=60;break
  }
  case 43:{
    const mid=at(1.72),end=sign=>{
      const z={...mid}
      push(s,z,a+Math.PI*.5*sign,3.88)
      return z
    }
    if(!clearPath(s,p,mid))return retry('前路被挡 · 转向空地')
    const l=end(-1),r=end(1)
    v.curtain={l,r,at:t,spent:new Set()}
    fx(s,l,1.05,w,r);cd=120;break
  }
  case 44:{
    v.bell={x:p.x,z:p.z,at:t,r:0,layer:0,hits:new Map()}
    cd=101;break
  }
  case 41:{
    const u=closest(s,p,4.35,o=>Math.cos(angle(p,o)-a)>.38&&clearPath(s,p,o))
    const from={x:p.x,z:p.z},d=u?angle(p,u):a
    const dest=u?{x:u.x+1.32*Math.sin(d),z:u.z+1.32*Math.cos(d)}:at(2.18)
    if(clearPath(s,p,dest)){
      Object.assign(p,dest);p.immune=Math.max(p.immune,9)
      fx(s,p,1.92,w,from,'storm')
      if(u){
        p.angle=angle(p,u)
        if(u.tooth?.until>t&&Math.cos(u.tooth.bearing-angle(u,p))<-.15){
          u.tooth=null
          jawShock(s,u,w,hit)
        }else strike(u,43)
      }
    }else{
      shield(s,9);announce(s,'背靠实墙 · 架钳格挡')
    }
    cd=48;break
  }
  case 52:case 53:case 54:
    cd=legacy.skill(s,w,hit)
    if(typeof cd==='string')return retry(cd)
    break
  case 48:case 49:case 50:case 51:
    cd=branch.skill(s,w)
    if(!cd)return retry('转向开阔处，再发动战技')
    break
  case 45:case 46:case 47:
    cd=raid.skill(s,w,hit)
    if(!cd)return retry('瞄准前方无遮挡的空地')
    break
  case 31:return
  default:return
 }
 v.cool=v.duration=cd
 if(w.ranged)p.shoot=12
 else p.swing=10
 // Echo muzzles flash only when their own bolts leave the emplacements.
 if(id!==37)s.events.push({kind:w.ranged?'bolt':'slash',x:p.x,z:p.z,weapon:id,angle:a,value:a,empowered:true})
 fx(s,p,2.35,w)
 if(w.element==='storm')s.events.at(-1).charging=true
 if(ready)castDiscipline(s,w,hit,shot,start)
}
export function moveWeapon(s,flags){
 const {p,weaponState:v}=s
 if(v.legacy||p.weapon===54)legacy.move(s)
 if(v.branch)branch.check(s)
 if(v.raider)raid.check(s)
 clearSkyArms(s,v.floor!==s.floor||s.spar&&v.cacheWave!==s.spar.wave)
 if(p.weapon!==37&&v.echoMarks?.length)v.echoMarks.length=0
 if(s.spar&&v.cacheWave!==s.spar.wave){
   v.cacheWave=s.spar.wave
   resetEcho(s)
   v.heat=v.heatUntil=0;v.seeds=[]
 }
 if(v.cool>0)v.cool--
 if(p.parry){
   p.parry--
   if(!p.parry&&p.weapon===29&&s.oathState)breakOath(s,29)
 }
 if(p.weapon===31&&heldOath(s,31)){
   v.windX=p.x;v.windZ=p.z
   if(!(flags&2)||!p.walk||p.roll||v.floor!==s.floor)breakOath(s,31)
 }
 if(p.weapon!==31||!(flags&2)||!p.walk||p.roll){p.glide=0;return}
 const dot=Math.cos((v.course??p.moveAngle)-p.moveAngle)
 p.glide=dot<.62?.07:Math.min(1,(p.glide||0)+.045)
 if(s.oathState&&p.glide<.5)breakOath(s,31)
 v.course=p.moveAngle;p.pace*=1+.95*p.glide
}
export function tickWeapon(s,hit,shot){
 const {weaponState:v,tick:t,p}=s
 if(v.floor!==s.floor){
   clearSkyArms(s,true)
   v.zones=[];v.floor=s.floor;v.lamp=null
   resetEcho(s)
   if(v.seeds)v.seeds=[]
   if(v.heat)v.heat=v.heatUntil=0
 }
 if(v.legacy||p.weapon===53)legacy.tick(s,hit)
 if(v.branch)branch.tick(s,hit,shot)
 if(v.raider)raid.tick(s,hit,shot)
 if(v.echoes?.length||v.echoUntil>=t)stepEcho(s,shot)
 if(v.pearls){
   while(v.pearls.length&&v.pearls[0].end<=t)v.pearls.shift()
 }
 if(v.curtain){
   const q=v.curtain,{l,r}=q
   const dx=r.x-l.x,dz=r.z-l.z,len=Math.hypot(dx,dz)
   const touch=(o,pad)=>{
     const x=o.x-l.x,z=o.z-l.z,d=dx*x+dz*z
     return len>.01&&d>=0&&d<=len*len&&Math.abs(dx*z-dz*x)<len*pad
   }
   if(t-q.at>=90)v.curtain=undefined
   else{
     if((t-q.at)%9===0)fx(s,l,.81,weapons[43],r)
     for(const e of s.foes)if(e.hp>0&&!q.spent.has(e.id)&&touch(e,.64)){
       q.spent.add(e.id);hit(s,e,84,'element',true,angle(p,e))
     }
     for(const b of s.shots)if(!b.friendly&&!b.defused&&touch(b,.52)){
       b.friendly=true;b.owner=0;b.side=true;b.machine=true;b.a+=Math.PI
       b.vz=Math.cos(b.a)*.57;b.vx=Math.sin(b.a)*.57
       b.damage=Math.max(30,2*b.damage);b.life=32
       fx(s,b,.7,weapons[43])
     }
   }
 }
 if(v.bell){
   const o=v.bell,age=t-o.at,n=Math.floor(age/20)
   if(n>=3)v.bell=undefined
   else{
     o.r=.5+7.25*(n===1?1-age%20/19:age%20/19)
     if(age%20===0)fx(s,o,1.33,weapons[44])
     for(const e of s.foes)if(e.hp>0&&Math.abs(distance(o,e)-o.r)<.87&&clearPath(s,o,e)){
       const old=o.hits.get(e.id)||0
       if(old&1<<n)continue
       o.hits.set(e.id,old|1<<n)
       hit(s,e,n===2&&old===3?90:45,'element',true,angle(o,e))
       fx(s,e,1.1,weapons[44],o)
     }
   }
 }
 if(v.sunAxe)stepSun(s,v.sunAxe,hit)
 if(v.stitches?.length){
   const group=stitchedFoes(s)
   if(group.length!==v.stitches.length)v.stitches=group.map(e=>e.id)
   if((v.seamUntil-t)%11===0)for(const e of group){
     if(clearPath(s,e,group[0]))fx(s,e,.52,weapons[39],e===group[0]?null:group[0])
   }
 }
 if(v.seeds?.length)growSeeds(s)
 if(v.heat&&v.heatUntil<=t){
   if(v.heat===3&&p.weapon===35){
     p.blade=Math.max(p.blade,30)
     fx(s,p,1.3,weapons[35]);announce(s,'过热卡锤 · 冷却一秒')
   }
   v.heat=v.heatUntil=0
 }
 if(s.expedition?.quarry===1){
   if(!p.glide)v.glideCast=false
   else if(p.glide>=.5&&!v.glideCast&&disciplineMeter(s).ready){
     v.glideCast=true
     castDiscipline(s,weapons[31],hit,shot)
   }
   if(v.arts?.length)v.arts=v.arts.filter(q=>q.floor===s.floor&&q.wave===s.spar?.wave&&stepArt(s,q,hit,shot))
 }
 if(v.lamp){
   if(t>v.lamp.at)v.lamp=null
   else if(t%16===0)fx(s,v.lamp,1.28,weapons[32])
 }
 const wind=p.glide>=.5&&heldOath(s,31)
 const moving=wind&&Math.hypot(p.x-v.windX,p.z-v.windZ)>.01
 if(wind&&!moving)breakOath(s,31)
 if(p.glide&&t%10===0){
   const w=weapons[31];fx(s,p,3.4,w)
   if(moving&&wind.unlocked){
     let pull=false
     near(s,p,5.4,e=>{
       if(e.tag==='boss'||e.ward||distance(e,p)<=.91||!clearPath(s,p,e))return
       push(s,e,angle(e,p),Math.min(2,distance(e,p)-.91))
       fx(s,e,.79,w,p);pull=true
     })
     if(pull)useOath(s,31)
   }
   let landed=false
   near(s,p,3.4,e=>{
     const hp=e.hp
     hit(s,e,11+26*p.glide,'element',true)
     if(e.hp<hp)landed=true
   })
   if(moving&&landed)advanceOath(s,31)
 }
 for(let j=v.zones.length-1;j>=0;j--){
   const z=v.zones[j]
   if(z.raidMarker||z.branchMarker)continue
   if(z.star||z.bud){
     if(z.bud&&p.hp>0&&p.hp<p.max&&distance(p,z)<z.r&&clearPath(s,p,z)){
       const before=p.hp
       heal(p,7);fx(s,p,1.5,weapons[34],z,'light')
       announce(s,'医疗芽 · 生命 +'+(p.hp-before))
     }else if(z.at>t)continue
     v.zones.splice(j,1)
     continue
   }
   if(z.at>t)continue
   const w=weapons[z.id]
   if(z.type==='shrine'&&distance(p,z)<z.r)heal(p,5)
   near(s,z,z.r,e=>{
     if(z.type==='web'||z.type==='venom'||z.type==='cloud')inflict(s,e,'poison',9,3)
     if(z.type==='web')chill(s,e,2)
     if(z.type==='fire')inflict(s,e,'burn',9,3)
     if(z.type==='hammer'&&e.tag!=='boss'){e.stun=21;e.wind=0}
     if(z.type==='well'&&e.tag!=='boss')push(s,e,angle(e,z),Math.min(1,distance(e,z)))
     const mult=z.type==='inferno'?1-distance(e,z)/z.r:z.type==='well'&&z.n===1?7:1
     hit(s,e,mult*z.damage,'element',true,angle(z,e),s.expedition?.quarry===1?{weapon:z.id}:null)
   })
   if(z.type==='feather')z.damage*=.7
   fx(s,z,z.r,w)
   if(--z.n===0)v.zones.splice(j,1)
   else z.at=t+z.period
 }
}

// Keep active techniques on the combat clock, independent of the weapon
// currently held. Store positions and IDs only, never live floor actors.
const artTicks={sword:60,greatsword:90,dagger:24,spear:16,hammer:19,scythe:61,
 gauntlet:27,staff:90,bow:48,crossbow:120,rapier:72}
const point=(o,a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d})
function pin(e,n){
 if(e.tag!=='boss'){e.stun=Math.max(e.stun||0,n);e.wind=0}
}
function targetRain(s,q){
 const e=closest(s,q,6.2,u=>!u.ward)
 if(e){q.x=e.x;q.z=e.z;q.target=e.id}
 fx(s,q,2.6,weapons[q.id],null,'ice')
}
export function castDiscipline(s,w,hit,shot,start=s.p){
 if(!spendDiscipline(s,w))return
 const {p,tick:t,weaponState:v}=s,{id,kind}=w
 const a=id===31?p.moveAngle:p.angle
 announce(s,'宗师 · '+disciplines[kind].name)
 s.events.push({kind:'master',weapon:id,x:p.x,z:p.z})
 fx(s,p,2.1,w,null,'light')
 if(kind==='axe'){
   // Use the lamp's collision-aware return flight and separate hit lists
   // for each leg. A machine shot cannot retrigger weapon enchantments.
   const b=bolt(s,w,shot,a,45,16,true)
   b.lantern=0;b.machine=true
   return
 }
 const q={kind,id,x:p.x,z:p.z,a,born:t,end:t+artTicks[kind],floor:s.floor,wave:s.spar?.wave}
 switch(kind){
 case 'greatsword':
   Object.assign(q,point(p,a,2))
   break
 case 'dagger':
   q.x=start.x;q.z=start.z;q.marked=[]
   break
 case 'scythe':
   q.marked=[]
   near(s,p,8,e=>{
     if(e.ward)return
     q.marked.push(e.id);fx(s,e,1,w,null,'blood')
   })
   break
 case 'staff':
   // A returning watchlamp leaves the post at the far end of its path.
   if(id===32&&distance(start,p)>2){q.x=start.x;q.z=start.z}
   else push(s,q,a,6)
   break
 case 'bow':
   Object.assign(q,point(p,a,6))
   targetRain(s,q)
   break
 case 'rapier':
   p.dash=0;q.x=start.x;q.z=start.z;q.trail=[]
   break
 }
 v.arts??=[]
 v.arts.push(q)
}
function stepArt(s,q,hit,shot){
 const {tick:t,p}=s,age=t-q.born,w=weapons[q.id]
 const strike=(e,n,o=q)=>hit(s,e,n,'element',true,angle(o,e),{weapon:q.id})
 const dx=Math.sin(q.a),dz=Math.cos(q.a)
 const along=e=>(e.x-q.x)*dx+(e.z-q.z)*dz
 const side=e=>(e.x-q.x)*dz-(e.z-q.z)*dx
 switch(q.kind){
 case 'sword':
   for(const b of s.shots)if(!b.friendly&&!b.defused&&distance(p,b)<3.4){
     b.defused=true;fx(s,b,.82,w,null,'steel')
   }
   if(age%15===0){
     fx(s,p,3.4,w,null,'wind')
     near(s,p,3.4,e=>strike(e,18,p))
   }
   break
 case 'greatsword':
   if(age%15===0){
     for(const j of [-3,-1,1,3])fx(s,point(q,q.a+Math.PI/2,j),1.1,w,null,'ice')
     near(s,q,4.6,e=>{
       if(Math.abs(side(e))>4||Math.abs(along(e))>1.1)return
       chill(s,e,2);pin(e,17);strike(e,16)
     })
   }
   break
 case 'dagger':
   if(age%6===0){
     const u=closest(s,q,8,e=>!e.ward&&!q.marked.includes(e.id))||closest(s,q,8,e=>!e.ward)
     if(!u)break
     fx(s,u,1.3,w,q,'storm');strike(u,25)
     q.marked.push(u.id);q.x=u.x;q.z=u.z
   }
   break
 case 'spear':
   if(!age){
     q.marked=[]
     for(const d of [2,4,6,8]){
       const o=point(q,q.a,d)
       if(q.id===38&&!clearPath(s,q,o))break
       fx(s,o,1.18,w,null,'wind')
     }
     near(s,q,9,e=>{
       if(e.ward||along(e)<0||along(e)>8||Math.abs(side(e))>1.25)return
       if(q.id===38&&!clearPath(s,q,e))return
       q.marked.push(e.id);pin(e,21);strike(e,29)
     })
   }else if(age===15){
     for(const e of s.foes)if(e.hp>0&&q.marked.includes(e.id)){
       if(q.id===38&&!clearPath(s,q,e))continue
       fx(s,e,1.65,w,q,'storm');strike(e,47)
     }
   }
   break
 case 'hammer':
   if(age%9===0){
     const r=2.5*(1+age/9)
     q.marked??=[]
     fx(s,q,r,w,null,'steel')
     near(s,q,r,e=>{
       if(distance(q,e)<r-2.5||q.marked.includes(e.id))return
       q.marked.push(e.id)
       const d=distance(q,e)
       if(e.tag!=='boss')push(s,e,angle(q,e),2.4)
       const crash=e.tag!=='boss'&&distance(q,e)-d<2.3
       if(crash){pin(e,26);fx(s,e,1.8,w,null,'fire')}
       strike(e,crash?102:54)
     })
   }
   break
 case 'scythe':
   if(age===60){
     let souls=0
     for(const e of s.foes)if(q.marked.includes(e.id)){
       if(e.hp>0){fx(s,e,1.75,w,null,'blood');strike(e,65)}
       else{souls++;fx(s,p,1.25,w,e,'storm')}
     }
     if(souls){heal(p,8*souls);charge(p,15*souls);announce(s,'收魂契 · 收回 '+souls+' 魂')}
   }
   break
 case 'gauntlet':
   if(age%9===0){
     const a=p.angle
     for(const d of [1.6,3.2,4.8])fx(s,point(p,a,d),1.36,w,null,age===18?'fire':'wind')
     near(s,p,5.9,e=>{
       if(Math.cos(angle(p,e)-a)<.65)return
       if(age===18&&e.tag!=='boss')push(s,e,a,2.6)
       strike(e,age===18?41:24,p)
     })
   }
   break
 case 'staff':
   if(age%12===0){
     fx(s,p,1.23,w,q,'storm')
     const x=p.x-q.x,z=p.z-q.z,d=x*x+z*z
     for(const e of s.foes)if(e.hp>0){
       const k=Math.min(1,Math.max(0,((e.x-q.x)*x+(e.z-q.z)*z)/(d||1)))
       if(Math.hypot(e.x-q.x-x*k,e.z-q.z-z*k)<1.25)strike(e,15)
     }
   }
   break
 case 'bow':
   if(age%12===11){
     fx(s,q,2.6,w,null,'storm')
     near(s,q,2.6,e=>{chill(s,e,2);strike(e,23)})
     if(t+1<q.end){
       const target=s.foes.find(e=>e.id===q.target&&e.hp>0&&!e.ward)
       if(target){q.x=target.x;q.z=target.z}
       targetRain(s,q)
     }
   }
   break
 case 'crossbow':
   if(age%15===0){
     fx(s,q,.96,w,null,'steel')
     const e=closest(s,q,12,u=>!u.ward)
     if(e){
       const a=angle(q,e)
       bolt(s,w,shot,a,16,3,true,q).machine=true
       s.events.push({kind:'bolt',x:q.x,z:q.z,weapon:w.id,angle:a,empowered:true})
     }
   }
   break
 case 'rapier':
   if(age<60){
     const d=distance(q,p)
     if(!age||d>=1.25){
       // Sample a fast roll or lunge, but never draw a trail across
       // a long teleport after swapping to a dagger.
       const n=d>6?1:Math.max(1,Math.ceil(d/1.5))
       for(let j=1;j<=n;j++){
         const o={x:q.x+(p.x-q.x)*j/n,z:q.z+(p.z-q.z)*j/n,at:t+12}
         q.trail.push(o);fx(s,o,.7,w,null,'light')
       }
       q.x=p.x;q.z=p.z
     }
   }
   while(q.trail[0]?.at<=t){
     const o=q.trail.shift()
     fx(s,o,1.95,w,null,'void')
     near(s,o,1.95,e=>strike(e,21,o))
   }
   break
 }
 return t+1<q.end
}

// Avoid an incoming hit during the first 5 ticks of a roll. The stored
// opening survives a swap, but can't proc twice on an arrow fan or a DoT.
export function primeReturn(s){
 const p=s.p,v=s.weaponState
 if(!v||p.roll<4||s.forge.rollAt===v.paidRoll)return
 cadenceCounter(s)
 if(!s.expedition.dispatch){
   if(s.expedition.quarry===1){v.paidRoll=s.forge.rollAt;earnDiscipline(s,0,weapons[p.weapon],true)}
   return
 }
 v.paidRoll=s.forge.rollAt;v.returnAt=s.tick+66
 p.blade=0;p.bolt=0
 if(s.expedition.rescuer)s.forge.shield=Math.min(36,s.forge.shield+6)
 fx(s,p,1.75,weapons[p.weapon],null,'wind')
 announce(s,'完美闪避 · 主攻追击')
 earnDiscipline(s,0,weapons[p.weapon],true)
}
export function executeReturn(s,e,hit,shot,w){
 const {weaponState:v,p,tick:t}=s
 if(!v||!w||!(v.returnAt>=t)||e.ward)return
 v.returnAt=0
 s.returns=(s.returns||0)+1
 if(s.expedition.smuggler)v.cool=Math.max(0,v.cool-30)
 const a=angle(p,e),dx=Math.sin(a),dz=Math.cos(a)
 const smack=(u,n)=>hit(s,u,n,'counter',true,angle(p,u))
 const stagger=(u,d)=>{if(u.tag!=='boss'){u.stun=Math.max(d,u.stun);u.wind=0}}
 const side=u=>Math.abs((u.x-e.x)*dz-(u.z-e.z)*dx)
 announce(s,'追击 · '+ripostes[w.kind][0])
 fx(s,e,2.25,w,p)
 switch(w.kind){
 case 'sword':
   for(const b of s.shots)if(!b.friendly&&!b.defused&&distance(p,b)<6){b.defused=true;shield(s,6)}
   near(s,p,4,u=>smack(u,44))
   break
 case 'greatsword':
   near(s,p,9,u=>{if(side(u)<1.7){stagger(u,30);smack(u,54);fx(s,u,1.6,w,p)}})
   break
 case 'dagger':{
   const q={x:e.x-Math.sin(e.angle)*1.24,z:e.z-Math.cos(e.angle)*1.24}
   if(walkable(s.m,q.x,q.z)){p.x=q.x;p.z=q.z;p.immune=Math.max(p.immune,10)}
   zone(s,e,w,2.8,66,1,13,13,'inferno')
   break
 }
 case 'spear':
   for(const sign of [-1,0,1]){
     const b=bolt(s,w,shot,a+sign*.18,21,4,true,e)
     b.struck.push(e.id)
   }
   chill(s,e,4);smack(e,38);break
 case 'axe':{
   const seen=new Set()
   let u=e
   for(let i=0;u&&i<4;i++){
     seen.add(u);inflict(s,u,'bleed',8,3);smack(u,36)
     const q=closest(s,u,5,f=>!seen.has(f))
     if(q)fx(s,q,1.5,w,u)
     u=q
   }
   break
 }
 case 'hammer':
   zone(s,e,w,3.9,38,2,6,17,'hammer')
   break
 case 'scythe':
   near(s,p,6.4,u=>{if(u.tag!=='boss')push(s,u,angle(u,p),Math.max(0,distance(p,u)-1.4));heal(p,4);smack(u,27)})
   break
 case 'gauntlet':
   if(e.tag!=='boss')push(s,e,a,3.4)
   near(s,e,2.5,u=>{stagger(u,20);smack(u,49)})
   break
 case 'staff':
   zone(s,e,w,3.8,16,6,2,13,'shrine')
   break
 case 'bow':
   for(const sign of [-1,0,1]){
     const b=bolt(s,w,shot,a+Math.PI+.21*sign,24,4,true,e)
     b.struck.push(e.id)
   }
   smack(e,33);break
 case 'crossbow':
   zone(s,e,w,3.8,9,5,1,12,'web');v.cool=0;break
 case 'rapier':
   smack(e,e.poisonUntil>=t?88:46);e.poisonUntil=0;p.dash=0;break
 }
}
