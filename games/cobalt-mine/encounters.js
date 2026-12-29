// Optional solo objectives use a separate seed per slot. Their complete
// state is JSON data, with no dependency on the renderer or combat RNG.
import {distance,modes,rng,roomAt,walkable} from './map.js'
import {hasRelic} from './relics.js'

export const MINE_RADIUS=1.71, PULSE_RADIUS=3.08, AID_RADIUS=1.37
const offsets=[[-3.14,4.35],[3.51,-3.45],[-3.18,5.56],[2.19,-4.11],[-2.82,2.46],[.84,4.92],[3.07,2.2],[-1.13,-4.2]]
const aidOffsets=[[-3.84,3.44],[2.87,1.04],[-3.55,-.43],[2.6,4.33],
                  [3.26,-4.61],[-1.86,6.12],[.175,-6.68],[-4.14,6.12]]

export function createEncounters(m,mode,hz=30){
  const rooms=m.rooms.filter(r=>r.id!==m.start&&r.id!==m.boss&&!m.gates.some(g=>g.room===r.id))
  return {
    hz,period:(mode==='mine'?72:38)*hz,end:modes[mode].seconds*hz,
    next:42*hz,sequence:0,rooms:rooms.map(r=>r.id),deck:[],previous:-1,
    vein:null,aid:null,aidUsed:false,mined:0
  }
}

function emit(s,kind,o,value){
  s.events.push({kind,x:o.x,z:o.z,value})
}

function viable(s,x,z){
  return walkable(s.m,x,z,.89)&&s.m.chests.every(c=>Math.hypot(x-c.x,z-c.z)>2.52)
}

// Draw without replacement, favouring unexplored high-risk rooms. The player
// can still take a new route through a cleared map after the first rotation.
function prospect(s,state){
  const m=s.m,rand=rng(m.seed^Math.imul(++state.sequence,0x6507f1d5))
  if(!state.deck.length)state.deck=state.rooms.slice()
  const here=roomAt(m,s.p)?.id
  let best=-Infinity,index=-1
  for(let i=0;i<state.deck.length;i++){
    const r=m.rooms[state.deck[i]]
    const score=rand()+(r.seen?0:r.kind==='elite'?3:2)-(r.id===here?4:0)-(r.id===state.previous?6:0)
    if(score>best){best=score;index=i}
  }
  if(index<0)return
  const room=state.deck.splice(index,1)[0],r=m.rooms[room]
  state.previous=room
  const first=Math.floor(rand()*offsets.length)
  for(let j=0;j<offsets.length;j++){
    const [dx,dz]=offsets[(first+j)%offsets.length],x=r.x+dx,z=r.z+dz
    if(!viable(s,x,z)||state.aid&&Math.hypot(x-state.aid.x,z-state.aid.z)<PULSE_RADIUS+AID_RADIUS)continue
    // Preserve a walkable exit from every angle around the warning ring.
    // The player needs space beyond the hit radius to finish a dodge.
    if(!walkable(m,x,z,PULSE_RADIUS+.95))continue
    const rich=r.kind==='elite',roll=rand()
    const ore=roll<(rich?.26:.09)?4:rich||roll<.58?3:2
    const vein=state.vein={
      room,x,z,ore,count:ore===2?2:1,born:s.tick,expires:state.next,
      progress:0,required:3*state.hz,warning:Math.ceil(state.hz*1.5),
      pulseAt:0,spent:false
    }
    emit(s,'encounter',vein,'矿脉共振 · '+r.title)
    return
  }
}

function emergency(s,state){
  const {p,m,tick}=s
  if(!state.aidUsed&&p.hp*100<=p.max*35&&!s.channel){
    const r=roomAt(m,p)
    if(!r||Math.abs(r.x-p.x)>10||Math.abs(r.z-p.z)>10)return
    let pick=null,best=Infinity
    for(const [dx,dz] of aidOffsets){
      const x=r.x+dx,z=r.z+dz,d=Math.hypot(p.x-x,p.z-z)
      if(d<2.52||d>=best||!viable(s,x,z))continue
      if(state.vein&&Math.hypot(state.vein.x-x,state.vein.z-z)<PULSE_RADIUS+AID_RADIUS)continue
      pick={x,z,room:r.id,born:tick,lands:tick+state.hz,expires:state.end}
      best=d
    }
    if(pick){
      state.aidUsed=true;state.aid=pick
      emit(s,'encounter',pick,'应急补给 · 寻找绿十字')
    }
  }
  const aid=state.aid
  if(aid&&tick>=aid.lands&&distance(p,aid)<=AID_RADIUS){
    p.med++;p.arrows+=6
    emit(s,'encounter',aid,'药剂 +1 · 弩矢 +6')
    state.aid=null
  }
}

export function stepEncounters(s,hurt){
  const state=s.encounters
  if(!state||s.done||s.p.hp<=0||s.tick<42*state.hz)return
  const {p,tick}=s
  if(tick>=state.next){
    state.vein=null
    state.next=Math.min(state.end,tick+state.period)
    // Don't announce a new destination with only a few seconds to extract.
    if(state.end-tick>=20*state.hz)prospect(s,state)
  }
  const v=state.vein
  if(v){
    const d=distance(p,v)
    if(d<=MINE_RADIUS&&!p.roll){
      if(!v.pulseAt)v.pulseAt=tick+v.warning
      v.progress++
    }
    if(v.pulseAt&&!v.spent&&tick>=v.pulseAt){
      v.spent=true
      // CombatFX.slam adds the same 0.32 m margin as melee collisions.
      emit(s,'slam',v,PULSE_RADIUS-.32)
      if(d<=PULSE_RADIUS&&!p.roll&&!p.immune)hurt(s,14,p,null,{...v,reason:'矿脉脉冲',tip:'矿脉爆发前翻滚，或暂时离开金圈。'})
    }
    if(p.hp<=0)return
    if(v.progress>=v.required){
      state.mined++
      if(hasRelic(s,2))p.charge=100
      s.bag[v.ore]+=v.count
      emit(s,'loot',v,[v.ore,v.count])
      state.vein=null
    }
  }
  emergency(s,state)
}

// One local prompt. Global markers and messages are left to the HUD.
export function encounterHint(s){
  const state=s.encounters
  if(!state)return ''
  const {vein:v,aid,hz}=state
  if(v){
    const d=distance(s.p,v),remaining=Math.max(0,Math.ceil((v.expires-s.tick)/hz))
    if(d<=PULSE_RADIUS+.65&&v.pulseAt&&!v.spent){
      const seconds=(Math.ceil((v.pulseAt-s.tick)*10/hz)/10).toFixed(1)
      return '脉冲 '+seconds+' 秒 · 翻滚或出圈'
    }
    if(d<=MINE_RADIUS)return '开采 '+Math.floor(v.progress*100/v.required)+'% · 剩 '+remaining+' 秒'
    if(d<7.5)return '进入金圈开采 · 剩 '+remaining+' 秒'
  }
  if(aid&&distance(s.p,aid)<7.5)return s.tick<aid.lands?'应急补给降落中':'靠近绿十字补给'
  return ''
}
