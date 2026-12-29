import {ailmentsAt} from './reactions.js'
import {distance,walkable} from './map.js'
import {weapons} from './weapons.js'
import {inflict,chill} from './forge-combat.js'
import {shieldHit} from './intercept.js'

export const cadences={
 steel:{name:'碎甲',desc:'打碎鸢盾，打断蓄力。对举盾或蓄力的目标增伤。',color:'#c6e2ff'},
 fire:{name:'爆心',desc:'在目标脚下炸开火环，点燃周围敌人。',color:'#ff9852'},
 ice:{name:'冰扇',desc:'扇形洒霜，冻住小怪，减速其余目标。',color:'#87f5ff'},
 storm:{name:'走雷',desc:'闪电在相邻敌人间跳跃，最多命中四人。',color:'#d0afff'},
 wind:{name:'贯风',desc:'贯穿一线，击退小怪，翻滚冷却缩短 0.6 秒。',color:'#6dffcd'},
 venom:{name:'萃毒',desc:'施毒，按已有燃烧、中毒、流血追加两跳伤害，最多追加 30。',color:'#b2f563'},
 void:{name:'坠星',desc:'把周围小怪拉向目标。目标失血越多，伤害越高。',color:'#d1a0ff'},
 blood:{name:'饮血',desc:'撕开流血伤口，吸回 6 生命。自身半血以下多吸 4。',color:'#ff8599'},
 light:{name:'折光',desc:'得 5 护盾，消去周围最多三枚敌弹，每枚再加 3 护盾。',color:'#ffe683'}
}

// The swap is already a recorded input. The ticket, not the input's
// origin (inventory, quick key or thumb), chooses the rules for a run.
const windowTicks=36,accent=12,recovery=75
export function beginCadence(s){
 if(s.expedition.cadence===1&&s.armory.length>1)
   s.cadence={floor:s.floor,seq:0,last:0,ready:0,casts:0,strongCasts:0}
}
function reset(q){
 q.last=q.seq
 q.first=q.open=null
}
export function checkCadence(s){
 const q=s.cadence
 if(q.floor!==s.floor||s.m.skyrail?.riding||s.spar?.wave!==q.wave){
   reset(q);q.floor=s.floor;q.wave=s.spar?.wave;q.cast=null
 }
}
// Each trigger pull has one serial, shared by every pellet and every
// piercing contact. A missed swing breaks the sequence. Late arrows from
// before a weapon change or from an older trigger can never advance it.
export function cadenceContact(s,seq){
 const q=s.cadence,t=s.tick
 if(!(seq>q.last))return
 const consecutive=seq===q.last+1&&q.first!=null&&t-q.first<=45
 q.last=seq
 q.first=null
 if(q.ready>t||q.open!=null&&t-q.open<=windowTicks)return
 if(consecutive)q.open=t
 else q.first=t
}
export function cadenceCounter(s){
 const q=s.cadence
 if(q&&q.ready<=s.tick){
   reset(q);q.open=s.tick
 }
}
// HUD calls this at the end of tick n to show what a swap on n+1 will
// do. The simulation always passes the actual tick of the swap.
export function cadenceTiming(s,t=s.tick+1){
 const q=s.cadence
 if(!q||q.floor!==s.floor||q.open==null||s.p.hp<=0||s.done||s.m.skyrail?.riding)return
 const age=t-q.open
 if(age>windowTicks)return
 return {left:(windowTicks-age+1)/windowTicks,strong:age<=accent}
}

