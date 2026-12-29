// 盐灯沉城 · Submerged terraces. Positive Z points south. Geometry is in metres.
import * as T from './vendor/three.module.min.js'
import {rng} from './map.js'
import {boxShadow} from './stone.js'
import {groupBlocks,terrainFilter,sightline} from './visibility.js'

const {sin,cos,PI,abs,sqrt,hypot,atan2}=Math
const Q=PI/2,D=Q/2,TAU=2*PI,pair=[-1,1]
const night=0x11233b,slate=0x334c69,ash=0x658299,blue=0x3757a2
const deep=0x133d50,teal=0x15636c,green=0x2d9a92,jade=0x35c4ae,sea=0x7eddd3
const ivory=0xfff3d3,shell=0xe0d6b5,chalk=0xc3c9bf,sand=0x98aaa6,reef=0x708781
const ink=0x351f35,bark=0x552f2a,wood=0x8d4d33,oak=0xb4713c,cedar=0xcd904c
const bronze=0x90492a,copper=0xc57334,brass=0xdf963e,gold=0xffc450,lemon=0xffe246,warm=0xffef9e
const wine=0x77213d,red=0xc13543,rose=0xf34b55,pink=0xff997c,peach=0xffcfae
const cyan=0x34dfed,ice=0xb9fff6,pearl=0xfffaf0,lavender=0xcaacff,plum=0x614975
const pick=(r,colors)=>colors[Math.floor(r()*colors.length)]
const styles=[
 [0x537681,0x5d8087,brass,cyan], [0x728b95,0x79959f,lavender,ice],
 [0x474f72,0x515875,rose,0xff7856], [0x527478,0x597d7b,oak,warm],
 [0x557b8c,0x5f8895,sea,ice], [0x84938f,0x93a39b,lemon,warm],
 [0x536978,0x5f7784,brass,warm], [0x467874,0x54827a,jade,lemon],
 [0x616684,0x6b748f,copper,lavender]
]

// Compile into three immutable source arrays, compacted in world-space cells
// by the same projection-aware filters as the mine. Only relief casts a shadow.
function bake(root,cube,mat,name,blocks,cast=false,receive=false){
 const {cells,list}=groupBlocks(blocks)
 // Gold windows must remain in the frustum along their entire travel
 // when a facade lowers, just like the shadow-casting stone beneath them.
 if(!cast)for(const cell of cells)if(cell.cuts){
   cell.box.min.y=Math.min(0,cell.box.min.y)
   cell.box.max.y=Math.max(0,cell.box.max.y)
 }
 const mesh=new T.InstancedMesh(cube,mat,list.length)
 mesh.name='tide-'+name
 mesh.receiveShadow=receive
 if(cast){mesh.castShadow=true;mesh.customDepthMaterial=boxShadow}
 const stamp=new T.Object3D(),tint=new T.Color()
 for(let i=0;i<list.length;i++){
   const [x,y,z,w,h,d,c,a=0,r=0,t=0]=list[i]
   stamp.position.set(x,y,z)
   stamp.rotation.set(t,a,r,'YXZ')
   stamp.scale.set(w,h,d);stamp.updateMatrix()
   mesh.setMatrixAt(i,stamp.matrix);mesh.setColorAt(i,tint.setHex(c))
 }
 root.add(mesh)
 return terrainFilter(mesh,cells,0,0,cast)
}
function moving(root,cube,material,name,limit,lit){
 const mesh=new T.InstancedMesh(cube,material,limit)
 const pen=new T.Object3D(),c=new T.Color()
 mesh.setColorAt(0,c)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.receiveShadow=!lit;mesh.frustumCulled=false
 mesh.name='tide-'+name;mesh.count=0;root.add(mesh)
 function box(x,y,z,w,h,d,color,a=0,roll=0,tilt=0,scaleY=1){
   if(mesh.count>=limit)return
   pen.position.set(x,y,z);pen.scale.set(w,h,d);pen.rotation.set(tilt,a,roll,'YXZ')
   pen.updateMatrix()
   if(scaleY!==1)for(let j=1;j<16;j+=4)pen.matrix.elements[j]*=scaleY
   mesh.setMatrixAt(mesh.count,pen.matrix);mesh.setColorAt(mesh.count++,c.setHex(color))
 }
 function finish(){
   mesh.visible=mesh.count>0
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges()
     if(mesh.count){attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true}
   }
 }
 return {box,finish,reset:()=>{mesh.count=0}}
}

// A local frame for a quay, ship, or tower. Its positive Z is its front.
function frame(ctx,x,z,a=0,part=null){
 const ca=cos(a),sa=sin(a)
 const X=(u,v)=>x+ca*u+sa*v,Z=(u,v)=>z+ca*v-sa*u
 const write=list=>(u,y,v,w,h,d,c,yaw=0,r=0,t=0)=>{
   const box=[X(u,v),y,Z(u,v),w,h,d,c,a+yaw,r,t]
   if(part)box.cover=part
   list.push(box)
 }
 function light(u,y,v,c=gold,r=3.8,power=2.15){
   const position=[X(u,v),y,Z(u,v),c,r]
   if(part)position.cover=part
   ctx.lamps.push(position)
   ctx.sources.push([...position,power])
 }
 return {b:write(ctx.props),f:write(ctx.floor),l:write(ctx.glow),light,X,Z,roll:ctx.roll,part,a}
}
function cover(ctx,x,z,r,h){
 const c={x,z,r,h,scale:1}
 ctx.covers.push(c)
 return c
}
function strut(b,x,y,z,X,Y,Z,w,c,h=w){
 const dx=X-x,dy=Y-y,dz=Z-z,k=hypot(dx,dz)
 b((x+X)/2,(y+Y)/2,(z+Z)/2,w,h,hypot(k,dy)+.012,c,atan2(dx,dz),0,-atan2(dy,k))
}
function rim(b,x,y,z,r,w,d,c,n=24,start=0,end=TAU){
 const step=(end-start)/n
 for(let i=0;i<n;i++){
   const a=start+(i+.5)*step
   b(x+cos(a)*r,y+sin(a)*r,z,2*r*Math.tan(step/2)+.014,w,d,c,0,a+Q)
 }
}
function circ(b,x,y,z,r,w,h,c,n=32,fill=.99,phase=0){
 for(let i=0;i<n;i++){
   const a=i*TAU/n+phase
   b(x+sin(a)*r,y,z+cos(a)*r,2*r*Math.tan(PI/n)*fill,h,w,c,a)
 }
}
function orb(b,x,y,z,r,c){
 for(let i=-3;i<=3;i++){
   const s=r*sqrt(1-i*i/12.9)
   b(x,y+i*r*.272,z,s*1.91,r*.277,s*1.13,c)
   b(x,y+i*r*.272,z,s*1.13,r*.272,s*1.91,c)
   b(x,y+i*r*.272,z,s*1.62,r*.274,s*1.62,c)
 }
}
function salt({b,l,light},x,y,z,c=warm,s=1){
 b(x,y-.46*s,z,.63*s,.25*s,.63*s,bronze)
 b(x,y+.42*s,z,.73*s,.16*s,.73*s,copper)
 b(x,y+.56*s,z,.41*s,.15*s,.41*s,brass,D)
 b(x,y+.725*s,z,.124*s,.22*s,.124*s,gold)
 l(x,y,z,.52*s,.76*s,.52*s,c)
 for(const i of pair)for(const j of pair)b(x+i*.253*s,y,z+j*.253*s,.065*s,.76*s,.065*s,bronze)
 light(x,y,z,c===warm?0xffad3b:c,4.31*s)
}
function fan({b,l},x,y,z,k,a=0,col=rose){
 const branch=(u,v,U,V,w,c)=>{
   strut(b,x+cos(a)*u*k,y+v*k,z-sin(a)*u*k,x+cos(a)*U*k,y+V*k,z-sin(a)*U*k,w*k,c)
 }
 branch(0,0,0,.61,.229,col===rose?wine:deep)
 for(const i of pair){
   branch(0,.42,i*.54,.72,.163,col)
   branch(i*.54,.72,i*.54,1.13,.135,col)
   branch(i*.54,.84,i*.88,1.03,.103,col)
   branch(i*.88,1.03,i*.88,1.31,.104,col)
   branch(i*.54,1.09,i*.398,1.34,.098,col)
   branch(0,.64,i*.159,.98,.118,col)
   branch(i*.159,.98,i*.159,1.49,.103,col)
   for(const [u,v] of [[.88,1.34],[.16,1.51],[.4,1.38]]){
     const d=k*.125
     l(x+i*cos(a)*u*k,y+v*k,z-i*sin(a)*u*k,d,d*1.5,d,col===rose?pink:ice,a)
   }
 }
}
function rope(b,x,y,z,X,Y,Z,sag,c=bark,w=.055){
 let u=x,v=y,r=z
 for(let i=1;i<=8;i++){
   const t=i/8,px=x+(X-x)*t,py=y+(Y-y)*t-4*sag*t*(1-t),pz=z+(Z-z)*t
   strut(b,u,v,r,px,py,pz,w,c);u=px;v=py;r=pz
 }
}

