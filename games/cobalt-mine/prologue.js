// 封灯之夜 · A local-only chapter. No expedition option selects this map.
// The only inputs are the normal 30 Hz solo packets and in-hand weapon swaps.
import {create,step,validInput,HZ,input} from './sim.js'
import {distance,roomAt} from './map.js'
import {weaponInput} from './weapons.js'
import {equipForge} from './forge-combat.js'
import {beginArms} from './vault.js'

export const chapters={
 street:'下街的药铺',crane:'断绳吊塔',run:'追上第十盏灯',escort:'守灯人的车',
 fight:'吞轨天轮',power:'断电',ice:'封灯',farewell:'最后一班车',now:'多年以后',echo:'井底的回答'
}
export const chapterLength=240*HZ
// Reserve the end of the solo packet budget for the train shot and reunion.
export const lastDeparture=chapterLength-30*HZ
export const stations=[
 {x:-6,z:-4,name:'药师 · 阿芹'}, {x:6.5,z:5,name:'扳道工 · 柏叔'}, {x:26,z:-4,name:'守灯人 · 小满'}
]
export const supply={x:58,z:4.8},rail={x:71,z:-6.6},scar={x:64,z:-2}
export const route=[[26,-4],[29,-4],[35,4],[39,4],[42,0],[55,0],[59,-6]]
const at=o=>({x:o.x,z:o.z})
const angle=(p,o)=>Math.atan2(o.x-p.x,o.z-p.z)
const near=(s,o,r=2.45)=>distance(s.p,o)<=r
const active=e=>e.hp>0
const signal=(s,o,element='light',value=2)=>s.events.push({kind:'element',...at(o),element,value})
const chime=(s,value,o=s.p)=>s.events.push({kind:'lampSignal',...at(o),value})
const slam=(s,o,r)=>s.events.push({kind:'slam',...at(o),value:r-.32})
function say(s,who,text){
 Object.assign(s.prologue,{who,text,said:s.tick})
}
function phase(s,name,who,text){
 const q=s.prologue
 q.phase=name;q.since=s.tick;q.hazards=[]
 say(s,who,text)
}
function face(s,k){
 // A weapon packet queued just as the blade falls has no effect.
 if(!validInput(k)&&!s.armory.some(id=>weaponInput(id)===k))return input(null,s.p.angle)
 const q=s.prologue
 if(q.phase==='farewell'||q.phase==='echo')return input(null,angle(s.p,q.phase==='echo'?scar:rail))
 return k
}
function body(id,tag,x,z,hp,gear=null){
 return {id,tag,x,z,room:Math.round(x/32)||0,hp,max:hp,gear,angle:0,wind:0,stun:0,cool:19,series:0,walk:false,flash:0,step:0}
}
function group(s,units){
 // Stable actor slots across the whole scene, including the boss entrance.
 for(const [tag,x,z,hp] of units){
   const u=s.foes.find(e=>e.tag===tag&&!e.gear&&e.hp<=0)
   const fresh=body(u.id,tag,x,z,hp)
   for(const k of Object.keys(u))delete u[k]
   Object.assign(u,fresh)
   signal(s,u,'fire',1.36)
 }
}
export function createPrologue(){
 const s=create(17013,1,'rush')
 equipForge(s,{style:0,quarry:1,deflect:1,cadence:1,arsenal:[24,26],weapon:24,offhand:26})
 s.floor=1;beginArms(s)
 const rooms=['黄铜下街','十号灯库','北井站'].map((title,id)=>({
   id,title,x:id*32,z:0,theme:'cobalt',kind:id?'normal':'home',seen:!id,
   links:[[1],[0,2],[1]][id],solids:[],rim:24
 }))
 // The two shutters match the 4 m bridge. The one on the station side
 // only closes after the escort has cleared its entire collision volume.
 rooms[0].solids.push({x:11.7,z:0,w:.28,d:2.25})
 rooms[2].solids.push({x:64,z:-10.64,w:12,d:1.31})
 s.m={seed:17013,rooms,h:1,w:3,start:0,boss:2,prologue:true,chests:[],gates:[],rocks:[],spawns:[]}
 s.foes=['guard','guard','guard','guard','bow','elite'].map((tag,id)=>body(id,tag,0,0,0))
 for(const [gear,x,z] of [['左钳',57,1],['右钳',71,1],['炉心',64,-3.8]])
   s.foes.push(body(s.foes.length,'boss',x,z,0,gear))
 s.m.spawns=s.foes
 s.encounters=null;s.relics=[]
 Object.assign(s.p,{x:-1,z:5,angle:Math.PI,max:164,hp:164,med:3,immune:45})
 s.prologue={control:face,advance,guide:guidance,phase:'street',since:0,said:0,saved:6,train:100,
   cart:{x:26,z:-4,index:1,a:Math.PI/2},hazards:[],trail:[],pulse:0,repairs:0,
   passengers:stations.map(o=>({...o,step:0,angle:.55})),counters:0,parries:0}
 say(s,'小满 · 井口广播','车上只有六个人。药铺还有人敲窗，听见了吗？')
 group(s,[['guard',-4,-2.8,122],['guard',-5,-.6,116]])
 return s
}

