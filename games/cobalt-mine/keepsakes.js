// Upper trophies occupy their own slot. A victory is only permanent when
// we get the whole expedition and its input recording through an exit.
import {distance} from './map.js'
export const keepsakes=[
 null,
 ['十号灯','第三斩命中获得 5 护盾，最多 36。','米索斯的名牌刻着一个十。划痕下面，还刻过另一个人的名字。','#ffce7a','sword'],
 ['返青阀','饮药时冻结 6 米内所有普通敌人和精英 1.5 秒。','一枚阀门撑住了整条水道。泵站的名单被水泡白，只剩九个手印。','#88e7a4','heal'],
 ['余烬铆钉','翻滚后在起点留下火印，0.6 秒后对 3 米内的敌人造成 30 伤害。','炉温还在上升。铁砂用弟弟留下的铆钉，把断掉的桥重新接了起来。','#ff9a5e','ore4'],
 ['折光棱镜','每第四次手弩射击向四面发出 8 支晶矢，每支造成 19 伤害。','别数身后的脚步。小满说，走过悬桥的人都会在镜子里多出一个影子。','#d6acff','ore3'],
 ['炉心王印','满能量震荡额外处决 8 米内生命低于 30% 的非首领敌人。','你推开天炉的门。王座上没有人，只有一盏照着归路的矿灯。','#ff836e','ore6']
]
export function remember(s,e){
 if(e.tag==='boss')s.crowns=(s.crowns||0)|(1<<(s.floor-1))
 if(e.variant)s.sightings=(s.sightings||0)|(1<<(e.variant-1))
}
export function evoke(s,event,hit,shot){
 const {p,forge:f,expedition:x}=s
 if(!x?.seal)return
 switch(x.seal){
 case 1:
   if(event==='finisher')f.shield=Math.min(36,f.shield+5)
   return
 case 2:
   if(event==='heal')for(const e of s.foes){
     if(e.tag!=='boss'&&e.hp>0&&distance(e,p)<6){
       e.stun=Math.max(e.stun,45);e.coldUntil=Math.max(e.coldUntil||0,s.tick+45)
     }
   }
   return
 case 3:
   if(event==='dash')s.m.brand={x:p.x,z:p.z,r:3,at:s.tick+18,delay:18,kind:'brand'}
   if(event==='tick'&&s.m.brand?.at<=s.tick){
     const at=s.m.brand;s.m.brand=null
     if(at.at!==s.tick)return
     s.events.push({kind:'slam',x:at.x,z:at.z,value:3,proc:true})
     for(const e of s.foes)if(e.hp>0&&distance(e,at)<3)hit(s,e,30,'brand',true)
   }
   return
 case 4:
   if(event==='bolt'){
     f.prism=(f.prism||0)+1
     if(f.prism%4===0)for(let i=0;i<8;i++)shot(s,p,p.angle+i*Math.PI/4,true,19,true,true).machine=true
   }
   return
 case 5:
   if(event==='burst')for(const e of s.foes){
     if(e.hp>0&&e.hp<.3*e.max&&e.tag!=='boss'&&distance(e,p)<8)hit(s,e,e.hp,'judgment',true)
   }
 }
}
