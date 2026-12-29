import {ailmentsAt,reactionName} from '../reactions.js'
import {cadences,cadenceTiming,cadencePlan} from '../cadence.js'
import {weapons} from '../weapons.js'

// The next quick weapon is a UI hint only. A manual inventory selection
// may choose another weapon and the simulation will plan for that instead.
export function cadenceCue(s){
 const q=s.cadence
 if(!q||s.done||s.p.hp<=0||s.m.skyrail?.riding||s.floor!==q.floor)return
 const beat=cadenceTiming(s)
 if(beat){
   const id=[s.quickWeapon,s.expedition.offhand,s.expedition.weapon,...s.armory]
     .find(id=>id!==s.p.weapon&&s.armory.includes(id))
   if(id==null)return
   const {element}=weapons[id]
   const plan=cadencePlan(s,element)
   const reaction=plan.targets.length?reactionName(weapons[id],ailmentsAt(plan.targets[0],s.tick+1)):''
   return {...cadences[element],...beat,...plan,element,reaction,active:!!(plan.targets.length||plan.arrows.length)}
 }
 if(q.cast&&s.tick-q.cast.at<20)return {...cadences[q.cast.element],...q.cast,age:s.tick-q.cast.at}
}

// Reuse the weapon row (the location row on short displays) rather than
// covering incoming strike warnings with an extra banner near the miner.
export function cadenceBadge(cue,x,y,width,button,label,plate,meter){
 const {color,strong,name,marks,active}=cue
 const edge=strong?'#ffdd83':color
 const separator=width<200?'·':' · '
 const detail=marks?(strong?'强拍':'连携')+separator+name:active?(button==='换武'?'点连携':button+' 换手')+separator+name:'接近敌人再换手'
 const right=cue.reaction||(marks?(marks.length?'命中 ×'+marks.length:'拦箭'):active?(strong?'强拍':'连携'):'')
 plate(x,y-14,width,28,'#091c2bf7',edge,5)
 label(detail,x+10,y-1,color,width<200?13:14)
 label(right,x+width-10,y-1,edge,13,'right')
 if(!marks)meter(x+6,y+10,width-12,3,cue.left,edge,3)
}

// Fixed-tick drawing, no camera writes or particles retained across floors.
// The orbit shows the next input's remaining time. Gold denotes the accent.
export function cadenceGuide(c,stage,s,zoom,cue){
 const q=s.cadence
 if(!q||s.done||s.lesson||s.p.hp<=0||q.floor!==s.floor)return
 const one=q.first!=null&&s.tick-q.first<45&&q.last===q.seq
 if(!cue&&!one)return
 const spot=(o,h=.22)=>{
   const [x,y]=stage.project(o.x,h,o.z)
   return [x/zoom,y/zoom]
 }
 const actor=(o,h)=>{
   const [x,y]=stage.projectActor(o,h)
   return [x/zoom,y/zoom]
 }
 const ink='#041529e0',gold='#ffe6a3',tau=Math.PI*2
 const stroke=(color,w)=>{
   c.strokeStyle=ink;c.lineWidth=w+2.7;c.stroke()
   c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 const [x,y]=actor(s.p,.12)
 c.save()
 c.lineCap='round'
 if(!cue){
   for(let i=0;i<2;i++){
     const dx=x-5+i*10
     c.beginPath();c.moveTo(dx,y+11);c.lineTo(dx+3,y+14)
     c.lineTo(dx,y+17);c.lineTo(dx-3,y+14);c.closePath()
     stroke(i?'#b0cbdb':'#fff6d6',1.25)
     if(!i){c.fillStyle=gold;c.fill()}
   }
   c.restore();return
 }
 const {element,color,strong,marks}=cue,edge=strong?gold:color
 const arc=(x,y,r,start,end,shade,w)=>{
   c.beginPath();c.ellipse(x,y,r,r*.58,0,start,end);stroke(shade,w)
 }
 const ray=(from,to,shade,w)=>{
   c.beginPath();c.moveTo(...from);c.lineTo(...to);stroke(shade,w)
 }
 if(marks){
   const t=cue.age/20
   c.globalAlpha=(1-t)**1.6
   const origin=spot(cue)
   for(const side of [0,Math.PI]){
     const a=side+t*3.3
     arc(...origin,19+36*t,a,a+2.28,edge,strong?3.3:2.1)
   }
   let prev=spot(cue,.94)
   for(const [i,o] of marks.entries()){
     const [tx,ty]=spot(o,.94)
     const a=element==='void'||element==='blood'?-1:1
     const f=a<0?1-t:t
     const d=Math.min(1,f*2)
     const mid=[prev[0]+(tx-prev[0])*d,prev[1]+(ty-prev[1])*d]
     if(!i||element==='storm'||element==='ice')ray(prev,mid,color,2.3)
     if(element==='storm')prev=[tx,ty]
     const r=8+22*f
     for(const k of [0,1,2,3]){
       const u=Math.PI*.5*k+.72+a*t
       const dx=Math.cos(u),dy=Math.sin(u)
       ray([tx+dx*(r-7),ty+dy*(r-7)],[tx+dx*r,ty+dy*r],edge,strong?2.4:1.65)
     }
   }
   c.restore();return
 }
 const a=Math.PI*.5
 c.globalAlpha=cue.active?.96:.48
 arc(x,y,31,a,a+tau*cue.left,edge,strong?3.5:2.2)
 if(!cue.active){c.restore();return}
 const targets=cue.targets.map(e=>actor(e,.18))
 const lead=targets[0]
 c.globalAlpha=.55
 c.setLineDash([3,6])
 if(lead)ray([x,y],lead,color,1.35)
 for(let i=1;i<targets.length;i++){
   ray(element==='storm'?targets[i-1]:element==='ice'||element==='wind'?[x,y]:lead,targets[i],color,1.15)
 }
 c.setLineDash([])
 c.globalAlpha=.94
 for(const [i,[tx,ty]] of targets.entries()){
   const r=i?11:19+cue.left*5
   for(const j of [0,Math.PI])arc(tx,ty,r,j-.76,j+.76,i?color:edge,i?1.65:2.75)
 }
 for(const b of cue.arrows)arc(...spot(b,1),8,0,tau,color,1.7)
 c.restore()
}
