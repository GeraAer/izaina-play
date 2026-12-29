// The loadout records a single id. Timers, mitigation and recovery are
// derived from the same 30 Hz input log on the client and at settlement.
export const vests=[
 null,
 {name:'铜驮甲',color:'#ffc66a',condition:'初始持有',desc:'开箱获得 12 护盾，步速提高 20% 持续 4 秒。翻滚冷却延长 0.2 秒。'},
 {name:'剪风翼',color:'#7cffe1',condition:'单局开 3 箱并撤离',desc:'翻滚躲过攻击，落地可再滚一次。每 3 秒触发一次。生命上限减 12。'},
 {name:'霜砧铠',color:'#85d9ff',condition:'击败精英并撤离',desc:'站定 0.6 秒减伤 50%。连续受击降至 40%、30%。4 秒未受击、成功闪避或远航破招可修复。主动修复另获 6 护盾。走动多受 10% 伤害。'},
 {name:'蕨灯衣',color:'#b0f77a',condition:'完成矿车押运并撤离',desc:'每瓶药立刻少回 24 生命，随后 4 秒每秒回 14。连续喝药可叠加。'},
 {name:'烬鳞甲',color:'#ff805a',condition:'击败矿井首领并撤离',desc:'损血后 3 秒内首个挥斩命中增伤 80%，震晕非首领 1 秒。每瓶药少回 12。'},
 {name:'双极袍',color:'#d9a3ff',condition:'打出元素反应并撤离',desc:'换武器后 2 秒内斩击或主矢命中得 10 护盾和 20 能量，冷却 3 秒。刀箭命中少回 3 能量。'},
 {name:'远望镜甲',color:'#d4ec67',condition:'击败铁鸮并撤离',desc:'主矢飞满 5 米后命中，获得 6 护盾，每矢限一次。挥斩伤害降低 20%。'},
 {name:'蚀星冕',color:'#ffdf97',condition:'打通远航首站并撤离',desc:'震荡后 3 秒吸收撞向你的敌弹，每发回 6 生命。震荡伤害降低 35%。'}
]

// A free starter is account inventory, never a repeated victory reward.
export function vestRewards(r){
 const ids=[]
 if(r?.success!==true)return ids
 if(r.opened>=3)ids.push(2)
 if(r.kills?.[1]>0)ids.push(3)
 if(r.dispatch==='ore'||r.dispatch==='rescue')ids.push(4)
 if(!r.voyage&&r.kills?.[2]>0)ids.push(5)
 if(r.flashes&127)ids.push(6)
 if(r.pursuit?.slain===true&&r.pursuit.rank>0)ids.push(7)
 if(r.voyage?.cleared>=1)ids.push(8)
 return ids
}

export function beginVest(s){
 const id=s.expedition.vest
 if(id===undefined||id===0)return
 if(!Number.isInteger(id)||!vests[id])throw Error('防具无效')
 const v=s.vest={id,until:0,ready:0,glow:0}
 if(id===1)s.forge.dashCut-=6
 if(id===2){s.p.max-=12;s.p.hp=s.p.max}
 if(id===3){
   v.still=0
   if(s.expedition.frostGuard===1)v.cracks=0
 }
 if(id===4)v.doses=[]
 if(id===6)v.weapon=s.expedition.weapon
}
function signal(s,element,value,from){
 const {p,tick,vest:v}=s
 v.glow=tick+13
 s.events.push({kind:'element',x:p.x,z:p.z,value,element,fromX:from?.x,fromZ:from?.z,proc:true})
}
function note(s,value){
 s.events.push({kind:'encounter',x:s.p.x,z:s.p.z,value,proc:true})
}
function shield(s,n){
 const old=s.forge.shield
 s.forge.shield=Math.min(36,old+n)
 return s.forge.shield-old
}
export function vestChest(s){
 const n=shield(s,12)
 s.vest.until=s.tick+121
 signal(s,'light',1.65)
 note(s,'铜驮甲 · 疾行 4 秒'+(n?' · 盾 +'+n:''))
}
export function mendFrost(s){
 const v=s.vest
 if(v?.id!==3||!v.cracks)return false
 v.cracks=0;v.ready=0;v.glow=s.tick+13
 shield(s,6)
 return true
}
export function vestDodge(s){
 const {p,vest:v,tick}=s
 if(v.id===3){
   if(mendFrost(s)){
     signal(s,'ice',1.69)
     note(s,'闪避修复 · 霜砧铠')
   }
   return
 }
 if(v.ready>tick||p.dash<=p.roll)return
 // Keep the tuck intact, even when the roll button is held.
 p.dash=p.roll
 v.ready=tick+90
 signal(s,'wind',2.45)
 note(s,'剪风翼 · 落地可再滚')
}
export function vestWound(s){
 if(s.vest.until<=s.tick)note(s,'烬鳞甲 · 挥斩反击')
 s.vest.until=s.tick+91
 signal(s,'fire',1.4)
}
export function vestDose(s,n){
 if(s.vest.id===5)return n-12
 if(s.vest.id!==4)return n
 s.vest.doses.push(s.tick+120)
 signal(s,'venom',1.5)
 note(s,'蕨灯衣 · 每秒回 14')
 return n-24
}

