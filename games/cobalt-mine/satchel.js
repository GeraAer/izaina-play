// Each piece has one immutable code per forge grade. A ticket only lends the three
// worn pieces. Other items in the locker cannot be summoned into an expedition.
export const slots=['戒指','护符','战靴']
export const quality=['精制','稀有','传世']
export const qualityInk=['#72e4cf','#c8a0ff','#ffca69']
const patterns=[
 ['赤牙戒','斩杀',[12,18,24],n=>'主攻命中生命低于三成的敌人，伤害提高 '+n+'%。'],
 ['雪棱戒','碎冰',[11,17,23],n=>'主攻命中受寒的敌人，伤害提高 '+n+'%。'],
 ['引雷戒','聚电',[6,9,12],n=>'主攻命中三次，回复 '+n+' 点能量。同一次挥击或齐射只计一次。'],
 ['藤心戒','汲取',[2,3,4],n=>'击败敌人回复 '+n+' 点生命，冷却 2 秒。'],
 ['齿轮怀表','校时',[12,18,24],n=>'成功弹反时，战技剩余冷却缩短 '+(n/30).toFixed(1)+' 秒。'],
 ['凝露瓶','余露',[6,10,14],n=>'喝药时额外获得 '+n+' 点护盾。'],
 ['熔炉之心','余烬',[9,14,19],n=>'受伤后生命低于一半时获得 '+n+' 点护盾，冷却 12 秒。'],
 ['夜巡之瞳','瞄准',[7,11,15],n=>'主矢飞过 5 米后命中，伤害提高 '+n+'%。'],
 ['青羽靴','疾行',[12,18,24],n=>'开箱后 5 秒内，移动速度提高 '+n+'%。'],
 ['铜甲靴','稳守',[5,8,11],n=>'翻滚躲过攻击时获得 '+n+' 点护盾，冷却 3 秒。'],
 ['雪刃靴','踏雪',[30,45,60],n=>'翻滚后 2 秒内首次主攻命中，令目标受寒 '+(n/30).toFixed(1)+' 秒。'],
 ['月影靴','背袭',[18,26,34],n=>'翻滚后 2 秒内首次挥斩命中，伤害提高 '+n+'%。']
]
export const pieces=patterns.flatMap(([name,ability,values,text],kind)=>values.map((power,grade)=>({
 code:kind*3+grade,kind,grade,name,ability,power,desc:text(power),slot:kind>>2,
 cost:[8,18,0][grade],dust:[1,3,6][grade],quality:quality[grade],ink:qualityInk[grade]})))
