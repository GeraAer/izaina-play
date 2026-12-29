import {rng} from './map.js'
import {weapons} from './weapons.js'

// Shift 0 is the teaching run and every pre-tower recording. Later
// expeditions alternate real enemy line-ups, supplies and fighting space.
export const shifts=[
 ['下行绞车','金梯通往二层，搜箱可获得第一件遗物。'],
 ['封锁线','射手守桥。补给弩矢 +8，先找掩体。'],
 ['借灯出发','两名花苞卫互相照应。开局震荡充满。'],
 ['逃班者','精英落单。开局获得 20 护盾，翻滚躲重击。'],
 ['荒废驿站','警卫撤走了。先搜箱，再选路。'],
 ['镜甲巡队','镜甲会反射第一箭。先用挥斩破甲。'],
 ['药师的赌局','三名守卫夹击，额外药剂 +2。']
]
export function beginShift(s){
 const shift=s.expedition?.shift
 if(!shift||!shifts[shift])return
 const {m,p,foes,forge}=s,room=m.rooms[m.start]
 const layouts=[
  [],
  [['bow',6,-6],['guard',4,6]],
  [['guard',-4,-7,1],['guard',5,-6,1]],
  [['elite',5,-5]],
  [],
  [['guard',5,-3,7],['bow',-5,-8]],
  [['guard',-5,5],['guard',4,-6],['guard',6,6]]
 ]
 const original=Object.fromEntries(foes.map(e=>[e.tag,e]))
 const next=foes.filter(e=>e.room!==m.start)
 for(const [tag,x,z,variant] of layouts[shift]){
   const at={tag,x:room.x+x,z:room.z+z,room:m.start}
   next.push({...original[tag],...at,variant,mirror:variant===7})
 }
 s.foes=next
 m.spawns=next.map((e,id)=>{e.id=id;return {x:e.x,z:e.z,room:e.room,tag:e.tag}})
 room.title=shifts[shift][0]
 if(shift===1)p.arrows+=8
 if(shift===2)p.charge=100
 if(shift===3)forge.shield=Math.min(36,forge.shield+20)
 if(shift===4){
   m.chests.push({x:room.x+4,z:room.z-5,room:m.start,rich:false,royal:false,open:false})
 }
 if(shift===6)p.med+=2
}
// One of each path, each of the nine records offered once. No calls into
// loot or combat RNG. Changing floors never changes a deferred offer.
function rack(s,slot,lane){
 const n=s.expedition?.shift
 if(!n)return slot*3+lane
 const seed=s.originSeed??s.m.seed
 const offset=lane===0?1+(n%2):((seed>>>(9*lane))+lane*n)%3
 return ((slot+offset)%3)*3+lane
}
// A new item shares its original's lane AND inscription residue. This
// yields nine distinct inscriptions over a run, with no repeated item.
// The tenth bit (ID 9) stays reserved for the original book's last page.
const affinity=[
 ['breaker','reaper'],['ranger','hunter'],['bell','scout'],
 ['breaker','reaper'],['ranger','engineer'],['bell','smith'],
 ['sentinel','chemist'],['ranger','storm'],['bell','chemist'],
 null,['hunter','shadow'],['scout'],['shadow','reaper'],
 ['shadow','engineer'],['sentinel','bell'],['hunter','breaker'],
 ['storm','ranger'],['chemist','smith'],['shadow','sentinel'],
 ['ranger','hunter'],['scout','engineer'],['breaker','engineer'],
 ['shadow','hunter'],['bell','smith'],['sentinel','reaper'],
 ['storm','ranger'],['chemist','bell'],['breaker','sentinel']
]
function draft(s,slot){
 const {p,kit}=s,q=s.relicDeck||{},kind=s.forge?.kind
 const w=weapons[p.weapon],ranged=w?.ranged,canShoot=!p.weapon||ranged
 const preferred=ranged?1:p.weapon?0:kit==='ranger'?1:kit==='vanguard'?0:null
 // Keep the original three introductory choices on the first guided
 // descent with the starter weapon. If the player follows that path,
 // retain its next piece alongside two adaptive alternatives.
 const intro=s.expedition.novice&&!s.expedition.shift&&!s.tide&&!s.voyage&&!p.weapon
 const guide=intro?(slot?s.relics[slot-1]%3:preferred??2):null
 const seed=(s.originSeed??s.m.seed)^Math.imul(slot+1,0x9e3779b1)^Math.imul(s.expedition.shift||0,0x85ebca6b)
 const roll=rng(seed)
 const actions=[q.slashes||0,q.bolts||0,(q.bursts||0)*4]
 const weight=id=>{
   // Avoid offering a trait the equipped weapon cannot currently use.
   if(ranged&&(id===0||id===3)||!canShoot&&[1,4,7,10,16].includes(id))return 0
   let n=4
   if(affinity[id].includes(kind))n+=9
   if(id===11||id===20)n+=Math.min(12,3*(s.opened||0)+4*(s.encounters?.mined||0))
   if([1,4,10,14,18,22,26].includes(id))n+=Math.min(11,(q.dashes||0)*2)
   if([13,19,12].includes(id))n+=Math.min(9,Math.floor((q.meters||0)/6))
   if([17,6,3].includes(id))n+=Math.min(10,(q.drinks||0)*5+(p.hp<p.max*.5?5:0))
   if([0,3,15,21,24].includes(id))n+=Math.min(9,actions[0])
   if([1,4,7,10,16,19].includes(id))n+=Math.min(9,actions[1])
   if([2,5,8,14,23,26].includes(id))n+=Math.min(9,actions[2])
   if(w?.period>=17&&[27,12,15].includes(id))n+=6
   if(w?.period<=10&&[21,25,16].includes(id))n+=6
   if(s.relics?.includes(1)&&[7,4,10].includes(id)||s.relics?.includes(2)&&[5,8,23].includes(id))n+=9
   if(s.relics?.includes(20)&&id===11||s.relics?.includes(11)&&id===20)n+=10
   return n
 }
 let best=-1,pick=0
 const cards=[0,1,2].map(lane=>{
   const base=rack(s,slot,lane)
   if(intro&&(!slot||guide===lane))return base
   const options=[base,base?base+9:27,base+18]
   const weights=options.map(weight)
   let r=roll()*(weights[0]+weights[1]+weights[2])
   const i=weights.findIndex(n=>(r-=n)<0)
   const fit=weights[i]+(preferred===lane?6:0)+(s.relics?.at(-1)%3===lane?4:0)
   if(fit>best){best=fit;pick=lane}
   return options[i]
 })
 return {cards,pick:Number.isInteger(guide)?guide:pick}
}
export function lockRelicOffer(s){
 const slot=s.relics.length
 const deck=s.relicDeck??={}
 const offers=deck.offers??=[]
 offers[slot]??=draft(s,slot)
}
export function relicOffer(s,slot,lane){
 if(s.expedition?.relicSet!==2)return rack(s,slot,lane)
 return (s.relicDeck?.offers?.[slot]??draft(s,slot)).cards[lane]
}
export function preferredRelic(s,slot){
 if(s.expedition?.relicSet===2)return (s.relicDeck?.offers?.[slot]??draft(s,slot)).pick
 return slot?s.relics.at(-1)%3:s.kit==='ranger'?1:s.kit==='vanguard'?0:2
}
export const inscriptions=[
 ['守夜','护盾 +12，最多 36。'],
 ['背囊','装入 10 支弩矢。'],
 ['止血','立即恢复 30 生命。'],
 ['铁骨','生命上限与当前生命 +8。'],
 ['余温','立即恢复 45 能量。'],
 ['备用药','获得一瓶药剂。'],
 ['守门','接下来的 3 秒免伤。'],
 ['回收','带走 2 份钴芒颗粒，须撤离。'],
 ['铭刻','得到一枚装备词条，须撤离。']
]
export function inscription(s,id){
 if(!s.expedition?.shift)return -1
 const seed=(s.originSeed??s.m.seed)>>>0
 return ((id*5+seed%9)+s.expedition.shift*2)%9
}
export function inscribe(s,id){
 const p=s.p
 switch(inscription(s,id)){
 case 0:s.forge.shield=Math.min(36,s.forge.shield+12);break
 case 1:p.arrows+=10;break
 case 2:p.hp=Math.min(p.max,p.hp+30);break
 case 3:p.hp+=8;p.max+=8;break
 case 4:p.charge=Math.min(100,p.charge+45);break
 case 5:p.med++;break
 case 6:p.immune=Math.max(90,p.immune);break
 case 7:s.bag[2]+=2;break
 case 8:s.finds.push(s.expedition.style*4+((s.tick+id)%4));break
 }
}
