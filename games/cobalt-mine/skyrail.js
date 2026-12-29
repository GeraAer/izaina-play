import {distance,modes,roomAt,route,stairRun,stairLanding} from './map.js'

// Windlass 04. Local u runs right across the screen. d runs out of the mine,
// towards the camera, and h follows the two sagging load cables. The skiff
// never becomes a floor tile or changes the collision of the room below.
export const railYaw=.646,railSin=Math.sin(railYaw),railCos=Math.cos(railYaw)
export const railWidth=2.33,railEnd=88,railFork=47
export const railFlags=[77,64.5,52.5],railSeals=[38,29,20]
export const railCast=3.31,railBoard=1.27
const {abs,min,max,sin,cos,PI}=Math
const ease=t=>t*t*(3-2*t)
const clamp=t=>max(0,min(t,1))
export function railAltitude(d){
 const lift=ease(clamp(d/10))
 return .19+lift*(6.3+1.16*cos((d-21)*PI/13))
}
const eligible=s=>s.expedition?.skyrail===1&&!s.players&&!s.spar&&!s.voyage&&!s.tide
function prepare(m){
 const r=m.rooms.at(-1),sig=m.seed>>>0
 const a=sig&1?1:-1,b=sig&16?1:-1
 return m.skyrail={
   x:r.x+.35,z:r.z-9.25,room:r.id,phase:'idle',riding:false,held:false,age:0,
   signals:[a,-a,sig&4?a:-a],gaps:[b,-b,b],
   u:0,d:0,y:0,pu:0,pd:0,py:0,lean:0,prevLean:0,side:0,travel:0,offset:0,
   index:0,saved:0,crew:0,seals:0,hits:0,path:null,flash:0,hit:0,hook:0,
   used:-1,success:false,choice:0,fold:0,passage:0
 }
}
function emit(s,value){
 s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value})
}
function burst(s,element){
 s.events.push({kind:'element',x:s.p.x,z:s.p.z,weapon:element==='fire'?1:3,element,value:1.45,proc:true})
}
function set(c,phase){c.phase=phase;c.age=0}
function danger(s,c){
 return s.foes.some(o=>o.hp>0&&distance(o,c)<10.5)
}
function canBoard(s,c){
 return !s.p.y&&!s.p.roll&&!s.channel&&distance(s.p,c)<=railBoard
}
export function stepSkyrail(s,k){
 if(s.floor!==4||!eligible(s)||s.done||s.p.hp<=0)return
 const c=s.m.skyrail||prepare(s.m)
 if(c.phase!=='idle')return
 const held=!!(k&(16<<17)),press=held&&!c.held
 c.held=held
 if(!press||!canBoard(s,c)||s.events.some(e=>e.kind==='chest'))return
 if(danger(s,c)){emit(s,'守卫封锁滑轮 · 清空站台再上船');return}
 if(s.m.trials?.some(t=>t.phase==='active')){emit(s,'先结束工匠挑战');return}
 if(s.tick+610>=modes[s.mode].seconds*30){emit(s,'末班索船已停 · 快去蓝门');return}
 const p=s.p
 c.riding=true
 c.offset=p.elevation||0
 c.startU=c.u=c.pu=(p.x-c.x)*railCos-(p.z-c.z)*railSin
 c.startD=c.d=c.pd=(p.x-c.x)*railSin+(p.z-c.z)*railCos
 p.walk=false;p.grip=0;p.guardEnd=0;p.swing=p.shoot=p.nova=p.drink=p.roll=0
 set(c,'launch')
 burst(s,'wind')
}
function award(s,i,n){
 if(!n)return
 s.bag[i]+=n
 s.events.push({kind:'loot',x:s.p.x,z:s.p.z,value:[i,n]})
}
function finish(s,c){
 const p=s.p
 c.riding=false
 c.u=c.d=c.y=0
 p.x=c.x;p.z=c.z;p.y=0;p.elevation=c.offset
 p.angle=railYaw+PI
 p.immune=max(24,p.immune)
 set(c,'done')
 const {saved,seals,path}=c
 s.skyrailResult={saved,path,seals}
 award(s,3,saved)
 if(path==='storm'){
   award(s,4,seals)
   if(seals===3)award(s,5,1)
   emit(s,'风眼穿越 · 救出 '+saved+' 人 · '+seals+' 印'+(seals===3?' · 矿王指环 +1':''))
 }else if(saved){
   const gain=min(p.max-p.hp,15*saved)
   p.hp+=gain;p.med++
   emit(s,'云雀回港 · 救出 '+saved+' 人 · 生命 +'+gain+' · 药剂 +1')
 }else emit(s,'云雀回港 · 错过了全部救生环')
 burst(s,'light')
}
function steer(c){
 const gap=c.side*railWidth-c.u
 const v=max(-.314,min(.314,gap*.32))
 c.u+=v
 c.lean+=(-v*.48-c.lean)*.37
}
function rescue(s,c,press){
 const i=c.index,t=railFlags[i],space=c.d-t
 if(abs(space)<=railCast&&abs(c.u-railWidth*c.signals[i])<=1.02&&press&&c.used!==i){
   c.crew|=1<<i
   c.saved++;c.used=i;c.success=true;c.flash=22;c.hook=16
   burst(s,'light')
 }
 if(space< -railCast){
   if(c.used!==i){c.success=false;c.flash=16}
   if(++c.index===3)c.side=0
 }
}
function storm(s,c,hurt){
 const i=c.index
 if(i===3||c.d>railSeals[i])return
 const miss=abs(c.u-railWidth*c.gaps[i])>1.32
 c.index++;c.flash=18;c.success=!miss
 if(miss){
   c.hit=15;c.hits++
   hurt(s,14,s.p,null,{x:s.p.x,z:s.p.z,reason:'风帆索道 · 风车刃',tip:'提前横移到金色晶印那边，避开红色风车刃。'})
   burst(s,'fire')
   if(!s.p.hp)s.done='dead'
 }else{c.seals++;burst(s,'storm')}
}

