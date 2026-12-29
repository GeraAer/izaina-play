import {distance,walkable,roomAt,groundHeight} from './map.js'

// Optional first-floor side encounter. The entrant uses the ordinary
// target list and weapon hit rules, but has no room, seal, rank or kill
// bounty. Only collecting the dropped parcel changes the player's bag.
export const racers=[
 null,
 {name:'骆九',title:'铜犀锤手',weapon:'铆钉巨锤',color:0xff7844,hp:245,speed:.121,reach:3.75,cast:36},
 {name:'阿翎',title:'蓝鸫哨兵',weapon:'分叉弩',color:0x63deff,hp:187,speed:.151,reach:11,cast:33},
 {name:'苔婆',title:'萤菇药师',weapon:'孢子瓶',color:0xa7f651,hp:207,speed:.132,reach:8.6,cast:32}
]
const challenge=['','骆九「挡得住我这把锤吗？」','阿翎「三箭过后，桥上见！」','苔婆「这药，我喝你可喝不得。」']
const {min,max,cos,sin,atan2,abs,PI}=Math
const point=({x,z})=>({x,z})
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const offset=(o,a,d)=>({x:o.x+sin(a)*d,z:o.z+cos(a)*d})
const phase=(q,key,n=0)=>{q.phase=key;q.left=q.duration=n}
const enabled=s=>s.expedition?.racer===1&&!s.expedition.novice&&s.floor===1&&
 !s.players&&!s.voyage&&!s.tide&&!s.spar&&!s.m.tide&&!s.m.sky
const tell=(s,o,value)=>s.events.push({kind:'encounter',...point(o),value})
const effect=(s,o,element,value)=>s.events.push({kind:'element',...point(o),element,value,proc:true})
const clear=(m,x,z)=>walkable(m,x,z,.43)&&!groundHeight(m,x,z)
const openable=(m,c)=>!c.open&&!c.starter&&!c.royal&&c.room!==m.start&&c.room!==m.boss
const idle=q=>q.phase==='done'||q.phase==='escaped'
const working=q=>q.phase==='unlock'||q.phase==='hoist'

