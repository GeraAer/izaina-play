import {create,createDuo,step,stepDuo,HZ} from './sim.js'
import {distance} from './map.js'

// A review is local and short-lived. It never contains a ticket or sends
// input to the accounts service. Expand the compressed solo log only once.
export function recordRaid(s,log,duoLog){
 const count=s.tick
 if(!count)return null
 const size=s.players?2:1
 const frames=new Uint32Array(count*size)
 if(s.players){
   if(duoLog.length!==count*2)return null
   frames.set(duoLog)
 }else{
   let at=0
   for(const [k,n] of log){frames.fill(k,at,at+n);at+=n}
   if(at!==count)return null
 }
 const {level,kit,tier,mode}=s,seed=s.originSeed??s.m.seed
 const slot=s.p.slot,levels=s.players?.map(p=>p.level),outcome=s.done
 return {count,team:!!levels,start(){
   const scene=levels?createDuo(seed,levels):create(seed,tier,mode,level,kit,s.expedition)
   if(levels)scene.p=scene.players[slot]
   const pair=[0,0]
   return {
     scene,
     advance(){
       if(scene.tick>=count||scene.done)return false
       if(levels){
         const i=scene.tick*2
         pair[0]=frames[i];pair[1]=frames[i+1]
         stepDuo(scene,pair)
       }else step(scene,frames[scene.tick])
       if(scene.tick===count&&!scene.done)scene.done=outcome
       return true
     }
   }
 }}
}

export function reviewShot(s,angle=0){
 const p=s.p,t=s.tick/HZ
 if(angle===1)return {x:p.x,z:p.z,angle:.646,span:17.5,height:.84,y:1}
 if(angle===2&&s.players){
   const q=s.players[1-p.slot]
   return {x:q.x,z:q.z,angle:.646,span:13.3,height:.72,y:1.2}
 }
 const boss=s.foes.find(e=>e.tag==='boss')
 const weight=boss?Math.max(0,Math.min(1,(11-distance(boss,p))/7)):0
 const span=11.4+3.2*weight+.87*Math.sin(.43*t)
 const pull=.28*weight
 return {x:p.x+(boss?boss.x-p.x:0)*pull,z:p.z+(boss?boss.z-p.z:0)*pull,angle:.65+.19*Math.sin(t*.4),span,
   height:.72+.119*Math.sin(t*.27),y:1.24}
}
