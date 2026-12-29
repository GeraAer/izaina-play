// IDs are stored in the vault and the input replay header. Append only.
// The first 48 affixes are four-piece starter sets. Village pages each
// contribute one additional affix per school, independent of the four slots.
const roster=[
 ['breaker','裂岭剑客','断层重剑','sword','#ffc779',
  '第三斩多扫 1 米，伤害 +35%。命中再回 12 能量。',
  '先斩两次，等敌人围拢后用第三斩扫背后。'],
 ['ranger','穿星弩手','星轨长弩','bow','#7cdff7',
  '多带 10 矢。主矢多穿 1 人，飞行满 5 米后增伤 35%。',
  '退到栈桥，等敌人成排再射。'],
 ['smith','赤炉匠','引火油罐','ore4','#ff9464',
  '挥斩、弩矢点燃 3 秒，每秒 8 伤害。燃敌死亡引燃 3 米内同伴。',
  '先点燃血少的守卫，再把它引到精英身边击杀。'],
 ['hunter','霜脉猎手','霜钉弩','ore2','#91ecff',
  '弩矢附霜 3 秒，移速 −40%。挥斩碎霜追加 24 伤害，非首领晕 0.6 秒。',
  '先射再斩，用碎霜打断蓄力。'],
 ['storm','引雷师','铜芯线圈','burst','#ceb2ff',
  '每 3 次武器命中落雷，追加 18 伤害，向 5 米内敌人连跳 2 次。',
  '用横扫或多发弩矢蓄雷，靠近成群的敌人放电。'],
 ['reaper','血契使','赤玉钩镰','heart','#ff8392',
  '生命上限 −12。每损失一成生命，武器增伤 7%。挥斩每命中 1 人回 2 生命。',
  '留一瓶药防首领重击，低血时靠横扫回血。'],
 ['sentinel','返锋卫','镜钢圆盾','armor','#bdd4e5',
  '减伤 15%。翻滚前 0.2 秒避开攻击时，反击 5 米内敌人 36 伤害并回 25 能量。',
  '等红圈将满再翻滚迎击，每次翻滚可反击一次。'],
 ['shadow','逐影斥候','影针双刀','roll','#8de1bf',
  '翻滚撞到的敌人各受 20 伤害。翻滚后 2 秒内首次武器命中必暴击。',
  '穿过敌群，回身把暴击留给最强的敌人。'],
 ['chemist','矿灯药师','药烟灯','heal','#a5eb88',
  '多带 2 瓶药，满血可喝。喝药令 5 米内敌人中毒 4 秒，每秒 12 伤害。毒敌死亡减 1 秒药剂冷却。',
  '拉近敌群再喝药，留意药量，满血也会消耗。'],
 ['bell','鸣钟人','双响钟','ore3','#deacff',
  '开局 50 能量，武器每次命中多回 3 点。震荡 0.7 秒后在原地重响，造成 55% 伤害。',
  '在敌人必经的路口敲钟，翻滚引它们追进回响。'],
 ['engineer','机弩师','飞轮机弩','miner','#f4c17f',
  '每 1.5 秒自动射击 9 米内最近的可见敌人，造成 24 伤害，不耗箭。主矢命中加快 0.3 秒。',
  '走位避开掩体，边近战边让机弩补射。'],
 ['scout','寻宝客','寻金灯','chest','#ffdc75',
  '开箱或采矿获 8 护盾，上限 36。每开 1 箱武器增伤 3%，最多 30%。',
  '先搜小箱积攒护盾，再带着战利品向上探索。']
]
export const styles=roster.map(([key,name,gear,icon,color,desc,tip],id)=>({
 id,key,name,gear,icon,color,desc,tip,synergy:[0,1,2,3].map(i=>4*id+i)
}))

