import {weapons} from './weapons.js'

// The row order and its eight save bits are stable across releases.
export const oaths=[
 ['霜狱',2,'一次霜环击碎两名敌人身上由普攻叠出的霜衣','击碎霜衣时冻结目标周围 3.6 米内的小怪 0.8 秒，首领受寒。'],
 ['血月祭台',14,'用献血后的强斩累计吸回 14 点生命，满血不计','第三次强斩命中后铺开血池，持续 3 秒，换武器时消散。每半秒伤敌，站在池内回复 5 点生命。'],
 ['雷弧回鞘',3,'一次七连天雷命中三名不同敌人，扇扫和连跳都计入','战技命中至少两人且回程无遮挡时，从最后一人向你发出回雷，贯穿沿线敌人并击落敌弹。'],
 ['传火',2,'吸火后用普攻引爆余烬，累计两次','引爆余烬时，火种跳向 7 米内最近的两名其他敌人，将其点燃并留下新的爆区。'],
 ['折羽',4,'在距你至少 7 米处用主攻箭累计命中四次','战技引爆羽印后，立即沿瞄准方向补射三支扇形贯穿箭。'],
 ['不落关',2,'连续两次用镇雷反击招架成功，落空或换武器重计','招架成功后 0.8 秒内普攻命中，立即刷新战技和翻滚。'],
 ['借魂',1,'叠满六枚魂印并成功发动一次吸魂背刺','吸魂时复制六印给附近 4 米内另一名敌人，立即刷新战技。每 4 秒可触发一次。'],
 ['风眼',2,'一次滑行中，让半速以上的风暴两次命中敌人，停滑或急转重计','达到半速后，每轮风暴先将 5.4 米内的小怪向你卷近 2 米。']
].map(([name,target,goal,ability],index)=>({id:index+24,name,target,goal,ability}))
export const oathBit=id=>Number.isInteger(id)&&id>=24&&id<=31?1<<(id-24):0
export function ownedOaths(arsenal,bits){
 if(!Number.isInteger(bits)||bits<1||bits>255)return 0
 return bits&arsenal.reduce((mask,id)=>mask|oathBit(id),0)
}
export function oathTicket(e){
 const carry=oathBit(e.weapon)|oathBit(e.offhand)
 if(!carry)return {}
 const unlocked=carry&e.oaths
 return {oathVersion:1,...(unlocked?{oaths:unlocked}:{})}
}
export function beginOaths(s){
 const ticket=s.expedition
 if(ticket.oathVersion!==1||s.spar||s.players)return
 for(const id of [ticket.weapon,ticket.offhand]){
   if(!oathBit(id)||!ticket.arsenal.includes(id))continue
   const unlocked=!!(ownedOaths(ticket.arsenal,ticket.oaths)&oathBit(id))
   const rows=s.oathState??={}
   rows[id]={id,value:unlocked?oaths[id-24].target:0,ready:false,unlocked,uses:0}
 }
}
export function oathStatus(s,id=s.p.weapon){
 const row=s.oathState?.[id]
 return !row||s.spar||s.players?null:{...oaths[id-24],...row}
}
export function heldOath(s,id){
 return !s.spar&&!s.players&&s.p.weapon===id&&s.p.hp>0?s.oathState?.[id]:undefined
}
function announce(s,value,weapon){
 s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value,weapon})
}
export function advanceOath(s,id,n=1){
 const row=heldOath(s,id)
 if(!row||row.unlocked||row.ready||!n)return
 const {target,name}=oaths[id-24]
 const value=Math.min(target,id===24||id===26?Math.max(row.value,n):row.value+n)
 if(row.value===value)return
 row.value=value;row.ready=value===target
 announce(s,(row.ready?'试炼达成 · 撤离觉醒「'+name+'」':'神器试炼 · '+name+' '+value+'/'+target),id)
 if(row.ready)s.events.push({kind:'element',weapon:id,x:s.p.x,z:s.p.z,value:2.4,element:weapons[id].element})
}
export function useOath(s,id){
 const row=heldOath(s,id)
 if(!row?.unlocked)return false
 row.uses++
 // Short repeats such as the wind pull retain their hit effects, but don't
 // bury the encounter feed under several identical lines each second.
 const v=s.weaponState
 if(!(s.tick<v.oathNotice&&v.oathName===id)){
   announce(s,'神器回响 · '+oaths[id-24].name,id)
   v.oathNotice=s.tick+36;v.oathName=id
 }
 return true
}
export function breakOath(s,id){
 const row=heldOath(s,id)
 if(row&&!row.unlocked&&!row.ready&&row.value){
   row.value=0
   announce(s,'试炼重计 · '+oaths[id-24].name,id)
 }
}
export function leaveOath(s){
 const id=s.p.weapon
 if(!s.oathState[id])return
 if(id===29||id===31)breakOath(s,id)
 if(id===29)s.weaponState.oathCounter=0
 if(id===25||id===27)s.weaponState.zones=s.weaponState.zones.filter(z=>!z.echoZone)
}
export function oathResult(s){
 if(!s.oathState||s.spar||s.players)return {}
 const oathLog=Object.values(s.oathState).map(r=>({...r}))
 let finds=0
 if(s.done==='win')for(const r of oathLog)if(r.ready&&!r.unlocked)finds|=oathBit(r.id)
 return {oathLog,...(finds?{oathFinds:finds}:{})}
}
// Only replay summaries reach settlement. Never infer mastery from the
// weapon last held, a loose find, or the presence of an unidentified relic.
export function bankOaths(e,r){
 const bits=ownedOaths(e.arsenal,r.oathFinds)
 if(!r.success||!bits||!Array.isArray(r.oathLog))return
 for(const row of r.oathLog){
   const bit=oathBit(row?.id)
   if((bits&bit)&&row.ready===true&&row.unlocked===false&&row.value===oaths[row.id-24].target)e.oaths=(e.oaths||0)|bit
 }
}
