import {distance,walkable} from './map.js'
import {weapons,starterCount,redStart,validWeapon,kinds} from './weapons.js'

// Match the mine's ordinary weaponFinds settlement list. Everything else
// has a separate unlock condition (seals, a contract, a voyage, etc.).
export const looseWeapon=id=>validWeapon(id)&&
 (id>=starterCount&&id<redStart||id>=33&&id<=36)
// Anyone who has brought home both railway weapons can challenge
// their own silhouette even after finding every ordinary drop.
function copyable(id,arsenal){
 return looseWeapon(id)||id===54&&arsenal.includes(52)&&arsenal.includes(53)
}
export const soulBonus=3
// The same ticketed trace must still be pending when this receipt is
// settled. A chest, repeat receipt or a bare outcome cannot pay the bonus.
export function soulReward(e,r){
 const q=e.revenant,v=r.revenant
 return r.success&&!r.voyage&&!r.tide&&q&&v?.outcome==='claimed'&&
   q.id===v.id&&q.weapon===v.weapon&&copyable(q.id,e.arsenal)&&!e.arsenal.includes(q.id)&&
   Array.isArray(r.weaponFinds)&&r.weaponFinds.includes(q.id)?soulBonus:0
}
export function pendingSoul(raw,arsenal){
 if(!copyable(raw?.id,arsenal)||arsenal.includes(raw.id)||!validWeapon(raw.weapon))return
 return {id:raw.id,weapon:raw.weapon}
}
export function lostSoul(finds,weapon,arsenal){
 if(!Array.isArray(finds)||!validWeapon(weapon))return
 const fresh=id=>looseWeapon(id)&&!arsenal.includes(id)
 const id=fresh(weapon)&&finds.includes(weapon)?weapon:finds.findLast(fresh)
 if(id!=null)return {id,weapon}
}
const formal=s=>s.expedition?.revenantVersion===1&&s.armory&&!s.spar&&!s.players&&!s.voyage&&!s.tide
export function soulResult(s){
 if(!formal(s))return
 const r=s.revenantResult
 const lost=s.done==='dead'&&lostSoul(s.weaponFinds,s.p.weapon,s.expedition.arsenal)
 if(!r&&!lost)return
 const result=r?{...r}:{}
 if(r&&s.armory.includes(r.id)&&r.outcome!=='claimed')result.outcome='found'
 if(lost)result.lost=lost
 return {revenant:result}
}

