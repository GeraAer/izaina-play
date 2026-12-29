import {distance,walkable} from './map.js'
import {styles,affixes,bloodBonus} from './forge.js'
import {checkEnchant} from './enchant.js'

// Combat uses the same fixed clock and hit/kill path as the base game.
// Absolute expiry times prevent effects on a stored floor from leaking into
// the next one. No callbacks or enemy references are saved on the player.
const SECOND=30
const addEnergy=(p,n)=>{p.charge=Math.min(100,p.charge+n)}
const heal=(p,n)=>{if(p.hp>0)p.hp=Math.min(p.max,p.hp+n)}
const protect=(f,n)=>{f.shield=Math.min(36,f.shield+n)}
const announce=(s,kind,at,value=0)=>s.events.push({kind,x:at.x,z:at.z,value,proc:true,empowered:true,owner:s.p.slot})
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const effect=(s,at,element,value)=>s.events.push({kind:'element',proc:true,x:at.x,z:at.z,element,value})
function activate(s,at,element,radius){
 s.forge.enchantUses++
 effect(s,at,element,radius)
}
function coolSkill(s,n){
 if(s.weaponState)s.weaponState.cool=Math.max(0,s.weaponState.cool-n)
 if(!s.p.weapon)s.p.bolt=Math.max(0,s.p.bolt-n)
}

export function equipForge(s,config){
 const {style=0,affixes:ids=[]}=config
 if(Array.isArray(config)||!Number.isInteger(style)||!styles[style]||
    !Array.isArray(ids)||ids.length>4||new Set(ids).size!==ids.length||
    [...ids].some(id=>!Number.isInteger(id)||!affixes[id]||id>=48&&config.village!==1))throw Error('远征装备无效')
 s.expedition={...config,style,affixes:ids.slice()}
 s.finds=[]
 const p=s.p,kind=styles[style].key,mod={}
 for(const id of ids)mod[affixes[id].key]=true
 const enchant=checkEnchant(config)
 if(enchant){
   mod[enchant.key]=enchant.power
   s.expedition.enchant={id:config.enchant.id,rank:config.enchant.rank}
 }
 s.forge={
  kind,mod,shield:0,sparks:0,volleys:0,still:0,armedUntil:0,autoAt:45,
  bladeCut:mod.haste?3:0,boltCut:mod.reload?4:0,dashCut:mod.stride?9:0,healCut:mod.flask?45:0,
  comboWindow:mod.rhythm?60:30,reach:mod.reach?.7:0,thirdReach:kind==='breaker'?1:0,
  pierce:(kind==='ranger'?1:0)+(mod.pierce?1:0)
 }
 if(enchant)s.forge.enchantUses=0
 p.max+=(mod.vitality?20:0)-(mod.sacrifice?10:0)-(kind==='reaper'?12:0)
 p.hp=p.max
 p.med+=(kind==='chemist'?2:0)+(mod.satchel?2:0)
 p.arrows+=(kind==='ranger'?10:0)+(mod.winch?12:0)
 if(kind==='bell')p.charge=50
}

// Different ailments tick independently. Reapplication refreshes the duration
// without postponing the next tick or downgrading a stronger burn/poison.
export function inflict(s,e,type,dps,seconds){
 const until=type+'Until',next=type+'Next',potency=type+'Damage'
 if(!(e[until]>=s.tick)){
   e[next]=s.tick+SECOND
   e[potency]=dps
 }else e[potency]=Math.max(e[potency],dps)
 e[until]=Math.max(e[until]||0,s.tick+seconds*SECOND)
}
export function chill(s,e,seconds){
 e.coldUntil=Math.max(e.coldUntil||0,s.tick+seconds*SECOND)
}
function splash(s,at,radius,fn){
 for(const e of s.foes)if(e.hp>0&&distance(e,at)<radius)fn(e)
}

