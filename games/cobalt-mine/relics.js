import {relicOffer,inscribe} from './shifts.js'
// A relic is identified by its position on the night shift's rack.
// IDs are bit positions in the account archive. Bit 9 is the epilogue.
export const relics=[
 {name:'凿岩齿',icon:'sword',effect:'近战第三击伤害提高 60%。',
  note:'齿口有三个小缺。学徒说，领班敲三下，就是收工。'},
 {name:'猎隼弦',icon:'bow',effect:'翻滚后，下一次远程主攻（含法杖）或弩矢伤害翻倍。',
  note:'弦上拴着家书。「爸，明天换我给你送饭。」落款是小满。'},
 {name:'引火灯',icon:'ore2',effect:'立即获得 45 能量。搜箱再加 35，采矿直接充满。',
  note:'灯座刻着第十号。下井簿上，这一班只签了九个人。'},
 {name:'赤铜铆钉',icon:'heart',effect:'近战第三击命中时回复 6 生命，每次挥斩限一次。',
  note:'铆钉卡在蓝门的锁舌里。有人从井下把门撑开了。'},
 {name:'回转轮',icon:'roll',effect:'主弩矢命中时，翻滚剩余冷却减少 0.6 秒。',
  note:'绞车轮轴还留着倒转的划痕。最后一趟，空车又下了井。'},
 {name:'裂石锤',icon:'ore4',effect:'震荡伤害提高 50%，并清除范围内的敌方弩矢。',
  note:'锤柄里卷着一张轮班表。「替小满下井」旁边，印着矿王的戒痕。'},
 {name:'护心甲',icon:'armor',effect:'抵挡一次致命伤，恢复至 50 生命，无敌 1.5 秒。',
  note:'护甲背面烙着九只手印。升上来的每个人都在这里按过手。'},
 {name:'三羽机括',icon:'ore5',effect:'每发弩矢向两侧各加射一箭，各造成主箭 40% 的伤害。',
  note:'箭羽绑着最后的口信。「别等我。带着那九个孩子上去。」'},
 {name:'余响钟',icon:'burst',effect:'释放震荡时回复 12 生命，保留 40 能量。',
  note:'钟舌上有一行小字。「米索斯，夜班领班，灯号十。」'},
 , // The epilogue has no equip command.
 {name:'镜羽钩',icon:'mirrorQuill',effect:'主矢留下镜羽 4 秒。翻滚引爆全部镜羽，炸伤 2.6 米内敌人 32 点。',
  note:'薇拉往箭尾贴了一小片镜子。落单的人看见反光就知道往哪儿走。'},
 {name:'砂金匣',icon:'sandCase',effect:'每次搜箱多拿 3 铁屑。凑足 6 铁屑时，自动换成 1 紫晶髓，每箱限换一次。',
  note:'匣子上分了六个格。每人各装一捧砂子，够换一张回家的船票。'},
 {name:'双面印',icon:'twinSeal',effect:'武器命中烙印 3 秒。绕到另一侧再命中，震击目标和周围 3 米，造成 42 伤害。',
  note:'夜班交接时，两人在印章的两面分别按下手印。'},
 {name:'走马轮',icon:'runnerWheel',effect:'累计移动 7 米，向 10 米内最近的敌人连射两枚飞刃，每枚 18 伤害。',
  note:'小满靠它测过栈桥。去程七百步，背着人回来要走一千步。'},
 {name:'吞雷罐',icon:'stormJar',effect:'翻滚吸收近身敌弹，每枚回 12 能量。最多存 5 枚，震荡时每枚向近敌反击 27 伤害。',
  note:'别把它跟酒壶放在一起。上次开盖，整条矿道的灯都亮了。'},
 {name:'缚霜索',icon:'frostRope',effect:'近身命中时，把 6 米内另一名小怪拉近并减速 2 秒。冷却 2 秒。',
  note:'这根缆绳冻了足足一个冬天，解冻后还牢牢系在铁桩上。'},
 {name:'折光镜',icon:'prism',effect:'主矢击中后折向 5 米内其他敌人，最多两跳，依次造成 22 和 15 伤害。',
  note:'三块棱镜接力，把地面的一线晨光送到井底。'},
 {name:'药棉灯',icon:'wick',effect:'获得一瓶药。喝药后 4 秒，每秒回 5 生命并毒伤 4 米内敌人 14 点。',
  note:'药师把干净的绷带卷成灯芯，潮水也浇不灭。'},
 {name:'摆渡旗',icon:'ferryFlag',effect:'翻滚起点留下旗子。3 秒内首次武器命中时，沿旗子到自己之间斩出 46 伤害。',
  note:'风把船推离渡口时，系在老桩上的旗绳把它拉了回来。'},
 {name:'移星尺',icon:'starRule',effect:'命中后移动 3 米，再命中追击两次，各造成 18 伤害。追击后重新计程。',
  note:'测绘队在背面刻下星图。地面上该是晴天了。'},
 {name:'蜂巢匣',icon:'hive',effect:'搜箱或采矿装填 6 根蜂针，上限 12。每 0.4 秒自动向近敌射出一针，造成 19 伤害。',
  note:'旧货单上只写着「有蜂」。箱盖里却是一整套弹簧。'},
 {name:'倒转桨',icon:'reverseOar',effect:'武器命中 3 次，战技冷却减少 1.2 秒。用开山一式时改为重置副弩并补两箭。每帧限计一次。',
  note:'老舵手总会留半桨力气，给身后的人搭船。'},
 {name:'海燕靴',icon:'gullBoot',effect:'翻滚结束时，冰羽飞向 7 米内最多三名敌人，各造成 23 伤害并减速 2 秒。',
  note:'鞋底两道白痕是燕尾。有人穿着它踩过刚结冰的海。'},
 {name:'灼潮环',icon:'emberHalo',effect:'震荡后 3 秒，身边 2 至 4.5 米的火环每半秒灼伤敌人 16 点。',
  note:'潮水从炉膛里退去后，岩壁上留下一道烧红的圆。'},
 {name:'守夜笛',icon:'nightFlute',effect:'近身击杀吹响骨笛，击碎 4 米内敌弹、震晕小怪 1 秒，并获得 7 护盾。',
  note:'矿道吹起穿堂风时，挂在门口的笛子会先报警。'},
 {name:'牵星线',icon:'starThread',effect:'2 秒内武器换目标命中，沿两敌间的连线造成 24 伤害，冷却 0.5 秒。',
  note:'沉城的孩子用这根线把两颗贝壳穿成了双子星。'},
 {name:'寻潮螺',icon:'tideShell',effect:'震荡重置翻滚。随后 3 秒内首次翻滚，沿途每隔一米留下 26 伤害的冲击。',
  note:'螺里灌满了海水，贴近耳边，却能听到脚步声。'},
 {name:'静砂漏',icon:'sandglass',effect:'间隔 1.5 秒未命中后，首次武器命中砸出 3 米冲击，造成 48 伤害并震晕小怪。',
  note:'砂漏的两端都刻着同一句话。「喘口气再走。」'}
]
export const paths=['破阵','追风','共振']
export const FINAL_PAGE=1<<9,ALL_PAGES=(FINAL_PAGE<<1)-1
export const ALL_RECORDS=(1<<relics.length)-1
export const epilogue='小满把第十盏灯挂在绞车旁。你照着凿岩齿的缺口敲了三下。熔炉深处，那口钟第一次停了。'
export const hasRelic=(s,id)=>!!s.relics?.includes(id)
export function relicReady(s){
 if(!s.relics||s.done||s.players||s.spar&&s.expedition?.relicSet===2)return false
 const kills=s.kills[0]+s.kills[1]+s.kills[2],mined=s.encounters?.mined||0
 switch(s.relics.length){
  case 0:return s.opened>=1||kills>=3
  case 1:return kills>=5||mined>=1
  case 2:return s.kills[1]+s.kills[2]>=1||mined>=2
  default:return false
 }
}

