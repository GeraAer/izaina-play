import {ailmentsAt} from './reactions.js'
import {cadenceSwap,cadenceCounter,cadenceContact,checkCadence} from './cadence.js'
import {elementReaction} from './weapon-combat.js'
import {beginRevenant,soulResult,stepRevenant,soulDamage,soulFell} from './revenant.js'
import {enterCity,tideStep} from './tide.js'
import {stepWhale,whaleDamage} from './leviathan.js'
import {boarding,sail,voyageStep} from './voyage.js'
import {beginVest,moveVest,vestChest,vestDodge,vestIncoming,vestWound,vestDose,vestStrike,vestContact,vestBurst,vestCatch} from './vest.js'
import {beginPack,gearDrop,isGearInput,changeGear,packResult,packEvent,packStrike,packContact} from './satchel.js'
import {beginSeaArts,stepSeaArts,artResult} from './sea-arts.js'
import {stepStarboss,starMultiplier,clampStar} from './starboss.js'
import {beginTwins,stepTwins,twinTargetable,twinDamage,twinFell} from './twins.js'
import {stepShield,shieldHit} from './intercept.js'
import {stepCatalyst} from './catalysts.js'
import {beginCollector,stepCollector,collectorCadence} from './collector.js'
import {ensureTrials,stepTrials} from './forge-trials.js'
import {stepLock} from './locks.js'
import {stepNight} from './nightshift.js'
import {stepSkyrail,rideSkyrail} from './skyrail.js'
import {stepCaravan} from './caravan.js'
import {slowAtGate,wound,incoming,crownLimit,stepCrown} from './dispatch.js'
import {ensureWorkshops,stepWorkshops} from './workshops.js'
import {beginBuddy,stepBuddy,protect} from './buddies.js'
import {weapons,isWeaponInput} from './weapons.js'
import {give,beginArms,gainArms,swap,stepRite,weaponLoot} from './vault.js'
import {disciplineBit,disciplines,earnDiscipline} from './discipline.js'
import {castDiscipline,primeReturn,executeReturn,moveWeapon,primary,secondary,adjustStrike,onContact,finisher,tickWeapon,riposte,reaches} from './weapon-combat.js'
import {beginShift} from './shifts.js'
import {makeMap,rng,distance,roomAt,walkable,toward,modes,route} from './map.js'
import {createEncounters,stepEncounters} from './encounters.js'
import {equipRelic,hasRelic,isRelicInput,recoveredPages,relics} from './relics.js'
import {cutFactor,stepCut} from './duels.js'
import {stepKiln} from './kiln.js'
import {stepRacer,racerDamage,racerFell} from './racer.js'
import {stepRelics} from './relic-combat.js'
import {beginFloors,stepFloors,floorCleared} from './floors.js'
import {beginPacks,stepPacks} from './packs.js'
import {guardStep,enemyVolley} from './bestiary.js'
import {remember,evoke} from './keepsakes.js'
import {stepWarden,poolGuard} from './wardens.js'
import {stepMineWarden,sealMineWarden} from './warden-fight.js'
import {discover} from './estate.js'
import {beginHunt,stepHunt,huntResult} from './hunts.js'
import {equipForge,rollStart,afterMove,counterRoll,damageTaken,afterHurt,drinkPotion,gather,
        prepareVolley,finishSlash,echoNova,forgeStrike,releaseArcs,forgeKill,stepForge} from './forge-combat.js'
