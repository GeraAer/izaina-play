// A portrait of the last expedition. Only game stats enter the artwork.
// The title, type and 16-pixel sprites are shared with the offline game UI.
import {pixel} from './pixels.js'
import {kits,colors} from '../sim.js'
import {relics} from '../relics.js'
import {modes,rng} from '../map.js'
import {clock} from '../hud.js'

const cream='#fff1d4',gold='#ffce71',muted='#abc5d6',ink='#071423'
const W=1080,H=1440

function artwork(c,win,boss,kit){
 const random=rng(win?411:229)
 const accent=win?'#71fff2':'#ff9861',light=win?'#caffff':'#ffdf98'
 const core=win?'#1bb6cc':'#e34e29',depth=win?'#174e6e':'#762f34'
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function path(points,col){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath();c.fillStyle=col;c.fill()
 }
 function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  rect(x-r,y-r,r*2,r*2,g)
 }
 function arch(x,y,cut,col){
  path([x,509,x,y+cut,x+cut,y,1080-x-cut,y,1080-x,y+cut,1080-x,509],col)
 }
 function crystal(x,y,h,tilt){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(h/100,h/100)
  path([-14,0,-19,-61,0,-100,18,-67,12,0],depth)
  path([-19,-61,0,-100,-5,-52,-14,0],accent)
  path([0,-100,18,-67,-5,-52],light)
  path([-5,-52,18,-67,5,-15,-14,0],core)
  path([-5,-52,5,-15,-14,0],depth)
  c.restore()
 }
 c.save();c.beginPath();c.rect(0,0,W,700);c.clip()
 glow(540,308,530,depth)
 // Receding, broken walls. Cast the second side from the same block shapes
 // but use an independent silhouette for its ore and hanging chains.
 for(const side of [0,1]){
  c.save()
  if(side){c.translate(W,0);c.scale(-1,1)}
  for(let i=0;i<11;i++){
   const x=i*36,y=135+Math.floor(random()*16)*12
   rect(x,y,36,476-y,'#13283b');rect(x,y,36,3,'#274053')
   for(let j=0;j<3;j++)rect(x+24,y+14+j*38,4,12,'#376074')
  }
  for(let i=0;i<3;i++){
   const x=86+i*95,len=Math.floor(random()*7+4)
   for(let j=0;j<len;j++){
    rect(x-6,103+j*16,12,15,'#071421')
    rect(x-3,107+j*16,6,7,'#264356')
   }
   const y=98+len*16
   rect(x-10,y,20,14,'#855732');rect(x-6,y+5,12,17,gold)
   glow(x,y+14,49,'#ff9b365c')
  }
  for(let row=0;row<7;row++){
   const w=132+Math.floor(random()*4)*24,y=row*64+118
   rect(0,y,w,62,'#0b1726');rect(w-14,y,14,61,'#1c3447');rect(0,y,w,4,'#273b4c')
  }
  c.restore()
 }
 arch(265,117,114,'#070f1e');arch(277,128,108,'#57718b')
 arch(277,140,108,'#21384d');arch(302,162,98,'#101f34')
 arch(313,173,92,core);arch(322,182,88,light);arch(329,189,84,depth)
 glow(540,399,236,core)
 for(let i=0;i<24;i++){
  const x=358+Math.floor(random()*30)*12
  const y=260+Math.floor(random()*18)*11
  rect(x,y,random()<.8?3:7,Math.min(473-y,125),accent+'28')
 }
 for(const x of [248,756]){
  for(let j=0;j<4;j++){
   const y=245+j*62
   rect(x,y,76,60,'#0c1727');rect(x+5,y,66,51,'#23374a')
   rect(x+6,y,65,5,'#465d72');rect(x+33,y+16,10,22,j===1?accent:'#101c2c')
  }
  rect(x-15,219,106,32,'#101d2e');rect(x-15,218,106,5,'#8ea8b9')
  rect(x-15,447,106,60,'#122337');rect(x-15,447,106,6,'#4f657a')
 }
 for(let i=0;i<3;i++){
  const x=311-i*41,y=473+i*26,w=W-x*2
  rect(x,y,w,26,'#0f253a');rect(x,y,w,6,i?depth:accent)
  rect(x+38,y+7,w-76,3,core)
 }
 for(const side of [0,1]){
  c.save()
  if(side){c.translate(W,0);c.scale(-1,1)}
  glow(124,451,203,core+'73')
  for(const [x,y,h,tilt] of [[37,452,164,-.33],[93,479,175,.18],[131,478,100,.69],[181,527,110,-.2],[218,536,71,.35]])
   crystal(x,y,h*(.76+random()*.46),tilt)
  path([0,385,43,419,43,454,110,454,110,478,155,478,155,512,237,512,237,536,338,536,338,595,0,595],ink)
  c.restore()
 }
 for(let i=0;i<103;i++){
  const x=Math.floor(random()*268)*4,y=Math.floor(random()*99)*4+130
  const size=random()>.9?7:3
  rect(x,y,size,size,random()<.5?gold+'b0':light+'99')
 }
 c.fillStyle='#07172dba';c.beginPath();c.ellipse(540,473,143,15,0,0,Math.PI*2);c.fill()
 c.shadowColor='#021023ad';c.shadowOffsetY=8
 pixel(c,win?'miner':'partner',540,364,224)
 pixel(c,kit==='ranger'?'bow':'sword',668,413,96)
 c.shadowOffsetY=0
 glow(540,156,100,core+'95')
 pixel(c,boss?'crown':win?'victory':'loss',540,154,112)
 const shade=c.createLinearGradient(0,480,0,617)
 shade.addColorStop(0,'#07142300');shade.addColorStop(1,ink)
 rect(0,480,W,220,shade)
 c.restore()
 return accent
}

