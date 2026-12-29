import {walkable,distance} from './map.js'
// Shield lines lock to the miner's predicted path when the plates snap
// together. No RNG or new state in legacy recordings and T1 expeditions.
const turn=(p,e)=>Math.atan2(e.x-p.x,e.z-p.z)
function lane(s,e,a){
 const dx=Math.sin(a),dz=Math.cos(a)
 let length=0
 for(let i=1;i<=96;i++){
   const t=i/8
   if(!walkable(s.m,e.x+dx*t,e.z+dz*t,0))break
   length=t
 }
 return {x:e.x,z:e.z,dx,dz,length,r:.72}
}
export function exposedTo(l,p){
 const x=p.x-l.x,z=p.z-l.z,d=x*l.dx+z*l.dz
 return d>=0&&d<=l.length&&Math.abs(x*l.dz-z*l.dx)<=l.r
}
function drop(e,q){
 q.left=0
 e.cool=28
 e.wind=0
 e.stun=Math.max(18,e.stun||0)
}
function split(s,e){
 const q=e.intercept
 drop(e,q)
 q.broken=36
 e.stun=36
 s.events.push({kind:'element',x:e.x,z:e.z,element:'steel',value:2.1,shield:'split',id:e.id,owner:s.p.slot})
 s.events.push({kind:'encounter',x:e.x,z:e.z,value:'鸢盾破裂 · 趁机追击'})
}
export function shieldHit(s,e,source,angle){
 const q=e.intercept
 if(!q?.left)return false
 if(source==='slash'||source==='burst'||source==='machine'&&distance(s.p,e)<3.2){
   split(s,e);return false
 }
 if(source!=='bolt'&&source!=='machine')return false
 if(Math.cos(q.a-angle)>-.48||distance(s.p,e)<2.5){
   split(s,e);return false
 }
 if(!q.lastBlock||s.tick-q.lastBlock>=6){
   q.lastBlock=s.tick
   s.events.push({kind:'element',element:'steel',shield:'block',owner:s.p.slot,id:e.id,x:e.x+.84*Math.sin(q.a),z:e.z+.84*Math.cos(q.a),value:1.25})
 }
 return true
}
export function stepShield(s,e,hurt){
 const p=s.p,q=e.intercept
 if(q?.left){
   e.walk=false
   if(e.stun){drop(e,q);return false}
   if(--q.left)return true
   // A lane can connect at most once, even where the fan overlaps.
   if(q.lanes.some(l=>exposedTo(l,p))){
     hurt(s,e.tag==='elite'?18:13,p,e,{x:e.x,z:e.z,reason:'鸢盾 · 穿刺',tip:'横移离开铜线，或贴近用近战和震荡打碎鸢盾。'})
   }
   for(const l of q.lanes)s.events.push({kind:'element',x:l.x+l.dx*l.length,z:l.z+l.dz*l.length,element:'fire',fromX:l.x,fromZ:l.z,value:1.1})
   drop(e,q)
   return true
 }
 if(q?.broken)q.broken--
 if(q?.cool){q.cool--;return false}
 if(e.stun||e.wind||e.strike||e.sigil||e.ward||e.ignited)return false
 if(e.tag!=='elite'&&(e.tag!=='guard'||e.id%(s.tier===2?4:s.tier===3?2:1)))return false
 if(s.tier===2&&e.room===s.m.start)return false
 const d=distance(p,e)
 if(d<4||d>11.8)return false
 // Do not carpet the same room in simultaneous telegraphs. Stagger a
 // second soldier even at T4 and avoid competing with the owl's aim.
 if(s.collector?.active&&['aim','dive','sweep'].includes(s.collector.phase))return false
 if(s.tick<(s.m.nextShieldAt||0))return false
 for(const o of s.foes)if(o.hp>0&&o.intercept?.left)return false
 const a=turn(e,p),center=lane(s,e,a)
 if(center.length+.01<d)return false
 const lanes=[center],duration=s.tier===2?39:s.tier===3?32:26
 if(s.tier>2||e.tag==='elite'){
   // Lock one line on the present position, and a pair across the route.
   const spread=Math.min(.51,Math.atan(2.85/d))
   lanes.push(lane(s,e,a-spread),lane(s,e,a+spread))
 }
 if(p.walk&&s.tier>2){
   const lead={x:p.x+Math.sin(p.moveAngle)*duration*.185,z:p.z+Math.cos(p.moveAngle)*duration*.185}
   const look=turn(e,lead)
   if(lanes.every(l=>l.dx*Math.sin(look)+l.dz*Math.cos(look)<.96))lanes[Math.sin(look-a)>0?2:1]=lane(s,e,look)
 }
 e.walk=false;e.angle=a
 e.intercept={a,lanes,left:duration,duration,cool:140}
 s.m.nextShieldAt=s.tick+duration+(s.tier===4?8:20)
 if(!s.hasSeenShield){
   s.hasSeenShield=true
   s.events.push({kind:'encounter',x:e.x,z:e.z,value:'鸢盾拦箭 · 离开红线，绕后或挥刀'})
 }
 return true
}
