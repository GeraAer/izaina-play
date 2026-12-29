import {distance,walkable} from './map.js'
import {inflict} from './forge-combat.js'
import {weapons} from './weapons.js'

const {sin,cos,atan2,hypot,abs,PI}=Math
const aim=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const at=(p,a,d)=>({x:p.x+sin(a)*d,z:p.z+cos(a)*d})
const active=(s,q)=>q&&q.id===s.p.weapon&&q.floor===s.floor&&q.wave===s.spar?.wave

// The field is presentation only. The circuit, sight and canopy all share
// the 30 Hz combat clock with the server and the local recording.
export function raidWeaponField(s){
 const id=s.p.weapon,v=s.weaponState,q=active(s,v?.raider)?v.raider:null
 switch(id){
  case 45:return q?.returning?.length?'回收 '+q.returning.length:'铆钉 '+(q?.pins.length||0)+'/3'
  case 46:return q?.focus?'合翎 · 余'+(3-q.fired)+'轮':'分叉 · 4.5 米'
  case 47:return q?.dome?'拦箭 '+q.caught+'/'+q.capacity:'蓄孢 '+(q?.spores||0)+'/3'
  default:return ''
 }
}

// Use the same hit path, body-width visibility test and effect events as
// the other weapons. No simulation state is shared across raids.
export function raidWeapons({fx,announce,bolt,clearPath,pin}){
 function check(s){
   const v=s.weaponState,q=v.raider
   if(!q||active(s,q))return
   v.zones=v.zones.filter(z=>!z.raidMarker)
   // Discipline turrets have an independent lifetime and kill credit.
   for(const b of s.shots)if(b.friendly&&b.weapon===q.id&&!b.machine)b.defused=true
   delete v.raider
 }
 function gear(s,w){
   check(s)
   return s.weaponState.raider??={id:w.id,floor:s.floor,wave:s.spar?.wave,pins:[],returning:[],spores:0}
 }
 // Markers are ordinary HUD ground rings. Only this module resolves their
 // collisions, including cancellation and early detonation.
 function mark(s,q,o,r,time,type){
   const z={x:o.x,z:o.z,r,id:q.id,type,raidMarker:true,at:s.tick+time,period:time}
   s.weaponState.zones.push(z)
   return z
 }
 function erase(s,z){
   const a=s.weaponState.zones,i=a.indexOf(z)
   if(i>=0)a.splice(i,1)
 }
 function ray(s,o,a,max){
   let d=0
   const n=Math.ceil(max/.14)
   for(let i=1;i<=n;i++){
     const b=at(o,a,max*i/n)
     if(!walkable(s.m,b.x,b.z))break
     d=max*i/n
   }
   return at(o,a,d)
 }
 function target(s,o,a,range,tolerance,exclude){
   let best,cost=Infinity
   for(const e of s.foes){
     if(e.hp<=0||e.ward||e===exclude)continue
     const d=distance(o,e)
     if(d>range)continue
     const offset=aim(o,e)-a
     if(cos(offset)<cos(tolerance))continue
     const weight=d+abs(sin(offset))*range*.61
     if(weight<cost&&clearPath(s,o,e)){cost=weight;best=e}
   }
   return best
 }
 function impact(s,hit,q,o,e,damage){
   hit(s,e,damage,'element',true,aim(o,e),{weapon:q.id})
 }

 // Rivets are anchored to the ground, including the site of a killing
 // blow. Each follows the player on return and stops at the first wall.
 function plant(s,w,q,o){
   if(q.pins.length===3)erase(s,q.pins.shift())
   const z=mark(s,q,o,.59,150,'rivet')
   q.pins.push(z)
   fx(s,z,.88,w,null,'steel')
   announce(s,q.pins.length===3?'三钉就绪 · 换位收铆':'铆钉 '+q.pins.length+'/3')
 }
 function recall(s,w,q,hit){
   const {p}=s
   while(q.pins.length&&q.pins[0].at<=s.tick)erase(s,q.pins.shift())
   if(!q.pins.length){
     const o=target(s,p,p.angle,5.6,.24)||ray(s,p,p.angle,5.6)
     if(distance(p,o)<.25)return 0
     fx(s,o,1.48,w,p)
     plant(s,w,q,o)
     for(const e of s.foes)if(e.hp>0&&!e.ward&&distance(o,e)<1.53&&clearPath(s,o,e)){
       pin(e,12);impact(s,hit,q,p,e,29)
     }
     return 18
   }
   for(const z of q.pins){
     erase(s,z)
     q.returning.push({x:z.x,z:z.z,seen:[],born:s.tick})
   }
   announce(s,'收铆 · '+q.pins.length+' 枚追身')
   q.pins.length=0
   return 72
 }
 function retract(s,w,q,hit){
   const {p,tick:t}=s
   while(q.pins.length&&q.pins[0].at<=t)erase(s,q.pins.shift())
   if(t%16===0)for(const z of q.pins)fx(s,z,.39,w)
   for(let i=q.returning.length-1;i>=0;i--){
     const b=q.returning[i],d=distance(b,p),a=aim(b,p),h=Math.min(d,.81)
     const next=at(b,a,h)
     if(t-b.born>=50||!clearPath(s,b,next)){
       q.returning.splice(i,1);fx(s,b,.65,w,null,'steel')
       continue
     }
     const x=sin(a),z=cos(a)
     for(const e of s.foes){
       if(e.hp<=0||e.ward||b.seen.includes(e.id))continue
       const dx=e.x-b.x,dz=e.z-b.z,u=Math.max(0,Math.min(h,x*dx+z*dz))
       if(hypot(dx-u*x,dz-u*z)>(e.tag==='boss'?1.44:.97)||!clearPath(s,b,e))continue
       b.seen.push(e.id)
       pin(e,17);impact(s,hit,q,b,e,41);fx(s,e,.88,w,b)
     }
     fx(s,next,.58,w,b)
     b.x=next.x;b.z=next.z
     if(d<=h){
       q.returning.splice(i,1)
       const shield=s.forge.shield
       s.forge.shield=Math.min(36,shield+4)
       if(shield<s.forge.shield)announce(s,'收铆 · 护盾 +'+(s.forge.shield-shield))
     }
   }
 }

 // A close hit spends the whole bolt. In open air the intact bolt forks
 // once, selecting different prey ahead of the split. No recursive forks.
 function flap(s,w,b,shot){
   b.defused=true
   fx(s,b,.81,w)
   let previous
   for(const sign of [-1,1]){
     const a=b.a+sign*.25
     const victim=target(s,b,a,10.5,.65,previous)
     const child=bolt(s,w,shot,victim?aim(b,victim):a,b.damage*.73,0,true,b)
     if(b.cadence)child.cadence=b.cadence
     child.life=17
     if(victim)previous=victim
   }
 }
 function sight(s,w,q){
   const p=s.p,o=target(s,p,p.angle,10,.345)||ray(s,p,p.angle,7.68)
   if(distance(p,o)<.27)return 0
   // A perfect roll can refresh the skill before the third volley.
   if(q.focus)erase(s,q.focus)
   q.focus=mark(s,q,o,.914,25,'crossfire')
   q.fired=0;q.next=s.tick
   announce(s,'合翎 · 横移改变交叉角度')
   fx(s,o,1.15,w,p)
   return 91
 }
 function volley(s,w,q,shot){
   const {p,tick:t}=s
   // Capture the length: arrows appended below are not swept this frame.
   for(let i=0,n=s.shots.length;i<n;i++){
     const b=s.shots[i]
     if(b.weapon===46&&b.forkAt===t&&!b.defused)flap(s,w,b,shot)
   }
   const o=q.focus
   if(!o||t<q.next)return
   q.next=t+12;q.fired++
   const a=aim(p,o)
   if(distance(p,o)<14.8&&clearPath(s,p,o)){
     for(const sign of [-1,1]){
       // A shoulder folds in when it would extend through solid cover.
       let muzzle=p
       for(const span of [2.38,1.19,.47]){
         const u=at(p,a+sign*PI/2,span)
         if(clearPath(s,p,u)&&clearPath(s,u,o)){muzzle=u;break}
       }
       bolt(s,w,shot,aim(muzzle,o),19,3,true,muzzle)
       fx(s,muzzle,.79,w,p)
     }
     fx(s,o,1.24,w)
   }else announce(s,'合翎受阻 · 回到交点视野内')
   if(q.fired===3){erase(s,o);q.focus=null}
 }

 // Fermentation rewards repeated hits rather than passive poison ticks.
 // Once the cap opens, new hits start filling the next vial.
 function canopy(s,w,q){
   const n=q.spores
   if(q.dome)erase(s,q.dome)
   q.capacity=2+n;q.caught=0;q.spores=0
   q.dome=mark(s,q,s.p,2.85+n*.35,90,'mushroom')
   fx(s,q.dome,q.dome.r,w)
   announce(s,'菌伞展开 · 可拦 '+q.capacity+' 箭')
   return 126
 }
 function spores(s,w,q,hit){
   const o=q.dome
   if(!o)return
   if(s.tick<o.at){
     for(const b of s.shots){
       if(b.friendly||b.defused)continue
       const next={x:b.x+b.vx,z:b.z+b.vz}
       const point=distance(o,b)<o.r?b:distance(o,next)<o.r?next:null
       if(!point||!clearPath(s,o,point))continue
       b.defused=true;q.caught++
       fx(s,point,1.065,w,o)
       announce(s,'菌伞拦箭 '+q.caught+'/'+q.capacity)
       if(q.caught===q.capacity)break
     }
     if(q.caught<q.capacity){
       if((o.at-s.tick)%15===0)fx(s,o,.587,w)
       return
     }
   }
   const radius=o.r+.61
   fx(s,o,radius,w)
   announce(s,'孢子破裂 · 吞箭 '+q.caught)
   for(const e of s.foes)if(e.hp>0&&!e.ward&&distance(o,e)<radius&&clearPath(s,o,e)){
     impact(s,hit,q,o,e,47+10*(q.capacity-2)+13*q.caught)
     if(e.hp>0)inflict(s,e,'poison',13,3)
   }
   erase(s,o);q.dome=null
 }

 function contact(s,w,e,source,pre){
   const q=gear(s,w)
   if(w.id===45&&source==='slash'&&q.placed!==s.tick){
     q.placed=s.tick
     plant(s,w,q,e)
   }else if(w.id===47&&source==='bolt'&&pre.poison&&q.spores<3&&!(q.ripe>s.tick)){
     q.ripe=s.tick+8
     q.spores++
     fx(s,s.p,.66,w,e)
     announce(s,q.spores===3?'孢子蓄满 · 开伞可拦五箭':'蓄孢 '+q.spores+'/3')
   }
 }
 function primary(s,w,shot,lead,amount){
   gear(s,w)
   if(w.id===46)lead.forkAt=s.tick+7
   else{
     lead.life=20
     for(const sign of [-1,1]){
       const b=bolt(s,w,shot,s.p.angle+sign*.167,amount*.61,0,true)
       b.life=13
     }
   }
 }
 function skill(s,w,hit){
   const q=gear(s,w)
   if(w.id===45)return recall(s,w,q,hit)
   if(w.id===46)return sight(s,w,q)
   return canopy(s,w,q)
 }
 function tick(s,hit,shot){
   check(s)
   const q=s.weaponState.raider
   if(!q)return
   const w=weapons[q.id]
   if(q.id===45)retract(s,w,q,hit)
   else if(q.id===46)volley(s,w,q,shot)
   else spores(s,w,q,hit)
 }
 return {check,primary,contact,skill,tick}
}
