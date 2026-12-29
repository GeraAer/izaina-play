import {distance,walkable} from './map.js'

// A countercut locks to the second hit. Changing flanks or swapping a
// weapon punishes the locked guard. No extra dice or AI in older tickets.
const facing=(u,p)=>Math.atan2(p.x-u.x,p.z-u.z)
const effect=(s,e,value)=>s.events.push({kind:'encounter',x:e.x,z:e.z,value})
const flare=(s,e,element)=>s.events.push({kind:'element',x:e.x,z:e.z,element,value:2.3})
function expose(s,e,value){
 const q=e.returnCut
 q.left=0;q.open=s.tick+39;q.until=s.tick+156
 e.stun=Math.max(e.stun||0,21);e.cool=Math.max(e.cool||0,25)
 flare(s,e,'ice')
 effect(s,e,value+' · 追击 +60%')
}
export function covers(e,p){
 const q=e.returnCut
 return Math.cos(facing(e,p)-q.a)>q.cos
}
export function cutFactor(s,e,source,weapon){
 const q=e.returnCut
 if(q?.open>s.tick)return 1.6
 if(q?.left){
   if(source==='counter'||source==='burst'||!covers(e,s.p)||weapon!=null&&q.weapon!==weapon){
     expose(s,e,source==='counter'?'弹反破势':source==='burst'?'震荡破势':weapon!=null&&q.weapon!==weapon?'换武破势':'绕背破势')
     return 1.6
   }
   return source==='slash'||source==='bolt'?.16:1
 }
 if(source!=='slash'||s.tick<q?.until||s.tick<s.m.cutAt||e.wind&&!e.deputy||e.ward||e.strike||e.sigil||e.intercept?.left||e.warden?.traps?.length)return 1
 if(e.tag!=='boss'&&e.tag!=='elite'&&!e.deputy||e.racer||e.revenant||e.star||e.whale||e.twin||e.collector||e.room<0)return 1
 if(e.deputy){
   if(q?.until||q?.open)return 1
   const a=facing(e,s.p),duration=46,half=1.14
   e.returnCut={first:s.tick,weapon,a,duration,left:duration,half,cos:Math.cos(half),r:3.55}
   e.angle=a;e.walk=false;e.stun=e.wind=0
   return 1
 }
 if(!q||s.tick-q.first>54||q.weapon!==weapon){
   e.returnCut={first:s.tick,weapon};return 1
 }
 if(q.first===s.tick)return 1
 const a=facing(e,s.p),duration=s.tier===2?33:s.tier===3?29:25,half=1.29
 Object.assign(q,{a,left:duration,duration,half,cos:Math.cos(half),r:e.tag==='boss'?5:4.35})
 e.angle=a;e.walk=false;e.stun=0
 s.m.cutAt=s.tick+duration+52
 effect(s,e,'回锋 · 换武或绕背')
 return 1
}
export function stepCut(s,e,deflect,hurt){
 const q=e.returnCut,p=s.p
 if(e.ward||e.stun>6){q.left=0;q.until=s.tick+100;return false}
 if(e.flash)e.flash--
 if(--q.left)return true
 q.until=s.tick+156
 e.strike=12;e.cool=36
 flare(s,e,'fire')
 const d=distance(e,p)
 let close=d<q.r&&covers(e,p)
 for(let i=1;close&&i<10;i++)close=walkable(s.m,e.x+(p.x-e.x)*i/10,e.z+(p.z-e.z)*i/10,0)
 if(!close||p.roll){
   expose(s,e,'挥空')
 }else if(!deflect(s,e)){
   hurt(s,e.deputy?8:e.tag==='boss'?19:13,p,e,{x:e.x,z:e.z,reason:'回锋横扫',tip:'橙扇出现后换一把武器攻击，或翻滚到身后。'})
 }
 return true
}

export function outfitDeputy(rig){
 const {head,armL}=Object.fromEntries(rig.map(q=>[q.name,q.blocks]))
 const block=(part,x,y,z,w,h,d,c,a=0,g=0)=>part.push([x,y,z,w,h,d,c,g,a,0,0])
 const bronze=0xa75826,gold=0xffbe51,ink=0x17283d,live=0x65fff1
 for(const s of [-1,1]){
   block(head,.44*s,.61,0,.19,.25,.49,bronze)
   block(head,.55*s,.82,.03,.15,.52,.19,gold,-.45*s)
   block(head,.65*s,1,.03,.15,.15,.21,live,0,1)
 }
 block(head,0,.91,.12,.16,.55,.33,bronze)
 block(head,0,1.09,0,.22,.31,.65,gold)
 block(armL,0,-.73,.37,.93,1.1,.19,bronze)
 block(armL,0,-.73,.48,.79,.95,.095,ink)
 for(const side of [-1,1])block(armL,side*.37,-.73,.54,.1,1,.09,gold)
 block(armL,0,-.73,.54,.49,.49,.115,gold,.785)
 block(armL,0,-.73,.62,.27,.27,.095,live,.785,1)
}