// Every diagonal uses the same |x|+|z| boundary as floorAt. The rotated
// stones under the four corners finish the cut without a stair-step edge.
function terrace(ctx,room){
 const {x,z,id}=room,{f,l,roll}=frame(ctx,x,z)
 const cut=24-(room.rim??21),edge=12-cut,colors=styles[id]
 function slab(y,h,c,inset){
   const r=12-inset,e=edge-inset*(sqrt(2)-1),d=r-e
   f(0,y,0,2*r,h,2*e,c)
   if(d<.001)return
   for(const i of pair){
     f(0,y,i*(r+e)/2,2*e,h,d,c)
     for(const j of pair)f(i*e,y-.006,j*e,d*sqrt(2),h,d*sqrt(2),c,D)
   }
 }
 slab(-.39,.706,deep,0)
 slab(-1.01,.605,slate,.19)
 slab(-1.374,.197,brass,.08)
 slab(-2.21,1.502,deep,.42)
 // Broad grout channels make the altitude and shape of the causeway clear.
 const step=1.5
 for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const u=(i-7.5)*step,v=(j-7.5)*step,ax=abs(u),az=abs(v)
   if(ax+az+step>12+edge+.001)continue
   const border=Math.max(ax,az)>10.5||ax+az+step>11+edge
   const lane=Math.min(ax,az)<3.8
   let tint=border?pick(roll,[sand,chalk,sand,reef]):pick(roll,[colors[0],colors[1]])
   if(lane&&!border&&Math.max(ax,az)>8)tint=pick(roll,[reef,sand,colors[1]])
   const board=(id===3||id===6)&&!border&&Math.max(ax,az)>7.5
   if(board){
     for(const q of pair)f(u,-.091,v+q*.375,1.483,.18,.727,pick(roll,[wood,oak,wood,0x866352]))
   }else f(u,-.09,v,1.477,.18,1.478,tint)
   if(roll()<.29){
     const a=roll()*PI
     f(u+.18,.005,v+.2,.31,.011,.054,border?chalk:colors[0],a)
     f(u+.29,.007,v+.048,.137,.015,.076,sand,a+.12)
   }
 }
 if(cut>0){
   for(const i of pair)for(const j of pair){
     for(let n=0;n<Math.round(cut/step);n++){
       const u=12-step*(n+1),v=edge+n*step
       // One right triangle remains uncovered per row.
       f(i*u,-.054,j*v,step*sqrt(2),.088,step*sqrt(2),sand,D)
     }
     const d=12-cut/2,a=i*j*D
     f(i*(d-.134),.005,j*(d-.134),cut*sqrt(2)-.386,.068,.368,chalk,a)
     f(i*(d-.345),.013,j*(d-.345),cut*sqrt(2)-1.02,.047,.061,bronze,a)
   }
 }
 // Cartouches surround a 7.2 m clear circle. Each district has a different
 // tide dial. Only horizontal inlays reach the paths through the four gates.
 const n=[12,16,9,14,24,8,8,18,12][id]
 circ(f,0,.007,0,4.11,.194,.024,deep,48)
 circ(f,0,.012,0,4.36,.063,.029,colors[2],48)
 circ(f,0,.018,0,4.114,.081,.018,colors[2],n*2,.57)
 for(let i=0;i<n;i++){
   const a=i*TAU/n
   f(sin(a)*4.57,.014,cos(a)*4.57,.162,.027,.38,colors[2],a+D)
   if(i%2===0)l(sin(a)*4.764,.024,cos(a)*4.764,.088,.019,.12,colors[3],a)
 }
 for(let side=0;side<4;side++){
   const a=side*Q,p=frame(ctx,x,z,a)
   const linked=(side===0?id<6:side===2?id>=3:side===1?id%3<2:id%3>0)
   const start=linked?3.8:0
   for(const i of pair){
     const u=i*(edge+start)/2
     p.f(u,.009,11.799,edge-start,.081,.399,chalk)
     p.f(u,-.519,11.99,edge-start,.256,.048,bronze)
     p.f(u,.017,11.467,edge-start,.045,.076,brass)
     p.f(i*3.61,.007,9.68,.145,.028,4.62,deep)
     if(linked){
       p.f(i*3.61,.019,9.67,.06,.022,4.64,brass)
       for(let k=0;k<3;k++)p.f(i*.32,.012,9.25+k*.52,.74,.029,.122,k===1?colors[2]:chalk,-i*.48)
     }
     // Broken shells, fossils and ochre seams in the mortar.
     for(let j=0;j<5;j++){
       const u=i*(4.97+roll()*4.73),v=7.43+roll()*3.57
       if(abs(u)+v>11.57+edge)continue
       const c=pick(roll,[ivory,reef,sand,shell,pink]),sz=.074+roll()*.118
       for(let q=-1;q<2;q++)p.f(u+sz*q*.65,.023,v,sz*.87,q?.061:.092,sz*(q?1.15:1.66),c,q*.37)
     }
     for(let j=0;j<3;j++){
       const u=i*(4.93+j*1.53)
       p.f(u,-3.45,11.135,.91,5.2,1.385,slate)
       p.f(u,-1.87,11.344,1.142,.44,1.406,reef)
       p.f(u,-3.68,11.31,.944,.236,1.452,bronze)
       if(j!==1)p.l(u,-2.71,12.05,.266,.506,.09,id===2?rose:0x2596b1)
     }
   }
 }
}
// Inlaid stone is flush with the paving. Each terrace has its own readable
// outline at the normal play zoom, even while its skyline is off camera.
function mosaic(ctx,room){
 const {id,x,z}=room,p=frame(ctx,x,z),{f}=p
 const mark=(u,v,U,V,w,c,y=.024)=>strut(f,u,y,v,U,y,V,w,c,.018)
 if(id===0){
   // A cracked chapter ring and inlaid Roman hour marks.
   circ(f,0,.012,0,5.706,.413,.027,deep,60)
   circ(f,0,.018,0,5.924,.069,.025,brass,60)
   for(let i=0;i<12;i++){
     const a=i*TAU/12,q=frame(ctx,x,z,a)
     q.f(0,.028,5.69,.159,.018,.329,brass)
     if(i===8)continue
     if(i%3===0){
       for(const k of pair)q.f(0,.025,5.034,.086,.017,.641,shell,k*.531)
     }else for(const k of i%3===2?pair:[0])q.f(k*.102,.029,5.026,.076,.017,.537,shell)
   }
   for(const i of pair){
     const u=i*8.265,v=-1.745*i
     circ(f,u,.011,v,1.408,.423,.021,deep,24)
     circ(f,u,.021,v,1.413,.124,.027,bronze,24)
     circ(f,u,.014,v,1.792,.486,.021,bronze,12,.47)
     for(let j=0;j<3;j++)f(u,.014,v,.301,.029,2.593,bronze,j*PI/3)
   }
 }else if(id===1){
   for(let j=0;j<16;j++){
     const a=j*TAU/16,q=frame(ctx,x,z,a),r=j%4===0?7.719:j%2?6.631:6.36
     const c=j%2?plum:ivory
     for(const k of pair){
       strut(q.f,k*.18,.014,4.62,k*.797,.014,5.657,.17,c,.017)
       strut(q.f,k*.797,.014,5.657,0,.014,r,.17,c,.017)
     }
     q.f(0,.021,5.665,.551,.022,.554,j%2?lavender:sea,D)
   }
 }else if(id===2){
   for(let j=0;j<16;j++){
     const a=j*TAU/16,q=frame(ctx,x,z,a)
     for(let k=0;k<4;k++)q.f(-.08*k,.018,4.827+k*.385,1.151-k*.296,.027,.39,k===3?rose:k===2?red:wine,a*.023)
     if(j%2===0)continue
     let px=.1,pz=6.172
     for(let n=0;n<5;n++){
       const u=sin(n*4.501+j)*.39,v=pz+.661
       strut(q.f,px,.018,pz,u,.018,v,.243-n*.03,ink,.021)
       if(n%2===1)strut(q.f,px,.029,pz,u+.381,.029,v,.087,red,.021)
       px=u;pz=v
     }
   }
 }else if(id===3){
   for(const i of pair){
     const u=8.34*i
     circ(f,u,.019,-2.329,.456,.208,.016,shell,12)
     mark(u,-1.96,u,2.675,.219,shell)
     mark(u-1.375,-1.145,u+1.375,-1.145,.22,shell)
     for(const j of pair){
       mark(u,2.664,u+1.438*j,1.554,.232,shell)
       mark(u+1.438*j,1.554,u+1.669*j,.624,.176,shell)
       f(u+1.669*j,.025,.624,.492,.026,.49,shell,D)
       const v=1.818*i
       for(let k=0;k<3;k++)f(v,.018,7.602*j+k*.337,1.275,.021,.132,k%2?deep:brass)
     }
   }
 }else if(id===4){
   // Twin stained-glass flukes on either side of the central basin.
   for(const i of pair)for(const j of pair){
     let u=4.518*i,v=0
     for(let k=0;k<10;k++){
       const t=k*.1,a=t*1.146
       const U=i*(4.61+5.418*t),V=j*(.267+2.97*sin(a))
       const width=.175+1.037*sin(t*PI)
       mark(u,v,U,V,width+.289,deep,.012)
       mark(u,v,U,V,width,k%3?jade:sea,.022)
       mark(u,v,U,V,.081,ivory,.036)
       u=U;v=V
     }
     for(let k=0;k<4;k++)f((.912+k*.487)*i,.021,(7.581+.324*k)*j,.381,.023,.384,k%2?ivory:sea,D)
   }
 }else if(id===5){
   for(const i of pair)for(const j of pair){
     for(let n=0;n<3;n++){
       const r=7.811+n*.637
       mark(i*4.041,j*r,i*r,j*r,.219,n%2?ivory:teal)
       mark(i*r,j*4.041,i*r,j*r,.214,n%2?ivory:teal)
       f(i*r,.034,j*r,.351,.021,.352,n%2?gold:shell,D)
     }
   }
   for(let j=0;j<24;j++){
     const a=j*TAU/24
     f(sin(a)*5.433,.019,cos(a)*5.433,.236,.027,j%2?.844:1.467,j%2?ivory:lemon,a)
   }
 }else if(id===6){
   for(let j=0;j<8;j++){
     const q=frame(ctx,x,z,j*D)
     const length=j%2?2.018:3.828
     for(let k=0;k<8;k++){
       const w=.964-k*.116,v=4.585+(k+.5)*length/8
       q.f(-w*.5,.012,v,w,.026,length/8,teal)
       q.f(w*.5,.013,v,w,.027,length/8,k<6?shell:brass)
     }
     q.f(0,.027,4.626+length*.5,.073,.017,length,brass)
   }
   circ(f,0,.006,0,6.632,.162,.019,copper,64,.781)
 }else if(id===7){
   for(let j=0;j<8;j++){
     const a=j*D+.25,q=frame(ctx,x,z,a)
     let u=0,v=4.38
     for(let k=0;k<6;k++){
       const U=sin(k*.648)*1.154,V=4.961+k*.586
       strut(q.f,u,.022,v,U,.022,V,.159,teal,.019)
       for(const i of pair){
         q.f(U+i*.423,.016,V+.162,.465,.023,.856,k%2?green:jade,-i*.933)
         q.f(U+i*.548,.031,V+.247,.069,.014,.631,sand,-i*.933)
       }
       u=U;v=V
     }
     q.f(u,.026,v+.271,.677,.028,.677,j%2?pink:gold,D)
   }
 }else{
   for(let j=0;j<4;j++){
     const q=frame(ctx,x,z,j*Q)
     for(let k=-3;k<=3;k++){
       const x=k*2.16
       q.f(x,.014,8.128,2.176,.026,2.127,night)
       for(const i of pair){
         q.f(x,.025,8.128+i*.917,2.16,.019,.103,copper)
         q.f(x+.305*i,.024,8.128+.335*i,.129,.017,1.249,brass)
         q.f(x+.535*i,.024,8.128-.284*i,.559,.017,.111,brass)
       }
     }
     for(let k=0;k<3;k++)q.f(0,.019,5.18+k*.6,.715-.135*k,.023,.72-.135*k,k%2?brass:shell,D)
   }
 }
}

