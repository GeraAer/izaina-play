// One contract per expedition. Every check runs on simulation ticks in both
// the client and the authoritative replay. The bounty never changes ranking.
import {distance,roomAt} from './map.js'
export const objectives=[
 ['第一桶金','打开 2 个宝箱',2],
 ['清道夫','击败 6 名敌人',6],
 ['丢失的钥匙','从精英房搜出宝箱',1],
 ['熄灭炉心','击败本层首领',1],
 ['遗嘱','开启首领秘藏',1],
 ['巡灯人','走入 5 个不同房间',5],
 ['失联信号','到达两个不同的蓝门，靠近门心即可',2],
 ['猎弓行动','击败两名凿岩射手',2],
 ['以战养战','释放两次满能量震荡',2],
 ['敲钟人','前往精英房，清掉该房间的全部守卫',1],
 ['冬夜守望','在本层连续生存 45 秒',45],
 ['危险货运','在本层搜箱后，带着货物穿过另外两个房间',2]
]
export const anomalies=[
 ['矿震','每 10 秒脚下落石，红圈蓄满前离开。',3],
 ['铁皮','每层的所有敌人最大生命提高 30%。',3],
 ['逆流','每秒流失 4 点能量，每次击杀补回 25 点。',3],
 ['盐雾','生命高于一半时，每 5 秒流失 3 点生命。',3],
 ['借命','最大生命减少 25%，击杀恢复 12 生命。',3],
 ['弦断','出发时没有弩矢，击杀额外得到 3 支弩矢。',2],
 ['空瓶','出发时没有药剂，每搜一个宝箱补给一瓶。',2],
 ['余烬','击杀会在尸体旁引发延迟爆炸，红圈蓄满前离开。',4],
 ['反冲','每次翻滚会消耗最多 20 能量，恢复 2 生命。',2],
 ['追魂','每 8 秒唤醒身边受伤的敌人，回复其最大生命的 12%。',3],
 ['封印','开箱时扣除 6 生命，最低剩 1，并充满震荡能量。',2],
 ['饥火','每 6 秒损失 1 支弩矢，最多换回 4 生命。',2],
 ['雷云','震荡时脚下出现延迟雷击，手弩齐射获得 5 能量。',3],
 ['硬仗','精英与首领生命提高 60%，普通敌人生命降低 20%。',4],
 ['夺灯','怪物攻击造成伤害时会清空能量，开箱补充 50 能量。',3]
]
export const count=5*objectives.length*anomalies.length
export const validContract=id=>Number.isInteger(id)&&id>=0&&id<count
export const numberOf=(floor,task,mod)=>((floor-1)*objectives.length+task)*anomalies.length+mod
export function contract(id){
 if(!validContract(id))return null
 const mod=id%anomalies.length,index=Math.floor(id/anomalies.length)
 const task=index%objectives.length,floor=1+Math.floor(index/objectives.length)
 const [name,desc,target]=objectives[task],[hazard,detail,bonus]=anomalies[mod]
 return {id,floor,task,mod,name,desc,target,hazard,detail,reward:floor*2+bonus}
}
function notice(s,value){
 s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value})
}
function prepare(s,h){
 h.zone=s.floor;h.traps=[];h.time=0
 if(h.once[h.zone])return
 h.once[h.zone]=true
 if(h.mod===1||h.mod===13)for(const e of s.foes){
   const multi=h.mod===1?1.3:(e.tag==='elite'||e.tag==='boss'?1.6:.8)
   e.hp=Math.round(e.hp*multi);e.max=Math.round(e.max*multi)
 }
}
export function beginHunt(s,id){
 const config=contract(id)
 if(!config)return
 const h=s.hunt={...config,ones:[],once:[],traps:[],progress:0,loaded:false,complete:false}
 const p=s.p
 if(h.mod===4)p.hp=p.max=Math.round(.75*p.max)
 if(h.mod===5)p.arrows=0
 if(h.mod===6)p.med=0
 prepare(s,h)
}
function warn(s,source,r,damage,delay){
 s.hunt.traps.push({x:source.x,z:source.z,r,damage,delay,fire:s.tick+delay})
}
function hazard(s,h,hurt){
 const {p,tick,events}=s
 if(s.done)return
 const heal=n=>{if(p.hp>0)p.hp=Math.min(p.max,p.hp+n)}
 const gain=n=>{p.charge=Math.min(100,p.charge+n)}
 const has=kind=>events.some(e=>!e.departed&&!e.proc&&e.kind===kind)
 switch(h.mod){
  case 0:if(tick%300===240)warn(s,p,3.5,19,60);break
  case 2:
   if(tick%30===0)p.charge=Math.max(0,p.charge-4)
   for(const e of events)if(e.kind==='kill')gain(25)
   break
  case 3:if(tick%150===0&&p.hp>p.max/2)p.hp=Math.max(Math.ceil(p.max/2),p.hp-3);break
  case 4:for(const e of events)if(e.kind==='kill')heal(12);break
  case 5:for(const e of events)if(e.kind==='kill')p.arrows+=3;break
  case 6:if(has('chest'))p.med++;break
  case 7:for(const e of events)if(!e.departed&&e.kind==='kill')warn(s,e,2.35,11,42);break
  case 8:if(has('dash')){p.charge=Math.max(0,p.charge-20);heal(2)}break
  case 9:
   if(tick%240===0){
    let n=0
    for(const e of s.foes)if(e.hp>0&&e.hp<e.max&&distance(p,e)<11){
      e.hp=Math.min(e.max,e.hp+Math.ceil(e.max*.12));n++
    }
    if(n)notice(s,'追魂 · '+n+' 名敌人恢复生命')
   }
   break
  case 10:if(has('chest')){p.hp=Math.max(1,p.hp-6);gain(100)}break
  case 11:if(tick%180===0&&p.arrows>0){p.arrows--;heal(4)}break
  case 12:if(has('burst'))warn(s,p,4.15,24,51);if(has('bolt'))gain(5);break
  case 14:if(has('ouch'))p.charge=0;if(has('chest'))gain(50);break
 }
 for(let i=h.traps.length-1;i>=0;i--){
   const t=h.traps[i]
   if(t.fire>tick)continue
   h.traps.splice(i,1)
   if(distance(t,p)<t.r)hurt(s,t.damage,p,null,{...t,reason:h.name,tip:h.detail})
   events.push({kind:'slam',x:t.x,z:t.z,value:t.r})
   if(!p.hp){s.done='dead';return}
 }
}
function visit(h,id){
 if(!h.ones.includes(id)){h.ones.push(id);h.progress++}
}
export function stepHunt(s,hurt){
 const h=s.hunt
 if(h.zone!==s.floor)prepare(s,h)
 hazard(s,h,hurt)
 if(h.complete||h.floor!==s.floor||s.done==='dead')return
 const {m,p,foes}=s
 const here=roomAt(m,p),inside=here&&Math.max(Math.abs(here.x-p.x),Math.abs(here.z-p.z))<9.5
 switch(h.task){
 case 0:case 2:case 4:
   for(const c of m.chests)if(c.open&&(h.task===0||(h.task===2?c.rich:c.royal)))visit(h,m.chests.indexOf(c))
   break
 case 1:case 3:case 7:
   for(const e of s.events)if(!e.departed&&e.kind==='kill'&&(h.task===1||e.tag===(h.task===3?'boss':'bow')))h.progress++
   break
 case 5:if(inside)visit(h,here.id);break
 case 6:for(const g of m.gates)if(distance(p,g)<2.7)visit(h,g.room);break
 case 8:if(s.events.some(e=>!e.departed&&!e.proc&&e.kind==='burst'))h.progress++;break
 case 9:if(inside&&here.kind==='elite'&&!foes.some(e=>e.room===here.id&&e.hp>0))h.progress=1;break
 case 10:h.progress=Math.floor(++h.time/30);break
 case 11:
   if(!h.loaded&&inside&&s.events.some(e=>!e.departed&&e.kind==='chest')){
     h.loaded=true;h.ones.push(here.id);notice(s,'已装货 · 穿过另外两个房间')
   }
   if(h.loaded&&inside)visit(h,here.id)
   break
 }
 if(h.progress>=h.target){
   h.complete=true;h.progress=h.target
   notice(s,'悬赏达成 · 从任一层蓝门撤离')
 }
}
export function huntResult(s){
 return s.hunt?{contract:s.hunt.id,fulfilled:s.done==='win'&&s.hunt.complete}:{}
}
