// Presentation only. Damage is already resolved when these events arrive.
// Seconds from the input sample to contact, bind duration, impulse, pitch,
// strong/weak motor balance. We never accumulate stops when a sweep cleaves.
import {weapons} from './weapons.js'

const tools={
 sword:     [.035,.044,.102,1,   .39,.55],
 greatsword:[.045,.066,.148,.86, .69,.39],
 dagger:    [.021,.021,.055,1.2, .12,.52],
 spear:     [.032,.036,.092,1.09,.29,.62],
 axe:       [.041,.059,.134,.89, .63,.44],
 hammer:    [.05, .074,.174,.79, .78,.36],
 scythe:    [.041,.049,.117,.93, .48,.51],
 gauntlet:  [.024,.031,.082,1.04,.46,.29],
 rapier:    [.022,.024,.066,1.18,.19,.53],
 bow:       [0,   .02, .044,1.16,.14,.38],
 crossbow:  [0,   .027,.06, 1.07,.25,.43],
 staff:     [0,   .03, .053,.98, .21,.37],
 counter:   [0,   .06, .153,.88, .66,.54],
 cadence:   [0,   .052,.123,.94, .47,.52]
}
export function contact(e,p,broken=false){
 const melee=e.source==='slash',bolt=e.source==='bolt'
 if(!(melee||bolt||e.source==='counter'||e.source==='cadence')||e.value<=0)return
 const item=weapons[e.weapon??(melee?p?.weapon:null)]
 const kind=melee?item?.kind||'sword':bolt?(item?.ranged?item.kind:'crossbow'):e.source
 const [delay,base,kick,pitch,low,high]=tools[kind]||tools.sword
 const combo=melee?p?.combo||1:1
 const finish=combo===3||!!e.strong||kind==='counter'
 const hard=broken||finish||e.critical||e.empowered
 const heavy=kind==='hammer'||kind==='greatsword'||kind==='axe'
 const thrust=kind==='spear'||kind==='rapier'||bolt
 const armoured=broken||e.tag==='boss'||e.tag==='elite'||e.tag==='guard'
 const drive=(broken?1.46:finish?1.32:e.critical?1.23:e.empowered?1.14:1)*(e.side?.65:1)
 const hold=Math.min(.09,base+(broken?.017:finish?.014:hard?.009:0))
 return {kind,melee,bolt,combo,finish,hard,heavy,thrust,broken,armoured,delay,hold,
   pitch:pitch*(finish?.93:1),kick:Math.min(.205,kick*drive),drive,
   rank:(broken?8:0)+(melee?4:0)+(hard?2:0)+(heavy?1:0),
   rumble:[Math.round(17+hold*1120),Math.min(.89,low*drive),Math.min(.84,high*(broken?1.5:drive)),Math.round(delay*1000)]}
}

// Keep presentation metadata off the run and the authoritative event stream.
// Associate a shield fracture and the later drop with that exact target.
export function scoreHits(s){
 const list=s.events
 if(!list.length)return list
 const scored=list.map(e=>s.players&&e.owner!=null?{...e,remote:e.owner!==s.p.slot}:e)
 let swing,fracture
 for(let i=0;i<scored.length;i++){
   const e=scored[i]
   if(e.kind==='slash'){swing=i;continue}
   if(e.shield==='split'){fracture=i;continue}
   if(e.kind==='hit'){
     const owner=s.players?.[e.owner]||s.p
     const broken=fracture!=null&&scored[fracture].id===e.id
     const hit=contact(e,owner,broken)
     if(!hit)continue
     hit.tick=s.tick
     scored[i]={...e,contact:hit}
     if(broken){
       scored[fracture]={...scored[fracture],contact:hit}
       fracture=null
     }
     if(!hit.melee)continue
     let j=swing
     if(scored[j]?.owner!==e.owner)j=scored.findLastIndex((v,k)=>k<i&&v.kind==='slash'&&v.owner===e.owner)
     const swingEvent=scored[j]
     if(swingEvent&&(!swingEvent.contact||swingEvent.contact.rank<hit.rank))scored[j]={...swingEvent,contact:hit}
   }else if(e.kind==='kill'){
     for(let j=i-1;j>=0;j--){
       const v=scored[j]
       if(v.kind!=='hit'||v.id!==e.id)continue
       if(v.contact){
         v.contact.lethal=true
         scored[i]={...e,contact:v.contact}
       }
       break
     }
   }
 }
 for(let i=0;i<scored.length;i++){
   const e=scored[i]
   if(e.kind==='slash'&&!e.contact)scored[i]={...e,whiff:true}
 }
 return scored
}

// Hit pose and trail share this curve. Keep recovery inside the original
// 10-tick swing, including the fast off-hand of the twin blades.
export function bindPhase(t,spin,h){
 const end=spin?.229:h.heavy?.193:h.hold<.035?.119:.158
 const stop=spin?.231:h.kind==='hammer'?.63:h.thrust||h.kind==='gauntlet'?.53:.5
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 if(t<h.delay)return stop*smooth((t+.012)/(h.delay+.012))
 return stop+(1-stop)*smooth((t-h.delay-h.hold)/(end-h.delay-h.hold))
}
export function impulseAt(t,hold){
 if(t<0)return 0
 if(t<hold)return .36+.13*Math.sin(t/hold*Math.PI)
 const u=(t-hold)/.159
 if(u>=1)return 0
 if(u<.21)return .36+.64*Math.sin(u*7.48)
 return Math.cos((u-.21)*6.8)*(1-u)**2/.6241
}

// Single-player only. Buffer one fresh tap in the last three 30 Hz samples
// of recovery. The actual input is recorded after this stage, so a replay
// never needs to infer intent, or apply an attack earlier than the cooldown.
export function comboBuffer(){
 const primary=1<<17,aimMask=255<<8
 let queue=null,down=false
 function clear(){queue=null;down=false}
 function sample(s,k,blocked=false){
   const p=s.p,t=s.tick,pressed=!!(k&primary),fresh=pressed&&!down
   down=pressed
   if(blocked||!p.hp||s.players||s.channel||p.roll||s.m.skyrail?.riding||
      (k>>>17)&62||p.guardEnd>t||s.stepOff||s.readyAtLift){
     queue=null;return k
   }
   if(queue&&(queue.map!==s.m||queue.weapon!==p.weapon||t>queue.expire||t<queue.tick))queue=null
   if(p.blade<=1&&(weapons[p.weapon]?.ranged||p.shoot<=7)){
     if(queue&&!pressed)k=(k&~aimMask)|queue.aim|primary
     queue=null
   }else if(fresh&&p.blade>1&&p.blade<=4&&!p.grip){
     queue={map:s.m,weapon:p.weapon,expire:t+3,tick:t,aim:k&aimMask}
   }
   return k
 }
 return {sample,clear}
}
