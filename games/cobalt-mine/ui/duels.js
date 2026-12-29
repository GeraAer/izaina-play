// Project the actual strike sector onto the floor. The bright outer
// arc fills from the left shoulder to the right until the cut lands.
export function cutOverlay(ctx,stage,u,s,zoom,label,pad,touch){
 const q=u.returnCut
 if(!q.left&&!(q.open>s.tick))return
 const [x,y]=stage.projectActor(u,u.tag==='boss'?5.9:3.52)
 const pct=1-q.left/q.duration
 const ink=q.left<8?'#ff5e39':'#ffc168'
 if(q.left){
   const point=(a,r)=>stage.project(u.x+Math.sin(a)*r,.16,u.z+Math.cos(a)*r)
   const [cx,cy]=point(q.a,0)
   ctx.save()
   ctx.beginPath();ctx.moveTo(cx/zoom,cy/zoom)
   for(let i=0;i<=24;i++){
     const [x,y]=point(q.a+q.half*(i/12-1),q.r)
     ctx.lineTo(x/zoom,y/zoom)
   }
   ctx.closePath()
   ctx.fillStyle=q.left<8?'#ff470752':'#ff782527';ctx.fill()
   ctx.strokeStyle=ink;ctx.lineWidth=1.7;ctx.stroke()
   ctx.beginPath()
   for(let i=0;i<=20;i++){
     const [x,y]=point(q.a+q.half*(i*pct/10-1),q.r)
     ctx.lineTo(x/zoom,y/zoom)
   }
   ctx.strokeStyle='#fff4d1';ctx.lineWidth=4;ctx.stroke()
   ctx.restore()
 }
 label(q.left?(u.deputy?(pad?'铜盾 · 按下右摇杆':touch?'铜盾 · 点换武':'铜盾 · R 换武破盾'):pad?'RS 换武或翻滚绕背':touch?'换武或翻滚绕背':'R 换武或翻滚绕背'):'破势 · 追击 +60%',x/zoom,y/zoom-29,q.left?ink:'#a4ffef',13,'center',true)
}
