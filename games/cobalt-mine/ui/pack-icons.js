// 48px originals. Paint the facets back to front, then ink the silhouette once.
// Each seven-step ramp runs from reflected shadow to hot specular highlight.
const ramp=s=>s.split(' ')
const gold=ramp('532737 9b4623 d77a22 f9ad32 ffdd67 fff1a0 fffceb')
const steel=ramp('202037 394369 5976a3 76a6cd a7d8ed e5ffff ffffff')
const red=ramp('4c123d 8e1445 d31539 ff3936 ff7b48 ffc684 fff7ce')
const ice=ramp('122d78 2049bb 1284ff 39caff 84f4ff d1ffff ffffff')
const plum=ramp('271454 51249c 8134ed ae58ff e484ff ffc7ff ffffff')
const leaf=ramp('11374a 006458 00ac64 25e975 95fc77 d8ff90 ffffda')
const blue=ramp('132953 094f82 009ec4 16dfde 72fff4 bcfff8 ffffff')
const copper=ramp('482038 8e3428 d35320 ff8326 ffbc51 ffe993 fffbee')
const ink='0a1025',white='ffffff'
const size=48,sprites=new Map()
function canvas(){
  const pixels=Array(size*size).fill(null)
  function dot(c,x,y){
    if(x>=0&&y>=0&&x<size&&y<size)pixels[x+y*size]=c
  }
  // Pixel-centre scan conversion keeps joins between cut stones watertight.
  function poly(c,...p){
    const ys=p.filter((_,i)=>i%2),bottom=Math.max(...ys)
    for(let y=Math.floor(Math.min(...ys));y<bottom;y++){
      const xs=[]
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[i+1],b=p[j+1]
        if((a>y+.5)!==(b>y+.5))xs.push(p[i]+(p[j]-p[i])*(y+.5-a)/(b-a))
      }
      xs.sort((a,b)=>a-b)
      for(let i=0;i<xs.length;i+=2)
        for(let x=Math.ceil(xs[i]-.5);x<xs[i+1]-.5;x++)dot(c,x,y)
    }
  }
  function oval(c,x,y,rx,ry=rx){
    for(let j=Math.floor(y-ry);j<y+ry;j++)
      for(let i=Math.floor(x-rx);i<x+rx;i++)
        if(((i+.5-x)/rx)**2+((j+.5-y)/ry)**2<=1)dot(c,i,j)
  }
  function line(c,x,y,u,v,r=0){
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let i=0;i<=n;i++){
      const a=Math.round(x+(u-x)*i/n),b=Math.round(y+(v-y)*i/n)
      if(r)oval(c,a+.5,b+.5,r)
      else dot(c,a,b)
    }
  }
  function glint(x,y,c){
    line(c,x-2,y,x+2,y);line(c,x,y-3,x,y+3)
    oval(white,x+.5,y+.5,1.1)
  }
  function gem(x,y,w,h,m){
    poly(m[0],x-w,y,x,y-h,x+w,y,x,y+h)
    poly(m[4],x-w,y,x,y-h,x,y)
    poly(m[2],x,y-h,x+w,y,x,y)
    poly(m[1],x-w,y,x,y,x,y+h)
    poly(m[3],x-w*.52,y,x,y-h*.58,x+w*.55,y,x,y+h*.53)
    line(m[6],x-Math.floor(w*.65),y-1,x-1,y-Math.floor(h*.65))
    dot(m[4],x+1,y+1)
  }
  function svg(){
    const paths=new Map()
    for(let y=0;y<size;y++){
      let prev=null,start=0
      for(let x=0;x<=size;x++){
        const i=y*size+x
        const color=x===size?null:pixels[i]||((pixels[i-1]||pixels[i+1]||pixels[i-size]||pixels[i+size])?ink:null)
        if(prev===color)continue
        if(prev)paths.set(prev,(paths.get(prev)||'')+'M'+start+' '+y+'h'+(x-start)+'v1H'+start+'Z')
        prev=color;start=x
      }
    }
    const art=Array.from(paths,([c,d])=>'<path fill="#'+c+'" d="'+d+'"/>').join('')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" shape-rendering="crispEdges">'+art+'</svg>'
  }
  return {dot,poly,oval,line,gem,glint,svg}
}

