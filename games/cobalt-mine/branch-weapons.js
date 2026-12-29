import {weapons} from './weapons.js'
import {distance,walkable} from './map.js'
import {inflict} from './forge-combat.js'

const {sin,cos,atan2,min,max,abs,PI,hypot}=Math
const tau=2*PI
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const at=(o,a,d)=>({x:o.x+sin(a)*d,z:o.z+cos(a)*d})
const live=(s,q)=>q&&q.id===s.p.weapon&&s.floor===q.floor&&s.spar?.wave===q.wave
const valid=e=>e.hp>0&&!e.ward

export function branchWeaponField(s){
 const x=s.weaponState?.branch,q=live(s,x)?x:null
 switch(s.p.weapon){
   case 48:return q?.iron?'铁花 '+(q.iron.bounce+1)+'/3 · 蓄力 '+q.iron.bonus:'追赶金圈'
   case 49:return q?.flail?(q.flail.r>=3?'长链':'短链')+' · '+(q.flail.lap+1)+'/3':'外圈 · 三米'
   case 50:return q?.kite?'乘风 '+q.kite.count+' · '+(3-q.kite.travel).toFixed(1)+' 米':'移射穿透'
   case 51:return q?.beam?'聚雷 '+q.beam.pulses+'/6':q?.stamp?.end>s.tick?'晶印就绪':'主矢烙印'
   default:return ''
 }
}

