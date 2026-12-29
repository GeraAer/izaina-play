// Orthographic forward shading for the mine's two directional lights,
// hemisphere, carried lamp and optional prologue light. The fixed light response on a planar
// face is affine in albedo, including the metal contribution to Schlick F0.
// Keep the GGX/Smith equations and the original per-pixel point attenuation.
const ggx=`
vec2 mineGGX(vec3 N,vec3 L){
 vec3 H=normalize(L+vec3(0.,0.,1.));
 float nl=saturate(dot(N,L)),nv=saturate(N.z),nh=saturate(dot(N,H)),vh=saturate(H.z);
 float a2=pow2(pow2(roughness));
 float gv=nl*sqrt(a2+(1.-a2)*nv*nv);
 float gl=nv*sqrt(a2+(1.-a2)*nl*nl);
 float V=.5/max(gv+gl,EPSILON);
 float D=RECIPROCAL_PI*a2/pow2(nh*nh*(a2-1.)+1.);
 float f=exp2((-5.55473*vh-6.98316)*vh);
 return nl*vec2(RECIPROCAL_PI*(1.-metalness)+V*D*(1.-f)*metalness,
                V*D*(.04*(1.-metalness)*(1.-f)+f));
}`
const matchRig='defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS == 2 && NUM_HEMI_LIGHTS == 1 && (NUM_POINT_LIGHTS == 1 || NUM_POINT_LIGHTS == 2) && NUM_DIR_LIGHT_SHADOWS == 1'
const varyings=`
 vec3 mineNormal;
 vec2 sunlight;
 vec3 fillK;
 vec3 fillB;`
function vary(direction){
 return varyings.trim().split('\n').map(v=>'flat '+direction+' '+v).join('\n')
}
const vertex=`
 #if ${matchRig}
 struct DirectionalLight{vec3 direction;vec3 color;};
 uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
 struct HemisphereLight{vec3 direction;vec3 skyColor;vec3 groundColor;};
 uniform HemisphereLight hemisphereLights[NUM_HEMI_LIGHTS];
 uniform float roughness;
 uniform float metalness;
 ${vary('out')}
 ${ggx}
 #endif`
const init=`
 #if ${matchRig}
 mineNormal=vNormal;
 sunlight=mineGGX(vNormal,directionalLights[0].direction);
 vec2 bounce=mineGGX(vNormal,directionalLights[1].direction);
 vec3 sky=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,
              .5*dot(vNormal,hemisphereLights[0].direction)+.5);
 fillK=bounce.x*directionalLights[1].color+sky*(RECIPROCAL_PI*(1.-metalness));
 fillB=bounce.y*directionalLights[1].color;
 #endif`
const fragment=`
 #if ${matchRig}
 ${vary('in')}
 ${ggx}
 vec3 minePoint(PointLight p,vec3 albedo,vec3 toLight){
    float d2=dot(toLight,toLight);
    if(d2>=p.distance*p.distance||dot(mineNormal,toLight)<=0.||all(equal(p.color,vec3(0.))))return vec3(0.);
    vec2 response=mineGGX(mineNormal,normalize(toLight));
    return (response.x*albedo+response.y)*p.color*getDistanceAttenuation(sqrt(d2),p.distance,p.decay);
 }
 #endif`
const forward=`
 #if ${matchRig}
 vec3 baseColor=diffuseColor.rgb;
 vec3 lit=fillK*baseColor+fillB;
 if(sunlight.x>0.){
   DirectionalLightShadow sun=directionalLightShadows[0];
   float visible=getShadow(directionalShadowMap[0],sun.shadowMapSize,sun.shadowIntensity,
                           sun.shadowBias,sun.shadowRadius,vDirectionalShadowCoord[0]);
   lit+=(sunlight.x*baseColor+sunlight.y)*directionalLights[0].color*visible;
 }
 lit+=minePoint(pointLights[0],baseColor,pointLights[0].position+vViewPosition);
 #if NUM_POINT_LIGHTS > 1
 lit+=minePoint(pointLights[1],baseColor,pointLights[1].position+vViewPosition);
 #endif
 reflectedLight.directDiffuse=lit;
 #else
 #include <lights_physical_fragment>
 #include <lights_fragment_begin>
 #include <lights_fragment_maps>
 #include <lights_fragment_end>
 #endif`
export function faceLighting(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+vertex)
   .replace('#include <normal_vertex>','#include <normal_vertex>\n'+init)
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+fragment)
   .replace(/#include <lights_physical_fragment>[\s\S]*?#include <lights_fragment_end>/,forward)
}
