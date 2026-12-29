import {distance,groundHeight,walkable} from './map.js'

export const buddies=[
 ['铜炉犬','守夜','近身命中时扑击敌人，打断普通敌人。每局替你挡一次致命伤。','#ffb464'],
 ['雪晶枭','寒羽','远射命中时洒下冰羽，冻结附近一片敌人。接火系攻击打出汽爆。','#93e8ff'],
 ['雷翼蝠','放电','翻滚时从落脚处释放电弧，命中附近三名敌人。冰霜目标承受双倍伤害。','#edc0ff'],
 ['药囊甲','回春','开箱有 16 点治疗。满血时存一份药，生命低于一半自动服用。','#a4ee82'],
 ['清道蟹','拆解','破坏敌人发射的近身飞弹，转化为 12 点震荡充能。','#ff8979'],
 ['汽笛号','冲轨','移动 12 米蓄满，下一击令小火车沿直线撞飞敌弹、击晕守卫。完成调车站升级。','#ffcd76']
]
function note(s,value,o=s.p){s.events.push({kind:'encounter',x:o.x,z:o.z,value})}
export function beginBuddy(s){
 const {p,expedition:c}=s
 if(!s.armory||c.rescued==null)return
 s.rescued=0
 s.novice=!!(c.novice&&s.tier===1)
 if(s.novice){
   const box=s.m.chests.find(o=>o.room===s.m.start&&o.x>p.x)
   Object.assign(box,{x:p.x+1.82,z:p.z-1.04,starter:true})
 }
 const id=c.buddy
 if(id==null)return
 if(!Number.isInteger(id)||!buddies[id]||!(c.rescued&(1<<id)))throw Error('伙伴未修复')
 s.buddy={id,x:p.x-1.65,y:p.y,z:p.z+.45,angle:p.angle,prevX:p.x-1.65,prevY:p.y,prevZ:p.z+.45,floor:s.floor,action:0,cool:0}
}
export function rescue(s,c){
 if(!s.armory||s.rescued==null||s.floor<2)return
 const id=s.floor-1,bit=1<<id
 if((s.expedition.rescued|s.rescued)&bit)return
 s.rescued|=bit
 note(s,'找到'+buddies[id][0]+' · 撤离后修复',c)
}
function pulse(s,x,z,r,weapon,element){
 s.events.push({kind:'element',x,z,value:r,weapon,element})
 s.buddy.action=1
}
export function protect(s){
 const b=s.buddy
 if(!b||b.id!==0||b.spent)return
 b.spent=true
 s.p.hp=36;s.p.immune=60
 pulse(s,s.p.x,s.p.z,3,7,'light')
 note(s,'铜炉犬挡下致命伤 · 保护 2 秒')
}
function follow(s,b){
 const p=s.p
 b.prevX=b.x;b.prevZ=b.z;b.prevY=b.y
 const near=b.lunge&&b.action>.5
 const dx=(near?b.lunge.x:p.x-Math.sin(p.angle+.7)*1.65)-b.x
 const dz=(near?b.lunge.z:p.z-Math.cos(p.angle+.7)*1.65)-b.z
 const d=Math.hypot(dx,dz)
 if(b.floor!==s.floor||d>7){
   b.x=b.prevX=p.x;b.z=b.prevZ=p.z;b.y=b.prevY=p.y;b.floor=s.floor;b.lunge=null
 }else if(d>.38){
   const k=Math.min(near?.6:.18,(near?1:.38)/d)
   const x=b.x+k*dx,z=b.z+k*dz
   if(walkable(s.m,x,z,.15)){b.x=x;b.z=z}
   else {b.x+=(p.x-b.x)*.15;b.z+=(p.z-b.z)*.15}
   b.angle=Math.atan2(dx,dz)
   b.y=groundHeight(s.m,b.x,b.z)
 }else b.angle=p.angle
}
export function stepBuddy(s,hit){
 const {buddy:b,p}=s
 follow(s,b)
 if(b.action>0)b.action=Math.max(0,b.action-.066)
 if(b.cool){b.cool--;return}
 if(!p.hp)return
 if(b.id===5){
   // Only actual horizontal movement charges the boiler. Warps including
   // floor changes and pier-to-deck transitions cannot charge it.
   const log=s.expedition.railLog||0,needed=log&4?9:12
   const d=b.track&&b.track.map===s.m?Math.hypot(p.x-b.track.x,p.z-b.track.z):0
   b.track={map:s.m,x:p.x,z:p.z}
   const before=b.steam||0
   b.steam=Math.min(needed,before+(d<1?d:0))
   if(before<needed&&b.steam>=needed)pulse(s,b.x,b.z,.76,3,'light')
   if(b.steam<needed)return
   const o=s.events.find(e=>e.kind==='hit'&&!e.departed&&(e.source==='slash'||e.source==='bolt'))
   if(!o)return
   const a=Math.atan2(o.x-p.x,o.z-p.z),dx=Math.sin(a),dz=Math.cos(a)
   let len=0
   while(len<(log&8?13:9)&&walkable(s.m,p.x+dx*(len+.25),p.z+dz*(len+.25),.22))len+=.25
   if(len<.75)return
   const onRail=u=>{
     const x=u.x-p.x,z=u.z-p.z,d=x*dx+z*dz
     return d>=-.35&&d<=len+.22&&Math.abs(x*dz-z*dx)<(log&16?1.82:1.23)
   }
   b.steam=0;b.cool=18;b.lunge={x:p.x+dx*len,z:p.z+dz*len}
   for(const e of s.foes)if(e.hp>0&&onRail(e)){
     if(e.tag!=='boss'&&!e.racer&&!e.twin){e.wind=0;e.stun=Math.max(e.stun||0,log&32?31:17)}
     hit(s,e,log&64?56:33,'companion')
   }
   for(let j=s.shots.length-1;j>=0;j--)if(!s.shots[j].friendly&&onRail(s.shots[j]))s.shots.splice(j,1)
   for(let r=.55;r<len;r+=1.48)pulse(s,p.x+r*dx,p.z+r*dz,1.2,3,'steel')
   return
 }
 if(b.id===3){
   if(s.events.some(e=>e.kind==='chest')){
     if(p.hp===p.max){b.potion=true;note(s,'药囊甲 · 已备药');return}
   }else if(b.potion&&p.hp<p.max*.5)b.potion=false
   else return
   p.hp=Math.min(p.max,p.hp+16);pulse(s,p.x,p.z,2,5,'venom');note(s,'药囊甲 · 回春')
 }else if(b.id===4){
   for(const o of s.shots)if(!o.friendly&&o.life>0&&distance(o,p)<2.45){
     s.shots.splice(s.shots.indexOf(o),1);b.lunge=o;b.cool=21;p.charge=Math.min(100,p.charge+12)
     pulse(s,o.x,o.z,1.6,1,'fire');return
   }
 }else if(b.id===2){
   if(!s.events.some(e=>e.kind==='dash'))return
   let n=0
   for(const e of s.foes)if(e.hp>0&&distance(p,e)<5.5){
     hit(s,e,e.coldUntil>=s.tick?36:18,'companion');pulse(s,e.x,e.z,1.9,3,'storm')
     if(++n===3)break
   }
 }else{
   const o=s.events.find(e=>e.kind==='hit'&&!e.departed&&(e.source==='slash'||e.source==='bolt'))
   if(!o)return
   if(b.id===0){
     if(distance(p,o)>4.5)return
     const e=s.foes.find(e=>e.hp>0&&distance(e,o)<.85)
     if(!e)return
     b.lunge={x:e.x,z:e.z};b.cool=69
     if(e.tag!=='boss'&&!(e.deputy&&e.returnCut?.left)){e.wind=0;e.stun=Math.max(e.stun,18)}
     hit(s,e,12,'companion');pulse(s,o.x,o.z,1.3,8,'steel')
   }else if(o.source==='bolt'){
     for(const e of s.foes)if(e.hp>0&&distance(e,o)<3.45){
       e.coldUntil=Math.max(e.coldUntil||0,s.tick+96)
       if(e.tag!=='boss')e.stun=Math.max(e.stun,18)
     }
     b.cool=93;pulse(s,o.x,o.z,3.45,2,'ice')
   }
 }
}
