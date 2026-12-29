import {distance,groundHeight,walkable} from './map.js'
import {weapons} from './weapons.js'
import {inflict} from './forge-combat.js'
import {cadenceCounter} from './cadence.js'

const {min,max,sin,cos,atan2,hypot}=Math
const position=({x,z})=>({x,z})
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const live=(s,q)=>q&&q.id===s.p.weapon&&q.floor===s.floor&&q.wave===s.spar?.wave&&q.last>=s.tick-1
const available=e=>e.hp>0&&!e.ward
const length=path=>path?.length?path.at(-1).u-path[0].u:0
const outside=(s,m)=>distance(s.p,m)>m.r
const blastRadius=2.7,linkRange=4,trailTicks=60
export function legacyWeaponField(s){
 const state=s.weaponState?.legacy,q=live(s,state)?state:null
 switch(s.p.weapon){
 case 52:return q?.light?'挥剑 · 放光刃':q?.guard?'举盾拦弹':'第三剑击退'
 case 53:{
   const a=q?.mines
   if(!a?.length)return '挥镐埋雷'
   const burning=a.some(m=>m.at)
   const safe=a.every(m=>outside(s,m))
   return (burning?'引爆中':'雷管 '+a.length+'/3')+(safe?' · 双倍':' · 退圈')
 }
 case 54:{
   const d=length(q?.path)
   return (q?.rewind?'倒行':d>=2?'逆行':'足迹')+' '+(Math.floor(d*10)/10).toFixed(1)+' 米'
 }
 default:return ''
 }
}