const valid=n=>Number.isInteger(n)&&!!pieces[n]
const list=x=>Array.isArray(x)?Array.from(new Set(x.filter(valid))):[]
export function locker(raw){
 const stash=Array.isArray(raw?.stash)?list(raw.stash):[0,12,24]
 const worn=slots.map((_,i)=>{const n=raw?.worn?.[i];return stash.includes(n)&&pieces[n].slot===i?n:null})
 return {stash,worn,locked:list(raw?.locked).filter(n=>stash.includes(n))}
}
export function packTicket(e){
 return {packVersion:1,...(e.worn.some(valid)?{carried:e.worn.slice()}: {})}
}
export function manageGear(e,type,n,reject){
 if(!valid(n)||!e.stash.includes(n))return reject('装备不在仓库中')
 const a=pieces[n],slot=a.slot,worn=e.worn[slot]===n,locked=e.locked.includes(n)
 switch(type){
 case 'wearGear':e.worn[slot]=n;return '已穿戴 · '+a.name
 case 'removeGear':
   if(!worn)return reject('未穿戴此装备')
   e.worn[slot]=null;return '已卸下 · '+a.name
 case 'lockGear':
   if(locked)e.locked.splice(e.locked.indexOf(n),1)
   else e.locked.push(n)
   return (locked?'已解锁 · ':'已锁定 · ')+a.name
 case 'temperGear':
   if(!a.cost||e.stash.includes(n+1))return reject('已拥有该品阶')
   if(e.shards<a.cost)return reject('碎晶不足')
   e.shards-=a.cost
   e.stash[e.stash.indexOf(n)]=n+1
   if(worn)e.worn[slot]=n+1
   for(const plan of e.outfits||[])if(plan?.worn[slot]===n)plan.worn[slot]=n+1
   if(locked)e.locked[e.locked.indexOf(n)]=n+1
   return '升阶成功 · '+pieces[n+1].quality+' '+a.name
 case 'recycleGear':
   if(e.outfits?.some(plan=>plan?.worn.includes(n)))return reject('该装备仍在配装方案中')
   if(worn||locked)return reject('请先卸下并解锁')
   e.stash.splice(e.stash.indexOf(n),1)
   e.shards+=a.dust;return '分解完成 · 碎晶 +'+a.dust
 default:return reject('无效装备操作')
 }
}
export function beginPack(s){
 if(s.expedition?.packVersion!==1)return
 const worn=slots.map((_,i)=>{
   const n=s.expedition.carried?.[i]??null
   if(n!==null&&(!valid(n)||pieces[n].slot!==i))throw Error('携带装备无效')
   return n
 })
 s.pack={worn,stock:worn.filter(valid),drops:[],charge:0,shotAt:-1,heal:0,shield:0,iron:0,swift:0,frost:0,moon:0}
}
export function gearDrop(s,rank=0){
 const a=s.pack
 if(!a||s.spar||s.players||s.prologue||a.drops.length>=96)return
 // Reserve the combat and chest RNG streams. A change of pickup time must
 // never reroll an item, affect the next attack or alter a named weapon.
 const seed=(s.originSeed??s.m.seed)>>>0,depth=s.floor||1
 let v=(seed^Math.imul(a.drops.length+5,0x9e3779b1)^Math.imul(depth+13*rank,0x85ebca77))>>>0
 v=Math.imul(v^(v>>>16),0x7feb352d)
 v=Math.imul(v^(v>>>15),0x846ca68b)
 v=(v^(v>>>16))>>>0
 const roll=(v>>>10)%100+3*(depth-1)+4*(s.tier-1)+rank*10
 const grade=roll>=101?2:rank>=2||roll>=73?1:0
 const code=v%12*3+grade
 a.drops.push(code)
 if(!a.stock.includes(code))a.stock.push(code)
 s.events.push({kind:'gearDrop',value:code,x:s.p.x,z:s.p.z})
}
export const gearInput=code=>0x2200000+code
export const isGearInput=k=>Number.isInteger(k)&&k>=gearInput(0)&&k<gearInput(39)
export function changeGear(s,k){
 const a=s.pack,n=k-gearInput(0)
 if(!a||s.spar||s.players||s.prologue||!isGearInput(k)||s.m.skyrail?.riding)throw Error('此时无法换装')
 const slot=n<36?pieces[n].slot:n-36
 if(n<36&&!a.stock.includes(n))throw Error('装备不在背包中')
 const old=a.worn[slot],next=n<36?n:null
 if(old===next)throw Error('装备没有变化')
 a.worn[slot]=next
 // Charges are tied to the piece. Defensive cooldowns survive swapping.
 if(slot===0)a.charge=0
 if(slot===2)a.swift=a.frost=a.moon=0
}
export function packResult(s){
 const a=s.pack
 return a?{pack:{drops:a.drops.slice(),worn:a.worn.slice()}}:{}
}
export function bankPack(e,r){
 if(!r.success||!Array.isArray(r.pack?.drops)||r.pack.drops.length>96)return
 const before=e.worn.slice()
 for(const n of r.pack.drops){
   if(!valid(n))continue
   if(e.stash.includes(n))e.shards+=pieces[n].dust
   else e.stash.push(n)
 }
 if(!Array.isArray(r.pack.worn)||r.pack.worn.length!==3)return
 e.worn=before.map((old,i)=>{
   const n=r.pack.worn[i]
   return n===null?null:valid(n)&&pieces[n].slot===i&&(n===old||r.pack.drops.includes(n))?n:old
 })
}
function shield(s,n){s.forge.shield=Math.min(36,s.forge.shield+n)}
export function packEvent(s,kind){
 const a=s.pack,p=s.p,t=s.tick,m=pieces[a.worn[1]],b=pieces[a.worn[2]]
 switch(kind){
 case 'chest':if(b?.kind===8)a.swift=t+151;break
 case 'step':if(t<a.swift&&b?.kind===8)p.pace*=1+b.power/100;break
 case 'dash':if(b?.kind===10)a.frost=t+60;else if(b?.kind===11)a.moon=t+60;break
 case 'dodge':if(b?.kind===9&&t>=a.iron){shield(s,b.power);a.iron=t+90}break
 case 'heal':if(m?.kind===5)shield(s,m.power);break
 case 'deflect':if(m?.kind===4&&s.weaponState)s.weaponState.cool=Math.max(0,(s.weaponState.cool||0)-m.power);break
 case 'ouch':
   if(m?.kind===6&&p.hp>0&&p.hp*2<p.max&&t>=a.shield){shield(s,m.power);a.shield=t+360}
   break
 case 'kill':{
   const r=pieces[a.worn[0]]
   if(r?.kind===3&&p.hp>0&&p.hp<p.max&&t>=a.heal){p.hp=Math.min(p.max,p.hp+r.power);a.heal=t+60}
 }
 }
}
export function packStrike(s,e,strike,source,b){
 if(source!=='slash'&&(source!=='bolt'||b?.side))return
 const a=s.pack,r=pieces[a.worn[0]],m=pieces[a.worn[1]],boots=pieces[a.worn[2]]
 let bonus=0
 if(r&&(r.kind===0&&e.hp<e.max*.3||r.kind===1&&e.coldUntil>=s.tick))bonus+=r.power
 if(m?.kind===7&&source==='bolt'&&b?.travel>=5)bonus+=m.power
 if(boots?.kind===11&&source==='slash'&&a.moon>s.tick)bonus+=boots.power
 if(bonus)strike.damage*=1+bonus/100
}
export function packContact(s,e,source,b){
 if(source!=='slash'&&(source!=='bolt'||b?.side))return
 const a=s.pack,r=pieces[a.worn[0]],boots=pieces[a.worn[2]]
 if(r?.kind===2&&!b?.packCharged&&(source==='bolt'&&b||a.shotAt!==s.tick)){
   if(b)b.packCharged=true
   else a.shotAt=s.tick
   if(++a.charge===3){a.charge=0;s.p.charge=Math.min(100,s.p.charge+r.power)}
 }
 if(boots?.kind===10&&a.frost>s.tick){
   a.frost=0
   e.coldUntil=Math.max(e.coldUntil||0,s.tick+boots.power)
   s.events.push({kind:'element',x:e.x,z:e.z,value:1.4,element:'ice',proc:true})
 }
 if(source==='slash')a.moon=0
}

