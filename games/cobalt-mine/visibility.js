import * as T from './vendor/three.module.min.js'

const smooth=(lo,hi,x)=>{
 const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
 return t*t*(3-2*t)
}
// Project each obstacle back onto the miner's vertical plane. Only an
// object between the camera and the miner can cover their silhouette.
export function sightline(x,y,z,angle,pitch,dt){
 const sin=Math.sin(angle),cos=Math.cos(angle),slope=Math.tan(pitch)
 function overlap(bx,bz,h,r=.7){
   const dx=bx-x,dz=bz-z,depth=dx*sin+dz*cos,side=Math.abs(dx*cos-dz*sin)
   if(depth< -r||side>r+2)return 0
   return smooth(-r,.13,depth)*(1-smooth(r+.84,r+1.87,side))*smooth(.08,1.44,h-y-depth*slope+r*.54)
 }
 function ease(o,target){
   const from=o.cover??target
   const v=target+(from-target)*Math.exp(-dt*(target>from?32:12))
   o.cover=Math.abs(v-target)<.003?target:v
   return o.cover
 }
 return {overlap,ease,x,z}
}

// A shutter is a shared transform on an existing set of terrain instances.
// Keep a low physical plinth to indicate the unchanged collision footprint.
export class BridgeCover{
 constructor(room){
   this.room=room
   this.arch={scale:1}
   this.posts=[-1,1].flatMap(i=>[-1,1].map(j=>({x:i*10.53,z:j*5,h:j<0?3.91:2.73,scale:1})))
 }
 part(x,y,z){
   if(y<.28)return null
   const ax=Math.abs(x)
   if(Math.abs(z+10.9)<1.23&&
     (Math.abs(ax-2.83)<.62||ax<2.61&&y>3.68))return this.arch
   if(Math.abs(ax-10.53)<.61&&Math.abs(Math.abs(z)-5)<.64)
     return this.posts[(x>0?2:0)+(z>0?1:0)]
   return null
 }
 update(view){
   const {x,z}=this.room
   let changed=false
   function set(part,amount){
     const scale=1-.868*view.ease(part,amount)
     if(part.scale!==scale){part.scale=scale;changed=true}
   }
   let amount=0
   for(let i=-3;i<=3;i++)amount=Math.max(amount,view.overlap(x+i*1.13,z-10.9,5.16,.72))
   set(this.arch,amount)
   for(const p of this.posts)set(p,view.overlap(x+p.x,z+p.z,p.h))
   return changed
 }
}

export function gateCover(view,g){
 const {x,z}=g.u
 const near=1-smooth(2.12,5.27,Math.hypot(x-view.x,z-view.z))
 const amount=Math.max(near,view.overlap(x-1.87,z-.98,3.38),view.overlap(x+1.87,z-.98,3.38),
   view.overlap(x,z-.98,3.79,1.28))
 const cut=view.ease(g,amount)
 // Lower the arch and its light curtain about the extraction ring. The
 // ring itself stays at exactly the same height and gameplay radius.
 const scale=1-.892*cut
 g.o.scale.y=scale
 g.o.position.y=.11*(1-scale)
 g.glow.scale.setScalar(8-6.86*cut)
 return cut
}