function bridge(ctx,x,z,a){
 const p=frame(ctx,x,z,a),{f,l}=p
 f(0,-.377,0,7.6,.603,8,night)
 for(let n=0;n<16;n++){
   const v=-3.75+n*.5,c=n%4===0?chalk:n%2?sand:reef
   f(0,-.089,v,7.6,.178,.481,c)
   for(const i of pair)f(i*3.17,.011,v,.116,.029,.117,bronze,D)
 }
 for(const i of pair){
   f(i*3.645,.013,0,.308,.075,8,brass)
   f(i*2.655,.008,0,.161,.037,8,teal)
   f(i*3.53,-.598,0,.606,.822,8,copper)
   for(const j of pair){
     f(i*4.376,-2.555,j*2.57,.968,5.74,.936,deep)
     f(i*4.376,.38,j*2.57,1.059,.185,1.063,brass)
     f(i*4.376,-.395,j*2.57,1.18,.211,1.172,copper)
     salt(p,i*4.376,.936,j*2.57,warm,.788)
     strut(f,i*3.447,-2.51,j*3.98,i*3.447,-.729,j*.85,.332,bronze)
     l(i*2.653,.025,j*1.998,.108,.02,.636,ice)
   }
   rope(f,i*4.376,.249,-2.57,i*4.376,.249,2.57,.674,bronze,.133)
 }
}
// Ground slabs never retract. Only the carved body above the footing
// lowers when the player crosses behind the collision volume.
function pier(ctx,room,i,j){
 const {id}=room,x=room.x+6*i,z=room.z+6*j
 const base=frame(ctx,x,z),{f}=base
 const color=styles[id][2],h=(j<0?2.02:1.31)+(i<0?.2:0)
 const block=cover(ctx,x,z,1.22,h+2.23)
 const p=frame(ctx,x,z,0,block),{b,l}=p
 f(0,.089,0,1.86,.183,1.86,deep)
 f(0,.191,0,1.795,.067,1.795,brass)
 b(0,.311,0,1.717,.293,1.717,chalk)
 b(0,.412+h*.5,0,1.289,h,1.286,id===2?plum:id===6||id===3?bark:id===8?wood:teal)
 for(const s of pair)for(const v of pair){
   b(.642*s,.385+h*.5,.642*v,.192,h,.201,id===2?red:color)
   b(.647*s,.62,.647*v,.241,.273,.254,bronze)
 }
 for(const s of pair){
   b(.651*s,.38+.5*h,0,.07,h*.76,.464,night)
   b(0,.38+.5*h,.651*s,.464,h*.76,.07,night)
   l(.692*s,.38+.5*h,0,.048,h*.52,.152,styles[id][3])
   l(0,.38+.5*h,.692*s,.152,h*.52,.048,styles[id][3])
 }
 const y=h+.411
 b(0,y-.088,0,1.475,.192,1.47,bronze)
 b(0,y+.098,0,1.654,.208,1.654,id===2?slate:shell)
 // The same square footing carries the local architectural order.
 if(id===0){
   for(const i of pair){
     b(0,.35+h/2,i*.703,1.042,h*.706,.093,deep)
     b(i*.703,.35+h/2,0,.093,h*.706,1.042,deep)
     for(const q of pair){
       l(q*.211,.381+h/2,i*.76,.079,h*.513,.045,warm)
       l(i*.76,.381+h/2,q*.211,.045,h*.513,.079,warm)
     }
   }
 }else if(id===2){
   for(const i of pair)for(const j of pair){
     b(i*.678,h*.521+.345,j*.678,.184,h*.843,.182,red)
     b(i*.694,h*.753+.374,j*.694,.305,.148,.316,shell)
   }
   b(0,.621,0,1.718,.216,1.711,wine)
 }else if(id===3){
   for(const i of pair){
     for(const k of pair){
       b(i*.74,y*.53,k*.208,.116,h*.897,.172,oak)
       b(k*.208,y*.53,i*.74,.172,h*.897,.116,oak)
     }
   }
   for(let k=0;k<3;k++)b(0,.627+k*.144,0,1.662,.115,1.665,k===1?wood:cedar)
 }else if(id===4||id===1){
   for(let k=0;k<3;k++){
     const w=1.705-k*.133
     b(0,.565+k*.165,0,w,.171,w,k%2?id===1?lavender:jade:chalk)
   }
   for(const s of pair)b(0,y-.313-s*.084,0,1.582,.097,1.582,s<0?chalk:brass)
 }else if(id===7){
   for(const sign of pair)for(const k of pair){
     b(k*.317,.819,sign*.786,.23,.919,.095,green,0,-k*.54)
     b(sign*.786,.819,k*.317,.23,.919,.095,green,Q,-k*.54)
   }
 }else if(id===8){
   for(let k=0;k<3;k++){
     b(0,.583+k*h*.259,0,1.57,.107,1.578,oak)
     for(let n=-2;n<=2;n++){
       const c=[wine,plum,teal,bronze,red][(n+2+k)%5]
       b(n*.215,.578+(k+.5)*h*.259,.73,.197,h*.203,.129,c)
       b(.73,.578+(k+.5)*h*.259,n*.215,.129,h*.203,.197,c)
     }
   }
 }
 if(id===0||id===6){
   if(i===j)salt(p,0,y+.73,0,warm,.93)
   else{
     for(let k=0;k<4;k++)b(0,y+.31+k*.175,0,1.25-k*.208,.18,1.25-k*.208,k%2?gold:bronze,D)
     l(0,y+1.065,0,.294,.294,.294,cyan,D,D)
   }
 }else if(id===1){
   for(let n=-2;n<=2;n++)b(n*.257,y+.485,-.195,.294,.745-.077*abs(n),.456,n%2?lavender:chalk,0,-n*.25)
   orb(l,0,y+.659,.242,.36,pearl)
 }else if(id===2){
   for(const s of pair){
     b(s*.396,y+.575,0,.299,.784,.592,rose,0,-s*.437)
     b(s*.579,y+1.139,0,.163,.562,.262,pink,0,s*.08)
   }
   l(0,y+.703,0,.332,.419,.332,0xff985a,D,D)
 }else if(id===3||id===7){
   fan(p,0,y+.143,0,.791,D,i===j?rose:green)
   b(0,y+.304,0,1.106,.259,1.093,id===7?jade:oak)
 }else if(id===4){
   for(let k=0;k<4;k++){
     b(i*(.3-.07*k*k),y+.445+k*.42,0,.358,.545,.565,k<3?ivory:sea,0,.35*i*k)
     l(i*(.301-.07*k*k),y+.457+k*.42,.292,.097,.48,.046,ice,0,.35*i*k)
   }
 }else if(id===5){
   for(let k=0;k<4;k++)b(0,y+.32+k*.2,0,1.29-k*.273,.2,1.27-k*.272,k%2?chalk:ivory,k*.18)
 }else{
   for(let k=0;k<4;k++){
     const a=-.18+.16*k
     b(0,y+.329+k*.298,0,1.09,.279,.81,[wine,teal,blue,bark][k],a)
     b(0,y+.331+k*.298,0,.988,.157,.844,shell,a)
   }
 }
}

