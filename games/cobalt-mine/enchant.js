import {affixes,styles} from './forge.js'

// IDs are persistent. A saved outfit remembers only the chosen enchantment.
// A ticket freezes its grade. Damage and other values always come from here.
export const enchantments=[
 ['returnBlade','回刃',[16,24,32],n=>'第三斩命中后，原地留下刀光。0.5 秒后再扫 3.5 米，造成 '+n+' 伤害。'],
 ['starPin','星钉',[20,30,40],n=>'主矢给目标钉上星标。4 秒内再用主矢命中，拔钉追加 '+n+' 伤害。'],
 ['fireSeed','燎原',[6,9,12],n=>'挥斩或主矢点燃目标及周围 3 米的敌人，持续 3 秒，每秒 '+n+' 伤害。冷却 3 秒。'],
 ['frostRing','霜环',[18,28,38],n=>'翻滚时给 4 米内的敌人附霜 3 秒。期间首次挥斩或主矢命中带霜敌人，追加 '+n+' 伤害。'],
 ['liveCoil','雷池',[10,15,20],n=>'能量至少 50 时，挥斩或主矢落雷追加 '+n+' 伤害，向 5 米内敌人连跳 2 次。冷却 2 秒。'],
 ['redWell','饮血',[2,3,4],n=>'挥斩与主矢使敌人流血 3 秒，每秒 5 伤害。命中流血目标回复 '+n+' 生命，回血间隔 0.6 秒。'],
 ['mirrorWall','镜垒',[8,12,16],n=>'没有护盾时，受击前立刻升起 '+n+' 点护盾，抵挡本次攻击。冷却 8 秒。'],
 ['shadowBind','影缚',[20,30,40],n=>'翻滚穿过敌人留下影印。3 秒内挥斩或主矢击碎影印，追加 '+n+' 伤害，翻滚冷却缩短 0.5 秒。'],
 ['toxicMist','毒雾',[6,9,12],n=>'喝药后 5 秒内，每秒令身边 4 米的敌人中毒 2 秒，每秒 '+n+' 伤害。'],
 ['resonate','余音',[10,15,20],n=>'震荡后，下 3 次挥斩或主矢命中时震响，对目标及周围 3 米的敌人造成 '+n+' 伤害。'],
 ['dualDrive','交错',[14,21,28],n=>'3 秒内交替用挥斩与主矢命中，每次交替追加 '+n+' 伤害。'],
 ['goldRush','点金',[15,23,31],n=>'开箱或采矿后，下 3 次挥斩或主矢命中追加 '+n+' 伤害。再次采集会补满次数。']
].map(([key,name,powers,describe],id)=>({
 id,key,name,powers,describe,color:styles[id].color,pair:[48+id,60+id]
}))
const valid=id=>Number.isInteger(id)&&!!enchantments[id]
const grade=n=>Number.isInteger(n)&&n>=1&&n<=3
export const enchantTitle=({id,rank})=>enchantments[id].name+' · '+rank+' 阶'
export function readEnchants(x){
 const enchants=enchantments.map(({id})=>grade(x.enchants?.[id])?x.enchants[id]:0)
 const enchant=valid(x.enchant)&&enchants[x.enchant]?x.enchant:null
 return {enchants,enchant}
}
export function enchantTicket(e){
 const id=e.enchant
 return id===null?{}:{enchant:{id,rank:e.enchants[id]}}
}
export function checkEnchant(ticket){
 const a=ticket.enchant
 if(a===undefined)return
 if(ticket.village!==1||!valid(a?.id)||!grade(a.rank))throw Error('远征附魔无效')
 const {key,powers}=enchantments[a.id]
 return {key,power:powers[a.rank-1]}
}
// Rank 1 and 3 each teach one missing blueprint. An existing copy cannot
// be farmed for shards by repeatedly equipping or removing its enchantment.
export function enchantOffer(e,id){
 const rank=e.enchants[id],cost=[e.enchants.some(Boolean)?5:0,8,16][rank]
 const item=rank===0?enchantments[id].pair[0]:rank===2?enchantments[id].pair[1]:null
 return {rank,cost,gift:item!=null&&!e.owned[item]?item:null}
}
export function changeEnchant(e,type,id,reject){
 if(type==='enchant'&&id===null){e.enchant=null;return '已卸下附魔'}
 if(!valid(id))return reject('附魔不存在')
 const {rank,cost,gift}=enchantOffer(e,id)
 if(type==='enchant'){
   if(!rank)return reject('请先解锁附魔')
   e.enchant=id
   return '已装备 · '+enchantTitle({id,rank})
 }
 if(cost===undefined)return reject('附魔已满阶')
 if(cost>e.shards)return reject('碎晶不足，去找铁砂熔炼重复词条')
 e.shards-=cost
 e.enchants[id]++
 if(!rank)e.enchant=id
 if(gift!==null)e.owned[gift]=1
 return (rank?'升阶成功 · ':'已附魔 · ')+enchantTitle({id,rank:rank+1})+
   (gift!==null?'　获得词条「'+affixes[gift].name+'」':'')
}
