import * as T from './vendor/three.module.min.js'
import {walkable,width} from './map.js'

// One 8-bit texture per mine. RGB holds diffuse light near the ground, A
// is ambient visibility. Stamp each room once when its meshes become active.
const density=4,cell=width*density,half=width/2
const uniforms={
  mineField:{value:null},fieldScale:{value:new T.Vector2()},
  headLamp:{value:new T.Vector4()},lampReach:{value:0}
}
const sky={cobalt:0x77ceff,moss:0x84e5c0,amber:0xffc668,magma:0xff7942}
const sun=new T.Vector3(-.5,1,.318)
const cameraDir=new T.Vector3(),right=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3()
const base=new T.Vector3(),axis=new T.Vector3(),matrix=new T.Matrix4()
const clamp=n=>Math.max(0,Math.min(1,n))

// Shared by stone, armour, weapons and chest lids. Work in linear light before
// the standard material converts to display space. No full-screen pass.
export function mineLighting(shader,terrain){
  Object.assign(shader.uniforms,uniforms)
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D mineField;
    uniform vec2 fieldScale;
    uniform vec4 headLamp;
    uniform float lampReach;`)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 world= cameraPosition - vViewPosition * mat3(viewMatrix);
    vec4 field=texture2D(mineField,(world.xz+16.)*fieldScale);
    vec2 local=world.xz-headLamp.xy;
    float along=dot(local,headLamp.zw);
    float offAxis=dot(local,vec2(headLamp.w,-headLamp.z));
    float drop=world.y-2.34+.535*along;
    float spot=1.-smoothstep(.09,1.,(offAxis*offAxis+drop*drop)/max(.01,along*along*.156));
    spot*=smoothstep(.45,1.6,along)*(1.-smoothstep(lampReach-1.65,lampReach,along));
    vec3 light=field.rgb*field.rgb*2.15;
    light+=spot*vec3(1.12,.77,.325);
    ${terrain?`
      float ground=1.-smoothstep(.05,1.3,world.y);
      outgoingLight*=mix(1.,field.a,ground);
      outgoingLight+=light*(diffuseColor.rgb+.1)*(.38+ground*.82)*mix(1.,field.a,ground*.65);
      vec3 peak=max(outgoingLight-.56,0.);
      outgoingLight=min(outgoingLight,vec3(.56))+peak/(1.+2.1*peak);
      float depth=smoothstep(.4,7.1,-world.y);
      outgoingLight=mix(outgoingLight,vec3(.004,.021,.069),depth*.84);
    `:`
      outgoingLight+=light*(diffuseColor.rgb+.08)*.62;
      float rimFalloff=pow(1.-clamp(normal.z,.0,1.),2.3);
      float rim=clamp(dot(normal,vec3(-.45,.83,-.23))+.35,0.,1.);
      outgoingLight+=vec3(.13,.34,.48)*rim*rimFalloff;
    `}
    #include <opaque_fragment>`)
}

// Instanced, camera-facing cross sections of slanting light through the
// timbers. Depth-tested so pillars and helmets naturally cut the beams.
function shafts(){
  const geometry=new T.PlaneGeometry().translate(0,.5,0)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{seconds:{value:0}},
    vertexShader:`
      varying vec2 coord; varying vec3 color;
      void main(){
        // Coverage is identically zero outside this linear envelope.
        // Transform UV and position together so the interior is unchanged.
        float extent=instanceColor.r>1.?.13+.87*uv.y:1.-.33*uv.y;
        vec3 p=position;
        p.x*=extent;
        coord=vec2(p.x+.5,uv.y);color=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float seconds;
      varying vec2 coord; varying vec3 color;
      void main(){
        float x=(coord.x-.5)*2.;
        float y=coord.y;
        // Lamp sections use red > 1 as an instance flag.
        bool lamp=color.r>1.;
        float spread=lamp?.13+.87*y:1.-.33*y;
        float radius=abs(x)/spread;
        float fade=1.-smoothstep(.04,1.,radius);
        float split=.53+.22*sin(x*17.+seconds*.24)+.12*sin(x*42.-seconds*.35);
        float veil=lamp?.17*pow(1.-y,1.4):.24*split*smoothstep(0.,.42,y)*(1.-smoothstep(.63,1.,y));
        gl_FragColor=vec4(min(vec3(1.),color),fade*veil);
      }`
  })
  material.forceSinglePass=true
  const mesh=new T.InstancedMesh(geometry,material,40)
  mesh.name='Mine / light shafts';mesh.frustumCulled=false;mesh.renderOrder=-1
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  return mesh
}