// Large landmarks stand on independent foundations in the flooded streets.
// Sample positions reserve the quay for the building when planting reefs.
function landmark(ctx,room,u,v,a,w,d,h,mat){
 const x=room.x+u,z=room.z+v,span=w/2
 const part=cover(ctx,x,z,d*.54+.4,h)
 part.rx=a===Q?d/2:span;part.rz=a===Q?span:d/2
 const p=frame(ctx,x,z,a,part),{b}=p
 part.samples=[]
 for(let j=0,n=Math.ceil(w/1.32);j<=n;j++){
   const s=span*(2*j/n-1)
   part.samples.push([p.X(s,0),p.Z(s,0)])
 }
 const {f}=frame(ctx,x,z,a)
 f(0,-3.21,0,w-.24,5.82,d-.38,slate)
 for(let n=0;n<Math.ceil(w/1.675);n++){
   const m=Math.ceil(w/1.675),u=w*((n+.5)/m-.5)
   f(u,-.34,0,w/m-.044,.59,d,mat)
   f(u,-1.12,0,.44,1.175,d-.071,bronze)
 }
 f(0,-.737,0,w,.239,d-.016,deep)
 b(0,.054,0,w,.179,d-.064,mat)
 return p
}

// I. The bells still turn under a cracked enamel face.
function clockTower(ctx,room){
 const p=landmark(ctx,room,-15.57,1.12,Q,8.17,6.28,13.7,reef)
 const {b,l}=p
 b(0,2.474,0,5.718,4.84,4.31,sand)
 for(const i of pair){
   b(i*2.647,4.135,.1,.69,8.17,5.01,shell)
   b(i*2.637,.644,.233,1.11,1.109,5.348,bronze)
   b(i*2.659,6.486,.181,.489,4.319,5.277,reef)
   for(let n=0;n<4;n++)b(i*2.65,1.63+n*1.861,.174,.839,.254,5.216,brass)
   salt(p,i*3.576,1.45,2.241,warm,1.15)
   b(i*3.576,.469,2.241,.939,.92,.945,teal)
 }
 b(0,1.832,2.216,3.201,3.448,.204,night)
 rim(b,0,2.036,2.418,1.441,.379,.42,bronze,12,0,PI)
 for(const i of pair)b(i*1.441,1.105,2.416,.379,1.871,.42,copper)
 for(let n=0;n<3;n++){
   const u=(n-1)*.933,y=n===1?1.806:1.259
   b(u,(y+3.19)*.5,2.522,.074,3.19-y,.073,brass)
   b(u,y,2.552,.535,.664,.562,copper)
   b(u,y-.36,2.552,.787,.174,.792,gold)
   l(u,y-.545,2.552,.252,.284,.25,warm)
 }
 b(0,4.053,0,6.574,.42,5.147,bronze)
 b(0,6.887,0,4.93,5.71,4.923,teal)
 const y=6.902
 for(const [r,w,c,z] of [[2.59,.287,brass,2.554],[2.319,.25,bronze,2.592],[1.84,.106,copper,2.624]])rim(b,0,y,z,r,w,.304,c,32)
 for(let i=0;i<12;i++){
   const a=i*PI/6
   if(i===8)continue
   l(sin(a)*2.025,y+cos(a)*2.025,2.776,i%3?.109:.215,i%3?.29:.495,.091,warm,0,-a)
 }
 strut(b,0,y,2.848,1.204,y+1.506,2.848,.125,ivory)
 strut(b,0,y,2.934,-1.258,y+.415,2.934,.205,gold)
 l(0,y,3.03,.424,.439,.183,ice,0,D)
 for(let n=0;n<3;n++)b(-1.519+n*.23,y-1.195+n*.364,2.552,.083,.519,.118,night,0,n===1?.315:-.674)
 b(0,9.881,0,6.523,.421,5.412,shell)
 for(const i of pair)for(const j of pair){
   const d=i*j<0?1.883:2.174
   b(i*2.26,10.908,j*1.951,.38,d,.389,brass)
 }
 for(let n=0;n<4;n++)b(-.224*n,12.067+.368*n,0,6.28-n*1.18,.43,5.518-n*.968,n%2?green:teal,0,.108)
 strut(b,-1.347,13.315,0,-2.653,14.736,0,.281,brass)
 fan(p,2.14,9.984,1.486,1.41,D)
 p.light(0,2.04,2.814,gold,5.21)
}

// II. A fan of nacre with a suspended moon in its hinge.
function motherOfPearl(ctx,room){
 const p=landmark(ctx,room,4.28,-14.92,0,12.187,5.32,7.45,ivory)
 const {b,l}=p
 for(let k=0;k<4;k++)b(0,.285+k*.342,.073,9.804-k*1.014,.349,4.871-k*.479,k%2?gold:plum)
 for(let i=-7;i<=7;i++){
   const a=.172*i,r=5.986-.024*i*i
   const x=r*sin(a),y=1.12+r*cos(a)
   strut(b,.07*i,1.156,-.31,x,y,-1.824,.914,i%2?lavender:ivory,.718)
   strut(b,.083*i,1.473,.088,x,y,-1.332,.164,i%2?shell:peach)
   b(x,y,-1.541,.893,.511,.963,shell,0,-a)
   l(x,y,-1.032,.439,.169,.117,pearl,0,-a)
   const s=i/7
   b(3.48*s,1.694+s*s*.258,.782,.592,.281,3.291-s*s,ivory,.326*s,0,-.159)
 }
 orb(b,0,3.526,.073,1.946,lavender)
 orb(l,.159,3.654,.361,1.77,pearl)
 l(-.626,4.257,1.831,.547,.465,.18,ice)
 p.light(0,3.521,1.635,0xffdfca,6.774)
 for(const i of pair){
   fan(p,i*4.631,.105,1.103,1.564,-.22*i)
   salt(p,i*5.525,1.176,-.619,warm,1.095)
   b(i*5.525,.327,-.619,1.039,.621,1.068,bronze)
 }
}

// III. An enormous coral-encrusted jaw surrounds the egg chamber.
function maw(ctx,room){
 const p=landmark(ctx,room,1.884,-15.41,0,18.26,6.398,10.85,plum)
 const {b,l}=p
 b(0,3.33,-.624,10.983,6.526,2.871,ink)
 b(0,3.172,1.038,7.612,5.149,.706,night)
 for(let n=0;n<4;n++)rim(b,0,.903,1.508+n*.198,2.84+n*.729,.681,.494,n%2?wine:red,20,0,PI)
 for(const i of pair){
   b(i*4.752,3.194,.816,1.987,6.073,3.469,slate,0,-i*.135)
   for(let k=0;k<5;k++){
     const u=i*(3.269+k*.518)
     b(u,6.174+.326*k,.332,1.389,1.854,3.758,k<2?slate:plum,0,-i*.296)
   }
   b(i*3.119,5.797,2.307,3.693,1.155,.694,night,0,i*.367)
   l(i*3.119,5.872,2.681,2.458,.604,.279,rose,0,i*.367)
   l(i*3.155,5.974,2.853,.306,.543,.146,lemon,0,i*.216)
   strut(b,i*1.47,6.21,2.75,i*5.477,7.999,2.75,.547,shell,.722)
   strut(b,i*5.266,6.872,-.21,i*7.071,8.144,-.442,1.004,sand)
   strut(b,i*7.071,8.144,-.442,i*7.556,10.856,-.669,.651,shell)
   strut(b,i*7.631,10.715,-.669,i*7.138,12.009,-.76,.344,ivory)
   for(let j=0;j<5;j++){
     const u=i*(j+.53)*.813,y=4.624-.135*j*j,h=j===3?2.31:.995+j*.145
     b(u,y,2.438,1.005,1.195,.979,slate)
     b(u,y-h*.334-.451,2.658,.535,h*.703,.61,shell,0,-i*.16)
     b(u-i*.091,y-h*.798-.428,2.681,.291,h*.347,.336,ivory,0,-i*.173)
     b(u,.778,2.634,.395,j===3?1.53:.971,.521,chalk,0,i*.178)
   }
   fan(p,i*6.86,.134,1.515,2.126,-i*.29)
   p.light(i*3.068,4.246,2.749,rose,6.188)
 }
 for(let n=-2;n<=2;n++)b(n*.962,7.799-.297*abs(n),.083,.775,4.129-.842*abs(n),1.355,n%2?red:bronze,0,-n*.249)
 l(0,7.241,2.228,.924,.929,.596,rose,D,D)
 for(const side of pair){
   const q=landmark(ctx,room,14.095,side*6.552,Q,6.493,3.74,3.666,slate)
   for(let i=-1;i<=1;i++){
     const u=i*1.733,v=cos(i*3.97)*.676
     orb(q.b,u,1.169,v,.923,plum)
     for(let k=0;k<3;k++)q.l(u-.27+.281*k,1.289+.211*k,v+.806,.123,.431,.083,k%2?rose:pink,0,-.386)
     q.b(u,.542,v,1.696,.76,1.642,wine,D)
   }
   q.light(0,1.886,0,rose,4.804)
 }
}

