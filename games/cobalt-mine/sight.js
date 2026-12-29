// Aim direction is quantised by the simulator and shared with replays.
// The dashed line on the HUD stops at actual bolt cover or the first foe.
import {walkable} from './map.js'
export function cast(s){
 const p=s.p,dx=Math.sin(p.angle),dz=Math.cos(p.angle)
 let hit=null,x=p.x,z=p.z,r=0
 for(let i=1;i<=26;i++){
   const d=i*.32
   const tx=p.x+dx*d,tz=p.z+dz*d
   if(!walkable(s.m,tx,tz,0))break
   x=tx;z=tz;r=d
   for(const e of s.foes){
     if(e.hp<=0)continue
     const limit=e.tag==='boss'?1.4:.85
     if((e.x-x)**2+(e.z-z)**2<limit*limit){hit=e;break}
   }
   if(hit)break
 }
 return {hit,x,z,r,dx,dz}
}
export function aimGuide(c,s,stage,zoom){
 const p=s.p
 if(p.roll||!p.hp||s.channel)return
 const {hit,x,z,r,dx,dz}=cast(s)
 const sight=(x,z)=>stage.project(x,1.05,z).map(n=>n/zoom)
 const [x0,y0]=sight(p.x+dx*.89,p.z+dz*.89)
 const [x1,y1]=sight(x,z)
 const [tx,ty]=hit?sight(hit.x,hit.z):[x1,y1]
 c.save()
 if(r>1.3){
   c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1)
   c.setLineDash([3.8,6.5]);c.lineDashOffset=-s.tick*.4
   c.strokeStyle=hit?'#ffddaaaf':'#adf8f189'
   c.lineWidth=1.7;c.stroke();c.setLineDash([])
 }
 if(hit||r>.92){
   c.translate(tx,ty)
   c.beginPath()
   if(hit){
     const size=hit.tag==='boss'?22:13
     for(let i=0;i<4;i++){
       c.moveTo(-6,-size);c.lineTo(0,4-size);c.lineTo(6,-size)
       c.rotate(Math.PI/2)
     }
   }else{
     c.rotate(Math.PI/4)
     c.rect(-3,-3,6,6)
   }
   c.strokeStyle='#031025bb';c.lineWidth=4.4;c.stroke()
   c.strokeStyle=hit?'#ffca75':'#acffff';c.lineWidth=2;c.stroke()
 }
 c.restore()
}
