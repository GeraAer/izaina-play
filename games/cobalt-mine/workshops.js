import {distance,roomAt,walkable} from './map.js'
import {chill,inflict} from './forge-combat.js'

// Copper pressure switches are flush with the floor, outside the four
// through routes. All moving parts are hazards, never collision proxies.
// Phase time belongs to the floor. Going upstairs cannot reset a switch
// or make an attack land without its warning on a return visit.
const machines=[
  null,
  ['截轨锯','把敌人引到铁轨','离开红轨，锯刃向左扫',2],
  ['寒潮泵','吸怪凝霜，吞掉敌弹','水泵蓄力，离开冰环',2],
  ['铸星锤','锁定最近敌人重砸','锤印落定，离开红圈',3],
  ['折光阵','连锁放电，吸收敌弹','避开光束，引怪穿线',3],
  ['追焰炉','引三次炉火炸敌','脚下落火，保持移动',4]
]
export const plateRadius=1.16
export function ensureWorkshops(s){
  const {m,floor}=s
  if(!s.expedition?.workshops||!machines[floor]||s.players||s.spar)return
  if(m.workshops)return m.workshops
  const areas=[m.rooms[m.gates[0].room],m.rooms.find(t=>t.kind==='elite')]
  return m.workshops=areas.filter(Boolean).map(t=>({
    name:machines[floor][0],type:floor,room:t.id,x:t.x+5.33,z:t.z-.32,
    // The carriage sits on the pre-existing pair of copper tram rails.
    rail:{x:t.x+5.33,z:t.z-3},age:-1,cool:0,press:0,latched:false,
    rewarded:false,marks:[],struck:[],drained:0
  }))
}
const note=(s,o,value)=>s.events.push({kind:'encounter',x:o.x,z:o.z,value})
function spark(s,o,weapon,element,value,from){
  s.events.push({kind:'element',x:o.x,z:o.z,weapon,element,value,fromX:from?.x,fromZ:from?.z})
}
function insideRoom(s,w,p){
  const t=s.m.rooms[w.room]
  return Math.abs(t.x-p.x)<10&&Math.abs(t.z-p.z)<10
}
function arm(s,w){
  w.age=0;w.latched=true;w.press=0
  w.struck.length=w.marks.length=w.drained=0
  note(s,w,w.name+' · '+machines[w.type][2])
  spark(s,w,8,'steel',1.05)
  const {rail}=w
  if(w.type===2)w.marks.push({...rail,r:2.95,at:52})
  if(w.type===3||w.type===4){
    // Lock onto positions, never onto a moving hitbox. Luring guards
    // through another target's ray remains possible after the warning.
    const candidates=s.foes.filter(e=>e.hp>0&&insideRoom(s,w,e))
    let from=w.type===3?s.p:rail
    const n=w.type===3?1:3
    for(let i=0;i<n&&candidates.length;i++){
      let best=0
      for(let j=1;j<candidates.length;j++)if(distance(candidates[j],from)<distance(candidates[best],from))best=j
      const [e]=candidates.splice(best,1)
      w.marks.push({x:e.x,z:e.z,r:w.type===3?3.2:.69,at:w.type===3?37:43})
      from=e
    }
    if(!w.marks.length)w.marks.push({...rail,x:rail.x-4,r:w.type===3?3.2:.69,at:w.type===3?37:43})
  }
}
function strike(s,w,e,damage,hit){
  if(e.hp<=0)return
  if(w.type===1){e.mirror=false;inflict(s,e,'bleed',7,3)}
  if(w.type===2)chill(s,e,5)
  if(w.type===5)inflict(s,e,'burn',9,4)
  if(e.tag!=='boss'){
    e.wind=0
    e.stun=Math.max(e.stun||0,w.type===3?48:w.type===2?29:13)
  }
  hit(s,e,damage,'workshop',true)
  if(w.rewarded)return
  const i=machines[w.type][3]
  w.rewarded=true
  s.bag[i]++
  s.events.push({kind:'loot',value:[i,1],x:e.x,z:e.z})
  note(s,w,w.name+'命中 · 回收矿芯')
}
function nip(s,w,damage,hurt){
  // A pressure switch never breaks an extraction channel. This also
  // protects a miner stepping onto the lift on the same simulation tick.
  if(s.channel||s.m.gates.some(g=>g.on&&distance(g,s.p)<1.7))return
  if(!s.p.roll&&!s.p.immune)hurt(s,damage,s.p,null,{...w,reason:w.name,tip:machines[w.type][2]+'。'})
}
function absorb(s,w,test){
  for(let j=s.shots.length-1;j>=0;j--){
    const b=s.shots[j]
    if(!b.friendly&&test(b)){
      s.shots.splice(j,1)
      s.p.charge=Math.min(100,s.p.charge+8)
      w.drained++
      spark(s,b,w.type===4?3:2,w.type===4?'storm':'ice',.82)
    }
  }
}
function ray(a,b,p,r){
  const dx=b.x-a.x,dz=b.z-a.z
  const f=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)))
  return (p.x-a.x-dx*f)**2+(p.z-a.z-dz*f)**2<=r*r
}
function wired(w,o){
  let a=w.rail
  for(const b of w.marks){
    if(ray(a,b,o,b.r))return true
    a=b
  }
  return false
}
// Shared with the live mesh. The red warning is the actual swept strip.
export const sawX=(w,age)=>w.rail.x-11.1*Math.max(0,Math.min(1,(age-32)/28))
export const bladeRadius=1.25
function active(s,w,hit,hurt){
  const {p,foes}=s,a=++w.age,o=w.rail
  switch(w.type){
    case 1:{
      if(a>=32&&a<=60){
        const x=sawX(w,a)
        const cuts=t=>Math.abs(t.x-x)<=.69&&Math.abs(t.z-o.z)<=bladeRadius
        for(const e of foes)if(e.hp>0&&cuts(e)&&!w.struck.includes(e.id)){
          w.struck.push(e.id);strike(s,w,e,81,hit)
        }
        if(cuts(p)&&!w.struck.includes(-1)){w.struck.push(-1);nip(s,w,10,hurt)}
        if((a-32)%7===0)spark(s,{x,z:o.z},8,'steel',1.3)
      }
      return a>=66
    }
    case 2:{
      if(a<52){
        absorb(s,w,b=>distance(o,b)<5)
        for(const e of foes)if(e.hp>0&&e.tag!=='boss'){
          const d=distance(o,e)
          if(d<.48||d>8)continue
          const x=e.x+(o.x-e.x)*.197/d,z=e.z+(o.z-e.z)*.197/d
          if(walkable(s.m,x,z,.42)){e.x=x;e.z=z}
        }
      }
      break
    }
    case 4:{
      if(a<=43)absorb(s,w,b=>wired(w,b))
      if(a===43){
        let last=o
        for(const m of w.marks){spark(s,m,3,'storm',1.6,last);last=m}
        for(const e of foes)if(e.hp>0&&wired(w,e)){
          strike(s,w,e,(e.coldUntil>=s.tick?117:71)+Math.min(4,w.drained)*12,hit)
        }
        if(wired(w,p))nip(s,w,14,hurt)
      }
      return a>=50
    }
    case 5:
      if((a===1||a===24||a===47)&&insideRoom(s,w,p)){
        w.marks.push({x:p.x,z:p.z,r:2.42,at:a+31})
      }
      break
  }
  for(const m of w.marks)if(a===m.at){
    const pump=w.type===2,hammer=w.type===3
    if(hammer)s.events.push({kind:'slam',x:m.x,z:m.z,value:m.r-.32})
    else spark(s,m,pump?2:1,pump?'ice':'fire',m.r)
    for(const e of foes)if(e.hp>0&&distance(e,m)<=m.r)strike(s,w,e,pump?49:hammer?164:78,hit)
    if(distance(p,m)<=m.r)nip(s,w,pump?10:hammer?16:13,hurt)
  }
  return a>=(w.type===2?60:w.type===3?48:86)
}
export function stepWorkshops(s,hit,hurt){
  if(s.done||s.p.hp<=0)return
  const list=s.m.workshops||ensureWorkshops(s)
  if(!list)return
  for(const w of list){
    if(w.age>=0){
      if(active(s,w,hit,hurt)){w.cool=240;w.age=-1;w.marks.length=0}
      continue
    }
    if(w.cool)w.cool--
    if(Math.abs(s.p.x-w.x)>plateRadius||Math.abs(s.p.z-w.z)>plateRadius||distance(w,s.p)>plateRadius){
      w.press=0;w.latched=false;continue
    }
    if(w.cool||w.latched||s.p.roll){w.press=0;continue}
    if(++w.press>=6)arm(s,w)
  }
}
export function workshopHint(s){
  const list=s.m.workshops
  if(!list||s.channel||s.done||!s.p.hp)return ''
  const room=roomAt(s.m,s.p)
  for(const w of list)if(w.room===room?.id){
    if(w.age>=0)return w.name+' · '+machines[w.type][2]
    if(distance(w,s.p)>8.5)return ''
    if(w.cool)return distance(w,s.p)<2.25?w.name+' · 冷却 '+Math.ceil(w.cool/30)+' 秒':''
    if(w.latched)return '离开踏板，重新上弦'
    return '踩铜板 · '+machines[w.type][1]
  }
  return ''
}