function ring({dot,poly,oval,line,gem,glint},id){
  const m=[gold,steel,gold,gold][id],stone=[red,ice,plum,leaf][id]
  // Offset the front lip towards the viewer. The rear lip visible through the
  // opening reflects the colour of the gem into the shadow of the setting.
  for(let y=2;y<46;y++)for(let x=2;x<46;x++){
    const u=(x-21)*.8+(y-27)*.6,v=(y-27)*.8-(x-21)*.6
    const back=Math.hypot((u+3)/13.8,v/19.8),face=Math.hypot((u-3)/13.8,v/19.8)
    const edge=Math.hypot(Math.max(0,Math.abs(u)-3)/13.8,v/19.8)
    const d=Math.hypot((u-3)/9.8,v/15.4),hole=Math.hypot((u+3)/9.8,v/15.4)
    if(edge>1||(hole<1&&d<1))continue
    let c
    if(d<1){
      c=m[v>8?2:v>5?1:v<-6?0:3]
      if(v>0&&hole<1.07)c=stone[2]
      if(d>.93)c=m[0]
    }else if(face<=1){
      const shine=Math.abs(v+4)
      c=m[shine<2?6:shine<6?4:v<8?3:2]
      if(d<1.08)c=m[1]
      if(face>.94)c=m[v<7?5:4]
      if(v>11&&u<0)c=m[4]
      if(v<-7||Math.abs(v-5)<1)c=m[0]
    }else{
      c=m[v<0?4:v<3?6:v<6?5:v<10?3:v<13?2:1]
      if(back>.94)c=m[v<11?5:3]
      if(Math.abs(v-5)<1||Math.abs(v+6)<1)c=m[1]
    }
    dot(c,x,y)
  }
  poly(ink,8,17,14,9,25,5,42,16,41,25,34,34,30,33,27,24,14,21)
  poly(m[2],9,17,16,10,26,6,41,16,40,25,34,32,31,32,27,23,15,20)
  poly(m[5],9,17,16,10,24,7,17,15,20,21,14,19)
  poly(m[0],16,17,33,12,40,22,32,31,29,23)
  line(m[5],32,30,38,25)
  gem(13,15,4,4,stone);gem(35,27,3,4,stone)
  if(id===0){
    // A split jaw and two enamel fangs surrounding the garnet.
    poly(ink,14,15,17,8,28,5,38,10,41,18,37,25,30,26,18,20)
    poly(red[1],15,15,19,7,29,5,38,10,40,18,35,24,28,24,18,19)
    poly(red[3],17,12,21,5,30,3,37,8,35,15,27,20,20,17)
    poly(red[4],17,12,21,5,30,3,26,8)
    poly(red[5],26,8,30,3,37,8,32,10)
    poly(red[2],17,12,25,13,27,20,20,17)
    poly(red[1],27,20,32,10,37,8,35,15)
    poly(red[4],22,10,26,8,32,10,30,13,25,13)
    for(const [x,y,w,h] of [[16,16,7,11],[23,20,4,5],[28,21,4,5],[34,18,7,13]]){
      poly(ink,x-1,y-1,x+w,y+1,x+w-1,y+h*.5,x-3,y+h+1)
      poly(gold[3],x,y,x+w-1,y+1,x+w-2,y+h*.5,x-2,y+h)
      poly(gold[6],x,y,x+w-3,y+1,x-2,y+h)
    }
    line(gold[5],35,18,39,15)
    glint(22,8,red[5])
  }else if(id===1){
    for(const [x,y,w,h] of [[12,6,9,13],[40,11,-12,14],[26,2,3,20]]){
      const a=x+w,b=y+h
      poly(ice[0],x,y,a+9,b-7,a+5,b+2,a-5,b+1,a-9,b-8)
      poly(ice[2],x,y,a+8,b-7,a+4,b+1,a-5,b,a-8,b-8)
      poly(ice[4],x,y,a-8,b-8,a-2,b-11,a+8,b-7)
      poly(ice[5],x,y,a-8,b-8,a-2,b-11)
      poly(ice[3],a-2,b-11,a-5,b,a-8,b-8)
      poly(ice[1],a+8,b-7,a-2,b-11,a-5,b,a+4,b+1)
      poly(ice[3],a+6,b-7,a-3,b,a-1,b-5)
      line(ice[5],x,y,a-2,b-11)
      line(white,a-2,b-11,a-5,b)
    }
    line(gold[3],20,19,31,25,1.1)
    glint(25,11,ice[4])
  }else if(id===2){
    poly(plum[0],14,16,18,6,29,4,41,12,38,22,28,26,18,21)
    gem(27,14,13,11,plum)
    poly(plum[5],16,12,19,8,24,8,18,16)
    poly(plum[0],29,4,39,4,31,13,38,13,22,29,25,18,18,18)
    poly(gold[3],28,3,38,3,29,13,36,13,22,28,26,17,19,17)
    poly(gold[6],28,3,35,3,26,14,34,14,24,24,29,16,21,16)
    glint(18,10,plum[4])
  }else{
    for(const p of [[12,15,7,8,18,12],[35,14,43,7,40,18],[38,24,45,23,37,30],[7,27,2,23,5,31],[28,37,34,39,25,41]]){
      poly(leaf[1],...p)
      poly(leaf[4],...p.slice(0,4),(p[0]+p[4])/2,(p[1]+p[5])/2)
    }
    poly(leaf[0],15,13,14,6,23,7,30,3,39,8,37,16,41,21,33,26,23,21)
    poly(leaf[3],15,7,21,9,26,16,19,15)
    poly(leaf[4],39,8,37,16,31,19,35,11)
    poly(leaf[2],40,20,34,24,26,20,34,19)
    gem(28,13,10,11,gold)
    gem(28,13,8,9,leaf)
    line(leaf[3],8,25,13,21,1.1)
    line(leaf[3],29,34,34,35,1.1)
    glint(25,9,leaf[5])
  }
}

