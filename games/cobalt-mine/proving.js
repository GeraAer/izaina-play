import {create} from './sim.js'
import {disciplineKinds} from './discipline.js'
import {weapons} from './weapons.js'
import {distance} from './map.js'

// A local combat room outside the raid and reward pipeline. Alive actors
// are reused between rounds, so entering a wave does not recompile shaders.
export function provingGround(weapon,style){
 const s=create(718,1,'rush',0,'standard',{style,quarry:1,masters:4095,dispatch:1,cadence:1,affixes:[0,1,2,3].map(i=>style*4+i),arsenal:weapons.map(w=>w.id),weapon})
 const a=s.m.rooms[s.m.start]
 s.m.chests=[];a.stairs=[];s.m.stairs=[]
 s.encounters=s.hunt=null
 s.relics=[]
 s.p.max=s.p.hp=150;s.p.med=4
 s.spar={wave:0,damage:0,origin:{x:a.x,z:a.z},ready:0,elapsed:0}
 const types=['guard','guard','guard','guard','bow','bow','elite','boss']
 s.foes=types.map((tag,id)=>({...s.foes.find(e=>e.tag===tag),id,room:a.id,hp:0}))
 s.m.spawns=s.foes
 wave(s)
 return s
}
const layouts=[
 [[0,-4,-4],[1,4,-4],[2,-1.5,-5],[3,1.5,-5]],
 [[0,3,4],[1,-3,4],[4,5,-5],[5,-5,-5],[6,0,-6]],
 [[7,0,-4],[4,5,-4],[5,-5,-4]]
]
function wave(s){
 const h=s.spar,c=h.origin
 s.p.x=c.x;s.p.z=c.z+2;s.p.immune=22
 s.shots=[];s.weaponState.zones=[];s.weaponState.arts=[]
 s.weaponState.mastery=Object.fromEntries(disciplineKinds.map(k=>[k,{value:6}]))
 s.p.hp=Math.min(s.p.max,s.p.hp+45)
 for(const [i,dx,dz] of layouts[h.wave++]){
   const e=s.foes[i]
   for(const k of Object.keys(e))if(!['tag','room','id','max'].includes(k))delete e[k]
   Object.assign(e,{x:c.x+dx,z:c.z+dz,hp:e.max,angle:0,walk:0,cool:8,step:0,wind:0,series:0,stun:0,flash:0})
 }
 h.ready=0
 s.events.push({kind:'encounter',value:['','第一轮 · 围猎','第二轮 · 伏击','决战 · 米索斯'][h.wave],...c})
}
export function tickSpar(s){
 const h=s.spar
 for(const e of s.events)if(e.kind==='hit')h.damage+=e.value
 if(s.done)return
 if(distance(s.p,h.origin)>11){s.p.x=h.origin.x;s.p.z=h.origin.z+3}
 if(s.foes.some(e=>e.hp>0))return
 if(h.wave===layouts.length){s.done='win';return}
 if(!h.ready)h.ready=s.tick+40
 if(h.ready<=s.tick)wave(s)
}