// Snap the sun in light space. A fixed world point then samples the same
// part of a shadow texel as the player moves, including along diagonals.
const sunOffset=new T.Vector3(-11,22,7)
const sunRight=new T.Vector3(7,0,11).normalize()
const sunUp=new T.Vector3().crossVectors(sunOffset,sunRight).normalize()
export function trackSun(sun,x,z){
 const center=sun.target.position.set(x,0,z)
 const camera=sun.shadow.camera
 const pitch=(camera.right-camera.left)/sun.shadow.mapSize.width
 const u=sunRight.dot(center),v=sunUp.dot(center)
 center.addScaledVector(sunRight,Math.round(u/pitch)*pitch-u)
 center.addScaledVector(sunUp,Math.round(v/pitch)*pitch-v)
 sun.position.copy(center).add(sunOffset)
}
// Neighbouring world boxes share the same visibility test. Keep one draw per
// material and only compact the original arrays when visible cells change.
function cellKey(block){
 const [x,y,z,w,h,d]=block
 const detail=Math.max(w,h,d)<.36||(Math.min(w,h,d)<.045&&w*h*d<.003)
 return (Math.floor((x+25)/3)*64+Math.floor((z+25)/3))*4+(y<-.85?2:0)+Number(detail)
}
const bounds=new T.Vector3()
export function groupBlocks(blocks){
 const cells=new Map()
 for(const block of blocks){
   const key=cellKey(block)
   let cell=cells.get(key)
   if(!cell){
     cell={box:new T.Box3(),parts:[],detail:!!(key&1)}
     cells.set(key,cell)
   }
   const [x,y,z,w,h,d]=block
   // The large, level masonry slabs need exact thin bounds. Arbitrary
   // rotations use a conservative sphere, preserving angled trim and rails.
   const radius=block[8]||block[9]||block[10]?Math.hypot(w,h,d)*.5:0
   const rx=radius||w*.5,ry=radius||h*.5,rz=radius||d*.5
   cell.box.expandByPoint(bounds.set(x-rx,y-ry,z-rz))
   cell.box.expandByPoint(bounds.set(x+rx,y+ry,z+rz))
   if(block.cover){
     cell.cuts??=[]
     cell.cuts.push({offset:cell.parts.length*16,part:block.cover})
   }
   cell.parts.push(block)
 }
 const list=[]
 for(const cell of cells.values()){
   cell.offset=list.length
   cell.count=cell.parts.length
   list.push(...cell.parts)
   delete cell.parts
 }
 return {cells:[...cells.values()],list}
}
export function terrainFilter(mesh,cells,x,z,cast){
 const matrix=mesh.instanceMatrix,color=mesh.instanceColor
 const originalMatrix=matrix.array.slice(),originalColor=color.array.slice()
 matrix.setUsage(T.DynamicDrawUsage);color.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 const roomBounds=new T.Box3()
 for(const cell of cells){
   const b=cell.box
   b.translate(bounds.set(x,0,z))
   // Keep the shadow caster if only its projected shadow lies on screen.
   if(cast){
     const fall=Math.max(0,b.max.y+.36)
     b.max.x+=fall*.51
     b.min.z-=fall*.33
     b.min.y=Math.min(0,b.min.y)
   }
   roomBounds.union(b.expandByScalar(.25))
   const from=cell.offset,to=from+cell.count
   cell.matrix=originalMatrix.subarray(16*from,16*to)
   cell.color=originalColor.subarray(3*from,3*to)
 }
 const cuts=cells.filter(c=>c.cuts)
 // Retain only planes crossing the room. For a fully inside axis, the
 // very same test is guaranteed true for every enclosed cell. Synthetic
 // test views with custom intersectsBox keep their own intersection rule.
 const border=[]
 function roomVisible(frustum){
   border.length=0
   if(!frustum.planes||Object.hasOwn(frustum,'intersectsBox'))return frustum.intersectsBox(roomBounds)
   const {min,max}=roomBounds
   for(const p of frustum.planes){
     const {x,y,z}=p.normal
     if(x*(x<0?min.x:max.x)+y*(y<0?min.y:max.y)+z*(z<0?min.z:max.z)+p.constant<0)return false
     if(x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z)+p.constant<0)border.push(p)
   }
   return true
 }
 // Read consecutive axes during culling. Preserve eight-byte coordinates
 // and the dot product order used by the original Box3 checks.
 const n=cells.length
 const limits=Array.from({length:6},()=>new Float64Array(n))
 const detail=new Uint8Array(n),active=new Uint8Array(n),visible=new Uint8Array(n)
 for(let i=0;i<n;i++){
   const {box,detail:small}=cells[i],{min,max}=box
   limits[0][i]=min.x;limits[1][i]=min.y;limits[2][i]=min.z
   limits[3][i]=max.x;limits[4][i]=max.y;limits[5][i]=max.z
   detail[i]=+small
 }
 let known=false,low,planes=null
 const previous=new Float64Array(24)
 function repeat(f,powerSave){
   const list=f.planes
   if(!list||list.length!==6||Object.hasOwn(f,'intersectsBox')){planes=null;return false}
   let same=planes===list&&low===powerSave
   planes=list;low=powerSave
   for(let i=0;i<6;i++){
     const p=list[i],{x,y,z}=p.normal,a=i*4
     if(x!==previous[a]||y!==previous[a+1]||z!==previous[a+2]||p.constant!==previous[a+3]){
       same=false
       previous[a]=x;previous[a+1]=y;previous[a+2]=z;previous[a+3]=p.constant
     }
   }
   return same
 }
 return (frustum,powerSave,changed=false)=>{
   let update=false
   if(!repeat(frustum,powerSave)){
     const show=roomVisible(frustum)
     if(!show&&!mesh.visible&&known)return
     if(!show)visible.fill(0)
     else if(planes){
       visible.fill(1)
       for(let j=0;j<border.length;j++){
         const {normal:{x,y,z},constant:d}=border[j]
         const xs=limits[x<0?0:3],ys=limits[y<0?1:4],zs=limits[z<0?2:5]
         for(let i=0;i<n;i++)if(x*xs[i]+y*ys[i]+z*zs[i]+d<0)visible[i]=0
       }
     }else for(let i=0;i<n;i++)visible[i]=+frustum.intersectsBox(cells[i].box)
     for(let i=0;i<n;i++){
       const on=powerSave&&detail[i]?0:visible[i]
       if(on!==active[i]||!known){
         active[i]=on;cells[i].active=!!on;cells[i].start=-1;update=true
       }
     }
     known=true
   }
   if(!update&&(!changed||!cuts.length))return
   let count=0,begin=Infinity,end=0
   if(update){
     // Retain the original draw order. Changing visibility only dirties
     // cells whose packed offsets move, plus cells that become visible.
     let src=-1,dst=0,limit=0
     // Adjacent cells keep their order. Copy each contiguous dirty
     // span in two typed-array writes, even when many cells move.
     const flush=()=>{
       if(src<0)return
       matrix.array.set(originalMatrix.subarray(src*16,limit*16),dst*16)
       color.array.set(originalColor.subarray(src*3,limit*3),dst*3)
       src=-1
     }
     for(let i=0;i<n;i++)if(active[i]){
       const cell=cells[i]
       if(cell.start!==16*count){
         cell.start=16*count
         if(src<0||limit!==cell.offset||end!==count){flush();src=cell.offset;dst=count}
         limit=cell.offset+cell.count
         begin=Math.min(begin,count)
         end=count+cell.count
       }
       count+=cell.count
     }
     flush()
     mesh.count=count;mesh.visible=!!count
   }else count=mesh.count
   if(!count)return
   // Always transform from the original matrix. The depth pass sees this
   // same batch, including the shortened shadow as a column retracts.
   let first=begin*16,last=end*16
   for(const cell of cuts)if(cell.active){
     for(const {offset,part} of cell.cuts){
       const a=cell.start+offset
       for(let j=1;j<16;j+=4)matrix.array[a+j]=cell.matrix[offset+j]*part.scale
       first=Math.min(first,a);last=Math.max(last,a+16)
     }
   }
   if(last>first){
     matrix.addUpdateRange(first,last-first)
     matrix.needsUpdate=true
   }
   if(end>begin){
     color.addUpdateRange(begin*3,(end-begin)*3)
     color.needsUpdate=true
   }
 }
}