// IV. A listing frigate, cut short just behind its mainmast.
function wreck(ctx,room){
 const p=landmark(ctx,room,-15.853,-.639,Q,18.447,7.29,10.4,wood)
 const {b,l}=p
 for(let i=0;i<7;i++){
   const y=.23+i*.456
   b(.373,y,0,13.168+i*.724,.464,3.326+i*.512,i%2?wood:bark,0,-.086)
   b(.373,y,1.687+i*.257,13.198+i*.724,.437,.098,i===5?bronze:i%2?oak:wood,0,-.086)
 }
 for(let k=-4;k<5;k++){
   const x=k*1.615,y=2.356-.087*x
   b(x,y,3.057,.925,.843,.585,bronze,0,-.086)
   b(x,y,3.398,.623,.595,.152,night,0,-.086)
   if(k%2)l(x,y,3.509,.417,.389,.093,0xff9147,0,-.086)
   b(x+.657,y+.977,3.015,.154,1.113,.156,cedar,0,-.086)
 }
 strut(b,-8.118,4.426,3.017,7.693,3.087,3.017,.194,cedar)
 strut(b,-1.116,3.227,0,.347,11.996,0,.446,oak)
 strut(b,4.659,2.268,0,6.664,7.081,0,.392,oak)
 strut(b,-4.496,9.329,0,4.105,10.772,0,.328,cedar)
 rope(b,-8.062,4.052,0,.312,11.922,0,.747)
 rope(b,.312,11.922,0,6.664,7.081,0,1.06)
 rope(b,6.664,7.081,0,9.37,2.721,0,.519)
 for(let i=-5;i<=5;i++){
   if(i===2||i===-4)continue
   const x=i*.66,y=9.931+x*.168,h=3.961+.408*sin(i*4.6)-(i===-2?1.778:0)
   b(x-.267,y-.5*h,.658,.648,h,.105,i%3?shell:sand,0,-.128,.172)
   b(x-.481,y-h+.473,1.074,.62,.379,.108,red,0,-.128,.172)
 }
 for(let i=0;i<3;i++)fan(p,-6.436+i*1.16,3.617,1.816,1.014+i*.323,i)
 const q=landmark(ctx,room,-14.061,10.839,Q,4.401,3.654,4.726,teal)
 rim(q.b,0,2.474,0,1.869,.344,.596,oak)
 for(let i=0;i<8;i++){
   const a=i*D
   strut(q.b,0,2.474,0,2.136*cos(a),2.474+2.136*sin(a),0,.196,copper)
 }
 q.b(0,2.474,0,.661,.592,2.862,bronze,D)
 q.light(0,2.368,.459,gold,4.165)
}

// V. A fossil in sea glass. The spine, suspended ribs and bifurcated tail
// follow the same arch so the profile remains legible from the plaza.
function whale(ctx,room){
 const p=landmark(ctx,room,10.707,-15.229,0,12.916,5.845,7.93,teal)
 const {b,l}=p
 for(const i of pair){
   for(let n=0;n<5;n++){
     const v=i*(.541+n*.273)
     b(-5.819+n*.575,2.982+.06*n,v,.792,.678,.312,ivory,0,.07)
     b(-5.827+n*.576,4.367+.263*n,v,.831,.721,.489,sea,0,.456)
     b(-5.863+n*.581,3.39+.122*n,v,.167,.638+.21*n,.192,shell,0,.098)
   }
   b(-3.343,4.796,i*1.497,1.241,1.102,.699,deep)
   rim(b,-3.444,4.838,i*1.878,.564,.234,.295,chalk,12)
   l(-3.444,4.838,i*1.986,.524,.518,.211,ice,0,D)
   strut(b,-2.699,3.445,i*.748,-1.149,1.864,i*2.569,.541,chalk)
   strut(b,-1.149,1.864,i*2.569,.274,1.538,i*2.712,.361,sea)
   strut(b,4.269,3.76,0,5.658,4.152,i*1.87,.462,ivory)
   strut(b,5.583,4.143,i*1.87,5.854,4.889,i*2.532,.312,sea)
   for(let j=0;j<4;j++)b(5.258+j*.216,4.031+j*.104,i*(.442+.448*j),1.879-.225*j,.296,.438,j%2?jade:chalk,-i*.347)
 }
 b(-4.59,4.77,0,3.291,1.458,1.479,ivory,0,.29)
 b(-3.433,5.373,0,1.712,1.192,2.617,sea)
 for(let n=0;n<12;n++){
   const u=-2.704+n*.621,y=5.532-1.849*(n/11)**2,k=1.168-.077*n
   b(u,y,0,.493,k+.086,k*1.079,ivory,0,-n*.044)
   b(u,y+.717*k,0,.219,.621*k,.314,sea,0,-.473)
   l(u,y,k*.548,.143,k*.862,.121,cyan)
   if(n>7)continue
   for(const i of pair){
     strut(b,u,y,i*.337,u,y-.794*k,i*1.659*k,.274,shell)
     strut(b,u,y-.794*k,i*1.659*k,u+.253,y-2.045*k,i*1.344*k,.206,ivory)
     strut(l,u+.253,y-2.045*k,i*1.344*k,u+.312,y-2.372*k,i*.629*k,.117,sea)
   }
 }
 for(const i of pair){
   b(i*2.078,1.758,0,.147,3.482,.165,brass)
   b(i*2.078,.438,0,1.52,.842,1.217,copper)
   salt(p,i*4.752,.776,.349,ice,1.089)
 }
 const q=landmark(ctx,room,-14.119,8.418,Q,7.446,3.648,5.674,reef)
 for(let i=-3;i<=3;i++){
   const y=1.234+3.692*(1-i*i/12)
   strut(q.b,i*.927,.134,0,i*.757,y,0,.53,ivory)
   strut(q.l,i*.752,y,0,i*.688,y+.759,.162,.332,sea)
   if(i%2===0)fan(q,i*.867,.126,.797,.913,.417)
 }
 q.light(0,2.157,.436,cyan,4.634)
}

// VI. The evaporation beds are terraced toward a turning tide mill.
function saltworks(ctx,room){
 const p=landmark(ctx,room,14.955,-5.279,Q,10.467,5.437,9.858,chalk)
 const {b,l}=p
 for(let n=0;n<6;n++)b(0,.643+n*1.048,-.707,4.304-.433*n,1.057,3.715-.396*n,n%2?chalk:sand)
 for(const i of pair){
   strut(b,i*2.017,.143,.997,i*.928,6.127,.597,.297,oak)
   b(i*1.001,4.794,.552,.79,1.326,.436,teal)
   b(i*1.001,4.794,.82,.382,1.138,.166,night)
 }
 b(0,6.21,-.539,3.296,.427,3.402,copper)
 for(let i=0;i<4;i++)b(0,6.563+i*.377,-.388,3.234-.657*i,.42,3.24-i*.643,i%2?lemon:brass)
 b(0,5.257,.955,.669,.668,2.733,bronze)
 ctx.rotor=p
 for(const i of pair){
   for(let n=0;n<3;n++){
     const u=i*(3.064+n*.664),k=3+n%3
     for(let j=0;j<k;j++)b(u,.375+j*.55,-.916,1.324-j*.21,.546,1.325-j*.21,j%2?shell:ivory,D)
   }
   salt(p,i*4.433,.752,1.374,warm,.967)
 }
 const q=landmark(ctx,room,16.31,5.547,Q,10.752,8.034,3.277,sand)
 for(let i=-1;i<=1;i++)for(const j of pair){
   const y=.698+.476*i-.147*j,x=3.451*i,z=1.967*j
   q.b(x,y/2,z,3.421,y,3.792,ivory)
   q.b(x,y+.023,z,3.11,.105,3.392,green)
   for(let k=0;k<11;k++){
     const x0=x-1.242+q.roll()*2.432,z0=z-1.417+q.roll()*2.813
     q.l(x0,y+.094,z0,.137+q.roll()*.436,.048,.093,k%2?ice:cyan)
   }
   for(let k=0;k<4;k++)q.b(x+.676,y+.188+k*.196,z,1.416-k*.29,.227,1.416-k*.29,k%2?ivory:chalk,D)
 }
}

