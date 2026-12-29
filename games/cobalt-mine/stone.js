import {faceLighting} from './forward.js'
import * as T from './vendor/three.module.min.js'
import {rng} from './map.js'
import {mineLighting} from './minelight.js'
// Banded mineral grain. A single small texture supplies both the chisel marks
// on stone and long striations on timber. UV shifts are stable per block.
function grain(){
 const r=rng(4578),w=128
 const noise=new Uint8Array(w*w*4)
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const base=(y*w+x)*4
   const rand=()=>r()-.5
   const grain=rand()*35
   noise[base]=132+grain+Math.sin(y*.589+x*.196)*8+Math.sin(x*.393+y*.687)*5
   noise[base+1]=126+Math.sin(x*.147+Math.floor(2.3*Math.sin(y*.0982)))*14+Math.sin(x*1.57)*16+grain*.65
   noise[base+2]=r()<.087?r()<.66?40:246:128
   noise[base+3]=255
 }
 let t=new T.DataTexture(noise,w,w)
 t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.NearestFilter;t.minFilter=T.LinearMipMapLinearFilter;t.needsUpdate=true
 return t
}
// Auto keeps contact shadows. Reconstruct the sub-texel result from the
// four nearest depth comparisons. Full quality preserves the 16-texel soft kernel.
const pcf=T.ShaderChunk.shadowmap_pars_fragment
const soft='#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'
const start=pcf.indexOf(soft),end=pcf.indexOf('#elif',start+soft.length)
// Each filtered depth lookup compares four neighbours BEFORE interpolation.
// Pairing [1-f, 1, 1, f] as [2-f, 1+f] on both axes exactly reproduces
// PCFSoftShadowMap's separable 4x4 footprint with four bilinear samples.
const mineDepth={value:null}
const nativePCF=start<0||end<0?null:'uniform highp sampler2DShadow mineDepth;\n'+pcf.slice(0,start)+soft+`
 vec2 f=fract(shadowCoord.xy*shadowMapSize+0.5);
 vec2 lo=2.-f, hi=1.+f;
 vec2 uv=shadowCoord.xy-f/shadowMapSize;
 vec2 a=uv+(-1.+1./lo)/shadowMapSize;
 vec2 b=uv+(1.+f/hi)/shadowMapSize;
 float z=shadowCoord.z;
 shadow=(texture(mineDepth,vec3(a,z))*lo.x*lo.y
        +texture(mineDepth,vec3(b.x,a.y,z))*hi.x*lo.y
        +texture(mineDepth,vec3(a.x,b.y,z))*lo.x*hi.y
        +texture(mineDepth,vec3(b,z))*hi.x*hi.y)*(1./9.);
 `+pcf.slice(end)
// Neither terrain nor metal needs a second, RGBA-packed copy of the
// depth buffer. Keep Three's fallback when its shader interface changes.
const nativeFast=nativePCF&&nativePCF.slice(0,nativePCF.indexOf(soft)+soft.length)+`
 shadow=texture(mineDepth,shadowCoord.xyz);
 `+pcf.slice(end)
// No packed color output is sampled on the hardware-comparison path.
export function depthOnly(shader){
 shader.fragmentShader='void main(){gl_FragColor=vec4(0.);}'
}
export const shadowDepth=nativePCF?new T.MeshDepthMaterial({colorWrite:false}):undefined
if(shadowDepth)shadowDepth.onBeforeCompile=depthOnly
// With an orthographic camera, parallel faces have opposite visibility
// across the entire instance, even when the block is rotated. Reconstruct
// the chosen face from the positive one. Two sign flips preserve winding
// and BoxGeometry's UV order. Shadow maps rasterize the opposite side.
export function boxFaces(cube){
 const g=cube.clone(),indices=[]
 for(const face of [0,2,4])indices.push(...cube.index.array.subarray(face*6,face*6+6))
 g.clearGroups();g.setIndex(indices)
 return g
}
const chooseCorner=`
 transformed*=normal.y==1.?vec3(1.,faceSign,faceSign):vec3(faceSign,1.,faceSign);`
