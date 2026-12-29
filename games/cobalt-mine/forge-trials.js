import {distance,roomAt,route,walkable} from './map.js'
import {weapons} from './weapons.js'
import {reaches} from './weapon-combat.js'

// Local 30 Hz clocks. A lost round costs one attempt, never a combat RNG
// draw. Nothing is added to the room's collision, enemy or loot lists.
const names=['逆潮破浪','飞蕨截流','借火锻角','星弦断织']
const colors=['#75f7ff','#93ff9e','#ffb453','#ecacff']
const orders=['浪到脚下时翻滚','斩击或射中飞蕨','引火线穿过金砧，锁定后闪开','先击亮星，再追击另一端']
const periods=[96,96,120,168]
export const stationRadius=1.56, waveWidth=.62, flameWidth=1.08, lockAt=84, fireAt=114, shuttleTicks=84
const enabled=s=>s.expedition?.foundry===1&&!s.players&&!s.spar
const local=(r,x,z)=>({x:r.x+x,z:r.z+z})
const active=c=>c.phase==='active'
const extracting=s=>s.channel||s.m.gates.some(g=>g.on&&distance(g,s.p)<1.7)
const eligible=(s,c)=>!s.p.roll&&distance(c,s.p)<=stationRadius&&
 !s.events.some(e=>e.kind==='chest')&&
 !(s.m.caravan?.warning&&distance(s.m.caravan,s.p)<=3.2)

export function ensureTrials(s){
 if(!enabled(s))return
 if(s.m.trials)return s.m.trials
 // This gap between the north cart, west aid cache and track is outside
 // every chest's use radius, including the additional elite chest.
 return s.m.trials=s.m.rooms.filter(r=>r.quarry&&(r.kind==='normal'||r.kind==='elite')).map(r=>{
   const kind=r.quarry.kind
   return {...local(r,-5.35,-1.54),room:r.id,kind,name:names[kind],phase:'idle',
     age:0,count:0,goal:[4,5,3,3][kind],period:periods[kind],flash:0}
 })
}

function note(s,c,value){
 s.events.push({kind:'encounter',x:c.x,z:c.z,value})
}
function spark(s,c,o,fail=false){
 s.events.push({kind:'element',x:o.x,z:o.z,weapon:[2,4,1,6][c.kind],
   element:fail?'fire':['ice','wind','fire','void'][c.kind],value:1.35})
}
function stings(s,c,hurt){
 // Crossing a live lift on the way to a target never cancels the trial
 // or interrupts an extraction in progress.
 if(!s.p.roll&&!s.p.immune&&!extracting(s))hurt(s,8,s.p,null,{x:c.x,z:c.z,reason:c.name,tip:orders[c.kind]+'。'})
}
function result(s,c,ok,o){
 c.resolved=true
 c.won=ok
 c.flash=18
 c.contact={x:o.x,z:o.z}
 spark(s,c,o,!ok)
 if(ok)c.count++
 note(s,c,(ok?['破浪','截获','淬火','断弦'][c.kind]:'错过一轮')+' · '+c.count+'/'+c.goal)
}

export function tide(r,c,frame=c.frame){
 const dir=c.round%2?1:-1
 return {z:r.z+dir*(Math.max(18,Math.min(90,frame))-54)*.25,dir}
}
function surf(s,c,r,hurt){
 if(c.frame<18)return
 const wave=tide(r,c)
 if(Math.abs(s.p.z-wave.z)<=waveWidth&&Math.abs(s.p.x-r.x)<=10.5){
   result(s,c,!!s.p.roll,s.p)
   if(!s.p.roll)stings(s,c,hurt)
 }else if(c.frame===90)result(s,c,false,{x:r.x,z:wave.z})
}

