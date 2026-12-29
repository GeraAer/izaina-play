import {distance,groundHeight,walkable} from './map.js'

// A local encounter clock. The first floor owns all phases, including the
// locked attack shapes. Changing floors suspends them with the room.
const {sin,cos,atan2,abs,PI}=Math
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const point=({x,z})=>({x,z})
const offset=(o,a,d)=>({x:o.x+d*sin(a),z:o.z+d*cos(a)})
export const twinNames=['双生矿兽','焰角','霜钳']
const enabled=s=>s.expedition?.twins===1&&s.floor===1&&!s.players&&!s.spar&&!s.voyage&&s.expedition.voyage!==1
const note=(s,o,value)=>s.events.push({kind:'encounter',...point(o),value})
const spark=(s,o,element,value)=>s.events.push({kind:'element',...point(o),element,value,proc:true})
const slam=(s,o,r)=>s.events.push({kind:'slam',...point(o),value:r-.32})
const inside=(s,o)=>{
 const a=s.m.rooms[s.m.start]
 return Math.max(abs(o.x-a.x),abs(o.z-a.z))<11.8&&!groundHeight(s.m,o.x,o.z)
}
export function beginTwins(s){
 if(!enabled(s)||s.m.twins)return
 const a=s.m.rooms[s.m.start]
 // Left of the southern track, outside the western gold stair and all
 // seven shift layouts. The statue contributes no solid or aim target.
 s.m.twins={x:a.x-2.14,z:a.z+6.45,r:1.62,phase:'idle',ids:[],breaks:0}
}
function phase(q,name,n){
 q.phase=name;q.left=q.duration=n
}
function spawn(s,q){
 for(const twin of [1,2]){
   const max=Math.round((twin===1?208:168)*(1+.32*(s.tier-1)))
   const e={id:s.foes.length,tag:'elite',twin,room:s.m.start,x:q.x+(twin===1?-2.78:2.78),z:q.z,
     hp:max,max,angle:0,step:0,walk:false,wind:0,cool:0,stun:0,flash:0,strike:0}
   e.angle=aim(e,s.p)
   e.prevX=e.x;e.prevZ=e.z;e.prevAngle=e.angle
   s.foes.push(e);q.ids.push(e.id)
 }
 q.next='ram';q.side=1
 phase(q,'rise',25)
 spark(s,q,'light',2.8)
 note(s,q,'双生矿兽 · 绕到侧后打，翻滚断红链')
}
export function twinFell(s,e){
 const q=s.m.twins
 e.fellAt=s.tick
 q.line=q.mark=q.anchor=null
 q.burst=null
 const other=s.foes[q.ids[2-e.twin]]
 if(other.hp>0){
   q.solo=other.twin
   q.next=other.twin===1?'ram':'ice'
   phase(q,'recoil',24)
   spark(s,other,'fire',1.7)
   note(s,other,twinNames[other.twin]+' 狂怒 · 共甲消失')
 }else{
   q.phase='done'
   s.twinsWon=true
   note(s,e,'双生矿兽已击败 · 蓝门撤离')
 }
}
// The third arrow volley triangulates the firing position for both beasts.
// A short sidestep breaks the lock. Do this before rolling weapon procs so
// even a multi-hit projectile cannot seed additional effects through it.
export function twinTargetable(s,e,source){
 const q=s.m.twins
 if(!enabled(s)||!q||q.phase==='rise'||q.phase==='away'||q.phase==='done'||q.phase==='idle'||!inside(s,s.p))return false
 if(q.solo||q.phase==='open'||source!=='bolt'&&source!=='machine')return true
 if(!q.anchor||distance(s.p,q.anchor)>q.anchor.r)q.anchor={...point(s.p),r:1.72,n:0}
 const a=q.anchor
 if(a.n>=3&&s.tick!==a.tick){
   if(!a.flash||s.tick-a.flash>=8){a.flash=s.tick;spark(s,e,'steel',1.35)}
   return false
 }
 if(a.tick!==s.tick){
   a.tick=s.tick
   if(++a.n===3)note(s,s.p,'双兽封箭 · 走出脚下金圈再射')
 }
 return true
}
export const guardedSide=(e,p)=>cos(aim(e,p)-e.angle)>.25
export function twinDamage(s,e,n,source){
 const q=s.m.twins
 if(q.phase==='open')return Math.round(n*1.5)
 if(q.solo||!guardedSide(e,s.p)||source==='counter'||source==='judgement'||source==='judgment')return n
 // The plates share a single face per beast. While winding up the bearing
 // stops tracking. Ranged, area and automatic damage all obey the plates.
 if(!e.clang||s.tick-e.clang>=10){
   e.clang=s.tick
   spark(s,offset(e,e.angle,.97),'steel',.95)
 }
 return Math.max(1,Math.min(13,Math.round(n*.18)))
}

