import {careerXP} from './threat.js'
import {locker,packTicket,manageGear,bankPack,outfits,changeOutfit} from './satchel.js'
import {pendingSoul,lostSoul,soulReward} from './revenant.js'
import {seaPortfolio,artTicket,bankSeaArts} from './sea-arts.js'
import {restoreTrain} from './railway.js'
import {ownedOaths,oathTicket,bankOaths} from './oaths.js'
import {vests,vestRewards} from './vest.js'
import {reactions} from './reactions.js'
import {buddies} from './buddies.js'
import {matchStyle,weapons,validWeapon,plainArms,redStart} from './weapons.js'
// One ruleset for the SQLite account, browser save and session-only guest.
// No shared combat RNG draws. Loot depends on the recorded run, never the client request.
import {keepsakes} from './keepsakes.js'
import {validContract,contract} from './hunts.js'
import {affixes} from './forge.js'
import {readEnchants,enchantTicket,changeEnchant} from './enchant.js'
export const merchants=[
 {name:'岚灯',role:'蓝图商',tab:'shop',color:'#58dfdf',desc:'整箱蓝图刚从主巷运到。挑一枚词条，装进你的武器。'},
 {name:'铁砂',role:'锻造师',tab:'smith',color:'#ffaf59',desc:'多出来的词条可以熔成碎晶，攒够就能定向锻造。'},
 {name:'白栎',role:'安全员',tab:'jobs',color:'#bfdc79',desc:'撤离后到这里领赏。阵亡时，我会替你保管最近一批遗物。'}
]
export const price=id=>[90,135,180,240][id%4]
export const ransom=id=>Math.floor(price(id)/4)
export const scrapValue=id=>[2,3,4,5][id%4]
export const craftCost=id=>[5,6,8,10][id%4]
export const recommended=style=>[0,1,2,3].map(i=>style*4+i)
const valid=(id,n=affixes.length)=>Number.isInteger(id)&&id>=0&&id<n
const integer=(n,limit=1e9)=>Number.isSafeInteger(n)?Math.max(0,Math.min(limit,n)):0
const list=(input,max=affixes.length)=>Array.isArray(input)?input.filter(n=>valid(n,max)):[]
export function estate(raw){
 const x=raw||{},p=x.progress||{}
 const owned=affixes.map((_,i)=>Math.max(+(i<4||i<48&&i%4===0),integer(x.owned?.[i],9)))
 const stamps=Array.isArray(x.stamps)?[...new Set(x.stamps.filter(validContract))]:[]
 const crowns=integer(x.crowns,31),sightings=integer(x.sightings,4095)
 const seal=valid(x.seal,6)&&x.seal&&(crowns&(1<<(x.seal-1)))?x.seal:0
 const arsenal=[...new Set(plainArms.concat(list(x.arsenal,weapons.length)))]
 const revenant=pendingSoul(x.revenant,arsenal)||
   (arsenal.includes(52)&&arsenal.includes(53)&&!arsenal.includes(54)?{id:54,weapon:arsenal.includes(x.weapon)?x.weapon:0}:undefined)
 const sealed=[...new Set(list(x.sealed,weapons.length).filter(n=>weapons[n]?.grade===3&&!arsenal.includes(n)))]
 const available=n=>validWeapon(n)&&weapons[n].grade===3&&!arsenal.includes(n)&&!sealed.includes(n)
 const target=available(x.target)?x.target:weapons.find(w=>available(w.id))?.id??null
 const weapon=arsenal.includes(x.weapon)?x.weapon:0
 const railLog=integer(x.railLog,127),rescued=(integer(x.rescued,63)&31)|1|(railLog&2?32:0),buddy=x.buddy===null?null:valid(x.buddy,6)&&(rescued&(1<<x.buddy))?x.buddy:0
 const offhand=arsenal.includes(x.offhand)&&weapon!==x.offhand?x.offhand:weapon===4?2:4
 const wardrobe=integer(x.wardrobe,255)|1
 const vest=valid(x.vest,9)&&x.vest&&(wardrobe&(1<<(x.vest-1)))?x.vest:0
 const oaths=ownedOaths(arsenal,x.oaths)
 const pack={...locker(x),...readEnchants(x)}
 return {...pack,...outfits(x.outfits,{...pack,arsenal,wardrobe,owned}),...seaPortfolio(x,arsenal),...(railLog?{railLog}:{}),...(integer(x.guild,31)?{guild:integer(x.guild,31)}:{}),...(valid(x.rivalTarget,4)&&x.rivalTarget?{rivalTarget:x.rivalTarget}:{}),...(oaths?{oaths}:{}),lampLog:integer(x.lampLog,511),whales:integer(x.whales),wardrobe,vest,voyages:integer(x.voyages),skyLog:integer(x.skyLog,7),catalyst:valid(x.catalyst,12)?x.catalyst:null,hearts:integer(x.hearts,4095),warrant:x.warrant===true,owlKills:integer(x.owlKills),escapes:integer(x.escapes),highestPursuit:integer(x.highestPursuit,4),masters:integer(x.masters,4095),rescuer:x.rescuer===true,smuggler:x.smuggler===true,offhand,engraved:integer(x.engraved,127),buddy,rescued,arsenal,weapon,sealed,target,crowns,seal,sightings,contract:validContract(x.contract)?x.contract:null,stamps,style:integer(x.style,11),affixes:[...new Set(list(x.affixes??recommended(0)))].filter(i=>owned[i]).slice(0,4),
  ...(revenant?{revenant}:{}),owned,shards:integer(x.shards??8),bestFloor:integer(x.bestFloor,5),claimed:[...new Set(list(x.claimed,18))],
  lost:list(x.lost).slice(-8),progress:{wins:integer(p.wins),boss:integer(p.boss),kills:integer(p.kills),
  coins:integer(p.coins),chests:integer(p.chests),styles:integer(p.styles,4095),richest:integer(p.richest),tier:integer(p.tier,4)}}
}
export function departShip(e){
 const {sentry,revenantVersion,revenant,kiln,skyrail,countercut,racer,rivalTarget,twins,warrant,pursuit,intercept,shift,contract,seal,workshops,foundry,lantern,...loadout}=e
 return {...loadout,voyage:1}
}
export const expedition=(raw,attempts=0,ship=false)=>{
 if(ship===2){
   const {voyage,...gear}=departShip(expedition(raw,attempts))
   return {...gear,tide:1}
 }
 if(ship)return {...departShip(expedition(raw,attempts)),shipPact:1,seaVersion:1}
 const loadout=estate(raw)
 const xp=careerXP(loadout.progress)
 const soul={village:1,...enchantTicket(loadout),frostGuard:1,switchblade:1,revenantVersion:1,...(loadout.revenant?{revenant:loadout.revenant}:{})}
 if(xp)soul.careerXP=xp
 const {rivalTarget,wardrobe,vest,catalyst,warrant,masters,rescuer,smuggler,style,affixes,contract,seal,arsenal,weapon,target,buddy,rescued,progress,offhand,engraved}=loadout;return {...soul,...packTicket(loadout),...artTicket(loadout),...oathTicket(loadout),wardrobe,cadence:1,sentry:1,kiln:1,skyrail:1,relicSet:2,...(progress.wins?{countercut:1,racer:1,...(rivalTarget?{rivalTarget}:{})}:{}),deflect:1,twins:1,...(vest?{vest}:{}),...(progress.tier?{intercept:1}:{}),...(catalyst!=null?{crystal:1,catalyst}:{}),...(warrant?{pursuit:1,warrant:true}:{}),foundry:1,quarry:1,apprentice:progress.tier<2,masters,lantern:1,dispatch:1,rescuer,smuggler,workshops:true,offhand,engraved,buddy,rescued,novice:!progress.wins,style,affixes,arsenal,weapon,target,...(loadout.railLog&&buddy===5?{railLog:loadout.railLog}:{}),...(attempts?{shift:1+(attempts-1)%6}:{}),...(seal?{seal}:{}),...(contract==null?{}:{contract})}}