// VII. The orange long-range diving bell is moored under a gantry.
function quay(ctx,room){
 const p=landmark(ctx,room,-15.799,.948,Q,15.441,6.942,8.834,wood)
 const {b,l}=p
 for(let i=-7;i<=7;i++)b(i*1.006,.117,0,.982,.169,6.817,i%2?oak:wood)
 for(let i=-5;i<=5;i++){
   const u=-.759+i*.925,r=2.271*sqrt(1-i*i/28.99)
   b(u,2.833,0,.936,2.017*r,1.255*r,i%2?copper:brass)
   b(u,2.833,0,.929,1.255*r,2.017*r,i%2?brass:gold)
   b(u,2.833,0,.933,1.66*r,1.66*r,i%2?copper:brass)
   if(i===2||i===-3)rim(b,u,2.833,r+.079,.44,.152,.231,bronze,12)
 }
 for(let k=0;k<3;k++){
   const u=-2.605+k*1.847,z=k===1?2.311:2.172
   rim(b,u,2.908,z,.647,.246,.438,bronze,16)
   rim(b,u,2.908,z+.236,.575,.099,.093,ivory,16)
   b(u,2.908,z+.056,.915,.908,.213,teal)
   l(u,2.908,z+.19,.792,.735,.103,k===1?cyan:ice)
   b(u,2.908,z+.321,.087,1.024,.113,copper)
   p.light(u,2.979,z+.357,cyan,3.044)
 }
 b(-.911,5.227,0,2.365,1.234,2.162,teal)
 b(-.911,5.904,0,2.759,.271,2.487,brass)
 for(let i=-1;i<2;i++)l(-.911+i*.636,5.441,1.124,.498,.411,.154,warm)
 b(-.904,6.646,0,.264,1.338,.262,bronze)
 b(-1.209,7.336,0,.874,.286,.362,copper)
 for(const i of pair){
   b(-.789,1.159,i*1.391,6.928,.355,.447,bronze)
   b(3.28,2.937,i*1.544,2.19,.188,1.756,red,i*.468)
   b(4.91,2.906,i*.629,.233,2.961,.55,copper,0,i*.416)
 }
 b(4.119,2.901,0,1.703,.547,.573,deep)
 strut(b,5.891,.251,-.622,5.891,7.965,-.622,.561,teal)
 strut(b,6.616,7.053,-.622,1.387,9.151,-.622,.373,copper)
 strut(b,5.891,4.971,-.622,2.389,8.696,-.622,.266,brass)
 b(1.571,7.969,-.622,.114,2.236,.116,bark)
 rim(b,1.511,6.576,-.622,.348,.114,.17,copper,14,PI/2,TAU)
 for(const i of pair){
   b(i*6.631,.811,2.675,.823,1.30,.774,deep)
   salt(p,i*6.631,2.119,2.675,warm,1.239)
   rope(b,i*6.631,1.402,2.675,i*2.478,1.735,1.832,.728,cedar,.131)
 }
 const q=landmark(ctx,room,4.437,14.738,0,11.718,4.917,2.436,oak)
 for(let n=-5;n<=5;n++)q.b(n*1.034,.19,0,.986,.187,4.893,n%2?wood:oak)
 for(const i of pair){
   q.b(i*4.619,.718,-1.537,.583,1.387,.58,red)
   q.b(i*4.619,.913,-1.537,.62,.424,.62,ivory)
   q.b(i*4.619,1.442,-1.537,.783,.158,.78,bronze)
 }
 rope(q.b,-4.619,1.271,-1.537,4.619,1.271,-1.537,.787,cedar,.14)
}

// VIII. Three nursery tiers and a canopy of sea fans, punctuated by pods.
function garden(ctx,room){
 for(const side of pair){
   const p=landmark(ctx,room,-14.429,side*8.732,Q,8.023,4.047,5.324,teal)
   const {b,l,roll}=p
   for(let k=-2;k<=2;k++){
     const x=k*1.362,y=.579+.229*cos(k*3.1)
     b(x,y/2,0,1.282,y,3.941,deep)
     b(x,y,0,1.351,.224,3.992,brass)
     b(x,y+.172,0,1.067,.219,3.676,green)
     for(const j of pair)fan(p,x,y+.217,j*.917,.822+roll()*1.497,roll()*.458,k%2?green:rose)
     if(k%2)continue
     const h=2.969+roll()
     b(x,h*.5,1.315,.114,h,.111,green)
     orb(l,x,h,1.315,.457,lemon)
     for(const i of pair)b(x+i*.463,h-.229,1.314,.186,.899,.266,jade,0,-i*.716)
     p.light(x,h,1.315,lemon,3.225)
   }
 }
 const p=landmark(ctx,room,.23,15.756,0,17.717,6.873,6.874,green)
 for(let k=-5;k<=5;k++){
   const x=k*1.514
   p.b(x,.449,0,1.403,.882,5.713,teal)
   for(let n=-1;n<=1;n++)fan(p,x,.836,n*2.081,.709+p.roll()*1.968,p.roll()*.534,(k+n)%3?green:rose)
 }
 rim(p.b,0,.081,0,5.667,.577,.692,teal,22,0,PI)
 rim(p.l,0,.081,0,5.351,.136,.313,jade,22,0,PI)
 for(let i=-3;i<=3;i++){
   const y=5.264-i*i*.251
   p.b(i*1.313,y-.549,.036,.055,1.214,.056,green)
   orb(p.l,i*1.313,y-1.191,.036,.322,i%2?lemon:ice)
 }
}

// IX. The last ledger is open below a wall of leather and brass.
function archive(ctx,room){
 const p=landmark(ctx,room,14.754,-2.196,Q,18.72,4.925,8.718,bark)
 const {b,l,roll}=p
 for(let i=-2;i<=2;i++){
   const u=i*3.598,h=7-abs(i)
   b(u,h*.52,-.579,3.488,h*1.024,1.241,ink)
   for(let j=0;j<h;j++){
     const y=.294+j*1.036
     b(u,y,0,3.624,.173,2.284,oak)
     for(let n=0;n<9;n++){
       if(roll()<.152)continue
       const x=u-1.391+n*.346,size=.564+roll()*.287,z=.32+roll()*.079
       b(x,y+.075+size/2,z,.306,size,.976,pick(roll,[red,teal,bronze,slate,green,wine,plum,blue]))
       b(x,y+.139+size*.546,z+.498,.262,.057,.023,knot(j,n)?ivory:brass)
     }
   }
   b(u,h*1.036+.359,0,3.716,.314,2.323,copper)
   for(const i of pair)b(u+i*1.717,h*.504,.23,.247,h*1.049,2.131,wood)
   if(i%2===0)salt(p,u,h*1.036+1.084,0,warm,.971)
 }
 for(const i of pair)b(2.836+i*.604,2.87,1.752,.125,5.961,.139,cedar,0,0,-.188)
 for(let j=0;j<10;j++)b(2.836,.274+j*.573,2.268-j*.109,1.174,.096,.107,brass)
 for(const i of pair){
   b(i*1.19,1.371,1.546,2.49,2.433,.483,wine,-i*.291,0,-.192)
   b(i*1.175,1.422,1.79,2.312,2.207,.329,ivory,-i*.291,0,-.192)
   for(let j=0;j<6;j++){
     const y=.778+j*.288
     b(i*1.172,y,2.004+(1.42-y)*.192,j===5?.813:1.628,.089,.084,j===5?red:wood,-i*.291)
   }
 }
 l(0,1.271,2.027,.107,2.443,.129,warm,0,0,-.192)
 const q=landmark(ctx,room,2.318,14.822,0,11.646,4.815,3.679,teal)
 for(let i=-2;i<=2;i++){
   const x=2.122*i
   for(let n=0;n<3+abs(i);n++){
     const a=.361*roll()
     q.b(x,.421+n*.541,0,1.868,.527,2.185,n%2?wine:teal,a)
     q.b(x,.419+n*.541,0,1.775,.361,2.216,chalk,a)
   }
 }
 function knot(row,column){return (row+column)%3===0}
}
const districts=[clockTower,motherOfPearl,maw,wreck,whale,saltworks,quay,garden,archive]

// Reefs occupy the little channels between terraces. Keep space around the
// moorings and other large scenery. Each nursery has a different current.
function fringe(ctx,room){
 const {roll,covers}=ctx
 for(let j=0;j<4;j++)for(const sign of pair){
   const a=j*Q,x=room.x+sin(a)*12.946+sign*cos(a)*7.56,z=room.z+cos(a)*12.946-sign*sin(a)*7.56
   if(covers.some(c=>c.samples?.some(([u,v])=>hypot(x-u,z-v)<c.r+1)))continue
   const part=cover(ctx,x,z,1.12,2.824)
   const p=frame(ctx,x,z,a,part),{b}=p
   b(0,-1.031,0,2.216,1.912,1.418,slate)
   for(let k=-2;k<=2;k++){
     const u=k*.433
     b(u,-.178,0,.589,.244+roll()*.368,.732+roll()*.758,k%2?reef:ash)
   }
   fan(p,0,.039,0,.686+roll()*.881,.18,room.id===2||roll()<.73?rose:green)
   for(const k of pair)ctx.grass.push({x:p.X(k*.97,.17),z:p.Z(k*.97,.17),a,part,k:1.164+roll()*1.331,phase:roll()*TAU})
 }
}
// Below the streets, shadowy rows of collapsed cupolas and lit windows
// provide actual parallax behind the near bridges and their dark arches.
function trenches(ctx){
 const {roll}=ctx,{l}=frame(ctx,0,0)
 for(let j=-3;j<=10;j++)for(let i=-3;i<=10;i++){
   if(roll()<.36)continue
   const x=i*9.26+roll()*4.892,z=j*9.26+roll()*4.892
   const y=-8.689-roll()*9.31,w=1.784+roll()*3.312
   const c=y< -14?0x092041:0x0b2d50
   l(x,y-6.012,z,w,12.04,w,c)
   l(x,y-.036,z,w*1.142,.516,w*1.142,0x0e3a5d)
   l(x,y+.481,z,w*.756,.586,w*.756,c)
   if(roll()<.38){
     l(x,y+1.074,z,w*.403,.767,w*.403,0x134165)
     l(x,y+2.419,z,.283,2.618,.273,c)
     l(x,y+3.892,z,.176,.447,.176,0x257093)
   }
   for(const k of pair){
     l(x+k*w*.226,y-1.138,z+w*.51,.289,.738,.151,0x156384)
     l(x+w*.51,y-1.138,z+k*w*.226,.151,.738,.289,0x18496e)
   }
 }
}