function stagger(s,q,via){
 q.breaks++
 q.next=via==='chain'?'ice':'ram'
 q.mark=q.line=q.anchor=null
 phase(q,'open',66)
 s.p.charge=Math.min(100,s.p.charge+20)
 for(const id of q.ids)spark(s,s.foes[id],'wind',1.84)
 note(s,s.p,(via==='chain'?'断链':'冰钉命中焰角')+' · 双兽破甲，伤害 +50%')
}
function face(e,p){
 const d=aim(e,p)-e.angle
 e.angle+=Math.max(-.21,Math.min(.21,atan2(sin(d),cos(d))))
}
function stepToward(s,e,a,speed){
 const k=e.twin===1?1:-1
 for(const bend of [0,.72*k,-.72*k,1.48*k,-1.48*k]){
   const b=offset(e,a+bend,speed*(e.coldUntil>s.tick?.62:1))
   if(!inside(s,b)||!walkable(s.m,b.x,b.z,.5))continue
   e.x=b.x;e.z=b.z;e.walk=true;e.step+=.29
   return
 }
}
// The ram wants a run-up. The crab sidles around the miner and maintains
// a gap between the two creatures so the wire can be cut from either side.
function flank(s,q,e,other){
 if(e.hp<=0||e.stun)return
 const p=s.p,d=distance(e,p),a=aim(e,p),ram=e.twin===1
 const gap=distance(e,other)
 face(e,p)
 const side=ram?q.side:-q.side
 const goal=ram?3.4:4.85
 const dir=!q.solo&&gap<3.65?aim(other,e):
   a+side*(d>goal+1?.41:d<goal-.68?2.35:1.54)
 stepToward(s,e,dir,ram?.117:.106)
}
function launch(s,q,ram){
 ram.angle=aim(ram,s.p)
 const max=Math.min(12.25,Math.max(4.4,distance(ram,s.p)+2.8))
 let length=0
 for(let i=1;i<=Math.ceil(max*8);i++){
   const d=Math.min(max,i/8),o=offset(ram,ram.angle,d)
   if(!inside(s,o)||!walkable(s.m,o.x,o.z,.46))break
   length=d
 }
 q.contact=false
 q.line={...point(ram),a:ram.angle,length,r:1.08}
 phase(q,'aim',q.solo?26:34)
}
function tether(q,a,b){
 q.line={...point(a),a:aim(a,b),length:distance(a,b),r:.92}
 phase(q,'chain',46)
}
// A finite capsule, shared by the dash sweep, the tether and its end caps.
// For the cut, only the inner wire counts. Rolling along it is harmless.
export function lineContact(o,l,start=0,end=l.length){
 const x=o.x-l.x,z=o.z-l.z,u=x*sin(l.a)+z*cos(l.a)
 return Math.hypot(x*cos(l.a)-z*sin(l.a),Math.max(0,start-u,u-end))<=l.r
}
function cut(p,l){
 const x=p.x-l.x,z=p.z-l.z,d=x*sin(l.a)+z*cos(l.a)
 return p.roll&&d>.3&&d<l.length-.3&&abs(sin(p.rollDir-l.a))>.38&&abs(x*cos(l.a)-z*sin(l.a))<=.54
}
function recover(q,next,n){
 q.line=q.mark=null
 q.side*=-1
 q.next=next
 phase(q,'stalk',n)
}
function injury(s,e,hurt,n,title,tip){
 if(e.hp>0&&s.p.hp>0)hurt(s,n,s.p,e,{...point(e),reason:twinNames[e.twin]+' · '+title,tip})
}
function rush(s,q,ram,claw,hurt){
 const l=q.line,a=l.a,u=1-q.left/q.duration
 const d=u*l.length
 ram.x=l.x+d*sin(a);ram.z=l.z+d*cos(a);ram.angle=a;ram.step+=.62;ram.walk=true
 if(!q.contact&&lineContact(s.p,l,d-l.length/q.duration,d)){
   q.contact=true
   injury(s,ram,hurt,18,'冲锋','横移离开红道，冲锋后翻滚穿过红链。')
   // A parry or return hit can kill either creature inside hurt().
   if(q.phase!=='rush')return
 }
 if(q.left)return
 ram.strike=9
 spark(s,ram,'fire',1.25)
 if(q.solo){
   q.mark={...point(ram),r:2.87}
   q.line=null
   phase(q,'quake',23)
 }else if(distance(ram,claw)>2.25)tether(q,ram,claw)
 else recover(q,'wire',17)
}
function pulse(s,q,claw,hurt){
 const l=q.line
 if(cut(s.p,l)){stagger(s,q,'chain');return}
 if(q.left)return
 q.burst={...l,age:0,kind:'chain'}
 if(lineContact(s.p,l))injury(s,claw,hurt,16,'通电','横滚穿过红链使双兽破甲，或远离连线。')
 if(q.phase!=='chain')return
 spark(s,claw,'storm',1.48)
 recover(q,'ice',28)
}
function freeze(s,q,ram,claw,hurt){
 const m=q.mark
 q.burst={...m,age:0,kind:'ice'}
 claw.strike=12
 slam(s,m,m.r)
 const touched=distance(s.p,m)<=m.r
 if(touched)injury(s,claw,hurt,16,'冰钉','蓝圈跟随时靠近焰角，红圈固定时立刻离开。')
 if(q.phase!=='ice')return
 if(!q.solo&&distance(ram,m)<=m.r&&(!touched||s.p.roll)){
   stagger(s,q,'ice')
 }else recover(q,q.solo?'ice':'ram',q.solo?17:29)
}
function update(s,q,ram,claw,hurt){
 const p=s.p
 if(q.burst&&++q.burst.age>15)q.burst=null
 q.left--
 switch(q.phase){
 case 'rise':
 case 'recoil':
 case 'open':
   if(!q.left)recover(q,q.next,q.solo?18:24)
   break
 case 'stalk':
   flank(s,q,ram,claw);flank(s,q,claw,ram)
   if(q.left)return
   if(q.next==='ram')launch(s,q,ram)
   else if(q.next==='wire'&&distance(ram,claw)>2.25)tether(q,ram,claw)
   else{
     q.mark={...point(p),r:q.solo?2.8:2.24}
     phase(q,'track',q.solo?19:36)
   }
   break
 case 'aim':
   // The other animal moves out of the rush, leaving the wire stretched.
   flank(s,q,claw,ram)
   if(!q.left)phase(q,'rush',Math.max(4,Math.ceil(q.line.length/.79)))
   break
 case 'rush':
   rush(s,q,ram,claw,hurt)
   break
 case 'chain':
   pulse(s,q,claw,hurt)
   break
 case 'track':
   q.mark.x=p.x;q.mark.z=p.z
   face(claw,p)
   if(!q.solo&&distance(ram,p)>1.1&&!ram.stun){
     face(ram,p)
     stepToward(s,ram,aim(ram,p),.107)
   }
   if(!q.left){
     phase(q,'ice',q.solo?23:32)
     spark(s,claw,'ice',.86)
   }
   break
 case 'ice':
   if(!q.left)freeze(s,q,ram,claw,hurt)
   break
 case 'quake':
   if(!q.left){
     const m=q.mark
     slam(s,m,m.r)
     if(distance(p,m)<=m.r)injury(s,ram,hurt,15,'余震','冲锋后远离焰角，红圈熄灭再追击。')
     if(q.phase==='quake')recover(q,'ram',20)
   }
 }
}
export function stepTwins(s,hurt){
 const q=s.m.twins
 if(!enabled(s)||!q||s.done||s.p.hp<=0||s.twinsWon||s.channel)return
 if(q.phase==='idle'){
   // Use the origin of a deliberate dash. Merely passing through the ring
   // on the way to a chest, auto-attacking, or using a skill cannot wake it.
   if(s.events.some(e=>e.kind==='dash'&&!e.departed&&distance(e,q)<=q.r))spawn(s,q)
   return
 }
 const ram=s.foes[q.ids[0]],claw=s.foes[q.ids[1]]
 if(q.anchor&&distance(q.anchor,s.p)>q.anchor.r)q.anchor=null
 if(!inside(s,s.p)){
   // Park living attackers off the aim and projectile lists without changing
   // IDs, spoils or kill counts. An actual death never has a resting health.
   if(q.phase!=='away'){
     for(const e of [ram,claw])if(e.hp>0){e.restHp=e.hp;e.hp=0}
     q.phase='away';q.mark=q.line=q.burst=q.anchor=null
   }
   return
 }
 if(q.phase==='away'){
   for(const e of [ram,claw])if(e.restHp){e.hp=e.restHp;delete e.restHp}
   recover(q,q.solo===2?'ice':'ram',33)
 }
 for(const e of [ram,claw])if(e.hp>0){
   // A knockback cannot push a creature onto an extraction route.
   if(!inside(s,e)){e.x=e.prevX;e.z=e.prevZ}
   e.prevX=e.x;e.prevZ=e.z;e.prevAngle=e.angle;e.walk=false
   for(const key of ['flash','stun','strike'])if(e[key])e[key]--
 }
 // Heavy displacement or a real stun interrupts a tell. The brief recovery
 // prevents an old hit shape being applied from the creature's new position.
 const casting=['chain','aim','track','ice','rush'].includes(q.phase)
 if(casting){
   const source=q.phase==='aim'||q.phase==='rush'?ram:claw
   const l=q.line
   const origin=q.phase==='rush'?offset(l,l.a,l.length*(1-q.left/q.duration)):l
   const shifted=l&&(distance(origin,ram)>.12||q.phase==='chain'&&distance(offset(l,l.a,l.length),claw)>.12)
   const stunned=source.stun||q.phase==='chain'&&ram.stun
   if(shifted||stunned&&s.tick>=(q.interruptAt||0)){
     q.interruptAt=s.tick+90
     const next=q.solo===2||(!q.solo&&source===ram)?'ice':'ram'
     recover(q,next,24)
     spark(s,source,'steel',1.2)
     return
   }
 }
 update(s,q,ram,claw,hurt)
}

