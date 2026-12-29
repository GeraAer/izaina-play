import {distance,roomAt,alongStair} from './map.js'
const speak=(s,value)=>s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value})
export function openLock(s,text){
 const m=s.m
 m.released=true
 if(!m.lock)return
 const a=m.lock
 s.events.push({kind:'element',x:a.x,z:a.z,element:'light',value:2.5,weapon:7})
 s.p.charge=Math.min(100,s.p.charge+25)
 speak(s,text+' · 本层金梯已开放')
 m.lock=null
}
// Each floor has three routes to its next landing. Search for a bypass,
// defeat a keeper, or solve a position check on the way. One solution
// restores all three bridges. Descent and every extraction stay open.
export function stepLock(s,hurt){
 const {floor,m,p}=s
 if(!s.expedition?.lantern||s.tier<2||floor<2||floor>4||s.spar||m.released)return
 if(s.events.some(e=>!e.departed&&e.kind==='chest'))m.liftKeys=(m.liftKeys||0)+1
 if((m.liftKeys||0)>=2||!s.foes.some(e=>e.tag==='boss'&&e.hp>0)||floor===2&&['rescue','ore'].includes(s.dispatchResult)||m.night?.phase==='done'){
   openLock(s,'获得通行印');return
 }
 const room=roomAt(m,p)
 const stair=room?.stairs?.find(a=>a.dir===1)
 if(!stair||distance(stair,p)>10){m.lock=null;return}
 if(!m.lock||m.lock.stair!==stair){
   const sign=floor===3?-1:1
   m.lock={stair,x:stair.x-stair.dx*2+stair.dz*sign*3.3,z:stair.z-stair.dz*2-stair.dx*sign*3.3,r:1.53,age:0,count:0}
   speak(s,'金梯封印 · 本层开两箱也能解开')
 }
 const a=m.lock,d=distance(a,p),inside=d<=a.r
 a.age++
 if(floor===2){
   if(inside&&s.events.some(e=>e.kind==='slash'||e.kind==='burst'||e.kind==='bolt'))openLock(s,'击碎冰印')
 }else if(floor===3){
   if(!a.flare&&inside)a.flare={x:p.x,z:p.z,r:2.24,at:s.tick+36,delay:36}
   const f=a.flare
   if(f&&f.at<=s.tick){
     s.events.push({kind:'slam',x:f.x,z:f.z,value:f.r-.32})
     if(distance(p,f)<=f.r&&!p.roll&&!p.immune)hurt(s,16,p,null,{...f,reason:'炉梯陨火',tip:'火印亮起后离开落点。'})
     openLock(s,'陨火碎印')
   }
 }else if(inside&&p.roll){
   if(a.count===0){
     a.count++;p.dash=0
     a.x-=stair.dz*6.6;a.z+=stair.dx*6.6
     speak(s,'翻滚恢复 · 接上另一枚霜印')
   }else openLock(s,'两枚霜印已碎')
 }
}
export function lockHint(s,pad,touch){
 const a=s.m.lock
 if(!a||s.channel||s.done||distance(s.p,a.stair)>8.9)return ''
 const roll=touch?'翻滚':pad?'按 B':'按空格'
 return s.floor===2?'开金梯 · 进入蓝圈用主攻':s.floor===3?(a.flare?'火印锁定 · 快走出红圈':'开金梯 · 踏进橙圈引火'):'霜印 '+a.count+'/2 · '+roll+' 滚入蓝圈'
}