// Called after the usual loadout/relic inputs have been decoded. The pocket
// scene owns the player for one ride. Mine actors and shots stay on 4F as on
// a floor transfer. Time, cooldowns, damage and the run deadline stay live.
export function rideSkyrail(s,k,hurt){
 const c=s.m.skyrail,p=s.p
 if(!c?.riding||s.done)return
 if(s.tick>=modes[s.mode].seconds*30){s.done='time';return}
 for(const key of ['heal','dash','blade','bolt','immune','flash','comboWindow'])if(p[key])p[key]--
 c.pu=c.u;c.pd=c.d;c.py=c.y;c.prevLean=c.lean
 const held=!!(k&(16<<17)),press=held&&!c.held
 c.held=held
 const dx=k&65536?sin((k&255)*PI/128-railYaw):0
 const side=dx<-.38?-1:dx>.38?1:0
 c.passage++;c.age++
 if(c.flash)c.flash--
 if(c.hit)c.hit--
 if(c.hook)c.hook--
 const age=c.age
 if(c.phase==='launch'){
   const boarding=1-ease(clamp(age/12))
   c.fold=ease(clamp((age-5)/18))
   const t=clamp((age-13)/95)
   c.d=c.startD*boarding+railEnd*ease(t)
   c.u=c.startU*boarding
   c.y=railAltitude(c.d)*(1-boarding)
   p.angle=railYaw+PI*ease(clamp((age-82)/26))
   if(t===1){set(c,'rescue');c.side=side}
 }else{
   if(c.phase==='rescue'){
     if(side&&c.index<3)c.side=side
     c.d=max(railFork,c.d-.21)
     steer(c)
     if(c.index<3)rescue(s,c,press)
     if(c.d===railFork){
       c.side=0;c.choice=0;c.flash=0
       set(c,'fork')
     }
   }else if(c.phase==='fork'){
     if(age>7&&side)c.choice=c.side=side
     steer(c)
     if(age>=132||age>7&&press&&c.choice){
       c.index=0
       if(c.choice===1&&age<132){
         c.path='storm'
         set(c,'storm')
       }else{
         c.path='harbor'
         c.side=0;c.travel=c.d;set(c,'return')
       }
       burst(s,'wind')
     }
   }else if(c.phase==='storm'){
     if(side)c.side=side
     c.d=max(16,c.d-.268)
     steer(c)
     storm(s,c,hurt)
     if(c.d===16){c.side=0;c.travel=c.d;set(c,'return')}
   }else if(c.phase==='return'){
     const t=clamp(age/(c.path==='storm'?51:68))
     steer(c)
     c.d=c.travel*(1-ease(t))
     c.fold=1-ease(clamp((t-.78)/.22))
     if(t===1){finish(s,c);return}
   }
   c.y=railAltitude(c.d)
   p.angle=railYaw+PI*(1-.08*c.lean)
 }
 p.x=c.x+railCos*c.u+railSin*c.d
 p.z=c.z-railSin*c.u+railCos*c.d
 p.y=c.y;p.elevation=c.offset+p.y
}
export function skyrailTarget(s){
 if(!eligible(s)||s.done||!s.floor||s.skyrailResult||s.m.skyrail?.riding)return
 const m=s.m,c=m.skyrail,color='#89fff0'
 if(s.floor===4&&c){
   if(c.phase!=='idle')return
   return {room:c.room,x:c.x,z:c.z,objective:danger(s,c)?'风帆索道 · 清守卫':'风帆索道 · 救人',color}
 }
 const r=roomAt(m,s.p)
 if(!r||s.floor===4)return
 let flight,cost=Infinity
 for(const a of m.stairs)if(a.dir===Math.sign(4-s.floor)){
   const d=route(m,r.id,a.room).length*32+distance(s.p,a)
   if(d<cost){flight=a;cost=d}
 }
 if(!flight)return
 const end=stairRun+stairLanding-.55
 return {stair:true,flight,room:flight.room,x:flight.x+flight.dx*end,z:flight.z+flight.dz*end,objective:'风帆索道 · 去 4F',color}
}
export function skyrailHint(s,pad=false,touch=false){
 const c=s.m.skyrail
 if(!c||c.phase==='done'||s.done||!s.p.hp||s.channel)return ''
 const key=touch?'搜箱':pad?'A':'F'
 const steer=touch||pad?'横推摇杆':'A / D'
 if(c.phase==='idle'){
   if(distance(c,s.p)>6.3||s.p.y)return ''
   if(s.tick+610>=modes[s.mode].seconds*30)return '风帆索道停运 · 先撤离'
   if(danger(s,c))return '风帆索道 · 清理站台的守卫'
   return canBoard(s,c)?key+' 登船 · 横移救人（可选）':'风帆索道 · 靠近青色风帆'
 }
 if(c.phase==='fork')return steer+' 选航线 · '+key+' 确认'
 if(c.phase==='return')return '驶回紫晶悬桥 · 准备下船'
 if(c.phase==='storm')return steer+' 穿过金印 · 避开红刃'
 return steer+' 换边 · 环变金时按 '+key+' 接人'
}