const seconds=t=>(Math.ceil(t/3)/10).toFixed(1)+'秒'
export function twinHint(s,pad=false,touch=false){
 const q=s.m.twins
 if(!q||!enabled(s)||!s.p.hp||s.done||s.channel||s.twinsWon)return ''
 const roll=touch?'翻滚':pad?'按B翻滚':'空格翻滚'
 if(q.phase==='idle'){
   if(distance(s.p,q)>3.3)return ''
   if(distance(s.p,q)>q.r)return '进入双色圈 · 可挑战双生矿兽'
   return s.p.dash?'唤醒双兽 · 等翻滚冷却 '+seconds(s.p.dash):'圈内'+roll+' · 唤醒双兽'
 }
 if(!inside(s,s.p)||q.phase==='away')return ''
 const left=seconds(q.left)
 switch(q.phase){
 case 'aim':case 'rush':return '焰角冲锋 · 横移离开红道'
 case 'quake':return '余震 · 远离焰角 '+left
 case 'chain':return '横滚穿红链 · 双兽破甲 '+left
 case 'track':return q.solo?'霜钳锁定 · 准备出圈':'贴近焰角 · 引冰钉砸它'
 case 'ice':return '立即离开红圈 · '+left
 case 'open':return '破甲 · 追击伤害 +50% '+left
 default:return q.anchor?.n>=3?'走出金圈 · 解除封箭':q.solo?'共甲消失 · 当心狂怒':'正面共甲 · 绕到侧后攻击'
 }
}