// Fly from a real sluice to another. The alternating high and low arcs
// pass through separate lanes so a stationary sword cannot farm every pod.
export function seedPod(r,c,frame=c.frame){
 const [west,east,lower]=r.quarry.beds
 const [a,b,bend]=[[west,east,-5.8],[east,west,1.15],[lower,east,-3.6],
   [east,west,-7],[west,east,1.7],[east,lower,-3.5]][c.round]
 const u=Math.min(1,Math.max(0,(frame-10)/83))
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u+4*bend*u*(1-u)}
}
function starPair(r,index){
 const [x,z,u,v]=[[-4.7,1.1,1.5,-5.1],[6,-2.4,-1.25,4.85],
   [-5.35,2.26,2.7,-5.79],[5.8,-2.1,-.55,4.25]][index]
 return [local(r,x,z),local(r,u,v)]
}
// A successful early strike leaves time for repositioning. Show which
// bank or spindle is about to open without enabling hits ahead of time.
export function nextTarget(c,r){
 if(!active(c)||!c.resolved)return
 const index=c.round+1
 if(c.kind===1)return seedPod(r,{round:index},0)
 if(c.kind===3)return starPair(r,index)[0]
}
function struck(s,c,o){
 const p=s.p,d=distance(p,o)
 // A swing is one event, not the whole ten-frame animation. Use the same
 // weapon sector, combo and reach bonuses as the enemy contact pass.
 if(s.events.some(e=>!e.departed&&e.kind==='slash'&&(e.owner==null||e.owner===p.slot))){
   const w=weapons[p.weapon],bonus=(s.forge?.reach||0)+(p.combo===3?s.forge?.thirdReach||0:0)
   const touches=w?.id?reaches(w,p,o,w.reach+bonus):
     d<2.95+bonus&&(d<1.3||p.combo===3||Math.cos(Math.atan2(o.x-p.x,o.z-p.z)-p.angle)>-.08)
   if(touches){
     let clear=true
     for(let u=.24;u<d;u+=.24)if(!walkable(s.m,p.x+(o.x-p.x)*u/d,p.z+(o.z-p.z)*u/d,0)){clear=false;break}
     if(clear)return true
   }
 }
 // Check live bolts at their actual positions. Never consume or redirect
 // them. A piercing shot cannot open both spindles on its own.
 return s.shots.some(b=>b.friendly&&!b.machine&&!b.defused&&b.life>0&&
   (b.owner==null||b.owner===p.slot)&&(b.sent==null||b.sent>=c.armedAt)&&distance(b,o)<=.94)
}
function catchPod(s,c,r){
 c.target=seedPod(r,c)
 if(struck(s,c,c.target))result(s,c,true,c.target)
 else if(c.frame===93)result(s,c,false,c.target)
}

