import {distance,toward,walkable} from './map.js'
import {villageWardens} from './wardens.js'

// One clock per keeper. Age zero is the first contact, also used by the
// joints. A combo never steers again after the opening wind-up.
const {sin,cos,atan2,PI}=Math
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const offset=(o,a,d)=>({x:o.x+sin(a)*d,z:o.z+cos(a)*d})
const notify=(s,e,value)=>s.events.push({kind:'encounter',x:e.x,z:e.z,value})
const spark=(s,o,element,value)=>s.events.push({kind:'element',x:o.x,z:o.z,element,value,proc:true})

export const forms=[
 ['角盔','开刃','双镐'],
 ['铜阀','萌芽','盛放'],
 ['铁砧','开炉','重铸'],
 ['晶簇','分光','星轮'],
 ['王印','金翼','赤曜']
]
// Wind-up, final active tick and unlocked attack sequences. The first
// keeper teaches one locked sweep before adding a dash and a return cut.
export const blows={
 hook:   {name:'钩镐横扫',wind:32,last:0,tip:'右臂向外拉开时绕到背后，也可以迎着镐刃弹反。'},
 pick:   {name:'飞镐',wind:34,last:0,tip:'看举起的右手。飞镐沿面朝的方向飞出，向侧面躲开。'},
 ram:    {name:'盾撞',wind:32,last:16,tip:'盾牌压低后横移，让它撞上掩体。'},
 double: {name:'回身连斩',wind:30,last:17,tip:'武器向外拉开后会往返连扫，绕背或弹反第一击。'},
 pool:   {name:'孢囊开阀',wind:36,last:0,tip:'双手下压时离开绿池，引司泵跳出绿池再打。'},
 leap:   {name:'飞身重砸',wind:36,last:0,tip:'它下蹲时就已选好落点，起跳后继续横移。'},
 cross:  {name:'交叉齐射',wind:32,last:12,tip:'双臂合拢时两侧弹道会交叉，沿同一方向持续横移。'},
 jets:   {name:'花冠喷射',wind:32,last:16,tip:'花冠两侧依次吐出三束孢子，绕到背后避开。'},
 forge:  {name:'逐砧三锤',wind:35,last:22,tip:'三锤沿正前方逐段推进，向左或向右离开锤路。'},
 rails:  {name:'双膛炮',wind:32,last:14,tip:'两肩炮管平举时站在它正前方，两排炮弹之间有空隙。'},
 wheel:  {name:'折光星轮',wind:37,last:18,tip:'后退，先穿过晶矢的间隙，再移到第一波晶矢经过的地方。'},
 spiral: {name:'螺旋星雨',wind:34,last:22,tip:'晶翼转动时连射三波，拉开距离并顺着晶翼移动。'},
 fan:    {name:'王羽散射',wind:32,last:0,tip:'双翼抬起会扇形散射，拉远后穿过两支金羽之间。'},
 dive:   {name:'金翼落斩',wind:38,last:0,tip:'收翼跃起后向侧面走，落地时两侧会飞出金羽。'},
 sun:    {name:'追日冲锋',wind:30,last:16,tip:'低盾冲锋会在身后留下两排火羽，横移后绕到它前方。'}
}
const cycles=[
 [['hook','pick'],['ram','pick','hook'],['double','ram','pick']],
 [['pool','cross'],['leap','pool','leap','cross'],['jets','pool','leap','cross']],
 [['forge','hook'],['rails','forge','ram'],['double','forge','rails','ram']],
 [['wheel','cross'],['leap','wheel','cross'],['spiral','cross','leap','wheel']],
 [['fan','dive'],['double','fan','dive'],['sun','double','dive','fan']]
]
const ranged=['pick','cross','rails','wheel','fan']
const reach={hook:4.4,double:4.7,pool:5.8,forge:8.8,leap:8.4,dive:9.6,ram:9.8,sun:10.3}
const mine=[.68,.34],royal=[.68,.32],singleSeal=[.50,.32]
export function wardenThresholds(s){
 if(s.floor!==5||!s.expedition?.dispatch)return mine
 return s.tier===1?singleSeal:royal
}

