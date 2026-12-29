// The route is the proof. Both the station UI and settlement replay the
// same short string. No client-provided switch, medal or reward state.
export const stations=[
 ['旧邮局','站台捡到一封还温着的信。收件人写着「守灯人」。','接上金色乘客，再到蓝门。小车撞墙才停。','抵达营地',e=>true,
  ['#########','#S..#..E#','###.#.#.#','#..P..#.#','###.###.#','#.......#','#########']],
 ['早班铃','第一位乘客是一台小火车。它问，自己能不能也买张票。','踩黄铜刹车板即停。接齐两人，修好汽笛号。','带回一把新武器',e=>e.arsenal.length>8,
  ['#########','#S..P...#','#.###.#.#','#.B..B..#','#.#.###.#','#.P..#E.#','#########']],
 ['停水日','泵站断水第三天，白栎把最后一壶水倒进了锅炉。','红木桥只能过一次。别把最后一个人留在河对岸。','从二层或更深处撤离',e=>e.bestFloor>=2,
  ['#########','#P.B.X.P#','####.#..#','#X...#..#','#.#X#..##','#E.B..S.#','#########']],
 ['信号楼','掌灯人说自己没写过信。他把电报机摇出了一个名字。','紫色隧道两头连通。出洞后沿原方向滑行。','带回任何首领信物',e=>!!e.crowns,
  ['#########','#.S.#..P#','###T#.#.#','#P.X..B.#','#.##.#.##','#.T.#E..#','#########']],
 ['倒挂的桥','火车翻过云层，信纸上浮出一句话。「下雨了，记得带衣服。」','绿扳手能切换道闸。红闸挡车，绿闸放行。','从坠星号带回一件武器',e=>!!e.skyLog,
  ['#########','#S..D..P#','#..###D.#','#P.!.#E.#','#..B#..##','#..B...P#','#########']],
 ['鲸油灯','船员点亮了鲸油灯，雨滴忽然停在半空里。他们说，海底才是天。','扳手也会关闸，记好出隧道的方向。','从盐灯沉城带回两盏灯的记录',e=>!!(e.lampLog&(e.lampLog-1)),
  ['#########','#..T#P.B#','#.D..X#.#','#.P#.#..#','###..D!.#','#S!.T#E.#','#########']],
 ['最后一班','信封上的「守灯人」是你的笔迹。车厢里还有一位乘客没上车。','接回三个留守的人，穿过最后一座断桥。','鉴定一件命名神器',e=>e.arsenal.some(id=>id>=24&&id<=31),
  ['#########','#S..#..P#','#.X.T#D.#','#P###B..#','#.#!D..X#','#T.P#.E.#','#########']]
]
export const ticketOpen=(e,i)=>!!(e.railLog&1<<i)
export const stationOpen=(e,i)=>stations[i][4](e)
export function yard(i){
 const map=stations[i][5].join(''),n=map.indexOf('S')
 return {i,map,n,people:[...map].filter(c=>c==='P').length,open:false,done:false,log:'',path:[]}
}
const steps={u:-9,d:9,l:-1,r:1}
export function coast(state,key){
 if(state.done||!Object.hasOwn(steps,key)||state.log.length>=32)return state
 let {n,map,open,people}=state
 const dir=steps[key],path=[]
 for(let j=0;j<80;j++){
   const dest=n+dir,t=map[dest]
   if(t==='#'||t==='D'&&!open||t==='E'&&people)break
   path.push({n:dest,t})
   if(map[n]==='X')map=map.slice(0,n)+'#'+map.slice(n+1)
   n=dest
   if(t==='P'){map=map.slice(0,n)+'.'+map.slice(n+1);people--}
   if(t==='!')open=!open
   if(t==='T'){n=n===map.indexOf('T')?map.lastIndexOf('T'):map.indexOf('T');path.push({n,t:'out'})}
   if(t==='B'||t==='E')break
 }
 if(!path.length)return state
 return {...state,n,map,open,people,path,log:state.log+key,done:map[n]==='E'}
}
export function restoreTrain(e,id,reject){
 if(!Array.isArray(id)||id.length!==2||!Number.isSafeInteger(id[0])||id[0]<0||id[0]>=stations.length||
      typeof id[1]!=='string'||!/^[udlr]{1,32}$/.test(id[1]))reject('调车记录损坏')
 const [i,log]=id
 if(!stationOpen(e,i))reject(stations[i][3])
 if(ticketOpen(e,i))reject('这班乘客已到家')
 const s=[...log].reduce(coast,yard(i))
 if(!s.done||s.log!==log)reject('请接齐乘客并把车开到蓝门')
 e.railLog=(e.railLog||0)|1<<i
 e.shards+=3+i
 if(i===1)e.rescued|=32
 return i===1?'汽笛号已修好 · 在武器库选择随行':stations[i][0]+' · 乘客到站　碎晶 +'+(3+i)
}
