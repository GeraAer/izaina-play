import {weapons} from './weapons.js'
import {pieces} from './satchel.js'

// A successful extraction already banks each of these counters. Deriving XP
// here grants existing miners their progress without a save migration.
export const maxLevel=40
export function careerXP({kills=0,boss=0,chests=0,wins=0}={}){
 return kills+boss*5+chests*2+wins*4
}

// Camp and replay share this function. Only equipped items and the kit on
// the ticket count. A loose find or a mid-fight swap never heals a monster.
export function threatProfile(loadout={},forgeLevel=0,tier=1,floor=1,kit='standard'){
 const totalXP=loadout.progress?careerXP(loadout.progress):loadout.careerXP||0
 let level=1,xp=totalXP,next=8
 while(xp>=next&&level<maxLevel){xp-=next;level++;next+=2}
 if(level===maxLevel)xp=next=0
 const enchant=loadout.enchant
 const rank=enchant?.rank??loadout.enchants?.[enchant]??0
 const trinkets=loadout.worn||loadout.carried||[]
 const gear=(weapons[loadout.weapon]?.grade||0)*12+(weapons[loadout.offhand]?.grade||0)*6+
   trinkets.reduce((n,id)=>n+(pieces[id]?(pieces[id].grade+1)*5:0),0)+
   (loadout.affixes?.length||0)*3+(loadout.vest?8:0)+(loadout.buddy!=null?4:0)+
   (loadout.catalyst!=null?6:0)+(loadout.seal?6:0)+rank*6+(kit==='standard'?0:12)
 const power=84+gear+forgeLevel*20+(level-1)*5
 const extra=Math.max(0,power-100)
 const enemyLevel=level+Math.max(0,Math.floor((gear+forgeLevel*20-16)/12))+(tier-1)*3+(floor-1)*2
 return {level,xp,next,totalXP,power,enemyLevel,hpBonus:(level-1)*3,attackBonus:(level-1)*2,
   hpMult:1+extra*.0015,damageMult:1+extra*.0009}
}