// Do not steal control in the middle of an attack, an escape or a mine
// warning. Ready items remain selectable from inventory during a fight.
export function canPromptRelic(s){
 const trip=s.m?.caravan
 if(trip&&s.leftConvoy!==trip&&(trip.phase==='run'||trip.phase==='fork'))return false
 if(s.expedition?.relicSet===2&&s.tide?.live&&s.foes.some(e=>e.whale&&e.hp>0&&e.whaleState&&e.whaleState.phase!=='deep'))return false
 if(!relicReady(s)||s.channel||s.armory&&s.tick<s.autoOfferAfter)return false
 const {p}=s,v=s.encounters?.vein
 if(p.roll||p.swing||p.shoot||p.nova||p.drink||v?.pulseAt&&!v.spent)return false
 return !s.shots.some(b=>!b.friendly)&&
   !s.foes.some(e=>e.hp>0&&(e.wind||Math.hypot(e.x-p.x,e.z-p.z)<8))
}

// These single-frame solo commands are outside the movement protocol.
// A repeated or out-of-order pick cannot equip a second item in the same slot.
export const relicInput=id=>0x2000001+id
export const isRelicInput=k=>Number.isInteger(k)&&k>=relicInput(0)&&k<relicInput(relics.length)&&!!relics[k-relicInput(0)]
export function equipRelic(s,k){
 const id=k-relicInput(0)
 if(!isRelicInput(k)||!relicReady(s)||relicOffer(s,s.relics.length,id%3)!==id)throw Error('遗物选择无效')
 s.relics.push(id)
 if(s.armory)s.autoOfferAfter=s.tick+360
 inscribe(s,id)
 if(id===2)s.p.charge=Math.min(100,s.p.charge+45)
 if(id===17)s.p.med++
}
export function recoveredPages(s){
 if(s.done!=='win'||s.players||s.silverGoal||!s.relics?.length)return 0
 const final=s.relics.length===3&&(s.royalOpened||s.m.chests.some(c=>c.royal&&c.open))
 return s.relics.reduce((mask,id)=>mask|(1<<id),final?FINAL_PAGE:0)
}
export const pageCount=mask=>relics.reduce((n,_,id)=>n+((mask>>id)&1),0)
export const goals=['搜箱 1 次或击败 3 名敌人','击败 5 名敌人或开采 1 条矿脉','击败精英或首领，或开采 2 条矿脉']
export function relicStatus(s,id){
 const q=s.relicDeck,t=s.tick
 if(!q)return ''
 switch(id){
 case 10:{const n=s.foes.filter(e=>e.hp>0&&e.featherUntil>=t).length;return n?'镜羽 ×'+n+' · 翻滚引爆':''}
 case 11:return '铁屑 '+s.bag[0]+' · 搜箱炼金'
 case 12:return s.foes.some(e=>e.hp>0&&e.sealEnd>=t)?'绕到印记另一侧':''
 case 13:return '飞刃 '+Math.floor(q.travel||0)+'/7 米'
 case 14:return '存雷 '+(q.stored||0)+'/5'
 case 17:return q.medicine>t?'药灯 '+Math.ceil((q.medicine-t)/30)+' 秒':''
 case 18:return q.flag?.end>=t?'旗已立 · 命中斩线':''
 case 19:return q.star&&Math.hypot(q.star.x-s.p.x,q.star.z-s.p.z)>=3?'追击就绪':''
 case 20:return '蜂针 '+(q.pins||0)+'/12'
 case 21:return '倒转 '+(q.oars||0)+'/3'
 case 23:return q.fire>t?'火环 · 保持 2–4.5 米':''
 case 25:return q.thread?.end>=t?'换目标 · 触发星线':''
 case 26:return q.tide>=t?'翻滚掀起冲击':''
 case 27:return q.ready?'冲击就绪':''
 default:return ''
 }
}
export function relicHud(s){
 if(!s.relics||s.players||s.done)return null
 const n=s.relics.length,last=relics[s.relics[n-1]]
 const title=(last?.name||'夜班遗物')+'  '+n+'/3'
 const icon=last?.icon||'pack'
 if(relicReady(s))return {title:'遗物待选',icon:'pack',detail:'打开背包挑选'}
 if(s.p.prime)return {title,icon:'bow',detail:'下次远程主攻或弩矢 · 双倍'}
 for(let i=n-1;i>=0;i--){
   const id=s.relics[i],detail=relicStatus(s,id),r=relics[id]
   if(detail)return {title:r.name+'  '+n+'/3',icon:r.icon,detail}
 }
 const kills=s.kills[0]+s.kills[1]+s.kills[2]
 const detail=n===0?'开箱或击败 '+kills+'/3':
  n===1?'击败 '+kills+'/5 或采矿':
  n===2?'精英 / 首领或采矿 '+(s.encounters?.mined||0)+'/2':
  s.silverGoal?'挑战局 · 遗物已满':s.tide||s.voyage?'本航程已集齐 · 撤离存档':
  (s.royalOpened||s.m.chests.some(c=>c.royal&&c.open))?'带着末页撤离':
  s.kills[2]?'搜首领秘藏取末页':'击败首领取秘藏'
 return {title,icon,detail}
}
