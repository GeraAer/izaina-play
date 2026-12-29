import {distance} from './map.js'
import {species} from './bestiary.js'
import {wardens} from './wardens.js'

// Use only the replay's tally. Earlier versions did not record a dispatch.
export const promotionText=['','至少搜一箱','登上 2F，搜两箱或完成押运','搜三箱，击败 3F 或更高层首领']
export function promoted(r){
 if(!r.success||r.tide||r.voyage||r.tier>=4)return r.tier
 if(!r.dispatch)return Math.min(4,r.tier+1)
 const ok=r.tier===1?r.opened>=1:r.tier===2?r.bestFloor>=2&&(r.opened>=2||['rescue','ore'].includes(r.dispatch)):!!(r.crowns&28)&&r.opened>=3
 return r.tier+Number(ok)
}
export const dispatchFates={ore:'炉渣线 · 抢回矿石',rescue:'救生线 · 接回矿工',lost:'矿车倾覆',active:'中途离队'}
export function wound(s,p,loss,enemy,spot){
 const origin=spot||enemy||p
 const loc=Number.isFinite(origin.x)&&Number.isFinite(origin.z)?origin:
   Number.isFinite(enemy?.x)&&Number.isFinite(enemy?.z)?enemy:p
 const kind=origin.kind
 const who=spot?.tag?spot:enemy
 let source=who?.variant?species[who.variant][0]:who?.tag==='boss'?wardens[s.floor-1][0]:
   ({guard:'钻芒卫兵',bow:'凿岩射手',elite:'癫狂矿工'})[who?.tag]
 let why=origin.reason,tip=origin.tip
 if(kind==='pick'||kind==='prism'||kind==='pool'||kind==='impact'){
   if(!who?.variant){why=wardens[s.floor-1][1];tip=wardens[s.floor-1][2]}
 }
 if(!why&&who?.variant===7&&spot?.arrow){why='镜甲反弹';tip='先用近战击碎镜甲，再开弓。'}
 if(!why&&who?.variant===2&&spot?.arrow){why='抽髓箭';tip='箭矢还会夺走能量，横移躲开。'}
 if(!why&&spot?.arrow){why=(source||'守卫')+' · 箭';tip='射手蓄力时横移，或绕到石柱后。'}
 if(!why&&who?.tag==='boss'){why=source+' · 重击';tip='锤落前翻滚，等它收手再打。'}
 const reason=why||source||'井下机关'
 const r={reason,tip:tip||'看脚下红圈，贴身翻滚穿到背面。',loss,at:s.tick,level:s.floor,x:loc.x-p.x,z:loc.z-p.z}
 ;(s.injuries??=[]).push(r)
 if(s.injuries.length>3)s.injuries.shift()
 s.events.at(-1).bearing=r.x||r.z?Math.atan2(-r.x,-r.z):(p.angle||0)+Math.PI
}
export function incoming(e){
 return {x:e.x,z:e.z,tag:e.tag,variant:e.variant,arrow:true,kind:e.kind}
}
// Walking into an exit provides half a second to release the stick. Once
// released, turned, rolled, or targeted by a pin the normal motion resumes.
export function slowAtGate(s,p,dir){
 if(!s.channel||s.channel>18||s.lockPin||p.roll||!p.walk||
   Math.cos(dir-p.gateDir)<.975){p.gateDir=undefined;return}
 if(p.gateDir==null)return
 const g=s.m.gates.find(g=>g.on&&distance(g,p)<1.7)
 if(g&&(p.x-g.x)*Math.sin(dir)+(p.z-g.z)*Math.cos(dir)>=-.2)p.pace*=.16
}

// The crown cannot be burned through in one volley. Thresholds are applied
// centrally, including status ticks, followers, thorns and reflected shots.
export function crownLimit(s,e,amount){
 if(!s.expedition?.dispatch||e.tag!=='boss'||s.floor!==5||s.spar)return amount
 const i=e.broken||0
 const ratio=s.tier===1?[.5]:[.68,.32]
 if(i>=ratio.length)return amount
 if(e.ward)return 0
 const remain=e.hp-Math.ceil(e.max*ratio[i])
 if(amount>=remain){
   const o=s.m.rooms[s.m.boss],side=s.p.x>=o.x?-1:1
   e.ward={x:o.x+side*4.5,z:o.z+(s.p.z>=o.z?-3.25:3.25),r:1.86,beat:i,age:0}
   e.wind=e.strike=0;e.cool=32
   if(s.expedition.lantern){
     // Give a brief clear view of the newly lit seal.
     for(const f of s.foes)if(f.tag!=='boss'&&f.hp>0&&distance(s.p,f)<15){
       f.wind=f.volley=0;f.stun=Math.max(f.stun||0,48)
     }
     for(const b of s.shots)if(!b.friendly&&distance(s.p,b)<12)b.defused=true
     s.p.immune=Math.max(s.p.immune,33)
   }
   if(e.warden)e.warden.traps.length=0
   s.events.push({kind:'encounter',x:e.x,z:e.z,value:i?'引燃王印 · 把陨火引入橙圈':'君王封甲 · 进入冰环击碎锁链'})
   return Math.max(0,remain)
 }
 return amount
}
export function stepCrown(s,e,hurt){
 const a=e.ward,p=s.p
 if(!a)return false
 const o=s.m.rooms[s.m.boss]
 e.walk=false;e.wind=0
 if(e.flash)e.flash--
 if(distance(o,p)>16){a.flare=null;a.age=0;return true}
 const inside=distance(p,a)<=a.r
 const charged=s.opened>=3
 const swing=s.events.some(v=>!v.departed&&(v.kind==='slash'||v.kind==='bolt'||v.kind==='burst'))
 a.age++
 let opened=!a.beat&&inside&&swing
 // Three caches provide a second way through the second ward: detonate
 // the fully charged core inside the mark instead of baiting the impact.
 if(a.beat&&charged&&inside&&s.events.some(v=>v.kind==='burst'))opened=true
 if(!a.flare&&a.age%60===20)a.flare={x:p.x,z:p.z,r:2.25,delay:32,at:s.tick+32,reason:'王印陨火',tip:'先站进橙圈，红圈出现后马上离开。'}
 const t=a.flare
 if(t&&t.at<=s.tick){
   s.events.push({kind:'slam',x:t.x,z:t.z,value:t.r})
   if(a.beat&&distance(a,t)<=a.r)opened=true
   if(distance(p,t)<t.r)hurt(s,16,p,e,t)
   a.flare=null
 }
 if(opened&&p.hp>0){
   e.ward=null;e.broken=(e.broken||0)+1;e.stun=charged?72:40;e.cool=e.stun+9
   e.rupture=s.tick+e.stun
   p.charge=Math.min(100,p.charge+35)
   s.events.push({kind:'element',weapon:a.beat?1:2,element:a.beat?'fire':'ice',value:3,x:a.x,z:a.z,fromX:e.x,fromZ:e.z})
   s.events.push({kind:'encounter',x:p.x,z:p.z,value:'王印碎裂 · 追击伤害 +50%'})
 }
 return true
}
export function crownHint(s){
 if(s.floor!==5||s.channel||!s.expedition?.dispatch)return ''
 const e=s.foes.find(u=>u.ward)
 if(!e||distance(s.p,s.m.rooms[s.m.boss])>16)return ''
 const a=e.ward
 if(!a.beat)return '封甲 · 走进冰环按主攻'
 return a.flare?'红圈已锁定 · 立即离开':'站进橙圈 · 引陨火破印'
}
