import {skyMap} from './skydeck.js'
import {distance} from './map.js'
export const chapters=['坠星号甲板','翡翠空港','蚀星天文台']
export const enemiesAtSea=['裂帆舰长','雨巷裁缝','食星冕']
export const atSea=['风帆','舷炮','船医','背水']
export const benefits=['翻滚冲散近身飞弹，回身震晕敌人','每第六次主攻命中召来一排炮弹','恢复 55 生命和一瓶药，击杀回复 8 点','半血以下对首领增伤 35%，不补给']
export const letters=[
 '货单上只有一行字。「送回失踪的星星。」箱子里却传来了敲门声。',
 '裁缝把一片夜空缝进了货箱。她说，只有用自己的影子换，才能把星星放出来。',
 '你在星盘上找到自己的名字。你挪开那根指针，矿井深处终于亮起了晨光。'
]
const note=(s,value)=>s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value})
const fx=(s,o,element,value)=>s.events.push({kind:'element',element,x:o.x,z:o.z,value})
export function boarding(s,i){
 const v=s.voyage??={seed:s.m.seed,cleared:0,boons:[],current:0,last:0}
 const m=s.m=skyMap(i,v.seed),p=s.p
 s.floor=i+1;s.bestFloor=1;s.channel=0;s.lockPin=null;s.nav=0;s.marker=null
 s.wave=0;s.encounters=null;s.shots=[]
 v.current=i;v.start=s.tick
 v.ports=[0,1,s.expedition?.shipPact&&v.boons.includes(2)?3:2].map((n,i)=>({
   x:i*3-3,z:-3,name:atSea[n],room:0,n,color:['#79eefd','#ffa559','#94ff8a','#ff977d'][n]}))
 m.rooms[0].seen=true
 m.chests.push({x:1.05,z:3.4,room:0,open:false,royal:false,rich:false,starter:true})
 Object.assign(p,{x:0,z:5,angle:Math.PI,walk:false,roll:0,swing:0,nova:0,shoot:0,combo:0,comboWindow:0,atGate:false,immune:30})
 s.foes=[]
 function add(tag,x,z,hp,star=0){
   const max=Math.round(hp*(1+.12*s.level)*(1+(s.tier-1)*.24))
   s.foes.push({tag,star,id:s.foes.length,room:0,x,z,max,hp:max,angle:0,wind:0,stun:0,cool:15,series:0,walk:false,flash:0,step:0})
 }
 add('boss',0,-6,[1050,1250,1500][i],i+1)
 add(i===1?'bow':'guard',-7,0,68)
 add(i===0?'guard':'bow',7,-6,56)
 if(i===2)add('elite',-7,-6,133)
 if(i)note(s,chapters[i]+' · '+enemiesAtSea[i])
}
export const portAt=s=>s.voyage?.cleared===s.floor&&s.floor<3&&s.voyage.ports.find(o=>distance(o,s.p)<1.48)
export function sail(s,k){
 const v=s.voyage,held=(k&(16<<17))!==0,fresh=held&&!v.held
 v.held=held
 const port=portAt(s)
 if(!port||!fresh||s.p.roll||s.tick-v.last<20)return false
 const n=port.n
 v.boons.push(n)
 if(n===2){
   if(s.expedition?.shipPact){s.p.hp=Math.min(s.p.max,s.p.hp+55);s.p.med++}
   else {s.p.hp=s.p.max;s.p.med+=2}
 }
 if(n===0)s.p.dash=0
 if(n===1)s.p.charge=100
 boarding(s,s.floor)
 note(s,'选择'+atSea[n]+' · '+benefits[n])
 return true
}
export function voyageStep(s,hit,shot,give){
 const v=s.voyage,p=s.p
 if(v.cleared<s.floor&&s.foes[0].hp<=0){
   v.cleared=s.floor;v.last=s.tick
   give(s,37+s.floor)
   note(s,s.floor===3?'星冕已落 · 回蓝门带走战利品':'走蓝门带走装备 · 选一枚航标继续冒险')
 }
 const a=v.boons.filter(n=>n===0).length,b=v.boons.filter(n=>n===1).length,c=v.boons.filter(n=>n===2).length
 for(const e of s.events.slice()){
   if(e.departed)continue
   if(e.kind==='dash'&&a){
     const r=4+a
     for(const q of s.shots)if(!q.friendly&&distance(q,p)<r)q.defused=true
     for(const o of s.foes)if(o.hp>0&&distance(p,o)<r){
       if(!o.star)o.stun=24
       hit(s,o,36*a,'sail',true)
     }
     fx(s,p,'wind',r)
   }
   if(e.kind==='hit'&&b&&(e.source==='bolt'||e.source==='slash')&&v.fireAt!==s.tick){
     v.fireAt=s.tick
     if((v.count=(v.count||0)+1)>=6){
       v.count=0
       for(let i=-2;i<=2;i++){
         const q=shot(s,p,p.angle+i*.13,true,32*b,true,true)
         q.machine=true;q.struck=[];q.limit=4
       }
       fx(s,p,'fire',2.2)
     }
   }
   if(e.kind==='kill'&&c)p.hp=Math.min(p.max,p.hp+(s.expedition?.shipPact?8:12)*c)
 }
}