export function rollStart(s){
 const {p,forge:f}=s
 f.rollAt=s.tick
 f.counter=f.kind==='sentinel'
 if(f.kind==='shadow'||f.mod.ambush)f.armedUntil=s.tick+2*SECOND
 if(f.mod.slip){
   p.blade=Math.max(0,p.blade-9)
   p.bolt=Math.max(0,p.bolt-9)
 }
 if(f.mod.cinderStep){
   splash(s,p,3,e=>inflict(s,e,'burn',7,3))
   effect(s,p,'fire',3)
 }
 if(f.mod.frostRing){
   f.frostStrike=s.tick+3*SECOND
   splash(s,p,4,e=>chill(s,e,3))
   activate(s,p,'ice',4)
 }
}
export function afterMove(s,hit){
 const {p,forge:f}=s
 f.still=p.roll||p.walk?0:Math.min(SECOND,f.still+1)
 if(f.mod.bastion)f.braced=p.roll||p.walk?0:Math.min(SECOND,(f.braced||0)+1)
 if(!p.roll||!(f.kind==='shadow'||f.mod.impact||f.mod.shadowBind))return
 const damage=(f.kind==='shadow'?20:0)+(f.mod.impact?14:0)
 splash(s,p,1.56,e=>{
   if(e.lastRoll===f.rollAt)return
   e.lastRoll=f.rollAt
   if(f.mod.shadowBind){
     e.shadowMarkUntil=s.tick+3*SECOND
     effect(s,e,'void',1)
   }
   if(damage)hit(s,e,damage,'impact',true,p.rollDir)
 })
}
export function counterRoll(s,hit){
 const {forge:f,p}=s
 if(f.mod.veil)f.veilUntil=s.tick+3*SECOND
 if(!f.counter||p.roll<3)return
 f.counter=false
 addEnergy(p,25)
 announce(s,'burst',p)
 announce(s,'encounter',p,'返锋 · 能量 +25')
 splash(s,p,5,e=>hit(s,e,36,'counter',true))
}
export function damageTaken(s,raw,attacker){
 const {forge:f}=s
 if(f.kind==='sentinel')raw*=.85
 if(f.mod.plating)raw*=.88
 if(f.mod.iceArmor&&attacker?.coldUntil>s.tick)raw*=.75
 if(f.braced===SECOND){raw*=.65;f.braced=0}
 if(f.veilUntil>s.tick){raw*=.5;f.veilUntil=0}
 if(f.mod.mirrorWall&&!f.shield&&!(f.wallReady>s.tick)){
   protect(f,f.mod.mirrorWall)
   f.wallReady=s.tick+8*SECOND
   activate(s,s.p,'steel',2)
 }
 const loss=Math.ceil(raw),absorbed=Math.min(loss,f.shield)
 f.shield-=absorbed
 if(absorbed)announce(s,'encounter',s.p,'护盾吸收 '+absorbed)
 return loss-absorbed
}
export function afterHurt(s,hit){
 const {mod}=s.forge
 if(mod.respite&&!s.forge.rescued&&s.p.hp>0&&s.p.hp*10<=s.p.max*3){
   s.forge.rescued=true
   protect(s.forge,24)
   announce(s,'encounter',s.p,'逆命 · 护盾 +24')
 }
 if(mod.rage)addEnergy(s.p,20)
 if(mod.iceArmor||mod.backlash)splash(s,s.p,4,e=>{
   if(mod.iceArmor)chill(s,e,3)
   if(mod.backlash)hit(s,e,16,'backlash',true)
 })
}
export function drinkPotion(s){
 const f=s.forge
 if(f.mod.toxicMist){
   f.mistEnd=s.tick+5*SECOND
   f.enchantUses++
 }
 if(f.mod.ward)protect(f,12)
 if(f.kind==='chemist')splash(s,s.p,5,e=>inflict(s,e,'poison',12,4))
}
export function gather(s,chest){
 const f=s.forge
 if(f.mod.goldRush){
   f.giltHits=3
   activate(s,s.p,'light',1.6)
 }
 if(f.mod.rushGold){s.p.dash=0;addEnergy(s.p,18)}
 if(chest&&f.mod.restock&&s.opened%3===0){
   s.p.med++
   announce(s,'encounter',s.p,'药箱 · 药剂 +1')
 }
 if(f.kind==='scout')protect(f,8)
 if(f.mod.repair)heal(s.p,12)
 if(chest&&f.mod.bonus){
   s.bag[2]++
   announce(s,'loot',chest,[2,1])
 }
}

