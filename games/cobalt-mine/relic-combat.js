import {distance,walkable} from './map.js'
import {chill} from './forge-combat.js'
import {relicReady} from './relics.js'
import {lockRelicOffer} from './shifts.js'

// End of a 30 Hz solo step, after projectile filtering. Process a fixed
// window of committed actions only. Relic damage still uses normal guards,
// armour, death and loot, but cannot feed itself or spawn weapon procs.
const {min,max,cos,sin,atan2}=Math
const point=o=>({x:o.x,z:o.z})
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const live=e=>e.hp>0&&!e.ward&&(!e.whale||e.whaleState&&e.whaleState.phase!=='deep')
const weak=e=>e.tag!=='boss'&&!e.twin&&e.tag!=='elite'
function fx(s,o,element,value,from){
 s.events.push({kind:'element',element,value,...point(o),fromX:from?.x,fromZ:from?.z,proc:true,owner:s.p.slot})
}
function target(s,o,r,skip){
 let target=null
 next:for(const e of s.foes){
   if(!live(e)||e===o||e===skip)continue
   const d=distance(o,e)
   if(d>=r)continue
   for(let n=.32;n<d;n+=.32){
     if(!walkable(s.m,o.x+(e.x-o.x)*n/d,o.z+(e.z-o.z)*n/d,0))continue next
   }
   target=e;r=d
 }
 return target
}
function fire(s,shot,e,n,angle=0){
 const b=shot(s,s.p,aim(s.p,e)+angle,true,n,true,true)
 b.machine=true;b.limit=0
 fx(s,s.p,'wind',.57)
}
function damage(s,hit,e,n){
 if(live(e))hit(s,e,n,'relic',true,aim(s.p,e))
}
function pulse(s,hit,o,r,n,element,stun=0,inner=0){
 fx(s,o,element,r)
 for(const e of s.foes)if(live(e)){
   const d=distance(e,o)
   if(d>r||d<inner)continue
   if(n)damage(s,hit,e,n)
   if(stun&&e.hp>0&&weak(e)){e.wind=0;e.stun=max(e.stun||0,stun)}
 }
}
function cut(s,hit,a,b,n,color){
 fx(s,b,color,1.09,a)
 const x=b.x-a.x,z=b.z-a.z,d=x*x+z*z
 for(const e of s.foes)if(live(e)){
   const dx=e.x-a.x,dz=e.z-a.z
   const k=d?min(1,max(0,(dx*x+dz*z)/d)):0
   if((dx-x*k)**2+(dz-z*k)**2<=1.17**2)damage(s,hit,e,n)
 }
}
function pull(s,hitEnemy){
 const p=s.p
 let other=null,d=6
 for(const e of s.foes)if(e!==hitEnemy&&live(e)&&weak(e)){
   const n=distance(p,e)
   if(n<d){d=n;other=e}
 }
 if(!other)return false
 const a=aim(other,p),step=.17
 for(let n=1.75;n<d;n+=step){
   const x=other.x+sin(a)*step,z=other.z+cos(a)*step
   if(!walkable(s.m,x,z,.44))break
   other.x=x;other.z=z
 }
 chill(s,other,2)
 fx(s,other,'ice',1.15,p)
 return true
}
function plant(s,q,has,o){
 if(has(11)){
   s.bag[0]+=3
   const convert=s.bag[0]>=6
   if(convert){s.bag[0]-=6;s.bag[3]++}
   s.events.push({kind:'loot',...point(o),value:convert?[3,1]:[0,3],owner:s.p.slot})
   if(convert)s.events.push({kind:'encounter',...point(o),value:'砂金匣 · 添 3 铁屑，6 铁屑炼成紫晶髓'})
 }
 if(has(20))q.pins=min(12,(q.pins||0)+6)
}
function contact(s,q,has,v,hit){
 const {tick:t,p}=s,e=s.foes[v.id]
 if(!e)return
 const bolt=v.source==='bolt',lead=bolt&&!v.side
 if(bolt)q.bolts++
 else q.slashes++
 if(lead&&has(10)&&live(e)){
   e.featherUntil=t+120
   fx(s,e,'light',.72)
 }
 if(lead&&has(16)){
   let prev=null,from=e
   for(const n of [22,15]){
     const to=target(s,from,5,prev)
     if(!to)break
     fx(s,to,'storm',1.14,from)
     damage(s,hit,to,n)
     prev=from;from=to
   }
 }
 if(has(12)&&live(e)){
   const a=aim(e,p)
   if(!(e.sealEnd>=t)){
     e.sealAngle=a;e.sealEnd=t+90;fx(s,e,'blood',.8)
   }else if(cos(a-e.sealAngle)<0){
     e.sealEnd=0
     pulse(s,hit,v,3,42,'blood')
   }
 }
 if(has(15)&&distance(p,v)<=4&&!(q.pullAt>t)&&pull(s,e))q.pullAt=t+60
 if(has(18)&&q.flag?.end>=t){
   cut(s,hit,q.flag,p,46,'wind');q.flag=null
 }
 if(has(19)){
   if(!q.star)q.star=point(p)
   else if(distance(p,q.star)>=3){
     q.star=point(p)
     for(let i=0;i<2;i++){
       const to=live(e)?e:target(s,p,11)
       if(!to)break
       fx(s,to,'storm',.94,p)
       damage(s,hit,to,18)
     }
   }
 }
 if(has(21)&&q.oarTick!==t){
   q.oarTick=t
   q.oars=(q.oars||0)+1
   if(q.oars>=3){
     q.oars=0
     if(p.weapon&&s.weaponState)s.weaponState.cool=max(0,(s.weaponState.cool||0)-36)
     else{p.bolt=0;p.arrows+=2}
     fx(s,p,'light',1.09)
   }
 }
 if(has(25)){
   const last=q.thread
   if(last?.id!==e.id&&last?.end>=t&&!(q.cutAt>t)){
     cut(s,hit,last,v,24,'storm')
     q.cutAt=t+15
   }
   q.thread={...point(v),id:e.id,end:t+60}
 }
 if(has(27)&&q.ready)pulse(s,hit,v,3,48,'steel',24)
 q.ready=false
}
function moving(s,q,has,hit,shot){
 const {p,tick:t}=s
 if(p.roll&&has(14))for(const b of s.shots){
   if(!b.friendly&&!b.defused&&distance(p,b)<=2.4){
     b.defused=true
     p.charge=min(100,p.charge+12);q.stored=min(5,(q.stored||0)+1)
     fx(s,b,'storm',.88,p)
   }
 }
 if(q.rolled&&!p.roll&&has(22)){
   let left=3
   for(const e of s.foes)if(live(e)&&distance(p,e)<=7){
     fx(s,e,'ice',1.03,p)
     chill(s,e,2);damage(s,hit,e,23)
     if(!--left)break
   }
 }
 q.rolled=!!p.roll
 if(p.roll&&q.shell&&distance(p,q.shell)>=1){
   pulse(s,hit,p,1.92,26,'wind')
   q.shell=point(p)
 }
 if(!p.roll)q.shell=null
 if(has(13)){
   q.travel=min(7,(q.travel||0)+q.distance)
   if(q.travel>=7){
     const to=target(s,p,10)
     if(to){
       q.travel=0
       fire(s,shot,to,18,-.046);fire(s,shot,to,18,.046)
     }
   }
 }
 if(q.pins&&!(q.pinAt>t)){
   const to=target(s,p,10)
   if(to){
     q.pins--;q.pinAt=t+12
     fire(s,shot,to,19)
   }
 }
 if(q.medicine>=t&&q.medicine-t<120&&(q.medicine-t)%30===0){
   p.hp=min(p.max,p.hp+5)
   pulse(s,hit,p,4,14,'venom')
 }
 if(q.fire>=t&&q.fire-t<90&&(q.fire-t)%15===0)pulse(s,hit,p,4.5,16,'fire',0,2)
 if(q.flag?.end>=t&&(q.flag.end-t)%18===0)fx(s,q.flag,'wind',.87,p)
}
export function stepRelics(s,hit,shot){
 if(!s.relics||s.players||s.spar||s.done||s.p.hp<=0)return
 const {p,tick:t,events}=s
 const q=s.relicDeck??={slashes:0,bolts:0,dashes:0,bursts:0,drinks:0,meters:0}
 const has=id=>s.relics.includes(id)
 const map=s.m.seed
 // Never project a tether, footprint or a stored locomotion jump from a
 // different floor. Long teleports do not charge the runner's wheel.
 if(q.map!==map||q.floor!==s.floor){
   q.map=map;q.floor=s.floor
   q.flag=q.thread=q.star=q.shell=null
   q.x=p.x;q.z=p.z;q.rolled=false
 }
 q.distance=p.walk||p.roll?distance(p,q):0
 if(q.distance>.51)q.distance=0
 q.meters+=q.distance
 q.x=p.x;q.z=p.z
 const mined=s.encounters?.mined||0
 if(mined>(q.mined||0)&&has(20))q.pins=min(12,(q.pins||0)+6)
 q.mined=mined
 if(t-(q.lastHit||0)>=45)q.ready=true
 for(let i=0,end=events.length;i<end;i++){
   const v=events[i]
   if(v.departed)continue
   switch(v.kind){
   case 'chest':plant(s,q,has,v);break
   case 'dash':
     q.dashes++
     if(has(18))q.flag={...point(v),end:t+90}
     if(has(10))for(const e of s.foes)if(e.featherUntil>=t&&live(e)){
       e.featherUntil=0
       pulse(s,hit,e,2.6,32,'light')
     }
     if(q.tide>=t){q.tide=0;q.shell=point(v)}
     break
   case 'heal':
     q.drinks++
     if(has(17))q.medicine=t+120
     break
   case 'burst':
     if(v.proc)break
     q.bursts++
     if(has(14)&&q.stored){
       while(q.stored){
         const to=target(s,p,11)
         if(!to)break
         fx(s,to,'storm',1.22,p)
         damage(s,hit,to,27);q.stored--
       }
     }
     if(has(23))q.fire=t+90
     if(has(26)){q.tide=t+90;p.dash=0}
     break
   case 'hit':
     if(v.source==='slash'||v.source==='bolt'){
       q.lastHit=t
       contact(s,q,has,v,hit)
     }
     break
   }
 }
 if(s.relics.length)moving(s,q,has,hit,shot)
 // Include kills paid by the effects above. A flute can only disable
 // and protect, so this pass can never cause a second kill.
 if(has(24))for(let i=0,end=events.length;i<end;i++){
   const v=events[i]
   if(v.kind==='kill'&&!v.departed&&distance(v,p)<=4){
     s.forge.shield=min(36,s.forge.shield+7)
     for(const b of s.shots)if(!b.friendly&&distance(b,v)<=4)b.defused=true
     pulse(s,hit,v,4,0,'wind',30)
   }
 }
 // Lock when the reward is earned, even if the player never opens the
 // dialog. The validating replay cannot observe UI opens or deferrals.
 if(relicReady(s))lockRelicOffer(s)
}
