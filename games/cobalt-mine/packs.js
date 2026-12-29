import {distance,groundHeight,roomAt,walkable} from './map.js'
import {threatProfile} from './threat.js'

// The same offsets are walked in different orders on each floor. Keep the
// lanes to the bridges open and never consume the combat or loot RNG.
const posts=[
 [4.7,1.5],[2.7,-5.5],[-2.6,5.4],[-5.7,-.1],[6.4,-2.8],[-2.2,-4.1],
 [1.9,4.3],[-5.8,3.4],[4.5,-3.7],[-4.3,-3.5],[3.7,4.9],[-2.8,2.1],
 [5.7,-.5],[-1.8,-7.1],[-4,6.6],[-6.9,1.6],[6.3,-4.9],[-4.6,-.6],
 [1.6,7.6],[-7,-1.3],[5.5,6.6],[-.4,-5.3],[4.1,3.2],[-3.8,-7.6]
]
const landing=[[5.8,1],[3.2,-4.3],[6,-3.8],[5.3,4.9],[6.5,-1.6],[3.6,5.8],[7,3.5],[2,-6.7]]
const limit=10
function post(s,r,group,n){
 const {m,p,foes,threat}=s
 const home=r.kind==='home',relief=group>0
 const spots=home&&!relief?landing:posts
 const offset=spots===landing?0:((m.seed>>>6)+r.id*5+group*7)%spots.length
 let count=0
 for(let i=0;i<spots.length&&count<n;i++){
   const [dx,dz]=spots[(offset+i)%spots.length]
   const x=r.x+dx,z=r.z+dz,o={x,z}
   if(!walkable(m,x,z,.57)||groundHeight(m,x,z))continue
   if(relief&&(distance(p,o)<5.6||distance(p,o)>10.8))continue
   if(m.chests.some(c=>c.room===r.id&&distance(c,o)<1.75)||
      m.caches.some(c=>c.room===r.id&&distance(c,o)<1.42)||
      foes.some(e=>e.hp>0&&Math.abs(e.x-x)<1.85&&distance(e,o)<1.85))continue
   const tag=count===n-1&&(!home||!relief)?'bow':'guard'
   const base=foes.find(e=>e.tag===tag&&!e.deputy&&!e.swarm)
   if(!base)continue
   const max=Math.round(base.max*(tag==='bow'?.5:.42))
   // Follow-up squads, like the rail ambush, never re-lock a cleared cache.
   const spawn={tag,room:relief?-1:r.id,x,z}
   foes.push({...spawn,id:foes.length,swarm:group+1,level:threat.enemyLevel,
     damageMult:threat.damageMult*.55,hp:max,max,angle:Math.atan2(-dx,-dz),
     cool:18+count*6,walk:0,wind:0,stun:relief?12+count*3:0,flash:0,step:0,series:0})
   if(relief)s.events.push({kind:'element',x,z,weapon:3,element:'fire',value:1.2,proc:true})
   else m.spawns.push(spawn)
   count++
 }
 return count
}

// The caravan and kiln already copy the scaled max HP of a local soldier.
export function rankGuard(s,e){
 if(!s.threat)return
 e.level=s.threat.enemyLevel+(e.tag==='boss'?4:e.tag==='elite'?2:0)
 e.damageMult=s.threat.damageMult
}

export function beginPacks(s){
 const {m,p,expedition:c}=s
 if(m.threat){s.threat=m.threat;return}
 const a=s.threat=m.threat=threatProfile(c,s.level,s.tier,s.floor,s.kit)
 if(s.tick===0){
   p.hp+=a.hpBonus;p.max+=a.hpBonus
   s.swarmKills=0
 }
 for(const e of s.foes){
   if(e.room<0)continue
   rankGuard(s,e)
   e.hp=e.max=Math.round(e.max*a.hpMult)
 }
 for(const r of m.rooms){
   if(r.kind==='boss')continue
   const home=r.kind==='home'
   // Leave the upper quest landings, the solo elite, the empty shift and
   // the two first-room duels alone.
   if(home&&(s.floor!==1||c.shift===3||c.shift===4||c.revenant||c.warrant))continue
   const size=home?4:4+Number(s.tier>1)+Number(s.floor>2)
   const posted=m.spawns.filter(e=>e.room===r.id).length
   post(s,r,0,Math.min(size,limit-posted))
   r.pack={kills:0,round:0,delay:home?85:45,rounds:home?1:1+Number(s.mode==='mine')+Number(r.kind==='elite')}
 }
}

// Each room owns a finite number of waves. Walking out pauses the local
// clock. The first clear can still leave a few soldiers from the front line.
export function stepPacks(s){
 const {m,p}=s
 if(s.done||s.channel||p.y||s.dispatchResult==='active'||s.collector?.active)return
 const r=roomAt(m,p),q=r?.pack
 if(!q||q.round>=q.rounds||distance(p,r)>10.5)return
 if(r.kind==='home'&&m.twins?.ids.length||m.trials?.some(t=>t.phase==='active'))return
 if(q.delay>0){q.delay--;return}
 if(q.kills<2+q.round*3)return
 let close=0
 for(const e of s.foes)if(e.hp>0&&distance(e,p)<13.7)close++
 const size=Math.min(limit-close,s.mode==='mine'?5:4)
 if(size<3){q.delay=12;return}
 const n=post(s,r,q.round+1,size)
 if(!n){q.delay=15;return}
 q.round++;q.delay=84
 s.events.push({kind:'encounter',value:'矿道增援 · '+n+' 名',x:p.x,z:p.z})
}