export const HZ=30,CHANNEL=90
export const kits={
 standard:{name:'标准',cost:0,hp:0,med:0,arrows:0,melee:0,bow:0},
 vanguard:{name:'重甲',cost:80,hp:24,med:1,arrows:0,melee:15,bow:0},
 ranger:{name:'游侠',cost:65,hp:0,med:0,arrows:20,melee:0,bow:35}
}
export const lootNames=['铁屑','苔银矿','钴芒颗粒','紫晶髓','熔火钻头','矿王指环','赤曜神印']
export const prices=[8,16,36,75,144,250,550]
export const colors=['#d5deec','#9eee78','#60d7ff','#d99aff','#ff9858','#ffcf58','#ff5656']
export const enemies={guard:['钻芒卫兵',52,2.2,9,1.85,16],bow:['凿岩射手',38,1.8,8,9,22],elite:['癫狂矿工',152,2.32,18,3.1,24],boss:['米索斯',560,1.96,26,4.6,32]}
function miner(a,level,kit,slot=0){
  const cfg=kits[kit],hp=100+level*8+cfg.hp
  return {slot,level,kit,x:a.x,z:a.z+1.5,hp,max:hp,angle:1.9,moveAngle:1.9,roll:0,dash:0,med:3+cfg.med,heal:0,blade:0,bolt:0,arrows:16+cfg.arrows,walk:0,step:0,flash:0,immune:0,charge:0,swing:0,shoot:0,drink:0,nova:0,combo:0,comboWindow:0,rescue:0}
}
function buildFloor(seed,tier,mode){
  const m=makeMap(seed)
  const foes=m.spawns.map((e,id)=>{let max=Math.round(enemies[e.tag][1]*(1+(tier-1)*.43));return {...e,id,max,hp:max,angle:.8,cool:0,walk:0,wind:0,stun:0,flash:0,step:0,series:0}})
  return {m,foes,encounters:createEncounters(m,mode,HZ)}
}
export function create(seed,tier=1,mode='rush',level=0,kit='standard',expedition=null){
  const {m,foes,encounters}=buildFloor(seed,tier,mode),a=m.rooms[m.start]
  a.seen=true
  const s={m,mode,tier,level,foes,rand:rng(seed^98231),tick:0,shots:[],events:[],wave:0,channel:0,done:'',bag:Array(7).fill(0),kills:[0,0,0],opened:0,
    p:miner(a,level,kit),kit,encounters,relics:[]}
  if(expedition&&typeof expedition==='object'){
    equipForge(s,expedition)
    beginPack(s)
    if(s.expedition.seaVersion===1)beginSeaArts(s)
    if(s.expedition.vest!==undefined)beginVest(s)
    if(s.expedition.tide===1){
      enterCity(s);beginArms(s);beginBuddy(s)
      return s
    }
    if(s.expedition.voyage===1){
      boarding(s,0);beginArms(s);beginBuddy(s)
      return s
    }
    beginFloors(s,buildFloor)
    beginShift(s)
    // One marked guard teaches directional defence, before the mine's
    // veterans. Don't overwrite a special shift, pursuit or recovery.
    if(tier===1&&s.expedition.sentry===1&&!s.expedition.shift&&!s.expedition.revenant&&!s.expedition.warrant){
      const pupil=s.foes.find(o=>o.room===m.start&&o.tag==='guard'&&!o.variant&&o.x<a.x)
      if(pupil){pupil.deputy=true;pupil.hp=pupil.max=82}
    }
    beginArms(s)
    if(s.expedition.quarry===1&&tier===2&&s.expedition.apprentice)s.brace=900
    beginBuddy(s)
    ensureWorkshops(s)
    if(s.expedition.foundry===1)ensureTrials(s)
    if(s.expedition.twins===1)beginTwins(s)
    if(s.expedition.revenantVersion===1)beginRevenant(s)
    if(s.expedition.village===1)beginPacks(s)
    beginHunt(s,expedition.contract)
    if(s.expedition.pursuit===1)beginCollector(s)
  }
  return s
}
export function createDuo(seed,levels=[0,0]){
  const s=create(seed,1,'rush',levels[0])
  const other=miner(s.m.rooms[s.m.start],levels[1],'standard',1)
  s.players=[s.p,other]
  s.p.x-=1.05;other.x+=1.05
  s.encounters=s.relics=null
  for(const e of s.foes)e.hp=e.max=Math.round(e.max*1.55)
  return s
}
const send=(s,kind,o,value=0)=>s.events.push({kind,x:o.x,z:o.z,value,id:o.id,tag:o.tag,owner:s.p.slot})
export const value=s=>s.bag.reduce((n,count,i)=>n+count*prices[i],0)
export function summary(s){
 // Local story runs have no expedition settlement, even on the winning tick.
 if(s.prologue)return {success:false,score:0,coins:0,bag:Array(7).fill(0),kills:[0,0,0],opened:0,seconds:Math.ceil(s.tick/HZ),tier:1,mode:s.mode}
 const success=s.done==='win', [a,b,c]=s.kills
 const pages=recoveredPages(s)
 const extra=s.expedition?{floor:s.floor||1,bestFloor:s.bestFloor||s.floor||1,finds:s.finds||[],
                           style:s.expedition.style,fallen:s.done==='dead',crowns:s.crowns||0,sightings:s.sightings||0,...huntResult(s),...(s.kilnResult?{kiln:{...s.kilnResult}}:{}),...(s.skyrailResult?{skyrail:{...s.skyrailResult}}:{}),...(s.racerResult?{racer:{...s.racerResult}}:{}),...(s.tide?{tide:{mask:s.tide.mask,count:s.tide.count,won:!!s.tide.won}}:{}),...(s.twinsWon?{twinsWon:true}:{}),...(s.voyage?{voyage:{cleared:s.voyage.cleared,boons:s.voyage.boons.slice()}}:{}),...(s.catalystState?{heart:s.catalystState.id}:{}),...(s.collector?.rank?{pursuit:{slain:!!s.collector.dead,rank:s.collector.rank}}:{}),...(s.night?.complete?{lamplighter:true}:{}),...(s.expedition.dispatch?{dispatch:s.dispatchResult||"none"}:{}),...weaponLoot(s),...packResult(s),...artResult(s),...soulResult(s),...(s.masterFinds?{masterFinds:s.masterFinds}:{}),...(s.flashes?{flashes:s.flashes}:{}),...(s.rescued?{rescued:s.rescued}:{})}:{}
 return {success,score:success?(100+a*20+b*90+c*500+value(s))*s.tier:0,coins:success?value(s):0,bag:s.bag,kills:s.kills,opened:s.opened,seconds:Math.ceil(s.tick/HZ),tier:s.tier,mode:s.mode,...(pages?{pages}:{}),...extra}
}
const aim=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z)
function advance(s,u,ang,speed){
 let x=u.x+Math.sin(ang)*speed,z=u.z+Math.cos(ang)*speed
 if(walkable(s.m,x,u.z))u.x=x
 if(walkable(s.m,u.x,z))u.z=z
}
function hurt(s,n,p=s.p,attacker=null,spot=null){
 if(p.hp<=0)return
 if(p.roll){
   if(s.pack)packEvent(s,'dodge')
   if(s.forge){primeReturn(s);counterRoll(s,hit)}
   if(s.vest?.id===2||s.vest?.id===3&&s.vest.cracks)vestDodge(s)
   return
 }
 if(p.immune)return
 if(p.parry&&riposte(s,attacker,hit))return
 if(attacker?.damageMult)n*=attacker.damageMult
 if(attacker?.weakUntil>=s.tick)n*=1-.12*attacker.frost
 if(s.vest?.id===3)n=vestIncoming(s,n)
 const raw=n*(1+(s.tier-1)*.25)*(s.floor===1&&s.tick<=s.brace?.8:s.novice&&s.floor===1?.68:1),loss=s.forge?damageTaken(s,raw,attacker):Math.ceil(raw)
 p.hp=Math.max(0,p.hp-loss)
 p.immune=13
 if(loss){
   if(s.pack)packEvent(s,'ouch')
   p.flash=6;send(s,'ouch',p,loss)
   s.events.at(-1).owner=p.slot
   if(s.expedition?.dispatch)wound(s,p,loss,attacker,spot)
 }
 if(!p.hp&&hasRelic(s,6)&&!p.saved){
   p.saved=true;p.hp=50;p.immune=45
   send(s,'encounter',p,'护心甲破碎 · 生命恢复至 50')
 }
 if(!p.hp&&s.buddy)protect(s)
 if(loss&&p.hp&&s.vest?.id===5)vestWound(s)
 if(s.forge&&p.hp)afterHurt(s,hit)
 if(s.players&&p.hp===0){
   p.flash=p.roll=p.swing=p.nova=p.drink=p.shoot=0;p.walk=false
   send(s,'down',p)
 }
}
// A deliberate release, independent of the weapon's repeating cadence.
// Only a fresh release while facing the impact works. No stored block on
// swaps, menus, displacements, room transitions or area attacks.
function braceInput(s,k){
 const p=s.p,f=(k>>>17)&63
 if(p.roll||f&6||s.channel||p.hp<=0){
   p.grip=0;p.guardEnd=0;return
 }
 if(f&1){
   p.grip=Math.min(8,(p.grip||0)+1)
 }else{
   if(p.grip===8&&!f&&!(p.guardReady>s.tick)){
     p.guardEnd=s.tick+5;p.guardReady=s.tick+22
     p.guardAngle=p.angle;p.guardFloor=s.floor
   }
   p.grip=0
 }
}
function awardDeflect(s,angle,arrow){
 const p=s.p
 p.guardEnd=0;p.immune=Math.max(p.immune,9)
 p.charge=Math.min(100,p.charge+26)
 p.batted=s.tick+23
 cadenceCounter(s)
 if(s.pack)packEvent(s,'deflect')
 s.events.push({kind:'deflect',x:p.x,z:p.z,weapon:p.weapon,arrow:!!arrow,...(s.seaArts?{angle}:{})})
 s.events.push({kind:'element',x:p.x,z:p.z,weapon:p.weapon,element:'steel',value:2.05})
}
function deflect(s,source,arrow){
 const p=s.p
 if(!(p.guardEnd>s.tick)||p.guardFloor!==s.floor||p.roll||p.hp<=0)return false
 const angle=arrow?arrow.a+Math.PI:aim(p,source)
 if(Math.cos(angle-p.guardAngle)<.29)return false
 awardDeflect(s,angle,arrow)
 if(arrow){
   arrow.friendly=true;arrow.empowered=true;arrow.side=true;arrow.life=29
   arrow.a=angle;arrow.owner=0;arrow.vx=Math.sin(angle)*.6;arrow.vz=Math.cos(angle)*.6
   arrow.damage=Math.max(39,arrow.damage*3);arrow.machine=true
   delete arrow.sap
 }else{
   if(source.tag!=='boss')source.stun=31
   hit(s,source,44,'counter',true,angle)
 }
 return true
}
function prize(s,pos,min=0,royal=false){
 const w=[100,75,30,15,6,3,royal?.5:0]
 let draw=s.rand()*w.reduce((a,b)=>a+b)
 let i=w.findIndex(v=>(draw-=v)<0)
 i=Math.max(min,i)
 const n=i<=2?1+Math.floor(s.rand()*s.tier*1.45):1
 s.bag[i]+=n;send(s,'loot',pos,[i,n])
}
function hit(s,e,n,source,empowered=false,angle=s.p.angle,projectile=null){
 if(e.hp<=0||e.ward||e.twin&&!twinTargetable(s,e,source))return
 if(source==='cadence'&&e===s.collector){
   collectorCadence(s,n,angle,projectile)
   if(e.dead&&s.armory)give(s,37)
   return
 }
 const p=s.p,direct=source==='slash'||source==='bolt'||source==='burst'
 if(e.intercept?.left&&shieldHit(s,e,source,angle))return
 if(e.mirror&&direct){
   e.mirror=false
   if(source==='bolt'){
     shot(s,e,angle+Math.PI,false,7)
     send(s,'encounter',e,'镜甲反射 · 护甲已碎')
     return
   }
 }
 const roll=direct?s.rand():1
 const w=source==='slash'?weapons[p.weapon]:source==='bolt'?weapons[projectile?.weapon]:null
 const weapon=w&&w.id!==0?w:null
 const previous=weapon?ailmentsAt(e,s.tick):null
 const strike=s.forge&&direct?forgeStrike(s,e,n,source,roll,projectile,value):null
 if(weapon)adjustStrike(s,weapon,e,strike,roll)
 if(s.pack&&strike)packStrike(s,e,strike,source,projectile)
 if(s.vest&&strike)vestStrike(s,strike,source)
 const critical=strike?.critical??(roll<.14)
 const guard=e.warden?.open?-1:e.warden?.pool?poolGuard(e):0
 const power=1+p.level*.12+(s.threat?.attackBonus||0)/100
 let amount=source==='judgement'?n:Math.round((strike?.damage??n)*power*(critical?1.7+(weapon?.perks?.burst||0)/100:1)*(guard>0?.28:guard<0?1.25:1))
 if(e.whale){
   if(!s.tide.live)return
   amount=whaleDamage(s,e,amount,source)
   if(!amount)return
 }
 if(e.twin)amount=twinDamage(s,e,amount,source)
 if(e.star){amount=clampStar(s,e,Math.max(1,Math.round(amount*starMultiplier(s,e,source,angle))));if(!amount)return}
 if(e.tag==='boss'&&s.floor===5&&s.expedition?.dispatch){
   if(e.rupture>s.tick)amount=Math.round(amount*1.5)
   amount=crownLimit(s,e,amount)
   if(!amount)return
 }
 if(e.racer){amount=racerDamage(s,e,amount,source);if(!amount)return}
 if(e.revenant){amount=soulDamage(s,e,amount);if(!amount)return}
 if((e.deputy||s.tier>1&&s.expedition?.countercut===1)&&(direct||source==='counter'||source==='cadence')&&(e.returnCut||e.hp>amount)){
   amount=Math.max(1,Math.round(amount*cutFactor(s,e,source,source==='cadence'?projectile.weapon:w?.id)))
 }
 // A normal hit returns ten points. Light troops go down in one swing
 // and arrive in groups, so let equipment bonuses stack over a lower base.
 let energy=strike?.energy??(direct?10:source==='arc'&&s.forge?.mod.capacitor?4:0)
 if(e.swarm&&direct)energy=Math.max(0,energy-4)
 e.hp-=amount;e.flash=5;p.charge=Math.min(100,p.charge+energy)
 if(strike?.empowered)empowered=true
 send(s,'hit',e,amount)
 Object.assign(s.events.at(-1),{source,critical,empowered,angle})
 if(s.expedition?.relicSet===2&&projectile?.side)s.events.at(-1).side=true
 if(weapon)s.events.at(-1).weapon=weapon.id
 if(source==='cadence')Object.assign(s.events.at(-1),{weapon:projectile.weapon,strong:projectile.strong})
 if(s.pack&&amount>0)packContact(s,e,source,projectile)
 if(s.cadence&&amount>0&&(source==='slash'||source==='bolt'))cadenceContact(s,source==='slash'?s.cadence.seq:projectile?.cadence)
 if(e.hp<=0){
   if(e.racer){racerFell(s,e);return}
   if(e.revenant){soulFell(s,e);return}
   let rank=e.tag==='boss'?2:e.tag==='elite'?1:0
   s.kills[rank]++
   send(s,'kill',e,rank)
   if(s.prologue){
     // Keep combat passives and feedback, skip rolls, discoveries and drops.
     forgeKill(s,e,hit)
     if(weapon)onContact(s,weapon,e,amount,strike,hit,shot,source,previous)
     return
   }
   if(e.twin){twinFell(s,e);if(s.twinsWon&&s.armory)give(s,41)}
   if(rank===2){
     if(!s.spar)for(const g of s.m.gates)g.on=true
     s.bag[5]++;send(s,'boss',e)
   }
   const pack=s.threat&&s.m.rooms[e.room]?.pack
   if(pack&&!e.twin)pack.kills++
   // Thin ranks still trigger kill talents, XP and score. Share one normal
   // loot roll across four, without rerolling each soldier's chest reward.
   const drop=!e.swarm||++s.swarmKills%4===0
   if(drop)prize(s,e,rank*2,rank===2)
   if(!e.swarm||s.swarmKills%2===0)p.arrows+=rank+1
   if(s.expedition){
     if(!s.voyage&&!s.tide)remember(s,e)
     if(s.pack){packEvent(s,'kill');if(rank>0)gearDrop(s,rank)}
     if(drop)discover(s,'kill',rank)
     gainArms(s,'kill',rank)
     if(s.expedition.quarry===1&&s.armory){
       const arm=w||weapons[projectile?.weapon??projectile?.originWeapon]||weapons[p.weapon]
       earnDiscipline(s,rank,arm)
       if(rank&&!s.spar){
         const bit=disciplineBit(arm.kind)
         if(!((s.expedition.masters|s.masterFinds)&bit)){
           s.masterFinds=(s.masterFinds||0)|bit
           send(s,'encounter',p,'撤离领悟 · '+disciplines[arm.kind].name)
         }
       }
     }
     forgeKill(s,e,hit)
   }
 }else if(direct&&!e.returnCut?.left&&!e.racer&&!e.revenant&&!e.wind&&!e.twin&&e.tag!=='boss'){
   e.stun=s.forge?Math.max(4,e.stun||0):4;advance(s,e,aim(p,e),.28)
 }
 if(s.vest&&strike&&amount>0)vestContact(s,e,source,projectile)
 if(weapon)onContact(s,weapon,e,amount,strike,hit,shot,source,previous)
 if(strike)releaseArcs(s,e,strike,hit)
 if(w&&e.hp>0&&s.weaponState?.returnAt>=s.tick&&(!projectile||projectile.sent>=s.weaponState.paidRoll))executeReturn(s,e,hit,shot,w)
}
function shot(s,src,a,friendly,damage,empowered=false,side=false){
 const speed=friendly?.64:.29
 if(!friendly&&src.damageMult)damage*=src.damageMult
 const b={x:src.x,z:src.z,vx:Math.sin(a)*speed,vz:Math.cos(a)*speed,a,friendly,damage,owner:src.slot,life:friendly?26:52,empowered,side}
 if(!friendly&&s.expedition?.dispatch)b.origin=incoming(src)
 if(friendly&&s.expedition?.quarry===1&&s.p.weapon===0)b.originWeapon=0
 if(s.forge&&friendly){
   b.travel=0
   if(s.expedition.dispatch||s.vest?.id===6)b.sent=s.tick
   if(!side&&s.forge.pierce)b.struck=[]
 }
 s.shots.push(b)
 return b
}
function restore(s,amount,name){
 const n=Math.min(amount,s.p.max-s.p.hp)
 if(n>0){s.p.hp+=n;send(s,'encounter',s.p,name+' · 生命 +'+n)}
}
export function nearestChest(s){
 return s.m.chests.find(c=>!c.open&&distance(c,s.p)<2.45)
}
const distances=new WeakMap()
function gatePaths(r,m){
 if(!distances.has(r))distances.set(r,new Map(m.gates.map(g=>[g,route(m,r.id,g.room)])))
 return distances.get(r)
}
export function guide(s){
 if(s.prologue)return s.prologue.guide(s)
 const {p,m}=s
 const targets=m.gates.filter(g=>g.on)
 if(!targets.length)targets.push(...m.gates)
 // A gate across a missing bridge may be close on screen and several rooms away.
 // Reuse the shortest graph paths until this miner crosses another threshold.
 if(s.expedition?.quarry===1){
   const r=roomAt(m,p)
   if(r){
     const pinned=s.marker?.m===m&&s.marker.mode===0&&s.marker.o
     if(pinned&&targets.includes(pinned))targets.splice(0,targets.length,pinned)
     const paths=gatePaths(r,m)
     let best=null,d=Infinity
     for(const gate of targets){
       const path=paths.get(gate)
       if(!path?.length)continue
       const point=path.length===1?gate:m.rooms[path[1]]
       const total=distance(p,point)+Math.max(0,path.length-2)*32
       if(total<d){best=gate;d=total}
     }
     if(best)return {target:best,point:toward(m,p,best),d}
   }
 }
 let target=targets.sort((a,b)=>distance(a,p)-distance(b,p))[0]
 return {target,point:toward(m,p,target),d:distance(p,target)}
}
// The optional top two bits reduce walking speed in quarter steps. Zero
// keeps the full-speed 23-bit keyboard format and older recordings intact.
export const validInput=k=>Number.isInteger(k)&&k>=0&&k<0x2000000&&(k<0x800000||!!(k&65536))
export const validSoloInput=k=>validInput(k)||isRelicInput(k)||isWeaponInput(k)||isGearInput(k)
export function input(move,face,flags=0,power=1){
 const enc=v=>Math.round(v*128/Math.PI)&255
 const pace=move==null?0:Math.min(3,Math.max(0,Math.round((1-power)*4)))
 return (move==null?0:65536|enc(move))|(enc(face)<<8)|(flags<<17)|(pace<<23)
}
function playerStep(s,k){
 const {p,m,foes,forge}=s,f=(k>>>17)&63,kit=kits[p.kit]
 for(const key of ['roll','dash','heal','blade','bolt','flash','immune','swing','drink','shoot','nova','comboWindow'])if(p[key])p[key]--
 const dir=(k&255)*Math.PI/128
 p.angle=((k>>>8)&255)*Math.PI/128
 if(f&4&&!p.dash){
   p.roll=8;p.dash=45-(forge?.dashCut||0);p.rollDir=k&65536?dir:p.angle;p.swing=0;p.shoot=0;send(s,'dash',p)
   if(s.pack)packEvent(s,'dash')
   if(hasRelic(s,1))p.prime=true
   if(forge){rollStart(s);evoke(s,'dash')}
 }
 p.walk=!!(k&65536)
 p.pace=1-(k>>>23)*.25
 if(forge?.mod.swift)p.pace*=1.1
 p.moveAngle=dir
 if(s.weaponState)moveWeapon(s,f)
 if(s.vest)moveVest(s)
 if(s.pack)packEvent(s,'step')
 if(s.expedition?.dispatch)slowAtGate(s,p,dir)
 if(p.roll||p.walk){
   advance(s,p,p.roll?p.rollDir:dir,p.roll?.43:.185*p.pace)
   p.step+=.34*(p.roll?1:p.pace)
 }
 roomAt(m,p).seen=true
 if(forge)afterMove(s,hit)
 if(f&8&&p.med&&(p.hp<p.max||forge?.kind==='chemist')&&!p.heal){
   const dose=forge?.mod.satchel?60:48
   p.med--;p.hp=Math.min(p.max,p.hp+(s.vest?vestDose(s,dose):dose));p.heal=135-(forge?.healCut||0);p.drink=16;send(s,'heal',p)
   if(s.pack)packEvent(s,'heal')
   if(forge){drinkPotion(s);evoke(s,'heal')}
 }
 if(f&16){
   let c=nearestChest(s)
   if(c&&(!c.royal||floorCleared(s))){
     c.open=true;s.opened++;p.arrows+=5
     if(hasRelic(s,2))p.charge=Math.min(100,p.charge+35)
     if(s.rand()<.36)p.med++
     prize(s,c,c.royal?4:c.rich?2:1,c.royal);prize(s,c,0,c.royal);send(s,'chest',c)
     if(forge){
       if(s.pack){gearDrop(s,c.royal?2:c.rich?1:0);packEvent(s,'chest')}
       gather(s,c)
       discover(s,'chest',c.royal?2:c.rich?1:0)
       gainArms(s,'chest',c.royal?2:c.rich?1:0)
       if(s.vest?.id===1)vestChest(s)
     }
   }
 }
 const w=s.armory&&p.weapon?weapons[p.weapon]:null
 if(w&&!p.roll&&(f&2)&&!s.weaponState.cool)secondary(s,w,hit,shot)
 if(w?.ranged&&!p.roll&&f&1&&!p.blade)primary(s,w,shot,kit)
 else if(!w?.ranged&&!p.roll&&f&1&&!p.blade&&p.shoot<7){
   p.combo=p.comboWindow?p.combo%3+1:1
   p.comboWindow=forge?.comboWindow||30;p.blade=(p.combo===3?15:11)-(forge?.bladeCut||0);p.swing=10
   const empowered=p.combo===3&&hasRelic(s,0)
   if(w)p.blade=Math.max(4,w.period-(w.perks?.speed||0)-(forge.bladeCut||0)+(p.combo===3?2:0))
   const damage=(w?w.power*[0,1,1.1,1.45][p.combo]:[0,24,28,42][p.combo])*(1+kit.melee/100)*(empowered?1.6:1)
   const reach=forge?forge.reach+(p.combo===3?forge.thirdReach:0):0
   send(s,'slash',p,p.angle)
   if(w)s.events.at(-1).weapon=w.id
   s.events.at(-1).empowered=empowered||p.combo===3&&forge?.kind==='breaker'
   let landed=false
   if(s.cadence)s.cadence.seq++
   for(let e of foes)if(e.hp>0&&(w?reaches(w,p,e,w.reach+reach,s):distance(p,e)<(e.tag==='boss'?3.8:2.95)+reach&&(distance(e,p)<1.3||p.combo===3||Math.cos(aim(p,e)-p.angle)>-.08))){
     hit(s,e,damage,'slash',empowered);landed=true
   }
   if(s.armory)s.swingTrace={level:s.floor,at:s.tick,x:p.x,z:p.z,range:(w?.reach||2.95)+reach,kind:w?.kind||'sword',weapon:p.weapon,angle:p.angle,third:p.combo===3,hit:landed}
   if(landed&&p.combo===3){
     if(hasRelic(s,3))restore(s,6,relics[3].name)
     if(forge){finishSlash(s);evoke(s,'finisher')}
     if(w)finisher(s,w,shot)
   }else if(w?.id===40&&p.combo===3)finisher(s,w,shot)
 }
 if(!w&&!p.roll&&f&2&&!p.bolt&&p.arrows&&p.swing<5){
   const volley=forge?prepareVolley(s):null,empowered=!!(p.prime||volley?.steady)
   const damage=34*(1+kit.bow/100)*(p.prime?2:1)*(volley?.steady?1.5:1)
   if(p.prime)p.prime=false
   const first=s.shots.length
   p.bolt=17-(forge?.boltCut||0);p.shoot=12;p.arrows--;shot(s,p,p.angle,true,damage,empowered)
   if(hasRelic(s,7))for(const d of [-.21,.21])shot(s,p,p.angle+d,true,damage*.4,empowered,true)
   if(volley?.twin)for(const d of [-.12,.12])shot(s,p,p.angle+d,true,damage*.55,empowered,true)
   if(s.cadence){
     const seq=++s.cadence.seq
     for(let i=first;i<s.shots.length;i++)s.shots[i].cadence=seq
   }
   if(forge)evoke(s,'bolt',hit,shot)
   send(s,'bolt',p);s.events.at(-1).empowered=empowered
   if(s.expedition?.quarry===1)castDiscipline(s,weapons[0],hit,shot)
 }
 if(f&32&&p.charge>=100&&!p.roll){
   const empowered=hasRelic(s,5),echo=hasRelic(s,8)
   const radius=5.8+(forge?.mod.radius?1.5:0),base=(empowered?99:66)*(forge?.mod.pulse?1.3:1)
   const damage=s.vest?.id===8?vestBurst(s,base):base
   p.charge=(echo?40:0)+(forge?.mod.reserve?20:0);p.immune=p.saved?Math.max(p.immune,20):20;p.nova=16;send(s,'burst',p)
   s.events.at(-1).empowered=empowered
   if(echo)restore(s,12,relics[8].name)
   if(empowered)s.shots=s.shots.filter(b=>b.friendly||distance(p,b)>=radius)
   for(let e of foes)if(e.hp>0&&distance(p,e)<radius)hit(s,e,damage,'burst',empowered)
   if(forge){echoNova(s,radius,damage);evoke(s,'burst',hit)}
 }
}
// High-value cargo engages two locking pins. Each strike targets where
// the player stood when it was announced. A small sidestep stays in range.
function lockLift(s){
 if(!s.channel){s.lockPin=null;return}
 if(s.channel===2||s.channel===46){
   if(!s.kills[2]&&value(s)<(s.tier===1?500:250))return
   const delay=s.channel===2?35:30
   s.lockPin={x:s.p.x,z:s.p.z,r:.98,delay,at:s.tick+delay}
 }
 const t=s.lockPin
 if(t&&s.tick>=t.at){
   s.lockPin=null
   send(s,'slam',t,t.r)
   if(distance(t,s.p)<t.r)hurt(s,s.channel<46?24:28,s.p,null,{...t,reason:'蓝门锁钉',tip:'守门时横移一步，躲开红圈，留在蓝门内。'})
 }
}
function worldStep(s,players){
 const {m,foes}=s,opts=modes[s.mode]
 for(const e of foes){
   if(e.hp<=0)continue
   if((s.novice||s.brace)&&s.floor===1&&e.room===m.start&&e.hp===e.max&&s.tick<(s.opened?45:162)+(e.x<0?72:0))continue
   if(e.whale){if(s.tide.live)stepWhale(s,e,hurt,shot);continue}
   if(e.racer||e.twin||e.revenant||e.gear)continue
   if(e.star){stepStarboss(s,e,hurt,shot,awardDeflect);continue}
   if(e.returnCut?.left&&stepCut(s,e,deflect,hurt))continue
   if(s.expedition?.intercept===1&&s.tier>=2&&stepShield(s,e,hurt))continue
   if(e.ward&&stepCrown(s,e,hurt)){
     if(e.warden?.village)sealMineWarden(e)
     continue
   }
   if(e.variant){guardStep(s,e,hurt,shot);if(e.hp<=0)continue}
   if(e.tag==='boss'&&s.expedition?.village===1&&s.floor&&!s.prologue&&!s.spar){
     stepMineWarden(s,e,hurt,shot,deflect)
     continue
   }
   if((s.floor>1||s.expedition?.workshops)&&e.tag==='boss'){stepWarden(s,e,hurt,shot);if(e.hp<=0)continue}
   if(e.strike)e.strike--
   if(e.flash)e.flash--
   if(e.cool)e.cool--
   e.walk=false
   if(e.stun){e.stun--;continue}
   // Deterministic tie break by slot, independent of the local camera.
   let p=players[0]
   if(players[1]?.hp>0&&(!p.hp||distance(e,players[1])<distance(e,p)))p=players[1]
   s.p=p
   const d=distance(e,p),boss=e.tag==='boss',bow=e.tag==='bow',enraged=boss&&e.hp<e.max/2
   const [,hp,speed,damage,reach,warn]=enemies[e.tag]
   if(e.wind){
     if(--e.wind===0){
       e.cool=enraged?26:boss?36:43;e.strike=12
       if(bow)enemyVolley(s,e,damage,shot)
       else {
         for(const miner of players)if(distance(e,miner)<reach+.32&&(!miner.guardEnd||!deflect(s,e)))hurt(s,damage,miner,e)
         send(s,'slam',e,reach)
         if(boss&&e.hp>0){
           e.series++
           if(e.pattern==='barrage')for(let i=0;i<12;i++)shot(s,e,i*Math.PI/6+e.angle,false,12)
         }
       }
     }
   }else if(d<12.6||boss&&s.expedition?.workshops&&e.hp<e.max&&d<21){
     e.angle=aim(e,p)
     if((d<reach||boss&&e.series%2&&d<10)&&!e.cool){e.wind=warn;e.pattern=boss&&e.series%2?'barrage':'strike'}
     else if(d>reach*.78){
       const goal=toward(m,e,p)
       advance(s,e,aim(e,goal),speed*(enraged?1.5:e.variant===10&&e.hp<e.max/2?2:1)*(e.coldUntil>s.tick?.6:1)/HZ)
       e.walk=true;e.step+=.24
     }
     for(let o of foes)if(o.id<e.id&&o.hp>0&&distance(o,e)<1.12)advance(s,e,aim(o,e),.036)
   }
 }
 s.shots=s.shots.filter(b=>{
   if(b.defused)return false
   if(b.lantern!=null){
     // The return travels toward the miner, so a sidestep sweeps another
     // line through the pack. Each enemy can be struck once on each leg.
     if(++b.lantern>=15||!walkable(m,b.x+b.vx,b.z+b.vz,0)){
       if(!b.turning){
         b.turning=true;b.struck.length=0;b.life=28;b.damage*=.67
       }
       const p=players[0],d=distance(b,p)
       if(d<.82)return false
       b.a=aim(b,p);b.vx=(p.x-b.x)*.68/d;b.vz=(p.z-b.z)*.68/d
     }
   }
   b.x+=b.vx;b.z+=b.vz
   if(--b.life<1||!walkable(m,b.x,b.z,0))return false
   if(b.friendly){
     if(s.forge)b.travel=(b.travel||0)+.64
     const e=foes.find(e=>e.hp>0&&!b.struck?.includes(e.id)&&distance(e,b)<(e.tag==='boss'?1.4:.85))
     if(e){
       s.p=players[b.owner||0];hit(s,e,b.damage,b.machine?'machine':'bolt',b.empowered,b.a,b)
       if(!b.side&&hasRelic(s,4))s.p.dash=Math.max(0,s.p.dash-18)
       if(b.struck&&b.struck.length<(b.limit??s.forge.pierce)){
         b.struck.push(e.id)
         return true
       }
       return false
     }
   }else for(const p of players)if(p.hp>0&&distance(p,b)<.66){
     if(p.guardEnd&&deflect(s,null,b))return true
     if(s.vest?.id===8&&s.vest.until>s.tick){vestCatch(s,b);return false}
     const prev=p.hp
     hurt(s,b.damage,p,null,b.origin)
     if(b.sap&&p.hp<prev)p.charge=Math.max(0,p.charge-18)
     return false
   }
   return true
 })
 const p=s.p=players[0]
 const mined=s.encounters?.mined
 if(!s.voyage&&!s.tide)stepEncounters(s,hurt)
 if(s.forge&&s.encounters?.mined>mined)gather(s)
 if(!s.voyage&&!s.tide&&!s.spar&&!s.prologue&&s.tick>=(opts.first+s.wave*opts.relight)*HZ){
   s.wave++
   const n=s.wave%2?2:3
   m.gates.forEach((g,i)=>g.on=i<n||floorCleared(s));send(s,'gate',p)
 }
 if(s.players){
   for(const target of players)if(!target.hp){
     const friend=players[1-target.slot]
     target.rescue=friend.hp>0&&distance(target,friend)<2.6?target.rescue+1:0
     if(target.rescue>=2*HZ){
       target.hp=Math.ceil(.4*target.max);target.immune=HZ*2;target.rescue=0
       send(s,'revive',target)
     }
   }
 }
 for(const miner of players)miner.atGate=miner.hp>0&&m.gates.some(g=>g.on&&distance(miner,g)<1.7)
 if(players.every(p=>p.atGate)){
   if(!s.channel&&s.expedition?.dispatch&&p.walk&&!p.roll)p.gateDir=p.moveAngle
   s.channel++
 }
 else {if(s.channel)send(s,'break',p);s.channel=0}
 if(s.expedition)lockLift(s)
 if(s.rite)stepRite(s,hurt)
 if(players.every(p=>!p.hp))s.done='dead'
 else if(s.channel>=CHANNEL)s.done='win'
 else if(s.tick>=opts.seconds*HZ)s.done='time'
}
export function step(s,k=0){
 if(s.done)return
 s.events.length=0;s.tick++
 if(s.prologue)k=s.prologue.control(s,k)
 if(s.cadence)checkCadence(s)
 if(isGearInput(k)){
   changeGear(s,k);k=input(null,s.p.angle);s.p.grip=0
 }
 if(s.p.grip&&(isWeaponInput(k)||isRelicInput(k)))s.p.grip=0
 if(isWeaponInput(k)){
   const previous=s.p.weapon
   swap(s,k);k=input(null,s.p.angle)
   if(s.cadence&&s.p.weapon!==previous)cadenceSwap(s,hit,elementReaction)
 }
 if(isRelicInput(k)){
   equipRelic(s,k)
   send(s,'encounter',s.p,'装备遗物 · '+relics[s.relics.at(-1)].name)
   k=input(null,s.p.angle)
 }
 if(s.voyage&&sail(s,k))k=input(null,s.p.angle)
 if(s.m.skyrail?.riding){
   rideSkyrail(s,k,hurt)
   const a=s.skyrailResult
   if(a&&s.armory){
     if(a.path==='harbor'&&a.saved===3)give(s,50)
     if(a.path==='storm'&&a.seals===3)give(s,51)
   }
   return
 }
 playerStep(s,k)
 if(s.expedition){
   if(s.expedition.deflect===1)braceInput(s,k)
   if(!s.voyage&&!s.tide&&stepFloors(s,k)&&s.expedition.village===1)beginPacks(s)
   if(s.cadence&&s.floor!==s.cadence.floor)checkCadence(s)
   if(!s.voyage&&!s.tide&&s.expedition.dispatch){
     const was=s.dispatchResult
     stepCaravan(s,k,hit,hurt,shot)
     if(s.expedition.switchblade===1&&s.armory&&s.dispatchResult!==was){
       if(s.dispatchResult==='rescue')give(s,52)
       if(s.dispatchResult==='ore')give(s,53)
     }
   }
   if(s.expedition.lantern){stepNight(s,k,hit,hurt,shot);stepLock(s,hurt)}
   if(s.expedition.kiln===1&&s.floor===3){
     const previous=s.kilnResult?.outcome
     stepKiln(s,k,hit,hurt)
     const choice=s.kilnResult?.outcome
     if(s.armory&&previous!==choice){
       if(choice==='rescue')give(s,48)
       if(choice==='cast')give(s,49)
     }
   }
   stepForge(s,hit,shot)
   if(s.expedition.crystal===1)stepCatalyst(s,hit,shot)
   if(s.collector&&!s.collector.dead){
     stepCollector(s,hurt)
     if(s.collector.dead&&s.armory)give(s,37)
   }
   if(s.weaponState)tickWeapon(s,hit,shot)
   if(s.buddy&&s.buddy.id!==1)stepBuddy(s,hit)
   if(s.expedition.workshops)stepWorkshops(s,hit,hurt)
   if(s.expedition.foundry===1&&s.armory){
     const pressed=!!(k&(16<<17))
     stepTrials(s,pressed&&!s.usedBench,hurt,hit,give)
     s.usedBench=pressed
   }
   if(s.expedition.seal===3)evoke(s,'tick',hit)
 }
 if(s.m.twins)stepTwins(s,hurt)
 if(s.m.revenant)stepRevenant(s,k,hurt,give)
 worldStep(s,[s.p])
 if(s.threat)stepPacks(s)
 if(s.prologue)return s.prologue.advance(s,k,hit,hurt,shot)
 if(s.expedition?.skyrail===1)stepSkyrail(s,k)
 if(s.expedition?.racer===1){
   const old=s.racerResult
   stepRacer(s,hurt)
   if(s.racerResult!==old&&s.racerResult?.outcome==='claimed'&&s.armory)give(s,44+s.racerResult.kind)
 }
 if(s.tide)tideStep(s,k,hit,hurt,give)
 if(s.seaArts)stepSeaArts(s,hit,shot)
 if(s.voyage)voyageStep(s,hit,shot,give)
 if(s.buddy?.id===1&&!s.done)stepBuddy(s,hit)
 if(s.expedition?.relicSet===2)stepRelics(s,hit,shot)
 if(s.hunt)stepHunt(s,hurt)
}
export function stepDuo(s,pair){
 if(s.done)return
 const local=s.p
 s.events.length=0;s.tick++
 for(const p of s.players)if(p.hp>0){
   s.p=p;playerStep(s,pair[p.slot]||0)
 }
 worldStep(s,s.players)
 s.p=local
}
export function replay(config,log){
 const s=create(config.seed,config.tier,config.mode,config.level,config.kit,config.expedition)
 let frames=0
 if(!Array.isArray(log)||!log.length||log.length>modes[config.mode].seconds*HZ)throw Error('记录无效')
 for(const pair of log){
   if(!Array.isArray(pair)||pair.length!==2)throw Error('记录无效')
   const [k,n]=pair
   if(!Number.isInteger(n)||!validSoloInput(k)||n<1||(frames+=n)>modes[config.mode].seconds*HZ)throw Error('记录超限')
   for(let i=0;i<n;i++){
     if(s.done)throw Error('记录已结束')
     step(s,k)
   }
 }
 if(!s.done)throw Error('未完成撤离')
 return summary(s)
}
