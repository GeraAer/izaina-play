import {distance,roomAt,route,stairRun,stairLanding} from './map.js'
import {specialise} from './bestiary.js'
import {rankGuard} from './packs.js'
import {openLock} from './locks.js'

// The third floor's southern landing is clear in every layout. No edits to
// collision, mineral placement, lifts, random streams or the story bench.
export const kilnGap=2.46, kilnPad=.99, kilnWidth=1.02, kilnRun=5.96
const keyRadius=1.72, latch=7
const gold='#ffcb64',mint='#72ffca'
const ready=s=>s.expedition?.kiln===1&&s.floor&&!s.spar&&!s.voyage&&!s.tide&&!s.players
const say=(s,o,value)=>s.events.push({kind:'encounter',x:o.x,z:o.z,value})
const spark=(s,o,element,value)=>s.events.push({kind:'element',x:o.x,z:o.z,element,value,proc:true})
const landed=q=>q.phase==='done'||q.phase==='lost'
const seconds=left=>(Math.ceil(left/3)/10).toFixed(1)+'秒'
function init(s){
 const home=s.m.rooms[s.m.start]
 const pads=[-1,0,1].map(n=>({x:home.x+n*kilnGap,z:home.z+4.17}))
 const {x,z}=pads[0]
 return s.m.kiln={x,z,room:home.id,pads,phase:'idle',aim:1,from:1,hot:0,
   safe:-1,selected:-1,held:false,pressure:0,elapsed:0,left:0,duration:0,
   attempt:0,casting:false,workers:[],struck:[],mist:0}
}
function phase(q,name,left=0){
 q.phase=name
 q.elapsed=0
 q.left=q.duration=left
}
function spawn(s,q,i,tag){
 const slab=q.pads[i],max=s.foes.find(e=>e.tag===tag).max
 const e={id:s.foes.length,x:slab.x,z:slab.z-kilnRun,room:-1,hp:max,max,angle:0,
   tag,step:0,stun:19,cool:22,walk:false,wind:0,flash:0,series:0}
 specialise(e,3)
 rankGuard(s,e)
 s.foes.push(e)
 q.workers.push(e.id)
 spark(s,e,'fire',1.4)
}
// Orders use only floor seed and round number. Spawned guards can be
// burned in the channels or fought with the player's weapon.
function prime(s,q){
 const r=s.kilnResult,first=!q.attempt,seed=s.m.seed>>>0
 const b=(seed>>>(q.attempt*3))&7
 q.from=q.aim
 q.aim=first?1+(seed%2):(q.aim+1+(b&1))%3
 q.safe=q.casting?(q.aim+1+((b>>1)&1))%3:-1
 q.attempt++
 q.selected=-1;q.pressure=0;q.hot=0
 phase(q,'prime',Math.max(60,[120,94,84,75][r.cuts]-4*(s.tier-1)))
 // Failed attempts repeat the pressure check, never spawning another
 // set of enemies or granting a new set of drops.
 if(q.wave!==r.cuts){
   q.wave=r.cuts
   spawn(s,q,q.aim,r.cuts===2?'elite':'guard')
   if(r.cuts===1||r.cuts===3)spawn(s,q,(q.aim+1)%3,'bow')
 }
 if(first)say(s,q,'阿锻：踩亮阀，引铁水烧断两根锁链！')
 else if(q.casting)say(s,q,'双槽开闸 · 踩亮金阀，立刻躲进绿槽')
}
function miss(s,q){
 phase(q,'burst',37)
 const p=s.p
 q.mark={x:p.x,z:p.z,r:2.28}
 say(s,p,'炉锤追击 · 离开红圈')
}
function pour(s,q,i){
 q.selected=i
 if(q.casting&&i!==q.aim)q.safe=q.aim
 q.hot=q.casting?7^(1<<q.safe):1<<i
 phase(q,'pour',q.casting?28:34)
 spark(s,q.pads[i],'steel',1.35)
 say(s,q.pads[i],q.casting?'两槽同时开闸 · 躲进绿槽':'铁水来了 · 横移出红槽')
}
function checkPad(s,q){
 if(!q.left){miss(s,q);return}
 const i=q.pads.findIndex(o=>distance(s.p,o)<=kilnPad)
 if(i<0||q.elapsed<18||s.p.roll||i!==q.aim&&(q.elapsed<31||s.p.walk)){q.selected=-1;q.pressure=0;return}
 if(i!==q.selected){q.selected=i;q.pressure=0}
 if(++q.pressure===(i===q.aim?latch:18))pour(s,q,i)
}
export const streamHead=(age)=>-kilnWidth+Math.max(0,Math.min(1,age/16))*(kilnRun+2*kilnWidth)
const swept=(p,o,a,b)=>Math.abs(p.x-o.x)<=kilnWidth&&o.z-p.z>=a&&o.z-p.z<=b
function wave(s,q,hit,hurt){
 const r=s.kilnResult,b=streamHead(q.elapsed),a=Math.max(-kilnWidth,streamHead(q.elapsed-1)-1.45)
 for(let i=0;i<3;i++)if(q.hot&(1<<i)){
   const o=q.pads[i]
   if(!q.touched&&swept(s.p,o,a,b)){
     q.touched=true
     hurt(s,q.casting?22:16,s.p,null,{x:o.x,z:o.z,reason:'熔枷炉 · 铁水',
       tip:'踩阀亮红后横移，双槽开闸时只有绿槽安全。'})
     if(!s.p.hp)return
   }
   for(const e of s.foes)if(e.hp>0&&swept(e,o,a-.18,b+.18)&&!q.struck.includes(e.id)){
     q.struck.push(e.id)
     if(e.tag!=='boss'){e.stun=Math.max(41,e.stun);e.wind=0}
     hit(s,e,100+20*s.tier,'workshop',true)
     r.burns++
   }
 }
 if(q.left)return
 if(q.selected!==q.aim){miss(s,q);return}
 const o=q.pads[q.aim],tip={x:o.x,z:o.z-kilnRun}
 r.cuts++
 q.mist=22
 s.p.charge=Math.min(100,s.p.charge+20)
 spark(s,tip,'fire',2.38)
 if(r.cuts===2){
   phase(q,'choose')
   say(s,q,'只剩一炉铁水 · 绿阀救阿锻，红阀铸神印')
 }else if(r.cuts===4)finish(s,q,'cast')
 else{
   phase(q,'recover',28)
   say(s,tip,q.casting?'铸模已热 · 还差一炉':'炉链断裂 · 还剩一根')
 }
}
function finish(s,q,outcome){
 const p=s.p
 s.kilnResult.outcome=outcome
 q.mark=null
 if(outcome==='lost'){
   phase(q,'lost')
   say(s,p,'炉膛熄灭 · 锁链重新收紧')
   return
 }
 phase(q,'done')
 const saved=outcome==='rescue',i=saved?0:2,index=saved?3:6,o=q.pads[i]
 s.bag[index]++
 s.events.push({kind:'loot',x:o.x,z:o.z,value:[index,1]})
 if(saved){
   openLock(s,'阿锻交给你一把炉钥')
   p.hp=Math.min(p.max,p.hp+30)
   if(s.forge)s.forge.shield=Math.max(36,s.forge.shield||0)
   spark(s,o,'light',2.1)
   say(s,p,'阿锻：这身甲还能修！护盾 36 · 回血 30 · 金梯开')
 }else{
   spark(s,o,'fire',3.4)
   say(s,p,'赤曜神印 +1 · 阿锻被留在了炉里')
 }
}
function choose(s,q,use){
 if(!use)return
 if(distance(s.p,q.pads[0])<=kilnPad)finish(s,q,'rescue')
 else if(distance(s.p,q.pads[2])<=kilnPad){
   q.casting=true
   prime(s,q)
 }
}
export function stepKiln(s,k,hit,hurt){
 if(s.floor!==3||!ready(s)||s.done||s.p.hp<=0)return
 const q=s.m.kiln||init(s),p=s.p
 const press=!!(k&(16<<17)),use=press&&!q.held&&!p.roll&&!p.y&&!s.channel&&!s.events.some(e=>e.kind==='chest')
 q.held=press
 if(q.mist)q.mist--
 if(landed(q)){if(q.elapsed<60)q.elapsed++;return}
 if(q.phase==='idle'){
   if(!use||distance(p,q)>keyRadius)return
   s.kilnResult={outcome:'active',cuts:0,misses:0,burns:0}
   prime(s,q)
   return
 }
 // The southern bay never includes the night bench or any stair cut.
 // Climbing out of an active challenge forfeits the remaining pour.
 const r=s.kilnResult
 q.elapsed++
 if(p.y||s.channel||distance(p,q.pads[1])>9){finish(s,q,'lost');return}
 if(q.left)q.left--
 switch(q.phase){
 case 'prime':checkPad(s,q);break
 case 'pour':
   if(!q.left){
     phase(q,'wave',16)
     q.touched=false;q.struck.length=0
     spark(s,q.pads[q.selected],'fire',1.7)
   }
   break
 case 'wave':wave(s,q,hit,hurt);break
 case 'burst':
   if(!q.left){
     const m=q.mark
     q.mark=null
     s.events.push({kind:'slam',x:m.x,z:m.z,value:m.r-.32})
     if(distance(p,m)<=m.r)hurt(s,17,p,null,{x:m.x,z:m.z,reason:'熔枷炉 · 炉锤',tip:'踩有金色箭头的阀，失误后马上离开红圈。'})
     if(++r.misses===3)finish(s,q,'lost')
     else if(p.hp)prime(s,q)
   }
   break
 case 'recover':if(!q.left)prime(s,q);break
 case 'choose':choose(s,q,use);break
 }
}
export function kilnHint(s,pad=false,touchscreen=false){
 const q=s.m.kiln
 if(!q||!ready(s)||landed(q)||s.done||s.channel||s.p.y||!s.p.hp)return ''
 const d=distance(s.p,q),key=touchscreen?'点搜箱':pad?'按 A':'按 F'
 if(q.phase==='idle')return d<=keyRadius?key+' 救铸匠 · 可选':d<5.6?'靠近金阀 · 熔枷炉':''
 if(distance(q.pads[1],s.p)>7.1)return '回到炉边 · 离开将失败'
 const r=s.kilnResult
 const score=(q.casting?'浇铸 ':'断链 ')+(r.cuts%2)+'/2 · '
 if(q.phase==='prime')return q.pressure&&q.selected!==q.aim?'踩错了 · 快离开红阀':score+'踩金阀 '+seconds(q.left)
 if(q.phase==='pour'||q.phase==='wave')return (q.casting?'进绿槽':'横移出红槽')+' · '+seconds(q.left)
 if(q.phase==='burst')return '躲开红圈 · 容错 '+(2-r.misses)+' 次'
 if(q.phase==='choose'){
   if(distance(s.p,q.pads[0])<=kilnPad)return key+' 救阿锻 · 修甲开梯'
   if(distance(s.p,q.pads[2])<=kilnPad)return key+' 弃救铸神印 · 双火两轮'
   return '绿阀救人开梯 · 红阀再战铸印'
 }
 return q.casting?'浇铸 1/2 · 准备躲双火':'断链 1/2 · 盯住下一道金光'
}
export function kilnTarget(s){
 if(!ready(s)||s.done||!s.p.hp||s.kilnResult&&s.kilnResult.outcome!=='active')return
 if(s.floor!==3){
   const from=roomAt(s.m,s.p)
   if(!from)return
   let flight,cost=Infinity
   for(const a of s.m.stairs)if(a.dir===Math.sign(3-s.floor)){
     const v=route(s.m,from.id,a.room).length*32+distance(s.p,a)
     if(v<cost){cost=v;flight=a}
   }
   if(!flight)return
   const d=stairRun+stairLanding-.55
   return {stair:true,flight,x:flight.x+flight.dx*d,z:flight.z+flight.dz*d,room:flight.room,objective:'熔枷炉 · 去 3F',color:gold}
 }
 const q=s.m.kiln
 if(!q||landed(q))return
 const base={room:q.room,color:gold,kilnManual:q.phase!=='idle'}
 if(q.phase==='prime')return {...base,...q.pads[q.aim],objective:'踩金阀'}
 if(q.phase==='pour'||q.phase==='wave'){
   const i=q.casting?q.safe:q.selected===1?(s.p.x>q.pads[1].x?2:0):1
   return {...base,...q.pads[i],objective:'避开铁水',color:mint}
 }
 if(q.phase==='choose')return {...base,...q.pads[1],objective:'选绿救人 / 选红铸印'}
 if(q.phase==='burst'){
   const i=q.mark.x<q.pads[1].x?2:0
   return {...base,...q.pads[i],objective:'避开炉锤',color:mint}
 }
 return {...base,...q.pads[q.phase==='idle'?0:1],objective:'熔枷炉'}
}
