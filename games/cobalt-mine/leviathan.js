import {distance} from './map.js'

// 30 Hz. Only the whale carries encounter state. Its head is the normal
// boss hit point; the back, flukes and trail never deal contact damage.
const {sin,cos,abs,min,max,round,PI}=Math
const origin={x:64,z:0}
const inside=p=>max(abs(p.x-origin.x),abs(p.z-origin.z))<12
const point=o=>({x:o.x,z:o.z})
const spark=(s,o,element,value)=>s.events.push({kind:'element',...point(o),element,value,proc:true})
const note=(s,o,value)=>s.events.push({kind:'encounter',...point(o),value})
const phase=(q,name,duration)=>{q.phase=name;q.left=q.duration=duration}
const limit=(e,form)=>Math.floor(e.max*(3-form)/3)
const position=(e,a,x,z)=>({x:e.x+cos(a)*x+sin(a)*z,z:e.z-sin(a)*x+cos(a)*z})

function injury(s,e,hurt,n,o,title,tip){
 if(e.hp>0&&s.p.hp>0)hurt(s,n,s.p,e,{...point(o),reason:'吞钟巨鲸 · '+title,tip})
}
function silence(s){
 for(const b of s.shots||[])if(b.whale)b.defused=true
}
function prepare(s,e,form,cycle){
 // Broadside to the entrance on the first breach. Keep the spine between
 // the four buttresses, and all three bells on the clear central paving.
 const p=s.p,first=abs(p.x-64)<abs(p.z)
 const east=cycle?!e.whaleState.east:first
 const angle=east?PI/2:0
 const side=(east?-p.z:p.x-64)<0?-1:1
 const goal=position(origin,angle,side,.66)
 const q=e.whaleState={form,cycle,east,side,goal,angle,breaks:e.whaleState?.breaks||0,
   from:point(e),startAngle:e.angle??angle,prevX:e.x,prevZ:e.z,prevA:e.angle??angle}
 if(!cycle){
   e.x=q.prevX=goal.x;e.z=q.prevZ=goal.z;e.angle=q.prevA=angle
   note(s,e,'吞钟巨鲸 · 走进青色缺口避浪，再踩金钟')
   breach(s,e,q)
 }else phase(q,'dive',39)
}
function breach(s,e,q){
 phase(q,'breach',48)
 if(q.cycle)q.vent={...point(s.p),r:q.form===3?2.86:2.48}
 spark(s,e,'ice',2.2)
}
function wave(s,q,returning){
 // The sound front crosses the paving, including cover. Start on the far
 // side, allowing at least half a room of travel after the warning.
 const east=returning?!q.east:q.east
 const across=east?s.p.z:s.p.x-64,along=east?s.p.x-64:s.p.z
 const dir=along<0?-1:1
 const speed=returning?63:78-q.form*4
 q.wave={east,dir,front:-12*dir,gap:(across<0?1:-1)*2.37,half:2.04-.11*q.form,
   depth:.53,returning,speed,spent:false}
 // A miner standing just inside a bridge may need to cross half the
 // arena. Leave time to react and walk to safety without spending a roll.
 const travel=(abs(across-q.wave.gap)-q.wave.half)/.165
 const approach=(11.47+abs(along))*speed/24
 phase(q,'warn',max(returning?30:42-q.form*3,Math.ceil(travel+20-approach)))
}
function bells(s,e,q){
 q.wave=null
 // The final chime is always in easy melee range. A pass through a circle
 // is sufficient, even mid-roll; no hold, facing test or interact button.
 const offsets=q.form===1?[0]:q.form===2?[q.side*3.05,0]:[q.side*3.05,-q.side*3.05,0]
 q.bells=offsets.map(x=>({...position(e,e.angle,x,2.95),r:1.24}))
 q.index=0
 const reach=distance(s.p,q.bells[0])
 // Extra travel time if the player is behind the far pillars after a wave.
 phase(q,'bells',max(q.cycle?78:117,Math.ceil(reach/.16)+31)+[0,0,23,55][q.form])
 if(!q.breaks)note(s,s.p,'踩响金钟 · 震开鲸口')
}
function echo(s,e,b,shot){
 if(!shot)return
 const bullet=shot(s,e,Math.atan2(b.x-e.x,b.z-e.z),false,13)
 if(!bullet)return
 bullet.whale=1
 bullet.life=Math.ceil(distance(e,b)/.29)+3
 if(bullet.origin)Object.assign(bullet.origin,{reason:'吞钟巨鲸 · 余响',tip:'踩响金钟后立即移向下一座。'})
}
function ring(s,e,q,shot,hurt){
 const b=q.bells[q.index]
 if(distance(b,s.p)<=b.r){
   b.at=s.tick
   spark(s,b,'light',1.33)
   if(++q.index===q.bells.length){
     silence(s)
     q.breaks++
     phase(q,'open',108)
     q.shell=null
     s.p.charge=min(100,(s.p.charge||0)+18)
     spark(s,e,'wind',2.83)
     note(s,e,'钟舌震落 · 鲸口受伤 ×2.4')
     return
   }
 }
 // Stepped bells answer once along the line shown. Reaching the final
 // bell before an echo lands cancels every outstanding shot.
 for(let i=0;i<q.index;i++)if(s.tick-q.bells[i].at===17)echo(s,e,q.bells[i],shot)
 if(q.left)return
 silence(s)
 phase(q,'toll',42)
 q.shell=null
 spark(s,s.p,'storm',2.7)
 injury(s,e,hurt,27,s.p,'沉钟','依次踩亮金钟打断全场钟声，来不及时在倒数归零前翻滚。')
}