export function moveVest(s){
 const {p,vest:v,tick}=s
 switch(v.id){
 case 1:if(tick<v.until)p.pace*=1.2;break
 case 3:
   // The forge's stationary volley clock resets on a shot. A planted
   // cuirass stays braced until the left stick moves or a roll begins.
   if(v.cracks>0&&tick>=v.ready){
     v.cracks=0;v.ready=0
     if(v.still>=18)signal(s,'ice',1.5)
   }
   if(p.walk||p.roll)v.still=0
   else if(v.still<18&&++v.still===18)signal(s,'ice',1.45)
   break
 case 4:
   for(let i=v.doses.length-1;i>=0;i--){
     const left=v.doses[i]-tick
     if(left<=0)v.doses.splice(i,1)
     if(left>=0&&left%30===0&&p.hp>0&&p.hp<p.max){
       p.hp=Math.min(p.max,p.hp+14)
       signal(s,'venom',1.18)
     }
   }
   break
 case 6:
   if(v.weapon!==p.weapon){
     v.weapon=p.weapon
     v.changed=tick
     v.until=tick+61
   }
   break
 }
}
export function vestIncoming(s,n){
 const v=s.vest
 const cost=v.still>=18?5+(v.cracks||0):s.p.walk?(v.cracks===undefined?11.5:11):10
 if(n>0&&v.cracks!==undefined){
   v.ready=s.tick+120
   if(v.still>=18&&v.cracks<2){
     v.cracks++
     if(v.cracks===2)signal(s,'ice',1.05)
   }
 }
 if(v.cracks===undefined)return n*(v.still>=18?.5:s.p.walk?1.15:1)
 return n*cost/10
}
// Damage passes through normal armour, boss thresholds and credit. Spend a
// charge only after the target actually took damage, including lethal hits.
export function vestStrike(s,strike,source){
 const {vest:v,tick}=s
 if(source==='slash'){
   if(v.id===5&&v.until>tick){strike.damage*=1.8;strike.empowered=true}
   if(v.id===7)strike.damage*=.8
 }
 if(v.id===6&&source!=='burst')strike.energy=Math.max(0,strike.energy-3)
}
export function vestContact(s,e,source,b){
 const {vest:v,tick,p}=s
 if(source==='burst'||b?.side||!p.hp)return
 if(v.id===5&&source==='slash'&&v.until>tick){
   v.until=0
   if(e.hp>0&&e.tag!=='boss'){e.wind=0;e.stun=Math.max(30,e.stun||0)}
   signal(s,'fire',2.12,e)
 }else if(v.id===6&&v.until>tick&&v.ready<=tick&&(!b||b.sent>=v.changed)){
   v.until=0;v.ready=tick+90
   const n=shield(s,10),charge=Math.min(20,100-p.charge)
   p.charge+=charge
   signal(s,'storm',1.83,e)
   note(s,'双极袍 · 盾 +'+n+' · 能量 +'+charge)
 }else if(v.id===7&&source==='bolt'&&b?.travel>=5&&!b.scoped){
   b.scoped=true
   if(shield(s,6))signal(s,'wind',1.24,e)
 }
}
export function vestBurst(s,damage){
 s.vest.until=s.tick+90
 signal(s,'void',2.85)
 note(s,'蚀星冕 · 吸收敌弹 3 秒')
 return damage*.65
}
export function vestCatch(s,b){
 const {p}=s
 p.hp=Math.min(p.max,p.hp+6)
 signal(s,'light',1.36,b)
}
export function vestLit(s){
 const v=s.vest
 return !!v&&(v.glow>s.tick||v.still>=18||v.until>s.tick&&v.ready<=s.tick||!!v.doses?.length)
}
export function vestHint(s){
 const v=s.vest
 if(!v)return ''
 const t=s.tick,left=v.until-t,seconds=n=>Math.ceil(n/30)+'秒'
 switch(v.id){
 case 1:return left>0?'疾行 '+seconds(Math.min(120,left)):'开箱加盾'
 case 2:return v.ready>t?'剪风 '+seconds(v.ready-t):'闪避连滚'
 case 3:return v.still>=18?v.cracks?'减伤 '+(50-v.cracks*10)+'% · '+seconds(Math.max(0,v.ready-t)):'减伤 50%':s.p.walk?v.cracks===undefined?'承伤 +15%':'承伤 +10%':'站定架甲'
 case 4:return v.doses.length?'续命 '+seconds(v.doses.at(-1)-t):'饮药缓回'
 case 5:return left>0?'反击 '+seconds(Math.min(90,left)):'损血蓄斩'
 case 6:return v.ready>t?'双极 '+seconds(v.ready-t):left>0?'命中加盾':'换武器蓄盾'
 case 7:return '远射加盾'
 case 8:return left>0?'吸弹 '+seconds(left):'震荡吸弹'
 }
}