const plane=new T.PlaneGeometry(),temp=new T.Object3D(),position=new T.Vector3()
const surface=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
const ink=new T.Color(0x061127)
const material=[]
// One conversion per vertex for white light masks. Keep the usual
// fragment conversion at filtered edge texels that are not white.
function lampMaterial(map,opacity,blending){
 const m=new T.MeshBasicMaterial({map,opacity,blending,transparent:true,depthWrite:false})
 m.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      flat out vec3 lampSRGB;
      ${T.ShaderChunk.colorspace_pars_fragment}`)
     .replace('#include <color_vertex>',`#include <color_vertex>
       lampSRGB=sRGBTransferOETF(vec4(vColor,1.)).rgb;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
       flat in vec3 lampSRGB;`).replace('#include <colorspace_fragment>',`
       if(sampledDiffuseColor.a==0.||sampledDiffuseColor.r==1.)gl_FragColor.rgb=lampSRGB;
       else gl_FragColor=linearToOutputTexel(gl_FragColor);`)
 }
 return m
}
export class LocalLights{
 constructor(scene,map){
   this.map=map
   this.sources=[]
   this.shadows=[]
   this.slots=[[],[],[]]
   this.tiles=[.62,.12,.68].map((opacity,i)=>{
     material[i]??=lampMaterial(map,opacity,i===2?T.NormalBlending:T.AdditiveBlending)
     const mesh=new T.InstancedMesh(plane,material[i],512)
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     mesh.setColorAt(0,ink)
     if(i===2)for(let j=1;j<512;j++)mesh.setColorAt(j,ink)
     else mesh.instanceColor.setUsage(T.DynamicDrawUsage)
     mesh.frustumCulled=false;scene.add(mesh)
     mesh.renderOrder=i===2?-2:-1
     return mesh
   })
 }
 lamp(x,y,z,color,size,cover=null){
   this.sources.push({x,y,z,c:new T.Color(color),size,cover})
 }
 shade(x,z,w,h=w){
   this.shadows.push({x,z,w,h})
 }
 draw(camera,time,low){
   const [glows,ground,shade]=this.tiles
   // Each lamp and contact footprint is immutable. Match source identity
   // per slot, including when a camera pan replaces one with another.
   // Ground has its own cache because low quality skips that pass.
   const [lights,projections,contacts]=this.slots
   let updateLights=false,updateGround=false,updateShade=false
   glows.count=ground.count=shade.count=0
   const sx=camera.right,sy=camera.top,v=camera.matrixWorldInverse.elements
   // Split billboards and footprints. A lamp high on a wall can be off
   // screen while its pool of light is still visible below. Project the
   // two orthographic rectangles separately, including all four corners.
   const rx=Math.abs(v[0]),rz=Math.abs(v[8]),ux=Math.abs(v[1]),uz=Math.abs(v[9])
   const limitX=(rx+rz)*.725,limitY=(ux+uz)*.725
   for(const a of this.sources){
     const x=a.x*v[0]+a.z*v[8]+v[12],y=a.x*v[1]+a.z*v[9]+v[13]
     const ax=Math.abs(x+v[4]*a.y*.46)
     if(ax>sx+a.size||Math.abs(y+v[5]*a.y*.46)>sy+a.size+.5*a.y)continue
     const scale=a.cover?.scale??1,h=a.y*scale
     const r=a.size*(low?.35:.37651)*(.36+.64*scale)+.08
     if(glows.count<512&&Math.abs(x+h*v[4])<sx+r&&Math.abs(y+h*v[5])<sy+r){
       const i=glows.count
       if(lights[i]!==a){
         lights[i]=a
         glows.setColorAt(i,a.c)
         updateLights=true
       }
       const glow=a.size*(low?.7:.72+.033*Math.sin(time*4.12+a.x+a.z))*(.36+.64*scale)
       stamp(glows,a.x,h,a.z,camera.quaternion,glow,glow)
     }
     if(!low&&ground.count<512&&Math.abs(x+v[4]*.09)<sx+a.size*limitX+.08&&Math.abs(y+v[5]*.09)<sy+a.size*limitY+.08){
       const i=ground.count
       if(projections[i]===a){ground.count++;continue}
       projections[i]=a
       ground.setColorAt(i,a.c)
       stamp(ground,a.x,.09,a.z,surface,a.size*1.45,a.size*1.45)
       updateGround=true
     }
   }
   for(const a of this.shadows){
     const x=a.x*v[0]+.082*v[4]+a.z*v[8]+v[12],y=a.x*v[1]+.082*v[5]+a.z*v[9]+v[13]
     if(Math.abs(x)>sx+Math.min(a.w,(rx*a.w+rz*a.h)*.5+.08)||Math.abs(y)>sy+Math.min(a.h,(ux*a.w+uz*a.h)*.5+.08))continue
     const i=shade.count
     if(i>=512)break
     if(contacts[i]===a){shade.count++;continue}
     contacts[i]=a
     stamp(shade,a.x,.082,a.z,surface,a.w,a.h)
     updateShade=true
   }
   for(const m of this.tiles)m.visible=m.count>0
   upload(glows.instanceMatrix,glows.count)
   if(updateLights)upload(glows.instanceColor,glows.count)
   if(updateGround){
     upload(ground.instanceMatrix,ground.count)
     upload(ground.instanceColor,ground.count)
   }
   if(updateShade)upload(shade.instanceMatrix,shade.count)
 }
}
function stamp(m,x,y,z,angle,w,h){
 temp.position.set(x,y,z);temp.scale.set(w,h,1);temp.quaternion.copy(angle)
 temp.updateMatrix()
 m.setMatrixAt(m.count++,temp.matrix)
}
function upload(attr,count){
 if(!count)return
 attr.clearUpdateRanges()
 attr.addUpdateRange(0,count*attr.itemSize)
 attr.needsUpdate=true
}