export async function reportArt({result:r,kit,relicIds,title,trial}){
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d',{alpha:false})
 c.fillStyle=ink;c.fillRect(0,0,W,H);c.imageSmoothingEnabled=false
 const win=trial?.passed??r.success
 const accent=artwork(c,win,r.kills[2]>0,kit)
 function text(str,x,y,size,color=cream,align='center',weight=700,width=950){
  c.font=weight+' '+size+'px "Mine Type","Mine Pixel","Mine Sans","Microsoft YaHei UI",sans-serif'
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(str),x,y,width)
 }
 function line(y){
  const g=c.createLinearGradient(50,y,W-50,y)
  g.addColorStop(0,'#60819122');g.addColorStop(.5,'#608191cc');g.addColorStop(1,'#60819122')
  c.fillStyle=g;c.fillRect(50,y,W-100,2)
 }
 await document.fonts.ready
 const logo=document.querySelector('#lobby h1 img')
 if(logo?.complete&&logo.naturalWidth)c.drawImage(logo,53,38,269,72)
 else text('钴芒矿井',58,76,52,gold,'left',900)
 text(trial?trial.goal+' 银币挑战   /   T1':('T'+r.tier+'   /   '+modes[r.mode].label+'模式'),1021,77,36,cream,'right')
 const heading=title.split('').join(' ')
 text(heading,540,601,107,win?'#89512a':'#772d2e','center',900)
 text(heading,540,592,107,cream,'center',900)
 text(trial?'短片同图 · '+trial.outcome:r.kills[2]?'米索斯已倒下':r.success?'蓝门开启 · 战利品已带回':'未能撤离 · 战利品遗失',540,692,36,accent)
 line(746)
 text(trial?'搜得银币':'本局得分',298,799,36,muted)
 text(trial?'安全带出 · 目标 '+trial.goal:'带回银币',782,799,36,muted)
 text(trial?trial.held:r.score,298,890,113,gold)
 text(r.coins,782,890,113,cream)
 c.fillStyle='#486377';c.fillRect(539,798,2,124)
 line(981)
 const killed=r.kills.reduce((a,b)=>a+b,0)
 for(const [i,[name,n]] of [['用时',clock(r.seconds)],['击败',killed],['精英',r.kills[1]],['搜箱',r.opened]].entries()){
  const x=184+i*237
  text(name,x,1034,31,muted);text(n,x,1093,55)
 }
 for(let i=0;i<7;i++){
  const x=135+135*i,n=r.bag[i]
  c.fillStyle=colors[i]+(n?'20':'08');c.fillRect(x-60,1154,120,124)
  c.fillStyle=colors[i]+(n?'c0':'21');c.fillRect(x-60,1275,120,3)
  c.globalAlpha=n?1:.37
  pixel(c,'ore'+i,x,1195,64);text('× '+n,x,1251,29,n?cream:muted)
  c.globalAlpha=1
 }
 const gear={icon:{standard:'pack',vanguard:'armor',ranger:'bow'}[kit],name:kits[kit].name+'配装'}
 const equipment=[gear,...relicIds.map(id=>relics[id])]
 equipment.forEach(({icon,name},i)=>{
  const x=540+(i-(equipment.length-1)/2)*Math.min(296,940/equipment.length)
  pixel(c,icon,x-85,1335,48);text(name,x+27,1335,33,i?accent:gold)
 })
 text('B T C   D U N G E O N     /     C O B A L T   D E P T H S',540,1402,23,'#83a7ba')
 return canvas
}

export async function downloadReport(data){
 const canvas=await reportArt(data)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('无法生成战报图')
 const link=document.createElement('a')
 link.download=data.trial?'钴芒矿井-'+data.trial.goal+'银币挑战-'+data.title+'-'+data.trial.secured+'银币.png':
   '钴芒矿井-T'+data.result.tier+'-'+data.title+'-'+data.result.score+'分.png'
 link.href=URL.createObjectURL(blob)
 try{link.click()}finally{setTimeout(()=>URL.revokeObjectURL(link.href),30000)}
}
