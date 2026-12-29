import {weapons} from './weapons.js'

// Bit order is part of the expedition ticket and the player's saved estate.
// Append new kinds at the end, even if the weapon roster is rearranged.
export const disciplines={
 sword:{name:'剑轮护体',desc:'剑轮跟随你 2 秒，反复斩击近敌并拦截敌弹。'},
 greatsword:{name:'断潮关',desc:'身前竖起一道冰墙，持续 3 秒，冻住穿墙的非首领敌人。'},
 dagger:{name:'逐影杀',desc:'原地留下残影，连刺四次，优先追击尚未刺过的敌人。'},
 spear:{name:'穿云桩',desc:'沿枪尖钉住一线小怪，半秒后落雷再击。滑行时直行提速触发。'},
 axe:{name:'折轨飞轮',desc:'掷出贯穿飞斧，飞斧折返追随你。横移可改变回程路线。'},
 hammer:{name:'震川',desc:'三圈地震依次向外扩散，把小怪震退，撞墙追加重击。'},
 scythe:{name:'收魂契',desc:'给近敌烙印，2 秒后收割。提前击杀印记者可回收生命和能量。'},
 gauntlet:{name:'三叠劲',desc:'追打三记冲拳。每拳随瞄准转向，末拳击退敌人。'},
 staff:{name:'牵星索',desc:'前方立桩，雷索连接你与桩。走位扫过敌群，持续 3 秒。归灯时在返程触发。'},
 bow:{name:'逐猎箭雨',desc:'四轮箭雨追踪瞄准处附近的猎物，落地减速，猎物死亡后自动转移。'},
 crossbow:{name:'守巷弩',desc:'原地架设哨弩，4 秒内自动瞄准最近的敌人，射出贯穿弩矢。'},
 rapier:{name:'踏影留锋',desc:'刷新翻滚。接下来 2 秒沿移动路线留下剑痕，稍后爆开。'}
}
export const disciplineKinds=Object.keys(disciplines)
export function disciplineBit(kind){
 const i=disciplineKinds.indexOf(kind)
 return i<0?0:1<<i
}

const max=6
function unlocked(s,kind){
 return s.expedition?.quarry===1&&s.weaponState&&(s.expedition.masters&disciplineBit(kind))
}
export function disciplineMeter(s){
 const kind=weapons[s.p.weapon]?.kind
 const value=unlocked(s,kind)?s.weaponState.mastery?.[kind]?.value||0:0
 return {value,max,ready:value===max}
}

// Each kind retains its own charge on swap. The dodge hook fires once per
// roll, regardless of how many projectiles pass through the miner.
export function earnDiscipline(s,rank,w,dodge=false){
 if(!w||!unlocked(s,w.kind))return
 const ledger=s.weaponState.mastery??={}
 const meter=ledger[w.kind]??={value:0}
 if(meter.value===max)return
 const gain=dodge||rank>0?3:s.tick-meter.lastKill<=90?2:1
 if(!dodge)meter.lastKill=s.tick
 meter.value=Math.min(max,meter.value+gain)
 if(meter.value===max){
   const {x,z}=s.p
   s.events.push({kind:'element',weapon:w.id,x,z,element:'light',value:2})
   s.events.push({kind:'encounter',x,z,value:'宗师就绪 · '+disciplines[w.kind].name})
 }
}
export function spendDiscipline(s,w){
 if(!unlocked(s,w.kind))return false
 const meter=s.weaponState.mastery?.[w.kind]
 if(meter?.value!==max)return false
 meter.value=0
 return true
}
