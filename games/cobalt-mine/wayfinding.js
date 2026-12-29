import {revenantTarget} from './revenant.js'
import {kilnTarget} from './kiln.js'
import {skyrailTarget} from './skyrail.js'
import {racerTarget,racers} from './racer.js'
import {tideTarget} from './tide.js'
import {roomAt,route,distance,stairRun,stairLanding} from './map.js'
// UI-only. Stored on the local view of a raid and never used by the simulation.
import {trialBeacon} from './forge-trials.js'
import {nightBeacon} from './nightshift.js'
export function beacon(s){
 if(!s.armory||s.spar||!s.nav||s.artifact!=null)return
 if(s.tide)return tideTarget(s)
 if(s.voyage){
   const port=s.voyage.ports[s.nav-1]
   if(port&&s.voyage.cleared===s.floor&&s.floor<3)return {...port,objective:port.name+' · 继续航行'}
   return
 }
 if(s.nav===10)return revenantTarget(s)
 if(s.nav===8)return kilnTarget(s)
 if(s.nav===9)return skyrailTarget(s)
 if(s.nav===7){
   const o=racerTarget(s),q=s.m.racer
   if(!o){
     if(s.floor!==1||!s.expedition.racer||q||s.opened)return
     const c=s.m.chests.find(c=>c.starter&&!c.open)||s.m.chests.find(c=>c.room===s.m.start&&!c.open)
     if(!c)return
     return {...c,objective:'先开箱 · 等待对手',color:'#ffd675'}
   }
   return {x:o.x,z:o.z,room:roomAt(s.m,o)?.id??s.m.start,objective:q.phase==='drop'?'拾取行囊':'截击 '+racers[q.kind].name,color:'#ff9154'}
 }
 if(s.nav===3)return nightBeacon(s)
 const pin=s.marker?.m===s.m?s.marker:null
 const {m,p}=s
 const from=roomAt(m,p)
 if(!from)return
 function nearest(list){
   let best=null,cost=Infinity
   for(const o of list){
     const n=route(m,from.id,o.room).length*32+distance(p,o)
     if(n<cost){cost=n;best=o}
   }
   return best
 }
 const w=s.questWeapon
 let objective=s.nav
 if(w!=null){
   const floor=1+Math.floor((w-8)/3)
   if(w===52||w===53){
     const c=m.caravan
     if(s.floor===2&&c){
       if(c.phase==='done'||c.phase==='lost')return
       const fork=c.phase==='fork',a=fork?c.pads[w-52]:c
       return {room:roomAt(m,a)?.id??m.start,x:a.x,z:a.z,objective:fork?(w===52?'绿轨救人':'金轨抢矿'):c.phase==='idle'?'金灯接车':'跟车过桥',color:w===52?'#89ffbd':'#ffd26b'}
     }
   }
   if(w===41){
     const c=m.twins
     if(c&&c.phase==='idle')return {...c,room:m.start,objective:'翻滚进双色圈',color:'#ffce80'}
     if(c)return
   }
   if(w>=33&&w<=36){
     const t=nearest((m.trials||[]).filter(o=>o.kind===w-33&&o.phase!=='done'))
     if(t)return {...t,objective:t.name,color:'#ffbe56'}
     objective=1
   }
   if(w>=8&&w<=22&&s.floor>floor||w===41&&s.floor>1||(w===52||w===53)&&s.floor>2){
     const a=nearest(m.stairs.filter(a=>a.dir===-1))
     if(!a)return
     const end=stairRun+stairLanding-.55
     return {stair:true,flight:a,room:a.room,x:a.x+a.dx*end,z:a.z+a.dz*end,objective:'回到 '+a.to+'F',color:'#ffcb55'}
   }
   if(w>=8&&w<=22&&floor===s.floor){
     const part=(w-8)%3
     if(part===1&&!m.eliteDown){
       const enemy=nearest(s.foes.filter(o=>o.tag==='elite'&&o.hp>0&&!o.twin))
       if(enemy)return {x:enemy.x,z:enemy.z,room:enemy.room,objective:'击败精英',color:'#fbb5ef'}
     }
     if(part!==2){
       const c=nearest(m.chests.filter(o=>!o.open&&!o.royal))
       if(c)return {...c,objective:part?'搜箱取武':'本层宝箱',color:'#ffd268'}
     }
     objective=4
   }
   if(w===23)objective=s.foes.some(o=>o.tag==='boss'&&o.hp>0)?4:1
 }
 if(objective===6){
   if(pin?.mode===6&&['idle','failed'].includes(pin.o.phase))return {...pin.o,objective:'工匠台 · '+pin.o.name,color:'#fdc671'}
   return trialBeacon(s)
 }
 if(objective===4){
   const live=s.foes.some(e=>e.room===m.boss&&e.hp>0&&e.tag==='boss')
   if(live)return {...m.rooms[m.boss],room:m.boss,objective:'本层首领',color:'#ff8461'}
   const chest=nearest(m.chests.filter(o=>o.royal&&!o.open))
   if(chest)return {...chest,objective:'首领秘藏',color:'#ffcb55'}
   return
 }
 if(s.nav===5){
   const chosen=pin?.mode===5&&pin.o
   const chest=chosen&&!chosen.open?chosen:nearest(m.chests.filter(c=>!c.open&&(!c.royal||!s.foes.some(e=>e.tag==='boss'&&e.hp>0))&&(m.rooms[c.room].seen||distance(c,p)<18)))
   if(chest)return {...chest,objective:chest.royal?'首领秘藏':'宝箱',color:'#ffcb55'}
   return
 }
 if(pin?.mode===2&&!pin.o.spent)return {...pin.o,objective:pin.o.ready?'补给台':'清守卫取补给',color:'#92ffad'}
 if(s.nav===2&&s.floor>1&&s.rescued!=null&&!((s.expedition.rescued|s.rescued)&1<<(s.floor-1))){
   const c=nearest(m.caches.filter(c=>!c.spent))
   if(c)return {...c,objective:c.ready?'靠近补给台':'救援 · 清守卫',color:'#92ffad'}
 }
 if(s.floor<5){
   const a=nearest(m.stairs.filter(a=>a.dir===1))
   // Aim through the seam, still inside the walkable half-landing.
   const end=stairRun+stairLanding-.55
   if(a)return {stair:true,flight:a,room:a.room,x:a.x+a.dx*end,z:a.z+a.dz*end,objective:'金梯上 '+a.to+'F',color:'#ffcb55'}
 }else{
   if(s.rite)return {...s.rite.goal,room:m.boss,objective:'誓约 '+s.rite.i+'/3',color:'#ffb246'}
   const boss=s.foes.find(o=>o.tag==='boss'&&o.hp>0)
   if(boss?.ward)return {...boss.ward,room:m.boss,objective:boss.ward.beat?'引火破印':'冰环破印',color:boss.ward.beat?'#ffb246':'#84f8ff'}
   if(boss)return {room:boss.room,x:boss.x,z:boss.z,objective:'击败赤曜君王',color:'#ffb246'}
   const c=nearest(m.chests.filter(c=>c.royal&&!c.open))
   if(c)return {...c,objective:'搜寻秘藏',color:'#ffb246'}
 }
}
export const navModes=['撤离 · 蓝门','登顶 · 金梯','救援 · 补给台','第十盏灯 · 3F 至 5F','本层首领 · 秘藏','附近宝箱','工匠台 · 挑战','竞争矿工 · 夺包','熔枷炉 · 3F','风帆索道 · 4F','追魂 · 紫灯']
export const navCount=s=>s.expedition?.racer&&s.floor===1?8:7

