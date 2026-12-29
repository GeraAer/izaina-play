// Four alpha batches handle normal combat. A fifth, on-demand batch is
// reserved for lightning and ultimates. All share opaque depth and never
// sample or re-light the world.
import * as T from './vendor/three.module.min.js'

const paint=`
vec3 paint(vec3 linear) {
  vec3 c=linearToOutputTexel(vec4(linear,1.)).rgb;
  float low=min(c.r,min(c.g,c.b));
  return clamp(c-(vec3(1.)-c)*low*.11,vec3(.022),vec3(.966));
}
vec3 ink(vec3 c) {
  return vec3(.036,.062,.118)+c*.155;
}
`

function material(name,vertexShader,fragmentShader,strip=false){
  const m=new T.ShaderMaterial({
    name:'Combat / '+name,vertexShader,fragmentShader:paint+fragmentShader,
    vertexColors:strip,transparent:true,depthTest:true,depthWrite:false,
    side:strip?T.DoubleSide:T.FrontSide,blending:T.NormalBlending,
    toneMapped:false,fog:false,lights:false
  })
  m.forceSinglePass=true
  return m
}

const stripVertex=`
varying vec4 vPaint;
varying float vSide;
void main(){
  vPaint=color;
  // Strip vertices are always emitted as inner / outer pairs.
  vSide=float(gl_VertexID & 1);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

// One inked edge, one saturated body and a narrow contrasting highlight.
// Suppress the bevel below ~3 pixels so a distant spear remains legible.
const ribbon=`
varying vec4 vPaint;
varying float vSide;
void main(){
  vec3 c=paint(vPaint.rgb);
  float px=max(.001,fwidth(vSide));
  float broad=1.-smoothstep(.10,.33,px);
  float edge=(1.-vSide)/px;
  float line=1.-smoothstep(.32,1.28,edge);
  float rim=smoothstep(.62,1.62,edge)*(1.-smoothstep(1.86,3.,edge));
  vec3 fill=mix(c*.66,c,smoothstep(.21,.84,vSide));
  vec3 col=mix(c,fill,broad);
  col=mix(col,mix(c,vec3(.99,.97,.86),.52),rim*broad);
  col=mix(col,ink(c),line*broad*.87);
  float opacity=clamp(vPaint.a,0.,1.);
  float coverage=mix(.89,.60+.31*max(line,rim),broad);
  gl_FragColor=vec4(col,coverage*opacity);
}`

// Telegraphs use their own palette, unaffected by the weapon beneath.
// Keep the floor inside the circle transparent even under overlapping casts.
const warning=`
varying vec4 vPaint;
varying float vSide;
void main(){
  vec3 c=paint(vPaint.rgb);
  float a=clamp(vPaint.a,0.,1.);
  float broad=1.-smoothstep(.016,.11,fwidth(vSide));
  float fill=broad*(1.-smoothstep(.29,.56,a));
  vec3 warm=mix(c,vec3(.96,.28,.12),.14);
  gl_FragColor=vec4(mix(warm,warm*.81,fill),a*(.97-.39*fill));
}`
export function ribbonMaterial(hazard){
  return material(hazard?'danger boundary':'cut and wake',stripVertex,hazard?warning:ribbon,true)
}

// A tiny, faceted glint in place of a radial haze. Its bright core and
// coloured bevel stop well inside the quad, even for a boss-size effect.
const glintVertex=`
attribute vec2 energy;
varying float vStyle;
varying vec2 vUv;
varying vec4 vPaint;
void main(){
  vUv=uv*2.-1.;
  vPaint=vec4(instanceColor,energy.x);
  vStyle=energy.y;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const glint=`
varying vec2 vUv;
varying vec4 vPaint;
varying float vStyle;
void main(){
  vec2 q=abs(vUv);
  vec3 c=paint(vPaint.rgb);
  if(vStyle<.5){
    float d=max(q.x,q.y)+2.85*min(q.x,q.y);
    float aa=clamp(fwidth(d),.006,.09);
    float outer=1.-smoothstep(.49-aa,.49+aa,d);
    if(outer<=0.)discard;
    float core=1.-smoothstep(.29-aa,.29+aa,d);
    vec3 col=mix(ink(c),c,core);
    gl_FragColor=vec4(col,outer*(.33+.36*core)*min(1.,vPaint.a));
    return;
  }

  // Contact silhouettes. The primary cut, shorter barbs and chipped core
  // are a single surface, so the centre never becomes a stack of whites.
  bool smash=vStyle==2.;
  bool pierce=vStyle==3.;
  bool fist=vStyle==4.;
  vec2 p=vUv;
  float wing=(p.x<0.?.64:1.);
  float mainCut=q.x/wing+abs(p.y-.045*p.x*p.x)*(smash?5.6:pierce?8.:6.6);
  float crossCut=q.y*(pierce?1.69:fist?1.34:2.08)+abs(p.x-.25*p.y)*11.;
  float distanceToTip=min(mainCut,crossCut);
  vec2 diagonal=abs(vec2(.782*p.x+.624*p.y,.782*p.y-.624*p.x));
  if(smash||fist)distanceToTip=min(distanceToTip,diagonal.x*1.72+diagonal.y*12.);
  float heart=(max(q.x,q.y)+.32*min(q.x,q.y))*(smash?6.6:5.4);
  // Short, chipped spurs counterbalance the long leading edge.
  vec2 spur=vec2(.89*p.x-.455*p.y,.455*p.x+.89*p.y);
  float hook=abs(spur.x+.11)*2.39+abs(spur.y-.044)*13.;
  float field=min(min(distanceToTip,heart),hook);
  float aa=clamp(fwidth(field)*.57,.012,.31);
  float shape=1.-smoothstep(.96-aa,.96+aa,field);
  if(shape<=0.)discard;
  float trim=smoothstep(.73-aa,.8+aa,field);
  float centre=1.-smoothstep(.34-aa,.68+aa,field);
  vec3 accent=mix(c,vec3(.987,.95,.80),.16);
  vec3 col=mix(accent,vec3(1.,.994,.875),.86*centre+.12);
  col=mix(col,ink(c),.94*trim);
  gl_FragColor=vec4(col,shape*vPaint.a);
}`

// The chips keep their volume using a fixed three-tone palette. Fine
// splinters retain a bright centre and bigger fragments get an ink border.
const shardVertex=`
attribute float fxShape;
varying vec2 vUv;
varying vec3 vPaint;
varying float vFace;
varying vec2 vTaper;
flat out float vShape;
void main(){
  vUv=uv;
  vPaint=instanceColor;
  vec3 n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);
  vShape=fxShape;
  vTaper=vec2(position.z,normal.x!=0.?position.y:position.x);
  float key=dot(n,vec3(-.37,.73,.57));
  vFace=.68+.18*step(.015,key)+.14*step(.55,key);
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const shard=`
varying vec2 vUv;
varying vec3 vPaint;
varying float vFace;
varying vec2 vTaper;
flat in float vShape;
void main(){
  vec2 px=max(fwidth(vUv),vec2(.0001));
  vec2 e=min(vUv,1.-vUv)/px;
  float bevel=(1.-smoothstep(.12,.95,min(e.x,e.y)))*
               (1.-smoothstep(.13,.38,max(px.x,px.y)));
  vec3 c=paint(vPaint);
  // One byte per instance chooses a cut. Connected lightning must
  // keep a continuous core, while ice tapers toward the tip only.
  float crossSection=2.*abs(vTaper.y);
  float along=vTaper.x+.5;
  float d=0.;
  float softness=clamp(fwidth(crossSection)*.44,.014,.31);
  if(vShape==1.)d=crossSection+abs(vTaper.x)*1.66;
  if(vShape==2.){
    // Single luminous filament even when the camera sees two cube faces.
    float k=smoothstep(.50,.99,crossSection);
    vec3 rim=mix(vec3(.52,.35,1.),c,.51);
    gl_FragColor=vec4(mix(vec3(.94,.995,1.),rim,.56*k),.99);
    return;
  }
  if(vShape==5.){
    float f=crossSection+abs(along-.32)*1.42;
    float cover=1.-smoothstep(.88-softness,.95+softness,f);
    vec3 ember=mix(c,vec3(1.,.978,.838),.91*(1.-smoothstep(.08,.84,f)));
    gl_FragColor=vec4(ember,cover);
    return;
  }
  if(vShape==3.){
    d=crossSection+max(.0,(along-.27)*1.37);
    c=mix(c*vec3(.46,.78,.93),vec3(.74,.958,.995),step(vTaper.y,-.04)*.78);
  }
  if(vShape==4.){
    float stepY=floor(along*6.)/6.;
    d=abs(vTaper.y*2.+.25*step(.64,along))+.86*stepY;
    c=mix(vec3(.99,.304,.071),vec3(.99,.826,.242),1.-step(.61,d+along*.46));
  }
  float coverage=1.-smoothstep(.99-softness,.99+softness,d);
  gl_FragColor=vec4(mix(c*vFace,ink(c),bevel*.80),.965*coverage);
}`
// A compact analytic halo, an anamorphic spark and a radial shock front.
// Quads follow the event itself. No bright-pass buffer or full-screen blur.
const radiance=`
varying vec2 vUv;
varying vec4 vPaint;
varying float vStyle;
void main(){
  float r2=dot(vUv,vUv);
  if(r2>=1.)discard;
  vec3 hue=paint(vPaint.rgb);
  float falloff=1.-r2;
  float shine;
  if(vStyle>1.5){
    // Broad side lobes between faceted crests, without a solid neon hoop.
    vec2 p=abs(vUv);
    float oct=max(max(p.x,p.y),.707107*(p.x+p.y));
    float edge=abs(.64*oct+.36*sqrt(r2)-.747);
    float broken=smoothstep(.025,.22,abs(p.x-p.y));
    shine=(exp2(-edge*24.)*.58+exp2(-edge*6.)*.21)*(.46+.54*broken);
  }else{
    float bloom=falloff*falloff/(1.+12.*r2);
    if(vStyle>.5){
      vec2 q=abs(vUv);
      float star=exp2(-q.y*66.-q.x*4.)+.85*exp2(-q.x*86.-q.y*4.);
      shine=(.38*bloom+star*falloff);
      hue=mix(hue,vec3(.87,.94,1.),clamp(star*.6,0.,1.));
    }else shine=bloom;
  }
  gl_FragColor=vec4(hue,clamp(shine*vPaint.a,0.,1.));
}`
export function fragmentMaterial(glow){
  if(glow==='radiant'){
    const m=material('storm and nova',glintVertex,radiance)
    m.blending=T.AdditiveBlending
    return m
  }
  return glow?material('glint',glintVertex,glint):material('chip and spark',shardVertex,shard)
}

export function drawCombat(renderer,combat,camera){
  const layers=combat.layers
  let visible=false
  for(let i=0;i<layers.length;i++)if(layers[i].mesh.visible){visible=true;break}
  if(!visible)return
  const clear=renderer.autoClear,stats=renderer.info,reset=stats?.autoReset
  // Never clear depth, even on MSAA canvases. No second terrain draw.
  renderer.autoClear=false
  if(stats)stats.autoReset=false
  try{renderer.render(combat.scene,camera)}
  finally{
    renderer.autoClear=clear
    if(stats)stats.autoReset=reset
  }
}
