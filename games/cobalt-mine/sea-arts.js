import {mendFrost} from './vest.js'
import {distance,walkable} from './map.js'

// Save bits follow deck order. A weapon or a previous victory on its own
// never teaches an art. A second outing is required even on a T4 first run.
export const seaArts=[
 {name:'返舷炮',color:'#ffad65',challenge:'迎着撞角按住主攻，亮绿灯时松手。',
  effect:'弹反成功，双炮贯穿前方敌人。',mastery:'稍后朝新的瞄准方向再射一轮。'},
 {name:'金梭断',color:'#ffdb6b',challenge:'脚下出现金线，立刻翻滚剪断。',
  effect:'翻滚时割伤沿途敌人，绊住小兵。',mastery:'翻滚时金线还能切碎近身敌弹。'},
 {name:'落日印',color:'#d9aeff',challenge:'贴近星核引陨星，红圈套住星核后离开。',
  effect:'震荡后 0.8 秒内走出紫圈，原地落星回 16 能量。',mastery:'落星命中即可再翻滚。'}
]
const bits=n=>Number.isInteger(n)&&n>0&&n<=7?n:0
export function artRank(e,i){
 if(!Number.isInteger(i)||!seaArts[i]||!(bits(e?.seaSkills)&1<<i))return 0
 return bits(e.seaMastery)&1<<i?2:1
}
export function seaPortfolio(raw,arsenal){
 const trophies=seaArts.reduce((mask,_,i)=>arsenal.includes(38+i)?mask|1<<i:mask,0)
 const known=bits(raw.seaSkills)&bits(raw.skyLog)&trophies
 const fluent=bits(raw.seaMastery)&known
 return {...(known?{seaSkills:known}:{}),...(fluent?{seaMastery:fluent}:{})}
}
export function artTicket(e){
 if(!e.seaSkills)return {}
 return {seaVersion:1,seaSkills:e.seaSkills,...(e.seaMastery?{seaMastery:e.seaMastery}:{})}
}
export function beginSeaArts(s){
 const x=s.expedition
 if(x.seaVersion!==1||x.voyage&&!x.shipPact)return
 const known=bits(x.seaSkills)
 if(!x.voyage&&!known)return
 s.seaArts={known,fluent:known&bits(x.seaMastery),caught:0,mastery:0,log:[],uses:[0,0,0]}
}
export function artResult(s){
 const a=s.seaArts
 if(!a?.caught||!s.voyage||s.spar||s.players)return {}
 const cleared=s.done==='win'?(1<<s.voyage.cleared)-1:0
 const finds=a.caught&~a.known&cleared,mastery=a.mastery&cleared
 return {artLog:a.log.map(row=>({...row})),...(finds?{artFinds:finds}:{}),...(mastery?{artMastery:mastery}:{})}
}
export function bankSeaArts(e,r){
 const n=r.voyage?.cleared
 if(r.success!==true||!Number.isInteger(n)||n<1||n>3||r.kills?.[2]!==n||!Array.isArray(r.artLog))return
 if(!Number.isInteger(r.seconds)||!Number.isInteger(r.tier)||r.tier<1||r.tier>4)return
 for(let i=0;i<n;i++){
   const bit=1<<i,row=r.artLog.find(o=>o?.i===i)
   if(!row||!Number.isInteger(row.at)||row.at<1||row.at>r.seconds*30)continue
   if(row.rank===0&&(bits(r.artFinds)&bit))e.seaSkills|=bit
   if(row.rank===1&&artRank(e,i)===1&&r.tier>=2&&(bits(r.artMastery)&bit))e.seaMastery|=bit
 }
}

