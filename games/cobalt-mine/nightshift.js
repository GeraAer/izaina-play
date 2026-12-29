import {distance,roomAt,route,stairRun,stairLanding} from './map.js'

// The home station never has a lift, machinery, elite chest or resonant vein.
// Put the workbench behind the players' route, clear of both stair cuts.
const enabled=s=>s.expedition?.lantern===1&&!s.players&&!s.spar
export const lamps=[1,0,2,0,2] // The five knocks add up to ten.
export const padRadius=1.29,benchRadius=1.82,beat=31,study=86,crossing=40
const names=['一','二','三'],stations=['十号灯台','饭盒里的信','收工钟']
function station(s){
 const r=s.m.rooms[s.m.start],x=r.x+2,z=r.z-(s.floor===5?6.2:8.65)
 const pads=[-3,0,3].map(dx=>({x:x+dx,z:z+3.15}))
 return s.m.night={room:r.id,x,z,pads,phase:'idle',age:0,count:0,flash:0,last:-1}
}
function announce(s,o,value){
 s.events.push({kind:'encounter',x:o.x,z:o.z,value})
}
function spark(s,o,bright=true){
 s.events.push({kind:'element',x:o.x,z:o.z,weapon:bright?7:2,element:bright?'light':'ice',value:1.4})
}
function phase(c,next){
 c.phase=next
 c.age=0
}
function finish(s,c){
 phase(c,'done')
 const n=s.night
 n.complete=++n.stage===3
 spark(s,c)
 announce(s,c,[
   '十号灯背面刻着「小满」 · 去 4F 换轨站',
   '小满：爸替我下了井。帮我去 5F 敲收工钟。',
   '米索斯：九个人都上去了？小满，饭还热吗？'
 ][n.stage-1])
}
export function signal(c){
 return c.phase==='show'&&c.age>=24&&(c.age-24)%beat<23?lamps[Math.floor((c.age-24)/beat)]:-1
}
function play(s,c,miss=false){
 phase(c,'show')
 c.count=0
 announce(s,c,miss?'灯号不对 · 再看一次':'米索斯：小满，还记得咱俩的暗号吗？')
}
function light(s,c,use,i,near){
 if(c.phase==='show'){
   if(c.age>=24+beat*lamps.length){
     phase(c,'repeat')
     announce(s,c,'照亮起的顺序逐盏点灯 · 灯台可重播')
   }else if(signal(c)>=0&&(c.age-24)%beat===0)spark(s,c.pads[signal(c)])
   return
 }
 if(!use)return
 if(c.phase==='idle'||i<0){
   if(near)play(s,c)
   return
 }
 c.last=i;c.flash=14
 if(i!==lamps[c.count]){
   spark(s,c.pads[i],false)
   play(s,c,true)
   return
 }
 spark(s,c.pads[i])
 if(++c.count===lamps.length)finish(s,c)
}

// Each pair is an exchange of positions. Keep the paths in the simulation
// so the highlighted lunch tin always belongs to the same miner at 30 Hz.
function mirror(s,c,retry=false){
 const flip=s.m.seed&1
 c.warm=(s.m.seed>>>3)%3
 c.swaps=[[flip,1+flip],[0,2],[1-flip,2-flip]]
 c.slots=[0,1,2]
 phase(c,'mirror')
 announce(s,c,retry?'冰凉的空盒 · 再跟一次白汽':'小满：爸的饭还冒着热气。跟紧我！')
}
export function reflection(c,id,alpha=1){
 const slot=c.slots[id],o=c.pads[slot]
 if(c.phase!=='mirror'||c.age<study)return o
 const swap=c.swaps[Math.floor((c.age-study)/crossing)]
 if(!swap?.includes(slot))return o
 const other=c.pads[swap[0]===slot?swap[1]:swap[0]]
 const u=Math.max(0,((c.age-study)%crossing+alpha-1)/(crossing-1))
 const a=Math.PI*u,sign=other.x>o.x?1:-1
 return {x:o.x+(other.x-o.x)*(.5-.5*Math.cos(a)),z:o.z+sign*1.2*Math.sin(a)}
}
function find(s,c,use,i,near){
 if(c.phase==='mirror'){
   const t=c.age-study
   if(t>0&&t%crossing===0){
     const [a,b]=c.swaps[t/crossing-1]
     c.slots=c.slots.map(j=>j===a?b:j===b?a:j)
     if(t===crossing*c.swaps.length)phase(c,'choose')
   }
   return
 }
 if(!use)return
 if(c.phase==='idle'||i<0){
   if(near)mirror(s,c)
   return
 }
 if(i===c.slots[c.warm])finish(s,c)
 else{
   spark(s,c.pads[i],false)
   mirror(s,c,true)
 }
}

