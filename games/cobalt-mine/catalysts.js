import {distance,walkable} from './map.js'

// IDs are carried by the expedition ticket. Only the selection is saved.
export const catalysts=[
 ['夺火镜','翻滚或挥刀起手的 5 帧内，夺取 3 米内的敌弹，沿原路射回贯穿弹。','armor','#86e7ff','镜背刻着一排弹孔。每个孔都朝着镜外。'],
 ['爆破索','翻滚沿途埋下三节导火索，从起点依次爆炸。每节对 2.5 米内的敌人造成 42 伤害。','roll','#ff9962','领班扯断了最后一根引线，才让整队人赶在塌方前跑出矿道。'],
 ['血珀','半血以下或刚好半血时，近战命中汲取 4 米内每个敌人 36 点生命，每名回复 10 点，最多回复 30 点。冷却 3 秒。','heart','#ff7392','医师把自己的脉搏封进红石。直到今天，它仍会跟着伤员的心跳加快。'],
 ['雷浆瓶','饮药后献出 24 生命，最低留 1 点。接下来 4 秒，雷云跟着你，向 7 米内最近的敌人落下十次雷击。','heal','#d1a7ff','井下没有雷雨。老药师却坚持每一瓶都要塞上软木。'],
 ['棘轮匣','每三次近战命中，自动连射五支贯穿矢。转动准心可扫射，不耗弩矢。一次挥砍只计一次。','bow','#ffd06a','手柄每砸中一次铁砧，匣里的第五根簧片就绷得更紧。'],
 ['藏锋鞘','主射三次后，下次翻滚沿路拔刀斩，每名敌人最多受到一次 94 点伤害。','sword','#9bffda','刀匠没有留下刀。他说弓手需要的是一个出鞘的时机。'],
 ['直轨钟','连续直行 0.8 秒，向前撞出 5 米冲击波，造成 62 伤害并震退小怪。急转、翻滚或停步会重置。','ore2','#6ee9ff','空车沿直轨滑过第十二根枕木，废井的下班钟就会响。'],
 ['伏雷箱','开箱在附近可落脚处布下至多三枚地雷，守候 12 秒。敌人靠近时爆炸，造成 80 范围伤害。再开箱会重布。','chest','#ffc174','这把锁从来不防盗。它等的是跟在开锁人身后的脚步。'],
 ['牵星砂','翻滚消耗 30 能量，在瞄准方向 5 米内造出引力井，连续四次牵引附近敌人并造成伤害。首领只受伤。','ore3','#c7a0ff','测量员一直找不到北方，直到他发现罗盘正在指向兜里的一撮沙。'],
 ['撞岩钉','第三斩命中把敌人击退 4 米。撞墙追加 96 伤害并眩晕 1 秒。首领原地受到 52 伤害。','ore4','#ff8654','旧矿道的墙上留着一串钉帽，沿着它们可以摸回铁匠铺。'],
 ['荧苔床','每击败三名敌人，脚下长出持续 4 秒的药苔。留在 3 米内，每半秒恢复 5 生命。','ore1','#a2ff93','矿工们从不踩掉路边的绿光。那是先遣队为归途留的床。'],
 ['冰裂星','满能量震荡向八方放出冰脊。冰脊碰壁或走满 7 米就炸开，冻结小怪。每个敌人最多受两次 56 伤害。','burst','#a4dcff','霜井最深处的裂缝都从同一个脚印向外延伸。']
].map(([name,desc,icon,color,story])=>({name,desc,icon,color,story}))

function selected(s){
 const x=s.expedition,id=x?.catalyst
 return x?.crystal===1&&Number.isInteger(id)&&id>=0&&id<catalysts.length?id:-1
}
const total=s=>s.kills[0]+s.kills[1]+s.kills[2]
const point=({x,z})=>({x,z})
const aim=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const alive=e=>e.hp>0&&!e.ward
const seconds=t=>Math.ceil(t/30)+'秒'
function ring(s,o,element,value,from){
 s.events.push({kind:'element',proc:true,x:o.x,z:o.z,element,value,fromX:from?.x,fromZ:from?.z})
}
function notice(s,value){
 s.events.push({kind:'encounter',...point(s.p),proc:true,value})
}
// Never teleport a victim or sample a landing on the far side of cover.
// The moving body needs clearance. A ray follows the ordinary bolt path.
function trace(s,o,a,n,pad=0){
 const dx=Math.sin(a),dz=Math.cos(a),steps=Math.ceil(n/.125)
 let x=o.x,z=o.z
 for(let i=1;i<=steps;i++){
   const u=o.x+dx*n*i/steps,v=o.z+dz*n*i/steps
   if(!walkable(s.m,u,v,pad))return {x,z,blocked:true}
   x=u;z=v
 }
 return {x,z,blocked:false}
}
function near(s,o,r,fn){
 for(const e of s.foes)if(alive(e)){
   const d=distance(o,e)
   if(d<=r&&!trace(s,o,aim(o,e),d).blocked)fn(e,d)
 }
}
function move(s,e,a,n){
 const q=trace(s,e,a,n,.38)
 e.x=q.x;e.z=q.z
 return q.blocked
}
function stun(e,n){
 if(e.tag==='boss')return
 e.stun=Math.max(n,e.stun||0);e.wind=0
}
function fire(s,shot,o,a,power){
 const b=shot(s,o,a,true,power,true,true)
 b.machine=true;b.limit=6;b.struck=[];b.owner=s.p.slot
 // A secondary projectile must not count as a manual attack on the seal.
 ring(s,o,'steel',.72)
}
function ice(s,hit){
 const seen=new Map()
 for(let i=0;i<8;i++){
   const o=trace(s,s.p,i*Math.PI/4,7)
   ring(s,o,'ice',2.95,s.p)
   near(s,o,2.95,e=>{
     const n=seen.get(e)||0
     if(n>=2)return
     seen.set(e,n+1)
     stun(e,36);hit(s,e,56,'catalyst',true,aim(o,e))
   })
 }
}

