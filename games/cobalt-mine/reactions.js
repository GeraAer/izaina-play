// Each engraving is learned by performing the reaction and extracting.
// Its second effect starts on the next outing. A shared cooldown prevents
// piercing bolts from repeatedly granting the bonus in a single hit.
export const reactions=[
 ['汽爆','火 + 霜','引爆水汽，震伤附近目标。','冲击中断附近小怪的蓄力。',1,2],
 ['超导','先霜后雷','电流再跳 3 个目标。','把闪电拉回自身，获得 8 护盾。',2,3],
 ['毒爆','火 + 毒','引发大范围剧毒爆炸。','爆心持续喷发两次毒雾。',5,1],
 ['扩散','先火或毒，后风','将燃烧或毒素传给周围目标。','立刻重置翻滚，借风后撤。',5,4],
 ['碎冰','冻河或雪盲弓，连击 2 次','击碎寒霜，追加 27 点伤害。','碎冰向后贯穿一条直线。',2,12],
 ['净血','先血后圣光','恢复 9 生命和 4 护盾。','身边敌方飞弹化为弩矢。',13,7],
 ['献祭','先血后幽影','获得 24 点能量，追加 16 点伤害。','在附近最虚弱的敌人脚下重演献祭。',13,6]
]
export function ailmentsAt(e,t){
 return {fire:e.burnUntil>=t,cold:e.coldUntil>=t,poison:e.poisonUntil>=t,bleed:e.bleedUntil>=t}
}
// Prediction and combat consume the same priority order, including enemies
// carrying more than one ailment. Preview checks the next input tick.
export function reactionName(w,pre){
 const elem=w.element
 if(elem==='ice'&&pre.fire||elem==='fire'&&pre.cold)return '汽爆'
 if(elem==='storm'&&pre.cold)return '超导'
 if(elem==='fire'&&pre.poison||elem==='venom'&&pre.fire)return '毒爆'
 if(elem==='wind'&&(pre.poison||pre.fire))return '扩散'
 if(elem==='ice'&&pre.cold&&[2,12].includes(w.id))return '碎冰'
 if(elem==='light'&&pre.bleed)return '净血'
 if(elem==='void'&&pre.bleed)return '献祭'
 return ''
}
export function comboTip(a,b){
 if(!a||!b)return ''
 const pair=a.element+'/'+b.element
 const n=({'fire/ice':0,'ice/fire':0,'ice/storm':1,'venom/fire':2,'fire/venom':2,'fire/wind':3,'venom/wind':3,'blood/light':5,'blood/void':6})[pair]
 return n!=null?reactions[n][0]+' · '+reactions[n][2]:''
}
export function engrave(s,name,o,w,hit,zone,fx){
 if(s.expedition?.engraved==null)return
 const i=reactions.findIndex(r=>r[0]===name),bit=1<<i
 if(i<0)return
 s.flashes=(s.flashes||0)|bit
 s.lastReaction={id:i,until:s.tick+57}
 const b=s.weaponState,p=s.p
 if(!(s.expedition.engraved&bit)||s.tick<b.engraveAt)return
 b.engraveAt=s.tick+90
 const near=(e,d)=>e.hp>0&&Math.hypot(e.x-o.x,e.z-o.z)<d
 switch(i){
   case 0:
     for(const e of s.foes)if(e.tag!=='boss'&&near(e,3.7)){e.wind=0;e.stun=Math.max(22,e.stun)}
     fx(s,o,3.7,w,p,'ice');break
   case 1:
     s.forge.shield=Math.min(36,s.forge.shield+8)
     fx(s,p,1.8,w,o,'storm');break
   case 2:zone(s,o,w,3,13,2,12,10,'cloud');break
   case 3:p.dash=0;fx(s,p,2,w,null,'wind');break
   case 4:{
     const a=Math.atan2(o.x-p.x,o.z-p.z),x=Math.sin(a),z=Math.cos(a)
     for(const e of s.foes)if(e!==o&&near(e,7)&&((e.x-o.x)*x+(e.z-o.z)*z)>0&&Math.abs((e.z-o.z)*x-(e.x-o.x)*z)<1.6){
       fx(s,e,1.5,w,o,'ice');hit(s,e,35,'element',true,a)
     }
     break
   }
   case 5:
     for(const q of s.shots){
       if(q.friendly||q.defused||Math.hypot(q.x-p.x,q.z-p.z)>6)continue
       p.arrows++;fx(s,q,1,w,p,'light');q.defused=true
     }
     break
   case 6:{
     let target
     for(const e of s.foes)if(e!==o&&near(e,6)&&(!target||target.hp>e.hp))target=e
     if(target){fx(s,target,2,w,o,'void');hit(s,target,36,'element',true)}
   }
 }
}