// Three tolls: leave the blast, shelter inside the eye, bait a targeted
// strike. The gong can only be sounded after surviving the wind-up.
export const opening=66
function wind(s,c){
 phase(c,'wind')
 const [o,r,inner,delay]=[[c,3.6,0,60],[c,5.3,2.1,50],[s.p,2.55,0,40]][c.count]
 c.mark={x:o.x,z:o.z,r,inner,delay}
 announce(s,c,['小满：敲三声，他就知道该收工了。','第二声 · 靠近钟，躲进环心','最后一声 · 引开脚下炉火'][c.count])
}
function toll(s,c,hurt,use,d){
 if(c.phase==='idle'){
   if(use&&d<=benchRadius)wind(s,c)
   return
 }
 if(d>10){phase(c,'rest');c.mark=null;return}
 if(c.phase==='rest'){
   if(use&&d<=benchRadius)wind(s,c)
   return
 }
 if(c.phase==='wind'){
   const m=c.mark
   if(c.age<m.delay)return
   const r=distance(s.p,m)
   c.mark=null
   if(m.inner)spark(s,c,false)
   else s.events.push({kind:'slam',x:m.x,z:m.z,value:m.r-.32})
   if(r<=m.r&&r>=m.inner&&!s.p.roll&&!s.p.immune){
     hurt(s,12,s.p,null,{x:m.x,z:m.z,reason:'收工钟 · 炉火',tip:'避开红色区域，等钟变绿后再敲。'})
     phase(c,'rest')
     announce(s,c,'炉火震断了钟绳 · 贴钟续接')
   }else phase(c,'open')
   return
 }
 if(c.age>=opening){phase(c,'rest');return}
 if(!use||d>benchRadius)return
 c.flash=23
 if(++c.count===3)finish(s,c)
 else{spark(s,c);wind(s,c)}
}
const onPad=(c,p)=>c.pads.findIndex(o=>distance(p,o)<=padRadius)
export function stepNight(s,k,hit,hurt,shot){
 if(!enabled(s)||s.done||s.p.hp<=0)return
 const n=s.night??={stage:0,complete:false,held:false}
 const press=!!(k&(16<<17)),use=press&&!n.held&&!s.p.roll&&!s.p.y&&!s.channel&&!s.events.some(e=>e.kind==='chest')
 n.held=press
 if(n.complete||s.floor!==n.stage+3)return
 const c=s.m.night||station(s),d=distance(c,s.p)
 c.age++
 if(c.flash)c.flash--
 if(s.floor===5)toll(s,c,hurt,use,d)
 else if(d<11)(s.floor===3?light:find)(s,c,use,onPad(c,s.p),d<=benchRadius)
 else if(c.phase==='show'||c.phase==='mirror')phase(c,'idle')
}
export function nightHint(s,pad=false,touch=false){
 const c=s.m.night
 if(!enabled(s)||!c||s.channel||s.done||!s.p.hp||s.p.y||c.phase==='done')return ''
 const d=distance(s.p,c),near=d<=benchRadius,i=onPad(c,s.p),key=touch?'点搜箱':pad?'按A':'按F'
 if(d>10)return ''
 if(c.phase==='idle')return (near?key+' 开启':'靠近')+stations[s.floor-3]+' · 可选'
 if(c.phase==='show')return '记灯号 · '+(signal(c)>=0?names[signal(c)]+'号灯':'…')
 if(c.phase==='repeat')return c.count+'/5 · '+(i>=0?key+' 点'+names[i]+'号灯':near?key+' 重播灯号':'靠近下一盏灯')
 if(c.phase==='mirror'){
   if(c.age<study)return names[c.warm]+'号饭盒冒白汽 · 跟紧她'
   const [a,b]=c.swaps[Math.floor((c.age-study)/crossing)]
   return '跟紧小满 · '+names[a]+'号和'+names[b]+'号换位'
 }
 if(c.phase==='choose')return i>=0?key+' 选'+names[i]+'号小满':near?key+' 重看换位':'走向真正的小满'
 const score=c.count+'/3 · '
 if(c.phase==='rest')return score+(near?key+' 续敲':'回到钟边续敲')
 if(c.phase==='open')return score+(near?key+' 敲钟':'回绿圈敲钟')+' '+((opening-c.age)/30).toFixed(1)+'秒'
 return score+['离开红圈','进环心避火','躲开脚下炉火'][c.count]+' '+((c.mark.delay-c.age)/30).toFixed(1)+'秒'
}
export function nightBeacon(s){
 if(!enabled(s)||s.done||!s.floor||s.night?.complete)return
 const stage=s.night?.stage||0,goal=3+stage,color=['#ffd17a','#e0b4ff','#80ffce'][stage]
 if(s.floor!==goal){
   const from=roomAt(s.m,s.p)
   if(!from)return
   let flight,cost=Infinity
   for(const a of s.m.stairs)if(a.dir===Math.sign(goal-s.floor)){
     const d=route(s.m,from.id,a.room).length*32+distance(s.p,a)
     if(d<cost){flight=a;cost=d}
   }
   if(!flight)return
   const end=stairRun+stairLanding-.55
   return {stair:true,flight,x:flight.x+flight.dx*end,z:flight.z+flight.dz*end,
     room:flight.room,objective:'十号灯 · 去 '+goal+'F',color}
 }
 const c=s.m.night
 if(!c)return
 const objective=({repeat:'复现灯号 '+c.count+'/5',choose:'认出小满',wind:'避开炉火',open:'敲收工钟'})[c.phase]||stations[stage]
 return {x:c.x,z:c.z,room:c.room,objective,color}
}