export function stepCatalyst(s,hit,shot){
 const id=selected(s)
 if(id<0||s.done||s.p.hp<=0)return
 const {p,tick:t,events}=s
 let v=s.catalystState
 // Activating on a chest also works on a ticket restored after opening it.
 if(!v&&!s.opened&&!events.some(e=>e.kind==='chest'&&!e.proc))return
 if(v?.tick===t)return
 if(!v||v.id!==id||v.floor!==s.floor||v.wave!==s.spar?.wave){
   const first=!v
   v=s.catalystState={id,floor:s.floor,wave:s.spar?.wave,n:0,kills:total(s)}
   if(first)notice(s,'矿心点亮 · '+catalysts[id].name)
 }
 v.tick=t
 // Snapshot input events before emitting any damage, kills or secondary FX.
 let dash,chest,slash,heal,burst,landed
 const struck=[]
 for(const e of events){
   if(e.departed||e.proc)continue
   if(e.kind==='dash')dash=e
   if(e.kind==='chest')chest=e
   if(e.kind==='heal')heal=e
   if(e.kind==='burst')burst=e
   if(e.kind==='slash')slash=e
   if(e.kind==='hit'&&e.source==='slash'){landed=true;struck.push(e.id)}
 }
 const harm=(o,e,n)=>hit(s,e,n,'catalyst',true,aim(o,e))
 switch(id){
 case 0:{
   if(dash||slash)v.until=t+5
   if(t<v.until){
     const end=s.shots.length
     for(let i=0;i<end;i++){
       const b=s.shots[i]
       if(b.friendly||b.defused||distance(p,b)>3||trace(s,p,aim(p,b),distance(p,b)).blocked)continue
       b.defused=true;v.n++
       fire(s,shot,b,Math.atan2(-b.vx,-b.vz),48)
       ring(s,b,'steel',1.2,p)
     }
   }
   break
 }
 case 1:{
   if(dash){v.path=[point(dash)];v.start=t}
   if(!v.path)break
   const age=t-v.start
   if(age===3||age===7)v.path.push(point(p))
   if(age===0||age===3||age===7)ring(s,v.path.at(-1),'fire',.82)
   if(age===12||age===17||age===22){
     const o=v.path.shift()
     ring(s,o,'fire',2.5);near(s,o,2.5,e=>harm(o,e,42))
     if(!v.path.length)delete v.path
   }
   break
 }
 case 2:{
   if(!landed||p.hp*2>p.max||v.until>t)break
   let count=0
   near(s,p,4,e=>{count++;ring(s,e,'blood',1,p);harm(p,e,36)})
   if(count){
     const n=Math.min(30,count*10,p.max-p.hp)
     p.hp+=n;v.until=t+90
     ring(s,p,'blood',4);notice(s,'血珀 · 生命 +'+n)
   }
   break
 }
 case 3:{
   if(heal){
     const cost=Math.min(24,p.hp-1)
     p.hp-=cost;v.until=t+120
     notice(s,'雷云随行 · 生命 −'+cost)
   }
   if(t<v.until&&(v.until-t)%12===0){
     let target,r=7
     near(s,p,r,(e,d)=>{if(d<=r){target=e;r=d}})
     ring(s,target||p,'storm',target?1.6:.8,p)
     if(target)harm(p,target,27)
   }
   break
 }
 case 4:{
   if(landed&&++v.n===3){
     v.n=0;v.start=t;v.left=5;notice(s,'棘轮匣 · 转向扫射')
   }
   if(v.left&&(t-v.start)%3===0){
     fire(s,shot,p,p.angle,28);v.left--
   }
   break
 }
 case 5:{
   if(v.n<3&&s.shots.some(b=>b.friendly&&!b.side&&!b.machine&&b.life===26)){
     if(++v.n===3)notice(s,'藏锋 · 翻滚拔刀')
   }
   if(dash&&v.n===3){v.n=0;v.cut=[]}
   if(!p.roll){delete v.cut;break}
   if(v.cut){
     if(p.roll%2===0)ring(s,p,'wind',1.85)
     near(s,p,1.85,e=>{
       if(!v.cut.includes(e.id)){v.cut.push(e.id);harm(p,e,94)}
     })
   }
   break
 }
 case 6:{
   const d=v.last?distance(v.last,p):0
   if(!p.walk||p.roll||d<.1||d>.27)v.n=0
   else{
     const a=aim(v.last,p)
     if(!v.n||Math.cos(a-v.course)<.91){v.course=a;v.n=0}
     if(++v.n===24){
       v.n=0
       const dx=Math.sin(a),dz=Math.cos(a)
       ring(s,trace(s,p,a,4),'wind',2.3,p)
       near(s,p,5,e=>{
         const x=e.x-p.x,z=e.z-p.z
         if(x*dx+z*dz<=0||Math.abs(x*dz-z*dx)>1.8)return
         if(e.tag!=='boss')move(s,e,a,2)
         harm(p,e,62)
       })
     }
   }
   v.last=point(p)
   break
 }
 case 7:{
   if(chest){
     v.mines=[];v.start=t
     for(let i=0;i<3;i++){
       const q=trace(s,chest,p.angle+i*2*Math.PI/3,2.3)
       if(distance(q,chest)>.65)v.mines.push(q)
     }
   }
   if(!v.mines?.length)break
   if(t-v.start>=360){v.mines=[];break}
   for(let i=v.mines.length-1;i>=0;i--){
     const o=v.mines[i]
     let trigger=false
     if(t-v.start>=10)near(s,o,1.75,()=>trigger=true)
     if(trigger){
       ring(s,o,'fire',3);near(s,o,3,e=>harm(o,e,80))
       v.mines.splice(i,1)
     }else if((t-v.start)%24===0)ring(s,o,'light',.78)
   }
   break
 }
 case 8:{
   if(dash&&p.charge>=30){
     p.charge-=30;v.well=trace(s,dash,p.angle,5);v.start=t
     notice(s,'牵星 · 能量 −30')
   }
   if(v.well&&(t-v.start)%6===0){
     const o=v.well
     ring(s,o,'void',4.7)
     near(s,o,4.7,(e,d)=>{
       if(e.tag!=='boss'&&d>.85)move(s,e,aim(e,o),Math.min(1.1,d-.85))
       harm(o,e,19)
     })
     if(t-v.start>=18)delete v.well
   }
   break
 }
 case 9:{
   if(p.combo!==3||!landed)break
   for(const e of s.foes)if(alive(e)&&struck.includes(e.id)){
     if(e.tag==='boss'){ring(s,e,'steel',2.3);harm(p,e,52)}
     else if(move(s,e,aim(p,e),4)){
       stun(e,30);ring(s,e,'fire',2.1);harm(p,e,96)
     }else ring(s,e,'wind',1.3,p)
   }
   break
 }
 case 10:{
   // Projectiles can kill in worldStep, after this hook. Read the committed
   // kill counters next tick, without keeping enemy objects between floors.
   const kills=total(s)
   v.n+=Math.max(0,kills-v.kills);v.kills=kills
   if(v.n>=3){
     v.n%=3;v.bed=point(p);v.until=t+120
     notice(s,'荧苔生长 · 留在绿圈回血')
   }
   if(v.bed&&t<v.until&&(v.until-t)%15===0){
     ring(s,v.bed,'venom',3)
     if(distance(p,v.bed)<=3&&!trace(s,v.bed,aim(v.bed,p),distance(p,v.bed)).blocked)p.hp=Math.min(p.max,p.hp+5)
   }
   break
 }
 case 11:if(burst)ice(s,hit);break
 }
}

