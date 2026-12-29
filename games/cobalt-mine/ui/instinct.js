import {distance,walkable} from '../map.js'
import {enemies} from '../sim.js'

// A local timing lesson. Only the cadence of single-player controls
// changes. The game and its saved replay still use the same 30 Hz packets.
export function threat(s){
 const p=s.p
 if(p.roll||p.dash||p.immune||s.channel||!p.hp)return
 let left=7,source
 if(!(s.taught&1))for(const e of s.foes){
   if(e.hp>0&&e.wind>0&&e.wind<left&&!e.stun&&e.tag!=='bow'&&!e.racer&&!e.twin&&
       enemies[e.tag]&&distance(e,p)<enemies[e.tag][4]+.32){left=e.wind;source=e}
 }
 if(!(s.taught&2))for(const b of s.shots){
   if(b.friendly||b.defused||b.life<2)continue
   for(let i=1;i<left&&i<b.life;i++){
     const x=b.x+i*b.vx,z=b.z+i*b.vz
     if(!walkable(s.m,x,z,0))break
     if((x-p.x)**2+(z-p.z)**2<.66**2){source=b;left=i;break}
   }
 }
 if(source)return {source,left,kind:source.vx!=null?2:1}
}
export function lesson(s,active){
 if(!active||s.players||s.spar||s.silverGoal||s.tide||s.voyage||!s.expedition?.kiln||s.floor!==1||
    !(s.novice||s.brace)||s.tick>1200||s.collector?.active||s.m.twins?.ids.length||s.channel){
    if(s.lesson)s.lesson=null
    return 1
 }
 const q=s.lesson
 if(q){
   const o=q.source
   if(s.p.roll||s.p.immune||s.p.dash||s.tick>=q.at+q.length||
      (q.kind===1?o.hp<=0||!o.wind||o.stun:o.defused||o.friendly||!s.shots.includes(o))){
     s.lesson=null;s.lessonAfter=s.tick+95
     if(s.p.roll){s.practiceRoll=s.tick+30}
     return 1
   }
   return q.rate
 }
 if(s.taught===3||s.tick<s.lessonAfter||s.tick===s.checkedThreat)return 1
 s.checkedThreat=s.tick
 const a=threat(s)
 if(!a||a.left<3)return 1
 s.taught=(s.taught||0)|a.kind
 s.lesson={...a,at:s.tick,length:a.left,rate:a.left/43}
 return s.lesson.rate
}
export function showLesson(ctx,s,stage,zoom,w,h,pad,touch,plate,label,meter){
 const q=s.lesson,t=1-(s.tick-q.at)/q.length
 const action=touch?'点翻滚':pad?'按 B 翻滚':'按空格翻滚'
 const [x,y]=stage.projectActor(s.p,1.16)
 const cx=x/zoom,cy=y/zoom
 const [u,v]=stage.project(q.source.x,q.kind===2?1.22:.24,q.source.z)
 const a=Math.atan2(v/zoom-cy,u/zoom-cx)
 const b=w<440||h<500?98:124
 const py=Math.max(75,cy-Math.min(h*.191,112))
 ctx.save()
 ctx.lineCap='round'
 ctx.beginPath();ctx.arc(cx,cy,47,a-.55,a+.55)
 ctx.strokeStyle='#401429';ctx.lineWidth=9;ctx.stroke()
 ctx.strokeStyle='#ffae50';ctx.lineWidth=5;ctx.stroke()
 ctx.translate(cx,cy);ctx.rotate(a)
 ctx.beginPath();ctx.moveTo(53,-7);ctx.lineTo(44,0);ctx.lineTo(53,7)
 ctx.strokeStyle='#fff2cb';ctx.lineWidth=3;ctx.stroke()
 ctx.restore()
 plate(w/2-b,py-23,2*b,48,'#28121ff5','#ffb357')
 label((q.kind===2?'箭要到了':'即将挨打')+' · '+action,w/2,py-4,'#fff1cc',b===98?13:16,'center')
 meter(w/2-b+14,py+12,2*b-28,4,t,'#ffaf43')
}