export function prepareVolley(s){
 const f=s.forge
 const steady=!!f.mod.steady&&f.still>=SECOND
 f.still=0
 f.volleys++
 return {steady,twin:f.mod.volley&&f.volleys%3===0}
}
export function finishSlash(s){
 const {p,forge:f}=s
 if(f.mod.thirdWard)protect(f,6)
 if(f.mod.returnBlade){
   s.m.returnBlade={x:p.x,z:p.z,at:s.tick+15}
   effect(s,p,'wind',1.25)
 }
 if(s.forge.kind==='breaker')addEnergy(s.p,12)
}
export function echoNova(s,radius,damage){
 const {p,forge:f}=s
 if(f.mod.staticWard)protect(f,12)
 if(f.mod.tuning){p.dash=0;coolSkill(s,60)}
 if(f.mod.resonate)f.extraPulses=3
 if(f.mod.hush){
   const before=s.shots.length
   s.shots=s.shots.filter(b=>b.friendly||distance(p,b)>=radius)
   const n=before-s.shots.length
   if(n){addEnergy(p,8*n);announce(s,'encounter',p,'消音 · 清除 '+n+' 枚敌弹')}
 }
 if(s.forge.kind!=='bell')return
 const echoes=s.m.echoes??=[]
 echoes.push({x:s.p.x,z:s.p.z,at:s.tick+21,radius,damage:damage*.55})
}

