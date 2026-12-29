import {walkable,distance} from './map.js'
import {catchSeaArt} from './sea-arts.js'

// All three fights use the ordinary hit, dodge, parry and projectile paths.
// Only the current boss owns the timeline. Nothing is kept on the deck or
// player, and the presentation reads the very same locked lines and circles.
const {PI,sin,cos,atan2}=Math,tau=2*PI
const aim=(from,to)=>atan2(to.x-from.x,to.z-from.z)
const xy=o=>({x:o.x,z:o.z})
const offset=(o,a,d)=>({x:o.x+sin(a)*d,z:o.z+cos(a)*d})
const clamp=x=>Math.max(0,Math.min(1,x))
const names=['','裂帆舰长','雨巷裁缝','食星冕']
const announce=(s,e,value)=>s.events.push({kind:'encounter',...xy(e),value})
const cue=(s,i)=>s.events.push({kind:'seaCue',i,...xy(s.p)})
const fx=(s,o,element,value)=>s.events.push({kind:'element',...xy(o),element,value,proc:true})
function strike(s,e,hurt,n,o,move,tip){
 if(e.hp<=0||s.p.hp<=0)return
 hurt(s,n,s.p,e,{...xy(o),reason:names[e.star]+' · '+move,tip})
}
function phase(q,key,duration){
 q.phase=key;q.duration=q.left=duration
}
function recover(s,e,q,n,multiplier,next,text){
 q.bonus=multiplier;q.next=next;q.passed=true
 if(e.starPlate){e.starPlate.room=.065*e.max;e.starPlate.flash=0}
 phase(q,'open',n)
 // The core copies the miner's position once. Moving clear of the
 // impression leaves the opening intact and banks a free dodge.
 if(e.star===3&&s.expedition?.shipPact&&n>=36){
   q.imprint={...xy(s.p),r:2.1,left:28,delay:28,tint:'#ff644e'}
 }
 fx(s,e,'wind',1.85)
 if(text)announce(s,e,text)
}
// Both the centre of a charging enemy and the barrel of a gun stop before
// solid cover. The extra deck bound also applies to maps with open exits.
function clear(m,x,z,pad){
 return (!pad||Math.max(Math.abs(x),Math.abs(z))<=10.5-pad)&&walkable(m,x,z,pad)
}
function line(m,o,a,max,r,pad=0){
 const dx=sin(a),dz=cos(a),n=Math.ceil(max/.14)
 let length=0,blocked=false
 for(let j=1;j<=n;j++){
   const d=max*j/n
   if(!clear(m,o.x+d*dx,o.z+d*dz,pad)){blocked=true;break}
   length=d
 }
 return {...xy(o),dx,dz,a,r,length,blocked}
}
function at(l,d){return {x:l.x+l.dx*d,z:l.z+l.dz*d}}
function touches(p,l){
 const x=p.x-l.x,z=p.z-l.z,along=x*l.dx+z*l.dz
 return l.length>0&&along>=0&&along<=l.length&&Math.abs(x*l.dz-z*l.dx)<=l.r
}
function advance(s,e,q){
 const a=aim(e,s.p),d=distance(e,s.p),goal=e.star===1?3.6:e.star===2?2.8:3.35
 e.angle=a
 if(d<goal)return
 const speed=(e.star===1?.118:e.star===2?.153:.139)*(e.coldUntil>s.tick?.6:1)
 // Slide past a bollard without dropping a grounded boss through the deck.
 for(const turn of [0,.78,-.78,1.53,-1.53]){
   const x=e.x+sin(a+turn*q.side)*speed,z=e.z+cos(a+turn*q.side)*speed
   if(!clear(s.m,x,z,.55))continue
   e.x=x;e.z=z;e.walk=true;e.step=(e.step||0)+.29
   break
 }
}

