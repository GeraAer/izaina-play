import {cadenceContact} from './cadence.js'
import {distance,walkable} from './map.js'
import {weapons} from './weapons.js'
import {reaches} from './weapon-combat.js'

// The owl is not a floor enemy. It never participates in room clearance,
// kill counts, drops, threat rolls or the generation of the next mine.
const signed=s=>s.expedition?.pursuit===1&&s.expedition.warrant===true
const aim=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const point=(o,a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d})
const tell=(s,value)=>s.events.push({kind:'encounter',x:s.collector.x,z:s.collector.z,value})
const mode=(c,phase,ticks)=>{c.phase=phase;c.left=c.duration=ticks}
const collectorId=-2

export function beginCollector(s){
 if(!signed(s)||s.collector)return
 const max=Math.round(615*(1+.16*(s.tier-1)))
 s.collector={
   id:collectorId,tag:'collector',active:false,dead:false,hp:max,max,armor:3,maxArmor:3,
   phase:'sleep',attack:'dive',left:0,duration:0,rank:0,breaks:0,cycle:0,flash:0,crack:0,
   x:s.p.x,z:s.p.z,angle:0,lanes:[]
 }
}

export function collectorTarget(s){
 const c=s.collector
 return signed(s)&&c?.active&&c.phase!=='arrival'&&c.hp>0&&c.floor===s.floor?c:null
}

export function collectorHint(s,pad,touch){
 const c=s.collector
 if(!signed(s)||!c?.active)return ''
 const roll=touch?'翻滚':pad?'B 翻滚':'空格翻滚'
 const strike=touch?'攻击':pad?'RT':'J'
 const nova=touch?'震荡':pad?'LB':'E'
 switch(c.phase){
 case 'arrival': return '铁鸮追来 · 避开红线再反击'
 case 'aim': case 'dive': case 'sweep':
   return (c.attack==='dive'?'俯冲 · 横移或':'扫射 · 躲进空隙或')+roll
 case 'counter':
   if(c.paid)return '银币碎裂 · 等待下一击'
   if(c.failed)return '被击中 · 下轮躲开再破甲'
   if(c.armor>1&&s.p.charge>=100&&distance(s.p,c)<radius(s))return '银币发亮 · '+nova+' 碎两甲'
   return '银币发亮 · '+strike+' 破甲'
 case 'exposed': return '核心暴露 · '+strike+' 连击双倍伤害'
 default:return s.channel?'留在蓝门 · 横移避开红线':'躲开再击碎银币 · 可走蓝门'
 }
}