// Direct hits are the only source of weapon effects. Arcs, explosions, damage
// over time and automatic shots may kill, but never roll a second set of procs.
export function forgeStrike(s,e,n,source,roll,b,value){
 const {forge:f,p,tick}=s,{mod,kind}=f
 const cold=e.coldUntil>tick,burning=e.burnUntil>=tick
 if(source==='burst'){
   if(mod.fireNova)inflict(s,e,'burn',6,3)
   if(mod.thermal)chill(s,e,3)
   return {damage:n+(mod.shatterBell&&cold?30:0),critical:roll<.14,energy:10}
 }
 const slash=source==='slash',third=slash&&p.combo===3,main=!slash&&!b?.side
 const ambush=f.armedUntil>tick
 const overload=mod.overload&&(slash||main)&&p.charge===100
 const critical=ambush&&kind==='shadow'||roll<.14+(mod.desperation&&p.hp*5<p.max*2?.30:0)+(overload?.25:0)
 const far=!slash&&b?.travel>=5
 let bonus=0,extra=0,energy=10,lightning=0,arcs=0,pulse=0
 if(ambush){
   if(mod.ambush)bonus+=.35
   f.armedUntil=0
 }
 if(mod.surprise&&e.hp===e.max)bonus+=.25
 if(mod.fireNova&&burning)bonus+=.20
 if(mod.thermal)bonus+=(Number(cold)+Number(burning))*.20
 if(mod.hoard)bonus+=Math.min(10,Math.floor(value(s)/100))*.02
 if(kind==='scout')bonus+=Math.min(10,s.opened)*.03
 if(kind==='reaper')bonus+=bloodBonus(p)/100
 const ignition=third&&mod.ember||main&&mod.fireArrow
 if(kind==='smith'||ignition)inflict(s,e,'burn',(kind==='smith'?8:0)+(ignition?6:0),3)
 if(kind==='storm'&&++f.sparks===3){f.sparks=0;lightning=18}
 if(kind==='bell')energy+=3
 if(mod.charge)energy+=4
 if(mod.capacitor&&!e.tapped){e.tapped=true;energy+=10}

 // Secondary bolts and splash damage cannot consume marks or charges.
 // Read status effects before a strike inflicts any of its own.
 if(slash||main){
   if(mod.secondWind&&slash&&p.combo===2&&f.secondAt!==tick){energy+=14;f.secondAt=tick}
   if(mod.drill&&main)bonus+=Math.min(3,b?.struck?.length||0)*.25
   if(mod.pointBlank&&main&&b?.travel<=2)p.dash=Math.max(0,p.dash-15)
   if(mod.shieldEdge&&f.shield>=2){f.shield-=2;bonus+=.3}
   if(mod.corrosion&&e.poisonUntil>=tick)bonus+=.24
   if(mod.escapement){
     f.gearHits=((f.gearHits||0)+1)%4
     if(!f.gearHits)coolSkill(s,SECOND)
   }
   if(mod.dualDrive||mod.crossDrive){
     if(f.driveUntil>tick&&f.lastSource!==source){
       if(mod.dualDrive){extra+=mod.dualDrive;activate(s,e,'steel',1.5)}
       if(mod.crossDrive)energy+=14
     }
     f.lastSource=source;f.driveUntil=tick+3*SECOND
   }
   if(mod.starPin&&main){
     if(e.starPinUntil>tick){
       e.starPinUntil=0;extra+=mod.starPin;activate(s,e,'light',1.6)
     }else{e.starPinUntil=tick+4*SECOND;effect(s,e,'light',.85)}
   }
   if(mod.fireSeed&&!(f.fireReady>tick)){
     f.fireReady=tick+3*SECOND
     splash(s,e,3,u=>inflict(s,u,'burn',mod.fireSeed,3))
     activate(s,e,'fire',3)
   }
   if(f.frostStrike>tick&&cold){
     f.frostStrike=0;extra+=mod.frostRing;effect(s,e,'ice',1.6)
   }
   if(mod.liveCoil&&p.charge>=50&&!(f.coilReady>tick)){
     f.coilReady=tick+2*SECOND
     lightning+=mod.liveCoil;activate(s,e,'storm',1.5)
   }
   if(mod.redWell){
     if(e.bleedUntil>=tick&&p.hp<p.max&&!(f.redReady>tick)){
       f.redReady=tick+18
       heal(p,mod.redWell);activate(s,p,'blood',1.2)
     }
     inflict(s,e,'bleed',5,3)
   }
   if(mod.firstBlood&&!e.firstBlood){e.firstBlood=true;inflict(s,e,'bleed',6,4)}
   if(mod.shadowBind&&e.shadowMarkUntil>tick){
     e.shadowMarkUntil=0;extra+=mod.shadowBind
     p.dash=Math.max(0,p.dash-15);activate(s,e,'void',1.6)
   }
   if(f.extraPulses){f.extraPulses--;pulse=mod.resonate;activate(s,e,'wind',3)}
   if(f.giltHits){f.giltHits--;extra+=mod.goldRush;effect(s,e,'light',1.2)}
 }

 if(slash){
   if(mod.execute&&e.hp*100<e.max*35)bonus+=.35
   if(mod.sacrifice)bonus+=.25
   if(mod.gears)p.bolt=Math.max(0,p.bolt-6)
   if(kind==='reaper')heal(p,2)
   if(kind==='hunter'&&cold){
     extra+=24
     e.coldUntil=0
     if(e.tag!=='boss'){e.wind=0;e.stun=Math.max(e.stun||0,18)}
   }
   if(mod.coldSteel)chill(s,e,2)
   if(third){
     if(kind==='breaker')bonus+=.35
     if(mod.rhythm)bonus+=.20
     if(mod.arcCut)arcs+=16
   }
 }else{
   if(far&&kind==='ranger'&&main)bonus+=.35
   if(far&&mod.distance)bonus+=.25
   if(kind==='hunter'||main&&mod.frostArrow)chill(s,e,(kind==='hunter'?3:0)+(main&&mod.frostArrow?2:0))
   if(main){
     if(kind==='engineer')f.autoAt=Math.max(tick,f.autoAt-9)
     if(mod.venom)inflict(s,e,'poison',6,3)
     if(mod.arcBolt)arcs+=12
     if(mod.winch)p.blade=Math.max(0,p.blade-6)
   }
 }
 if(critical){
   if(mod.recover)p.arrows++
   if(mod.bleed)inflict(s,e,'bleed',7,3)
 }
 return {damage:n*(1+bonus)+extra,critical,energy,lightning,arcs,pulse,thunder:mod.thunder&&critical,
         empowered:ambush||extra>0||third&&kind==='breaker'||far&&kind==='ranger'}
}