// Precompute two periodic nearest-edge fields. Each caustic fragment
// requires two filtered lookups, even on the high-resolution setting.
function refraction(){
 const size=192,n=8,r=rng(0x51ca1e)
 const data=new Uint8Array(size*size*4)
 for(let layer=0;layer<2;layer++){
   const sites=Array.from({length:n*n},()=>[.12+.76*r(),.12+.76*r()])
   for(let v=0;v<size;v++)for(let u=0;u<size;u++){
     const x=u*n/size,z=v*n/size,i=Math.floor(x),j=Math.floor(z)
     let first=9,second=9
     for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
       const site=sites[(a+n)%n+n*((b+n)%n)]
       const dx=site[0]+a-x,dz=site[1]+b-z,d=dx*dx+dz*dz
       if(d<first){second=first;first=d}
       else if(d<second)second=d
     }
     const off=4*(u+size*v)
     data[off+layer]=Math.round(255/(1+420*(sqrt(second)-sqrt(first))**2))
     data[off+2]=Math.min(255,Math.round(251*sqrt(first)))
     data[off+3]=255
   }
 }
 const texture=new T.DataTexture(data,size,size)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}

function water(root,rooms){
 const map=refraction(),clock={value:0}
 const uniforms={t:clock,field:{value:map}}
 const shader=`
   varying vec2 coord;
   void main(){
     vec4 world=modelMatrix*vec4(position,1.);
     coord=world.xz;
     gl_Position=projectionMatrix*viewMatrix*world;
   }`
 const depthMat=new T.ShaderMaterial({
   uniforms,vertexShader:shader,
   fragmentShader:`
     varying vec2 coord;
     uniform sampler2D field;
     uniform float t;
     void main(){
       vec2 p=coord*.014;
       float shelf=texture2D(field,p).b;
       float streaks=texture2D(field,vec2(p.x-.61*p.y+t*.0027,p.y*.103)).b;
       vec3 navy=vec3(.018,.052,.169), blue=vec3(.042,.234,.362);
       gl_FragColor=vec4(mix(navy,blue,.34*shelf+.57*streaks),1.);
     }`
 })
 const depth=new T.Mesh(new T.PlaneGeometry(384,384),depthMat)
 depth.rotation.x=-Q;depth.position.set(32,-21.362,32)
 depth.name='tide-abyss';depth.renderOrder=3;root.add(depth)
 // The additive layer is actual pavement geometry. The z buffer cuts it
 // around feet and props, and no light is added across the open trenches.
 const vertices=[],indices=[]
 function face(x,z,pairs){
   const offset=vertices.length/3
   for(const [u,v] of pairs)vertices.push(x+u,.049,z+v)
   for(let i=2;i<pairs.length;i++)indices.push(offset,offset+i-1,offset+i)
 }
 for(const room of rooms){
   const {x,z,id}=room,r=(room.rim??21)-12
   face(x,z,[[-12,-r],[-12,r],[-r,12],[r,12],[12,r],[12,-r],[r,-12],[-r,-12]])
   if(id%3<2)face(x+16,z,[[-4,-3.8],[-4,3.8],[4,3.8],[4,-3.8]])
   if(id<6)face(x,z+16,[[-3.8,-4],[-3.8,4],[3.8,4],[3.8,-4]])
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
   uniforms,vertexShader:shader,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   fragmentShader:`
     varying vec2 coord;
     uniform sampler2D field;
     uniform float t;
     void main(){
       vec2 drift=vec2(t*.0041,-t*.0067);
       vec2 p=coord*.066;
       vec2 wave=sin(p.yx*vec2(12.4,9.7)+t*vec2(.39,.27));
       vec3 fine=texture2D(field,p+drift+wave*.013).rgb;
       vec2 bend=wave*.021+fine.b*.028;
       vec3 broad=texture2D(field,p.yx*.792-drift*.56+bend).rgb;
       float interference=(fine.r*.53+broad.g*.76+fine.r*broad.g*.68);
       float pool=smoothstep(.024,.81,broad.b+fine.b*.56);
       gl_FragColor=vec4(.32,.89,1.,(.018+interference*.104)*pool);
     }`
 })
 const surface=new T.Mesh(geo,mat)
 surface.name='tide-ripples';surface.renderOrder=-4;root.add(surface)
 return {clock,dispose(){map.dispose();depth.geometry.dispose();depthMat.dispose();geo.dispose();mat.dispose()}}
}

// The mill's shaft sits in the same local frame and follows the same cover
// as the pump house. Rigid blades and short exposed canvas panels turn together.
function wheel(p,b,l,t){
 const scaleY=p.part.scale,y=5.257
 function blade(u,v,w,h,d,c,a,z=2.164,paint=b){
   paint(p.X(u,z),v,p.Z(u,z),w,h,d,c,p.a,a,0,scaleY)
 }
 for(let i=0;i<4;i++){
   const a=i*Q+t*.197,x=cos(a),v=sin(a)
   blade(x*1.951,y+v*1.951,3.956,.14,.213,wood,a)
   for(let n=0;n<5;n++){
     const r=1.277+.55*n,s=.239+.053*n
     blade(x*r-v*s,y+v*r+x*s,.541,s*1.713,.108,n%2?lemon:ivory,a,2.19)
   }
   blade(3.729*x,y+3.729*v,.208,.236,.231,warm,a,2.244,l)
 }
 blade(0,y,.988,.987,.41,bronze,t*.197+D,2.286)
 blade(0,y,.489,.489,.12,warm,t*.197,2.523,l)
}

function sway(b,l,s,t){
 const k=s.k*s.part.scale,a=s.a,phase=s.phase
 for(let i=-1;i<2;i++){
   const r=k*(i?.77:1),angle=a+i*.47,x0=s.x+.194*i*cos(a),z0=s.z-.194*i*sin(a)
   let x=x0,y=.039,z=z0
   for(let j=1;j<=4;j++){
     const v=j*.25,h=v*r
     const bend=(.25*sin(t*.892+phase-2.8*v)+.19*i+.19)*h*v
     const X=x0+cos(angle)*bend,Y=.039+h,Z=z0-sin(angle)*bend
     strut(b,x,y,z,X,Y,Z,(5-j)*.035+.061,j<2?teal:j<4?green:jade,.066)
     x=X;y=Y;z=Z
   }
   if(!i)l(x,y,z,.092,.143,.094,sea,a)
 }
}
function fry(b,l,x,y,z,ax,az,k,t,color,fin){
 const a=atan2(ax,az),flap=.107*k*sin(t*4.76)
 b(x,y,z,.174*k,.237*k,.507*k,color,a)
 b(x,y+.012*k,z,.122*k,.157*k,.637*k,color,a)
 b(x-ax*.334*k+az*flap,y,z-az*.334*k-ax*flap,.067*k,.256*k,.164*k,fin,a-flap*3,0,.31)
 b(x-ax*.041*k,y+.138*k,z-az*.041*k,.059*k,.113*k,.196*k,fin,a,0,-.182)
 l(x+ax*.179*k,y+.035*k,z+az*.179*k,.184*k,.052*k,.049*k,ice,a)
}
function fauna(ctx,b,l,t,visible,front,low){
 if(ctx.rotor&&visible(ctx.rotor.X(0,2.01),4.86,ctx.rotor.Z(0,2.01),6.32))wheel(ctx.rotor,b,l,t)
 for(const g of ctx.grass)if(visible(g.x,1.28,g.z,2.026))sway(b,l,g,t)
 for(const room of ctx.rooms){
   const {x,z,id}=room
   if(!visible(x,1.85,z,18.76))continue
   for(let j=0;j<(low?1:2);j++){
     // Loose schools turn as a unit. The inner fish steer a shorter arc.
     const a=t*(.118+.017*j)+id*1.72+j*3.417
     const fin=j?lemon:sea,body=j?teal:blue
     for(let n=0;n<6;n++){
       const scale=.523+.172*cos(n*3.44)+.19*j
       const k=a+n*.136+.028*sin(t*.81+n),r=9.31+sin(n*4.553+t*.421)*.942
       const u=x+cos(k)*r,v=z+sin(k)*r,y=2.678+j*.546+.375*sin(n*1.51+t)
       if(!visible(u,y,v,.632)||front(u,y,v,1.7))continue
       fry(b,l,u,y,v,-sin(k),cos(k),scale,t+n*1.817,body,fin)
     }
   }
   for(let i=0;i<(low?18:48);i++){
     const wave=t*.31+i*1.67+id,phase=(i*.377+id*.417+t*(.057+.009*(i%5)))%1
     const u=x+14.05*sin(i*8.455+id*.11)+.519*cos(wave)
     const v=z+14.016*cos(i*11.154+id*.233)+.396*sin(wave*.748)
     const y=phase*7.332-.357,r=(.028+.035*(i%5===0))*sin(phase*PI)
     if(r<.012||!visible(u,y,v,.19)||front(u,y,v,1.139))continue
     l(u,y,v,r,r*1.176,r,i%4?sea:ice,wave,wave*.7)
     if(i%7===0)l(u-.076,y+.092,v,.022,.026,.021,ice)
   }
 }
}

