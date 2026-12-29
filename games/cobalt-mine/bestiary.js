import {distance,walkable} from './map.js'
export const species=[
 null,
 ['花苞卫','每 5 秒治疗附近一名受伤同伴。'],
 ['抽髓弓手','箭矢击伤目标时汲取 18 能量。'],
 ['缠根祭司','在矿工脚下召唤藤圈，爆发后阻碍翻滚。'],
 ['火镰工','残血时点燃背炉，延迟自爆并碎甲。'],
 ['铜簧射手','三箭齐射，沿两翼留出躲避空间。'],
 ['熔铁锤卫','重锤砸下后，再向前震出两次冲击。'],
 ['镜甲卫','弹开第一支命中的弩矢。先挥剑震碎镜甲。'],
 ['棱晶射手','锁定旧落点，再向你的新位置补射。'],
 ['移星祭司','以星阵预告传送位置，短暂蓄力后跃击。'],
 ['赤曜狂徒','生命不足一半时，跑速翻倍。'],
 ['追日弓手','朝前方逐支扫射五支箭。'],
 ['夺火骑士','每 6 秒夺取近处矿工的能量恢复生命。']
]
const dyes=[
 [0x153c39,0x357351,0xcaf258,0x6effbb],
 [0x442324,0xa14c2f,0xffb448,0xff771c],
 [0x2e2453,0x6956ac,0xcfb8ff,0x84faff],
 [0x370f29,0x9e193c,0xffb353,0xff5033]
]
// Variant 0 retains all original behaviour, materials and timing.
export function outfitGuard(rig,id){
 if(!species[id])return
 const biome=Math.floor((id-1)/3),rank=(id-1)%3
 const [shade,coat,rim,hot]=dyes[biome]
 const parts=Object.fromEntries(rig.map(p=>[p.name,p.blocks]))
 for(const part of rig)for(const b of part.blocks){
  if([0x302d45,0x593578,0x472536].includes(b[6]))b[6]=shade
  else if([0x474765,0x462859,0x8c1d36].includes(b[6]))b[6]=coat
  else if([0xb68960,0x986cc6].includes(b[6]))b[6]=rim
  else if(b[7])b[6]=hot
 }
 const push=(part,x,y,z,w,h,d,c,a=0)=>parts[part].push([x,y,z,w,h,d,c,+(c===hot),a,0,0])
 for(const side of [-1,1]){
  const x=side*.41
  if(biome===0){
   push('head',x,.83,0,.15,.48,.18,coat,-side*.74)
   push('head',x*1.33,1.03,0,.116,.22,.134,rim,-side*.9)
  }else if(biome===1){
   push('body',x,.51,-.42,.248,.74,.26,shade)
   push('body',x,.87,-.42,.23,.074,.23,hot)
   push('head',x,.51,.1,.17,.2,.23,rim)
  }else if(biome===2){
   push('head',x,.76,.09,.246,.246,.26,rim,.785)
   push('head',x*1.24,.914,.09,.16,.16,.23,hot,.785)
  }else{
   push('head',x,.8,0,.19,.51,.17,rim,-side*.43)
   push('head',x*1.22,1.1,0,.12,.27,.128,hot)
  }
  if(rank===2)push('body',x,.6,.35,.213,.31,.23,rim,side*.65)
 }
 if(rank===1)push('head',0,1,-.13,.15,.48,.196,hot,.25)
 push('body',0,.49,.34,.161,.161,.07,hot,.785)
}
export function specialise(e,floor){
 if(floor<2||e.tag==='boss')return
 e.variant=1+(floor-2)*3+(e.tag==='guard'?0:e.tag==='bow'?1:2)
 if(e.variant===7)e.mirror=true
}
const signal=(s,e,value)=>s.events.push({kind:'encounter',x:e.x,z:e.z,value})
const blast=(s,e,t,damage,hurt)=>{
 if(distance(s.p,t)<t.r)hurt(s,damage,s.p,e,t)
 s.events.push({kind:'slam',x:t.x,z:t.z,value:t.r})
}
const warn=(e,x,z,r,delay,kind)=>{e.sigil={x,z,r,delay,left:delay,kind}}
export function enemyVolley(s,e,damage,shot){
 const a=e.angle
 if(e.variant===5)for(const i of [-1,0,1])shot(s,e,a+.24*i,false,Math.ceil(.8*damage))
 else if(e.variant===11){
   e.volley=25;e.firing=a
   shot(s,e,a-.38,false,damage)
 }else{
   if(e.variant===8)e.volley=17
   const b=shot(s,e,a,false,damage)
   if(e.variant===2)b.sap=true
 }
}
export function guardStep(s,e,hurt,shot){
 const p=s.p,id=e.variant
 if(e.volley){
   const n=--e.volley
   if(id===8&&n===0)shot(s,e,Math.atan2(p.x-e.x,p.z-e.z),false,8)
   if(id===11&&[19,13,7,1].includes(n))shot(s,e,e.firing+.19*((25-n)/6-2),false,7)
 }
 if(e.sigil){
   const t=e.sigil
   if(--t.left===0){
    e.sigil=null
    if(id===9&&walkable(s.m,t.x,t.z)){e.x=t.x;e.z=t.z}
    if(id===3&&distance(t,p)<t.r&&!p.roll&&!p.immune)p.dash=Math.max(p.dash,30)
    blast(s,e,t,id===3?9:id===4?15:13,hurt)
    if(id===4&&e.hp>0){e.hp=1;e.stun=27}
    if(id===6&&t.kind==='hammer')warn(e,t.x+2.4*Math.sin(e.angle),t.z+2.4*Math.cos(e.angle),2,15,'wave')
   }
 }
 if(e.hp<=0||e.stun||distance(e,p)>11)return
 if(e.special>0){e.special--;return}
 if(id===4&&e.hp<e.max*.5&&!e.ignited){
   e.ignited=true;warn(e,e.x,e.z,2.76,33,'forge');e.stun=33
 }
 if(id===6&&e.wind===1&&e.pattern!=='barrage')warn(e,e.x+2.7*Math.sin(e.angle),e.z+2.7*Math.cos(e.angle),2,20,'hammer')
 if(id===3||id===9){
   if(e.special===undefined){e.special=48;return}
   warn(e,p.x,p.z,id===3?2.55:2.22,42,id===3?'pool':'prism')
   e.special=id===3?176:149
 }
 if(id===1){
   const ally=s.foes.find(f=>f!==e&&f.hp>0&&f.hp<f.max&&distance(f,e)<6)
   if(ally){
     e.special=150;ally.hp=Math.min(ally.max,ally.hp+18)
     signal(s,e,'花苞卫 · 治疗同伴')
   }else e.special=16
 }
 if(id===12&&distance(p,e)<6&&p.charge){
   const drain=Math.min(30,p.charge)
   p.charge-=drain;e.hp=Math.min(e.max,e.hp+drain);e.special=180
   signal(s,e,'夺火 · 能量 −'+drain)
 }
}