export class MineLight{
  constructor(scene,map){
    this.map=map
    const w=cell*map.w,h=cell*map.h
    this.field=new T.DataTexture(new Uint8Array(w*h*4),w,h)
    this.field.magFilter=this.field.minFilter=T.LinearFilter
    this.beams=shafts()
    scene.add(this.beams)
    this.sources=[]
  }
  dispose(){
    this.field.dispose()
    const b=this.beams
    b.removeFromParent();b.dispose();b.geometry.dispose();b.material.dispose()
  }
  bake(room,lamps){
    const {data,width:w}=this.field.image
    const off=room.x*density+w*room.z*density
    const pixels=new Float32Array(cell*cell*4)
    for(let i=3;i<pixels.length;i+=4)pixels[i]=1
    // Each footprint touches only its own texels. This includes 2D occlusion
    // under props, even in power-saving mode without shadow maps.
    const stamp=(x,z,rx,rz,c,k)=>{
      const x0=Math.max(0,Math.floor((x-rx+half)*density)),x1=Math.min(cell,Math.ceil((x+rx+half)*density))
      const z0=Math.max(0,Math.floor((z-rz+half)*density)),z1=Math.min(cell,Math.ceil((z+rz+half)*density))
      for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
        const dx=((i+.5)/density-half-x)/rx,dz=((j+.5)/density-half-z)/rz
        const r=dx*dx+dz*dz
        if(r>=1)continue
        const gain=k*(1-r)*(1-r),idx=(j*cell+i)*4
        if(!c)pixels[idx+3]*=1-gain
        else{
          pixels[idx]+=gain*c.r
          pixels[idx+1]+=gain*c.g
          pixels[idx+2]+=gain*c.b
        }
      }
    }
    for(const [x,y,z,color,r,p] of lamps){
      const light=new T.Color(color)
      const reach=Math.max(r*.46,r-.63*y)
      if(light.r>light.g*2)light.g*=1.72
      stamp(x,z,reach,reach,light,p*.182/(1+y*.29))
      stamp(x,z,reach*.48,reach*.48,light,p*.152/(1+y*.23))
    }
    for(const a of room.solids)stamp(a.x-room.x,a.z-room.z,a.w*1.32+.81,a.d*1.32+.81,null,.84)
    for(const a of this.map.rocks)if(a.room===room.id)stamp(a.x-room.x,a.z-room.z,a.r+1.43,a.r+1.43,null,.86)
    for(const a of this.map.chests)if(a.room===room.id)stamp(a.x-room.x,a.z-room.z,1.69,1.27,null,.92)
    const color=new T.Color(sky[room.theme])
    for(const [x,z,r,k] of [[-3.73,-1.2,2.67,.42],[4.36,5.37,2.23,.35],[6.14,-6.94,1.06,.57]]){
      const mirror=room.kind!=='home'&&room.id%2?-1:1
      stamp(x*mirror,z,r*1.31,r,color,k)
      this.sources.push({x:room.x+x*mirror,z:room.z+z,r,color:color.clone().convertLinearToSRGB()})
    }
    for(let j=0;j<cell;j++)for(let i=0;i<cell;i++){
      const out=(off+w*j+i)*4,src=(j*cell+i)*4
      for(let d=0;d<3;d++)data[out+d]=Math.round(255*Math.sqrt(clamp(pixels[src+d]/2.15)))
      data[out+3]=Math.round(255*Math.max(.14,pixels[src+3]))
    }
    this.field.needsUpdate=true
  }
  draw(camera,actor,time,low){
    const {width:w,height:h}=this.field.image
    uniforms.mineField.value=this.field
    uniforms.fieldScale.value.set(density/w,density/h)
    const beams=this.beams
    beams.material.uniforms.seconds.value=time
    beams.count=0
    camera.getWorldDirection(cameraDir)
    const beam=(origin,dir,width,color)=>{
      right.crossVectors(dir,cameraDir)
      if(right.lengthSq()<.001)return
      right.normalize().multiplyScalar(width)
      normal.crossVectors(right,dir).normalize()
      matrix.makeBasis(right,dir,normal).setPosition(origin)
      beams.setMatrixAt(beams.count,matrix)
      beams.setColorAt(beams.count++,color)
    }
    if(!low)for(const a of this.sources){
      base.set(a.x,.04,a.z)
      side.copy(base).applyMatrix4(camera.matrixWorldInverse)
      if(Math.abs(side.x)>camera.right+8||Math.abs(side.y)>camera.top+10)continue
      beam(base,axis.copy(sun).multiplyScalar(9.5),a.r*2.16,a.color)
    }
    const {o,u}=actor,dx=Math.sin(o.rotation.y),dz=Math.cos(o.rotation.y)
    const {x,z}=o.position
    let reach=0
    if(u.hp>0&&!u.roll&&!(u.combo===3&&u.swing>=3))for(let i=1;i<=21;i++){
      const d=.32*i
      if(!walkable(this.map,x+dx*d,z+dz*d,0))break
      reach=d
    }
    uniforms.headLamp.value.set(x,z,dx,dz)
    uniforms.lampReach.value=reach
    if(reach>1&&!low){
      base.set(0,.755,.697)
      actor.parts.head.localToWorld(base)
      const length=Math.min(4.3,reach)-.71
      beam(base,axis.set(dx*length,-.545*length,dz*length),length*.76,lampColor)
    }
    beams.visible=!!beams.count
    // Upload only the populated prefix, including the moving helmet beam.
    if(beams.visible)for(const attr of [beams.instanceMatrix,beams.instanceColor]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,beams.count*attr.itemSize)
      attr.needsUpdate=true
    }
  }
}
const lampColor=new T.Color(1.01,.77,.36)
