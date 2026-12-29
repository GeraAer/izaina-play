// A saved run is only an input stream. The server owns the seed, time,
// equipment and one-time receipt, and replays the stream before banking.
import {create,step,HZ,validSoloInput} from './sim.js'
import {modes} from './map.js'

const address=name=>'mine.resume.'+name
export function snapshot(name,config,log){
 try{
  const {seed,issued}=config
  localStorage.setItem(address(name),JSON.stringify({seed,issued,log}))
  return true
 }catch{return false}
}
export function discard(name){
 try{localStorage.removeItem(address(name))}catch{}
}
export function resume(name,cfg){
 const {seed,mode,tier,level,kit,issued}=cfg
 const build=()=>create(seed,tier,mode,level,kit,cfg.expedition)
 try{
   const stored=JSON.parse(localStorage.getItem(address(name)))
   if(stored?.seed===seed&&stored.issued===issued&&Array.isArray(stored.log)){
     const s=build()
     for(const pair of stored.log){
       if(!Array.isArray(pair)||pair.length!==2)throw Error()
       const [k,n]=pair
       if(!validSoloInput(k)||!Number.isInteger(n)||n<1||s.tick+n>modes[mode].seconds*HZ)throw Error()
       for(let i=0;i<n;i++){
         if(s.done)throw Error()
         step(s,k)
       }
     }
     s.events.length=0
     return {s,log:stored.log}
   }
 }catch{}
 return {s:build(),log:[]}
}