// The captain locks both independently swivelled cannons at one crossing.
// A player who gets behind him before the rush bypasses the frontal plates.
function cannons(s,e,q){
   e.angle=aim(e,s.p)
   const target=offset(e,e.angle,Math.max(2.65,distance(e,s.p)))
   q.lanes=[]
   for(const k of [-1,1]){
     const shoulder=offset(e,e.angle+k*PI/2,1.52)
     const pivot=offset(shoulder,e.angle,.87)
     const a=aim(pivot,target),tip=offset(pivot,a,.95)
     // Nothing leaves a muzzle embedded in a mast or beyond the rail.
     const reach=line(s.m,e,aim(e,tip),distance(e,tip),0)
     const l=line(s.m,tip,a,14.79,.66)
     if(reach.blocked)l.length=0
     l.side=k
     q.lanes.push(l)
   }
   phase(q,'aim',e.hp>e.max*.5?36:29)
}
function fire(s,e,q,shot){
 for(const l of q.lanes)if(l.length>.29){
   const b=shot(s,l,l.a,false,13)
   if(b){
     b.life=Math.min(b.life??52,1+Math.floor(l.length/.29))
     if(b.origin)Object.assign(b.origin,{reason:'裂帆舰长 · 交叉炮',tip:'横移避开两道炮线，再绕到舰长背后。'})
   }
   fx(s,l,'fire',.81)
 }
 e.strike=7
}
function brace(s,e,q){
 e.angle=aim(e,s.p)
 q.lane=line(s.m,e,e.angle,Math.min(14,distance(e,s.p)+2.2),1.46,.62)
 q.contact=false
 if(s.seaArts)q.armed=false
 phase(q,'brace',e.hp>e.max*.5?33:26)
}
export function captainLight(q){
 return q.phase==='brace'&&q.left<=17||q.phase==='rush'&&!q.contact
}
function readyRam(s,e,q){
 const p=s.p
 if(p.roll){q.armed=false;return}
 // The last held angle preserves keyboard lock-on when releasing J
 // hands the reticle back to a stationary mouse. A release can catch
 // the ram OR an ordinary strike, never both.
 if(p.grip===8){q.heldAngle=p.angle;q.heldAt=s.tick}
 if(!captainLight(q)||q.armed||p.guardEnd!==s.tick+5||p.guardFloor!==s.floor)return
 const a=aim(p,e)
 if(cos(p.guardAngle-a)<.29&&!(q.heldAt===s.tick-1&&cos(q.heldAngle-a)>=.29))return
 q.armed=true;p.guardEnd=0
 fx(s,s.p,'wind',1.12)
}
function captain(s,e,q,hurt,shot,awardDeflect){
 switch(q.phase){
 case 'aim':
   if(!q.left){
     fire(s,e,q,shot)
     phase(q,'salvo',e.hp>e.max*.5?22:33)
   }
   break
 case 'salvo':
   if(!q.left)brace(s,e,q)
   else if(q.left%11===0)fire(s,e,q,shot)
   break
 case 'brace':
   if(s.seaArts&&q.left===17)cue(s,0)
   if(!q.left)phase(q,'rush',Math.max(1,Math.ceil(q.lane.length/.49)))
   break
 case 'rush':{
   const l=q.lane,d=l.length*(1-q.left/q.duration)
   e.x=l.x+l.dx*d;e.z=l.z+l.dz*d;e.walk=true;e.step+=.44
   if(!q.contact&&distance(e,s.p)<=l.r){
     if(q.armed&&awardDeflect){
       q.contact=true;q.breakAt=s.tick
       recover(s,e,q,69,2,'advance')
       awardDeflect(s,l.a+PI)
       catchSeaArt(s,e)
       return
     }
     q.evaded=!!(s.p.roll||s.p.immune||s.p.parry)
     strike(s,e,hurt,24,e,'撞角','等红线停住，向两侧横移或翻滚。')
     // Rolling or parrying through the ram also resolves the pass once.
     q.contact=true
   }
   if(!q.left&&e.hp>0){
     const miss=!q.contact||q.evaded
     fx(s,e,'fire',1.62)
     if(l.blocked)recover(s,e,q,62,2,'advance','撞碎甲板 · 破甲双倍伤害')
     else if(miss)recover(s,e,q,47,1.75,'advance','撞角落空 · 追击舰长')
     else recover(s,e,q,23,1.2,'advance')
   }
   break
 }
 }
}