export function packIcon(id){
  if(!Number.isInteger(id)||id<0||id>=12)return ''
  if(!sprites.has(id)){
    const art=canvas()
    if(id<4)ring(art,id)
    else if(id<8)pendant(art,id)
    else boot(art,id)
    sprites.set(id,art.svg())
  }
  return sprites.get(id)
}

function pendant({dot,poly,line,oval,gem,glint},id){
  function loop(x,y){
    oval(gold[0],x,y,6,5)
    oval(gold[3],x,y-1,6,4)
    oval(gold[5],x-1,y-1,5,4)
    oval(gold[1],x,y,4,3)
    oval(null,x,y,3,2)
    line(gold[2],x-3,y+4,x+3,y+4,1.6)
    line(gold[5],x-3,y+3,x+1,y+3)
  }
  if(id===4){
    loop(30,7)
    // Turn the teeth and hour indices together, keeping the crown at one.
    const polar=(i,r)=>{
      const t=(i+.62)*Math.PI/6
      return [22+r*Math.sin(t),26-r*.91*Math.cos(t)]
    }
    for(let i=0;i<12;i++){
      const corners=(r,s)=>[...polar(i-.25,r),...polar(i+.25,r),...polar(i+.28,s),...polar(i-.28,s)]
      const tooth=corners(22,16)
      poly(gold[0],...tooth.map((a,j)=>a+(j%2?2:1)))
      poly(gold[i<5?3:4],...tooth)
      poly(gold[5],...corners(22,20))
    }
    oval(gold[0],23,28,18,16.5)
    oval(gold[2],22,26,18,16.5)
    oval(gold[5],21,25,17,15.5)
    oval(gold[3],22,26,16,14.5)
    oval(gold[0],22,26,15,13.5)
    oval(ink,22,26,14,12.5)
    oval(blue[0],22,27,13,11)
    oval('1b4267',21,29,11,8)
    for(let i=0;i<12;i++){
      const [x,y]=polar(i,11.5)
      oval(i%3?gold[4]:gold[6],x,y,i%3?1:1.7)
    }
    line(ink,21,26,18,20,1.8);line(ink,21,26,30,23,1.8)
    line(gold[4],21,25,17,19,1.1);line(gold[5],21,25,29,22,1.1)
    line(red[3],19,33,23,22)
    oval(gold[1],22,26,3);oval(gold[4],22,25,2);dot(white,21,24)
    glint(10,15,gold[5])
  }else if(id===5){
    loop(29,7)
    poly(copper[0],21,9,26,6,37,10,33,18,21,16)
    poly(copper[3],22,9,34,12,31,17,21,14)
    poly(gold[5],22,9,26,7,36,10,32,12)
    poly(blue[1],19,14,33,17,31,22,37,29,37,38,30,44,20,46,9,42,5,34,7,26,13,21,18,20)
    poly(blue[4],20,14,32,17,30,23,36,29,35,37,29,43,20,44,10,40,6,34,8,27,14,22,19,21)
    poly(blue[1],23,16,32,17,29,23,35,30,31,37,14,39,9,31,14,25,21,22)
    poly(blue[2],25,16,29,17,27,24,32,28,15,27,23,22)
    poly(ice[0],9,30,14,28,24,29,34,27,36,33,31,40,21,43,12,39)
    poly(blue[3],9,30,14,27,24,28,33,26,35,30,23,34,12,33)
    poly(blue[5],10,30,14,27,24,28,33,26,26,29,15,29)
    poly(ice[2],11,32,22,32,35,29,32,35,23,40,14,38)
    poly(blue[2],13,34,22,34,33,30,23,39,16,39)
    line(white,14,23,10,27,1.2);line(white,9,30,10,34)
    line(blue[4],32,36,29,39)
    for(const [x,y] of [[18,35],[25,32],[28,23],[22,38]])oval(blue[5],x,y,1.3)
    poly(gold[0],17,11,23,11,37,15,33,22,16,17)
    poly(gold[3],17,11,23,11,37,15,33,20,17,16)
    poly(gold[5],17,11,23,11,37,15,30,15,17,13)
    line(gold[1],31,16,30,19,1.1)
    line(gold[1],18,17,20,24,1.1);line(gold[5],17,17,19,24)
    gem(19,24,5,6,gold);gem(19,24,3,4,blue)
    poly(gold[2],6,35,14,40,20,43,30,42,21,46,10,42)
    line(gold[5],8,36,19,42)
    glint(33,29,blue[4])
  }else if(id===6){
    loop(24,7)
    // Forged heart, with an exposed firebox behind three iron bars.
    poly(steel[0],3,19,8,11,17,10,24,15,31,10,40,12,45,19,43,29,25,46,6,31)
    poly(copper[2],3,20,8,11,17,10,24,15,31,10,40,12,45,19,42,27,24,45,6,29)
    poly(copper[5],3,20,8,11,17,10,24,15,31,10,40,12,33,13,24,19,16,13,10,14)
    poly(copper[1],4,21,13,25,23,39,36,23,44,19,42,27,24,45,6,29)
    poly(red[0],6,20,11,14,17,14,24,19,32,14,38,15,41,20,39,26,24,40,9,27)
    poly(red[2],8,20,12,16,18,17,24,21,32,16,37,17,39,21,36,27,24,38,11,27)
    poly(red[4],12,26,13,19,19,24,17,18,26,10,26,18,31,22,35,18,34,27,24,36)
    poly(copper[4],15,26,21,27,20,20,24,15,25,23,29,26,32,22,31,29,24,35)
    poly(gold[6],20,28,23,27,24,23,28,29,24,34)
    for(const [x,y] of [[15,23],[24,25],[33,23]]){
      line(steel[0],x,y,24+(x-24)*.7,37-Math.abs(x-24)*.7,1.75)
      line(copper[2],x-1,y,23+(x-24)*.7,36-Math.abs(x-24)*.7)
    }
    line(copper[5],17,23,19,27)
    line(copper[5],31,23,29,27)
    poly(steel[0],4,20,12,24,24,37,36,24,44,20,42,27,24,44,6,28)
    line(copper[3],6,25,23,41,1.1);line(copper[3],25,41,42,25,1.1)
    for(const x of [8,40])gem(x,25,4,4,gold)
    gem(24,39,6,6,copper);gem(24,39,3,3,red)
    glint(11,13,gold[4])
  }else{
    loop(24,7)
    poly(gold[1],2,15,13,19,24,10,35,19,46,15,41,28,32,34,24,45,16,34,7,28)
    poly(gold[4],2,15,13,19,24,10,35,19,46,15,37,25,24,16,11,25)
    poly(plum[0],4,19,13,21,24,12,35,21,44,19,39,28,24,41,9,28)
    poly(plum[2],7,21,13,22,24,14,35,22,41,21,35,28,24,38,13,28)
    poly(plum[4],12,23,24,14,36,23,24,19)
    poly(ink,6,24,17,18,24,17,31,18,42,24,31,32,24,34,17,32)
    poly(plum[5],9,24,18,20,24,19,30,20,39,24,30,30,24,32,18,30)
    oval(plum[1],24,25,8,7);oval(plum[3],24,26,7,6)
    oval(plum[4],24,28,5,4)
    poly(ink,24,18,27,24,24,32,21,24)
    oval(white,21,22,2);dot(white,27,28)
    gem(24,39,5,7,gold);gem(24,39,3,5,plum)
    for(const x of [9,39])gem(x,31,3,5,gold)
    glint(14,18,gold[5])
  }
}
function boot({poly,line,oval,gem,glint},id){
  const m=[blue,copper,ice,plum][id-8],trim=id===10?steel:gold
  // The ice skate sits higher on the same last, leaving space for its runner.
  const y=id===10?35:40
  if(id===10){
    poly(steel[1],11,33,16,33,15,41,30,39,30,32,36,32,36,39,43,37,39,43,10,46,4,42,2,37,9,41)
    poly(ice[3],3,39,9,42,42,38,38,42,10,45)
    line(white,8,43,39,39);line(ice[5],3,38,7,42)
  }
  // Stacked, notched sole. Keep an exposed edge between the heel and toe.
  poly(ink,4,y-6,37,y-11,39,y-2,28,y+1,25,y-1,21,y+3,12,y+5,4,y+2)
  poly(steel[1],5,y-3,37,y-8,38,y-3,29,y,26,y-2,20,y+2,12,y+4,5,y+1)
  for(const x of [9,14,18,32,35])line(ink,x,y+(x>28?-3:1),x,y+(x>28?-1:3))
  poly(trim[2],4,y-6,38,y-11,38,y-5,19,y+1,11,y+2,4,y)
  line(trim[5],5,y-1,12,y+1);line(trim[4],13,y+1,22,y-2)
  // Shaft with a lit front seam and a darker outside face.
  poly(ink,4,y,3,y-7,8,y-12,16,y-14,18,17,14,8,38,6,35,y-18,38,y-6,27,y-5,13,y+1)
  poly(m[0],5,y-2,5,y-7,9,y-11,17,y-13,19,16,16,9,37,7,34,y-19,37,y-7,26,y-6,13,y)
  poly(m[1],13,y-9,19,y-17,19,13,32,13,30,y-14,35,y-8,25,y-6)
  poly(m[3],13,y-11,18,y-14,20,13,25,14,23,y-15,20,y-9)
  poly(m[2],25,15,32,12,27,y-12,23,y-14)
  for(const [x,v] of [[20,17],[19,21],[16,25]]){
    line(ink,x,v,x+6,v+2,1.5)
    line(trim[4],x,v-1,x+5,v+1)
  }
  // Bevelled toe and instep.
  poly(ink,3,y-2,3,y-8,8,y-12,15,y-14,22,y-9,24,y-4,14,y+1,8,y)
  poly(m[2],4,y-3,4,y-8,9,y-12,15,y-13,21,y-9,23,y-4,14,y,8,y-1)
  poly(m[4],4,y-8,9,y-12,15,y-13,20,y-10,12,y-6)
  poly(m[5],5,y-8,10,y-12,15,y-13,12,y-9)
  poly(m[1],12,y-6,20,y-10,23,y-4,14,y)
  poly(m[3],4,y-8,12,y-6,14,y,8,y-2,4,y-3)
  line(white,6,y-8,11,y-9)
  line(trim[3],15,y-13,22,y-10,1.1);line(trim[2],22,y-10,24,y-5,1.1)
  line(trim[5],15,y-14,21,y-11)
  // Rolled cuff. The open top shows the contrasting lining.
  poly(ink,13,6,29,2,40,5,38,15,24,20,15,16)
  poly(m[2],14,6,29,3,39,5,37,14,24,19,16,15)
  poly(m[4],14,6,29,3,39,5,23,11)
  poly(ink,17,6,28,4,35,5,24,9)
  poly(m[0],20,7,34,5,24,9)
  poly(m[1],23,11,39,5,37,14,24,18)
  poly(trim[3],14,6,23,10,39,5,38,8,23,13,14,9)
  line(trim[5],14,6,22,10);line(trim[4],23,10,38,5)
  line(trim[3],16,14,23,17);line(trim[2],24,17,36,13)
  if(id===8){
    // Swept falcon feathers, each split along its shaft.
    for(const [x,v,a,b] of [[43,24,30,34],[46,16,29,31],[45,6,27,28]]){
      poly(ink,a-4,b-1,a,b-8,x-6,v+4,x,v-2,x-1,v+6,a+7,b,a,b+2)
      poly(blue[2],a-3,b-1,a,b-7,x-6,v+5,x,v,x-2,v+6,a+6,b,a,b+1)
      poly(blue[5],a-3,b-1,a,b-7,x-6,v+5,x,v,a+1,b-1)
      poly(blue[4],x,v,x-2,v+6,a+6,b)
      line(blue[1],a,b,x-4,v+6)
    }
    gem(28,28,7,7,gold);gem(28,28,4,4,blue)
    glint(26,26,blue[5])
  }else if(id===9){
    // Extra copper sabaton and riveted greaves, shaded toward the sole.
    for(const [x,v] of [[14,32],[27,24],[28,15],[30,8]]){
      poly(ink,x-3,v+2,x+9,v-3,x+13,v+5,x+3,v+11,x-2,v+9)
      poly(copper[2],x-2,v+2,x+9,v-2,x+12,v+4,x+3,v+10,x-1,v+8)
      poly(copper[4],x-2,v+2,x+9,v-2,x+11,v,x,v+5)
      poly(copper[1],x,v+5,x+11,v,x+12,v+4,x+3,v+10)
      line(copper[5],x-2,v+2,x+9,v-2)
      line(copper[3],x+3,v+8,x+11,v+4)
      oval(ink,x+5,v+4,2);oval(gold[3],x+5,v+3,1.4)
    }
    gem(20,12,5,6,gold);gem(20,12,3,4,red)
    glint(7,31,gold[5])
  }else if(id===10){
    for(const [x,v,w,h] of [[42,4,9,17],[45,13,11,12],[44,22,11,8]]){
      poly(ice[0],x,v,x-1,v+h-3,x-w,v+h+3,x-w-3,v+h-5)
      poly(ice[3],x,v,x-2,v+h-4,x-w,v+h+1,x-w-2,v+h-4)
      poly(ice[5],x,v,x-w+4,v+h-4,x-w-2,v+h-4)
    }
    poly(steel[4],12,6,23,10,40,5,38,11,35,10,32,14,29,13,24,17,21,15,17,16,14,12)
    poly(white,12,6,23,10,40,5,33,10,24,13,21,12,17,13)
    gem(28,24,7,9,steel);gem(28,24,5,7,ice)
    glint(26,21,ice[5])
  }else{
    poly(plum[1],28,16,43,3,42,14,46,12,43,22,37,25,33,32)
    poly(plum[3],28,16,43,3,40,13,33,19,45,13,42,19,35,23)
    poly(plum[4],28,16,43,3,39,9)
    oval(ink,31,25,11)
    oval(plum[0],31,25,10)
    oval(gold[3],31,25,9)
    oval(gold[5],30,24,8)
    oval(plum[0],34,22,7.7)
    gem(36,21,4,5,plum)
    line(plum[4],13,37,19,34)
    glint(24,27,gold[4])
  }
}

export {canvas as packCanvas}
