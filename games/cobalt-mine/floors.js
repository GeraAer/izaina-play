import {rescue,buddies} from './buddies.js'
import {acrossStair,alongStair,groundHeight,stairHeight,stairRun,stairLanding,distance,roomAt} from './map.js'
import {specialise} from './bestiary.js'
import {createEncounters} from './encounters.js'
import {wardens} from './wardens.js'
import {cutQuarries} from './quarries.js'

// The first mine keeps its seed. Higher levels get independent maps without
// drawing from the combat or treasure stream.
export const FLOORS=[
  {name:'钴灯井底',theme:'cobalt',rim:21,hue:0x52eaff},
  {name:'蕨林泵站',theme:'moss',rim:20,hue:0x68ffaa,cache:'药剂 +1'},
  {name:'琥珀铸廊',theme:'amber',rim:22,hue:0xffbb53,cache:'弩矢 +10'},
  {name:'紫晶悬桥',theme:'cobalt',rim:18.75,hue:0xd197ff,cache:'震荡充能'},
  {name:'赤曜天炉',theme:'magma',rim:19.5,hue:0xff6843,cache:'矿王指环 +1'}
]
const expeditions=new WeakMap()
const seam=stairRun+stairLanding-.88

// Every stair occupies a dead edge of a room. The matching flight on the
// next level faces the opposite way, so walking straight clears the landing.
function staircase(m,shaft,room,dx,dz,dir){
  const t=m.rooms[room]
  const a={shaft,room,x:t.x+dx*6,z:t.z+dz*6,dx,dz,dir,to:m.floor+dir}
  m.stairs.push(a)
  t.stairs??=[]
  t.stairs.push(a)
  if(t.kind==='home'&&dx===-1){
    // Leave the original spawn line clear even for a straight westward
    // controller input that just skirts the right handrail.
    const rock=t.solids.find(o=>o.x===t.x-6.5&&o.z===t.z+2.2)
    if(rock){
      rock.x=t.x-7.34;rock.z=t.z+2.79
      t.hangingGem=rock
    }
  }
  for(const side of [-1,1]){
    const d=(stairRun+stairLanding)/2
    t.solids.push({
      x:a.x+dx*d+dz*2.04*side,z:a.z+dz*d-dx*2.04*side,
      w:dx?d:.13,d:dz?d:.13,rail:true
    })
  }
}

function prepare({m,foes},floor){
  m.floor=floor
  m.stairs=[]
  m.caches=[]
  const last=m.rooms.length-1
  if(floor<FLOORS.length){
    staircase(m,0,m.start,-1,0,1)
    staircase(m,1,0,0,-1,1)
    staircase(m,2,m.boss,0,-1,1)
  }
  if(floor>1){
    staircase(m,0,last,1,0,-1)
    staircase(m,1,m.start,0,1,-1)
    staircase(m,2,last,0,1,-1)
  }else return

  const spec=FLOORS[floor-1]
  for(const r of m.rooms){
    r.theme=spec.theme
    r.rim=spec.rim
    if(r.kind==='home')r.title='换轨站'
    if(r.kind==='boss')r.title=wardens[floor-1][0]
    if(r.kind==='boss'||r.kind==='home')continue
    // Extra cover in the alcove, leaving both bridge axes, chest approaches
    // and the lift clear. Each workshop has a different footprint.
    const wide=floor===3||floor===5
    r.machine={x:r.x+3.27,z:r.z+6.43,w:wide?1.26:.73,d:wide?.7:.96}
    r.solids.push(r.machine)
  }
  // Chamber guards protect the local supplies even when lured out of
  // the room. Every lift room offers one cache, including the first lift.
  for(const g of m.gates){
    m.caches.push({room:g.room,x:g.x-4.6,z:g.z+1.38,spent:false,ready:false})
  }
  const byTag=Object.fromEntries(foes.map(e=>[e.tag,e]))
  function post(room,tag,dx,dz){
    const origin=byTag[tag],r=m.rooms[room]
    const spawn={tag,room,x:r.x+dx,z:r.z+dz}
    m.spawns.push(spawn)
    foes.push({...origin,...spawn,id:foes.length})
  }
  if(floor>=3)for(const g of m.gates)post(g.room,floor===3?'guard':'elite',4.69,-.86)
  if(floor>=4)post(m.boss,'bow',-5,3)
  if(floor===5)post(m.boss,'elite',4.32,3.26)
  for(const e of foes){
    specialise(e,floor)
    const bonus=(floor-1)*(e.tag==='boss'?.09:.13)
    e.hp=e.max=Math.round(e.max*(1+bonus))
  }
}

export function beginFloors(s,buildFloor){
  if(s.players||s.floor)return s
  s.originSeed=s.m.seed
  if(s.expedition?.arsenal)s.m.armoryEra=true
  s.floor=s.bestFloor=1
  s.p.y=s.p.elevation=0
  prepare(s,1)
  if(s.expedition?.quarry===1)cutQuarries(s.m)
  expeditions.set(s,{buildFloor,visited:[],arrived:null})
  return s
}

export function floorCleared(s){
  return s.floor?s.foes.some(e=>e.tag==='boss'&&e.hp<=0):!!s.kills[2]
}