function chain(s,origin,damage,jumps,includeOrigin,hit){
 let from=origin
 const seen=[origin]
 if(includeOrigin&&origin.hp>0)hit(s,origin,damage,'arc',true)
 for(let i=0;i<jumps;i++){
   let best=null,range=5
   for(const e of s.foes){
     if(e.hp<=0||seen.includes(e))continue
     const d=distance(from,e)
     if(d<range){best=e;range=d}
   }
   if(!best)break
   hit(s,best,damage,'arc',true,angle(from,best))
   seen.push(best)
   from=best
 }
}
export function releaseArcs(s,e,strike,hit){
 if(strike.pulse)splash(s,e,3,u=>hit(s,u,strike.pulse,'echo',true))
 if(strike.lightning)chain(s,e,strike.lightning,2,true,hit)
 if(strike.arcs)chain(s,e,strike.arcs,1,false,hit)
 if(strike.thunder)chain(s,e,12,1,true,hit)
}
export function forgeKill(s,e,hit){
 const {forge:f,p}=s
 if(f.mod.stoke&&e.burnUntil>=s.tick)addEnergy(p,15)
 if(f.mod.crystal&&e.coldUntil>s.tick)protect(f,7)
 if(f.mod.distill&&e.poisonUntil>=s.tick){
   f.venomKills=((f.venomKills||0)+1)%4
   if(!f.venomKills){p.med++;announce(s,'encounter',p,'蒸馏 · 药剂 +1')}
 }
 if(f.mod.siphon)heal(p,3)
 if(f.kind==='chemist'&&e.poisonUntil>=s.tick)p.heal=Math.max(0,p.heal-SECOND)
 const spread=f.kind==='smith'&&e.burnUntil>=s.tick
 if(spread||f.mod.wildfire)splash(s,e,3,other=>{
   if(spread)inflict(s,other,'burn',8,3)
   // Death is committed in hit() before entering this path, so the chain can
   // recurse at most once per living foe and never pays a second kill reward.
   if(f.mod.wildfire)hit(s,other,14,'wildfire',true,angle(e,other))
 })
}

function clearShot(m,a,b,d){
 for(let r=.32;r<d;r+=.32){
   if(!walkable(m,a.x+(b.x-a.x)*r/d,a.z+(b.z-a.z)*r/d,0))return false
 }
 return true
}
function autoFire(s,shot){
 const {p,forge:f}=s
 if(f.autoAt>s.tick||p.roll)return
 let target=null,range=9
 for(const e of s.foes){
   if(e.hp<=0)continue
   const d=distance(p,e)
   if(d<range&&clearShot(s.m,p,e,d)){target=e;range=d}
 }
 if(!target)return
 const a=angle(p,target)
 f.autoAt=s.tick+45
 const bolt=shot(s,p,a,true,24,true,true)
 bolt.machine=true
 announce(s,'bolt',p)
 s.events.at(-1).angle=a
}
function statusTick(s,e,type,hit){
 if(e[type+'Until']>=s.tick&&e[type+'Next']<=s.tick){
   e[type+'Next']=s.tick+SECOND
   hit(s,e,e[type+'Damage'],type)
 }
}
export function stepForge(s,hit,shot){
 const {p,forge:f,tick}=s
 if(f.mistEnd>tick&&(f.mistEnd-tick)%SECOND===0){
   splash(s,p,4,e=>inflict(s,e,'poison',f.mod.toxicMist,2))
   effect(s,p,'venom',4)
 }
 const blade=s.m.returnBlade
 if(blade?.at<=tick){
   delete s.m.returnBlade
   if(blade.at===tick){
     activate(s,blade,'steel',3.5)
     splash(s,blade,3.5,e=>hit(s,e,f.mod.returnBlade,'echo',true))
   }
 }
 for(const e of s.foes){
   if(e.hp<=0)continue
   if(e.burnUntil)statusTick(s,e,'burn',hit)
   if(e.poisonUntil)statusTick(s,e,'poison',hit)
   if(e.bleedUntil)statusTick(s,e,'bleed',hit)
 }
 const echoes=s.m.echoes
 if(echoes?.length){
   while(echoes[0]?.at<=s.tick){
     const echo=echoes.shift()
     if(echo.at!==s.tick)continue
     announce(s,'burst',echo)
     splash(s,echo,echo.radius,e=>hit(s,e,echo.damage,'echo',true))
   }
 }
 if(s.forge.kind==='engineer')autoFire(s,shot)
}