function line(m,a,b,pad=.43){
 const n=Math.ceil(distance(a,b)/.18)
 for(let i=1;i<=n;i++){
   const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
   if(!(pad?clear(m,x,z):walkable(m,x,z,0)))return false
 }
 return true
}
// Long routes follow the actual bridge links, never using a staircase or
// crossing home / the throne room. Within a room, try a straight approach,
// then search a bounded, eight-connected grid and pull taut around cover.
const turns=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]]
function local(m,from,to){
 if(line(m,from,to))return [point(to)]
 const queue=[{...point(from),u:0,v:0}],seen=new Set([0])
 for(let i=0;i<queue.length&&i<1156;i++){
   const at=queue[i]
   if(i&&distance(at,to)<5.5&&line(m,at,to)){
     const path=[point(to)]
     let node=at
     while(node.prev){
       if(!line(m,node.prev,path[0]))path.unshift(point(node))
       node=node.prev
     }
     return path
   }
   for(const [dx,dz] of turns){
     const u=at.u+dx,v=at.v+dz,key=u+v*128
     if(abs(u)>32||abs(v)>32||seen.has(key))continue
     const x=from.x+u*.72,z=from.z+v*.72
     if(!clear(m,x,z)){seen.add(key);continue}
     const next={u,v,x,z,prev:at}
     if(!line(m,at,next))continue
     seen.add(key);queue.push(next)
   }
 }
 return null
}
function pathTo(m,from,to){
 const a=roomAt(m,from),b=roomAt(m,to)
 if(!a||!b||!clear(m,to.x,to.z))return null
 if(a===b)return local(m,from,to)
 const seen=new Set([a.id]),queue=[[a.id]]
 for(let i=0;i<queue.length;i++){
   const ids=queue[i],r=m.rooms[ids.at(-1)]
   if(r===b){
     const route=[]
     for(const waypoint of [...ids.map(id=>m.rooms[id]),to]){
       const start=route.at(-1)||from
       if(distance(start,waypoint)<.035)continue
       const leg=local(m,start,waypoint)
       if(!leg)return null
       route.push(...leg)
     }
     for(let j=route.length-2;j>=0;j--)if(line(m,j?route[j-1]:from,route[j+1]))route.splice(j,1)
     return route
   }
   for(const id of r.links)if(!seen.has(id)&&id!==m.boss&&id!==m.start){
     seen.add(id);queue.push([...ids,id])
   }
 }
 return null
}
function approach(m,c){
 const a=aim(c,m.rooms[c.room])
 for(let i=0;i<16;i++){
   const o=offset(c,a+Math.ceil(i/2)*(i%2?-1:1)*PI/8,1.39)
   if(clear(m,o.x,o.z)&&line(m,o,c,0))return o
 }
}
function plan(s){
 const {m}=s,seed=m.seed>>>0,kind=racers[s.expedition.rivalTarget]?s.expedition.rivalTarget:1+((seed^seed>>>16)>>>0)%3
 const lift=m.gates[0].room
 const entries=m.chests.filter(c=>openable(m,c))
 entries.sort((a,b)=>{
   const rank=c=>c.room===lift?0:distance(m.rooms[m.start],m.rooms[c.room])
   return rank(a)-rank(b)||((seed>>>5)&1?b.x-a.x:a.x-b.x)
 })
 for(const c of entries){
   const room=m.rooms[c.room],goal=approach(m,c)
   if(!goal)continue
   // A rival brings their own rope. Its winch is neither a blue exit nor
   // a player interaction and never touches gate channel or wave timers.
   const links=room.links.filter(i=>i!==m.boss&&i!==m.start)
   const port=links.length?m.rooms[links[(seed>>>8)%links.length]]:null
   const anchor=port||room
   const a=port?aim(port,room):aim(c,room)
   for(const d of [0,PI/2,-PI/2,PI]){
     const rope=offset(anchor,a+d,port?3.67:9.28)
     if(!clear(m,rope.x,rope.z)||distance(c,rope)<6.5)continue
     const route=pathTo(m,rope,goal)
     if(!route)continue
     const q=m.racer={kind,box:m.chests.indexOf(c),goal,rope,route,at:0,age:0,id:-1,
       cargo:false,outbid:false,interrupts:0,cool:0,fields:[],darts:[],start:s.tick}
     phase(q,'warning',96)
     tell(s,c,racers[kind].name+'正赶往'+room.title+' · 先开箱或截走背包')
     return q
   }
 }
 m.racer={phase:'done'}
}
function spawn(s,q){
 const m=racers[q.kind],max=Math.round(m.hp*(1+.13*(s.tier-1))*(1+.075*(s.level||0)))
 const e={...q.rope,id:s.foes.length,tag:'guard',room:-1,racer:q.kind,hp:max,max,
   angle:aim(q.rope,q.goal),wind:0,cool:0,stun:0,walk:false,step:0,strike:0,flash:0}
 e.prevX=e.x;e.prevZ=e.z;e.prevAngle=e.angle
 s.foes.push(e)
 q.id=e.id
 phase(q,'seek')
 effect(s,e,'wind',1.45)
 return e
}
const result=(s,q,outcome)=>{s.racerResult={kind:q.kind,outcome,cargo:q.cargo,outbid:q.outbid,interrupts:q.interrupts}}
function resetPath(s,q,e){
 q.route=pathTo(s.m,e,q.cargo||q.outbid?q.rope:q.goal)
 q.at=0
 if(q.route)return true
 // Never tunnel through a new blocker or teleport to a target. The rival
 // abandons a blocked route, leaving any carried parcel where it stopped.
 if(q.cargo)racerFell(s,e)
 else{e.hp=0;phase(q,'escaped');result(s,q,'left')}
 return false
}
function resume(s,q,e){
 if(!resetPath(s,q,e))return
 phase(q,q.cargo||q.outbid?'carry':'seek')
}
function interrupted(s,e,q,what){
 q.interrupts++
 q.cool=max(q.cool,27)
 e.strike=0;e.walk=false
 phase(q,'stagger',26)
 effect(s,e,'steel',1.19)
 tell(s,e,what+' · 趁机追击')
}
// Apply before ordinary hp subtraction in hit(). A direct hit interrupts
// the full interaction even on its final frame. DoTs cannot pin a runner.
export function racerDamage(s,e,n,source){
 const q=s.m.racer
 if(!q||!enabled(s)||q.id!==e.id||e.hp<=0||q.phase==='drop'||idle(q)||!(n>0))return 0
 q.alert=true
 const direct=['slash','bolt','burst','counter','judgement'].includes(source)
 // The hammer haft catches frontal arrows during the tell. A flank,
 // burst or counter still interrupts in a single hit.
 if(q.kind===1&&q.phase==='aim'&&cos(aim(e,s.p)-e.angle)>.35&&(source==='bolt'||source==='machine'))n=max(1,Math.round(n*.58))
 if(direct&&n<e.hp){
   if(working(q))interrupted(s,e,q,q.phase==='unlock'?'开箱中断':'绳索中断')
   else if(q.phase==='aim'){
     const side=cos(aim(e,s.p)-e.angle)
     q.pressure+=n
     if(source==='burst'||source==='counter'||q.pressure>=[0,54,28,35][q.kind]||side<.08){
       interrupted(s,e,q,'打断'+racers[q.kind].weapon)
     }
   }
 }
 return min(e.hp,n)
}
// Call instead of the standard guard death / loot branch. A fallen pack
// has its own pickup radius, observed by the renderer and the guide.
export function racerFell(s,e){
 const q=s.m.racer
 if(!q||e.id!==q.id||q.phase==='drop'||idle(q))return
 e.hp=0;e.wind=0;e.walk=false
 if(!clear(s.m,e.x,e.z)){e.x=e.prevX;e.z=e.prevZ}
 q.fields.length=q.darts.length=0
 q.drop={...point(e),radius:1.73,at:s.tick,reward:q.cargo?[[5,1],[4,1]]:[[3,1],[2,2]]}
 phase(q,'drop',12)
 effect(s,e,'light',2.28)
 tell(s,e,q.cargo?'金包落地 · 靠近拾取指环和钻头':'背包落地 · 靠近拾取紫晶髓')
 result(s,q,'dropped')
}
function take(s,q){
 const o=q.drop
 if(q.left||s.p.y||distance(s.p,o)>o.radius)return
 for(const [id,n] of o.reward){
   s.bag[id]+=n
   s.events.push({kind:'loot',...point(o),value:[id,n],owner:s.p.slot})
 }
 effect(s,o,'light',1.46)
 tell(s,o,(q.cargo?'夺回金包 · 指环和钻头':'截获行囊 · 紫晶髓和钴芒颗粒')+'，撤离后入库')
 result(s,q,'claimed')
 phase(q,'done')
}
function safe(s){
 const p=s.p
 return s.channel||p.y||s.m.gates.some(g=>g.on&&distance(g,p)<=2)||
   s.m.stairs?.some(a=>distance(a,p)<2.7)||roomAt(s.m,p)?.id===s.m.start
}
function injure(s,q,e,hurt,n,o,reason,tip){
 if(s.p.hp<=0||e.hp<=0||safe(s))return
 hurt(s,n,s.p,e,{...point(o),reason:racers[q.kind].name+' · '+reason,tip})
 // This update follows worldStep. Resolve a genuine defeat now, after
 // the normal rescue / fatal-hit effects have had their chance to fire.
 if(s.p.hp<=0)s.done='dead'
}
function aimAttack(s,q,e){
 const {p,m}=s
 if(!q.alert||q.cool||safe(s)||q.outbid||distance(p,e)>racers[q.kind].reach||!line(m,e,p,0))return false
 e.angle=aim(e,p);e.walk=false
 if(!q.taunted){tell(s,e,challenge[q.kind]);q.taunted=true}
 q.pressure=0
 phase(q,'aim',racers[q.kind].cast)
 if(q.kind===1){
   q.slam={...offset(e,e.angle,min(1.38,distance(e,p))),r:2.63}
 }else if(q.kind===2){
   q.lanes=[]
   for(const off of [-.25,0,.25]){
     const a=e.angle+off
     let d=0
     for(let i=1;i<=72;i++){
       const o=offset(e,a,i*.18)
       if(!walkable(m,o.x,o.z,0))break
       d=i*.18
     }
     q.lanes.push({...point(e),a,length:d,r:.52})
   }
 }else{
   q.bombs=[{...point(p),r:2.12},{...point(e),r:1.83,tonic:true}]
 }
 return true
}
function release(s,q,e,hurt){
 q.cool=[0,79,99,114][q.kind]
 e.strike=12
 if(q.kind===1){
   const o=q.slam
   effect(s,o,'fire',o.r)
   if(distance(o,s.p)<=o.r)injure(s,q,e,hurt,17,o,'铆钉重击','横移出红圈，或绕到背后攻击以打断。')
 }else if(q.kind===2){
   for(const l of q.lanes)if(l.length>.1)q.darts.push({...l,d:0})
   q.sprint=47
   effect(s,e,'wind',1.21)
 }else{
   for(const o of q.bombs)q.fields.push({...o,at:s.tick,age:0})
   effect(s,e,'venom',1.11)
 }
 if(e.hp>0)phase(q,'rest',q.kind===1?24:11)
}
function hazards(s,q,e,hurt){
 for(let i=q.darts.length-1;i>=0;i--){
   const l=q.darts[i]
   l.d=min(l.length,l.d+.367)
   const o=offset(l,l.a,l.d),contact=distance(o,s.p)<=l.r
   if(contact||l.d===l.length)q.darts.splice(i,1)
   if(contact)injure(s,q,e,hurt,10,o,'分叉弩','留意三条红线，斜向翻滚贴身打断。')
   if(!e.hp)return
 }
 for(let i=q.fields.length-1;i>=0;i--){
   const o=q.fields[i]
   if(++o.age===18||o.age===42){
     effect(s,o,'venom',o.r)
     // The green bottle also mends the brewer if she remains in it
     // when it lands. Interrupt the throw or displace her from the spot.
     if(o.tonic&&o.age===18&&distance(e,o)<=o.r&&e.hp<e.max){
       e.hp=min(e.max,e.hp+18)
       effect(s,e,'light',1.07)
     }
     if(distance(o,s.p)<=o.r)injure(s,q,e,hurt,10,o,'孢子瓶','药瓶会在目标和药师脚下各炸两次，绕开毒圈。')
     if(!e.hp)return
   }
   if(o.age>=42)q.fields.splice(i,1)
 }
}
function walk(s,q,e){
 const goal=q.route[q.at]
 if(!goal){
   const home=q.phase==='carry',spot=home?q.rope:q.goal
   if(distance(e,spot)>.08){resetPath(s,q,e);return}
   e.walk=false
   e.angle=aim(e,home?s.p:s.m.chests[q.box])
   phase(q,home?'hoist':'unlock',home?108:90)
   tell(s,e,home?'正在攀绳 · 命中打断撤离':'正在撬锁 · 先搜箱或攻击打断')
   return
 }
 const v=racers[q.kind].speed*(q.cargo?.74:1)*(e.coldUntil>s.tick?.6:1)*(q.sprint?1.31:1)
 const d=distance(e,goal),a=aim(e,goal)
 const next=d<=v?goal:offset(e,a,v)
 if(!clear(s.m,next.x,next.z)){resetPath(s,q,e);return}
 e.x=next.x;e.z=next.z;e.angle=a;e.walk=true;e.step+=.326
 if(d<=v)q.at++
}
export function stepRacer(s,hurt){
 if(!enabled(s)||s.p.hp<=0||s.done)return
 const m=s.m,p=s.p
 let q=m.racer
 if(!q){
   if(s.tick<150||!s.opened&&roomAt(m,p)?.id===m.start)return
   q=plan(s)
   if(!q)return
 }
 if(idle(q))return
 q.age++
 if(q.left)q.left--
 if(q.phase==='drop'){take(s,q);return}
 const c=m.chests[q.box]
 if(q.phase==='warning'){
   if(c.open){
     q.outbid=true
     phase(q,'done')
     result(s,q,'first')
     tell(s,c,'抢先开箱 · 对手已经折返')
   }else if(!q.left)spawn(s,q)
   return
 }
 const e=s.foes[q.id]
 if(!e||e.hp<=0){if(e)racerFell(s,e);return}
 // Reject a knockback into a shaft or onto a rail before replanning.
 if(!clear(m,e.x,e.z)||roomAt(m,e)?.id===m.start||roomAt(m,e)?.id===m.boss){
   e.x=e.prevX;e.z=e.prevZ
 }
 e.prevX=e.x;e.prevZ=e.z;e.prevAngle=e.angle
 e.walk=false
 for(const k of ['strike','flash','stun'])if(e[k])e[k]--
 if(q.cool)q.cool--
 if(q.sprint)q.sprint--
 if(q.fields.length||q.darts.length)hazards(s,q,e,hurt)
 if(!e.hp||p.hp<=0)return
 // playerStep runs first, so the miner wins a simultaneous open. The
 // rival never emits a player chest event or increments player progress.
 if(!q.cargo&&!q.outbid&&c.open){
   q.outbid=true
   tell(s,c,'抢先开箱 · '+racers[q.kind].name+'正带着行囊撤退')
   resume(s,q,e)
   return
 }
 if(working(q)&&distance(e,q.phase==='unlock'?q.goal:q.rope)>.42){
   interrupted(s,e,q,'搬运中断')
   return
 }
 if(e.stun&&q.phase!=='stagger'){
   if(working(q)||q.phase==='aim')interrupted(s,e,q,'打断对手')
   else if(q.duration)q.left++
   return
 }
 switch(q.phase){
 case 'seek':
 case 'carry':
   if(!aimAttack(s,q,e))walk(s,q,e)
   break
 case 'unlock':
   if(!q.left){
     c.open=true;c.racer=q.kind;q.cargo=true
     effect(s,e,'light',1.56)
     tell(s,e,'对手背走了金包 · 截下指环和钻头')
     resume(s,q,e)
   }
   break
 case 'hoist':
   if(!q.left){
     e.hp=0
     q.fields.length=q.darts.length=0
     q.fledAt=s.tick
     phase(q,'escaped')
     result(s,q,q.outbid?'first':'escaped')
     tell(s,e,q.outbid?'对手空手离场':'对手带着金包撤离了')
   }
   break
 case 'aim':if(!q.left)release(s,q,e,hurt);break
 case 'stagger':
 case 'rest':if(!q.left)resume(s,q,e);break
 }
}
export function racerTarget(s){
 const q=s.m.racer
 if(!q||!enabled(s)||idle(q)||s.done)return null
 if(q.phase==='drop')return q.drop
 if(!q.cargo&&!q.outbid&&!q.alert)return s.m.chests[q.box]
 return s.foes[q.id]||null
}
export function racerHint(s,pad=false,touch=false){
 const q=s.m.racer,o=racerTarget(s)
 if(!o||!s.p.hp||s.channel)return ''
 const seconds=(Math.ceil(q.left/3)/10).toFixed(1)+'秒'
 const d=Math.ceil(distance(s.p,o))+'米'
 if(q.phase==='drop')return (q.cargo?'指环和钻头':'紫晶行囊')+' · 靠近拾取 '+d
 if(q.phase==='aim')return ['','躲重锤 · 绕背打断','分叉弩 · 横移避开红线','打断药瓶 · 毒圈炸两次'][q.kind]
 if(q.sprint&&q.phase==='carry')return '阿翎加速 · 追上金包 '+d
 if(q.phase==='stagger')return '对手失衡 · 追击 '+seconds
 if(q.phase==='unlock')return (touch?'搜箱':pad?'按A':'按F')+' 抢先开箱 · '+seconds
 if(q.phase==='hoist')return '即将撤离 · 命中打断 '+seconds
 const who=racers[q.kind].name
 return q.cargo?who+'背着金包 · 截击 '+d:q.outbid?who+'撤退 · 追赶 '+d:who+'抢箱 · 赶往宝箱 '+d
}
