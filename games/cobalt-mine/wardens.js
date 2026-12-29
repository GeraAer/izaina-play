import {distance} from './map.js'

// Only new expeditions enable the first-floor pursuit. Each upper
// keeper adds a separate, telegraphed ability on a floor-local clock.
export const wardens=[
 ['米索斯','掷镐追猎','桥头射击会招来飞镐，离开红圈，找准空隙反击。'],
 ['苔冠司泵','孢子喷口','引出绿池。池内减伤回血，池外趁虚追击。'],
 ['铸炉巨匠','锻打三连','红圈沿直线连续落锤，向两侧闪避。'],
 ['晶桥守望','折光棱镜','两波晶矢错开半个角度，从空隙穿过。'],
 ['赤曜君王','王印陨火','半血时进入第二阶段，陨火会封锁两侧。']
]
// The ledger describes today's mine. Keep the original advice for old
// tickets, including the cause of injury recorded by their ground traps.
export const villageWardens=[
 ['米索斯','裂镐追猎','看右臂，向侧面拉开是横扫，举过头是飞镐。压低盾牌时横移躲冲撞。'],
 ['苔冠司泵','孢囊开阀','双手下压会放出绿池。引它跳出池子，落地后反击。'],
 ['铸炉巨匠','逐砧三锤','高举重锤时横移躲开三次锻打。肩炮平举时站在两道炮火之间。'],
 ['晶桥守望','折光星轮','双臂展开时拉开距离，穿过第一波晶矢后，移到它留下的空隙。'],
 ['赤曜君王','金翼落斩','收翼下蹲会跃向你，起跳后横移。单肩蓄力会连扫两次，绕到背后。']
]
// The pump's spore pool is a position check. Bait the cast, then kite the
// keeper across the perimeter. An empty pool leaves its core exposed.
export function poolGuard(e){
 const pool=e.warden?.pool
 if(!pool||pool.left>0)return 0
 return distance(e,pool)<pool.r?1:-1
}
export function stepWarden(s,e,hurt,shot){
 const floor=s.floor,p=s.p
 const boss=e.warden??={cool:floor===2?1:floor===4?65:30,traps:[],phase:1,serial:0}
 const {traps}=boss
 if(!boss.context&&(distance(e,p)<12.5||floor===1&&e.hp<e.max)){
   boss.context=true
   s.events.push({kind:'encounter',x:e.x,z:e.z,value:wardens[floor-1][0]+' · '+wardens[floor-1][1]})
 }
 if(!boss.context)return
 if(floor===5&&boss.phase===1&&e.hp<=e.max/2){
   boss.phase=2;boss.cool=Math.min(23,boss.cool)
   s.events.push({kind:'encounter',x:e.x,z:e.z,value:'炉心破裂 · 双翼陨火'})
 }
 if(boss.cool>0)boss.cool--
 if(!boss.cool&&distance(e,p)<(floor===1?21:floor===2?6.8:12.5)&&!e.stun){
   const a=Math.atan2(p.x-e.x,p.z-e.z),dx=Math.sin(a),dz=Math.cos(a)
   function mark(x,z,r,delay,damage,kind='impact'){
     traps.push({x,z,r,delay,left:delay,damage,kind,angle:a})
   }
   if(floor===1){
     if(distance(e,p)>6){
       // Telegraph where the pick lands, not where the player will be.
       mark(p.x,p.z,2.45,30,19,'pick')
       boss.cool=82
       s.events.push({kind:'encounter',x:p.x,z:p.z,value:'飞镐锁定 · 离开红圈'})
     }else if(e.hp<e.max*.55){
       mark(e.x,e.z,3.6,39,18,'pick')
       boss.cool=110
     }else boss.cool=10
   }else if(floor===2){
     mark(e.x,e.z,3.35,37,16,'pool')
     boss.pool=traps.at(-1)
     s.events.push({kind:'encounter',x:e.x,z:e.z,value:'绿池护甲 · 引出再打'})
     boss.cool=186
   }else if(floor===3){
     for(let i=-1;i<=1;i++)mark(p.x+dx*i*2.7,p.z+dz*i*2.7,2.2,52+i*16,17)
     boss.cool=151
   }else if(floor===4){
     mark(e.x,e.z,2.1,39,9,'prism')
     boss.cool=143
   }else{
     mark(p.x,p.z,2.65,52,21)
     if(boss.phase===2){
       for(const sign of [-1,1])mark(p.x+sign*dz*3.65,p.z-sign*dx*3.65,2.4,68,16)
     }
     boss.cool=boss.phase===1?130:104
   }
   boss.serial++
 }
 for(let i=traps.length-1;i>=0;i--){
   const t=traps[i]
   if(--t.left>0)continue
   let keep=false
   if(t.kind==='pick'){
     if(distance(p,t)<t.r)hurt(s,t.damage,p,e,t)
     for(const dir of [-1,1]){
       const a=t.angle+Math.PI*.5*dir
       shot(s,t,a,false,10)
     }
     s.events.push({kind:'element',weapon:8,element:'steel',fromX:e.x,fromZ:e.z,x:t.x,z:t.z,value:t.r})
   }else if(t.kind==='prism'){
     if(t.left===0||t.left===-20){
       for(let j=0;j<8;j++)shot(s,t,t.angle+j*Math.PI/4+(t.left?Math.PI/8:0),false,t.damage)
     }
     keep=t.left>-20
   }else if(t.kind==='pool'){
     if(!(t.left%30)){
       if(distance(p,t)<t.r)hurt(s,t.damage,p,e,t)
       if(e.hp>0&&distance(e,t)<t.r)e.hp=Math.min(e.max,e.hp+Math.ceil(e.max*.04))
     }
     keep=t.left>-90
     if(!keep)boss.pool=null
   }else if(distance(p,t)<t.r)hurt(s,t.damage,p,e,t)
   if(t.left===0)s.events.push({kind:'slam',x:t.x,z:t.z,value:t.r})
   if(!keep)traps.splice(i,1)
   if(e.hp<=0||p.hp<=0)return
 }
}