export function jobs(e){
 const p=e.progress,library=e.owned.filter(Boolean).length,mastery=p.styles.toString(2).replaceAll('0','').length
 return [
  ['蓝门来信','成功撤离',p.wins,1,75,2],
  ['拾荒学徒','累计带出宝箱战利品',p.chests,5,55,3],
  ['泵站报平安','抵达二层后安全撤离',e.bestFloor,2,100,4],
  ['矿坑清道夫','击败守卫并成功撤离',p.kills,25,140,5],
  ['三门流派','分别用 3 个流派成功撤离',mastery,3,160,6],
  ['白栎的通缉令','击败首领并安全返回',p.boss,1,200,7],
  ['满载一车','单局带回银币',p.richest,743,150,6],
  ['越过悬桥','抵达四层后安全撤离',e.bestFloor,4,280,9],
  ['炉顶的火种','抵达五层后安全撤离',e.bestFloor,5,320,12],
  ['百战老兵','在 T4 成功撤离',p.tier,4,400,15],
  ['四十八式','收集 48 种不同的装备词条',library,48,520,18],
  ['十二盏灯','用所有流派安全归来',mastery,12,880,28],
  ['误入歧途','截击竞争矿工，带回三件对手武器',[45,46,47].filter(id=>e.arsenal.includes(id)).length,3,650,20],
  ['阿锻的谢礼','3F 熔枷炉救出阿锻并撤离',e.guild&1,1,220,12],
  ['铁水之下','3F 不救阿锻，熔铸神印后撤离',e.guild>>1&1,1,380,12],
  ['最后一班风帆','4F 索道救出幸存者并撤离',e.guild>>2&1,1,240,10],
  ['全员登船','4F 救齐三人并从避风港返航后撤离',e.guild>>3&1,1,370,18],
  ['追风人','4F 闯入风暴取回三印并撤离',e.guild>>4&1,1,540,22]
 ].map(([title,desc,current,target,coins,shards],id)=>({id,title,desc,current,target,coins,shards,claimed:e.claimed.includes(id)}))
}
const reject=msg=>{throw Object.assign(Error(msg),{status:400})}
export function trade(profile,{type,id,replace}={}){
 const e=estate(profile.estate)
 let coins=integer(profile.coins,Number.MAX_SAFE_INTEGER),message
 function spend(n){if(n>coins)reject('银币不足，先去矿井搜寻宝箱');coins-=n}
 if(['wearGear','removeGear','lockGear','recycleGear','temperGear'].includes(type)){
   message=manageGear(e,type,id,reject)
 }else if(['saveOutfit','useOutfit','deleteOutfit'].includes(type)){
   message=changeOutfit(e,type,id,reject)
 }else if(type==='enchant'||type==='raiseEnchant'){
   message=changeEnchant(e,type,id,reject)
 }else if(type==='rail'){
   message=restoreTrain(e,id,reject)
 }else if(type==='catalyst'){
   if(id!==null&&!valid(id,12))reject('请选择有效的矿心')
   e.catalyst=id
   message=id==null?'已卸下矿心':'已装入矿心 · 打开首箱后激活'
 }else if(type==='vest'){
   if(!valid(id,9)||id&&!(e.wardrobe&(1<<(id-1))))reject('先带回这套防具')
   e.vest=id
   message=id?'穿上了'+vests[id].name:'换回矿工服'
 }else if(type==='warrant'){
   if(typeof id!=='boolean')reject('追猎令状态无效')
   e.warrant=id
   message=id?'已签约 · 开出第一箱会引来铁鸮':'已撕掉追猎令 · 恢复普通探索'
 }else if(type==='fit'){
   if(!validWeapon(id)||!e.arsenal.includes(id))reject('先带回武器')
   if(e.offhand===id&&e.weapon!==id)e.offhand=e.weapon
   e.weapon=id;e.style=matchStyle(weapons[id])
   e.affixes=recommended(e.style).filter(i=>e.owned[i])
   message='已换上 '+weapons[id].name+' · '+e.affixes.length+' 枚词条'
 }else if(type==='buddy'){
   if(id!==null&&(!valid(id,6)||!(e.rescued&(1<<id))))reject('先救出这位伙伴')
   e.buddy=id;message=id===null?'伙伴留守营地':buddies[id][0]+' · 随行'
 }else if(type==='pair'){
   if(!valid(id,reactions.length))reject('未知的刻印')
   const [main,off]=reactions[id].slice(4)
   if(!e.arsenal.includes(main)||!e.arsenal.includes(off))reject('请先带回两把武器')
   e.weapon=main;e.offhand=off;message=reactions[id][0]+' · 已配装'
 }else if(type==='offhand'){
   if(!e.arsenal.includes(id)||id===e.weapon)reject('请选择另一把已入库武器')
   e.offhand=id;message='已设为副手 · '+weapons[id].name
 }else if(type==='weapon'){
   if(!e.arsenal.includes(id))reject('武器未入库')
   if(id===e.offhand)e.offhand=e.weapon
   e.weapon=id;message='已装备 · '+weapons[id].name
 }else if(type==='rival'){
   if(!valid(id,4)||!e.progress.wins)reject('先从矿井安全撤离一次')
   if(!id)delete e.rivalTarget
   else e.rivalTarget=id
   message=id?'已标记竞争矿工 · 1F':'恢复随机遭遇'
 }else if(type==='track'){
   if(!validWeapon(id)||weapons[id].grade!==3||e.arsenal.includes(id)||e.sealed.includes(id))reject('只能追寻尚未获得的神器')
   e.target=id;message='追寻 · '+weapons[id].name
 }else if(type==='identify'){
   if(!e.sealed.includes(id))reject('请先带出封印的神器')
   e.sealed.splice(e.sealed.indexOf(id),1);e.arsenal.push(id);e.weapon=id
   message='六道封印解除 · '+weapons[id].name+' 已装备'
 }else if(type==='seal'){
   if(!valid(id,6)||id>0&&!(e.crowns&(1<<(id-1))))reject('先击败本层首领并成功撤离')
   e.seal=id;message=id?'已佩戴 · '+keepsakes[id][0]:'已收起信物'
 }else if(type==='contract'){
   if(id!==null&&!validContract(id))reject('悬赏不存在')
   e.contract=id
   message=id===null?'已撤下悬赏':'已接取 · '+contract(id).name
 }else if(type==='style'||type==='preset'){
   if(!valid(id,12))reject('流派不存在')
   e.style=id;message='已切换流派'
   if(type==='preset'){
     e.affixes=recommended(id).filter(i=>e.owned[i])
     message='推荐词条已装入 '+e.affixes.length+' / 4'
   }
 }else if(type==='claim'){
   if(!valid(id,18))reject('委托不存在')
   const job=jobs(e)[id]
   if(job.claimed||job.current<job.target)reject('当前委托无法领取')
   coins+=job.coins;e.shards+=job.shards;e.claimed.push(id)
   message=job.title+' · 银币 +'+job.coins+'　碎晶 +'+job.shards
 }else if(type==='clear'){e.affixes=[];message='已卸下全部词条'}
 else{
   if(!valid(id))reject('词条不存在')
   const name=affixes[id].name
   switch(type){
    case 'replaceAffix':{
     const slot=e.affixes.indexOf(replace)
     if(slot===-1||!e.owned[id]||e.affixes.includes(id))reject('无法替换该词条')
     e.affixes[slot]=id
     message='已装入 · '+name+'　'+affixes[replace].name+' 已放回背包'
     break
    }
    case 'equip':
     if(!e.owned[id]||e.affixes.includes(id))reject('无法装入该词条')
     if(e.affixes.length>=4)reject('槽位已满，请先卸下一枚词条')
     e.affixes.push(id);message='已装入 · '+name;break
    case 'unequip':
     if(!e.affixes.includes(id))reject('词条未装备')
     e.affixes.splice(e.affixes.indexOf(id),1);message='已卸下 · '+name;break
    case 'salvage':
     if(e.owned[id]<2)reject('最后一枚词条会保留在仓库')
     e.owned[id]--;e.shards+=scrapValue(id);message=name+' · 碎晶 +'+scrapValue(id);break
    case 'craft':case 'buy':case 'recover':
     if(e.owned[id]>=9)reject('持有已满，请先熔炼')
     if(type==='craft'){
       if(e.shards<craftCost(id))reject('碎晶不足，熔炼重复词条可获得碎晶')
       e.shards-=craftCost(id)
     }else if(type==='recover'){
       if(!e.lost.includes(id))reject('没有这枚遗失品')
       spend(ransom(id));e.lost.splice(e.lost.indexOf(id),1)
     }else spend(price(id))
     e.owned[id]++;message=({craft:'锻造',buy:'购入',recover:'赎回'})[type]+' · '+name+'，已入库';break
    default:reject('无效交易')
   }
 }
 return {coins,estate:e,message}
}
export function discover(s,source,rank=0){
 if(!s.expedition)return
 const chest=source==='chest',floor=s.floor||1
 let n=(s.originSeed??s.m.seed)^Math.imul(s.tick+17,0x9e3779b1)^Math.imul((s.finds.length+17)*floor,0x85ebca6b)^rank
 const roll=limit=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)%limit}
 if(!chest&&rank<2&&roll(100)>=(rank?45:5)+floor*2)return
 const count=rank>=2?2:1
 for(let i=0;i<count;i++){
  const style=roll(4)===0?s.expedition.style:roll(12)
  const weight=roll(100)+floor*3+rank*8
  // Split the new pool without advancing either RNG. Earlier tickets still
  // resolve every drop to the original four-per-school catalogue.
  const page=(n>>>16)%6
  const id=s.expedition.village===1&&page<2?48+12*page+style:
    style*4+(weight>=95?3:weight>=67?2:weight>=36?1:0)
  s.finds.push(id)
 }
 s.events.push({kind:'encounter',value:'拾取 · '+s.finds.slice(-count).map(id=>affixes[id].name).join(' / '),x:s.p.x,z:s.p.z})
}
export const warrantReward=(rank,slain)=>rank?(slain?3+rank*2:rank):0
export function settle(raw,r){
 const e=estate(raw),p=e.progress,items=list(r.finds)
 if(!r.success){
   // A trace confers no ownership. Even the claimed lamp has to survive
   // extraction in weaponFinds. Empty losses leave the old trace intact.
   if(r.fallen&&!r.tide&&!r.voyage&&r.revenant?.lost){
     const loss=lostSoul(r.weaponFinds,r.weapon,e.arsenal)
     if(loss&&loss.id===r.revenant.lost.id&&loss.weapon===r.revenant.lost.weapon)e.revenant=loss
   }
   if(r.fallen&&items.length){
     e.lost=items.slice(-8)
     if(r.dispatch)e.shards+=Math.min(3,items.length)
   }
   return e
 }
 bankPack(e,r)
 bankOaths(e,r)
 const recovered=soulReward(e,r)
 e.shards+=recovered
 if(!r.voyage&&!r.tide&&Array.isArray(r.weaponFinds)){
   const award=id=>{if(r.weaponFinds.includes(id)&&!e.arsenal.includes(id))e.arsenal.push(id)}
   if(r.dispatch==='rescue')award(52)
   if(r.dispatch==='ore')award(53)
   if(recovered)award(54)
 }
 if(r.kiln?.outcome==='rescue')e.guild|=1
 if(r.kiln?.outcome==='cast')e.guild|=2
 if(r.skyrail?.saved>0)e.guild|=4
 if(r.skyrail?.saved===3&&r.skyrail.path==='harbor')e.guild|=8
 if(r.skyrail?.seals===3&&r.skyrail.path==='storm')e.guild|=16
 for(let id=48;id<52;id++)if((e.guild&[1,2,8,16][id-48])&&!e.arsenal.includes(id))e.arsenal.push(id)
 if(r.racer?.outcome==='claimed'&&valid(r.racer.kind,4)&&r.racer.kind){
   const item=44+r.racer.kind
   if(!e.arsenal.includes(item))e.arsenal.push(item)
   if(e.rivalTarget===r.racer.kind)delete e.rivalTarget
 }
 for(const id of list(r.weaponFinds,weapons.length))if((id<redStart||id>=33&&id<=36)&&!e.arsenal.includes(id))e.arsenal.push(id)
 if(e.revenant&&e.arsenal.includes(e.revenant.id))delete e.revenant
 if(validWeapon(r.artifact)&&r.artifact===e.target&&weapons[r.artifact].grade===3&&!e.arsenal.includes(r.artifact)&&!e.sealed.includes(r.artifact)){
   e.sealed.push(r.artifact)
   e.target=weapons.find(w=>w.grade===3&&!e.arsenal.includes(w.id)&&!e.sealed.includes(w.id))?.id??null
 }
 if(r.twinsWon===true&&!e.arsenal.includes(41))e.arsenal.push(41)
 if(r.lamplighter&&!e.arsenal.includes(32))e.arsenal.push(32)
 if(r.opened>0&&valid(r.heart,12)&&r.heart===e.catalyst)e.hearts|=1<<r.heart
 // The server replays the ticket. A loose find by itself never awards the crossbow.
 if(r.pursuit&&e.warrant){
   const rank=integer(r.pursuit.rank,4)
   if(rank&&r.opened>=rank){
     if(r.pursuit.slain===true){
       if(!e.arsenal.includes(37))e.arsenal.push(37)
       e.highestPursuit=Math.max(rank,e.highestPursuit)
       e.owlKills++
     }else e.escapes++
     e.shards+=warrantReward(rank,r.pursuit.slain===true)
   }
 }
 if(r.tide){
   const mask=integer(r.tide.mask,511)&443
   const total=mask.toString(2).split('1').length-1
   e.lampLog|=mask
   if(total>=2&&!e.arsenal.includes(42))e.arsenal.push(42)
   if(total>=5&&!e.arsenal.includes(43))e.arsenal.push(43)
   if(r.tide.won===true&&total>=3){
     if(!e.arsenal.includes(44))e.arsenal.push(44)
     e.whales++
   }
 }
 if(r.voyage){
   const n=integer(r.voyage.cleared,3)
   for(let j=0;j<n;j++){
     if(!e.arsenal.includes(38+j))e.arsenal.push(38+j)
     e.skyLog|=1<<j
   }
   if(n===3)e.voyages++
   bankSeaArts(e,r)
 }
 for(const id of vestRewards(r))if(valid(id,9)&&id)e.wardrobe|=1<<(id-1)
 e.masters|=integer(r.masterFinds,4095)
 e.engraved|=integer(r.flashes,127)
 e.rescued|=integer(r.rescued,31)
 if(r.dispatch==='rescue')e.rescuer=true
 if(r.dispatch==='ore')e.smuggler=true
 e.crowns|=integer(r.crowns,31);e.sightings|=integer(r.sightings,4095)
 if(r.fulfilled&&validContract(r.contract)&&e.contract===r.contract){
   if(!e.stamps.includes(r.contract)){
     e.stamps.push(r.contract)
     e.shards+=contract(r.contract).reward
   }
   e.contract=null
 }
 for(const id of items){if(e.owned[id]<9)e.owned[id]++;else e.shards+=scrapValue(id)}
 e.bestFloor=Math.max(e.bestFloor,integer(r.bestFloor,5))
 p.wins++;p.boss+=r.kills[2];p.kills+=r.kills.reduce((n,k)=>n+k,0)
 p.chests+=r.opened;p.coins+=r.coins;p.richest=Math.max(p.richest,r.coins)
 p.tier=Math.max(p.tier,r.tier);p.styles|=1<<r.style
 return e
}