const engravings=[
 // 0 · Reach and the three-swing sequence
 ['reach','长刃','挥斩范围扩大 0.7 米。'],
 ['haste','快切','每段挥斩冷却减 0.1 秒。'],
 ['rhythm','续锋','连斩衔接时间增至 2 秒，第三斩增伤 20%。'],
 ['execute','斩决','对生命低于 35% 的敌人，挥斩增伤 35%。'],
 // 4 · Crossbow volleys
 ['pierce','贯岩','主矢多穿 1 人。'],
 ['reload','快弦','手弩装填缩短 4 帧，约 0.13 秒。'],
 ['recover','取箭','每次武器暴击回收 1 矢。'],
 ['distance','远猎','飞行满 5 米的弩矢增伤 25%。'],
 // 8 · Ignition and chain reactions
 ['ember','余烬','第三斩点燃 3 秒，每秒 6 伤害，可与赤炉匠叠加。'],
 ['fireArrow','火羽','主矢点燃 3 秒，每秒 6 伤害，可与赤炉匠叠加。'],
 ['fireNova','爆燃','震荡点燃 3 秒，每秒 6 伤害。武器对燃敌增伤 20%。'],
 ['wildfire','焦土','敌人死亡时对 3 米内同伴造成 14 伤害，可连爆。'],
 // 12 · Cold can be set up by a different weapon
 ['coldSteel','冷钢','挥斩附霜 2 秒，敌人移速 −40%。'],
 ['frostArrow','冰翎','主矢附霜 2 秒，敌人移速 −40%。霜脉猎手延至 5 秒。'],
 ['thermal','温差','震荡附霜 3 秒。武器对霜、燃各增伤 20%，可叠加。'],
 ['iceArmor','冰甲','受击时给 4 米内敌人附霜 3 秒，带霜敌人的近战伤害 −25%。'],
 // 16 · Arc triggers
 ['arcCut','跃电','第三斩向目标 5 米内的另一名敌人跳电，造成 16 伤害。'],
 ['arcBolt','导线','主矢向目标 5 米内的另一名敌人跳电，造成 12 伤害。'],
 ['capacitor','聚电','武器首次命中每名敌人多回 10 能量，每次电击多回 4 点。'],
 ['thunder','惊雷','武器暴击对目标追加 12 电伤，并向 5 米内敌人跳电一次。'],
 // 20 · Health as a resource
 ['sacrifice','沥血','生命上限 −10，挥斩增伤 25%。'],
 ['siphon','血饲','每击杀 1 名敌人回复 3 生命。'],
 ['desperation','孤注','生命低于 40% 时，武器暴击率提高 30 个百分点。'],
 ['bleed','血刃','武器暴击令敌人流血 3 秒，每秒 7 伤害。'],
 // 24 · Tanking and retaliation
 ['vitality','镜甲','生命上限 +20。'],
 ['plating','厚钢','受到的伤害降低 12%。'],
 ['backlash','反震','受击时反震 4 米内敌人，造成 16 伤害。'],
 ['rage','饮痛','受击时获得 20 能量。'],
 // 28 · Roll into a new engagement
 ['stride','轻履','翻滚冷却减 0.3 秒。'],
 ['ambush','影袭','翻滚后 2 秒内首次武器命中增伤 35%。'],
 ['impact','穿行','翻滚撞击每名敌人造成 14 伤害，每次翻滚限一次。'],
 ['surprise','奇袭','武器命中满血目标时增伤 25%。'],
 // 32 · Venom and supplies
 ['venom','绿胆','主矢令敌人中毒 3 秒，每秒 6 伤害。'],
 ['flask','快饮','药剂冷却减 1.5 秒。'],
 ['ward','护心','喝药获得 12 护盾，上限 36。'],
 ['satchel','药匣','多带 2 瓶药，每瓶多恢复 12 生命。'],
 // 36 · Nova
 ['charge','涌能','武器每次命中多回 4 能量。'],
 ['radius','扩音','震荡半径扩大 1.5 米。'],
 ['pulse','碎星','震荡增伤 30%，也强化重响。'],
 ['reserve','蓄响','震荡多保留 20 能量。'],
 // 40 · Alternate between slash and bolt, or hold position
 ['winch','绞轮','多带 12 矢。主矢命中减 0.2 秒挥斩冷却。'],
 ['gears','齿合','挥斩每命中 1 人减 0.2 秒手弩冷却。'],
 ['volley','双弦','每第三发手弩加射两支侧矢，各造成 55% 伤害。'],
 ['steady','定准','站定满 1 秒后下一次手弩齐射增伤 50%，射后重新瞄准。'],
 // 44 · Exploration and extraction
 ['repair','金缮','开箱或采矿恢复 12 生命。'],
 ['hoard','囤积','背包矿物每值 100 银币，武器增伤 2%，最多 20%。'],
 ['bonus','淘金','每次开箱额外获得 1 份钴芒颗粒。'],
 ['swift','疾行','步行移速提高 10%。'],
 // 48 · Village, offensive combinations
 ['secondWind','振锋','第二斩命中多回 14 能量。一次挥斩只触发一次。'],
 ['drill','凿穿','主矢每穿过一人，后续伤害增加 25%，最多 75%。'],
 ['cinderStep','火步','翻滚起步时点燃周围 3 米的敌人，持续 3 秒，每秒 7 伤害。'],
 ['shatterBell','冰钟','震荡命中带霜敌人，额外造成 30 伤害。'],
 ['overload','满弦','能量满时，挥斩与主矢暴击率提高 25 个百分点。'],
 ['firstBlood','割伤','挥斩或主矢首次命中每名敌人时使其流血 4 秒，每秒 6 伤害。'],
 ['shieldEdge','盾锋','有至少 2 点护盾时，挥斩或主矢消耗 2 点盾，增伤 30%。'],
 ['slip','滑步','发动翻滚时，主攻与手弩剩余冷却各缩短 0.3 秒。'],
 ['corrosion','蚀骨','挥斩或主矢命中中毒敌人，伤害提高 24%。'],
 ['hush','消音','震荡清除半径内敌弹，每枚回 8 能量。'],
 ['crossDrive','互锁','3 秒内交替用挥斩与主矢命中，每次交替多回 14 能量。'],
 ['rushGold','开路','开箱或采矿后立刻恢复翻滚，并获得 18 能量。'],
 // 60 · Village, recovery and utility
 ['thirdWard','收势','第三斩命中获得 6 点护盾，一次挥斩只触发一次。'],
 ['pointBlank','贴弦','主矢在飞行 2 米内命中，翻滚剩余冷却缩短 0.5 秒。'],
 ['stoke','回炉','击败燃烧的敌人回复 15 能量。'],
 ['crystal','凝晶','击败带霜的敌人获得 7 点护盾。'],
 ['staticWard','电容','能量到达 100 后，下次震荡立刻获得 12 点护盾。'],
 ['respite','逆命','本局首次受击后存活且生命不高于三成，获得 24 点护盾。'],
 ['bastion','铁壁','站定 1 秒后，下次受击减伤 35%，随后重新计时。'],
 ['veil','避锋','翻滚躲过攻击后 3 秒内，下一次受击减伤 50%。'],
 ['distill','蒸馏','每击败 4 名中毒的敌人，制成 1 瓶药。'],
 ['tuning','调律','震荡后立刻恢复翻滚，战技剩余冷却缩短 2 秒。'],
 ['escapement','擒纵','挥斩和主矢每命中 4 人，战技剩余冷却缩短 1 秒。'],
 ['restock','药箱','每开 3 个宝箱，多找到 1 瓶药。']
]
export const affixes=engravings.map(([key,name,desc],id)=>{
 const style=id<48?Math.floor(id/4):(id-48)%12,{color,icon}=styles[style]
 return {id,key,name,desc,style,color,icon}
})