// The web is pinned at the miner's position when the loom closes. Rolling
// across a live thread unspools the whole loom before the needles can fall.
function weave(s,e,q){
 e.angle=aim(e,s.p)
 q.lanes=[]
 const n=e.hp<e.max*.5?3:2
 for(let i=0;i<n;i++){
   const a=e.angle+PI*(i+.5)/n
   const left=line(s.m,s.p,a+PI,6.7,.63),right=line(s.m,s.p,a,6.7,.63)
   q.lanes.push({...right,...at(left,left.length),length:left.length+right.length})
 }
 if(s.seaArts){
   q.knot={...xy(s.p),born:s.tick};q.rupture=null
   cue(s,1)
   fx(s,s.p,'light',1.7)
 }
 phase(q,'weave',n===2?56:48)
}
function pounce(s,e,q){
 e.angle=aim(e,s.p)
 q.leap=line(s.m,e,e.angle,Math.min(13,distance(e,s.p)+.55),2.64,.52)
 q.land=at(q.leap,q.leap.length)
 phase(q,'leap',38)
}
function drop(s,e,o,hurt,r,damage,fall){
 fx(s,o,fall?'void':'storm',r)
 if(distance(o,s.p)<=r)strike(s,e,hurt,damage,o,fall?'陨星':'落针',fall?'带着落星标记靠近星核，再离开红圈。':'金线亮起时翻滚切线，或横移避开落针。')
}
function tailor(s,e,q,hurt){
 switch(q.phase){
 case 'weave':{
   const p=s.p,l=q.lanes.find(l=>touches(p,l))
   if(l&&p.roll&&(!q.knot||s.forge.rollAt>q.knot.born)){
     for(const thread of q.lanes)for(const d of [0,thread.length])fx(s,at(thread,d),'wind',.92)
     recover(s,e,q,69,2,'leap',q.knot?'':'金线断裂 · 裁缝坠地')
     if(q.knot){
       q.rupture={...xy(p),at:s.tick}
       q.breakAt=s.tick
       p.dash=Math.min(p.dash,p.roll)
       catchSeaArt(s,e,q.rupture)
     }
   }else if(!q.left){
     q.passed=true
     if(l)strike(s,e,hurt,18,p,'收线','黄金丝交错时，朝任一条线翻滚。')
     if(e.hp<=0)return
     q.spots=[]
     phase(q,'sew',63)
   }
   break
 }
 case 'sew':{
   const age=q.duration-q.left
   if(age===1||age===16||age===31)q.spots.push({...xy(s.p),left:27,duration:27,r:1.92})
   for(const o of q.spots)if(--o.left===0)drop(s,e,o,hurt,o.r,15,false)
   if(!q.left)pounce(s,e,q)
   break
 }
 case 'leap':{
   const l=q.leap,f=clamp(1-q.left/16)
   const d=l.length*f*f*(3-2*f)
   e.x=l.x+l.dx*d;e.z=l.z+l.dz*d
   if(!q.left){
     fx(s,q.land,'venom',l.r)
     if(distance(s.p,q.land)<=l.r)strike(s,e,hurt,23,q.land,'织足坠击','跳开落点，等她落地再近身反击。')
     if(e.hp>0)recover(s,e,q,30,1.4,'advance')
   }
   break
 }
 }
}

// The three crowns add a new pattern on each molt. Meteor impacts can be
// deliberately led back to the exposed sun to cancel the rest of the rain.
function spokes(s,e,q,turn){
 q.lanes=[]
 for(let i=0;i<3;i++){
   const a=q.axis+i*tau/3+turn
   const l=line(s.m,e,a,10.8,.54)
   const start=at(l,Math.min(1.54,l.length))
   Object.assign(l,start);l.length=Math.max(0,l.length-1.54)
   q.lanes.push(l)
 }
}
function crownAttack(s,e,q){
 const choice=q.cycle++%q.form
 e.angle=aim(e,s.p)
 if(choice===0&&q.form===3){
   q.spots=[]
   phase(q,'rain',84)
 }else if(choice===q.form-2){
   q.axis=e.angle
   spokes(s,e,q,0)
   phase(q,'align',36)
 }else{
   q.inner=3.4;q.outer=9.25
   phase(q,'eclipse',43)
 }
}
function crown(s,e,q,hurt){
 switch(q.phase){
 case 'eclipse':{
   if(q.left)return
   const d=distance(e,s.p),inside=d<=q.inner
   if(!inside&&d<=q.outer)strike(s,e,hurt,25,e,'蚀环','冲进青色内圈，也可以退到红环外。')
   fx(s,e,'void',q.outer)
   if(e.hp>0)recover(s,e,q,inside?52:29,inside?2:1.35,'advance',inside?'踏入星眼 · 星核双倍受创':'')
   break
 }
 case 'align':
   if(!q.left){phase(q,'sweep',60);q.rest=0}
   break
 case 'sweep':
   spokes(s,e,q,q.side*(1-q.left/q.duration)*tau/3)
   if(q.rest)q.rest--
   if(!q.rest&&q.lanes.some(l=>touches(s.p,l))){
     strike(s,e,hurt,16,e,'回旋星芒','跟着光束转，或翻滚穿过星芒。')
     q.rest=16
   }
   if(!q.left&&e.hp>0)recover(s,e,q,40,1.65,'advance')
   break
 case 'rain':{
   const age=q.duration-q.left
   if(age===1||age===18||age===35||age===52){
     const mark={...xy(s.p),left:30,duration:30,r:2.38}
     if(s.seaArts){
       mark.linked=distance(mark,e)<=mark.r
       if(mark.linked&&!q.spots.some(o=>o.linked))cue(s,2)
     }
     q.spots.push(mark)
   }
   for(const o of q.spots)if(--o.left===0){
     drop(s,e,o,hurt,o.r,20,true)
     if(e.hp<=0)return
     if(distance(o,e)<=o.r){
       if(o.linked&&distance(o,s.p)>o.r){
         q.breakAt=s.tick
         recover(s,e,q,57,2,'advance')
         catchSeaArt(s,e,o)
       }else recover(s,e,q,57,2,'advance',o.linked?'星核受创 · 落星前出圈才能学会遗技':'陨星反噬 · 星核双倍受创')
       return
     }
   }
   if(!q.left)recover(s,e,q,26,1.25,'advance')
   break
 }
 }
}