export function nextNav(s){
 const n=(s.nav||0)+1
 if(n<navCount(s))return n
 if(n<=8&&s.expedition?.kiln===1)return 8
 if(n<=9&&s.expedition?.skyrail===1)return 9
 if(n<=10&&s.m?.revenant&&revenantTarget(s))return 10
 return 0
}

// An explicit tap can walk onto a visible flight. Leave all interactions in
// front of the player intact. Recorded inputs are ordinary, steerable steps.
export function climbHere(s){
 const {m,p}=s
 if(!s.armory||s.tide||s.voyage||s.spar||s.players||s.done||s.channel||s.readyAtLift||s.rite||s.artifact!=null||s.floor>=5||!p.hp)return
 const a=roomAt(m,p)?.stairs?.find(o=>o.dir===1)
 if(!a||distance(p,a)>6.65||a===m.lock?.stair)return
 if(m.chests.some(c=>!c.open&&distance(c,p)<4.5)||m.trials?.some(c=>c.phase!=='done'&&(distance(c,p)<3.85||c.phase==='active'))||
    m.night&&m.night.phase!=='done'&&distance(m.night,p)<10||
    m.kiln&&!['done','lost'].includes(m.kiln.phase)&&distance(m.kiln,p)<6.5||
    m.skyrail?.phase==='idle'&&distance(m.skyrail,p)<4||
    m.caravan&&!['done','lost'].includes(m.caravan.phase)&&distance(m.caravan,p)<5.5)return
 const end=stairRun+stairLanding-.55
 return {flight:a,stair:true,room:a.room,x:a.x+a.dx*end,z:a.z+a.dz*end}
}
export function climbInput(s,k,follow){
 let plan=s.climbing
 const pressed=k&(16<<17)
 if(plan&&(plan.map!==s.m||s.tick>=plan.until||s.channel||s.m.lock?.stair===plan.dest.flight||k&65536||k&(4<<17)||pressed)){
   s.climbing=null
   if(pressed&&plan.map===s.m)return k
   plan=null
 }
 if(!plan&&pressed&&!(k&((4<<17)|65536))){
   const dest=climbHere(s)
   if(dest)plan=s.climbing={map:s.m,dest,until:s.tick+132}
 }
 if(!plan)return k
 const dir=follow(s,plan.dest)
 if(dir==null){s.climbing=null;return k}
 return (k&~((16<<17)|(3<<23)|255))|65536|(Math.round(dir*128/Math.PI)&255)
}