// Move in body-width substeps, including the landing. The same clearance
// rules apply to the rush, the light blade and the bit of the mining pick.
function advance(s,from,a,d){
 const n=Math.ceil(d/.125),end=position(from)
 for(let i=1;i<=n;i++){
   const x=from.x+sin(a)*d*i/n,z=from.z+cos(a)*d*i/n
   if(!walkable(s.m,x,z))break
   end.x=x;end.z=z
 }
 return end
}
function nearestPoint(a,b,o){
 const x=b.x-a.x,z=b.z-a.z
 const k=max(0,min(1,((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1)))
 return {x:a.x+x*k,z:a.z+z*k}
}
export function legacyWeapons({clearPath,fx,announce,pin,heal}){
 function signal(s,o,r,w,kind,from){
   fx(s,o,r,w,from)
   s.events.at(-1).legacy=kind
 }
 function check(s){
   const v=s.weaponState,q=v.legacy
   if(!q||live(s,q))return
   if(q.id===52&&s.p.weapon===52)s.p.parry=0
   delete v.legacy
 }
 function state(s){
   check(s)
   return s.weaponState.legacy??={id:s.p.weapon,floor:s.floor,wave:s.spar?.wave,last:s.tick}
 }
 function impact(s,w,e,n,a,hit){
   const old=e.hp
   hit(s,e,n,'element',true,a,{weapon:w.id})
   return e.hp<old
 }
 // A sweep can bend around cover. The visibility check starts at the
 // closest point of this short leg, never at the eventual destination.
 function sweep(s,w,a,b,seen,r,n,hit){
   const angle=aim(a,b)
   for(const e of s.foes){
     if(!available(e)||seen.includes(e.id)||distance(a,e)>r+distance(a,b)+.65)continue
     const o=nearestPoint(a,b,e)
     if(distance(o,e)>r+(e.tag==='boss'?.65:0)||!clearPath(s,o,e))continue
     if(!impact(s,w,e,n,angle,hit))continue
     seen.push(e.id)
     fx(s,e,w.id===54?1.27:.91,w,o)
   }
 }

 // The rescue lamp lights only once per rush, including a fan of arrows
 // and a melee hit arriving on the same tick. A spare charge never stacks.
 function rescue(s,q){
   if(q.guard.paid)return
   q.guard.paid=true;q.light=s.tick
   const hp=s.p.hp
   heal(s.p,8)
   signal(s,s.p,1.65,weapons[52],'catch')
   cadenceCounter(s)
   announce(s,'护灯'+(s.p.hp>hp?' · 生命 +'+(s.p.hp-hp):'')+' · 挥剑放光刃')
 }
 function parry(s){
   const q=s.weaponState.legacy
   s.p.parry=0
   if(!live(s,q)||!q.guard||s.tick-q.guard.born>=12)return false
   rescue(s,q)
   s.p.immune=max(s.p.immune,9)
   return true
 }
 function contact(s,w,e){
   if(s.p.combo!==3||!available(e)||e.tag==='boss'||e.tag==='elite'||e.twin||e.racer||e.revenant||e.gear)return
   const from=position(e)
   Object.assign(e,advance(s,e,aim(s.p,e),1.48))
   pin(e,9)
   fx(s,e,1.26,w,from)
 }
 function rush(s,q,w,hit){
   const p=s.p,a=p.angle,from=position(p),to=advance(s,p,a,3.875)
   if(distance(from,to)<.75)return '朝开阔处举盾'
   q.guard={from,to,a,born:s.tick}
   Object.assign(p,to)
   p.parry=12
   signal(s,to,1.4,w,'guard',from)
   sweep(s,w,from,to,[],1.31,25,hit)
   return 77
 }
 function lamp(s,q,w,hit,slash){
   const g=q.guard
   if(g){
     if(s.tick-g.born>=12)q.guard=null
     else for(const b of s.shots){
       if(b.friendly||b.defused||distance(b,g.from)>5.4)continue
       const o=nearestPoint(g.from,g.to,b)
       if(distance(b,o)>1.33||!clearPath(s,o,b))continue
       b.defused=true
       fx(s,b,.7,w,o)
       rescue(s,q)
     }
   }
   if(slash&&q.light&&s.tick>q.light){
     q.light=0
     q.beam={...position(slash),a:slash.angle,born:s.tick,hits:[]}
     signal(s,slash,1.11,w,'beam')
   }
   const o=q.beam
   if(!o)return
   const b=advance(s,o,o.a,.75)
   sweep(s,w,o,b,o.hits,1.31,61,hit)
   if(distance(o,b)<.74||s.tick-o.born>=11){
     fx(s,b,.89,w)
     q.beam=null
   }else{
     o.prev=position(o)
     Object.assign(o,b)
   }
 }

 // Empty swings are useful for setting a trap. While the miner holds the
 // same bearing, subsequent strikes extend the line instead of stacking
 // three identical blasts at one point. Turning lays a different pattern.
 function plant(s,q,w,slash){
   const mines=q.mines??=[]
   const remove=mines.length===3?mines.find(m=>!m.at&&!(m.born<q.lit)):null
   if(mines.length===3&&!remove)return
   for(const d of [2,4.25,6.5]){
     const o=advance(s,slash,slash.angle,d)
     if(distance(o,slash)<.75)return
     if(mines.some(m=>m!==remove&&distance(o,m)<1.6))continue
     if(remove)mines.splice(mines.indexOf(remove),1)
     mines.push({...o,born:s.tick,r:blastRadius})
     signal(s,o,.67,w,'plant')
     break
   }
 }
 function prune(s,q){
   const a=q.mines
   if(!a)return
   for(let i=a.length-1;i>=0;i--){
     if(!a[i].at&&s.tick-a[i].born>=180&&!(a[i].born<q.lit))a.splice(i,1)
   }
 }
 function ignite(s,q,w){
   prune(s,q)
   if(!q.mines?.length)return '先挥镐埋下雷管'
   if(q.mines.some(m=>m.at))return '雷管正在传爆'
   let first,d=12.001
   for(const m of q.mines){
     const gap=distance(s.p,m)
     if(gap<d&&clearPath(s,s.p,m)){d=gap;first=m}
   }
   if(!first)return '靠近 12 米内无遮挡的雷管'
   q.lit=s.tick
   first.at=s.tick+12
   signal(s,first,1.05,w,'fuse',s.p)
   announce(s,'起爆 · 退到圈外打双倍')
   return 82
 }
 function detonate(s,q,w,hit,slash){
   prune(s,q)
   if(q.blasts)while(q.blasts[0]?.born<=s.tick-13)q.blasts.shift()
   const a=q.mines
   if(a)for(let i=a.length-1;i>=0;i--){
     const m=a[i]
     if(!m.at||m.at>s.tick)continue
     a.splice(i,1)
     if(!walkable(s.m,m.x,m.z))continue
     const strong=outside(s,m)
     ;(q.blasts??=[]).push({...position(m),born:s.tick,r:m.r,strong})
     signal(s,m,m.r,w,'blast')
     s.events.at(-1).strong=strong
     for(const e of s.foes){
       if(!available(e)||distance(e,m)>m.r||!clearPath(s,m,e))continue
       if(!impact(s,w,e,strong?66:33,aim(m,e),hit)||!available(e))continue
       if(strong)pin(e,12)
       inflict(s,e,'burn',11,3)
     }
     // New powder laid during this fuse belongs to the next cast.
     for(const next of a)if(!next.at&&next.born<q.lit&&distance(m,next)<=linkRange&&clearPath(s,m,next)){
       next.at=s.tick+7
       fx(s,next,.63,w,m)
     }
   }
   if(q.lit&&!a.some(m=>m.at))q.lit=0
   if(slash)plant(s,q,w,slash)
   // Lines are authored in simulation so the rendered fuse never crosses cover.
   if(q.mines){
     q.links=[]
     for(let i=0;i<q.mines.length;i++)for(let j=i+1;j<q.mines.length;j++){
       const u=q.mines[i],v=q.mines[j]
       if(distance(u,v)<=linkRange&&clearPath(s,u,v))q.links.push([i,j])
     }
   }
 }

 // At 30 Hz retain a point per simulation step plus the oldest endpoint.
 // Cumulative distance also counts turns and loops. An unrelated teleport
 // or a gap in the recording can never become a playable route.
 function record(s,q,t){
   const path=q.path??=[],last=path.at(-1)
   if(last?.at===t)return
   const d=last?distance(last,s.p):0
   if(last&&(t!==last.at+1||d>.65||!clearPath(s,last,s.p)))path.length=0
   path.push({...position(s.p),at:t,u:path.length?last.u+d:0})
   if(path.length>trailTicks+1)path.shift()
 }
 function move(s){
   check(s)
   if(s.p.weapon!==54)return
   const q=state(s)
   if(q.rewind&&(s.p.roll||distance(s.p,q.path.at(-1))>.01)){
     q.rewind=null;q.path=[]
   }
   if(!q.rewind)record(s,q,s.tick-1)
   else{
     // A roll deliberately breaks the return. A held move stick resumes
     // ordinary walking once we have reached the oldest recorded step.
     s.p.walk=false
     s.p.blade=max(s.p.blade,2)
   }
 }
 function rewind(s,q,w){
   if(q.rewind)return '正在逆行'
   record(s,q,s.tick)
   const path=q.path
   for(let i=path.length-1;i>0;i--)if(!clearPath(s,path[i],path[i-1])){
     path.splice(0,i);break
   }
   if(length(path)<2)return '两秒内走满 2 米再逆行'
   q.echo=q.arc=null
   q.rewind={born:s.tick,hits:[],trail:[position(s.p)]}
   s.p.blade=max(2,s.p.blade)
   signal(s,s.p,1.42,w,'rewind')
   return 108
 }
 function backtrack(s,q,w,hit){
   const {p}=s,path=q.path,run=q.rewind
   let left=6
   while(path.length>1&&left>0){
     const to=path.at(-2)
     if(!clearPath(s,p,to)){path.length=0;break}
     path.pop()
     if(distance(p,to)<.001)continue
     left--
     const from=position(p)
     p.x=to.x;p.z=to.z
     sweep(s,w,from,p,run.hits,1.52,85,hit)
   }
   // The normal stair sample happened earlier in this tick.
   if(p.y!=null){
     const y=groundHeight(s.m,p.x,p.z)
     p.elevation+=y-p.y
     p.y=y
   }
   p.immune=max(p.immune,2)
   run.trail.push(position(p))
   if(run.trail.length>5)run.trail.shift()
   if(path.length<=1){
     q.rewind=null;q.path=[]
     p.immune=max(p.immune,5)
     fx(s,p,1.81,w)
   }
 }
 function scythe(s,q,w,hit,slash){
   if(q.rewind)return backtrack(s,q,w,hit)
   record(s,q,s.tick)
   if(q.arc&&s.tick-q.arc.born>=11)q.arc=null
   const o=q.path.at(-16)
   q.echo=o&&distance(o,s.p)>=.6?o:null
   if(!q.echo||!slash||!walkable(s.m,o.x,o.z))return
   q.arc={...position(o),born:s.tick,a:slash.angle,r:2.63}
   signal(s,o,q.arc.r,w,'echo')
   for(const e of s.foes)if(available(e)&&distance(o,e)<q.arc.r&&clearPath(s,o,e)){
     impact(s,w,e,19,aim(o,e),hit)
   }
 }
 function skill(s,w,hit){
   const q=state(s)
   switch(w.id){
     case 52:return rush(s,q,w,hit)
     case 53:return ignite(s,q,w)
     case 54:return rewind(s,q,w)
   }
 }
 function tick(s,hit){
   check(s)
   const trace=s.swingTrace
   const slash=trace?.at===s.tick&&trace.level===s.floor&&trace.weapon===s.p.weapon?trace:null
   if(slash&&s.p.weapon===53)state(s)
   const q=s.weaponState.legacy
   if(!q)return
   q.last=s.tick
   const w=weapons[q.id]
   switch(q.id){
     case 52:return lamp(s,q,w,hit,slash)
     case 53:return detonate(s,q,w,hit,slash)
     case 54:return scythe(s,q,w,hit,slash)
   }
 }
 return {contact,skill,parry,move,tick}
}