export function stepStarboss(s,e,hurt,shot,awardDeflect){
 if(!e.star||e.hp<=0||s.p.hp<=0)return
 if(!e.astral){
   e.angle=aim(e,s.p)
   e.step=0;e.wind=0
   e.astral={form:1,cycle:0,side:1,began:s.tick,passed:false}
   phase(e.astral,'advance',41)
 }
 const q=e.astral
 q.prevX=e.x;q.prevZ=e.z;q.prevA=e.angle
 e.walk=false
 if(e.strike)e.strike--
 if(e.flash)e.flash--
 if(e.starPlate?.flash)e.starPlate.flash--
 // Fail open even if a new status or a long stun interrupts a cast.
 if(!q.passed&&s.tick-q.began>=240){
   recover(s,e,q,45,1.6,'advance','护甲过载 · 追击')
   return
 }
 if(e.stun){e.stun--;return}
 if(e.star===3&&q.passed&&q.form<3&&e.hp<=e.max*(q.form===1?.68:.34)&&q.phase!=='open'){
   q.form++;q.cycle=0;q.passed=false;q.began=s.tick
   phase(q,'morph',30)
   fx(s,e,'light',3.5)
   announce(s,e,q.form===2?'第二冕 · 星芒回旋':'末冕 · 陨星追身')
   return
 }
 if(s.seaArts&&e.star===1&&(q.phase==='brace'||q.phase==='rush'))readyRam(s,e,q)
 q.left--
 if(q.phase==='open'){
   if(q.imprint&&!--q.imprint.left){
     const spot=q.imprint
     q.imprint=null
     fx(s,spot,'fire',spot.r)
     if(distance(s.p,spot)<spot.r)strike(s,e,hurt,19,spot,'星蚀烙印','进青圈后还有一次烙印，红圈锁定后立即横移。')
     else {
       s.p.dash=0
       fx(s,s.p,'wind',.81)
       announce(s,e,'摆脱星蚀 · 翻滚已就绪')
     }
   }
   if(!q.left){
     q.side*=-1
     if(q.next==='leap')pounce(s,e,q)
     else phase(q,'advance',31)
   }
   return
 }
 if(q.phase==='morph'){
   if(!q.left)crownAttack(s,e,q)
   return
 }
 if(q.phase==='advance'){
   advance(s,e,q)
   if(!q.left){
     if(e.star===1)cannons(s,e,q)
     else if(e.star===2)weave(s,e,q)
     else crownAttack(s,e,q)
   }
   return
 }
 if(e.star===1)captain(s,e,q,hurt,shot,awardDeflect)
 else if(e.star===2)tailor(s,e,q,hurt)
 else crown(s,e,q,hurt)
}

export function starMultiplier(s,e,source,angle){
 const bonus=s.expedition?.shipPact&&s.voyage?.boons.includes(3)&&s.p.hp*2<s.p.max?1.35:1
 return bonus*armorAngle(s,e,source,angle)
}
function armorAngle(s,e,source,angle){
 const q=e.astral
 if(!q)return 1
 if(q.phase==='open')return q.bonus
 if(e.star===1&&(source==='slash'||source==='bolt'||source==='machine')){
   const a=source==='slash'||!Number.isFinite(angle)?aim(e,s.p):angle+PI
   const facing=cos(a-e.angle)
   return facing<-.22?1.6:facing>.45?.66:1
 }
 if(q.phase==='weave')return .72
 if(q.phase==='morph')return .65
 return 1
}