function notify(s,o,value){
  s.events.push({kind:'encounter',x:o.x,z:o.z,value})
}
function award(s,o,i){
  s.bag[i]++
  s.events.push({kind:'loot',x:o.x,z:o.z,value:[i,1]})
}
function collect(s){
  const {m,p,floor}=s
  const opened=s.events.find(e=>e.kind==='chest')
  if(opened){
    const c=m.chests.find(c=>c.x===opened.x&&c.z===opened.z)
    if(c?.royal)s.royalOpened=true
    if(c&&floor>1){
      const grade=[0,1,2,2,3][floor-1]
      award(s,c,c.royal?Math.max(4,floor+1):grade+Number(c.rich))
    }
  }
  if(!m.caches.length)return
  const kills=s.kills[0]+s.kills[1]+s.kills[2]
  if(kills!==m.cacheKills){
    m.cacheKills=kills
    for(const c of m.caches)c.ready=!s.foes.some(e=>e.room===c.room&&e.hp>0)
  }
  for(const c of m.caches){
    if(c.spent||!c.ready||distance(p,c)>1.32)continue
    if(floor===2)p.med++
    if(floor===3)p.arrows+=10
    if(floor===4){
      if(p.charge===100&&(s.rescued==null||(s.expedition.rescued|s.rescued)&8))continue
      p.charge=100
    }
    if(floor===5)award(s,c,5)
    c.spent=true
    notify(s,c,FLOORS[floor-1].name+' · '+FLOORS[floor-1].cache)
    rescue(s,c)
  }
}

function setHeight(s){
  const {p}=s
  p.y=groundHeight(s.m,p.x,p.z)
  p.elevation=(s.floor-1)*stairHeight*2+p.y
}
function change(s,state,a){
  const {visited,buildFloor}=state
  const {m,p,foes,encounters}=s
  const side=acrossStair(a,p.x,p.z)
  visited[s.floor]={m,foes,encounters}
  if(!visited[a.to]){
    const seed=(s.originSeed^Math.imul(a.to-1,0x9e3779b1))>>>0
    const level=buildFloor(seed,s.tier,s.mode)
    if(s.expedition?.arsenal)level.m.armoryEra=true
    prepare(level,a.to)
    if(s.expedition?.quarry===1)cutQuarries(level.m)
    level.encounters??=createEncounters(level.m,s.mode)
    visited[a.to]=level
  }
  const next=visited[a.to]
  s.floor=a.to
  s.bestFloor=Math.max(s.bestFloor,s.floor)
  s.m=next.m
  s.foes=next.foes
  s.encounters=next.encounters
  // Relic progress and the one emergency drop belong to the expedition.
  // The individual ore vein and its countdown belong to this level.
  if(encounters){
    s.encounters.mined=encounters.mined
    s.encounters.aidUsed=encounters.aidUsed
  }
  const at=state.arrived=s.m.stairs.find(t=>t.shaft===a.shaft&&t.to===m.floor)
  p.x=at.x+at.dx*stairRun-at.dz*side
  p.z=at.z+at.dz*stairRun+at.dx*side
  setHeight(s)
  s.m.rooms[at.room].seen=true
  s.channel=0
  p.atGate=false
  s.shots=[]
  const clear=floorCleared(s)
  s.m.gates.forEach((g,i)=>g.on=clear||!!s.wave&&i<(s.wave%2?2:3))
  // Keep rewards and audio in the log, but never emit departing hit effects
  // against a new room's actors with coincidentally matching IDs.
  for(const e of s.events)e.departed=true
  notify(s,p,s.floor+'F · '+FLOORS[s.floor-1].name)
}

export function stepFloors(s,k){
  const state=expeditions.get(s)
  if(!state||s.done||s.p.hp<=0)return false
  collect(s)
  const p=s.p
  setHeight(s)
  if(!p.y)state.arrived=null
  if(!p.roll&&!(k&65536))return false
  const dir=p.roll?p.rollDir:p.moveAngle
  const here=roomAt(s.m,p)
  if(here?.stairs)for(const a of here.stairs){
    if(alongStair(a,p.x,p.z)<seam||Math.abs(acrossStair(a,p.x,p.z))>2)continue
    if(Math.sin(dir)*a.dx+Math.cos(dir)*a.dz<=0)continue
    change(s,state,a)
    return true
  }
  return false
}

export function floorHint(s){
  if(!s.floor||s.done||!s.p.hp||s.channel)return ''
  const {p,m}=s
  for(const a of m.stairs){
    const d=alongStair(a,p.x,p.z)
    const spawn=a.room===m.start&&a.shaft===0&&s.floor===1
    if(Math.abs(acrossStair(a,p.x,p.z))>2.5||d<(spawn?-6.6:-3.6)||d>stairRun+stairLanding)continue
    if(expeditions.get(s)?.arrived===a&&(!p.walk||Math.sin(p.moveAngle)*a.dx+Math.cos(p.moveAngle)*a.dz<0))
      return '沿台阶进入 '+s.floor+'F · '+FLOORS[s.floor-1].name
    const dest=a.to+'F '+FLOORS[a.to-1].name
    if(spawn&&d<-.8)return '向左上走 · 登梯去 '+dest
    return (a.dir>0?'沿金梯上楼':'沿青梯下楼')+' · '+dest
  }
  for(const c of m.caches){
    if(!c.spent&&distance(p,c)<4.2)return c.ready?'靠近补给台 · '+(s.rescued!=null&&!((s.expedition.rescued|s.rescued)&1<<(s.floor-1))?'救出'+buddies[s.floor-1][0]:FLOORS[s.floor-1].cache):'清除本室守卫 · 解锁补给台'
  }
  return ''
}