function nearest(s){
 let found,d=Infinity
 for(const e of s.foes)if(e.hp>0&&distance(e,s.p)<d){found=e;d=distance(e,s.p)}
 return found
}
function goal(s){
 const q=s.prologue
 switch(q.phase){
   case 'street':case 'crane':case 'run':{
     const o=stations[q.saved-6]
     const enemy=nearest(s)
     return enemy?[enemy,'击退拦路敌人',false,true]:[o,o.name,true]
   }
   case 'escort':{
     const a=q.cart,b=nearest(s)
     return b&&distance(s.p,a)<6?[b,'保护灯车',false,true]:[a,'跟紧灯车']
   }
   case 'fight':{
     const e=nearest(s)
     if(e)return [e,'击破'+e.gear,false,true]
     return [scar,'天轮正在下降']
   }
   case 'power':return [supply,q.live?'留下雷弧':'雷击电座',!!q.live]
   case 'ice':return [rail,'霜弦封轨',true]
   case 'now':return [scar,'听剑鸣',true]
 }
}
export function prologueTarget(s){
 const g=goal(s)
 if(!g)return null
 const [o,objective,use,enemy]=g
 return {...at(o),room:roomAt(s.m,o).id,objective,use,enemy,color:enemy?'#ff986f':'#ffe787'}
}
// Guide by the two bridge mouths, avoiding diagonal cuts across the chasm.
// Only steering is automated. Neither attacks nor interactions are emitted.
function guidance(s){
 const target=prologueTarget(s)||s.p,p=s.p,d=distance(p,target)
 let point=target
 for(const x of [16,48]){
   const sign=Math.sign(target.x-p.x)
   if((x-p.x)*sign< -4||(target.x-x)*sign< -4)continue
   if(Math.abs(x-p.x)>5.5&&Math.abs(p.z)>1.22)point={x:x-5.6*sign,z:0}
   else point={x:x+5.35*sign,z:0}
   break
 }
 return {target,point,d}
}
export function prologueDirection(s){
 const {point,d,target}=guidance(s)
 if(d<=(target.enemy?2.18:target.use?1.5:2.12))return null
 return angle(s.p,point)
}
export function interactPrologue(s){
 const g=goal(s)
 return !!(g?.[2]&&near(s,g[0])&&(s.prologue.phase!=='now'||s.tick>=s.prologue.since+25))
}
function hurtTrain(s,n){
 const q=s.prologue
 q.train=Math.max(0,q.train-n);q.hitAt=s.tick
 if(!q.train){
   s.done='dead';q.reason=q.phase==='escort'?'灯车熄灭了。靠近灯车，优先解决围攻者。':'天轮绞断了车轴。先破双钳，用雷弧命中敌人补电。'
 }
}
function hazard(s,type,o,r,delay,damage){
 if(type!=='落岩')chime(s,'warn',o)
 s.prologue.hazards.push({type,...at(o),r,delay,damage,at:s.tick+delay})
}
function resolve(s,hit,hurt){
 const q=s.prologue,p=s.p,t=s.tick
 q.hazards=q.hazards.filter(h=>{
   if(t<h.at)return true
   if(h.fired)return t<h.at+13
   h.fired=true
   const lane=h.type==='横扫'
   if(lane){for(let x=55;x<=73;x+=6)signal(s,{x,z:h.z},'fire',1.9)}
   else slam(s,h,h.r)
   if((lane?Math.abs(p.z-h.z):distance(h,p))<h.r){
     const e=nearest(s)
     hurt(s,h.damage,p,e)
     if(p.roll){
       q.parries++;q.parried=t
       if(e?.gear)hit(s,e,118,'counter',true,angle(p,e))
       signal(s,p,'wind')
     }
   }
   return true
 })
}
function rescue(s,i){
 const q=s.prologue,p=s.p,o=q.passengers[i]
 q.saved++;q.rescueAt=s.tick;o.free=true
 p.hp=Math.min(p.max,p.hp+25);p.charge=100
 signal(s,o);chime(s,'board',o)
 if(i===0){
   p.med++
   phase(s,'crane','阿芹','你手上全是血。药给你，快去救扳道的柏叔。')
   group(s,[['guard',4,3,141],['elite',6,4,320],['bow',8,7,106]])
 }
 if(i===1){
   s.m.rooms[0].solids.length=0
   phase(s,'run','柏叔','塔要倒了！往亮处跑，小满在桥那头等咱们。')
 }
 if(i===2){
   q.pressure=0
   phase(s,'escort','小满','我爸替我下的井。他说，见到九盏灯才肯收工。')
 }
}
function follow(s){
 const q=s.prologue,a=q.trail,p=s.p
 if(!a.length||distance(a[0],p)>.18)a.unshift(at(p))
 if(a.length>30)a.pop()
 for(const [i,o] of q.passengers.entries()){
   if(!o.free)continue
   const g=q.phase==='escort'?{x:q.cart.x-1.34+i*.64,z:q.cart.z+(i-1)*.64}:
     q.boarded?{x:53.24+1.76*i,z:-10.3}:a[Math.min(a.length-1,7+i*8)]
   const d=distance(o,g)
   if(d>.15){
     o.angle=angle(o,g)
     const k=Math.min(1,.205/d)
     o.x+=(g.x-o.x)*k;o.z+=(g.z-o.z)*k;o.step+=.33
   }
 }
}
function escort(s){
 const q=s.prologue,c=q.cart,t=s.tick,p=s.p
 const wave=s.foes.some(active)
 q.waiting=distance(c,p)>5
 if(wave||q.waiting){
   // Attackers have to reach the cart (or separate the miner from it).
   const close=s.foes.some(e=>active(e)&&distance(e,c)<4.6)
   if((close||q.waiting)&&++q.pressure>=105){
     q.pressure=0;hurtTrain(s,8)
     signal(s,c,'fire')
   }
   return
 }
 q.pressure=0
 const [x,z]=route[c.index],d=Math.hypot(x-c.x,z-c.z)
 if(d>.09){
   c.a=Math.atan2(x-c.x,z-c.z)
   c.x+=.081*(x-c.x)/d;c.z+=.081*(z-c.z)/d
   if(c.index===5&&c.x>45&&c.x<52&&t%52===1)hazard(s,'落岩',p,1.88,38,15)
   return
 }
 c.index++
 switch(c.index){
   case 3:
     group(s,[['guard',31,6,156],['guard',38,5,166],['guard',39,2,132],['bow',41,5,113]])
     say(s,'柏叔','把他们引到一块儿，让雷从一个传到下一个！')
     break
   case 4:say(s,'小满','爸，听得到吗？到了站，我把你的饭捂热。');break
   case 6:
     group(s,[['elite',59,2,365],['guard',57,-3,186],['guard',59,-4,147]])
     say(s,'井口广播','北井站急停。天轮脱轴，乘客不要下车。')
     break
   case 7:
     q.boarded=t;q.side=0;q.vulnerable=t+64;q.pattern=0;q.next=t+68;q.strain=t+340
     p.hp=p.max;p.med++;p.charge=100;s.forge.shield=20
     s.m.rooms[2].solids.push({x:52.25,z:0,w:.24,d:2.22})
     chime(s,'fall')
     phase(s,'fight','阿芹','乘客都上来了！那两只铁钳在撕车厢，快砍断！')
     break
 }
}