export function branchWeapons({fx,announce,bolt,clearPath,pin}){
 function check(s){
   const v=s.weaponState,q=v.branch
   if(!q||live(s,q))return
   if(q.iron)unmark(s,q.iron)
   // Spent player projectiles cannot tag the next spar wave or a floor
   // loaded on the same tick. A discipline has its own persistent timer.
   for(const b of s.shots)if(b.friendly&&b.weapon===q.id&&!b.machine)b.defused=true
   delete v.branch
 }
 function state(s,w){
   check(s)
   return s.weaponState.branch??={id:w.id,floor:s.floor,wave:s.spar?.wave}
 }
 function impact(s,e,n,hit,w,a){
   hit(s,e,n,'element',true,a,{weapon:w.id})
 }
 function ray(s,p,a,range){
   const dx=sin(a),dz=cos(a),steps=Math.ceil(range/.14)
   for(let i=1;i<=steps;i++){
     const d=range*i/steps
     if(!walkable(s.m,p.x+d*dx,p.z+d*dz))return (i-1)*range/steps
   }
   return range
 }
 function primary(s,w,lead){
   state(s,w)
   if(w.id===50&&s.p.walk)lead.empowered=true
 }
 function contact(s,w,e,source,pre){
   const q=state(s,w)
   if(w.id===48&&source==='slash'&&pre.fire&&valid(e)&&e.tag!=='boss'&&e.wind){
     pin(e,11)
     fx(s,e,1.28,w,s.p)
     announce(s,'迸星 · 打断蓄力')
   }
   if(w.id===50&&source==='bolt')q.prey=e.id
   if(w.id===51&&source==='bolt'&&valid(e)){
     q.stamp={id:e.id,end:s.tick+93}
     fx(s,e,.94,w,null,'light')
   }
 }
 // Each landing samples the player's feet exactly once. Catching a bounce
 // benefits the NEXT impact. A stationary player cannot collect all three.
 function unmark(s,o){
   const a=s.weaponState.zones,i=a.indexOf(o.pad)
   if(i>=0)a.splice(i,1)
 }
 function bounce(s,o,from){
   const d=ray(s,from,o.a,2.48)
   if(d<.8)return false
   o.from={x:from.x,z:from.z};o.born=s.tick
   const g=at(from,o.a,d)
   o.pad={...g,type:'forge',r:1.47,at:s.tick+15,period:15,id:48,branchMarker:true}
   s.weaponState.zones.push(o.pad)
   return true
 }
 function strikeIron(s,w,q,hit){
   const o=q.iron,pad=o.pad
   if(s.tick<pad.at)return
   unmark(s,o)
   const r=2.07+.61*o.bonus
   fx(s,pad,r,w)
   for(const e of s.foes)if(valid(e)&&distance(e,pad)<r&&clearPath(s,pad,e)){
     impact(s,e,35+22*o.bonus,hit,w,aim(pad,e))
     if(e.hp>0)inflict(s,e,'burn',11,3)
   }
   if(++o.bounce>=3||!bounce(s,o,pad)){q.iron=null;return}
   if(distance(s.p,pad)<=pad.r&&clearPath(s,pad,s.p)){
     o.bonus++
     fx(s,pad,1,w,s.p,'light')
     announce(s,'接力 · 下跳强化 '+o.bonus)
   }
 }
 // A 30-tick revolution with a sliding radius. Sweep the short chord
 // between simulation samples so a fast outer swing cannot skip a target.
 function swing(s,w,q,hit){
   const o=q.flail,age=s.tick-o.born
   if(age>=90){q.flail=null;return}
   const turn=Math.floor(age/30)
   if(turn!==o.lap){o.lap=turn;o.hits.length=0}
   o.r+=min(.26,max(-.26,(s.p.walk?4.56:2.23)-o.r))
   const a=o.a+age*tau/30
   const r=ray(s,s.p,a,o.r)
   const head=at(s.p,a,r)
   const span=o.head&&clearPath(s,o.head,head)?o.head:head
   o.prev=span;o.head=head
   if(r<.7)return
   const dx=head.x-span.x,dz=head.z-span.z,n=dx*dx+dz*dz
   for(const e of s.foes){
     if(!valid(e)||o.hits.includes(e.id)||distance(s.p,e)>6.4)continue
     const x=e.x-span.x,z=e.z-span.z,k=n?max(0,min(1,(x*dx+z*dz)/n)):0
     if(hypot(x-k*dx,z-k*dz)>(e.tag==='boss'?1.45:.95)||!clearPath(s,s.p,e))continue
     o.hits.push(e.id)
     impact(s,e,46,hit,w,a)
     if(e.hp>0)inflict(s,e,'bleed',8,3)
     fx(s,e,1.4,w,head)
   }
 }
 // The bird trails the player's steps. Its arrow is a real bolt and can be
 // blocked or deflected. Distance is paid once even without a visible foe.
 function wind(s,w,q,shot){
   const o=q.kite,p=s.p
   if(s.tick-o.born>=120){q.kite=null;return}
   o.travel+=min(.67,hypot(p.x-o.px,p.z-o.pz));o.px=p.x;o.pz=p.z
   o.prevX=o.x;o.prevZ=o.z
   o.x+=(p.x-o.x)*.137;o.z+=(p.z-o.z)*.137
   if(!clearPath(s,o,p)){o.x=p.x;o.z=p.z;o.prevX=o.x;o.prevZ=o.z}
   if(o.travel<3)return
   o.travel-=3
   let target,limit=12.6
   for(const e of s.foes)if(valid(e)){
     const d=distance(o,e),locked=q.prey===e.id
     if(d<12.6&&(locked||d<limit)&&clearPath(s,o,e)){
       target=e;limit=d
       if(locked)break
     }
   }
   o.count++
   const b=bolt(s,w,shot,target?aim(o,target):p.angle,24,1,true,o)
   b.life=20
   fx(s,o,.9,w,p)
 }
 // The focus prism steers by a bounded angle. Every pulse intersects the
 // clipped line independently. A break in contact resets the multiplier.
 function focus(s,w,q,hit){
   const o=q.beam,p=s.p,t=s.tick
   if(t-o.born>=49){q.beam=null;return}
   o.prev=o.a
   const angle=p.angle-o.a
   o.a+=max(-.133,min(.133,atan2(sin(angle),cos(angle))))
   o.length=ray(s,p,o.a,13.35)
   if(t!==o.next)return
   o.next+=9;o.pulses++
   const dx=sin(o.a),dz=cos(o.a),now=[]
   for(const e of s.foes)if(valid(e)){
     const x=e.x-p.x,z=e.z-p.z,d=x*dx+z*dz
     if(d<0||d>o.length||abs(z*dx-x*dz)>(e.tag==='boss'?1.48:.9)||!clearPath(s,p,e))continue
     const last=o.chain.find(h=>h.id===e.id)
     const charged=q.stamp?.id===e.id&&q.stamp.end>=t
     const level=last?min(4,last.level+1):charged?2:1
     if(charged)q.stamp=null
     now.push({id:e.id,level})
     impact(s,e,9+7*level,hit,w,o.a)
     fx(s,e,.49+level*.238,w,p)
   }
   o.chain=now
 }
 function skill(s,w){
   const q=state(s,w),{p,tick:born}=s,a=p.angle
   switch(w.id){
     case 48:{
       const iron={a,bounce:0,bonus:0}
       if(!bounce(s,iron,p))return 0
       if(q.iron)unmark(s,q.iron)
       q.iron=iron
       announce(s,'打铁花 · 追上金圈')
       return 92
     }
     case 49:
       q.flail={a,born,r:2.23,hits:[],lap:0}
       announce(s,'赤练回旋 · 跑动放长链条')
       return 146
     case 50:
       q.kite={x:p.x,z:p.z,px:p.x,pz:p.z,born,travel:3,count:0}
       announce(s,'纸鸢放飞 · 移动追加风箭')
       return 149
     case 51:
       if(ray(s,p,a,1)<.48)return 0
       q.beam={born,next:born,pulses:0,a,prev:a,chain:[]}
       announce(s,'聚雷 · 跟住同一目标')
       return 137
     default:return 0
   }
 }
 function tick(s,hit,shot){
   check(s)
   const q=s.weaponState.branch
   if(!q)return
   const w=weapons[q.id]
   if(q.iron)strikeIron(s,w,q,hit)
   else if(q.flail)swing(s,w,q,hit)
   else if(q.kite)wind(s,w,q,shot)
   else if(q.beam)focus(s,w,q,hit)
 }
 return {check,contact,primary,skill,tick}
}
