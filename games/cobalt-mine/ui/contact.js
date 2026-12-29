// Combat drawing uses the impact frame's position, bearing and reach.
// Project a local basis once. Orthographic projection stays affine during shake.
export function sweepGuide(ctx,stage,s,zoom){
 const a=s.swingTrace
 if(!a||a.level!==s.floor||s.tick-a.at>=8||s.p.roll||s.done||a.weapon!==s.p.weapon)return
 const [x,y]=stage.project(a.x,.175,a.z)
 const [hx,hy]=stage.project(a.x+1,.175,a.z)
 const [vx,vy]=stage.project(a.x,.175,a.z+1)
 const sy=Math.sin(a.angle),cy=Math.cos(a.angle)
 const u=((hx-x)*sy+(vx-x)*cy)/zoom,v=((hy-y)*sy+(vy-y)*cy)/zoom
 const i=((hx-x)*cy-(vx-x)*sy)/zoom,j=((hy-y)*cy-(vy-y)*sy)/zoom
 ctx.save();ctx.translate(x/zoom,y/zoom)
 const r=a.range
 const tip=a.kind==='spear'?1.2:a.kind==='rapier'?.94:0
 const all=a.kind==='scythe'||a.third&&['hammer','greatsword','axe','sword'].includes(a.kind)
 const span=tip?Math.asin(Math.min(1,tip/r)):all?Math.PI:Math.acos(['dagger','gauntlet'].includes(a.kind)?.14:-.08)
 const n=all?42:tip?8:24
 const tone=a.hit?a.third?'#ffcf66':'#6ffce3':'#d8eeff'
 const alpha=(1-(s.tick-a.at)/8)**.8
 ctx.globalAlpha=(a.hit?.84:.61)*alpha
 ctx.beginPath()
 if(tip)ctx.moveTo(.63*u-tip*i,.63*v-tip*j)
 for(let k=0;k<=n;k++){
   const d=(k*2/n-1)*span,b=r*Math.cos(d),c=r*Math.sin(d)
   if(!k&&!tip)ctx.moveTo(b*u+c*i,b*v+c*j)
   else ctx.lineTo(b*u+c*i,b*v+c*j)
 }
 if(tip)ctx.lineTo(.63*u+tip*i,.63*v+tip*j)
 ctx.lineWidth=4;ctx.strokeStyle='#0620369c';ctx.stroke()
 if(!a.hit)ctx.setLineDash([5,6])
 ctx.lineWidth=a.third?2.55:1.65;ctx.strokeStyle=tone;ctx.stroke()
 if(!all){
   ctx.setLineDash([]);ctx.beginPath()
   for(const sign of [-1,1]){
     const b=Math.cos(span),d=sign*Math.sin(span)
     ctx.moveTo((r-.24)*(b*u+d*i),(r-.24)*(b*v+d*j))
     ctx.lineTo(r*(b*u+d*i),r*(b*v+d*j))
   }
   ctx.lineWidth=2.4;ctx.stroke()
 }
 ctx.restore()
}
export function bearingGuide(ctx,stage,s,zoom){
 const hits=s.injuries
 if(!hits?.length||!s.p.hp)return
 const p=s.p,[xp,yp]=stage.projectActor(p,.85),[ax,ay]=stage.project(p.x,.85,p.z)
 ctx.save();ctx.translate(xp/zoom,yp/zoom)
 for(let i=0;i<hits.length;i++){
   const a=hits[i],age=s.tick-a.at
   if(a.level!==s.floor||age>=37)continue
   const [bx,by]=stage.project(p.x+a.x,.85,p.z+a.z)
   if(Math.hypot(bx-ax,by-ay)<1)continue
   const angle=Math.atan2(by-ay,bx-ax)
   const r=54+Math.max(0,8-age)*1.32
   const half=.29+Math.min(.34,a.loss*.009)
   ctx.save();ctx.rotate(angle);ctx.globalAlpha=Math.min(1,(37-age)/18)*(i===hits.length-1?.96:.54)
   const tint=a.loss>17?'#ff5237':'#ff8a54'
   ctx.beginPath();ctx.arc(0,0,r,-half,half)
   ctx.lineWidth=7;ctx.strokeStyle='#401324bd';ctx.stroke()
   ctx.lineWidth=4;ctx.strokeStyle=tint;ctx.stroke()
   ctx.beginPath();ctx.moveTo(r-3,-8);ctx.lineTo(r+10,0);ctx.lineTo(r-3,8);ctx.closePath()
   ctx.strokeStyle='#511e2c';ctx.lineWidth=2;ctx.stroke()
   ctx.fillStyle=age<9?'#fff3dc':tint;ctx.fill();ctx.restore()
 }
 ctx.restore()
}
export function lossBar(s){
 let loss=0
 if(s.injuries)for(const a of s.injuries){
   if(a.level===s.floor&&s.tick-a.at<46)loss+=a.loss*Math.min(1,(46-s.tick+a.at)/21)
 }
 return Math.min(s.p.max-s.p.hp,loss)
}
