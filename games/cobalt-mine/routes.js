// Generate an instructional run from ordinary control inputs. This world
// is created in isolation, and never holds a ticket or changes a live career.
import {create,step,summary,input} from './sim.js'
import {distance,roomAt,route} from './map.js'
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function planRoute(id,trial=0){
 const cfg={seed:1+trial*2003+id,tier:1,mode:'rush',level:6,kit:'vanguard',
   expedition:{style:9,affixes:[0,1,18,39],contract:id,shift:1+(id+trial)%6}}
 const s=create(cfg.seed,1,cfg.mode,6,cfg.kit,cfg.expedition)
 const {p,hunt:h}=s,log=[]
 let reason=''
 function frame(dir=null,search=false){
   let enemy=null,d=11.7
   for(const e of s.foes)if(e.hp>0){
     const r=distance(p,e)
     if(r<d){enemy=e;d=r}
   }
   let flags=search?16:0
   if(d<3.35)flags|=1
   else if(enemy&&p.arrows)flags|=2
   if(p.hp<=p.max-40)flags|=8
   if(p.charge===100&&(d<5.4||s.floor===h.floor&&h.task===8))flags|=32
   const k=input(dir,enemy?angle(p,enemy):dir??p.angle,flags)
   if(log.at(-1)?.[0]===k)log.at(-1)[1]++
   else log.push([k,1])
   step(s,k)
 }
 function walk(q,r=.11){
   let n=0
   while(distance(p,q)>r&&!s.done&&n++<255)frame(angle(p,q))
   if(n>=255)throw Error('blocked '+Math.round(p.x)+','+Math.round(p.z))
 }
 const directions=to=>route(s.m,roomAt(s.m,p).id,to)
 function navigate(to){
   for(const r of directions(to))if(!s.done)walk(s.m.rooms[r])
 }
 const nearest=list=>list.slice().sort((a,b)=>directions(a).length-directions(b).length)[0]
 function loot(room,n=1){
   navigate(room)
   const boxes=s.m.chests.filter(c=>!c.open&&c.room===room).sort((a,b)=>distance(p,a)-distance(p,b))
   for(const box of boxes.slice(0,n)){
    walk(box,1.75)
    if(!s.done)frame(null,true)
    walk(s.m.rooms[room])
   }
 }
 function fight(room,limit=430){
   navigate(room)
   const at=s.m.rooms[room]
   for(let n=0;!s.done&&!h.complete&&n<limit;n++){
     if(h.task===4&&!s.foes.some(e=>e.tag==='boss'&&e.hp>0))break
     let target=s.foes.filter(e=>e.room===room&&e.hp>0).sort((a,b)=>distance(p,a)-distance(p,b))[0]
     if(!target)break
     const dir=distance(p,target)>2.3?angle(p,target):null
     frame(dir)
   }
   walk(at)
 }
 try{
   while(!s.done&&s.floor<h.floor){
     const stair=s.m.stairs.filter(a=>a.dir===1&&a.room!==s.m.boss)
       .sort((a,b)=>directions(a.room).length-directions(b.room).length)[0]
     navigate(stair.room)
     const f=s.floor
     for(let n=0;!s.done&&n<112&&s.floor===f;n++)frame(Math.atan2(stair.dx,stair.dz))
     if(s.floor===f)throw Error('stairs')
   }
   if(!s.done){
    const m=s.m,first=roomAt(m,p).id,elite=nearest(m.rooms.filter(r=>r.kind==='elite').map(r=>r.id))
    const others=m.rooms.filter(o=>o.id!==first&&o.kind==='normal').map(o=>o.id)
    walk(m.rooms[first])
    switch(h.task){
     case 0:loot(first,2);break
     case 2:loot(elite);break
     case 3:case 4:
       fight(m.boss,710)
       if(h.task===4)loot(m.boss)
       break
     case 9:fight(elite);break
     case 6:for(const g of m.gates.slice(0,2))navigate(g.room);break
     case 10:
       for(let n=0;!s.done&&!h.complete&&n<1400;n++)frame()
       break
     default:
      if(h.task===11)loot(first)
      if([1,7,8].includes(h.task))fight(first)
      while(others.length&&!s.done&&!h.complete){
        const next=nearest(others);others.splice(others.indexOf(next),1)
        if([1,7,8].includes(h.task))fight(next)
        else navigate(next)
      }
    }
   }
   while(!s.done&&s.tick<1050)frame()
   if(!s.done){
     const dest=nearest(s.m.gates.filter(g=>g.on).map(g=>g.room))
     navigate(dest)
     for(let j=0;j<93&&!s.done;j++){
       const pin=s.lockPin,g=s.m.gates.find(g=>g.room===dest)
       // Cross to the opposite half of the lift, keeping a margin at the rim.
       if(pin&&distance(pin,p)<1.08){
         const d=distance(pin,g)
         frame(d>.12?angle(pin,g):Math.PI/2)
       }else frame()
     }
   }
 }catch(err){reason=err.message}
 const r=summary(s)
 if(r.success&&r.fulfilled){
   return {id,cfg,s,log,result:r,trial}
 }
 return {id,seed:cfg.seed,reason:reason||s.done||'no exit',floor:s.floor,progress:h.progress,failed:true}
}