function sight(m,a,b){
 const n=Math.ceil(distance(a,b)/.24)
 for(let i=1;i<=n;i++)if(!walkable(m,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,0))return false
 return true
}
function move(m,e,a,d,pad=.5){
 const o=offset(e,a,d)
 if(!walkable(m,o.x,o.z,pad))return false
 e.x=o.x;e.z=o.z
 return true
}
function pursue(s,e,q,d){
 const a=aim(e,toward(s.m,e,s.p)),speed=(.083+.017*q.phase)*(e.coldUntil>s.tick?.6:1)
 e.angle=aim(e,s.p)
 if(d<2.7)return
 for(const turn of [0,.74,-.74,1.44,-1.44])if(move(s.m,e,a+turn,speed)){
   e.walk=true;e.step+=.24
   return
 }
}
function start(s,e,q,d){
 const i=s.floor-1,cycle=cycles[i][q.phase-1]
 let id=cycle[q.index%cycle.length]
 if(d>(reach[id]??12.5)){
   // A distant archer can wake a keeper, but will never be hit by an
   // invisible off-screen blast. Follow them between ranged attacks.
   if(d>12.5||q.previous===ranged[i])return false
   id=ranged[i]
 }else q.index++
 const {wind,last}=blows[id]
 e.angle=aim(e,s.p)
 e.pattern=['wheel','spiral','fan','jets'].includes(id)?'barrage':'strike'
 e.wind=wind
 q.serial++;q.previous=id
 q.move={id,age:-wind,wind,last,phase:q.phase,d,hit:false,contact:false}
 return true
}
function info(s,id){
 const {name,tip}=blows[id]
 return {reason:villageWardens[s.floor-1][0]+' · '+name,tip}
}
function bolt(s,e,m,shot,a,damage,origin=e){
 if(origin!==e&&!sight(s.m,e,origin))return
 const b=shot(s,origin===e?e:{...origin,tag:'boss',damageMult:e.damageMult},a,false,damage)
 if(!b)return
 if(b.origin)Object.assign(b.origin,info(s,m.id))
 if(s.floor===1||s.floor===4)b.blue=true
 if(m.id==='rails'||m.id==='sun')b.cannon=true
}
function contact(s,e,m,hurt,deflect,damage,origin=e,parry=true){
 const p=s.p
 if(!sight(s.m,origin,p))return
 m.contact=true
 if(parry&&deflect(s,e)){
   // The initial deflection cancels the remaining blows of the combo.
   m.last=m.age;m.parried=true
   return
 }
 const hp=p.hp
 hurt(s,damage,p,e,{x:origin.x,z:origin.z,...info(s,m.id)})
 if(p.hp<hp)m.hit=true
}
function poolStep(s,e,q,hurt){
 const o=q.pool
 if(!o)return
 if(--o.left < -96){q.pool=null;return}
 if(o.left%30)return
 if(distance(e,o)<o.r)e.hp=Math.min(e.max,e.hp+Math.ceil(e.max*.018))
 if(distance(s.p,o)<o.r&&sight(s.m,o,s.p))hurt(s,11,s.p,e,{x:o.x,z:o.z,...info(s,'pool')})
}
function release(s,e,q,m,hurt,shot,deflect){
 const {age:t,id,phase}=m,a=e.angle,p=s.p
 const cast=(turn,n,src)=>bolt(s,e,m,shot,a+turn,n,src)
 const side=k=>offset(e,a+PI/2,k)
 const hit=(n,o,parry)=>contact(s,e,m,hurt,deflect,n,o,parry)
 switch(id){
 case 'hook':case 'double':{
   if(t!==0&&t!==17)return
   const turn=id==='hook'?0:t?-.41:.41
   if(distance(e,p)<reach[id]&&cos(aim(e,p)-a-turn)>.11)hit(id==='hook'?22:17)
   spark(s,offset(e,a+turn,2.48),'steel',1.04)
   break
 }
 case 'pick':
   cast(0,18)
   if(phase>1)for(const k of [-1,1])cast(k*.46,11)
   break
 case 'ram':case 'sun':{
   const speed=Math.min(.63,(m.d+2.1)/17)
   if(!move(s.m,e,a,speed,.62)){
     m.last=t;m.crash=true
     spark(s,e,'steel',1.47)
     return
   }
   e.walk=true;e.step+=.48
   if(!m.contact&&distance(p,e)<1.61)hit(id==='ram'?23:24)
   if(id==='sun'&&!m.parried&&t%6===3&&e.hp>0&&!e.ward){
     for(const k of [-1,1])cast(k*2.24,12)
   }
   break
 }
 case 'pool':
   q.pool={x:e.x,z:e.z,r:3.24,left:0}
   spark(s,e,'venom',1.34)
   if(distance(p,e)<q.pool.r)hit(15,e,false)
   break
 case 'leap':case 'dive':
   spark(s,e,id==='dive'?'light':s.floor===4?'ice':'venom',2.64)
   if(distance(p,e)<2.64)hit(23,e,false)
   if(id==='dive'&&e.hp>0&&!e.ward)for(const k of [-1,1])cast(k*PI/2,12)
   break
 case 'forge':{
   if(t%11)return
   const spot=offset(e,a,1.75+t*.24)
   if(!sight(s.m,e,spot)){m.last=t;return}
   spark(s,spot,'fire',1.78)
   if(distance(p,spot)<1.78)hit(19,spot,t===0)
   break
 }
 case 'cross':
   if(t!==0&&t!==12)return
   for(const k of [-1,1]){
     const source=side(k*1.47)
     cast(-k*atan2(1.47,Math.max(2,m.d-(t?2:0))),13,source)
   }
   break
 case 'jets':
   if(t%8===0)for(const k of [-1,0,1])cast(.055*(8-t)+k*.31,11)
   break
 case 'rails':
   if(t%7===0)for(const k of [-1,1])cast(0,14,side(k*1.57))
   break
 case 'wheel':case 'spiral':{
   const count=id==='wheel'?8:6,gap=id==='wheel'?18:11
   if(t%gap)return
   for(let j=0;j<count;j++)cast(2*PI*j/count+t/gap*PI/count,11)
   break
 }
 case 'fan':
   for(let j=-2;j<=2;j++)cast(.4*j,14)
   break
 }
}

