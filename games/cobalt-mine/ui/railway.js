import {stations,stationOpen,ticketOpen,yard,coast} from '../railway.js'

const extra=['碎晶 +3','修复随行伙伴「汽笛号」','汽笛号蓄能缩短至 9 米','汽笛号冲锋延长至 13 米','汽笛号加宽撞角','汽笛号撞晕延长至 1 秒','汽笛号撞击伤害升至 56']
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const use=(name,x,y,more='')=>'<use href="#r-'+name+'" x="'+x+'" y="'+y+'" '+more+'/>'
const blocks=(id,rows)=>'<g id="r-'+id+'">'+rows.map(r=>rect(...r)).join('')+'</g>'
const art=[
 blocks('rock',[[1,3,46,44,'#0a1223'],[3,3,43,37,'#344764'],[3,2,42,5,'#536985'],[5,37,40,5,'#1c2b42'],[12,9,4,9,'#2b3c54'],[9,14,6,4,'#273d55'],[31,26,9,3,'#4c6279']]),
 blocks('gem',[[17,11,8,19,'#21aaca'],[21,7,8,18,'#54edff'],[21,5,4,6,'#bfffff'],[26,17,8,13,'#2d9bd3'],[29,15,4,8,'#76faff'],[12,29,25,3,'#163147']]),
 blocks('P',[[11,35,27,5,'#050f20'],[13,17,23,15,'#80391d'],[16,24,17,12,'#fa9d30'],[16,30,5,7,'#422b29'],[28,30,5,7,'#422b29'],[16,16,17,10,'#2b2030'],[19,18,3,6,'#fff'],[28,18,3,6,'#fff'],[15,9,19,7,'#ffc341'],[10,14,29,4,'#ed8731'],[21,7,7,8,'#fff5af']]),
 blocks('car',[[3,34,42,9,'#0c1221'],[7,30,11,10,'#ff8935'],[29,30,11,10,'#ff8935'],[6,11,36,22,'#08313c'],[7,11,34,18,'#21bab0'],[9,9,30,5,'#89ffdf'],[14,15,20,10,'#112532'],[16,17,4,6,'#fff7c6'],[28,17,4,6,'#fff7c6'],[4,27,40,5,'#ffc570'],[19,3,10,9,'#c55926'],[16,2,16,4,'#ffd390'],[20,26,8,8,'#fff8c5']]),
 blocks('E',[[5,5,38,37,'#1e8aa8'],[9,9,30,33,'#0c5066'],[14,14,20,28,'#083443'],[6,4,36,6,'#73fff7'],[7,9,5,30,'#97ffff'],[36,9,5,30,'#97ffff'],[2,39,44,5,'#1ad3d9']]),
 blocks('B',[[4,4,40,40,'#593223'],[7,7,34,34,'#d57639'],[11,11,26,26,'#352731'],[15,15,6,18,'#ffe488'],[27,15,6,18,'#ffe488']]),
 blocks('T',[[3,3,42,42,'#9957dc'],[8,8,32,32,'#482674'],[13,13,22,22,'#c484ff'],[17,17,14,14,'#25143c']]),
 blocks('!',[[6,32,35,9,'#206054'],[10,29,27,6,'#9dffa1'],[21,7,7,25,'#3fae71'],[16,4,17,12,'#89fc97']]),
 blocks('X',[[3,6,42,8,'#ca6344'],[3,18,42,10,'#ff9359'],[3,32,42,10,'#b54c38'],[9,5,4,37,'#7c3526'],[34,5,4,37,'#7c3526']])
].join('')
function printMap(s){
 const parts=[]
 for(const [i,c] of [...s.map].entries()){
   const x=i%9*48,y=Math.floor(i/9)*48
   if(c==='#'){
     parts.push(use('rock',x,y))
     if((i*13+s.i*11)%17<3)parts.push(use('gem',x,y))
     continue
   }
   parts.push(rect(x,y,48,48,'#162432'))
   for(const d of [-9,9,-1,1])if(s.map[i+d]!=='#'){
     const dir=d===1?0:d===-1?180:d===9?90:270
     parts.push('<g transform="translate('+x+' '+y+') rotate('+dir+' 24 24)">'+rect(38,10,5,28,'#543e33')+rect(22,15,26,3,'#65768a')+rect(22,30,26,3,'#65768a')+'</g>')
   }
   if(c==='D'){
     parts.push(rect(x+5,y+6,6,36,s.open?'#9bffa9':'#fb755e')+rect(x+37,y+6,6,36,s.open?'#9bffa9':'#fb755e'))
     if(!s.open)parts.push(rect(x+4,y+19,40,9,'#f05648'))
   }else if(c!=='.'&&c!=='S')parts.push(use(c,x,y))
 }
 return '<svg viewBox="0 0 432 336" aria-label="调车轨道" shape-rendering="crispEdges"><defs>'+art+'</defs>'+parts.join('')+'<g id="train" style="transform:'+at(s.n)+'">'+use('car',0,0)+'</g></svg>'
}
const at=n=>'translate('+n%9*48+'px,'+Math.floor(n/9)*48+'px)'
export function railStart(e){
 const i=stations.findIndex((_,i)=>stationOpen(e,i)&&!ticketOpen(e,i))
 return i<0?0:i
}
export function timetable(e,i){
 const [title,story,tip,goal]=stations[i],held=ticketOpen(e,i),locked=!stationOpen(e,i)
 const sel=stations.map(([name],n)=>'<button data-stop="'+n+'" aria-pressed="'+(i===n)+'" class="'+(ticketOpen(e,n)?'visited':stationOpen(e,n)?'arrive':'await')+'">'+(ticketOpen(e,n)?'✓ ':String(n+1)+' ')+name+'</button>').join('')
 return '<section id="schedule"><div id="stops">'+sel+'</div><div class="trainTrack"><div id="rMap">'+printMap(yard(i))+'</div><div id="rMove"></div></div><div class="trainInfo"><small>BURCOTECH　/　0'+(i+1)+'</small><h3>'+title+'</h3><p>'+story+'</p><strong>'+(locked?'通车条件 · '+goal:tip)+'</strong><span>'+(held?'已接回 · 可重玩':extra[i])+'</span><div id="rKeys">'+(locked?'':['u','l','d','r'].map((k,j)=>'<button data-dir="'+k+'" aria-label="'+['上','左','下','右'][j]+'">'+['↑','←','↓','→'][j]+'</button>').join(''))+'</div><p id="rNews" aria-live="polite"></p><div class="rBar">'+(locked?'':'<button id="rUndo">退一步</button><button id="rClear">重置</button>')+'<button class="primary" id="rBack">营地</button></div></div></section>'
}
export function railwayUI(root,e,i,{leave,go,send,cue}){
 const el=q=>root.querySelector(q),container=el('#schedule'),map=el('#rMap'),keys=el('#rKeys'),message=el('#rNews')
 let s=yard(i),busy=false
 el('#rBack').onclick=leave
 for(const btn of root.querySelectorAll('[data-stop]'))btn.onclick=()=>go(+btn.dataset.stop)
 const first=el('[data-stop="'+i+'"]')
 if(!stationOpen(e,i)){message.textContent='通车前也能查看全线地图。';first.focus({preventScroll:true});return}
 function repaint(){
   map.innerHTML=printMap(s)
   el('#rMove').textContent='乘客 '+(yard(i).people-s.people)+' / '+yard(i).people+'　·　调车 '+s.log.length+' / 32 步'
   message.textContent=s.done?'全员到站。':s.log.length===32?'本班结束，请退一步或重置。':s.people?(root.ownerDocument.body.classList.contains('gamepad')?'方向发车 · LB/RB 选菜单':'方向键或 WASD 发车'):'全部上车，驶向蓝门'
 }
 const move=async key=>{
   if(busy||s.done)return
   const next=coast(s,key)
   if(next===s){cue('back');return}
   busy=true
   const car=el('#train')
   for(const o of next.path){
     if(!container.isConnected)return
     cue(o.t==='P'?'confirm':'move')
     car.style.transitionDuration=o.t==='out'?'0s':'.072s'
     car.style.transform=at(o.n)
     if(o.t==='P')message.textContent='接到乘客'
     await new Promise(r=>setTimeout(r,77))
   }
   if(!container.isConnected)return
   s=next;repaint()
   if(s.done){
     cue('win')
     if(!ticketOpen(e,i)){
       message.textContent='全员到站 · 正在保存'
       await send([i,s.log],container)
       if(container.isConnected)message.textContent='保存未完成，可退一步再试'
     }else message.textContent='再度通车 · 首次奖励已领'
   }
   busy=false
 }
 for(const btn of keys.children)btn.onclick=()=>move(btn.dataset.dir)
 el('#rUndo').onclick=()=>{if(!busy){s=[...s.log.slice(0,-1)].reduce(coast,yard(i));repaint()}}
 el('#rClear').onclick=()=>{if(!busy){s=yard(i);repaint()}}
 container.onkeydown=ev=>{
   const dir={KeyW:'u',KeyS:'d',KeyA:'l',KeyD:'r',ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r'}[ev.code]
   if(!dir||ev.target.closest('#stops')&&ev.code.startsWith('Arrow'))return
   ev.preventDefault();ev.stopPropagation()
   if(!ev.repeat)move(dir)
 }
 repaint()
 const steer=el('[data-dir="r"]')
 steer.dataset.padRestore=''
 steer.focus({preventScroll:true})
}