function selectFaces(shader,pass){
 const shaded=pass==='stone'
 if(shaded)shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
   float faceSign=transformedNormal.z<0.?-1.:1.;
   transformedNormal*=faceSign;`)
 const pick=shaded?'':`
   float facing=(mat3(modelViewMatrix)*(mat3(instanceMatrix)*normal)).z;
   float faceSign=facing${pass==='back'?'>' : '<'}0.?-1.:1.;`
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+pick+chooseCorner)
}
export const boxShadow=new T.MeshDepthMaterial({colorWrite:!nativePCF,depthPacking:T.RGBADepthPacking})
boxShadow.onBeforeCompile=shader=>{selectFaces(shader,'back');if(nativePCF)depthOnly(shader)}
export function luminousMaterial(){
 const m=new T.MeshBasicMaterial()
 m.onBeforeCompile=shader=>selectFaces(shader,'front')
 return m
}
export function receiveSun(shader,fast=false){
 if(!nativePCF)return
 shader.uniforms.mineDepth=mineDepth
 shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',fast?nativeFast:nativePCF)
}
export function bindSunDepth(sh){
 if(!nativePCF)return
 const {width,height}=sh.mapSize
 const depth=new T.DepthTexture(width,height,T.UnsignedIntType)
 depth.compareFunction=T.LessEqualCompare
 depth.magFilter=depth.minFilter=T.LinearFilter
 sh.map=new T.WebGLRenderTarget(width,height,{format:T.RedFormat,magFilter:T.NearestFilter,minFilter:T.NearestFilter,depthTexture:depth})
 mineDepth.value=depth
}
export function stoneMaterial(fast=false){
 const map=grain()
 const m=fast?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.82,metalness:.045})
 m.onBeforeCompile=shader=>{
   shader.uniforms.mineGrain={value:map}
   // All four vertices carry the same instance tint. Only the UVs
   // need interpolation for the grain and bevel derivatives.
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
     varying vec4 surfaceUV;
     flat out vec4 facetData;
     flat out vec3 stoneColor;`)
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 dims = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 topFace = abs(normal);
      vec2 sideScale=vec2(mix(dims.x,dims.z,topFace.x),mix(dims.y,dims.z,topFace.y));
      float timber=smoothstep(1.3,2.4,instanceColor.r/max(instanceColor.g,.021));
      stoneColor=instanceColor;
      facetData=vec4(sideScale,normal.y*faceSign,timber);
      vec2 grainUV = uv * sideScale.xy * .139 + instanceMatrix[3].xz * vec2(.203, .337);
      surfaceUV=vec4(uv,timber>.5 && sideScale.x>sideScale.y?grainUV.yx:grainUV);`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
     uniform sampler2D mineGrain;
     varying vec4 surfaceUV;
     flat in vec4 facetData;
     flat in vec3 stoneColor;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      diffuseColor.rgb*=stoneColor;
      vec2 sideScale=facetData.xy;
      float upper=facetData.z,timber=facetData.w;
      vec2 uv0=surfaceUV.zw;
      vec3 fleck=texture2D(mineGrain,uv0).rgb;
      float grain=(mix(fleck.r,fleck.g,timber)-.5)*.78+(fleck.b-.5)*.32;
      vec2 edge = min(surfaceUV.xy,1.-surfaceUV.xy)*sideScale.xy;
      float nearEdge = min(edge.x,edge.y);
      float wide = max(.005, fwidth(nearEdge)*.55);
      float bevel=.011+.009*step(.45,min(sideScale.x,sideScale.y));
      float rim = 1.-smoothstep(bevel-wide,bevel+wide,nearEdge);
      float occlusion = .82+.18*smoothstep(0.,.092,nearEdge);
      float rimLight=mix(-.13,.44,step(.49,surfaceUV.y));
      float chip = rim*rimLight;
      float orient = upper>.8 ? 1. : mix(.75,1.02,smoothstep(0.,.82,surfaceUV.y));
      diffuseColor.rgb*=orient*(occlusion+grain+chip);
   `)
   selectFaces(shader,'stone')
   if(!fast)faceLighting(shader)
   receiveSun(shader,fast)
   if(fast){
     // A low, constant sheen on rough stone replaces the full metal BRDF.
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       outgoingLight+=vec3(.006,.007,.009)*max(0.,normal.z);
       #include <opaque_fragment>`)
   }
   mineLighting(shader,true)
 }
 return m
}