// Presets contain identifiers, never copies of the items or their effects.
// Re-check every reference against the current account on each load.
export function outfits(raw,e){
 if(!Array.isArray(raw))return {}
 const sets=Array.from({length:3},(_,i)=>{
   const plan=raw[i]
   if(!plan||typeof plan!=='object')return null
   const {weapon,offhand,vest,style,affixes,worn,enchant=null}=plan
   if(enchant!==null&&(!Number.isInteger(enchant)||!e.enchants?.[enchant]))return null
   if(!e.arsenal.includes(weapon)||!e.arsenal.includes(offhand)||weapon===offhand)return null
   if(!Number.isInteger(vest)||vest<0||vest>8||vest&&!(e.wardrobe&(1<<(vest-1))))return null
   if(!Number.isInteger(style)||style<0||style>=12)return null
   if(!Array.isArray(affixes)||affixes.length>4||new Set(affixes).size!==affixes.length||
      !affixes.every(n=>Number.isInteger(n)&&e.owned[n]>0))return null
   if(!Array.isArray(worn)||worn.length!==3)return null
   for(let slot=0;slot<3;slot++){
     const n=worn[slot]
     if(n!==null&&(!e.stash.includes(n)||pieces[n].slot!==slot))return null
   }
   return {weapon,offhand,vest,style,enchant,affixes:affixes.slice(),worn:worn.slice()}
 })
 return sets.some(Boolean)?{outfits:sets}:{}
}
export function changeOutfit(e,type,id,reject){
 if(!Number.isInteger(id)||id<0||id>2)return reject('没有这个方案位')
 const all=e.outfits??[null,null,null]
 const name='方案 '+(id+1)
 if(type==='saveOutfit'){
   const {weapon,offhand,vest,style,enchant,affixes,worn}=e
   all[id]={weapon,offhand,vest,style,enchant,affixes:affixes.slice(),worn:worn.slice()}
   e.outfits=all
   return '已保存 · '+name
 }
 const plan=all[id]
 if(!plan)return reject('请先保存一套配装')
 if(type==='deleteOutfit'){
   all[id]=null
   if(!all.some(Boolean))delete e.outfits
   return '已清除'+name+'，物品仍在仓库'
 }
 if(type!=='useOutfit')return reject('无效的方案操作')
 Object.assign(e,plan,{worn:plan.worn.slice(),affixes:plan.affixes.slice()})
 return '已换上 · '+name
}