const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
function clear(m,a,b){
 const n=Math.ceil(distance(a,b)/.25)
 for(let i=1;i<n;i++)if(!walkable(m,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,0))return false
 return true
}
const available=e=>e.hp>0&&!e.ward
function nearest(s,foes,center,range,seen){
 let target
 for(const e of foes)if(!seen.includes(e)){
   const d=distance(center,e)
   if(d<range&&clear(s.m,center,e)){target=e;range=d}
 }
 return target
}
function first(s,foes,range){
 const p=s.p
 let best,score=Infinity
 for(const e of foes){
   const d=distance(p,e)
   if(d>range)continue
   // Aim wins over distance, but a close attacker can be picked up even
   // if the last hit killed the auto-aim target and the stick is neutral.
   const k=d-12*Math.cos(angle(p,e)-p.angle)
   if(k<score&&clear(s.m,p,e)){best=e;score=k}
 }
 return best
}
// Pure query used by both targeting reticles and the authoritative cast.
// Never store an actor reference on the miner or in a replay event.
export function cadencePlan(s,element){
 const {p}=s,wind=element==='wind',ice=element==='ice'
 const range=wind?15:ice?9:12
 const foes=s.foes.filter(e=>{
   if(!available(e))return false
   if(e.whale){
     const q=e.whaleState
     return s.tide?.live&&q&&!['deep','dive','shatter'].includes(q.phase)&&!(q.phase==='breach'&&q.left>33)
   }
   if(e.twin)return !['rise','away','idle','done'].includes(s.m.twins?.phase)
   return true
 })
 // The owl can take direct impacts but never joins the floor's kill list.
 const owl=s.collector
 if(owl?.active&&owl.hp>0&&owl.floor===s.floor&&owl.phase!=='arrival')foes.push(owl)
 const lead=first(s,foes,range),targets=lead?[lead]:[]
 const arrows=element==='light'?s.shots.filter(b=>!b.friendly&&!b.defused&&distance(p,b)<=5&&clear(s.m,p,b))
   .sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,3):[]
 if(!lead)return {targets,arrows}
 if(wind||ice){
   const a=angle(p,lead)
   const others=foes.filter(e=>{
     if(e===lead)return false
     const d=distance(p,e),turn=angle(p,e)-a
     return d<=range&&(ice?Math.cos(turn)>=.6:Math.cos(turn)>0&&Math.abs(d*Math.sin(turn))<=1.15)&&clear(s.m,p,e)
   })
   targets.push(...others.sort((u,v)=>distance(p,u)-distance(p,v)).slice(0,3))
 }else if(['storm','fire','void'].includes(element)){
   const chain=element==='storm'
   while(targets.length<4){
     const e=nearest(s,foes,chain?targets.at(-1):lead,chain?4.8:3.4,targets)
     if(!e)break
     targets.push(e)
   }
 }
 return {targets,arrows}
}
function displace(s,e,a,d){
 for(let r=.14;r<=d;r+=.14){
   const x=e.x+Math.sin(a)*.14,z=e.z+Math.cos(a)*.14
   if(!walkable(s.m,x,z))break
   e.x=x;e.z=z
 }
}
function power(e,element,i,t){
 switch(element){
   case 'steel':return 39+(e.wind||e.intercept?.left?16:0)
   case 'fire':return i?14:24
   case 'storm':return [33,24,17,11][i]
   case 'wind':return i?18:26
   case 'ice':return i?15:23
   case 'void':return i?13:20+30*(1-e.hp/e.max)
   case 'blood':return 25
   case 'light':return 22
   case 'venom':{
     let bonus=0
     for(const type of ['burn','poison','bleed'])if(e[type+'Until']>=t)bonus+=2*e[type+'Damage']
     return 16+Math.min(30,bonus)
   }
 }
}
function affect(s,e,element,i,lead){
 const ordinary=e.tag==='guard'||e.tag==='bow'
 if(element==='ice')chill(s,e,3)
 if(element==='fire')inflict(s,e,'burn',7,3)
 if(element==='blood')inflict(s,e,'bleed',7,3)
 if(element==='venom')inflict(s,e,'poison',10,4)
 if(e.tag==='boss'||e.racer||e.twin||e.whale||e.star)return
 if(element==='steel'||element==='ice'&&ordinary){
   e.wind=0;e.stun=Math.max(e.stun||0,element==='steel'?15:23)
 }
 if(!ordinary)return
 if(element==='wind')displace(s,e,angle(s.p,e),1.54)
 if(element==='void'&&i)displace(s,e,angle(e,lead),distance(e,lead)-1.15)
}

export function cadenceSwap(s,hit,react){
 const q=s.cadence,p=s.p,t=s.tick,beat=cadenceTiming(s,t)
 reset(q)
 if(!beat)return
 const w=weapons[p.weapon],element=w.element
 const {targets,arrows}=cadencePlan(s,element),lead=targets[0]
 const spark=(o,from,value)=>s.events.push({kind:'element',weapon:w.id,element,x:o.x,z:o.z,fromX:from.x,fromZ:from.z,value})
 const marks=[]
 let from=p,reaction
 for(const [i,e] of targets.entries()){
   if(!available(e))continue
   const hp=e.hp
   const pre=ailmentsAt(e,t)
   const n=power(e,element,i,t)*(beat.strong?1.35:1)
   if(element==='steel'&&e.intercept?.left)shieldHit(s,e,'slash',angle(p,e))
   hit(s,e,n,'cadence',true,angle(from,e),{weapon:w.id,strong:beat.strong})
   if(!(e.hp<hp))continue
   marks.push({x:e.x,z:e.z})
   spark(e,from,!i&&(element==='fire'||element==='void')?3.4:i?.89:1.62)
   if(element==='storm')from=e
   if(e.hp>0&&e!==s.collector)affect(s,e,element,i,lead)
   // Exactly one contact can consume an elemental reaction. No direct
   // strike rolls, echoes, mastery casts or secondary reaction chains.
   if(!i)reaction=react(s,w,e,pre,hit)
 }
 if(!marks.length&&!arrows.length)return
 for(const b of arrows){
   b.defused=true;spark(b,p,.82)
 }
 if(element==='wind')p.dash=Math.max(0,p.dash-18)
 if(element==='blood')p.hp=Math.min(p.max,p.hp+(p.hp*2<p.max?10:6))
 if(element==='light')s.forge.shield=Math.min(36,s.forge.shield+5+arrows.length*3)
 q.casts++
 if(beat.strong)q.strongCasts++
 q.ready=t+recovery
 q.cast={at:t,element,marks,x:p.x,z:p.z,strong:beat.strong,reaction}
 s.events.push({kind:'cadence',x:p.x,z:p.z,element,weapon:w.id,strong:beat.strong,value:marks.length})
}