// The king's seals can interrupt any frame, including deflection damage
// during a charge. Never resume a strike from before the seal opened.
export function sealMineWarden(e){
 const q=e.warden
 q.move=null;q.open=false
 e.wind=e.strike=0
}
function play(s,e,q,hurt,shot,deflect){
 const m=q.move,t=++m.age
 e.wind=Math.max(0,-t)
 if(t<0){
   if((m.id==='leap'||m.id==='dive')&&t>=-16&&!m.blocked){
     m.blocked=!move(s.m,e,e.angle,m.d/16,.54)
   }
   return
 }
 // Block ordinary return cuts until the keeper has lowered its weapon.
 e.strike=Math.max(1,12-t)
 if(t<=m.last)release(s,e,q,m,hurt,shot,deflect)
 if(e.hp<=0)return
 if(e.ward)return sealMineWarden(e)
 if(t<m.last)return
 if(t===m.last){
   q.open=m.parried||m.crash||(!m.hit&&['hook','double','leap','dive','ram','sun','forge'].includes(m.id))
   m.rest=m.parried||m.crash?38:q.open?27:16
 }
 if(t>=m.last+m.rest){
   q.move=null;q.open=false;e.strike=0;e.cool=6
 }
}
export function stepMineWarden(s,e,hurt,shot,deflect){
 const q=e.warden??={village:true,phase:1,bloom:0,index:0,serial:0,traps:[]}
 const d=distance(s.p,e)
 if(e.flash)e.flash--
 if(e.cool)e.cool--
 e.walk=false
 if(!q.context){
   if(d>=12.5&&e.hp===e.max)return
   q.context=true
   notify(s,e,villageWardens[s.floor-1][0]+' · '+villageWardens[s.floor-1][1])
 }
 const [second,third]=wardenThresholds(s)
 const phase=e.hp<=Math.ceil(e.max*third)?3:e.hp<=Math.ceil(e.max*second)?2:1
 if(phase>q.phase){
   q.phase=phase;q.index=0
   notify(s,e,villageWardens[s.floor-1][0]+' · '+forms[s.floor-1][phase-1])
 }
 q.bloom=Math.min(q.phase-1,q.bloom+1/12)
 poolStep(s,e,q,hurt)
 if(e.hp<=0||s.p.hp<=0)return
 if(e.stun){e.stun--;return}
 if(q.move)return play(s,e,q,hurt,shot,deflect)
 if(e.strike)e.strike--
 if(d>21)return
 // Before the jumping form, a retreating miner can already draw the
 // pump out on foot. Do not let the next volley pin it inside the pool.
 if(q.pool&&q.phase===1&&distance(q.pool,e)<q.pool.r&&d>2.7)return pursue(s,e,q,d)
 if(!e.cool&&sight(s.m,e,s.p)&&start(s,e,q,d))return
 pursue(s,e,q,d)
}