// Solid cover stops the bolts. The owl can fly over a chasm, but lands on
// the same side as the miner before winding up another attack.
function clear(m,o,a,d){
 for(let i=.32;i<d;i+=.32)if(!walkable(m,o.x+Math.sin(a)*i,o.z+Math.cos(a)*i,0))return false
 return true
}
function perch(s,bearing){
 const {p,m}=s
 for(const d of [6.7,4.4,2.6]){
   const n=d===2.6?32:16
   for(let i=0;i<n;i++){
     const a=bearing+(i%2?1:-1)*Math.ceil(i/2)*Math.PI*2/n,q=point(p,a,d)
     if(walkable(m,q.x,q.z,d===2.6?.15:.52)&&clear(m,p,a,d))return q
   }
 }
 return point(p,bearing,2)
}
function arrive(s,c){
 const q=perch(s,-2.75+c.cycle%3*.6)
 c.x=c.prevX=q.x;c.z=c.prevZ=q.z
 c.angle=c.prevAngle=aim(c,s.p)
 c.floor=s.floor;c.active=true;c.lanes=[];c.goal=null
 c.attack='dive'
 if(!c.armor)c.armor=c.maxArmor
 mode(c,'arrival',c.rank?34:50)
 tell(s,c.rank?'铁鸮追上了楼梯':'讨债人 · 铁鸮循着矿味来了')
}
function stalk(c){
 c.lanes=[];c.goal=null
 mode(c,'stalk',48-c.rank*4)
}
function approach(s,c){
 const {p,m}=s
 const d=distance(p,c),a=aim(p,c),side=c.cycle%4<2?1:-1
 if(c.left>0)c.left--
 if(!c.left&&d<=9.6&&d>=2.35&&walkable(m,c.x,c.z,.15)&&clear(m,p,a,d)){
   const dive=c.cycle++%2===0
   c.attack=dive?'dive':'sweep'
   c.angle=aim(c,p)
   c.failed=c.paid=c.contact=false
   c.lanes=[]
   for(const offset of dive?[0]:[-.39,0,.39]){
     const angle=c.angle+offset,dx=Math.sin(angle),dz=Math.cos(angle)
     let length=d
     if(!dive){
       length=0
       while(length<12&&walkable(m,c.x+dx*(length+.25),c.z+dz*(length+.25),0))length+=.25
     }
     c.lanes.push({x:c.x,z:c.z,dx,dz,length,r:dive?1.35:.66})
   }
   mode(c,'aim',(dive?36:40)-c.rank*3)
   return
 }
 // Cache a clear landing point while crossing rails or catching up on a
 // bridge. Once close, bank sideways instead of hovering over the miner.
 if(!c.goal||distance(p,c.goal)>9||distance(p,c.goal)<2.35||(c.left%9===0&&c.left>0)||distance(c,c.goal)<.04){
   c.goal=perch(s,a+side*(c.left?.43:0))
 }
 const q=c.goal,v=Math.min(distance(q,c),.207+c.rank*.018+Math.max(0,d-8)*.035)
 const move=aim(c,q)
 c.x+=Math.sin(move)*v;c.z+=Math.cos(move)*v;c.angle=aim(c,p)
}
function fracture(s,c,n){
 c.armor=Math.max(0,c.armor-n)
 c.paid=true;c.crack=18
 if(c.armor){
   tell(s,'银币碎裂 · 剩余护甲 '+c.armor)
   c.left=Math.min(c.left,17)
 }else{
   c.breaks++
   mode(c,'exposed',90)
   tell(s,'铁鸮坠地 · 3 秒双倍伤害')
 }
}
function impact(s,c,hurt){
 const dive=c.phase==='dive'
 const t=1-c.left/c.duration
 const p=s.p
 for(const l of c.lanes){
   const reach=dive?l.length*t:12*t
   if(reach>l.length)continue
   const x=l.x+l.dx*reach,z=l.z+l.dz*reach
   if(dive){c.x=x;c.z=z}
   if(c.contact||Math.hypot(x-p.x,z-p.z)>l.r)continue
   c.contact=true
   const parry=!p.roll&&!p.immune&&p.parry>0
   c.failed=!p.roll&&!p.immune&&!parry
   c.parry=parry
   hurt(s,(dive?18:13)+c.rank*2,p,null,{x:c.x,z:c.z,reason:'铁鸮 · '+(dive?'俯冲':'扫射'),tip:'横移躲过红线，银币亮起时反击破甲。'})
 }
 if(c.left)return
 if(dive)s.events.push({kind:'slam',x:c.x,z:c.z,value:c.lanes[0].r})
 mode(c,'counter',c.failed?25:49)
 if(c.contact&&c.parry)fracture(s,c,2)
}
const radius=s=>5.8+(s.forge?.mod.radius?1.5:0)
export function collectorCadence(s,n,angle,projectile){
 const c=collectorTarget(s)
 if(c)strike(s,c,n,'cadence',projectile.weapon,angle,true,projectile.strong)
}
function strike(s,c,raw,source,weapon,angle,empowered=false,strong){
 const open=c.phase==='exposed',coin=c.phase==='counter'&&!c.paid&&!c.failed
 const factor=open?2:coin?.72:.035
 const damage=Math.max(1,Math.round(raw*(1+Math.min(.4,s.p.level*.08))*factor))
 c.hp=Math.max(0,c.hp-damage)
 c.flash=open||coin?5:2
 if(source==='slash'||source==='bolt')s.p.charge=Math.min(100,s.p.charge+(coin||open?10:3))
 s.events.push({kind:'hit',id:c.id,tag:c.tag,x:c.x,z:c.z,value:damage,source,weapon,
   angle,empowered,critical:open,owner:s.p.slot})
 if(source==='cadence')s.events.at(-1).strong=strong
 if(!c.hp){
   c.dead=true;c.deadAt=s.tick;c.active=false;c.lanes=[]
   mode(c,'dead',36)
   tell(s,'铁鸮解体 · 夺回债印')
 }else if(coin)fracture(s,c,source==='burst'?2:1)
}
function melee(s,c,e){
 const p=s.p,d=distance(e,c),w=weapons[e.weapon],a=e.angle??e.value
 // Secondary casts also emit a slash. Resolve their actual zones, bolts
 // and parries elsewhere, never add a phantom sword hit to those skills.
 if(w&&e.angle!=null){
   if(w.id===6&&d<7)strike(s,c,24,'element',w.id,a,true)
   if(w.id===26&&d<4.51&&Math.cos(aim(e,c)-a)>=Math.cos(Math.PI*2/9))strike(s,c,w.power*.6,'element',w.id,a,true)
   return
 }
 const reach=(s.forge?.reach||0)+(p.combo===3?s.forge?.thirdReach||0:0)
 if(w){
   if(w.ranged||!reaches(w,{...e,angle:a,combo:p.combo},{x:c.x,z:c.z,tag:'boss'},w.reach+reach))return
 }else if(d>=3.8+reach||d>=1.3&&p.combo!==3&&Math.cos(aim(e,c)-a)<=-.08)return
 const raw=w?w.power*[0,1,1.1,1.45][p.combo]:[0,24,28,42][p.combo]
 if(s.cadence)cadenceContact(s,s.cadence.seq)
 strike(s,c,raw*(p.kit==='vanguard'?1.15:1)*(e.empowered?1.35:1),'slash',e.weapon,a,e.empowered)
}
function combat(s,c){
 // Read active zone pulses before tickWeapon consumes the final tick. Heal
 // markers and the placement flash of a delayed spell do not count as hits.
 for(const z of s.weaponState?.zones||[]){
   if(!c.hp||z.at!==s.tick||!z.damage||distance(c,z)>=z.r)continue
   const scale=z.type==='well'&&z.n===1?7:z.type==='inferno'?1-distance(c,z)/z.r:1
   strike(s,c,z.damage*scale,'element',z.id,aim(z,c),true)
 }
 for(const e of s.events){
   if(!c.hp)return
   if(e.departed)continue
   if(e.kind==='slash')melee(s,c,e)
   else if(e.kind==='burst'&&distance(c,e)<radius(s)){
     const raw=e.proc?36:(e.empowered?99:66)*(s.forge?.mod.pulse?1.3:1)
     strike(s,c,raw,'burst',null,aim(e,c),e.empowered)
   }
 }
 if(s.p.glide&&s.tick%10===0&&distance(s.p,c)<3.4&&c.hp)strike(s,c,11+26*s.p.glide,'element',31,s.p.angle,true)
 // Match worldStep's next projectile sample, lifetime, blockers and pierce
 // accounting. The returning lantern clears its hit list at the turnaround.
 for(const b of s.shots){
   if(!c.hp)return
   if(!b.friendly||b.defused||b.life<=1||b.struck?.includes(c.id)||!b.damage)continue
   const x=b.x+b.vx,z=b.z+b.vz
   if(Math.hypot(c.x-x,c.z-z)>1.31||!walkable(s.m,x,z,0))continue
   if(s.cadence&&!b.machine)cadenceContact(s,b.cadence)
   strike(s,c,b.damage,b.machine?'machine':'bolt',b.weapon,b.a,b.empowered)
   if(b.struck&&b.struck.length<(b.limit??s.forge?.pierce))b.struck.push(c.id)
   else b.defused=true
 }
}

export function stepCollector(s,hurt){
 const c=s.collector
 if(!signed(s)||!c||c.dead||s.done||!s.opened||!s.p.hp)return
 if(!c.active||c.floor!==s.floor)arrive(s,c)
 const rank=Math.min(4,s.opened)
 if(c.rank&&rank>c.rank)tell(s,'矿味更浓 · 铁鸮追击升至 '+rank+' 阶')
 c.rank=rank
 c.prevX=c.x;c.prevZ=c.z;c.prevAngle=c.angle
 if(c.crack)c.crack--
 if(c.flash)c.flash--
 if(c.phase!=='arrival')combat(s,c)
 if(c.dead)return
 if(c.phase==='stalk'){approach(s,c);return}
 if(--c.left>0){
   if(c.phase==='sweep'||c.phase==='dive')impact(s,c,hurt)
   if(c.phase==='arrival'||c.phase==='counter')c.angle=aim(c,s.p)
   return
 }
 switch(c.phase){
 case 'aim':mode(c,c.attack,c.attack==='sweep'?20:12);break
 case 'sweep':case 'dive':impact(s,c,hurt);break
 case 'exposed':c.armor=c.maxArmor;stalk(c);break
 default:stalk(c)
 }
}
