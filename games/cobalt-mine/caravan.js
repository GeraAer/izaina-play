import {distance,roomAt} from './map.js'
import {specialise} from './bestiary.js'
import {rankGuard} from './packs.js'

// Use the first *actual* landing. Shaft 0 arrives across the map from home.
// Local d follows the open bridge. v points to the gold side of its switch.
function dispatch(s){
 const {m,p}=s,start=roomAt(m,p)
 if(!start||!start.links.length)return
 const next=m.rooms[start.links.find(i=>i!==m.boss)??start.links[0]]
 const north=start.x===next.x
 const point=(d,v=0)=>({x:start.x+(north?v:-d),z:start.z+(north?-d:v)})
 const east=p.x-start.x>6
 const engine={x:start.x+(east?3.05:-1.18),z:start.z+(east?-1.41:3.64)}
 const flank=north?(east?1:-1):(east?-1:1)
 // Stay off the lift, stair cuts, pressure plates and both chest approaches.
 const line=[engine,point(0,2.3*flank),point(2.7,1.8*flank),point(5.6),point(15.5)]
 const rescue=[line.at(-1),point(20),point(22,-.4),point(24,-2.5),point(25.7,-4.1)]
 const bend=north?[point(26.7,.3),point(28.4,1.1)]:[point(24,-1.75),point(27.2,-1.86),point(28.95,-.9)]
 const ore=[line.at(-1),rescue[1],...bend,point(29.3,2.55),point(31,3.42),point(34.1,3.42)]
 return m.caravan={...engine,prevX:engine.x,prevZ:engine.z,line,rescue,ore,
   pads:[point(17.65,-1.24),point(17.65,1.24)],ambush:[point(12),point(14),point(25),point(28,-1),point(31,1)],
   phase:'idle',segment:1,travel:0,leg:0,warning:0,hull:3,blast:0,flash:0,alarms:0,branch:null}
}
export const escortRange=4.6,ventRange=3.2,shockRadius=5.4
function announce(s,c,value){
 s.events.push({kind:'encounter',x:c.x,z:c.z,value})
}
function raid(s,c,i,tag){
 const point=c.ambush[i],max=s.foes.find(e=>e.tag===tag).max
 // Register as normal combatants. The additional guards are not part of
 // the room's original cache lock. Never recycle the ID of a dead actor.
 const e={...point,tag,id:s.foes.length,max,hp:max,angle:0,room:-1,
   cool:22,walk:0,wind:0,stun:13,flash:0,step:0,series:0}
 specialise(e,2)
 rankGuard(s,e)
 s.foes.push(e)
 s.events.push({kind:'element',...point,weapon:1,element:'fire',value:1.5})
}
function vent(s,c,hit){
 c.warning=0;c.blast=16
 s.events.push({kind:'element',x:c.x,z:c.z,weapon:3,element:'storm',value:3})
 for(const e of s.foes)if(e.hp>0&&distance(e,c)<=shockRadius){
   if(e.tag!=='boss'){e.wind=0;e.stun=Math.max(32,e.stun)}
   hit(s,e,58,'workshop',true)
 }
 for(let i=s.shots.length-1;i>=0;i--){
   const shot=s.shots[i]
   if(!shot.friendly&&distance(c,shot)<=shockRadius)s.shots.splice(i,1)
 }
 announce(s,c,'汽锤反击 · 震碎落石与敌弹')
}
function rockfall(s,c,hurt){
 c.flash=16
 s.events.push({kind:'slam',x:c.x,z:c.z,value:ventRange})
 if(!--c.hull){
   c.phase='lost'
   s.dispatchResult='lost'
   announce(s,c,'矿车倾覆 · 货物坠入深井')
 }else announce(s,c,'车甲破裂 · 剩余 '+c.hull+' 格')
 if(!s.channel&&!s.m.gates.some(g=>g.on&&distance(g,s.p)<1.7)&&distance(s.p,c)<=ventRange){
   hurt(s,13,s.p,null,{x:c.x,z:c.z,reason:'轨道落石',tip:'贴近矿车按交互键，震碎落石'})
 }
}
function unload(s,c){
 const safe=c.branch==='rescue',index=safe?3:4,count=safe?1:2
 s.dispatchResult=c.branch
 c.phase='done'
 s.bag[index]+=count
 s.events.push({kind:'loot',x:c.x,z:c.z,value:[index,count]})
 if(safe){
   s.p.med+=2
   s.p.hp=Math.min(s.p.max,s.p.hp+40)
   announce(s,c,'救出矿工 · 回血 40 · 药剂 +2 · 紫晶髓 +1')
 }else announce(s,c,'抢矿成功 · 熔火钻头 +2 · 矿工留在岔路')
}
const onPad=(c,p)=>c.pads.findIndex(a=>distance(a,p)<=1.12)
const hazards={line:[12],rescue:[6],ore:[6,11,16]}
export function stepCaravan(s,k,hit,hurt){
 if(s.expedition?.dispatch!==1||s.floor!==2||s.players||s.spar||s.done||s.p.hp<=0)return
 const c=s.m.caravan||dispatch(s)
 if(!c)return
 const p=s.p,d=distance(c,p),press=!!(k&(16<<17))
 const use=press&&!c.held&&!s.channel&&!s.events.some(e=>e.kind==='chest')
 c.held=press
 c.prevX=c.x;c.prevZ=c.z
 if(c.blast)c.blast--
 if(c.flash)c.flash--
 if(c.phase==='done'||c.phase==='lost')return
 if(c.phase==='idle'){
   if(!use||d>2.35||p.y||p.roll)return
   s.dispatchResult='active'
   c.phase='run'
   announce(s,c,'最后一班矿车 · 跟车过桥，岔路换轨')
   return
 }
 if(c.phase==='fork'){
   const side=onPad(c,p)
   if(!use||side<0)return
   c.branch=side?'ore':'rescue'
   c.phase='run';c.segment=1;c.leg=0;c.alarms=0
   raid(s,c,2,'guard')
   if(side){raid(s,c,3,'bow');raid(s,c,4,'elite')}
   announce(s,c,side?'金轨抢矿 · 连环落石，精英伏击':'绿轨救人 · 护送至矿工身边')
   return
 }
 if(c.warning){
   if(use&&d<=ventRange)vent(s,c,hit)
   else if(!--c.warning)rockfall(s,c,hurt)
   return
 }
 if(s.channel||d>escortRange)return
 const path=c.branch?c[c.branch]:c.line
 const target=path[c.segment],delta=distance(target,c),step=Math.min(delta,.104)
 c.travel+=step;c.leg+=step
 if(delta<=step){
   c.x=target.x;c.z=target.z
   if(++c.segment===path.length){
     if(c.branch)unload(s,c)
     else{
       c.phase='fork'
       announce(s,c,'只能选一轨 · 绿十字救人，金晶石抢矿')
     }
     return
   }
 }else{
   c.x+=(target.x-c.x)*step/delta
   c.z+=(target.z-c.z)*step/delta
 }
 if(!c.branch&&c.segment>=3&&!c.raided){
   c.raided=true
   raid(s,c,0,'guard');raid(s,c,1,'bow')
   announce(s,c,'桥头伏击 · 汽锤可震晕车旁的敌人')
 }
 const threshold=hazards[c.branch||'line'][c.alarms]
 if(c.leg>=threshold){
   c.alarms++
   c.warning=c.branch==='ore'?42:60
   announce(s,c,'落石！贴车按交互键释放汽锤')
 }
}
// Client guidance only. Choosing another destination deliberately hands
// the compass back to the player, without cancelling a delivery.
export function escorting(s){
 const c=s.m?.caravan
 return c&&s.leftConvoy!==c&&!s.channel&&!s.done&&s.p.hp>0&&(c.phase==='run'||c.phase==='fork')?c:null
}
export function convoyDirection(s){
 const c=escorting(s)
 if(!c||c.phase==='fork'&&distance(c,s.p)<3.4||distance(c,s.p)<1.28)return null
 return Math.atan2(c.x-s.p.x,c.z-s.p.z)
}
export function caravanHint(s,pad=false,touchscreen=false){
 const c=s.m.caravan
 if(!c||s.done||s.channel||!s.p.hp||c.phase==='done'||c.phase==='lost')return ''
 const key=touchscreen?'搜箱':pad?'A':'F',d=distance(s.p,c)
 if(s.leftConvoy===c||d>14&&c.phase==='idle'||s.p.y>0)return ''
 if(c.phase==='idle'){
   if(d>8)return ''
   return '最后一班矿车 · '+(d>2.35||s.p.y?'靠近金灯接单':'按'+key+' 护送（可选）')
 }
 if(c.phase==='fork'){
   const i=onPad(c,s.p)
   if(i<0)return '走上岔道板 · 绿救人 / 金抢矿'
   return '按'+key+(i?' 抢矿 · 双钻头 / 精英伏击':' 救人 · 回血 / 药剂 / 紫晶髓')
 }
 if(d>escortRange)return '矿车停驶 · 返回金灯 '+Math.ceil(d)+' 米'
 if(c.warning)return (d>ventRange?'贴车':'落石')+'！按'+key+' 震碎 · '+(c.warning/30).toFixed(1)+'秒'
 return '车甲 '+c.hull+'/3 · '+(!c.branch?'跟车到岔道':c.branch==='ore'?'抢矿 · 当心落石':'救人 · 跟车到绿灯')
}