const {sin,cos,atan2,abs,round,max,min}=Math
const pos=({x,z})=>({x,z})
const aim=(o,p)=>atan2(p.x-o.x,p.z-o.z)
const note=(s,o,value)=>s.events.push({kind:'encounter',...pos(o),value})
const shine=(s,o,element,value)=>s.events.push({kind:'element',...pos(o),element,value,proc:true})
export const soulColor='#edacff'
const phase=(q,key,t=0)=>{q.phase=key;q.left=q.duration=t}
const inactive=q=>q.phase==='found'||q.phase==='claimed'
const inside=(s,q)=>!s.p.y&&distance(q.core,s.p)<=8.15
export function beginRevenant(s){
 if(!formal(s)||s.floor!==1)return
 const soul=pendingSoul(s.expedition.revenant,s.armory)
 if(!soul)return
 const a=s.m.rooms[s.m.start]
 // This strip between the east chest and the shift 4 chest is open in
 // every layout, including the relocated starter chest. No solid or RNG.
 s.m.revenant={...soul,x:a.x+6.75,z:a.z-1.08,room:a.id,r:1.52,
   core:{x:a.x+3.55,z:a.z-1.08},phase:'idle',foe:-1,breaks:0}
 s.revenantResult={...soul,outcome:'idle'}
}
function summon(s,q){
 const hp=round(285*(1+.21*(s.tier-1))*(1+.085*(s.level||0)))
 const e={...q.core,id:s.foes.length,tag:'guard',revenant:true,room:-1,hp,max:hp,
   angle:aim(q.core,s.p),step:0,walk:false,wind:0,stun:0,flash:0,cool:0,strike:0}
 q.foe=e.id
 s.foes.push(e)
 s.revenantResult.outcome='engaged'
 phase(q,'rise',24)
 shine(s,q.core,'void',1.7)
 note(s,q,'执灯魇 · 模仿「'+weapons[q.weapon].name+'」')
}
// The moth hangs from its own spindle. A hit never relocates an already
// announced danger zone. Only a living opponent in its arena can take damage.
export function soulDamage(s,e,n){
 const q=s.m.revenant
 if(!q||q.foe!==e.id||!inside(s,q)||q.phase==='rise'||q.phase==='away'||inactive(q))return 0
 const factor=q.phase==='open'?1.7:q.phase==='ring'||q.phase==='aim'?.63:1
 return min(e.hp,max(1,round(factor*n)))
}
export function soulFell(s,e){
 const q=s.m.revenant
 if(!q||q.foe!==e.id||q.phase==='drop'||inactive(q))return
 e.hp=0
 phase(q,'drop',12)
 s.revenantResult.outcome='dropped'
 shine(s,e,'void',2.32)
 shine(s,q,'light',1.44)
 note(s,q,'魂灯解锁 · 回紫圈拾取'+weapons[q.id].name)
}
function exposed(s,q,e){
 q.breaks++
 phase(q,'open',47)
 shine(s,e,'ice',1.88)
 note(s,e,'灯芯外露 · 追击伤害 +70%')
}
// Loaned weapons keep their family, cadence and reach. Crossbows stitch
// five rays, bows and staves three. A short blade sweeps the line faster
// than a hammer. Stop each tell where a real projectile would stop.
function windup(s,q,e){
 const w=weapons[q.weapon]
 e.angle=aim(e,s.p)
 const lines=w.ranged?w.kind==='crossbow'?5:3:1
 const gap=lines===5?.32:.47
 const r=w.ranged?.42:min(1.52,.82+w.power*.011)
 q.lanes=[]
 for(let i=0;i<lines;i++){
   const a=e.angle+gap*(i-(lines-1)/2)
   const x=sin(a),z=cos(a)
   let d=0
   const end=w.ranged?8.15:min(8.15,w.reach+4)
   while(d+.12<=end&&walkable(s.m,e.x+x*(d+.12),e.z+z*(d+.12),0))d+=.12
   q.lanes.push({...pos(e),a,xDir:x,zDir:z,d,r})
 }
 phase(q,'aim',29+round(w.period*.65))
}
function overlaps(l,p){
 const x=p.x-l.x,z=p.z-l.z
 const d=x*l.xDir+z*l.zDir
 return d>=-.22&&d<=l.d&&abs(x*l.zDir-z*l.xDir)<=l.r
}
function discharge(s,q,e,hurt){
 const ring=q.phase==='ring',w=weapons[q.weapon],p=s.p
 const contact=ring?distance(q.core,p)>q.safe:q.lanes.some(l=>overlaps(l,p))
 const roll=p.roll,parry=p.parry
 const reason=ring?'收魂环':w.ranged?'穿灯齐射':'斩灯长锋'
 const tip=ring?'在红环闭合前进入内侧青圈。':'横移出红道，或迎着冲击翻滚。'
 e.strike=12
 shine(s,e,ring?'void':w.element,ring?q.safe:1.27)
 if(contact)hurt(s,ring?23:w.ranged?17:21,p,e,{...pos(e),reason:'执灯魇 · '+reason,tip})
 if(e.hp<=0||p.hp<=0)return // a parry can shatter the lamp
 q.last=ring?'ring':'lanes'
 q.ringNext=!ring
 if(ring&&!contact||contact&&(roll||parry&&!p.parry))exposed(s,q,e)
 else phase(q,'rest',ring?26:17)
}
export function stepRevenant(s,k,hurt,give){
 const q=s.m.revenant
 if(!q||!formal(s)||s.floor!==1||s.done||!s.p.hp||inactive(q))return
 const e=s.foes[q.foe],p=s.p
 if(s.armory.includes(q.id)){
   if(e)e.hp=0
   phase(q,'found')
   s.revenantResult.outcome='found'
   note(s,q,'已从别处获得'+weapons[q.id].name+' · 蓝门撤离')
   return
 }
 const pressed=!!(k&(16<<17)),tap=pressed&&!q.held
 q.held=pressed
 if(q.left)q.left--
 if(q.phase==='idle'||q.phase==='drop'){
   if(!tap||q.left||p.roll||p.y||distance(p,q)>q.r||s.events.some(v=>v.kind==='chest'))return
   if(q.phase==='idle')summon(s,q)
   else{
     phase(q,'claimed')
     s.revenantResult.outcome='claimed'
     give(s,q.id)
     if(s.expedition.switchblade===1)give(s,54)
     shine(s,q,'light',1.8)
     note(s,p,'夺回'+weapons[q.id].name+' · 蓝门撤离另得 '+soulBonus+' 碎晶')
   }
   return
 }
 e.x=q.core.x;e.z=q.core.z
 if(!inside(s,q)){
   if(q.phase!=='away'){q.restHp=e.hp;e.hp=0;phase(q,'away')}
   return
 }
 if(q.phase==='away'){
   e.hp=q.restHp;e.strike=e.stun=e.flash=0
   phase(q,'rise',18)
   return
 }
 if(e.strike)e.strike--
 if(e.flash)e.flash--
 if(e.stun)e.stun--
 if(q.phase!=='aim'&&!e.strike)e.angle=aim(e,p)
 if(q.left)return
 if(q.phase==='aim'||q.phase==='ring')discharge(s,q,e,hurt)
 else if(q.ringNext){
   q.safe=2.04
   phase(q,'ring',46)
 }else windup(s,q,e)
}
export function revenantTarget(s){
 const q=s.m.revenant
 if(!q||s.done||inactive(q)||s.floor!==1||s.armory.includes(q.id))return null
 const fight=q.phase!=='idle'&&q.phase!=='drop'
 return {...pos(fight?q.core:q),room:q.room,color:soulColor,
   objective:fight?'追魂 · 执灯魇':(q.phase==='drop'?'拾取':'追魂')+' · '+weapons[q.id].name}
}
export function soulHint(s,pad,touch){
 const q=s.m.revenant
 if(!q||inactive(q)||s.channel||s.done||!s.p.hp)return ''
 const name=weapons[q.id].name
 const verb=touch?'点搜箱':pad?'按 A':'按 F'
 if(q.phase==='idle'||q.phase==='drop'){
   const d=distance(s.p,q)
   if(d<=q.r)return verb+(q.phase==='idle'?' 唤醒执灯魇 · 带回 +'+soulBonus+' 碎晶':' 拾取'+name+' · 撤离入库')
   return d<3.45||s.nav===10?(q.phase==='idle'?'追魂 · 靠近紫灯':'回紫灯拾取')+' '+name:''
 }
 if(q.phase==='away')return s.nav===10?'追魂 · 回到紫灯附近':''
 const arm=weapons[q.weapon],seconds=(Math.ceil(q.left/3)/10).toFixed(1)+'秒'
 if(q.phase==='aim')return kinds[arm.kind]+(arm.ranged?'齐射':'斩灯')+' · 横移出红道 '+seconds
 if(q.phase==='ring')return distance(s.p,q.core)<=q.safe?'守在青圈 · 等待破绽 '+seconds:'收魂 · 快贴身进青圈 '+seconds
 if(q.phase==='open')return '灯芯外露 · 追击 +70% '+seconds
 return q.phase==='rise'?'执灯魇 · 模仿'+arm.name:q.ringNext?'收魂将至 · 贴近执灯魇':'追魂 · 准备横移'
}