export function createTideView(scene,s,cube,solid,glow){
 const map=s.m,rooms=map.rooms,root=new T.Group()
 root.name='tide-city'
 const ctx={rooms,roll:rng(map.seed^0x318c04df),props:[],floor:[],glow:[],lamps:[],sources:[],covers:[],grass:[]}
 for(const room of rooms){
   terrace(ctx,room)
   mosaic(ctx,room)
   for(const i of pair)for(const j of pair)pier(ctx,room,i,j)
   if(room.id%3<2)bridge(ctx,room.x+16,room.z,Q)
   if(room.id<6)bridge(ctx,room.x,room.z+16,0)
   districts[room.id](ctx,room)
 }
 for(const room of rooms)fringe(ctx,room)
 trenches(ctx)
 const filters=[
   bake(root,cube,solid,'masonry',ctx.floor,false,true),
   bake(root,cube,solid,'relief',ctx.props,true,true),
   bake(root,cube,glow,'lamplight',ctx.glow)
 ]
 ctx.floor.length=ctx.props.length=ctx.glow.length=0
 const fish=moving(root,cube,solid,'current',2048,false)
 const plankton=moving(root,cube,glow,'bubbles',768,true)
 const waves=water(root,rooms)
 const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere()
 const preview=new T.OrthographicCamera(-15.2,15.2,8.5,-8.5,.1,112)
 let released=false
 scene.add(root)
 function visible(x,y,z,r){
   bounds.center.set(x,y,z);bounds.radius=r
   return frustum.intersectsSphere(bounds)
 }
 function draw(s,time,dt,alpha=1,camera,low=false){
   if(released)return
   root.visible=s.m===map
   if(!root.visible)return
   const p=s.p
   if(!camera){
     preview.position.set(p.x+16.643,28.619,p.z+22.12)
     preview.lookAt(p.x,1.1,p.z);preview.updateMatrixWorld()
     camera=preview
   }
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const e=camera.matrixWorld.elements,a=atan2(e[8],e[10]),h=atan2(e[9],hypot(e[8],e[10]))
   const line=sightline(p.x,0,p.z,a,h,dt)
   const sx=sin(a),sz=cos(a),slope=Math.max(.2,Math.tan(h))
   let changed=false
   for(const c of ctx.covers){
     let hit=0
     if(c.samples){
       // Test the player's sight ray against the footprint in X, Z, and
       // across the ray. Wide towers behind the player stay fully upright.
       const dx=c.x-p.x,dz=c.z-p.z,half=c.h*.5/slope
       const gap=Math.max(abs(dx-sx*half)-c.rx-abs(sx)*half,
         abs(dz-sz*half)-c.rz-abs(sz)*half,
         abs(dx*sz-dz*sx)-c.rx*abs(sz)-c.rz*abs(sx))
       const enter=Math.max(0,abs(sx)<.001?0:(dx-Math.sign(sx)*c.rx)/sx,
         abs(sz)<.001?0:(dz-Math.sign(sz)*c.rz)/sz)
       const cut=Math.min(.97,Math.max(0,1-(enter*slope-1.318)/c.h))
       hit=cut*Math.max(0,Math.min(1,(.806-gap)/.694))
     }else hit=.932*line.overlap(c.x,c.z,c.h,c.r)
     const k=1-line.ease(c,hit)
     if(c.scale!==k){c.scale=k;changed=true}
   }
   for(const filter of filters)filter(frustum,low,changed)
   function front(x,y,z,r){
     const dx=x-p.x,dz=z-p.z
     return abs(e[0]*dx+e[2]*dz)<r&&abs(e[4]*dx+e[5]*(y-1.1)+e[6]*dz)<r+.824
   }
   fish.reset();plankton.reset()
   rituals(s,fish.box,plankton.box,time,visible)
   fauna(ctx,fish.box,plankton.box,time,visible,front,low)
   fish.finish();plankton.finish()
   waves.clock.value=time
 }
 // LocalLights uses world coordinates and live cover. The light texture is
 // baked in each room's coordinates, including spill from neighbouring lamps.
 function bakeLights(room){
   const local=[]
   for(const [x,y,z,c,r,power] of ctx.sources){
     const u=x-room.x,v=z-room.z
     if(abs(u)<16+r&&abs(v)<16+r)local.push([u,y,v,c,r,power])
   }
   return local
 }
 function release(){
   if(released)return
   released=true
   root.removeFromParent()
   root.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   waves.dispose()
   root.clear()
   filters.length=ctx.covers.length=ctx.grass.length=0
 }
 draw(s,0,0)
 return {lamps:ctx.lamps,bakeLights,draw,release}
}

// Use the same two dynamic instance pools as the wildlife. Gameplay
// silhouettes are submitted first so they survive a full particle pool.
function rituals(s,b,g,t,visible){
 const v=s.tide
 if(!v)return
 const q=v.task
 for(const i of [0,1,3,4,5,7,8]){
   const c=s.m.rooms[i]
   if(q?.id===i||!visible(c.x,1,c.z,3.2))continue
   const on=v.mask&1<<i,flame=on?ice:warm,h=1.35+.13*sin(t*2.7+i)
   for(let k=0;k<8;k++){
     const a=k*TAU/8
     g(c.x+2*sin(a),.115,c.z+2*cos(a),.42,.034,.083,flame,a)
   }
   g(c.x,h,c.z,.35,.35,.35,flame,t,.72)
   for(const sign of pair){
     b(c.x,h+sign*.38,c.z,.64,.1,.64,sign>0?brass:bronze,t)
     for(const j of pair)b(c.x+sign*.25,h,c.z+j*.25,.068,.71,.068,copper)
   }
   for(let n=0;n<5;n++){
     const a=n*2.4+t,r=.37+.11*n
     g(c.x+sin(a)*r,.18+(t*.69+n*.431)%1.8,c.z+cos(a)*r,.058,.116,.058,flame,t)
   }
 }
 if(!q)return
 const {x,z}=q
 for(const [i,o] of q.pads.entries()){
   if(o.taken)continue
   const {x,z}=o,h=.74+.09*cos(t*3+i)
   if(q.id===0){
     const hit=q.shine===i
     b(x,.16,z,1.08,.2,1.08,slate)
     b(x,h+.22,z,.68,.82,.68,hit?gold:copper)
     g(x,h-.18,z,.9,.13,.9,hit?lemon:brass)
     b(x,h+.72,z,.24,.22,.24,bronze)
     if(hit)for(const sign of pair)for(let j=1;j<=3;j++)g(x+sign*(.5+.19*j),h+.12,z,.08,.83-.16*j,.07,warm,0,sign*.18)
   }else if(q.id===1){
     for(let j=-1;j<2;j++)g(x,h+j*.22,z,j?.39:.67,.28,j?.39:.67,j?ice:pearl,t*.92)
     for(let j=1;j<13;j++){
       const a=q.angle-j*.036,r=4.5+1.4*cos((q.age-j*1.333)*.045)
       g(q.x+r*sin(a),.62-j*.03,q.z+r*cos(a),.22-j*.013,.12,.14,j%2?cyan:warm,t)
     }
   }else if(q.id===3){
     const u=q.score/225,a=atan2(2*cos(u*TAU),-cos(u*PI))
     const part=(y,d,w,k,l,c,tilt=0)=>b(x+d*sin(a),h+y,z+d*cos(a),w,k,l,c,a,0,tilt)
     part(-.22,0,.7,.21,1.5,brass);part(0,0,.82,.22,1.61,ivory)
     for(const dir of pair)part(.16,.79*dir,.78,.19,.53,shell,-.48*dir)
     part(.59,0,.067,1.22,.075,wood)
     for(let j=0;j<4;j++)part(.32+j*.19,.28-j*.058,.085,.22,.62-j*.14,j===1?lemon:red)
     g(x,h+1.18,z,.14,.18,.14,warm)
     for(const a of q.spots){
       const y=.26+5*a.left/27
       b(a.x,y+.4,a.z,.2,1.04,.22,slate)
       b(a.x,y,a.z,1.21,.17,.26,bronze)
       for(const k of pair)g(a.x+.54*k,y+.16,a.z,.12,.39,.13,rose,0,-k*.46)
     }
   }else if(q.id===5){
     b(x,.28,z,1,.37,.77,oak)
     for(let j=-1;j<2;j++)g(x+.26*j,h-.13,z,.22,.68-.22*abs(j),.3,j?ice:pearl,0,-j*.29)
   }else if(q.id===7){
     const gain=o.water/180,top=.42+gain*.6
     b(x,.18,z,.64,.31,.61,bark)
     b(x,.28+gain*.27,z,.115,top,.115,green)
     for(let j=0;j<4;j++){
       const a=Q*j+gain
       b(x+.21*sin(a),top,z+.21*cos(a),.28,.12,.54,j%2?jade:green,a,0,-.39)
     }
     g(x,top+.25,z,.31,.3,.31,gain>.2?lemon:cyan,t,.37)
   }else if(q.id===8){
     b(x,.32,z,.93,.59,.97,plum)
     for(const k of pair)b(x+k*.25,.67,z,.49,.091,.65,ivory,0,.18*k)
     g(x,.81,z,.1,.11,.44,lavender)
   }
 }
 if(q.echo){
    const o=q.echo
    g(o.x,1.65,o.z,.64,.64,.64,lavender,.32)
    for(let i=0;i<6;i++)g(o.x,1.22-i*.16,o.z,.58-.06*i,.064,.42,sea,.32)
 }
 if(q.id===4)for(let j=-19;j<=19;j++){
   const k=j*.45
   if(abs(k)<2.25)continue
   g(x+sin(q.angle)*k,.17+.14*(1+sin(t*6+j)),z+cos(q.angle)*k,.115,.29,.36,j%2?rose:pink,q.angle)
 }
}