function fight(s){
 const q=s.prologue,t=s.tick,core=s.foes.at(-1),age=t-q.since
 const claws=s.foes.slice(-3,-1)
 if(t===q.vulnerable){
   for(const e of q.side?[core]:claws){
     e.hp=e.max=q.side?2450:980
     slam(s,e,2.45)
   }
 }
 if(t<q.vulnerable)return
 for(const e of [...claws,core])if(e.flash)e.flash--
 if(!s.foes.some(active)){
   if(!q.side){
     q.side=1;q.split=t;q.hazards=[];q.vulnerable=t+61;q.next=t+82;q.strain=t+370
     say(s,'柏叔','炉心落地了！砍出霜衣，再用霜环把它震裂！')
     s.p.charge=100;signal(s,core,'fire',4.5)
     return
   }
   q.fell=t;s.weaponState.cool=0;slam(s,core,4.6)
   phase(s,'power','柏叔','断电，铁轨也熔了。谁身上还有能导电的东西？')
   s.p.hp=Math.min(164,s.p.hp+44)
   return
 }
 if(t>=q.strain){
   q.strain=t+(q.side?300:275)
   hurtTrain(s,q.side?15:claws.filter(active).length*12)
   signal(s,core,'fire',3)
 }
 if(t>=q.next){
   const lane=(++q.pattern%3===0||q.side&&q.pattern%3===2)
   hazard(s,lane?'横扫':'天锤',s.p,lane?1.46:2.45,lane?42:34,lane?29:25)
   q.next=t+(q.side?59:74)
 }
 if(age===162)say(s,'小满','它冲你来了！红光一合，就翻滚过去。')
 if(q.split&&[140,160,190].includes(t-q.split)){
   chime(s,'knock',core)
   if(t===q.split+140)say(s,'井下 · 断续的敲击','当。当。当。')
 }
}
// Frost detonation interrupts the machine. A lightning contact can restore
// the cart circuit. Cooldowns belong to the train, not the held weapon.
function counterplay(s,hit){
 const q=s.prologue,p=s.p,t=s.tick
 for(const v of s.events.slice()){
   if(v.kind!=='hit')continue
   const e=s.foes[v.id]
   if(e.gear&&p.weapon===24&&v.source==='element'&&v.value>=42&&t>=(q.iced||0)){
     q.counters++;q.iced=t+46;q.next=Math.max(q.next,t+64)
     q.hazards=[];signal(s,e,'ice',3.7)
     if(e.hp>0)hit(s,e,108,'counter',true,angle(p,e))
   }
   if(p.weapon===26&&q.train<100&&t>=q.pulse&&(v.source==='slash'||v.source==='element')){
     q.repairs++;q.train=Math.min(100,q.train+8);q.pulse=t+120
     signal(s,q.phase==='escort'?q.cart:supply,'storm',1.88)
   }
 }
}
function take(s,o,weapon){
 const p=s.p,q=s.prologue
 const name=weapon===26?'arc':'viola'
 q[name]={...at(p),at:s.tick}
 s.armory=weapon===26?[24]:[0]
 p.weapon=s.armory[0];s.cadence=null
 p.blade=p.bolt=p.swing=p.combo=p.comboWindow=p.shoot=0
 s.weaponState={floor:1,zones:[],cool:0}
 signal(s,o,weapon===26?'storm':'ice',4.6)
 if(weapon===26){
   chime(s,'relay',o)
   phase(s,'ice','小满','霜弦能冻住断轨，可车一开，你就再也拔不出来了。')
   q.breaks=Math.min(lastDeparture,s.tick+660)
 }else{
   q.depart=s.tick;p.roll=0;chime(s,'frost',o)
   phase(s,'farewell','你','小满，别回头。数数车窗里有几盏灯。')
 }
}
function advance(s,k,hit,hurt){
 const p=s.p,q=s.prologue,t=s.tick,age=t-q.since
 if(s.done){
   q.reason=s.done==='time'?'回声散去了。回到北井站，靠近两把剑听剑鸣。':'你倒在了矿城里。留意红圈，记得用药。'
   return
 }
 if(!q.depart&&t>=lastDeparture){
   s.done='time';q.reason='最后一班车已停运。跟紧路标，尽快给电座充能。'
   return
 }
 if(q.phase==='now'&&t>=chapterLength-195){
   s.done='time';q.reason='回声散去了。回到北井站，靠近两把剑听剑鸣。'
   return
 }
 const press=!!(k&(16<<17))&&!q.down
 q.down=!!(k&(16<<17))
 const use=press&&interactPrologue(s)
 follow(s)
 switch(q.phase){
   case 'street':case 'crane':
     if(use)rescue(s,q.saved-6)
     else if(q.phase==='crane'&&age%112===74)hazard(s,'落岩',p,2.1,42,16)
     break
   case 'run':
     if(age===7)chime(s,'fall')
     q.front=Math.min(24,-10+age*.102)
     if(q.front>p.x&&age%24===0)hurt(s,18)
     if(age%58===12)hazard(s,'落岩',p,2.1,40,18)
     if(use&&p.hp)rescue(s,2)
     break
   case 'escort':
     counterplay(s,hit);escort(s);break
   case 'fight':
     counterplay(s,hit);fight(s);break
   case 'power':
     if(use)take(s,supply,26)
     else if(!q.live&&p.weapon===26&&near(s,supply)&&k&(2<<17)&&
       s.weaponState.cool===s.weaponState.duration&&s.events.some(e=>e.kind==='slash'&&e.empowered)){
       q.live=t;s.armory=[26];s.cadence=null;chime(s,'relay')
       signal(s,supply,'storm',4)
       say(s,'你','雷弧，你替我送他们上去。')
     }else if(!q.live){
       // No target lock or facing required. A missed discharge gets a fast retry.
       s.weaponState.cool=Math.min(24,s.weaponState.cool)
       if(age===111)say(s,'柏叔','站进金圈，用雷弧的七连天雷给电座充能！')
       if(age%120===114)hazard(s,'落岩',p,2,41,15)
     }
     break
   case 'ice':
     if(use)take(s,rail,24)
     else if(t>=q.breaks){s.done='time';q.reason='断轨坍塌。雷弧接电后，赶去另一端用霜弦封轨。'}
     else if(age%51===10)hazard(s,'落岩',p,2.18,38,21)
     break
   case 'farewell':
     if(age===44)chime(s,'whistle')
     if([61,77,91,103,113,121,128,134,140,146,152,158].includes(age))chime(s,'wheels',{x:61+(age-61)*.234,z:-10.3})
     if(age===177){chime(s,'fall',rail);signal(s,rail,'ice',4.7)}
     if(age===96)say(s,'小满 · 车窗里','九盏……爸！你那盏怎么还在下面？')
     if(age===193)say(s,'米索斯 · 井底','小满，饭还热吗？')
     if(age===286){
       phase(s,'now','北井站遗址','这么多年，北井的雪，还是从井底往上落。')
       Object.assign(p,{x:60,z:4,hp:p.max,angle:2.56,roll:0})
     }
     break
   case 'now':
     if(use){
       phase(s,'echo','你','霜弦。雷弧。原来你们也在等他收工。')
       signal(s,scar,'ice',4)
     }
     break
   case 'echo':
     if([28,48,78].includes(age)){signal(s,scar,'storm',2.9);chime(s,'answer',scar)}
     if(age===86)say(s,'两道剑鸣','声音一路沉进第五层。接着，那个人又敲了三下。')
     if(age===195)s.done='win'
     break
 }
 if(s.done)return
 resolve(s,hit,hurt)
 if(!p.hp){
   s.done='dead';q.reason=q.phase==='run'?'熔潮淹没了栈桥。跟紧金色路标，翻滚穿过落岩。':'没能躲过最后一击。离开红圈，或翻滚反击。'
 }
}
export function prologueResult(s){
 const q=s.prologue,success=s.done==='win'
 return {success,seconds:Math.ceil(s.tick/HZ),chapter:chapters[q.phase],saved:q.saved,total:9,
   train:q.train,reason:q.reason||'',ending:success?'九盏灯上了车。守灯人小满仍在等第十盏。两把剑的回声来自第五层的赤曜天炉。':''}
}
export function replayPrologue(log){
 if(!Array.isArray(log)||!log.length||log.length>chapterLength)throw Error('序章记录无效')
 const s=createPrologue()
 for(const pair of log){
   if(!Array.isArray(pair)||pair.length!==2)throw Error('序章记录无效')
   const [k,n]=pair
   if(!Number.isInteger(n)||n<1||n+s.tick>chapterLength||
     !(validInput(k)||[weaponInput(24),weaponInput(26)].includes(k)))throw Error('序章输入无效')
   for(let j=0;j<n;j++){
     if(s.done)throw Error('序章已经结束')
     step(s,k)
   }
 }
 if(!s.done)throw Error('序章尚未结束')
 return s
}