export function catalystHint(s){
 const id=selected(s),v=s.catalystState,t=s.tick
 if(id<0)return ''
 if(v?.id!==id)return '首箱激活'
 const left=v.until-t
 switch(id){
 case 0:return left>0?'夺火中':'反射 '+v.n+' 发'
 case 1:return v.path?'引爆 '+v.path.length+' 节':'翻滚布索'
 case 2:return left>0?'血珀 '+seconds(left):s.p.hp*2<=s.p.max?'近斩汲血':'半血汲血'
 case 3:return left>0?'雷云 '+seconds(left):'饮药唤雷'
 case 4:return v.left?'连弩 '+v.left+' 发':'棘轮 '+v.n+'/3'
 case 5:return v.n===3?'翻滚拔刀':'藏锋 '+v.n+'/3'
 case 6:return '直行 '+v.n+'/24'
 case 7:return v.mines?.length?'伏雷 '+v.mines.length+' 枚':'开箱布雷'
 case 8:return v.well?'牵引中':'引力 '+Math.min(30,s.p.charge)+'/30'
 case 9:return s.p.comboWindow&&s.p.combo===2?'下击撞墙':'三斩撞墙'
 case 10:return left>0?'药苔 '+seconds(left):'荧苔 '+v.n+'/3'
 case 11:return '冰裂 '+s.p.charge+'/100'
 }
}