export function stepWhale(s,e,hurt,shot){
 if(!e.whale||e.hp<=0||s.p.hp<=0||s.done||s.m.tide!==1)return
 e.wind=0;e.walk=false
 for(const k of ['stun','flash','strike'])if(e[k])e[k]--
 let q=e.whaleState
 if(!inside(s.p)){
   if(q?.phase!=='deep'){
     silence(s)
     // Keep the surviving health, never a suspended hit or exposed shell.
     e.whaleState={phase:'deep',form:q?.form||1,breaks:q?.breaks||0}
     e.x=64;e.z=0;e.angle=0
   }
   return
 }
 if(!q||q.phase==='deep'){
   prepare(s,e,q?.form||1,0)
   return
 }
 q.prevX=e.x;q.prevZ=e.z;q.prevA=e.angle
 q.left--
 switch(q.phase){
 case 'dive':{
   const u=1-q.left/q.duration,k=u*u*(3-2*u)
   const bank=sin(PI*u)*q.side*3.28
   e.x=q.from.x+(q.goal.x-q.from.x)*k+bank*cos(q.angle)
   e.z=q.from.z+(q.goal.z-q.from.z)*k-bank*sin(q.angle)
   e.angle=q.startAngle+(q.angle-q.startAngle)*k
   if(!q.left)breach(s,e,q)
   break
 }
 case 'breach':
   if(q.left===11&&q.vent){
     spark(s,q.vent,'ice',q.vent.r)
     if(distance(s.p,q.vent)<=q.vent.r)injury(s,e,hurt,17,q.vent,'裂泉','鲸背破土时走出脚下红圈。')
   }
   if(!q.left)wave(s,q,false)
   break
 case 'warn':
   if(!q.left){
     phase(q,'wave',q.wave.speed)
     spark(s,e,'storm',1.45)
   }
   break
 case 'wave':{
   const w=q.wave
   w.front=w.dir*(12-24*q.left/q.duration)
   const along=w.east?s.p.x-64:s.p.z,across=w.east?s.p.z:s.p.x-64
   if(!w.spent&&abs(along-w.front)<=w.depth&&abs(across-w.gap)>w.half){
     w.spent=true
     injury(s,e,hurt,21,s.p,'声墙','跟着箭头走进青色缺口，或翻滚穿过浪头。')
   }
   if(w.dir*(along-w.front)<-w.depth)w.spent=true
   if(!q.left){
     if(!w.returning&&q.form===3)wave(s,q,true)
     else bells(s,e,q)
   }
   break
 }
 case 'bells':ring(s,e,q,shot,hurt);break
 case 'open':
 case 'toll':
   if(!q.left)prepare(s,e,q.form,q.cycle+1)
   break
 case 'shatter':
   if(!q.left)prepare(s,e,q.form,q.cycle+1)
   break
 }
}