// Keep a volley useful without letting point-blank pellets skip a whole
// encounter. A full plate takes one heavy strike at full force. Under
// sustained fire the overflow still chips it, and each opening restores
// its capacity immediately. Tick arithmetic is independent of render FPS.
export function clampStar(s,e,damage){
 if(!e.star||damage<=0)return damage
 const t=s.tick,m=e.max,q=e.astral,open=q?.phase==='open'
 const frame=Math.max(1,Math.floor(m*.065))
 const plate=e.starPlate??={born:t,tick:t,used:0,room:frame,flash:0}
 if(plate.tick!==t){
   plate.room=Math.min(frame,plate.room+(t-plate.tick)*m*(open?.127:.044)/30)
   plate.tick=t;plate.used=0
 }
 const limited=Math.min(damage,Math.max(1,Math.floor(m*.05)),frame-plate.used)
 const overflow=Math.max(0,limited-plate.room)
 let amount=Math.min(limited,Math.max(1,Math.round(limited-overflow*.84)))
 const form=q?.form||1
 const locked=!q?.passed&&t-(q?.began??plate.born)<240
 // Each crown gets its own attack. Carry some damage into the next
 // crown during a successful counter rather than wasting the opening.
 let floor=locked?.22:0
 if(e.star===3)floor=locked?[0,.68,.34,.06][form]:q?.passed?[0,.49,.16,0][form]:0
 amount=Math.max(0,Math.min(amount,e.hp-Math.floor(m*floor)))
 plate.used+=amount
 plate.room=Math.max(0,plate.room-amount)
 if(amount<damage&&plate.flash<4){
   plate.flash=10
   if(!amount&&e.hp<=Math.floor(m*floor)&&!plate.prompted){
     plate.prompted=true
     announce(s,e,'护甲锁定 · '+starHint(s,e))
   }
 }
 return amount
}

export function starHint(s,e,pad,touch){
 if(!e?.star||e.hp<=0)return ''
 const q=e.astral,roll=touch?'翻滚':pad?'B':'空格'
 if(s.seaArts){
   const p=s.p,attack=touch?'主攻':pad?'RT':'J'
   if(q?.phase==='open'&&s.tick-q.breakAt<45)
     return e.star===1?'返舷炮 · 撞角反转 ×2':e.star===2?'金梭断 · 再滚追击 ×2':q.imprint?'落日印 · 离开烙印 ×2':'落日印 · 落星破核 ×2'
   switch(q?.phase){
    case 'salvo':return '迎着舰长按住 '+attack+' 等绿灯'
    case 'brace':case 'rush':
      if(q.armed)return '已架好 · 留在撞线上'
      if(p.guardReady>s.tick+1)return '未架住 · 横移避开撞角'
      if(p.grip<8)return '朝向舰长 · 按住 '+attack
      return captainLight(q)?'绿灯 · 迎面松开 '+attack:'按住 '+attack+' · 绿灯时松手'
    case 'weave':
      if(p.dash>q.left)return '翻滚未好 · 躲开金线'
      if(p.dash>1)return '翻滚还差 '+(p.dash/30).toFixed(1)+' 秒'
      return q.lanes.some(l=>touches(p,l))?'脚踩金线 · 现在按'+roll:'朝金线按'+roll+'切断'
    case 'morph':if(q.form===3)return '贴进星核 · 引陨星砸它';break
    case 'rain':{
      const locked=q.spots.find(o=>o.linked&&o.left>0)
      if(locked)return distance(p,locked)>locked.r?'已脱身 · 等落星破核':'星核锁定 · 快出红圈'
      return distance(p,e)<=2.38?'留在星核等红圈':'进青圈 · 引星砸核'
    }
    case 'advance':if(e.star===2)return '金线一亮 · 按'+roll+'剪断';break
   }
 }
 switch(q?.phase){
 case 'aim':case 'salvo':return '横移避双炮 · 绕背强攻'
 case 'brace':case 'rush':return '闪开撞角 · 诱它撞墙'
 case 'weave':return '按'+roll+'穿金线 · 断网破防'
 case 'sew':return '落针追身 · 不要停步'
 case 'leap':return '裁缝坠击 · 离开落点'
 case 'morph':return q.form===2?'第二冕 · 贴近星核':'末冕 · 引陨星砸星核'
 case 'eclipse':return '进青圈破核 · 躲开红环'
 case 'align':case 'sweep':return '贴近星核 · 避开旋转光束'
 case 'rain':return '引星砸核 · 再离开红圈'
 case 'open':return q.imprint?'离开烙印重置翻滚 · '+q.bonus+' 倍伤害':(e.star===1?'甲壳裂开':e.star===2?'裁缝落地':'星核敞开')+' · '+q.bonus+' 倍伤害'
 default:return e.star===1?'正面有甲 · 绕背强攻':e.star===2?'留好翻滚 · 等金线':'贴近星核 · 留心星环'
 }
}
