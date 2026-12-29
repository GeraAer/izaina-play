import {createLegacyView} from './legacy-view.js'
import {createPrologueView} from './prologue-view.js'
import {createRevenantView} from './revenant-view.js'
import {createWhaleView} from './leviathan-view.js'
import {createTideView} from './tide-view.js'
import {createPorts} from './voyage-view.js'
import {createDeckView} from './skydeck-view.js'
import {createStarbossView} from './starboss-view.js'
import {createRacerView} from './racer-view.js'
import {createTwinsView} from './twins-view.js'
import {createSunAxeView,createBranchView} from './weapon-view.js'
import {createInterceptView} from './intercept-view.js'
import {createCatalystView} from './catalyst-view.js'
import {createCollectorView} from './collector-view.js'
import {createEchoView} from './echoarm-view.js'
import {createNightView} from './nightshift-view.js'
import {createKilnView} from './kiln-view.js'
import {createSkyrailView,skyrailShot} from './skyrail-view.js'
import {createCaravanView} from './caravan-view.js'
import {createWorkshopView} from './workshop-view.js'
import {beacon} from './wayfinding.js'
import {createBuddy} from './buddy-view.js'
import {dust,gateStream,routeStream} from './streams.js'
import {faceLighting} from './forward.js'
import {rigPass} from './rig-pass.js'
import {pixelRatio} from './pacing.js'
import * as T from './vendor/three.module.min.js'
import {roomArt,gateArt} from './art.js'
import {createTrialView} from './forge-trials-view.js'
import {createDisciplineView} from './discipline-view.js'
import {dressQuarry} from './quarry-view.js'
import {buildSquare} from './village-view.js'
import {marketView} from './market-view.js'
import {strata} from './floor-view.js'
import {outfitGuardian,outfitMantle} from './floor-wardens.js'
import {outfitMiner} from './profession-view.js'
import {outfitDeputy} from './duels.js'
import {outfitGuard} from './bestiary.js'
import {floorSignals,combatHeight,followSteps} from './floor-signals.js'
import {coffer} from './containers.js'
import {character,pose} from './actors.js'
import {vestFinish} from './vest-view.js'
import {vestLit} from './vest.js'
import {weaponModel} from './weapon-view.js'
import {distance,rng,groundHeight} from './map.js'
import {guide,HZ} from './sim.js'
import {impulseAt} from './impact.js'
import {CombatFX} from './combatfx.js'
import {drawCombat} from './fx-shaders.js'
import {EncounterView} from './encounter-view.js'
import {stoneMaterial,bindSunDepth,shadowDepth,receiveSun,boxShadow,boxFaces,luminousMaterial} from './stone.js'
import {MineLight,mineLighting} from './minelight.js'
import {groupBlocks,terrainFilter,LocalLights,trackSun,sightline,BridgeCover,gateCover} from './visibility.js'
const screenProbe=new T.Vector3()
const tau=Math.PI*2,vec=(...xyz)=>new T.Vector3(...xyz),cube=new T.BoxGeometry()
const dummy=new T.Object3D(),tint=new T.Color()
// Keep the original material order. Flush emissive inlays must win ties
// with their backing stone when both surfaces have exactly the same depth.
const solid=stoneMaterial(),fastStone=stoneMaterial(true),luminousBlock=luminousMaterial()
const terrainCube=boxFaces(cube)
const cache={},mat=(color,opacity=1)=>cache[color+'-'+opacity]??=new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})
function transform(a){
  dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(a[9],a[10],a[8]);dummy.updateMatrix()
  return dummy.matrix
}
function add(parent,obj,x=0,y=0,z=0){
  obj.position.set(x,y,z);parent.add(obj);return obj
}
// Visibility is resolved before rendering. On re-entry a group resumes
// the normal Three.js world-matrix propagation for all its children.
class SceneGroup extends T.Group{
 updateMatrixWorld(force){
   if(this.visible)super.updateMatrixWorld(force)
 }
}
function group(parent,x=0,y=0,z=0){return add(parent,new SceneGroup(),x,y,z)}
function radial(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [p,a] of [[0,1],[.08,.75],[.22,.4],[.48,.14],[1,0]])gr.addColorStop(p,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const glowTex=radial(),plane=new T.PlaneGeometry(),ringG=new T.RingGeometry(.89,1,48)
function halo(parent,x,y,z,c,size,alpha=.44){
 const font='h'+c+'-'+alpha
 const gl=add(parent,new T.Sprite(cache[font]??=new T.SpriteMaterial({map:glowTex,color:c,blending:T.AdditiveBlending,opacity:alpha,transparent:true,depthWrite:false})),x,y,z)
 gl.scale.set(size,size,1);return gl
}
// A socket carries the weapon's glint, never a light or a world sprite.
// Its world matrix includes the wrist and stair height after the first pass.
function glintSocket(parent,x,y,z,color,radius,power){
 const socket=add(parent,new T.Object3D(),x,y,z)
 socket.tint=color;socket.power=power;socket.scale.setScalar(radius)
 return socket
}
function weaponGlints(stage,cam){
 const fx=stage.combat,players=stage.s.players?.length||1
 const before=fx.glows.mesh.count
 for(let i=0;i<players;i++){
   const actor=stage.actors[i]
   if(!actor.o.visible)continue
   const primed=actor.primed?.visible
   const tip=actor.mainHand?.tip
   if(primed)fx.socket(actor.primed,cam)
   else if(tip)fx.socket(tip,cam)
   if(actor.otherHand?.tip)fx.socket(actor.otherHand.tip,cam)
 }
 if(fx.glows.mesh.count!==before)fx.glows.flush()
}
function disk(parent,x,z,r,c,opacity,y=.11){
 const o=add(parent,new T.Mesh(ringG,mat(c,opacity)),x,y,z);o.rotation.x=-Math.PI/2;o.scale.setScalar(r);return o
}
function shadow(parent,x,z,size){
 const o=add(parent,new T.Mesh(plane,cache.shadow??=new T.MeshBasicMaterial({map:glowTex,color:0x030718,opacity:.92,depthWrite:false,transparent:true})),x,.082,z)
 o.rotation.x=-Math.PI/2;o.scale.setScalar(size);return o
}
function batch(parent,arr,lights=[],cast=true,item=null){
 const baked=lights.map(([x,y,z,c,radius,k])=>[x,y,z,new T.Color(c),radius,k])
 for(let lit of [0,1]){
   const matches=arr.filter(a=>a[7]===lit)
   // The orthographic view faces the same quadrant throughout a run.
   // Submit nearby opaque surfaces first so depth rejection precedes shading.
   if(item)matches.sort((a,b)=>.43*(b[0]-a[0])+.71*(b[1]-a[1])+.56*(b[2]-a[2]))
   const {list,cells}=item?groupBlocks(matches):{list:matches}
   if(!list.length)continue
   const mesh=new T.InstancedMesh(terrainCube,lit?luminousBlock:solid,list.length)
   mesh.customDepthMaterial=boxShadow
   mesh.castShadow=!lit&&cast;mesh.receiveShadow=!lit
   list.forEach((a,i)=>{
     mesh.setMatrixAt(i,transform(a));tint.setHex(a[6])
     if(!lit&&lights.length){
       let k=.54+Math.min(1,Math.max(0,a[1]+.6))*.32
       tint.multiplyScalar(k)
       // The ground uses continuous lighting from the room's irradiance map.
       // Keep a softer bounce near elevated crystals and hanging fixtures.
       if(a[1]>.18)for(let [x,y,z,col,size,strength] of baked){
         let q=(x-a[0])**2+(z-a[2])**2+(y-a[1])**2
         if(q>size*size)continue
         const gain=Math.pow(1-Math.sqrt(q)/size,2)*strength*.28
         tint.r+=gain*col.r*(.16+tint.r)
         tint.g+=gain*col.g*(.16+tint.g)
         tint.b+=gain*col.b*(.16+tint.b)
       }
     }
     mesh.setColorAt(i,tint)
   })
   if(item)item.filters.push(terrainFilter(mesh,cells,item.t.x,item.t.z,mesh.castShadow))
   parent.add(mesh)
 }
}
const meshes={},boxes=[0,1,2].map(coffer)
function cutMetal(emissive=0){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.09,emissive})
 // Rigid parts share a single shader and a per-face edge scale. The fine
 // chamfer uses screen derivatives instead of adding geometry to each part.
 material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
     attribute vec4 facet;
     varying vec4 trim;
     attribute float luminous;
     varying float illuminated;`)
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     trim=facet; illuminated=luminous;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
     varying vec4 trim;
     varying float illuminated;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 sides=min(trim.xy,1.-trim.xy)*trim.zw;
     float edge=min(sides.x,sides.y);
     float width=max(.001,fwidth(edge)*.65);
     float onEdge=(1.-smoothstep(.008-width,.008+width,edge))*min(1.,.011/width);
     float top=max(.0,dot(normalize(vNormal),vec3(-.32,.86,.4)));
     diffuseColor.rgb*=.936+onEdge*.46*top+.089*trim.y;
     diffuseColor.rgb+=onEdge*top*vec3(.034,.039,.045);
     totalEmissiveRadiance+=illuminated*diffuseColor.rgb*.53;`)
   faceLighting(shader)
   receiveSun(shader)
   mineLighting(shader,false)
 }
 return material
}
function partGeometry(name,blocks){
 // Flatten rigid body parts once. Every enemy shares its geometry.
 if(!meshes[name]){
  let pos=[],norm=[],rgb=[],edges=[],lit=[],indices=[],v=vec(),c=new T.Color()
  for(let a of blocks){
    const matrix=transform(a),normal=new T.Matrix3().getNormalMatrix(matrix)
    c.setHex(a[6]);if(a[7])c.multiplyScalar(1+1.36*a[7])
    const base=pos.length/3
    for(let i=0;i<cube.index.count;i++)indices.push(base+cube.index.getX(i))
    for(let j=0;j<cube.attributes.position.count;j++){
      v.fromBufferAttribute(cube.attributes.position,j).applyMatrix4(matrix);pos.push(v.x,v.y,v.z)
      v.fromBufferAttribute(cube.attributes.normal,j).applyNormalMatrix(normal);norm.push(v.x,v.y,v.z)
      rgb.push(c.r,c.g,c.b)
      const src=cube.attributes
      edges.push(src.uv.getX(j),src.uv.getY(j),src.normal.getX(j)?a[5]:a[3],src.normal.getY(j)?a[5]:a[4])
      lit.push(a[7])
    }
  }
  let g=new T.BufferGeometry();g.setIndex(indices)
  for(const [n,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(n,new T.Float32BufferAttribute(data,3))
  g.setAttribute('facet',new T.Float32BufferAttribute(edges,4))
  g.setAttribute('luminous',new T.Float32BufferAttribute(lit,1))
  meshes[name]=g
 }
 return meshes[name]
}
function prefab(name,blocks){
 const mesh=new T.Mesh(partGeometry(name,blocks),cache.body??=cutMetal())
 mesh.customDepthMaterial=shadowDepth
 mesh.castShadow=true;mesh.receiveShadow=true;return mesh
}
// Weapon meshes are shared across jobs. Changing a weapon keeps the rig,
// interpolation history and material alive, including in a two-player run.
function equip(actor,item){
 const {root}=actor
 actor.mainHand?.removeFromParent()
 actor.otherHand?.removeFromParent()
 actor.item=item
 actor.string=actor.arrow=actor.otherHand=null
 const mount=(w,k=1)=>{
   const grip=group(root)
   add(grip,prefab('weapon'+w.id,w.blocks))
   const size=w.grade===3?1.84:w.pair?1.1:1.46
   grip.tip=glintSocket(grip,0,w.fy,w.focus,w.color,size*.66,w.grade===3?.76:.5)
   grip.scale.setScalar(k)
   return grip
 }
 const hand=actor.mainHand=mount(item)
 if(item.pair)actor.otherHand=mount(item)
 else if(item.key==='miner')actor.otherHand=mount(weaponModel(8),.69)
 if(item.strings.length){
   actor.arrow=add(hand,prefab('nock'+item.id,item.arrow))
   actor.string=add(hand,prefab('cord'+item.id,item.strings))
 }
 actor.primed?.removeFromParent()
 actor.primed=glintSocket(hand,0,item.fy,item.focus,item.color,1.84,.96)
 actor.primed.visible=false
}
function orient(grip,arm,angles,i){
 grip.position.set(0,-.58,.137).applyQuaternion(arm.quaternion).add(arm.position)
 grip.rotation.set(angles[i],angles[i+1],angles[i+2],'YXZ')
}
function model(scene,u,floor,job,vest=0,village=false){
 const tag=u.tag||'hero',o=group(scene),pivot=group(o,0,1,0),root=group(pivot,0,-1,0)
 const warden=tag==='boss'&&floor>1?strata[floor-1]:null
 const style=warden?'warden'+floor:u.slot===1?'partner':u.kit||'standard'
 const item=tag==='hero'&&u.weapon!=null?weaponModel(u.weapon):null
 const suit=tag==='hero'&&vest&&vestFinish(vest)
 const {rig,scale:height}=character(tag,style,!!item,vest),parts={}
 const scale=u.swarm?height*.86:height
 if(warden)outfitGuardian(rig,floor)
 const mantle=village&&tag==='boss'&&!u.star&&!u.whale&&!u.gear&&!!floor
 if(mantle)outfitMantle(rig,floor)
 if(u.variant)outfitGuard(rig,u.variant)
 if(u.deputy)outfitDeputy(rig)
 const edge=tag==='hero'&&!suit&&job!=null?outfitMiner(rig,style,job):undefined
 // Remove the old job's blade and bow decorations, preserving all armour,
 // shoulder ornaments, shields, tools and backpack parts on their joints.
 if(item&&edge)for(const p of rig)if(p.name==='armL'||p.name==='armR')p.blocks=p.blocks.filter(b=>b[2]<.4)
 // A suit replaces kit and profession decorations. Cache once per suit
 // across jobs and weapon swaps, keeping the unarmoured cache untouched.
 const key=(suit?'vest'+vest:style+(edge?'-job'+job:'')+(u.variant?'-variant'+u.variant:''))+(u.deputy?'-brass':'')+(item?'-bare':'')+(mantle?'-mantle':'')
 for(let p of rig){
   const bone=parts[p.name]=group(root,...p.pivot)
   bone.geometry=partGeometry(tag+key+p.name,p.blocks)
 }
 const skin=add(root,rigPass(tag+':'+key,Object.values(parts),cutMetal(),!shadowDepth))
 pivot.scale.setScalar(scale);pivot.position.y=scale
 shadow(o,0,0,scale*2.9)
 let primed,heart,lens
 if(tag==='hero'){
   lens=halo(parts.head,0,.73,.65,suit?suit.glow:0xffda7c,.99,.66)
   if(!item){
     primed=glintSocket(parts.armL,0,-.37,.99,0xb87aff,1.84,.96)
   }
 }
 else {
   halo(parts.head,0,.45,.5,warden?.gem[1]??0xff3c1f,1.1,.55)
   if(warden)heart=halo(parts.body,0,.397,.56,warden.gem[1],1.08,.72)
 }
 const actor={o,u,root,pivot,parts,skin,primed,heart,edge,scale,view:Object.create(u),prev:{}}
 if(mantle){
   const tint=warden?.gem[1]??0xa5faff
   actor.edgeTell=halo(parts.armR,0,-.54,1.63,tint,1.16,.76)
   actor.shieldTell=halo(parts.armL,0,-.49,.61,tint,1.16,.76)
 }
 if(suit){actor.lens=lens;actor.lift=suit.lift}
 if(item){
   actor.wrist=new Float32Array(8)
   equip(actor,item)
 }
 return actor
}
const bounds=new T.Sphere()
function inView(frustum,unit,reach){
 bounds.center.set(unit.x,1,unit.z)
 bounds.radius=reach
 return frustum.intersectsSphere(bounds)
}
const timers=['roll','swing','shoot','drink','nova','wind','strike','flash']
function animate(actor,time,alpha,map,clock){
 const {u,o,parts,pivot,scale,view,prev}=actor
 if(prev.x==null)alpha=1
 const mix=(a,b)=>alpha>=1?b:a+(b-a)*alpha
 view.step=mix(prev.step,u.step)
 for(const key of timers){
   const a=prev[key]||0,b=u[key]||0
   view[key]=a>b&&a-b===1?mix(a,b):b
 }
 // Start the weapon on the input frame, between two fixed simulation ticks.
 if(u.swing)view.swing=Math.max(0,u.swing-alpha)
 if(u.shoot)view.shoot=Math.max(0,u.shoot-alpha)
 view.angle=u.angle
 if(alpha<1&&prev.angle!=null&&u.swing!==10&&u.shoot!==12){
   const delta=u.angle-prev.angle
   view.angle=prev.angle+Math.atan2(Math.sin(delta),Math.cos(delta))*alpha
 }
 if(view.swing&&actor.slashAngle!=null){
   const delta=actor.slashAngle-view.angle
   view.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,view.swing/4)
 }
 if(actor.primed){
   actor.primed.visible=!!u.prime&&!u.roll
   actor.primed.scale.setScalar(1.92+.325*Math.sin(time*7.6))
 }
 if(actor.heart){
   const enraged=u.warden?.phase>=2
   actor.heart.scale.setScalar((enraged?1.87:1.08)+(u.wind?.48:0)+.237*Math.sin(time*(enraged?8.5:4.5)))
 }
 if(actor.edgeTell){
   const m=u.warden?.move,id=m?.id
   const ram=id==='ram'||id==='sun',both=id==='pool'||id==='cross'||u.pattern==='barrage'
   const light=!!m&&u.wind>0&&!u.ward
   actor.edgeTell.visible=light&&!ram
   actor.shieldTell.visible=light&&(ram||both)
   if(light){
     const strength=.54+Math.min(1,(m.wind-u.wind)/10)+.88*Math.max(0,1-u.wind/8)
     actor.edgeTell.scale.setScalar(strength)
     actor.shieldTell.scale.setScalar(strength)
   }
 }
 const reaction=actor.reaction,h=reaction?.contact
 const at=h?(clock-reaction.tick)/HZ-h.delay:0
 if(h)view.flash=at<0?0:5*Math.max(0,1-Math.max(0,at-h.hold)/.14)
 if(u.warden?.move)view.wardenAge=u.warden.move.age-1+alpha
 const s=pose(view,time,actor.wrist)
 const x=mix(prev.x,u.x),z=mix(prev.z,u.z)
 const rail=u.slot===0&&map.skyrail?.riding?map.skyrail:null
 o.position.set(x,rail?mix(rail.py,rail.y):groundHeight(map,x,z),z);o.rotation.y=s.yaw;pivot.position.y=scale+s.y;pivot.rotation.x=s.pitch
 // Clear the helmet plume and loose end of the scarf between simulation
 // ticks, when the equipped miner passes through the inverted roll pose.
 if(view.roll&&(actor.edge||actor.lift))pivot.position.y+=(actor.lift||.244)*Math.sin((8.65-view.roll)/8.36*Math.PI)**4
 const force=h?impulseAt(at,h.hold)*reaction.power:
   !u.roll&&view.flash&&reaction?Math.sin(Math.PI*Math.min(.95,view.flash/6))*reaction.power:0
 const recoil=force?reaction.angle-s.yaw:0
 pivot.position.x=Math.sin(recoil)*force
 pivot.position.z=Math.cos(recoil)*force
 pivot.rotation.z=-.49*pivot.position.x
 pivot.rotation.x+=.37*pivot.position.z
 pivot.scale.set(scale+force*.12,scale-force*.21,scale+force*.12)
 if(h&&at>=0){
   const brace=Math.max(0,1-at/(h.hold+.024))
   pivot.scale.y-=brace*.076*scale
   pivot.position.y-=brace*.068*scale
   pivot.rotation.z+=brace*(h.combo===2?-.099:.099)
   if(h.lethal&&u.hp<=0){
     const drop=Math.max(0,Math.min(1,(at-h.hold)/.065))
     pivot.rotation.x-=drop*.62
     pivot.position.y-=drop*.51
     pivot.scale.multiplyScalar(1-drop*drop*.93)
   }
 }else if(view.contact&&view.swing&&!view.roll){
   // A short, planted step into the blow, wholly inside the player's cell.
   const cut=view.contact,t=(10-view.swing)/HZ-cut.delay
   const push=Math.min(1,1+t/cut.delay)*Math.max(0,1-Math.max(0,t-cut.hold)/.099)
   const d=(cut.thrust?.198:cut.heavy?.147:.105)*push*cut.drive
   pivot.position.x+=Math.sin(view.angle-s.yaw)*d
   pivot.position.z+=Math.cos(view.angle-s.yaw)*d
 }
 if(!u.hp&&u.slot!=null){pivot.rotation.x=-Math.PI*.46;pivot.position.y=.49}
 const flash=h?at>=0&&at<h.hold+.018:u.flash>=4
 const tint=!flash?0:u.slot!=null?0xb44820:reaction?.critical?0x813709:h?0x1c4350:0x366477
 if(actor.flashTint!==tint){actor.skin.material.emissive.setHex(tint);actor.flashTint=tint}
 for(let k in parts){
   if(k==='mantleL'||k==='mantleR'){
     // The initial frame may precede the first AI tick.
     parts[k].scale.setScalar(s.mantleScale??.41)
     if(!s[k])continue
   }
   parts[k].rotation.set(...s[k])
 }
 if(actor.item){
   const g=s.wrist
   orient(actor.mainHand,parts.armR,g,0)
   if(actor.otherHand)orient(actor.otherHand,parts.armL,g,3)
   if(actor.arrow){
     // Stretch about the limb tips and keep the nock on the string.
     actor.string.scale.z=1+g[6]*1.83
     actor.string.position.z=.33*(actor.string.scale.z-1)
     actor.arrow.position.z=-.357*g[6]
     actor.arrow.visible=g[7]>.01
     actor.arrow.scale.setScalar(g[7])
   }
 }
}
function makeRenderer(canvas,antialias){
 const renderer=new T.WebGLRenderer({canvas,antialias,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.outputColorSpace=T.SRGBColorSpace
 return renderer
}
export class Stage{
 constructor(canvas){
   this.canvas=canvas
   this.quality=localStorage.quality||'high'
   this.msaa=this.quality==='high'
   this.gl=makeRenderer(canvas,this.msaa)
   this.frustum=new T.Frustum();this.pv=new T.Matrix4()
   this.camera=new T.OrthographicCamera(-14,14,8,-8,.1,112)
   this.scale=1;this.resize()
   this.tx=0;this.tz=0;this.zoom=1;this.shake=0
 }
 resize(){
   // Only a user change into or out of high quality replaces the context.
   // Adaptive pixel adjustments reuse it and never reload the mine or the run.
   const msaa=this.quality==='high'
   if(this.msaa!==msaa&&this.canvas.parentNode){
     const old=this.gl,next=this.canvas.cloneNode(false)
     const gl=makeRenderer(next,msaa)
     this.canvas.replaceWith(next)
     this.gl=gl;this.canvas=next;this.msaa=msaa
     old.dispose();old.forceContextLoss()
   }
   const w=innerWidth,h=innerHeight
   const ratio=pixelRatio(w,h,devicePixelRatio,this.quality,this.scale)
   if(this.gl.getPixelRatio()!==ratio||this.canvas.width!==Math.floor(w*ratio)||this.canvas.height!==Math.floor(h*ratio))this.gl.setDrawingBufferSize(w,h,ratio)
   if(this.sun){
     if(this.shadowMode!==this.quality)this.shadowQuality()
     else this.sun.shadow.needsUpdate=true
   }
   this.gl.shadowMap.enabled=this.quality!=='low'
 }
 shadowQuality(){
   const sh=this.sun.shadow,large=this.quality==='high'
   this.shadowMode=this.quality
   this.terrain=large?solid:fastStone
   this.scene.traverse(o=>{if(o.material===solid||o.material===fastStone)o.material=this.terrain})
   const size=large?1536:1024
   if(sh.mapSize.width!==size){
     sh.map?.dispose();sh.map=null
     sh.mapSize.set(size,size)
   }
   if(this.quality!=='low'&&!sh.map)bindSunDepth(sh)
   sh.autoUpdate=large
   sh.needsUpdate=true;this.shadowAge=1
 }
 village(stands){
   const sc=this.scene
   sc.background.setHex(0x42568a)
   sc.fog=new T.FogExp2(0x675589,.006)
   const light=sc.children.find(o=>o.isHemisphereLight)
   light.color.setHex(0xc7e2ff);light.groundColor.setHex(0xb6726b);light.intensity=1.2
   this.sun.color.setHex(0xffe1ad);this.sun.intensity=2.09
   const square=buildSquare(sc,stands,{batch,group,halo,shadow,disk})
   this.mineLight.bake({x:0,z:0,id:0,theme:'amber',kind:'home',solids:[]},square.lamps)
   return square
 }
 market(){
   const filters=this.stalls=[]
   // Fixed counters share the terrain's depth ordering and shadow-aware
   // visibility. Moving hands and faces keep independent transforms.
   const counter=(root,blocks,lamps)=>{
     const position=root.getWorldPosition(new T.Vector3())
     batch(root,blocks,lamps,true,{filters,t:position})
   }
   const market=marketView(this.scene,this.s.p,{batch,group,halo,shadow,counter})
   return {draw:(time,aspect,tab)=>{this.stalls=tab?filters:null;return market.draw(time,aspect,tab)}}
 }
 load(s){
   for(const a of this.actors||[])a.skin.release()
   this.prologue?.release()
   this.night?.release()
   this.rail?.release()
   this.caravan?.release()
   this.kiln?.release()
   this.ports?.release()
   this.city?.release();this.whale?.release()
   this.deck?.release()
   this.starboss?.release()
   this.rival?.release()
   this.revenant?.release()
   this.twins?.release()
   this.sunaxe?.release()
   this.branch?.release();this.branch=null
   this.legacy?.release();this.legacy=null
   this.formation?.release()
   this.catalyst?.release()
   this.owl?.release()
   this.echo?.release()
   this.trials?.release()
   this.arts?.release()
   this.workshops?.release()
   this.buddyView?.release()
   this.combat?.dispose()
   this.encounterView?.dispose()
   this.mineLight?.dispose()
   if(this.scene){
     this.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
     this.sun.shadow.dispose()
   }
   this.s=s;this.loadedMap=s.m;this.stalls=null
   const sc=this.scene=new T.Scene()
   sc.matrixAutoUpdate=false // Identity root. Dynamic children keep their own updates.
   this.buddyView=s.buddy?createBuddy(sc):null
   this.localLights=new LocalLights(sc,glowTex)
   this.mineLight=new MineLight(sc,s.m)
   const layer=strata[s.floor-1]
   sc.background=new T.Color(layer?.sky??0x081025);sc.fog=new T.FogExp2(layer?.mist??0x112443,.009)
   const amb=new T.HemisphereLight(0xb6dcff,0x79547d,.95)
   sc.add(amb)
   this.sun=add(sc,new T.DirectionalLight(0xffe6c8,1.71))
   const sun=this.sun;sun.castShadow=true;this.shadowQuality()
   Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.5,far:80})
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00028;sun.shadow.normalBias=.033;sc.add(sun.target)
   const rim=add(sc,new T.DirectionalLight(0x62cfff,1.56),-3,2,-6)
   this.prologue=s.prologue?createPrologueView(sc,s,{group,batch,prefab,halo,disk,shadow,amb,sun,rim,mineLight:this.mineLight}):null
   this.ports=s.voyage?createPorts(sc,terrainCube,luminousBlock):null
   this.deck=this.starboss=this.sunaxe=this.city=this.whale=null
   if(s.m.tide){
     sc.background=new T.Color(0x071632);sc.fog=new T.Fog(0x123d67,45,72)
     amb.color.setHex(0xadcfff);amb.groundColor.setHex(0x575186);amb.intensity=1.02
     sun.color.setHex(0xfff0cd);sun.intensity=1.85
     rim.color.setHex(0x4ad9ff);rim.intensity=1.42
     const view=this.city=createTideView(sc,s,terrainCube,this.terrain,luminousBlock)
     for(const r of s.m.rooms)this.mineLight.bake(r,view.bakeLights(r))
     for(const a of view.lamps)this.localLights.lamp(...a,a.cover)
     this.whale=createWhaleView(sc,s,terrainCube,solid,luminousBlock)
   }
   if(s.m.sky){
     const j=s.m.sky-1
     sc.background=new T.Color([0xffab79,0x385d78,0x10143e][j])
     sc.fog=new T.Fog([0xeb9979,0x457699,0x222657][j],48,105)
     amb.color.setHex([0xffebc9,0xb1eaff,0xb6c8ff][j])
     amb.groundColor.setHex([0x9f5064,0x475471,0x6a4a9e][j])
     amb.intensity=1
     sun.color.setHex([0xffd3a1,0xbfddff,0xe2dcff][j]);sun.intensity=1.9
     rim.color.setHex([0xff9955,0x70e3e5,0x5aaeff][j]);rim.intensity=1.2
     this.deck=createDeckView(sc,s,terrainCube,this.terrain,luminousBlock)
     this.mineLight.bake(s.m.rooms[0],this.deck.lamps)
     for(const [x,y,z,c,r] of this.deck.lamps)this.localLights.lamp(x,y,z,c,r)
     this.starboss=createStarbossView(sc,s,terrainCube,solid,luminousBlock)
   }
   this.torch=add(sc,new T.PointLight(0xffb14f,14,7,1.55))
   this.rooms=s.m.sky||s.m.tide||s.prologue?[]:s.m.rooms.map(t=>({t,g:group(sc,t.x,0,t.z),filters:[]}))
   this.chests=s.m.chests.map(u=>{
     let o=group(sc,u.x,0,u.z)
     this.localLights.shade(u.x,u.z,3.82,3.24)
     const grade=u.royal?2:u.rich?1:0,box=boxes[grade]
     add(o,prefab('case'+grade,box.basin))
     const lid=add(o,prefab('lid'+grade,box.lid),0,.858,-.565)
     const light=halo(o,0,.96,.57,box.glint,3.25,.64)
     return {o,lid,light,u,age:u.open?1:0}
   })
   this.gates=s.m.gates.map(u=>{
     const o=group(sc,u.x,0,u.z),dark=add(o,prefab('dark',gateArt(false))),active=group(o)
     batch(active,gateArt(true))
     const glow=halo(active,0,1.35,0,0x16caff,8,.77)
     const shafts=add(active,new T.InstancedMesh(cube,mat(0x4cefff,.23),15))
     shafts.instanceMatrix.setUsage(T.DynamicDrawUsage)
     disk(active,0,0,1.7,0x8bffff,.75)
     return {u,o,dark,active,shafts,glow}
   })
   this.heroStyle=s.expedition?.style
   this.heroVest=s.vest?.id||0
   this.rival=s.expedition?.racer===1&&s.floor===1&&!s.tide&&!s.voyage?createRacerView(sc,s,terrainCube,solid,luminousBlock):null
   this.twins=s.m.twins?createTwinsView(sc,s,terrainCube,solid,luminousBlock):null
   this.revenant=s.m.revenant?createRevenantView(sc,s,terrainCube,solid,luminousBlock):null
   this.actors=[...(s.players||[s.p]),...(s.m.twins||this.rival||this.revenant?s.foes.filter(e=>!e.twin&&!e.racer&&!e.revenant):s.foes)].map(u=>model(sc,u,s.floor,this.heroStyle,this.heroVest,s.expedition?.village===1))
   this.actorObjects=new Map(this.actors.map(a=>[a.u,a.o]))
   this.loadedFoes=s.foes.length
   if(s.players)for(const p of s.players){
     const actor=this.actors[p.slot]
     actor.mark=disk(actor.o,0,0,.88,p===s.p?0xffdc83:0x8affdc,.78)
   }
   const fx=new T.Scene()
   fx.name='Combat effects';fx.matrixAutoUpdate=false
   this.combat=new CombatFX(fx,s)
   this.formation=s.tier>=2&&s.expedition?.intercept===1?createInterceptView(sc,s,terrainCube,solid,luminousBlock):null
   this.catalyst=s.expedition?.crystal===1?createCatalystView(sc,s,terrainCube,solid,luminousBlock):null
   this.owl=s.collector?createCollectorView(sc,s,terrainCube,solid,luminousBlock):null
   this.echo=null
   this.trials=s.m.trials?.length?createTrialView(sc,s,terrainCube,solid,luminousBlock):null
   this.arts=s.expedition?.quarry&&s.expedition.masters?createDisciplineView(sc,terrainCube,luminousBlock):null
   this.workshops=s.m.workshops?createWorkshopView(sc,s,terrainCube,solid,luminousBlock):null
   this.night=s.m.night?createNightView(sc,s,terrainCube,solid,luminousBlock):null
   this.kiln=s.expedition?.kiln===1&&s.floor===3&&!s.voyage&&!s.tide?createKilnView(sc,s,terrainCube,solid,luminousBlock):null
   this.rail=s.m.skyrail?createSkyrailView(sc,s,terrainCube,solid,luminousBlock):null
   this.caravan=s.m.caravan?createCaravanView(sc,s,terrainCube,solid,luminousBlock):null
   this.floorSignals=s.m.village||s.m.sky||s.m.tide||s.prologue?null:floorSignals(sc,s.m,terrainCube,luminousBlock)
   this.shake=this.kickAge=this.kickX=this.kickZ=this.kickAngle=0
   this.hitKick=null
   this.encounterView=new EncounterView(sc,s)
   this.path=new T.InstancedMesh(cube,mat(0x8bffff,.91),48);sc.add(this.path)
   this.motes=new T.InstancedMesh(cube,mat(0xffe39c,.86),145);sc.add(this.motes)
   this.motes.visible=!this.deck&&!this.prologue
   for(const m of [this.path,this.motes]){
     m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   }
   let r=rng(s.m.seed);this.specks=Array.from({length:145},()=>[r()*42-21,r()*8,r()*40-20,r()])
   this.tx=s.p.x;this.tz=s.p.z;this.ty=groundHeight(s.m,s.p.x,s.p.z)
 }
 replaceActor(i){
   const old=this.actors[i],u=old.u
   old.skin.release()
   this.scene.remove(old.o)
   const actor=this.actors[i]=model(this.scene,u,this.s.floor,this.heroStyle,this.heroVest)
   if(old.mark)actor.o.add(actor.mark=old.mark)
   this.actorObjects.set(u,actor.o)
   return actor
 }
 preview(kit,style,weapon,vest=0){
   const u=this.s.p
   if(this.s.players)return
   const item=weaponModel(weapon),actor=this.actors[0]
   if(item)u.weapon=item.id
   else delete u.weapon
   if(u.kit===kit&&this.heroStyle===style&&this.heroVest===vest&&!!item===!!actor.item){
     if(item&&actor.item!==item)equip(actor,item)
     return
   }
   u.kit=kit;this.heroStyle=style;this.heroVest=vest
   this.replaceActor(0)
 }
 // Only visual samples are blended. Collision, input and rewards remain at 30 Hz.
 capture(){
   if(this.loadedMap!==this.s.m)this.load(this.s)
   for(const {u,prev} of this.actors){
     if(u.hp<=0){if(this.prologue)prev.x=null;continue}
     prev.x=u.x;prev.z=u.z;prev.step=u.step;prev.angle=u.angle
     for(const key of timers)prev[key]=u[key]
   }
 }
 room(item){
   const {t,g}=item,{blocks,lights}=roomArt(this.s.m,t)
   if(t.quarry)dressQuarry(this.s.m,t,blocks,lights)
   this.mineLight.bake(t,lights)
   const cover=item.cover=new BridgeCover(t)
   for(const a of blocks){
     const part=cover.part(a[0],a[1],a[2])
     if(part)a.cover=part
   }
   batch(g,blocks,lights,true,item)
   for(let [x,y,z,c,size,p] of lights){
     this.localLights.lamp(x+t.x,y,z+t.z,c,size,cover.part(x,y,z))
   }
   for(let o of this.s.m.rocks.filter(o=>o.room===t.id))this.localLights.shade(o.x,o.z,o.r*4)
   for(const a of t.solids)if(!a.rail&&!a.low&&a.w<2)this.localLights.shade(a.x,a.z,a.w*3.64+1,a.d*3.64+1)
   // Static room transforms are shared by the visible and shadow passes.
   g.traverse(o=>{
     if(o.material===solid)o.material=this.terrain
     o.updateMatrix();o.matrixAutoUpdate=false
   })
   item.loaded=true
 }
 effect(e,shake=true){
   if(this.loadedMap!==this.s.m)this.load(this.s)
   if(e.departed)return
   if(!shake){this.shake=0;if(this.hitKick)this.hitKick.force=0}
   const {kind,x,z,source,critical,empowered}=e
   this.combat.effect(e)
   const actor=this.actors[e.owner??this.s.p.slot??0],attacker=actor.u
   const direction=source==='bolt'?e.angle??attacker.angle:Math.atan2(x-attacker.x,z-attacker.z)
   const finisher=source==='slash'&&attacker.combo===3||source==='cadence'&&e.strong
   if(kind==='slash'){actor.view.connected=false;actor.view.contact=e.contact;actor.slashAngle=e.value}
   if(kind==='hit'){
     if(source==='slash')actor.view.connected=true
     const guess=this.actors[(this.s.players?.length||1)+e.id]
     const target=e.id==null?null:guess?.u.id===e.id?guess:this.actors.find(a=>a.u.tag&&a.u.id===e.id)
     const h=e.contact,old=target?.reaction
     if(target&&(!old?.contact||old.tick!==this.s.tick||h&&h.rank>=old.contact.rank)){
       const power=(e.tag==='boss'?.093:e.tag==='elite'?.194:.252)*(h?(h.heavy?1.23:h.bolt?.71:1)*h.drive:.58)
       target.reaction={angle:direction,critical:critical||h?.broken,power,contact:h,tick:this.s.tick}
     }
     if(h){
       const force=shake&&!e.remote?h.kick:0
       const pulse=this.hitKick
       if(!pulse||force>pulse.force||force===pulse.force&&h.rank>pulse.rank){
         this.hitKick={at:this.s.tick+h.delay*HZ,force,rank:h.rank,angle:direction}
       }
       return
     }
   }
   if(kind==='ouch')actor.reaction={angle:e.bearing??attacker.angle+Math.PI,power:.184}
   // A small directional kick for a landed cut. Heavy attacks take priority
   // over the follow-up events from the same tick. Ignore distant co-op slams.
   if(!shake)this.shake=0
   else if(!e.remote){
     const force=kind==='burst'?.224:kind==='ouch'?.174:kind==='slam'?.127*Math.max(0,1-distance(e,this.s.p)/11):
       kind==='bolt'?(empowered?.085:.045):kind==='hit'&&source!=='burst'?
       (finisher?.11:critical||empowered?.081:source==='bolt'?.038:source==='slash'?.065:0):0
     if(force>0&&force>=this.shake){
       this.shake=force;this.kickAge=0
       this.kickAngle=kind==='bolt'||kind==='ouch'?(e.bearing??attacker.angle+Math.PI):kind==='burst'?-.62:direction
     }
   }
 }
 projectActor(unit,height){
   const model=this.actorObjects.get(unit)
   const p=model?.visible?model.position:unit
   return this.project(p.x,height,p.z)
 }
 project(x,y,z){
   const p=screenProbe.set(x,y+groundHeight(this.s.m,x,z),z).project(this.camera)
   return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
 }
 aim(x,y){
   const o=vec(2*x/innerWidth-1,1-2*y/innerHeight,.5).unproject(this.camera),n=this.camera.getWorldDirection(vec())
   const p=this.s.p
   o.addScaledVector(n,(groundHeight(this.s.m,p.x,p.z)-o.y)/n.y)
   return Math.atan2(o.x-p.x-this.kickX,o.z-p.z-this.kickZ)
 }
 draw(dt,time,shot=null,alpha=1){
   if(this.loadedMap!==this.s.m)this.load(this.s)
   let {s,camera:cam,sun}=this,p=s.p
   // Dedicated actors (the twins, rival and revenant) occupy simulation
   // IDs but have separate views. Only bind newly appended soldiers here.
   if(s.threat||s.m.caravan||s.m.kiln)while(this.loadedFoes<s.foes.length){
     const e=s.foes[this.loadedFoes++]
     if(e.twin||e.racer||e.revenant)continue
     const a=model(this.scene,e,s.floor,this.heroStyle)
     this.actors.push(a);this.actorObjects.set(a.u,a.o)
   }
   // Keep camera, torch and character on the same interpolated sample.
   const prev=this.actors[p.slot||0].prev
   const px=alpha>=1||prev.x==null?p.x:prev.x+(p.x-prev.x)*alpha
   const pz=alpha>=1||prev.z==null?p.z:prev.z+(p.z-prev.z)*alpha
   const aerial=s.m.skyrail?.riding?s.m.skyrail:null
   if(this.prologue)shot=this.prologue.shot(px,pz,innerWidth/innerHeight,this.zoom)
   if(aerial)shot=skyrailShot(aerial,alpha,innerWidth/innerHeight)
   const follow=1-Math.exp(-dt*11)
   this.tx+=((shot?.x??(this.deck?px*.68:px))-this.tx)*(shot?1:follow)
   this.tz+=((shot?.z??(this.deck?pz*.68:pz))-this.tz)*(shot?1:follow)
   const py=aerial?aerial.py+(aerial.y-aerial.py)*alpha:groundHeight(s.m,px,pz)
   this.ty=aerial?py:this.ty+(py-this.ty)*follow
   const clock=s.tick+alpha,pulse=this.hitKick
   this.hitClock=clock
   if(pulse&&clock>=pulse.at){
     this.hitKick=null
     if(pulse.force>0&&pulse.force>=this.shake){
       this.shake=pulse.force;this.kickAge=0;this.kickAngle=pulse.angle
     }
   }
   const recoil=this.shake*Math.cos(this.kickAge*52)
   this.kickX=recoil*Math.sin(this.kickAngle);this.kickZ=recoil*Math.cos(this.kickAngle)
   this.shake*=Math.exp(-dt*16);this.kickAge+=dt
   let x=this.tx+this.kickX,z=this.tz+this.kickZ,a=shot?.angle??.646,h=shot?.height??.783
   this.angle=a
   const span=(shot?.span??((this.deck?21.8:this.city?19.4:16.8)*this.zoom))/2,aspect=innerWidth/innerHeight
   if(cam.top!==span||cam.right!==span*aspect){
     cam.left=-span*aspect;cam.right=span*aspect;cam.top=span;cam.bottom=-span
     cam.updateProjectionMatrix()
   }
   const y=(shot?.y??1.1)+this.ty
   cam.position.set(x+Math.sin(a)*Math.cos(h)*39,y+Math.sin(h)*39,z+Math.cos(a)*Math.cos(h)*39);cam.lookAt(x,y,z);cam.updateMatrixWorld()
   this.shadowAge+=dt
   if(sun.shadow.autoUpdate||this.shadowAge>=1/35||Math.abs(sun.target.position.x-x)+Math.abs(sun.target.position.z-z)>1){
     trackSun(sun,x,z)
     sun.shadow.needsUpdate=true;this.shadowAge=0
   }
   this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   if(this.stalls)for(const filter of this.stalls)filter(this.frustum,false)
   const view=sightline(px,py,pz,a,h,dt)
   for(let item of this.rooms){
     const show=Math.abs(item.t.x-x)<19+span*(aspect+1)&&Math.abs(item.t.z-z)<19+span*(aspect+1)
     if(show&&!item.loaded)this.room(item)
     item.g.visible=show
     if(show){
       const changed=item.cover.update(view)
       for(const filter of item.filters)filter(this.frustum,this.quality==='low',changed)
     }
   }
   this.localLights.draw(cam,time,this.quality==='low')
   this.torch.position.set(px+.8,py+2.88,pz+1.5);this.torch.intensity=11+Math.sin(time*6)*1.4
   for(let i=0;i<this.actors.length;i++){
     let actor=this.actors[i]
     const r=actor.reaction,h=r?.contact
     if(h&&(clock-r.tick)/HZ>=h.delay+(h.lethal?h.hold+.065:.265))actor.reaction=null
     if((!actor.u.tag||actor.u.tag==='hero')&&actor.item?.id!==actor.u.weapon){
       const item=weaponModel(actor.u.weapon)
       if(item&&actor.item)equip(actor,item)
       else if(item||actor.item)actor=this.replaceActor(i)
     }
     actor.o.visible=!actor.u.gear&&!actor.u.star&&!actor.u.whale&&(actor.u.hp>0||!!actor.mark||actor.reaction?.contact?.lethal===true)&&inView(this.frustum,actor.u,actor.u.tag==='boss'?7:4.6)
     if(actor.mark)actor.mark.scale.setScalar(actor.u.hp?.88:1.12+.18*Math.sin(time*4))
     if(actor.skin.focus){
       // Only expose the behind-cover silhouette with a real blocker. Long
       // weapons and the back of the helmet must not tint an unobscured face.
       actor.skin.focus.visible=!shot&&s.foes.some(e=>e.hp>0&&(
         (e.tag==='boss'||e.tag==='elite')?distance(e,actor.u)<(e.whale?11:e.tag==='boss'?6:3.2):
         s.expedition?.quarry===1&&distance(e,actor.u)<3&&view.overlap(e.x,e.z,2.48,.54)>.28))
     }
     if(actor.o.visible)animate(actor,time,alpha,s.m,clock)
   }
   this.mineLight.draw(cam,this.actors[p.slot||0],time,this.quality==='low')
   for(const chest of this.chests){
     const {u,o,lid,light}=chest
     o.visible=inView(this.frustum,u,3.4)
     if(!o.visible)continue
     if(u.open){
       const t=chest.age=Math.min(1,chest.age+dt/.43)
       const k=t-1
       lid.rotation.x=-1.73*(1+2.31*k*k*k+1.31*k*k)
       light.visible=t<1
       light.position.set(0,.84+t*.58,.15)
       light.scale.setScalar(5.2*Math.sin((.22+t*.78)*Math.PI))
     }else light.scale.setScalar(2.9+.5*Math.sin(time*3))
   }
   for(const gate of this.gates){
     const {u,o,dark,active,shafts}=gate
     o.visible=inView(this.frustum,u,5);dark.visible=!u.on;active.visible=u.on
     if(!o.visible)continue
     const cut=gateCover(view,gate)
     if(u.on)gateStream(shafts,time,cut)
   }
   this.combat.draw(dt,time,cam,alpha)
   this.buddyView?.draw(s,time,dt,alpha)
   this.prologue?.draw(time,alpha)
   this.ports?.draw(s,time)
   this.deck?.draw(s,time,dt,alpha)
   this.city?.draw(s,time,dt,alpha,cam,this.quality==='low')
   this.whale?.draw(s,time,dt,alpha)
   this.starboss?.draw(s,time,dt,alpha)
   this.twins?.draw(s,time,dt,alpha)
   this.rival?.draw(s,time,dt,alpha)
   this.revenant?.draw(s,time,dt,alpha)
   if(!this.sunaxe&&s.p.weapon===40)this.sunaxe=createSunAxeView(this.scene,s,terrainCube,solid,luminousBlock)
   this.sunaxe?.draw(s,time,dt,alpha)
   if(!this.branch&&s.p.weapon>=48&&s.p.weapon<=51)this.branch=createBranchView(this.scene,s,terrainCube,solid,luminousBlock)
   this.branch?.draw(s,time,dt,alpha)
   if(!this.legacy&&s.p.weapon>=52&&s.p.weapon<=54)this.legacy=createLegacyView(this.scene,s,terrainCube,solid,luminousBlock)
   this.legacy?.draw(s,time,dt,alpha)
   this.formation?.draw(s,time,dt,alpha)
   this.catalyst?.draw(s,time,dt,alpha)
   this.owl?.draw(s,time,dt,alpha)
   if(!this.echo&&s.p.weapon===37)this.echo=createEchoView(this.scene,s,terrainCube,solid,luminousBlock)
   this.echo?.draw(s,time,dt,alpha)
   this.trials?.draw(s,time,dt,alpha,this.frustum)
   this.arts?.draw(s,time,dt,alpha)
   this.night?.draw(s,time,dt,alpha)
   this.rail?.draw(s,time,dt,alpha)
   this.caravan?.draw(s,time,dt,alpha)
   this.kiln?.draw(s,time,dt,alpha)
   this.workshops?.draw(s,time,dt,alpha,this.frustum)
   if(this.floorSignals){
     this.floorSignals(this.frustum,time)
     combatHeight(s.m,this.combat)
   }
   this.encounterView.draw()
   if(!this.deck&&!this.prologue)dust(this.motes,this.specks,time,cam,x,z)
   const lens=this.actors[0].lens
   if(lens)lens.scale.setScalar(vestLit(s)?1.77+.17*Math.sin(time*11):.99)
   const waypoint=!shot&&beacon(s)
   this.path.visible=!shot&&!s.channel&&!(s.tide?.task&&s.nav===10+s.tide.task.id)&&(!!waypoint||s.tier<=2&&s.m.gates.some(g=>g.on))
   if(this.path.visible){
     this.path.material=waypoint?mat(waypoint.color==='#92ffad'?0x92ffad:0xffca52,.92):mat(0x8bffff,.91)
     routeStream(this.path,s.m,{x:px,z:pz},waypoint||guide(s).target,time)
     if(this.floorSignals)followSteps(s.m,this.path)
   }
   this.gl.render(this.scene,cam)
   weaponGlints(this,cam)
   drawCombat(this.gl,this.combat,cam)
   // The camp has no later 3D pass. Return its multisampled depth tiles
   // after composition, keeping the color target and shadow map intact.
   if(!s.foes.length&&this.gl.getContext){
     const gl=this.gl.getContext()
     gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH])
   }
 }
}