const xy=o=>({x:o.x,z:o.z})
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const note=(s,value)=>s.events.push({kind:'encounter',...xy(s.p),value,proc:true})
const glow=(s,o,element,value,from)=>s.events.push({kind:'element',...xy(o),element,value,fromX:from?.x,fromZ:from?.z,proc:true})
export function catchSeaArt(s,e,o=e){
 const a=s.seaArts,i=e.star-1,bit=1<<i
 if(!a||s.p.hp<=0||!s.voyage||s.spar||s.players||s.floor!==e.star||e.hp<=0)return
 const first=!(a.caught&bit)
 if(first){
   const rank=a.fluent&bit?2:a.known&bit?1:0
   a.log.push({i,at:s.tick,rank})
   a.caught|=bit
   if(rank===1&&s.tier>=2)a.mastery|=bit
 }
 // Resolve the borrowed attack through the same hit/projectile loop as a
 // permanent one. Never append a new shot while filtering hostile shots.
 mendFrost(s)
 s.events.push({kind:'seaBreak',...xy(o),i})
 const reward=first&&!(a.known&bit)?'习得':first&&(a.mastery&bit)?'精通':''
 note(s,['撞角反转','金线断裂','陨星反噬'][i]+' · '+reward+seaArts[i].name)
}
function clear(m,a,b){
 const steps=Math.ceil(distance(a,b)/.23)
 for(let j=1;j<steps;j++)if(!walkable(m,a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps,0))return false
 return true
}
function use(s,i){
 const a=s.seaArts
 a.uses[i]++
 if(s.events.some(event=>event.kind==='seaBreak'&&event.i===i))return
 s.events.push({kind:'seaCast',i,...xy(s.p)})
 if(a.uses[i]===1)note(s,'遗技 · '+seaArts[i].name)
}
function cannons(s,a,shot){
 const p=s.p
 for(const side of [-1,1]){
   const offset=.48*side,x=p.x+Math.cos(a)*offset,z=p.z-Math.sin(a)*offset
   const muzzle=walkable(s.m,x,z,0)&&clear(s.m,p,{x,z})?{x,z,slot:p.slot}:p
   const b=shot(s,muzzle,a-.053*side,true,34,true,true)
   b.cannon=true;b.machine=true;b.struck=[];b.limit=2
   glow(s,muzzle,'fire',.78)
 }
}
function cut(s,a,hit,snap,mastered){
 const p=s.p
 if(!a.thread||a.thread.at!==s.forge.rollAt){
   const origin=s.events.find(o=>o.kind==='dash')||p
   a.thread={...xy(origin),at:s.forge.rollAt,cut:[]}
 }
 const thread=a.thread
 for(const e of s.foes){
   if(e.hp<=0||e.ward||thread.cut.includes(e.id))continue
   // Snapping the tailor's own thread carries the stroke all the way
   // back to her. A normal roll only skims bodies along the actual path.
   const pull=snap&&e.star===2
   if(!pull&&(distance(p,e)>(e.tag==='boss'?1.73:1.22)||!clear(s.m,p,e)))continue
   const hp=e.hp
   hit(s,e,pull?62:30,'silk',true,angle(p,e))
   thread.cut.push(e.id)
   if(e.hp===hp)continue
   if(!thread.active){use(s,1);thread.active=true}
   if(e.hp>0&&(e.tag==='guard'||e.tag==='bow')&&!e.racer&&!e.revenant&&!e.twin){
     e.wind=0;e.stun=Math.max(e.stun,19)
   }
   glow(s,e,'light',pull?2:1.13,thread)
 }
 if(mastered)for(const b of s.shots){
   if(b.friendly||b.defused||distance(p,b)>2.1||!clear(s.m,p,b))continue
   b.defused=true
   if(!thread.active){use(s,1);thread.active=true}
   glow(s,b,'light',.86,p)
 }
}
function meteor(s,o,hit,mastered){
 use(s,2)
 glow(s,o,'void',4.2)
 let struck=false
 for(const e of s.foes){
   if(e.hp<=0||distance(o,e)>4.2||!clear(s.m,o,e))continue
   const hp=e.hp
   hit(s,e,56,'sunfall',true,angle(o,e))
   if(e.hp<hp)struck=true
 }
 if(struck&&mastered)s.p.dash=Math.min(s.p.dash,s.p.roll)
}
export function stepSeaArts(s,hit,shot){
 const {p,tick,seaArts:a}=s
 if(!a||s.spar||s.prologue||s.players||s.done||p.hp<=0)return
 if(a.floor!==s.floor){
   a.floor=s.floor;a.second=0;a.thread=a.mark=null
 }
 const live=a.known|a.caught,mastered=a.fluent|a.mastery
 if(!live)return
 if(live&1){
   const counter=s.events.find(event=>event.kind==='deflect')
   if(counter){
     use(s,0)
     cannons(s,counter.angle,shot)
     if(mastered&1)a.second=tick+10
   }else if(a.second===tick)cannons(s,p.angle,shot)
 }
 const snap=s.events.find(event=>event.kind==='seaBreak')
 if(live&2&&p.roll)cut(s,a,hit,snap?.i===1,mastered&2)
 else a.thread=null
 if(live&4){
   if(snap?.i===2)meteor(s,snap,hit,mastered&4)
   if(a.mark&&tick===a.mark.at){
     if(distance(p,a.mark)>a.mark.r){
       meteor(s,a.mark,hit,mastered&4)
       p.charge=Math.min(100,p.charge+16)
     }else{
       glow(s,a.mark,'void',.58)
       if(!a.missed){note(s,'落日印熄灭 · 震荡后走出紫圈');a.missed=true}
     }
   }
   if(a.mark&&tick>=a.mark.at)a.mark=null
   if(!a.mark&&p.nova===16&&s.events.some(e=>e.kind==='burst'&&!e.proc&&!e.departed)){
     a.mark={...xy(p),at:tick+24,r:2.1}
     if(!a.prompted){note(s,'落日印 · 走出紫圈引星');a.prompted=true}
   }
 }
}