// Each of three physical bronze hoops has its own health. During a call
// the whale can be chipped but cannot skip the bells. Missing them leaves
// a shorter, weaker opportunity after the toll. The per-tick budget is
// shared by pellets, follow-up hits, periodic effects, turrets and pets.
export function whaleDamage(s,e,n,source){
 const q=e.whaleState
 if(!q||!e.whale||s.m.tide!==1||!inside(s.p)||s.p.hp<=0||e.hp<=0||!(n>0)||s.done)return 0
 if(q.phase==='deep'||q.phase==='dive'||q.phase==='shatter'||q.phase==='breach'&&q.left>33)return 0
 const open=q.phase==='open',failed=q.phase==='toll',exposed=open||failed
 const armor=source==='counter'||source==='judgement'?1:.32
 const factor=open?2.4:failed?.75:armor
 const cap=max(1,Math.floor(e.max*(open?.068:failed?.044:.027)))
 const h=q.shell??={tick:s.tick,budget:cap}
 if(h.tick<s.tick){
   h.budget=min(cap,h.budget+(s.tick-h.tick)*e.max*(open?.147:failed?.057:.016)/30)
   h.tick=s.tick
 }
 const bottom=limit(e,q.form)
 const floor=bottom+(exposed?0:Math.ceil(.09*e.max))
 const amount=max(0,min(e.hp-floor,Math.floor(h.budget),max(1,round(n*factor))))
 h.budget-=amount
 if(!exposed&&(!q.glint||s.tick-q.glint>=10))q.glint=s.tick
 if(amount>0&&e.hp-amount===bottom){
   if(q.form===3)q.fellAt=s.tick
   else{
     q.form++
     q.bells=null
     phase(q,'shatter',33)
     spark(s,e,'light',3.15)
     note(s,e,q.form===2?'铜箍断裂 · 依次踩两座金钟':'只剩一箍 · 双浪过后连踩三钟')
   }
 }
 return amount
}

const left=q=>(Math.ceil(q.left/3)/10).toFixed(1)+'秒'
// Same fixed isometric heading as the play camera. Keep an off-screen
// bell or a lane hidden by the fin legible on narrow touch screens.
const directions=['→','↘','↓','↙','←','↖','↑','↗']
function direction(dx,dz){
 const across=.798*dx-.602*dz,down=.706*(.602*dx+.798*dz)
 return directions[(round(Math.atan2(down,across)*4/PI)+8)%8]
}
export function whaleHint(s,e,pad=false,touch=false){
 if(!e?.whale||e.hp<=0||s.m.tide!==1||s.p.hp<=0||s.done||!inside(s.p))return ''
 const q=e.whaleState,roll=touch?'翻滚':pad?'按B翻滚':'空格翻滚'
 switch(q?.phase){
 case 'dive':return '鲸影下潜 · 留意脚下裂泉'
 case 'breach':return q.vent?'离开红圈 · 躲开裂泉':'声墙将至 · 找青色缺口'
 case 'warn':
 case 'wave':{
   const w=q.wave
   if(w.spent)return q.form===3&&!w.returning?'当心回浪 · 留好翻滚':'浪头已过 · 寻找金钟'
   const delta=w.gap-(w.east?s.p.z:s.p.x-64)
   if(abs(delta)<=w.half)return '已在青色缺口 · 等浪过去'
   const arrow=w.east?direction(0,delta):direction(delta,0)
   return (w.returning?'回浪':'声墙')+' '+arrow+' 进青道或'+roll
 }
 case 'bells':{
   const b=q.bells[q.index]
   if(q.left<19&&distance(s.p,b)>b.r+.185*q.left)return '钟声将至 · '+roll+' '+left(q)
   return direction(b.x-s.p.x,b.z-s.p.z)+' 踩亮金钟 '+q.index+'/'+q.form+' · '+left(q)
 }
 case 'open':return '攻击鲸口 ×2.4 · '+left(q)
 case 'toll':return '钟声已过 · 抢攻 '+left(q)
 case 'shatter':return q.form===2?'第二箍 · 按顺序踩两钟':'末箍 · 避开两道声墙'
 default:return '声墙过后 · 踩金钟破甲'
 }
}