export function ailmentHud(s,e){
 if(!s.forge)return ''
 const a=[]
 if(e.burnUntil>=s.tick)a.push('燃')
 if(e.coldUntil>s.tick)a.push('霜')
 if(e.poisonUntil>=s.tick)a.push('毒')
 if(e.bleedUntil>=s.tick)a.push('血')
 if(e.starPinUntil>s.tick)a.push('钉')
 if(e.shadowMarkUntil>s.tick)a.push('影')
 return a.join(' ')
}

export function forgeHud(s){
 const {p,forge:f,tick}=s
 if(!f)return ''
 let hint
 switch(f.kind){
  case 'breaker': hint=p.comboWindow&&p.combo===2?'重斩就绪':'第三斩破阵';break
  case 'ranger': hint='穿透 '+f.pierce+' · 5 米增伤';break
  case 'smith': hint='燃敌倒下传火';break
  case 'hunter': hint='弩附霜 · 斩碎霜';break
  case 'storm': hint='蓄雷 '+f.sparks+'/3';break
  case 'reaper': hint='血契 +'+bloodBonus(p)+'%';break
  case 'sentinel': hint=p.roll>=3&&f.counter?'返锋中':'迎击减伤 15%';break
  case 'shadow': hint=f.armedUntil>tick?'必暴就绪':'翻滚后必暴';break
  case 'chemist': hint=p.med?'喝药放毒':'药剂耗尽';break
  case 'bell': hint=s.m.echoes?.length?'回响将至':'震荡双响';break
  case 'engineer': hint=f.autoAt>tick?'机弩 '+((f.autoAt-tick)/30).toFixed(1)+' 秒':'机弩就绪';break
  case 'scout': hint='开箱 +'+Math.min(30,s.opened*3)+'%';break
 }
 if(f.mod.steady&&f.still>=30)hint='定准就绪'
 if(f.mod.ambush&&f.armedUntil>tick&&f.kind!=='shadow')hint='影袭就绪'
 if(f.frostStrike>tick)hint='霜环追击'
 if(f.extraPulses)hint='余音 × '+f.extraPulses
 if(f.giltHits)hint='点金 × '+f.giltHits
 if(f.veilUntil>tick)hint='避锋减伤 50%'
 return hint+(f.shield?' · 盾 '+f.shield:'')
}

export const bloodBonus=p=>Math.floor((p.max-p.hp)*10/p.max)*7