export function inFlame(a,b,o){
 const x=b.x-a.x,z=b.z-a.z
 const f=Math.min(1,Math.max(0,((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1)))
 return Math.hypot(o.x-a.x-f*x,o.z-a.z-f*z)<=flameWidth
}
function aimFlame(c,p){
 const a=c.source,d=distance(a,p)||1
 c.end={x:p.x+1.2*(p.x-a.x)/d,z:p.z+1.2*(p.z-a.z)/d}
 c.aligned=inFlame(a,c.end,c.target)
}
function temper(s,c,r,hurt,hit){
 const f=c.frame
 if(f<=lockAt)aimFlame(c,s.p)
 if(f===lockAt)note(s,c,c.aligned?'已对准 · 横移躲火':'偏离金砧 · 躲开红线')
 if(f!==fireAt)return
 const burns=o=>inFlame(c.source,c.end,o)
 const caught=burns(s.p)&&!s.p.roll&&!s.p.immune
 if(caught)stings(s,c,hurt)
 if(!s.p.hp)return
 // A real kiln can be turned on the room guards, even on a missed cast.
 for(const e of s.foes)if(e.hp>0&&burns(e))hit(s,e,64,'workshop',true)
 result(s,c,c.aligned&&!caught,c.target)
}

export function shuttle(c,frame=c.frame){
 const u=Math.max(0,Math.min(1,(frame-c.launch)/shuttleTicks))
 return {x:c.first.x+(c.last.x-c.first.x)*u,z:c.first.z+(c.last.z-c.first.z)*u}
}
function sever(s,c,r,hurt){
 if(c.launch!=null){
   if(struck(s,c,c.last)){result(s,c,true,c.last);return}
   const point=shuttle(c)
   if(!c.nipped&&distance(point,s.p)<.94){
     c.nipped=true
     stings(s,c,hurt)
   }
   if(c.frame-c.launch>=shuttleTicks)result(s,c,false,c.last)
 }else if(struck(s,c,c.first)){
   spark(s,c,c.first)
   c.launch=c.frame
   c.target=c.last
   c.armedAt=s.tick+1
   note(s,c,'飞梭出发 · 抢先打断另一端')
 }else if(c.frame>=c.period-shuttleTicks-1)result(s,c,false,c.first)
}

function round(s,c,r){
 c.resolved=false
 c.frame=0
 c.round=Math.floor(c.age/c.period)
 c.armedAt=s.tick
 if(c.kind===1)c.target=seedPod(r,c)
 if(c.kind===2){
   // The raised pair of forge walls are the firing mouths.
   const horns=r.quarry.beds.filter(b=>!b.low)
   const a=horns[[0,1,1,0][c.round]]
   c.source={x:a.x,z:a.z}
   c.target=local(r,...[[-2.4,-1.9],[3.2,1.26],[-2.6,3.8],[2,-2.6]][c.round])
   aimFlame(c,s.p)
 }
 if(c.kind===3){
   // Diagonal loom tracks on opposite sides of the transfer turntable.
   const [first,last]=starPair(r,c.round)
   c.first=c.target=first
   c.last=last
   c.launch=null
   c.nipped=false
 }
}
const act=[surf,catchPod,temper,sever]
export function stepTrials(s,use,hurt,hit,reward){
 const list=ensureTrials(s)
 if(!list||s.done||s.p.hp<=0)return
 const p=s.p,r=roomAt(s.m,p)
 const here=r&&!p.y&&Math.abs(p.x-r.x)<=12&&Math.abs(p.z-r.z)<=12
 for(const c of list){
   if(c.flash)c.flash--
   if(!here||c.room!==r.id){
     if(active(c)){c.phase='failed';c.flash=0}
     continue
   }
   if(c.phase==='done')continue
   if(!active(c)){
     if(use&&!extracting(s)&&eligible(s,c)){
       Object.assign(c,{phase:'active',count:0,age:0,flash:0})
       round(s,c,r)
       note(s,c,c.name+' · '+orders[c.kind])
     }
     continue
   }
   c.frame=++c.age%c.period
   if(!c.frame)round(s,c,r)
   if(!c.resolved)act[c.kind](s,c,r,hurt,hit)
   if(!c.resolved||!p.hp)continue
   if(c.count===c.goal){
     c.phase='done'
     note(s,c,c.name+' · 锻造成功')
     reward(s,33+c.kind)
   }else if(c.round+1-c.count>=2){
     c.phase='failed'
     note(s,c,c.name+' · 回工匠台重试')
   }
 }
}

const seconds=frames=>(Math.ceil(frames/3)/10).toFixed(1)+'秒'
function action(c,pad=false,touch=false){
 const f=c.frame
 if(c.resolved)return ['下波反向','下颗飞蕨','下一锻','下对星梭'][c.kind]+' · '+seconds(c.period-f)
 if(c.kind===0)return '浪到脚下'+(touch?'翻滚':pad?'按B翻滚':'按空格翻滚')
 if(c.kind===1)return '斩或射飞蕨 · '+seconds(93-f)
 if(c.kind===2){
   if(f>=lockAt)return '躲开红线 · '+seconds(fireAt-f)
   return (c.aligned?'保持到锁定':'引火线穿金砧')+' · '+seconds(lockAt-f)
 }
 return c.launch==null?'击破亮星 · '+seconds(c.period-shuttleTicks-1-f):
   '抢先击破另一端 · '+seconds(c.launch+shuttleTicks-f)
}
export function trialHint(s,pad=false,touch=false){
 if(!enabled(s)||!s.m.trials||!s.p.hp||s.done||s.channel||s.p.y)return ''
 const room=roomAt(s.m,s.p)?.id,c=s.m.trials.find(c=>c.room===room)
 if(!c||c.phase==='done')return ''
 if(active(c))return c.count+'/'+c.goal+' · '+action(c,pad,touch)
 const d=distance(s.p,c)
 if(d>3.8||d>stationRadius&&s.m.caches?.some(o=>!o.spent&&distance(o,s.p)<2.45))return ''
 const verb=c.phase==='failed'?'重试':'开启'
 return (eligible(s,c)?(touch?'点搜箱':pad?'按A':'按F')+verb:'靠近工匠台')+' · '+c.name
}
export function trialBeacon(s){
 if(!enabled(s)||!s.m.trials||s.done||!s.p.hp||s.channel)return
 const r=roomAt(s.m,s.p)
 if(!r)return
 let best,cost=Infinity
 for(const c of s.m.trials){
   if(c.phase==='done')continue
   const d=(r.id===c.room?0:32*route(s.m,r.id,c.room).length)+distance(s.p,c)
   if(d<cost){best=c;cost=d}
 }
 if(!best)return
 const c=best,busy=active(c)
 let o=nextTarget(c,r)||c
 if(busy&&!c.resolved){
   if(c.kind===0)o={x:s.p.x,z:tide(r,c).z}
   else o=c.target
 }
 return {x:o.x,z:o.z,room:c.room,color:colors[c.kind],
   objective:busy?c.count+'/'+c.goal+' · '+action(c):'工匠台 · '+c.name}
}
