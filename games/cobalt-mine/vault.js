import {beginCadence} from './cadence.js'
import {beginOaths,leaveOath,oathResult} from './oaths.js'
import {distance} from './map.js'
import {weapons,redStart,validWeapon,weaponInput} from './weapons.js'
const tell=(s,value,o=s.p)=>s.events.push({kind:'encounter',value,x:o.x,z:o.z})
export function beginArms(s){
 const {arsenal,weapon,target}=s.expedition
 if(!arsenal)return // old in-flight tickets, training films and pre-vault saves
 if(!Array.isArray(arsenal)||arsenal.some(id=>!validWeapon(id))||!arsenal.includes(weapon))throw Error('武器清单无效')
 s.armory=arsenal.slice();s.weaponFinds=[];s.p.weapon=weapon
 s.weaponState={cool:0,zones:[],floor:s.floor}
 beginCadence(s)
 if(s.expedition.oathVersion===1)beginOaths(s)
 if(target!=null&&(!validWeapon(target)||weapons[target].grade!==3||s.armory.includes(target)))throw Error('神器目标无效')
}
export function swap(s,k){
 const id=k-weaponInput(0)
 if(!s.armory?.includes(id))throw Error('武器未持有')
 const p=s.p
 if(p.weapon===id)return
 if(s.spar)s.spar.mixed=true
 if(s.oathState)leaveOath(s)
 p.weapon=id;p.parry=p.glide=p.combo=p.comboWindow=p.swing=p.shoot=0
 p.blade=Math.max(p.blade,5);p.bolt=Math.max(p.bolt,5)
 const v=s.weaponState
 if(v.echoMarks)v.echoMarks.length=0
 v.riposte=v.focus=v.offer=v.fire=v.next=v.blood=0
 tell(s,'换装 · '+weapons[id].name)
}
export function give(s,id){
 if(s.armory.includes(id))return
 s.armory.push(id);s.weaponFinds.push(id)
 s.events.push({kind:'weapon',value:id,x:s.p.x,z:s.p.z})
}
const steps=[
 '走进霜环并翻滚碎冰','站在灯心内，躲开血潮','让雷电劈中金色导体','熔火消退时踏进火盆',
 '按顺序拾取三片羽毛','坚守金环，翻滚避雷','穿过魂痕时挥斩或射击','跑向风眼，保持移动'
]
function mark(rite){
 const {i,kind,room:o}=rite
 const d=kind===1||kind===5?0:kind===7?5:4
 const a=kind===7?Math.PI*i:2.094395*i+.31*kind
 rite.goal={x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d,r:kind===1||kind===5?3.25:1.56}
 rite.age=0;rite.danger=null
}
function startRite(s,id){
 const o=s.m.rooms[s.m.boss]
 const r=s.rite={id,room:{x:o.x,z:o.z},kind:id-redStart,i:0,age:0,hint:steps[id-redStart]}
 mark(r)
 tell(s,'终局誓约 · '+r.hint)
}
export function gainArms(s,source,rank){
 if(!s.armory||s.spar||s.voyage||s.tide)return
 const base=8+3*(s.floor-1)
 if(source==='chest'){
   give(s,base)
   if(s.expedition.dispatch){
     s.m.searched=true
     if(s.m.eliteDown)give(s,base+1)
   }
   if(rank===2){
     give(s,base+2)
     if(s.floor===5&&!s.rite&&s.artifact==null&&s.expedition.target!=null)startRite(s,s.expedition.target)
   }
 }else if(rank===1){
   if(s.expedition.dispatch){
     s.m.eliteDown=true
     if(!s.m.searched){
       if(!s.armory.includes(base+1))tell(s,'精英留下钥匙 · 搜本层任意箱取'+weapons[base+1].name)
       return
     }
   }
   give(s,base+1)
 }
 else if(rank===2){
   if(s.kills[2]>=2)give(s,23)
   if(s.floor===5&&s.expedition.target!=null)tell(s,'搜首领秘藏 · 开启神器誓约')
 }
}
export function stepRite(s,hurt){
 const r=s.rite
 if(!r||s.floor!==5||s.p.hp<=0)return
 const p=s.p,d=distance(p,r.goal)
 if(distance(p,r.room)>12){r.danger=null;r.age=0;return}
 const inside=d<r.goal.r
 const {kind:k}=r
 const time=++r.age
 let next=false
 if(k===0)next=inside&&p.roll
 if(k===4)next=inside
 if(k===6)next=inside&&!!(p.swing||p.shoot)
 if(k===7)next=inside&&p.walk
 // Blood tide and the oath of the watch use a shared beat, but the
 // watch must be in the lit circle at impact while the tide is mobile.
 if(k===1||k===2||k===5){
   if(!r.danger&&time>15&&(inside||k===2)){
     r.danger={x:p.x,z:p.z,delay:28,at:s.tick+28,r:k===5?2.1:1.35}
   }
   const a=r.danger
   if(a&&a.at<=s.tick){
     s.events.push({kind:'slam',x:a.x,z:a.z,value:a.r})
     const caught=distance(p,a)<a.r
     if(caught)hurt(s,16,p,null,{...a,reason:k===1?'誓约血潮':'誓约落雷',tip:r.hint})
     next=k===2?distance(a,r.goal)<r.goal.r:inside&&(k===1?!caught||p.roll:!!(p.roll||p.immune&&p.flash===0))
     if(!next){r.danger=null;r.age=0}
   }
 }
 if(k===3){
   if(time===1)r.danger={...r.goal,delay:39,at:s.tick+38}
   if(time===39){
     if(inside)hurt(s,20,p,null,{...r.goal,reason:'誓约熔火',tip:r.hint})
     r.danger=null
   }
   next=time>39&&inside
 }
 if(!next||!p.hp)return
 s.events.push({kind:'element',x:r.goal.x,z:r.goal.z,value:r.goal.r,weapon:r.id,element:weapons[r.id].element})
 if(++r.i<3){mark(r);return}
 s.artifact=r.id;s.rite=null
 tell(s,'已取得未鉴定神器 · 守住蓝门')
 s.events.push({kind:'weapon',value:s.artifact,x:p.x,z:p.z})
}
export function weaponLoot(s){
 return s.armory?{...oathResult(s),weaponFinds:s.weaponFinds.slice(),artifact:s.artifact??null,weapon:s.p.weapon}:{}
}
