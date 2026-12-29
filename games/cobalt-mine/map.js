// BTCDungeon · Cobalt Mine. Centres are in metres, one block = one metre.
export function rng(seed){
  let a=seed>>>0;
  return ()=>{a=(a+0x6D2B79F5)>>>0; let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const width=32
export const modes={rush:{label:'速掘',seconds:240,first:35,relight:40},mine:{label:'标准',seconds:1200,first:300,relight:120}}
export function makeMap(seed){
  const r=rng(seed),pick=list=>list[Math.floor(r()*list.length)],shuffle=list=>{for(let i=list.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
  const [w,h]=pick([[3,3],[2,5],[5,2]]),start=(h-1)*w, rooms=[],gates=[],chests=[],rocks=[],spawns=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    rooms.push({id:j*w+i,x:i*32,z:j*32,kind:'normal',title:'',theme:'cobalt',links:[],seen:false})
  }
  // A spanning tree plus several shortcuts. One guaranteed route from the landing to the first lift.
  function link(a,b){if(!a.links.includes(b.id)){a.links.push(b.id);b.links.push(a.id)}}
  const first=rooms[start-w]
  link(rooms[start],first)
  const visited=new Set([start,first.id])
  while(visited.size<rooms.length){
    const edges=[]
    for(const id of visited) for(const t of rooms) if(!visited.has(t.id)&&distance(t,rooms[id])===32)edges.push([rooms[id],t])
    const [a,b]=pick(edges);link(a,b);visited.add(b.id)
  }
  for(const a of rooms)for(const b of rooms)if(b.id>a.id&&distance(a,b)===32&&r()<.46)link(a,b)
  const boss=rooms[w-1],home=rooms[start]
  const available=shuffle(rooms.filter(a=>![home,boss,first].includes(a)))
  const eliteCount=pick([1,1,2,3,3])
  for(const t of available.slice(0,eliteCount))t.kind='elite'
  home.kind='home';boss.kind='boss'
  const titles=shuffle(['水泵站','旧绞盘','运矿栈桥','蓝盐窟','余烬工坊','沉降井','铜轨仓','风蚀隘口'])
  for(const t of rooms){
    const {x,z,kind}=t
    t.title=kind==='boss'?'米索斯熔炉':kind==='home'?'下行绞车':kind==='elite'?'钻芒哨所 '+(t.id+1):titles.pop()
    t.theme=kind==='boss'?'magma':kind==='home'?'cobalt':pick(['cobalt','moss','amber'])
    const add=(dx,dz,tag)=>spawns.push({x:x+dx,z:z+dz,tag,room:t.id})
    if(kind==='boss')add(0,-2,'boss')
    else if(kind!=='home'){
      add(3,-3,kind==='elite'?'elite':'guard');add(-4,4,'guard');add(-6,-3,'bow')
      if(t!==first)add(6,5,'guard')
    }else{add(4,-6,'guard');add(-4,-8,'guard')}
    for(const [dx,dz] of [[-5,-6],[6,3],...(kind==='elite'||kind==='boss'?[[4,-7]]:[])]){
      chests.push({x:x+dx,z:z+dz,room:t.id,open:false,royal:kind==='boss',rich:kind==='elite'})
    }
    // Keep the axes clear for the four-block-wide bridges.
    for(const sx of [-1,1])for(const sz of [-1,1]){
      rocks.push({x:x+(8+Math.floor(r()*2))*sx,z:z+(8+Math.floor(r()*2))*sz,r:1.3+r()*.8,room:t.id})
    }
    // Each room has a short local collision list. Props use half-extents,
    // with short bollards allowing bolts to fly over them.
    t.solids=props(t)
  }
  for(const room of [first,...available.slice(-2)])gates.push({x:room.x,z:room.z,room:room.id,on:false})
  return {seed,w,h,start,rooms,gates,chests,rocks,spawns,boss:boss.id}
}
export const cartX=-7.94,cacheX=4.54,cacheZ=9.28
function props(t){
 const list=[]
 function add(x,z,w,d,low=false){list.push({x:t.x+x,z:t.z+z,w,d,low})}
 add(cartX,-3,1.06,.82)
 add(cacheX+.55,cacheZ+.08,1.17,.607)
 add(-8.67,4.5,1.43,.48,true)
 add(8.67,-5.57,1.43,.48,true)
 add(8.69,5.75,.96,.48)
 if(t.kind==='home'){add(-5.55,3.4,1.15,.6);add(-6.5,2.2,.51,.43)}
 for(const sign of [-1,1]){
   add(2.83*sign,-10.9,.56,.56)
   add(2.4*sign,10.94,.34,.37,true)
   add(10.53*sign,5,.56,.56)
   add(10.53*sign,-5,.56,.56)
   for(const side of [-1,1])add(11.57*sign,3.30*side,.26,1.05,true)
   add(6.46*sign,-11.3,2.75,.92)
   add(6.54*sign,11.28,2.43,.39,true)
 }
 return list
}
export function roomAt(m,p){
  let i=Math.round(p.x/32),j=Math.round(p.z/32)
  return i>=0&&i<m.w&&j>=0&&j<m.h?m.rooms[j*m.w+i]:null
}
// Each flight belongs to the room on its side of the half-landing. The
// two opposite flights meet at the same elevation in the shaft.
export const stairRun=8,stairSteps=16,stairHeight=2.88,stairLanding=1.96
export const alongStair=(a,x,z)=>(x-a.x)*a.dx+(z-a.z)*a.dz
export const acrossStair=(a,x,z)=>(x-a.x)*a.dz-(z-a.z)*a.dx
export function groundHeight(m,x,z){
  if(!m.stairs)return 0
  const room=m.rooms[Math.round(z/32)*m.w+Math.round(x/32)]
  if(!room?.stairs)return 0
  for(const a of room.stairs){
    const d=alongStair(a,x,z)
    if(d<=0||d>stairRun+stairLanding||Math.abs(acrossStair(a,x,z))>2)continue
    if(d>=stairRun)return a.dir*stairHeight
    // Boots rest flat at the centre of a tread. Ease the change of level
    // just around each nosing, even at quarter-speed controller input.
    const u=d*stairSteps/stairRun,n=Math.round(u)
    const f=Math.max(0,Math.min(1,.5+(u-n)*1.42))
    const height=n-.5+f*f*(3-2*f)
    return a.dir*height*stairHeight/stairSteps
  }
  return 0
}
export function floorAt(m,x,z,pad=0){
  const t=roomAt(m,{x,z})
  if(!t)return false
  let dx=x-t.x,dz=z-t.z,ax=Math.abs(dx),az=Math.abs(dz)
  if(ax<=12-pad&&az<=12-pad&&ax+az<(t.rim??21)-pad*1.42)return true
  if(t.stairs)for(const a of t.stairs){
    const d=alongStair(a,x,z)
    if(d>=0&&d<=stairRun+stairLanding-pad&&Math.abs(acrossStair(a,x,z))<=2-pad)return true
  }
  const rail=(m.tide?3.8:2)-pad
  if(az<=rail&&t.links.includes(t.id+Math.sign(dx))&&Math.round(x/32)+Math.sign(dx)>=0&&Math.round(x/32)+Math.sign(dx)<m.w)return true
  if(ax<=rail&&t.links.includes(t.id+Math.sign(dz)*m.w))return true
  return false
}
export function walkable(m,x,z,pad=.38){
  if(m.lock&&pad){
    const a=m.lock.stair
    if(alongStair(a,x,z)>.33&&alongStair(a,x,z)<10&&Math.abs(acrossStair(a,x,z))<2)return false
  }
  if(!floorAt(m,x,z,pad))return false
  const t=roomAt(m,{x,z})
  if(Math.abs(x-t.x)<1.68&&Math.abs(z-t.z)<1.68)return true
  for(const a of t.solids||[]){
    if(pad===0&&a.low)continue
    const dx=Math.abs(x-a.x)-a.w,dz=Math.abs(z-a.z)-a.d
    if(dx<pad&&dz<pad&&(dx<=0||dz<=0||dx*dx+dz*dz<pad*pad))return false
  }
  const offset=t.id*4
  for(let i=offset;i<offset+4;i++){
    const o=m.rocks[i]
    if(!o)continue
    const dx=x-o.x,dz=z-o.z
    if(dx*dx+dz*dz<(o.r+pad)**2)return false
  }
  return true
}
export function route(m,from,to){
  const q=[[from]],seen=new Set([from])
  for(let i=0;i<q.length;i++){
    const path=q[i],id=path.at(-1)
    if(id===to)return path
    for(const next of m.rooms[id].links)if(!seen.has(next)){seen.add(next);q.push([...path,next])}
  }
  return []
}
export function toward(m,pos,target){
  const a=roomAt(m,pos),b=roomAt(m,target)
  if(!a||!b)return target
  if(a===b)return Math.max(Math.abs(pos.x-a.x),Math.abs(pos.z-a.z))>11?a:target
  const next=m.rooms[route(m,a.id,b.id)[1]]
  const k=(next.x-a.x)*(pos.x-a.x)+(next.z-a.z)*(pos.z-a.z)
  if(k< -16||Math.abs((pos.x-a.x)*(next.z-a.z)-(pos.z-a.z)*(next.x-a.x))>38)return a
  return next
}
