import {step,input,create,HZ,nearestChest} from './sim.js'
import {distance,toward} from './map.js'
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const demoSeed=88371
// A deterministic, legal route. Walk to the cache, intercept patrols, take the bridge, clear a second room and call the lift.
export function director(s){
 const {m,p}=s,a=m.rooms[m.start],gate=m.gates[0],home=m.chests.filter(c=>c.room===a.id),exit=m.chests.filter(c=>c.room===gate.room)
 const elite=m.chests.filter(c=>c.room===4)
 const pending=[home[1],home[0],exit[0],exit[1],elite[1],elite[2],elite[0]].find(c=>c&&!c.open)
 const threat=s.foes.filter(u=>u.hp>0&&distance(p,u)<10.7).sort((u,v)=>distance(u,p)-distance(v,p))[0]
 const target=threat||pending||gate
 let dest=toward(m,p,target),d=distance(p,target)
 let move=distance(p,dest)>.42?angle(p,dest):null,face=angle(p,target),flags=0
 if(threat){
   if(d<2.26)move=null
   if(d<2.83)flags|=1
   else if(d>4.7&&s.tick>42&&p.arrows)flags|=2
   if(p.charge>=100&&d<4.2)flags|=32
 }
 if(nearestChest(s))flags|=16
 if(p.hp<57)flags|=8
 if(!threat&&move!==null&&Math.abs(p.x)<1&&p.z>110&&p.z<112&&p.z>target.z&&!p.dash)flags|=4
 if(!pending&&!threat&&!gate.on&&distance(p,gate)<5){
   const t=s.tick/HZ
   const radius=Math.min(4,Math.max(0,35-t))
   const orbit={x:gate.x+radius*Math.cos(t*.79),z:gate.z+radius*Math.sin(t*.79)}
   if(distance(p,orbit)>.3)move=angle(p,orbit)
   face=move??face
 }
 if(s.tick<35)return input(null,.85,0)
 return input(move,face,flags)
}
export function shot(s){
 const t=s.tick/HZ,p=s.p
 let h=.67,span=12,a=.66+.19*Math.sin(t*.34)
 if(t<3.4){h=.47+t*.078;span=8.4+t*1.12}
 if(t>8&&t<16){span=14;h=.85;a=.3+Math.cos(t*.4)*.28}
 if(t>22&&t<30){span=10;h=.6;a=.42+t*.19}
 if(t>32){span=12-(t-32)*.75;a=.3+(t-32)*.21;h=.82-(t-32)*.062}
 return {x:p.x,z:p.z,y:1.12,angle:a,height:h,span:Math.max(7.5,span)}
}
export function playDemo(onFrame){
 let s=create(demoSeed)
 while(!s.done&&s.tick<90*HZ){const k=director(s);step(s,k);onFrame?.(s,k)}
 return s
}
