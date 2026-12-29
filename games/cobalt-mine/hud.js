import {legacyWeaponField} from './legacy-weapons.js'
import {drawPrologueHud} from './prologue-hud.js'
import {cadenceCue,cadenceGuide,cadenceBadge} from './ui/cadence.js'
import {cadences} from './cadence.js'
import {soulHint,soulColor,revenantTarget} from './revenant.js'
import {kilnHint} from './kiln.js'
import {skyrailHint} from './skyrail.js'
import {racerHint,racerTarget,racers} from './racer.js'
import {showLesson} from './ui/instinct.js'
import {cutOverlay} from './ui/duels.js'
import {branchWeaponField} from './branch-weapons.js'
import {raidWeaponField} from './raid-weapons.js'
import {oathStatus} from './oaths.js'
import {lossBar,bearingGuide,sweepGuide} from './ui/contact.js'
import {ports as islands,lightIds,seaHere,tideName} from './tide.js'
import {whaleHint} from './leviathan.js'
import {chapters,enemiesAtSea,atSea,portAt,benefits} from './voyage.js'
import {starHint} from './starboss.js'
import {vests,vestHint} from './vest.js'
import {twinHint,twinNames,guardedSide} from './twins.js'
import {catalysts,catalystHint} from './catalysts.js'
import {collectorHint} from './collector.js'
import {lockHint} from './locks.js'
import {disciplineBit,disciplineMeter,disciplines} from './discipline.js'
import {trialHint} from './forge-trials.js'
import {nightHint} from './nightshift.js'
import {drawSkyrailHud} from './skyrail-view.js'
import {caravanHint,escorting} from './caravan.js'
import {crownHint} from './dispatch.js'
import {workshopHint} from './workshops.js'
import {reactions} from './reactions.js'
import {beacon,climbHere} from './wayfinding.js'
import {landmarkName} from './landmarks.js'
import {weapons,kinds,ripostes} from './weapons.js'
import {distance,roomAt,modes,walkable} from './map.js'
import {nearestChest,guide,lootNames,colors,CHANNEL,HZ,value,enemies} from './sim.js'
import {pixel} from './ui/pixels.js'
import {atlas} from './ui/atlas.js'
import {encounterHint} from './encounters.js'
import {aimGuide} from './sight.js'
import {species} from './bestiary.js'
import {wardens,poolGuard} from './wardens.js'
import {forms,wardenThresholds} from './warden-fight.js'
import {forgeHud,ailmentHud,styles} from './forge.js'
import {floorCleared,floorHint,FLOORS} from './floors.js'
import {relicHud,relicReady} from './relics.js'

export const clock=n=>[Math.floor(n/60),Math.floor(n%60)].map(x=>String(x).padStart(2,0)).join(':')
const cream='#fff3d9',aqua='#74f5ef',gold='#ffce7b',dust='#b6cad7',red='#ff745f'
const panel='#081828eb',edge='#567184',ink='#04101c'
const clamp=x=>Math.max(0,Math.min(1,x))
const story={gate:'撤离门已点亮',break:'离开蓝门 · 撤离中断',boss:'首领已倒下 · 全门开启',heal:'使用急救药剂',revive:'救援成功 · 重新出发'}
const padColors={A:'#9cf1ad',B:'#ff9184',Y:'#ffdb6d'}
const skills=[
  ['sword','左键','RT','挥斩'],['bow','右键','LT','弩矢'],['roll','空格','B','翻滚'],
  ['heal','Q','Y','药剂'],['burst','E','LB','震荡'],['chest','F','A','搜箱']
]

function firstGuard(s){
 return s.novice&&s.expedition?.twins===1&&!s.nav&&!s.spar&&!s.tide&&!s.voyage&&!s.collector?.active&&s.floor<=2&&
   !s.m.twins?.ids.length&&!s.kills.some(Boolean)&&!s.channel&&s.tick<1800
}
// One instruction at a time. Local interactions, rescue and extraction always
// take priority. Stop explaining controls once the opening encounter is over.
export function fieldHint(s,pad,g,on,chest){
 const p=s.p
 if(escorting(s)||s.tide||s.voyage||!p.hp||s.channel||p.atGate||s.players?.some(m=>!m.hp)||chest||encounterHint(s))return
 const t=s.tick/HZ,mode=modes[s.mode]
 if(p.hp/p.max<=.35&&p.med&&!p.heal)return {text:'生命偏低 · 按 '+(pad?'Y':'Q')+' 喝药',color:'#ffac90',icon:'heal'}
 const danger=s.foes.some(e=>e.hp>0&&distance(p,e)<6.5)
 if(p.charge===100&&danger&&!p.roll)return {text:'能量已满 · 按 '+(pad?'LB':'E')+' 震荡',color:aqua,icon:'burst'}
 if(s.collector?.active||danger&&s.foes.some(e=>e.intercept?.left&&e.hp>0))return
 if(s.novice&&s.floor===1&&s.kills[0]<2&&s.opened)return {text:pad?'按住 RT 自动锁敌':'按住 J 自动锁敌连击',color:cream,icon:'sword'}
 if(t<12&&!s.kills[0]&&!s.opened&&!on)
  return {text:pad?'按住 RT 连斩 · B 翻滚':'按住左键连斩 · 空格翻滚',color:cream,icon:'sword'}
 if(s.nav&&beacon(s)){
   if(on&&mode.seconds-t<40)return {text:pad?'按住 X 再按 LS 回蓝门':'H 指向蓝门 · 按住 V 撤离',color:aqua}
   return
 }
 if(on){
  if(danger&&mode.seconds-t>30)return {point:g.point,color:aqua,text:''}
  if(s.silverGoal&&value(s)<s.silverGoal&&mode.seconds-t>30)return
  return {point:g.point,color:aqua,text:t<mode.first+10||mode.seconds-t<=30||!s.nav&&s.novice?(pad?'按住 X 跟随 · 进门守 3 秒':s.armory?'按住 V 回蓝门 · 守 3 秒':'跟随蓝箭头 · 进门守 3 秒'):''}
 }
 if(!danger&&!s.opened){
  const here=roomAt(s.m,p)
  let target
  for(const box of s.m.chests){
   if(box.room!==here?.id||box.open||box.royal&&!floorCleared(s))continue
   if(!target||distance(p,box)<distance(p,target))target=box
  }
  if(target)return {point:target,text:'靠近宝箱 · 按 '+(pad?'A':'F')+' 搜箱',color:gold,icon:'chest'}
 }
}

export function display(canvas){
 const c=canvas.getContext('2d')
 let numbers=[],notices=[],flash=0,touchscreen=false
 let w,h,cx,cy,zoom,pad,margin,small,shallow,tv
 function box(x,y,width,height,color){
   c.fillStyle=color;c.fillRect(x,y,width,height)
 }
 function line(x,y,x2,y2,color,width=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2)
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function plate(x,y,width,height,color,border=edge,cut=5){
   const right=x+width,bottom=y+height
   c.beginPath()
   c.moveTo(x+cut,y);c.lineTo(right-cut,y);c.lineTo(right,y+cut)
   c.lineTo(right,bottom-cut);c.lineTo(right-cut,bottom);c.lineTo(x+cut,bottom)
   c.lineTo(x,bottom-cut);c.lineTo(x,y+cut);c.closePath()
   c.fillStyle=color;c.fill()
   c.strokeStyle=border;c.lineWidth=1;c.stroke()
 }
 function diamond(x,y,r,color){
   c.fillStyle=color
   c.beginPath()
   c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath()
   c.fill()
 }
 function label(s,x,y,color=cream,px=14,align='left',outline=false){
   c.textAlign=align
   c.font='700 '+px+'px "Mine Type","Mine Pixel","Mine Sans","Microsoft YaHei UI",sans-serif'
   if(outline){
     c.lineWidth=3;c.strokeStyle='#050d1de6';c.strokeText(s,x,y)
   }
   c.fillStyle=color;c.fillText(s,x,y)
 }
 function meter(x,y,width,height,q,color,n=1){
   q=clamp(q)
   box(x-1,y-1,width+2,height+2,'#040917')
   box(x,y,width,height,'#304050')
   if(q){
     box(x,y,width*q,height,color)
     box(x,y,width*q,height>7?2:1,'#ffffff55')
     box(x,y+height-1,width*q,1,'#0003')
   }
   for(let i=1;i<n;i++)box(Math.floor(x+width*i/n),y,1,height,'#091729a6')
 }
 function keycap(key,x,y,width,active=false){
   const color=padColors[key]|| (active?cream:'#dceaf5')
   plate(x-width/2,y-10,width,20,active?'#21545c':'#142b3e',active?aqua:'#607e91',3)
   label(key,x,y,color,12,'center')
 }
 const pins=[]
 const drawMap=atlas(c,{label,plate,line,diamond,box,pins})
 function pick(s,x,y){
   let best,d=19
   for(const pin of pins)if(pin.m===s.m){
     const delta=Math.hypot(pin.x-x/zoom,pin.y-y/zoom)
     if(delta<d){best=pin;d=delta}
   }
   return best
 }
 function events(arr){
   for(const e of arr){
     const v=e.value
     if(e.kind==='hit'||e.kind==='ouch'){
       let lane=0
       if(e.contact&&!e.remote)for(const n of numbers)if(n.id===e.id&&n.contact&&n.life>.39)lane=(n.lane+1)%3
       if(numbers.length>=42)numbers.shift()
       numbers.push({...e,life:.72,lane})
     }
     if(e.kind==='ouch'&&!e.remote)flash=1
     if(e.kind==='encounter')notices.unshift({text:v,color:gold,life:4.1})
     if(e.kind==='loot')notices.unshift({text:lootNames[v[0]]+' × '+v[1],color:colors[v[0]],life:2.85,icon:'ore'+v[0]})
     if(story[e.kind]&&!(e.kind==='heal'&&e.remote))notices.unshift({text:story[e.kind],color:e.kind==='break'?red:aqua,life:3.4})
     if(e.kind==='boss')notices.unshift({text:lootNames[5]+' × 1',color:colors[5],life:3.4,icon:'ore5'})
   }
 }
 function stats(s,stage,showFPS,fps,cue){
   const p=s.p,x=margin,y=margin,width=small?177:257
   const button=touchscreen?'换武':pad?'RS':'R'
   const low=p.hp/p.max<=.3
   plate(x,y,width,shallow?72:104,panel,low?red:edge,7)
   box(x+9,y-1,35,2,low?red:gold)
   label('T'+s.tier,x+13,y+19,gold,15)
   line(x+38,y+11,x+38,y+27,'#637889')
   label(s.tide?islands[seaHere(s)]?.[0]||'沉城栈桥':s.voyage?chapters[s.floor-1]:s.floor?s.floor+'F '+FLOORS[s.floor-1].name:roomAt(s.m,p)?.title||'运矿栈桥',x+48,y+19,cream,small||s.floor?13:15)
   if(s.threat)label('Lv.'+s.threat.level,x+(small?164:154),y+20,aqua,12,'right')
   if(!small){
     pixel(c,'heart',x+width-88,y+20,17)
     label(p.hp+' / '+p.max,x+width-12,y+20,low?red:'#fff6ef',14,'right')
   }
   if(shallow&&cue)cadenceBadge(cue,x+2,y+18,width-4,button,label,plate,meter)
   meter(x+12,y+37,width-24,13,p.hp/p.max,low?'#fc463b':'#e85248',small?1:5)
   const recent=lossBar(s)
   if(recent>0)box(x+12+(width-24)*p.hp/p.max,y+38,(width-24)*recent/p.max,11,'#ffdaa6')
   if(small)label(p.hp+' / '+p.max,x+width/2,y+44,'white',12,'center',true)
   meter(x+12,y+56,width-24,7,p.charge/100,p.charge===100?'#bcffff':'#33cddd',10)
   if(!shallow){
     const y0=y+84
     const counts=[value(s),s.opened,s.kills.reduce((a,b)=>a+b,0)]
     for(const [i,sprite] of ['coin','chest','skull'].entries()){
       const x0=x+(small?[17,82,134]:[20,124,196])[i]
       pixel(c,sprite,x0,y0+1,18)
       label(counts[i],x0+15,y0,i?cream:gold,small?12:15)
       if(!i&&!small)label('银币',x0+20+c.measureText(counts[i]).width,y0,dust,12)
     }
   }
   let bottom=y+(shallow?72:104)
   if(s.forge&&!shallow&&!firstGuard(s)){
     const style=styles[s.expedition.style]
     plate(x,bottom+5,width,31,panel,style.color)
     pixel(c,style.icon,x+18,bottom+20,20)
     const specHint=forgeHud(s)
     if(!small)label((specHint.length<11?'流派 · ':'')+style.name,x+34,bottom+20,style.color,13)
     label(specHint,x+width-9,bottom+20,cream,small?11:12,'right')
     bottom+=36
   }
   if(s.armory&&!shallow){
     const arm=weapons[p.weapon],tone='#'+arm.color.toString(16).padStart(6,'0')
     plate(x,bottom+5,width,31,panel,tone)
     label(arm.name,x+10,bottom+20,tone,small?11:14)
     const v=s.weaponState
     const echo=s.oathState&&oathStatus(s)
     const field=arm.id>=52?legacyWeaponField(s):arm.id>=48?branchWeaponField(s):arm.id>=45?raidWeaponField(s):echo?echo.ready?'觉醒待撤离':echo.unlocked?echo.name+' ×'+echo.uses:echo.name+' '+echo.value+'/'+echo.target:arm.id===42?'珍珠 '+(v.pearls?.length||0)+'/3':arm.id===43&&v.curtain?'水墙 '+((90+s.weaponState.curtain.at-s.tick)/30).toFixed(1)+' 秒':arm.id===44&&v.bell?'钟鸣 '+(1+Math.floor((s.tick-v.bell.at)/20))+'/3':arm.id===41?s.foes.some(e=>e.hp>0&&e.tooth?.until>s.tick)?'穿身合闸':'攻击钉牙':arm.id===38?'装填 '+(v.shells||0)+'/2':arm.id===39?'缝合 '+(v.stitches?.length||0):arm.id===40?v.sunAxe?'收轮 · 战技':'掷斧 '+(p.comboWindow?p.combo:0)+'/3':arm.id===37?'回声 '+(v.echoMarks?.length||0)+'/3'+(v.echoMarks?.length===3?' · 齐射':''):arm.id===33?'锚链 · 11 米':arm.id===34?'寄生 '+(v.seeds?.length||0):arm.id===35?'炉温 '+(v.heat||0)+'/3'+(v.heat===3?' · 排热':''):arm.id===36?'星梭 '+v.zones.filter(z=>z.star).length+'/2':''
     if(arm.id===35&&v.heat)meter(x+6,bottom+32,width-12,3,Math.max(0,v.heatUntil-s.tick)/(v.heat===3?30:120),v.heat===3?red:gold)
     else if(s.cadence?.cast&&s.tick<s.cadence.ready&&!cue){
       const q=s.cadence
       meter(x+6,bottom+32,width-12,2,(s.tick-q.cast.at)/(q.ready-q.cast.at),cadences[q.cast.element].color)
     }
     if(cue&&!(arm.id===35&&v.heat===3))cadenceBadge(cue,x+2,bottom+20,width-4,button,label,plate,meter)
     else label(field||(s.spar?'试武':small?kinds[arm.kind]:pad?'按 RS 换武器':touchscreen?'点换武':'T 换装 · R 快切'),x+width-10,bottom+20,field?gold:dust,small?11:12,'right')
     bottom+=36
   }
   if(s.vest&&!shallow&&!small&&!firstGuard(s)){
     const v=vests[s.vest.id]
     plate(x,bottom+5,width,29,panel,v.color)
     label(v.name,x+10,bottom+19,v.color,13)
     label(vestHint(s),x+width-10,bottom+19,cream,12,'right')
     bottom+=34
   }
   if(s.spar&&!shallow&&!small){
     const a=weapons[p.weapon]
     plate(x,bottom+5,width,53,panel,'#9a8353')
     label((pad?'LT  ':touchscreen?'弩键  ':'右键  ')+a.skill,x+12,bottom+21,gold,14)
     label(disciplineMeter(s).ready?'满格 · 附加 '+disciplines[a.kind].name:'试用全武器 · 战利品不入库',x+12,bottom+41,cream,13)
     bottom+=58
   }
   if(s.silverGoal){
     const held=value(s),enough=held>=s.silverGoal,tint=enough?aqua:gold
     plate(x,bottom+5,width,36,panel,tint)
     label(enough?'请撤离':'银币挑战',x+11,bottom+20,tint,14)
     label(held+' / '+s.silverGoal,x+width-11,bottom+20,cream,14,'right')
     meter(x+10,bottom+32,width-20,3,held/s.silverGoal,tint)
     bottom+=41
   }
   if(s.players){
     const mate=s.players[1-p.slot],color=mate.hp?'#8effb2':red
     const status=mate.hp?Math.round(distance(p,mate))+' m':'倒地'
     const name=s.names?.[mate.slot]||'队友'
     const limited=[...name].length>8?[...name].slice(0,7).join('')+'…':name
     plate(x,bottom+5,width,39,panel,edge)
     label(limited,x+12,bottom+19,color,13)
     label(status,x+width-12,bottom+19,cream,13,'right')
     meter(x+12,bottom+31,width-24,5,mate.hp/mate.max,color)
     bottom+=44
   }else{
     const relic=!s.spar&&relicHud(s)
     if(relic&&!shallow&&!firstGuard(s)){
       plate(x,bottom+5,width,small?31:53,panel,'#947c57')
       pixel(c,relic.icon,x+(small?17:25),bottom+(small?21:32),small?18:28)
       label(relicReady(s)?(pad?'↓ ':touchscreen?'背包 ':'B ')+'挑选遗物':relic.title,x+(small?36:49),bottom+21,gold,14)
       if(!small)label(relicReady(s)?'战斗中可手动选择':relic.detail,x+49,bottom+42,'#d4e3eb',13)
       bottom+=small?36:58
     }
   }
   if(s.hunt&&!shallow){
     const h=s.hunt
     const tint=h.complete?aqua:'#ffbd80'
     plate(x,bottom+5,width,small?30:48,panel,tint)
     label(h.floor+'F  '+h.name,x+11,bottom+20,tint,small?12:14)
     label(h.complete?'待撤离':h.progress+' / '+h.target,x+width-10,bottom+20,cream,13,'right')
     if(!small)label(h.hazard+' · '+h.desc,x+11,bottom+39,dust,h.desc.length>14?10:12)
     bottom+=small?35:53
   }
   if(s.armory&&!shallow&&!s.spar&&!firstGuard(s)&&!escorting(s)){
     const next=beacon(s),o=landmarkName(s.m,roomAt(s.m,p))
     const intent=next?.objective
     const station=s.nav===6&&s.m.trials?.find(c=>c.phase==='active')
     const hint=s.tide?tideName(s.nav)+' · '+s.tide.count+'/7':s.voyage?(s.voyage.cleared<s.floor?enemiesAtSea[s.floor-1]:intent||'蓝门撤离'):(station?station.name+' '+station.count+'/'+station.goal:intent&&intent.length>10?intent.split(' · ')[0]:intent)||(s.tick<=s.brace&&s.floor===1?'减伤 20% · '+Math.ceil((s.brace-s.tick)/30)+'s':null)||(s.artifact!=null?'带回神器':s.nav===5?'附近无宝箱':s.nav===6?'已完成挑战':s.nav?'目标已完成':s.novice&&s.floor===1&&s.kills[0]<2?'新手减伤 32%':s.opened?'带出战利品':'寻找宝箱')
     plate(x,bottom+5,width,31,panel,next?.color||aqua)
     label(hint,x+10,bottom+20,next?.color||aqua,small?11:13)
     label(next?.kilnManual?'手动走位':s.voyage&&s.voyage.cleared<s.floor?(small?'迎战首领':'击败首领开蓝门'):touchscreen?'按住搜箱寻路':pad?'LS 换线 · 按住 X':small?'G 换线 · 按住 V':s.artifact!=null?'按住 V 寻路撤离':s.nav?'H 撤离 · V 寻路':s.tide?'G 换塔 · V 寻路':s.voyage?'G 航标 · V 寻路':'G 上楼 · V 寻路',x+width-10,bottom+20,cream,small?10:12,'right')
     bottom+=36
     if(s.weaponState?.returnAt>=s.tick){
       label('主攻追击 · '+ripostes[weapons[p.weapon].kind][0],x+8,bottom+18,aqua,15,'left',true)
       meter(x+8,bottom+31,width-16,3,(s.weaponState.returnAt-s.tick)/66,aqua)
       bottom+=40
     }else if(s.lastReaction?.until>=s.tick){
       const id=s.lastReaction.id
       label(reactions[id][0]+(s.expedition.engraved&1<<id?' · 已刻印':' · 撤离刻印'),x+8,bottom+18,gold,14,'left',true)
       bottom+=22
     }else if(s.expedition.crystal===1&&catalysts[s.expedition.catalyst]){
       const gem=catalysts[s.expedition.catalyst]
       label(gem.name+' · '+catalystHint(s),x+9,bottom+18,gem.color,small?11:14,'left',true);bottom+=22
     }else if(o&&!small&&!s.hunt){label(o,x+9,bottom+18,'#e8d4b2',13,'left',true);bottom+=22}
   }
   if(showFPS)label(Math.round(fps)+' FPS   /   '+stage.gl.info.render.calls+' 次绘制'+(s.players?'   /   '+(s.ping??0)+' ms':''),x+2,bottom+17,aqua,12,'left',true)
 }
 function timer(s,g,on,angle){
   const mode=modes[s.mode],time=Math.max(0,mode.seconds-Math.floor(s.tick/HZ))
   const star=s.tide?.live&&!s.tide.won&&distance(s.p,s.m.rooms[2])<15?s.foes[s.tide.whale]:s.voyage&&s.foes[0]?.hp>0?s.foes[0]:null
   const owl=s.collector?.active?s.collector:null,paired=!!(owl||star)&&w>864
   const y=margin,x=small?margin+187+(w-margin*2-187-114)/2:paired?cx-83:cx
   const ww=small?Math.min(133,w-2*margin-298):160
   if(owl){
     const md=owl.phase==='counter'&&!owl.failed&&!owl.paid||owl.phase==='exposed',clr=md?aqua:gold
     const ax=paired?cx+83:x,ay=paired?y:y+65
     const aw=paired?160:Math.max(113,ww)
     plate(ax-aw/2,ay,aw,paired?62:35,panel,md?aqua:'#cc7857',paired?9:5)
     label('铁鸮 · '+owl.rank+' 阶',ax-aw/2+9,ay+(paired?19:12),clr,paired?15:12)
     for(let n=0;n<3;n++)diamond(ax+aw/2-12-(2-n)*(paired?17:12),ay+(paired?19:12),paired?6:4,n<owl.armor?'#fbd590':'#586278')
     meter(ax-aw/2+9,ay+(paired?36:23),aw-18,paired?11:6,owl.hp/owl.max,md?aqua:'#ff7052')
   }
   if(star){
     const ax=paired?cx+83:x,ay=paired?y:y+65
     const aw=paired?160:Math.max(111,ww),q=star.whaleState||star.astral,open=q?.phase==='open'
     plate(ax-aw/2,ay,aw,paired?62:35,panel,open?aqua:'#e58b68',paired?9:5)
     label(star.whale?'吞钟巨鲸':enemiesAtSea[star.star-1],ax-aw/2+8,ay+(paired?19:12),open?aqua:gold,paired?15:12)
     label(Math.ceil(star.hp/star.max*100)+'%',ax+aw/2-8,ay+(paired?19:12),cream,paired?14:11,'right')
     meter(ax-aw/2+9,ay+(paired?36:23),aw-18,paired?12:6,star.hp/star.max,open?aqua:'#ff7259',3)
   }
   const urgent=time<=60
   plate(x-ww/2,y,ww,62,panel,urgent?red:'#947c57',9)
   line(x-ww/2+12,y,x+ww/2-12,y,urgent?red:gold,2)
   if(s.spar){
     label('试武 '+s.spar.wave+' / 3',x,y+19,gold,small?14:19,'center')
     label('伤害 '+s.spar.damage,x,y+45,cream,14,'center')
     return
   }
   label(clock(time),x,y+20,urgent?red:cream,small?24:29,'center')
   const train=escorting(s)
   if(train){
     label(train.phase==='fork'?'岔道 · 手动选轨':(pad?'按住 X':touchscreen?'按住搜箱':'按住 V')+' 跟随矿车',x,y+47,gold,small?12:13,'center')
     return
   }
   const caption=s.tide&&!on?'亮一灯 · 开蓝门':s.voyage&&!on?'航段   '+s.floor+' / 3':on?(small?'撤离 ':'蓝门已开启  ')+Math.round(g.d)+' m':
     clock(Math.max(0,Math.ceil(mode.first-s.tick/HZ)))+(small?' 亮门':'  后亮门')
   label(caption,x+(on?7:0),y+47,on?aqua:dust,small?12:13,'center')
   if(on){
     c.save()
     c.translate(x-(small?35:54),y+47)
     c.rotate(angle-Math.atan2(g.point.x-s.p.x,g.point.z-s.p.z))
     c.fillStyle=aqua;c.beginPath();c.moveTo(0,7);c.lineTo(-5,-5);c.lineTo(0,-3);c.lineTo(5,-5);c.closePath();c.fill()
     c.restore()
   }
 }
 function coach(s,stage,g,on,chest){
   if(w<806||shallow)return
   const hint=fieldHint(s,pad,g,on,chest)
   if(!hint)return
   const {text,color,icon,point}=hint
   if(touchscreen&&text?.includes(' V '))return
   if(text){
     const y=margin+86
     plate(cx-110,y-16,220,32,panel,color)
     if(icon)pixel(c,icon,cx-90,y,18)
     label(text,cx+(icon?12:0),y,color,14,'center')
   }
   if(!point||distance(s.p,point)<2.2)return
   // Project the actual bridge waypoint through the live camera. A short
   // chevron stays near the miner and avoids the corners occupied by the HUD.
   const [px,py]=stage.projectActor(s.p,.35),[tx,ty]=stage.project(point.x,.35,point.z)
   const dx=(tx-px)/zoom,dy=(ty-py)/zoom,dist=Math.hypot(dx,dy)
   if(dist<35)return
   const reach=Math.min(dist*.83,dy>0?84:117)
   c.save();c.translate(px/zoom+dx/dist*reach,py/zoom+dy/dist*reach)
   c.rotate(Math.atan2(dy,dx))
   c.beginPath();c.moveTo(-7,-10);c.lineTo(8,0);c.lineTo(-7,10);c.lineTo(-3,0);c.closePath()
   c.strokeStyle=ink;c.lineWidth=4;c.stroke()
   c.fillStyle=color;c.fill()
   c.restore()
 }
 function abilities(s,nearby){
   const p=s.p
   const lamp=s.m.revenant,byLamp=lamp&&['idle','drop'].includes(lamp.phase)&&distance(p,lamp)<=lamp.r
   if(byLamp)nearby=true
   const stride=Math.floor(Math.min(83,(w-2*margin)/6)),width=stride-6,height=shallow?57:70
   const y=h-height-margin-2
   const f=s.forge
   const q=[p.blade/((p.combo===3?15:11)-(f?.bladeCut||0)),p.bolt/(17-(f?.boltCut||0)),p.dash/(45-(f?.dashCut||0)),p.heal/(135-(f?.healCut||0)),1-p.charge/100,0]
   const ticks=[p.blade,p.bolt,p.dash,p.heal,0,0]
   const arm=s.armory&&p.weapon?weapons[p.weapon]:null
   if(arm){
     ticks[1]=s.weaponState.cool
     q[1]=ticks[1]/(s.weaponState.duration||60)
     q[0]=ticks[0]/arm.period
   }
   const kind=s.armory&&weapons[p.weapon]?.kind
   const school=kind&&s.expedition?.quarry===1&&(s.expedition.masters&disciplineBit(kind))?disciplineMeter(s):null
   skills.forEach(([icon,k,button,name],i)=>{
     const x=cx+(i-2.5)*stride,left=x-width/2
       if(i===5&&byLamp)name=lamp.phase==='drop'?'拾取':'追魂'
     if(arm&&i===0){name=kinds[arm.kind];if(arm.ranged)icon='bow'}
     if(arm&&i===1){name=arm.skill;icon=arm.grade===3?'ore6':arm.ranged?'ore5':'ore3'}
     const mastered=i===1&&school?.ready
     if(mastered)name=disciplines[kind].name
     const count=i===1&&!arm&&!mastered?p.arrows:i===3?p.med:null
     const key=pad?button:k
     const active=i===4&&p.charge===100||i===5&&nearby
     const empty=count===0
     const blink=i===3&&!empty&&p.hp/p.max<=.3
     const border=mastered?gold:active?aqua:blink?red:empty||q[i]?'#506375':'#96825d'
     plate(left,y,width,height,active?'#144354f5':panel,border)
     if(q[i]>0||empty)c.globalAlpha=empty?.33:.65
     const iconY=y+(shallow?23:28)
     pixel(c,icon,x,iconY,shallow?22:29)
     c.globalAlpha=1
     if(q[i]>0&&i!==4){
       const remaining=(height-7)*clamp(q[i])
       box(left+3,y+height-3-remaining,width-6,remaining,'#a7c2d02b')
       if(ticks[i]>=HZ*.7)label((ticks[i]/HZ).toFixed(1),x,iconY,cream,17,'center',true)
     }
     if(i===1&&school){
       const pitch=(width-8)/school.max
       for(let j=0;j<school.max;j++)box(left+5+j*pitch,y+height-5,pitch-2,3,j<school.value?gold:'#615753')
     }
     if(i===4)meter(left+5,y+height-4,width-10,2,p.charge/100,aqua)
     if(active)box(left+6,y+height-2,width-12,2,aqua)
     const text=count===null?name:name+' '+count
     label(text,x,y+height-14,empty||i===4&&q[i]>0?dust:active?aqua:cream,small?12:13,'center')
     keycap(key,x,y-1,key.length>1?38:26,active)
   })
   if(w>895){
     label(pad?'LS   移动     RS   瞄准':'WASD   移动     鼠标   瞄准',margin+3,h-margin-14,dust,13,'left',true)
     label(pad?'↓   背包     Menu   暂停':'B   背包     Esc   暂停',w-margin-3,h-margin-14,dust,13,'right',true)
   }
   if(p.comboWindow>0&&p.combo>0){
     const color=p.combo===3?gold:cream
     plate(cx-68,y-53,136,29,panel,'#95784f')
     label('连击  × '+p.combo,cx-55,y-40,color,14)
     for(let i=0;i<3;i++)diamond(cx+17+i*16,y-40,5,i<p.combo?color:'#47596b')
     meter(cx-60,y-27,120,2,p.comboWindow/(s.forge?.comboWindow||30),color)
   }
 }
 function tideHint(s){
   const v=s.tide,q=v.task,id=seaHere(s),a=s.m.rooms[id]
   if(q){
     const n=q.score
     return [
       q.age<=105?'听钟 · 记住三次金光':'按顺序踩钟座　'+n+'/3',
       '追逐宝珠　'+Math.floor(n/90*100)+'%',
       '',
       '跟紧纸船，躲开落锚　'+Math.floor(n/225*100)+'%',
       '白圈外，翻滚穿红浪　'+n+'/3',
       '运盐回中央　手持 '+(q.cargo?.length||0)+'　已交 '+n+'/4',
       '',
       '靠近浇水，三株一起亮　'+n+'/3',
       '两秒前的你，站另一侧书台'
     ][q.id]
   }
   if(v.won&&id===2)return '鲸歌入袋 · 守住蓝门带走它'
   if(id===2)return v.live?whaleHint(s,s.foes[v.whale],pad,touchscreen):'巨鲸沉睡 · 先亮三灯'
   if(lightIds.includes(id)&&!(v.mask&1<<id)&&distance(a,s.p)<10)
     return (distance(a,s.p)<2.1?(pad?'A ':touchscreen?'点搜箱 ':'按 F '):'走到金圈 · ')+islands[id][1]+'　'+islands[id][0]
   if(!v.count)return (pad?'按住 X':touchscreen?'按住搜箱':'按住 V')+' 寻路 · 到灯塔中央互动'
   return v.count===1?'再亮一灯拿贝灯，或回码头撤离':v.count===2?'再亮一灯唤醒巨鲸':''
 }
 function prompt(s,chest,g,on,touch){
   if(s.lesson)return
   const craft=kilnHint(s,pad,touchscreen)||skyrailHint(s,pad,touchscreen)
   if(s.tide?.task||craft||escorting(s))chest=null
   const stagePlay=s.m.night?.phase,ward=crownHint(s)
   const incoming=s.tier>1&&s.expedition?.intercept&&s.foes.some(e=>e.hp>0&&e.intercept?.left)
   const duel=twinHint(s,pad,touchscreen),dueling=duel&&s.m.twins.phase!=='idle'
   const soul=soulHint(s,pad,touchscreen)
   const fighting=soul&&s.revenantResult?.outcome==='engaged'
   if(fighting)chest=null
   const lifted=fighting||craft||dueling||incoming||s.collector?.active||(stagePlay==='mirror'||stagePlay==='choose')&&distance(s.m.night,s.p)<10||s.m.trials?.some(t=>t.phase==='active')
   const y=(ward||s.rite)&&w>864?margin+92:dueling||fighting?(w>864?margin+92:Math.max(88,cy-h*.245)):(s.tide||s.voyage||craft||incoming||s.collector?.active)&&!s.channel&&!chest&&!ward&&!s.rite&&w>864?margin+92:lifted&&!s.channel&&!chest?Math.max(88,cy-h*.245):cy+Math.min(on&&g.d<5?127:87,h*(on&&g.d<5?.195:.125))
   const port=s.voyage&&portAt(s)
   if(s.voyage&&!s.readyAtLift&&s.foes[0]?.hp>0&&s.foes[0].astral?.phase!=='advance')chest=null
   const sea=s.voyage&&(starHint(s,s.foes[0],pad,touchscreen)||(s.floor===3?'归航 · 进蓝门守住三秒':port?(pad?'A ':touchscreen?'搜箱 ':'F ')+port.name+' · 前往'+chapters[s.floor]:'蓝门撤离 · 选航标继续远航'))
   const quarry=s.m.racer&&racerTarget(s),rival=quarry&&(s.nav===7||distance(quarry,s.p)<10)&&racerHint(s,pad,touchscreen)
   const dispatch=escorting(s)?caravanHint(s,pad,touchscreen):s.tide?tideHint(s):sea||soul||duel||craft||rival||(s.collector?.active&&collectorHint(s,pad,touchscreen))||(incoming&&'离开红线 · 近战或绕后破盾')||trialHint(s,pad,touchscreen)||(s.nav===3&&nightHint(s,pad,touchscreen))||lockHint(s,pad,touchscreen)||nightHint(s,pad,touchscreen)||caravanHint(s,pad,touchscreen)
   const climb=s.climbing?.map===s.m?'登梯中 · 移动取消':!chest&&climbHere(s)?(pad?'A ':touchscreen?'点搜箱 ':'F ')+'自动上楼 · 到 '+(s.floor+1)+'F':''
   const teaching=!soul&&firstGuard(s)&&!chest&&!s.climbing&&!(s.m.twins&&distance(s.m.twins,s.p)<=s.m.twins.r)
   const down=s.players?.find(p=>!p.hp),hint=teaching?'':dispatch||climb||s.m.workshops&&workshopHint(s)||encounterHint(s)||floorHint(s)
   if(s.landingLesson){
     plate(cx-136,y-21,272,55,panel,gold)
     label('2F · '+FLOORS[1].name,cx,y-5,gold,14,'center')
     label(touchscreen?'按住挥斩迎敌，红圈时翻滚':pad?'按住 RT 迎敌，B 翻滚':'按住 J 锁敌，空格翻滚',cx,y+17,cream,14,'center')
   }else if(s.readyAtLift){
     const arm=weapons[s.p.weapon]
     const text=arm?.id?(touchscreen?'按住攻击 · 弩键战技':pad?'RT 主攻 · LT ':'左键主攻 · 右键 ')+(touchscreen?'':arm.skill):touchscreen?'推摇杆移动 · 按住挥斩':pad?'左摇杆移动 · 按住 RT 连斩':'WASD 移动 · 按住左键连斩'
     plate(cx-124,y-18,248,55,panel,aqua)
     const starter=chest?.starter
     label(s.tide?'开补给箱 · 跟金箭头去灯塔':s.voyage?'开补给箱，再打'+enemiesAtSea[s.floor-1]:starter?(touchscreen?'点搜箱':pad?'按 A':'按 F')+' 打开身边的武器箱':s.spar?'三轮试武 · 移动后开战':'安全区 · 操作后开战',cx,y-2,starter?gold:aqua,14,'center')
     label(starter&&!pad&&!touchscreen?'按住 J 锁敌连击 · 右键战技':text,cx,y+19,cream,14,'center')
   }else if(s.spar){
     if(s.spar.ready)label('下一轮 · 回复 45 生命',cx,y,gold,16,'center',true)
   }else if(s.rite&&s.floor===5&&distance(s.p,s.rite.room)<12){
     plate(cx-148,y-20,296,40,panel,gold)
     label('誓约 '+s.rite.i+'/3 · '+s.rite.hint,cx,y,gold,14,'center')
   }else if(ward){
     plate(cx-136,y-21,272,42,panel,gold)
     label(ward,cx,y,gold,15,'center')
   }else if(down){
     const msg=down.rescue?'救援中   '+((HZ*2-down.rescue)/HZ).toFixed(1)+' s':down===s.p?'已倒地 · 等待队友救援':'队友倒地 · 靠近救援 2 秒'
     plate(cx-113,y-21,226,48,panel,red)
     label(msg,cx,y-3,cream,15,'center')
     meter(cx-100,y+12,200,7,down.rescue/(2*HZ),'#8effb2')
   }else if(s.channel){
     plate(cx-113,y-21,226,48,panel,aqua)
     const short=s.silverGoal?s.silverGoal-value(s):0
     const danger=s.lockPin
     label((danger?'圈内横移避红圈  ':short>0?'还差 '+short+' 银币 · ':s.channel<=24?'松开方向 · 守门  ':'保持在门内   ')+((CHANNEL-s.channel)/HZ).toFixed(1)+' s',cx,y-3,danger?'#ffac80':short>0?gold:aqua,15,'center')
     meter(cx-100,y+12,200,7,s.channel/CHANNEL,'#41dfed')
     if(!s.tide&&!s.voyage&&!s.silverGoal&&!s.opened&&!s.weaponFinds?.length&&s.armory&&!s.rescued&&!shallow){
       const id=8+(s.floor-1)*3
       const prize=s.armory.includes(id)?'本层还有宝箱':'首箱可拿'+weapons[id].name
       label('未搜箱 · '+prize+' · 走出蓝圈继续',cx,y+44,gold,13,'center',true)
     }
   }else if(!s.players&&on&&g.d<5&&g.d>=1.7&&!chest&&!dispatch&&!climb){
     plate(cx-104,y-18,208,36,panel,aqua)
     label('进蓝圈 · 还差 '+(Math.ceil((g.d-1.7)*10)/10).toFixed(1)+' 米',cx,y,aqua,14,'center')
   }else if(s.players&&s.p.atGate){
     plate(cx-105,y-19,210,38,panel,aqua)
     label('等待队友进入任意蓝门',cx,y,aqua,15,'center')
   }else if((!dueling&&chest)||g.d<2&&!on&&!dispatch){
     const locked=chest?.royal&&!floorCleared(s)
     const text=s.voyage&&chest?'舰上补给':locked?'击败本层首领解锁':chest?.starter?'搜武器箱':chest?.royal?'首领秘藏':chest?.rich?'精英宝箱':chest?'搜寻宝箱':'蓝门正在充能'
     plate(cx-87,y-19,174,38,panel,chest?gold:aqua)
     if(!touch&&chest&&!locked)keycap(pad?'A':'F',cx-42,y,27,true)
     label(text,cx+(!touch&&chest&&!locked?16:0),y,chest?cream:aqua,15,'center')
   }else if(hint){
     const tint=soul?(s.m.revenant.phase==='open'?aqua:['aim','ring'].includes(s.m.revenant.phase)?red:soulColor):dueling?(s.m.twins.phase==='open'?aqua:['aim','rush','chain','ice','quake'].includes(s.m.twins.phase)?red:gold):hint.includes('脉冲')?red:hint.includes('补给')?'#80ffae':gold
     plate(cx-134,y-19,268,38,panel,tint)
     label(hint,cx,y,tint,hint.length>16?13:15,'center')
   }
 }
 function dangerRing(stage,spot,left){
   const [px,py]=stage.project(spot.x,.16,spot.z),[sx,sy]=stage.project(spot.x+spot.r,.16,spot.z),[zx,zy]=stage.project(spot.x,.16,spot.z+spot.r)
   const a=Math.hypot(sx-px,zx-px)/zoom,b=Math.hypot(sy-py,zy-py)/zoom
   if(a<1||b<1)return
   const tint=spot.tint|| (spot.kind==='brand'?gold:spot.kind==='pool'?'#89ff8c':spot.kind==='prism'?'#e3a1ff':'#ff694b')
   const x=px/zoom,y=py/zoom,q=clamp(1-left/spot.delay)
   c.save()
   c.fillStyle=tint;c.strokeStyle=tint
   c.globalAlpha=.13+q*.22
   c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()
   c.globalAlpha=.95;c.lineWidth=1.6;c.stroke()
   c.lineWidth=3.5;c.beginPath();c.ellipse(x,y,a*q,b*q,0,0,Math.PI*2);c.stroke()
   c.restore()
 }
 function drawTide(s,stage){
   const v=s.tide,q=v?.task,t=s.tick
   const point=(o,y=.21)=>{const [x,z]=stage.project(o.x,y,o.z);return [x/zoom,z/zoom]}
   const word=(o,str,tint=aqua)=>label(str,...point(o,.84),tint,14,'center',true)
   const circle=(o,r,tint,f=.3)=>dangerRing(stage,{...o,r,tint,delay:1},1-f)
   const beam=(l,r,color,w)=>{line(...point(l),...point(r),'#0a1622',w+3);line(...point(l),...point(r),color,w)}
   if(v&&!q)for(const i of lightIds){
     const a=s.m.rooms[i],lit=v.mask&1<<i
     if(distance(s.p,a)>16)continue
     circle(a,lit?1.1:2.1,lit?aqua:gold,.58+.24*Math.cos(t*.093))
     if(distance(s.p,a)>2.5)word(a,lit?'已点亮':islands[i][1],lit?aqua:gold)
   }
   if(q){
     const n=q.id
     for(const [i,a] of q.pads.entries()){
       if(a.taken)continue
       const active=q.shine===i,done=n===0&&q.age>105&&q.seq.slice(0,q.score).includes(i)
       const tint=n===0?active?gold:done?aqua:'#b0c9da':n===7?a.water>=36?'#98ff8e':aqua:n===8?'#dbbaff':gold
       circle(a,n===3?3.2:n===1?1.95:n===7?1.62:1.45,tint,n===7?a.water/180:active?1:done?.87:.24)
       const name=n===0?(active?'响':done?'亮':String(i+1)):n===1?'蚌珠':n===3?'纸船':n===5?'盐':n===7?'幼苗':'书台'
       word(a,name,tint)
     }
     if(n===3)for(const z of q.spots)dangerRing(stage,z,z.left)
     if(n===4){
       circle(q,2.25,'#fcf5e1',.95)
       const dx=Math.sin(q.angle)*8.6,dz=Math.cos(q.angle)*8.6
       beam({x:q.x+dx,z:q.z+dz},{x:q.x-dx,z:q.z-dz},'#ff6756',5)
     }
     if(n===5){circle(q,1.9,aqua);word(q,'交盐')}
     if(n===8&&q.echo){circle(q.echo,.57,aqua);word(q.echo,'残影')}
   }
   const vfx=s.weaponState
   if(vfx?.curtain)beam(vfx.curtain.l,vfx.curtain.r,aqua,4)
   if(vfx?.bell)circle(vfx.bell,vfx.bell.r,t-s.weaponState.bell.at<40?aqua:gold,.93)
   if(vfx?.pearls)for(const a of vfx.pearls){circle(a,.69,aqua,(a.end-t)/144);diamond(...point(a,.7),6,cream)}
 }
 function damage(s,stage,dt,animate){
   const low=s.p.hp/s.p.max<=.3
   if(!animate)flash=0
   if(flash>0||low){
     const gradient=c.createRadialGradient(cx,cy,Math.min(w,h)*.24,cx,cy,Math.hypot(cx,cy))
     gradient.addColorStop(0,'#ff291000');gradient.addColorStop(1,'#f22816')
     c.globalAlpha=.48*flash+(low?.19+(animate?Math.sin(s.tick*.15)*.08:0):0)
     box(0,0,w,h,gradient)
     c.globalAlpha=1
     flash=Math.max(0,flash-dt*3)
   }
   if(s.players){
     const mate=s.players[1-s.p.slot]
     let [x,y]=stage.projectActor(mate,mate.hp?3.1:1.4)
     x/=zoom;y/=zoom
     if(x>=22&&x<=w-22&&y>22&&y<h-22){
       label(mate.hp?'队友':'救援',x,y-12,mate.hp?'#8effb2':red,13,'center',true)
       meter(x-23,y,46,4,mate.hp/mate.max,'#8effb2')
     }
   }
   // Draw the true capture radius over the floor, even when a pillar or
   // a crowd obscures the portal. The charging arc uses simulation ticks.
   if(!s.players)for(const gate of s.m.gates)if(gate.on&&distance(s.p,gate)<7){
     const [x,y]=stage.project(gate.x,.14,gate.z)
     const [ax,ay]=stage.project(gate.x+1.7,.14,gate.z)
     const [bx,by]=stage.project(gate.x,.14,gate.z+1.7)
     const rx=Math.hypot(ax-x,bx-x)/zoom,ry=Math.hypot(ay-y,by-y)/zoom
     const arc=(color,width,q=1)=>{
       c.strokeStyle=color;c.lineWidth=width;c.beginPath()
       c.ellipse(x/zoom,y/zoom,rx,ry,0,-Math.PI/2,2*Math.PI*q-Math.PI/2);c.stroke()
     }
     arc('#021a2bd9',6);arc(s.channel?'#1c908c':'#4ff6ff',3)
     if(s.channel)arc('#f9ffd0',4,s.channel/CHANNEL)
     const [mx,my]=stage.projectActor(s.p,.12)
     diamond(mx/zoom,my/zoom,7,'#061626')
     diamond(mx/zoom,my/zoom,4,s.channel?'#aaffdc':'#fff4cb')
   }
   if(s.rite&&s.floor===5){
     const r=s.rite
     const tint=['#87eeff','#ff9497','#ffe56b','#ffa065','#c7a3ff','#ffde78','#bd96ff','#67ffdb'][r.kind]
     dangerRing(stage,{...r.goal,delay:30,tint},s.tick%30)
     const [xx,yy]=stage.project(r.goal.x,.35,r.goal.z)
     diamond(xx/zoom,yy/zoom,7,tint)
     if(r.danger)dangerRing(stage,r.danger,r.danger.at-s.tick)
   }
   if(s.weaponState)for(const z of s.weaponState.zones){
     if(z.type==='feather'||z.type==='blast')continue
     dangerRing(stage,{...z,delay:z.period,tint:'#'+weapons[z.id].color.toString(16).padStart(6,'0')},z.at-s.tick)
   }
   if(s.tide||s.weaponState?.curtain||s.weaponState?.pearls||s.weaponState?.bell)drawTide(s,stage)
   if(s.m.lock){
     const a=s.m.lock,tint=s.floor===3?'#ffb957':'#91f9ff'
     dangerRing(stage,{...a,delay:30,tint},s.tick%30)
     if(a.flare)dangerRing(stage,a.flare,a.flare.at-s.tick)
     const [x,y]=stage.project(a.x,.36,a.z)
     diamond(x/zoom,y/zoom,7,tint)
     label(s.floor===2?'主攻':s.floor===3?'引火':'翻滚',x/zoom,y/zoom-21,tint,14,'center',true)
     const [x1,y1]=stage.project(a.stair.x,.56,a.stair.z)
     label('金梯封印',x1/zoom,y1/zoom,gold,13,'center',true)
   }
   if(s.weaponState?.lamp){
     const l=s.weaponState.lamp
     const [xx,yy]=stage.project(l.x,.25,l.z)
     dangerRing(stage,{...l,r:1.12,delay:180,tint:'#7dffd8'},l.at-s.tick)
     label('归灯 '+((l.at-s.tick)/30).toFixed(1),xx/zoom,yy/zoom-18,aqua,13,'center',true)
   }
   const crown=s.voyage&&s.foes[0]
   if(crown?.hp>0&&crown.astral?.imprint)dangerRing(stage,crown.astral.imprint,crown.astral.imprint.left)
   if(s.lockPin)dangerRing(stage,s.lockPin,s.lockPin.at-s.tick)
   if(s.m.brand&&s.m.brand.at>s.tick)dangerRing(stage,s.m.brand,s.m.brand.at-s.tick)
   if(s.hunt)for(const spot of s.hunt.traps)dangerRing(stage,spot,spot.fire-s.tick)
   if(s.voyage&&s.voyage.cleared===s.floor&&s.floor<3){
     for(const port of s.voyage.ports){
       const [ox,oy]=stage.project(port.x,1.43,port.z)
       const x=ox/zoom,y=oy/zoom,close=distance(port,s.p)<1.48
       plate(x-24,y-13,48,26,panel,close?cream:port.color,4)
       label(port.name,x,y,port.color,13,'center')
       if(close)label(benefits[port.n],cx,h-(shallow?82:127),cream,13,'center',true)
     }
   }
   const twins=s.m.twins
   if(twins?.phase==='idle'&&!s.spar&&distance(s.p,twins)<=(firstGuard(s)?twins.r:11.8)){
     const [tx,ty]=stage.project(twins.x,2.84,twins.z)
     const near=distance(s.p,twins)<=twins.r
     label(near?'圈内翻滚':'双生矿兽 · 可选',tx/zoom,ty/zoom,near?aqua:gold,13,'center',true)
   }
   const target=revenantTarget(s),lamp=s.m.revenant
   if(target&&distance(s.p,target)<13){
     const enemy=s.foes[lamp.foe]
     if(enemy?.hp>0){
       const [a,b]=stage.project(target.x,5.04,target.z),x=a/zoom,y=b/zoom
       const tint=lamp.phase==='open'?aqua:soulColor
       label('执灯魇 · '+weapons[lamp.weapon].name,x,y-12,tint,13,'center',true)
       meter(x-47,y,94,6,enemy.hp/enemy.max,tint,4)
       if(lamp.phase==='aim'||lamp.phase==='ring')meter(x-47,y+7,94,3,1-lamp.left/lamp.duration,red)
     }else if(lamp.phase!=='away'){
       const [a,b]=stage.project(lamp.x,3.28,lamp.z)
       label(target.objective,a/zoom,b/zoom,lamp.phase==='drop'?gold:soulColor,14,'center',true)
     }
   }
   let arrowDue=Infinity
   for(const u of s.foes){
     if(u.revenant||u.gear)continue
     if(u.racer){
       if(u.hp>0&&distance(s.p,u)<15){
         const [xx,yy]=stage.project(u.x,3.6,u.z),r=racers[u.racer]
         const color='#'+r.color.toString(16).padStart(6,'0')
         label(r.name+(s.m.racer.cargo?' · 金包':' · 对手'),xx/zoom,yy/zoom-11,color,13,'center',true)
         meter(xx/zoom-39,yy/zoom,78,6,u.hp/u.max,color,4)
       }
       continue
     }
     if(u.whale||u.star||u.twin&&twins.phase==='away')continue
     if(u.ward&&u.hp>0){
       const a=u.ward,tint=a.beat?'#ffbd53':'#84f8ff'
       dangerRing(stage,{...a,delay:30,tint},s.tick%30)
       const [xx,yy]=stage.project(a.x,.35,a.z)
       diamond(xx/zoom,yy/zoom,8,tint)
       label(a.beat?'引火':'击破',xx/zoom,yy/zoom-23,tint,14,'center',true)
       if(a.flare)dangerRing(stage,a.flare,a.flare.at-s.tick)
     }
     if(u.sigil&&u.hp>0)dangerRing(stage,u.sigil,u.sigil.left)
     if(u.warden&&!u.warden.village&&u.hp>0)for(const spot of u.warden.traps)dangerRing(stage,spot,spot.left)
     if(u.hp<=0||distance(s.p,u)>13.7)continue
     const keeper=u.warden?.village&&u.warden
     let top=u.tag==='boss'?5.9:u.tag==='elite'?3.52:u.swarm?2.4:2.8
     if(keeper){
       top+=.43+.17*keeper.bloom
       const m=keeper.move
       if(m?.id==='leap'||m?.id==='dive'){
         const t=clamp((m.age+16)/16)
         top+=2.28*4*t*(1-t)
       }
     }
     let [x,y]=stage.projectActor(u,top)
     x/=zoom;y/=zoom
     // A winding archer has already fixed its bearing. Telegraph the real
     // arrow flight, including the fork on the scatter shot and solid cover.
     if(s.expedition?.quarry&&u.tag==='bow'&&u.wind&&!u.stun){
       const steps=u.variant===5?[-.24,0,.24]:u.variant===11?[-.38]:[0]
       for(const turn of steps){
         const vx=.29*Math.sin(u.angle+turn),vz=.29*Math.cos(u.angle+turn)
         let xx=u.x,zz=u.z
         for(let i=0;i<51&&walkable(s.m,xx+vx,zz+vz,0);i++){
           xx+=vx;zz+=vz
           const dx=s.p.x-xx,dz=s.p.z-zz
           if(dx*dx+dz*dz<.66*.66)arrowDue=Math.min(arrowDue,u.wind+i)
         }
         const [sx,sy]=stage.projectActor(u,1.08),[ex,ey]=stage.project(xx,1.08,zz)
         const urgent=u.wind<9
         c.save()
         c.setLineDash(urgent?[9,3]:[5,5])
         line(sx/zoom,sy/zoom,ex/zoom,ey/zoom,'#371128d6',4)
         line(sx/zoom,sy/zoom,ex/zoom,ey/zoom,urgent?'#ff6149':'#ffbd71',2)
         c.restore()
       }
     }
     if(s.expedition?.quarry&&u.wind&&!u.warden?.village&&u.tag!=='bow'&&!u.stun&&distance(u,s.p)<enemies[u.tag][4]+1.75){
       // A guard's actual hit region is a disk, including its .32m contact
       // allowance. Draw only the rim so ore, feet and traps remain legible.
       const r=enemies[u.tag][4]+.32,q=clamp(1-u.wind/enemies[u.tag][5])
       const [px,py]=stage.project(u.x,.105,u.z),[fx,fy]=stage.project(u.x+r,.105,u.z),[tx,ty]=stage.project(u.x,.105,u.z+r)
       const rx=Math.hypot(fx-px,tx-px)/zoom,ry=Math.hypot(fy-py,ty-py)/zoom
       if(rx>1&&ry>1){
         const urgent=u.wind<=7
         c.save()
         c.beginPath();c.ellipse(px/zoom,py/zoom,rx,ry,0,0,2*Math.PI)
         c.lineWidth=3.5;c.strokeStyle='#391322be';c.stroke()
         c.lineWidth=1.6;c.strokeStyle=urgent?'#ff6d4c':'#ffb76a';c.stroke()
         c.beginPath();c.ellipse(px/zoom,py/zoom,rx,ry,0,-Math.PI/2,Math.PI*(2*q-.5))
         c.lineWidth=3;c.strokeStyle=urgent?'#ffebe0':'#ffd390';c.stroke()
         c.restore()
       }
     }
     if(u.returnCut)cutOverlay(c,stage,u,s,zoom,label,pad,touchscreen)
     if(s.p.weapon===41&&u.tooth?.until>s.tick){
       const a=u.tooth.bearing
       const [ax,ay]=stage.project(u.x+Math.sin(a)*1.06,1.4,u.z+Math.cos(a)*1.06)
       diamond(ax/zoom,ay/zoom,8,'#442023');diamond(ax/zoom,ay/zoom,6,'#ffab35')
       diamond(ax/zoom,ay/zoom,2,'#fffcea')
     }
     if(u.twin){
       const open=twins.phase==='open',guard=!open&&!twins.solo&&guardedSide(u,s.p)
       const tint=open?aqua:u.twin===1?'#ff9964':'#86edff'
       const state=twins.phase==='rise'?'苏醒':twins.anchor?.n>=3?'封箭':open?'破甲':twins.solo?'狂怒':guard?'共甲':'侧背'
       label(twinNames[u.twin]+' · '+state,x,y-11,tint,13,'center',true)
       meter(x-39,y,78,6,u.hp/u.max,tint,4)
       continue
     }
     const big=u.tag==='boss'||u.tag==='elite',a=keeper?108:big?92:u.swarm?36:49
     if(u.level)label('Lv.'+u.level,x-a/2-4,y+3,big?gold:cream,11,'right',true)
     if(keeper)label(wardens[s.floor-1][0]+' · '+forms[s.floor-1][keeper.phase-1],x,y-10,u.wind?gold:cream,13,'center',true)
     else if(big||u.wind)label((u.wind?'！ ':'')+(u.variant?species[u.variant][0]:u.tag==='boss'&&s.floor?wardens[s.floor-1][0]:enemies[u.tag][0]),x,y-10,u.wind?'#ff9a6b':cream,13,'center',true)
     const guard=u.warden?.pool?poolGuard(u):0
     const status=u.intercept?.left?'鸢盾 · 绕后破盾':u.intercept?.broken?'破盾 · 追击':u.ward?'王印 · 免疫':u.rupture>s.tick?'破甲 · 追击':keeper?.open?'破绽 · 追击 +25%':u.souls>=1&&s.p.weapon===30?'魂印 '+u.souls:guard>0?'护甲 · 引出绿池':guard<0?'破甲 · 追击':s.forge&&ailmentHud(s,u)
     if(status)label(status,x,y-(big||u.wind?26:11),gold,12,'center',true)
     meter(x-a/2,y,a,big?7:5,u.hp/u.max,keeper?.open?aqua:big?'#ff932e':'#ed534a')
     if(keeper)for(const mark of wardenThresholds(s)){
       const px=x+a*(mark-.5)
       line(px,y,px,y+7,'#24182e',1.5)
     }
   }
   if(s.expedition?.quarry&&s.p.hp>0){
     const [sx,sy]=stage.projectActor(s.p,2.63)
     const x=sx/zoom,y=sy/zoom-5
     const p=s.p
     if(p.swing&&!p.roll&&!weapons[p.weapon]?.ranged){
       const [ax,ay]=stage.project(p.x,.22,p.z)
       const [bx,by]=stage.project(p.x+Math.sin(p.angle),.22,p.z+Math.cos(p.angle))
       const direction=Math.atan2(by-ay,bx-ax)
       c.save();c.translate(ax/zoom,ay/zoom);c.rotate(direction)
       c.beginPath();c.moveTo(28,-6);c.lineTo(37,0);c.lineTo(28,6);c.lineTo(30,0);c.closePath()
       c.lineWidth=3;c.strokeStyle='#132436';c.stroke();c.fillStyle=p.combo===3?'#ffdb70':'#b5ffed';c.fill()
       c.restore()
     }
     const col=s.p.hp/s.p.max<.28?'#ff8463':'#7affef'
     for(const side of [-1,1]){
       line(x+side*8,y-5,x,y,'#031827',6)
       line(x+side*8,y-5,x,y,col,3)
     }
   }
   // Project the original impact vector with the current replay camera.
   const impact=s.injuries?.at(-1)
   if(impact&&impact.level===s.floor&&s.tick<impact.at+58&&s.p.hp>0){
     const [x,y]=stage.projectActor(s.p,1)
     const life=s.tick-impact.at
     bearingGuide(c,stage,s,zoom)
     c.save();c.globalAlpha=clamp((58-life)/13)
     if(shallow||small)label(impact.reason+'  −'+impact.loss,x/zoom,y/zoom-78-Math.min(15,life),'#ffad90',13,'center',true)
     c.restore()
   }
   numbers=numbers.filter(o=>{
     if(o.kind==='ouch'&&s.injuries&&!o.remote)return false
     const hit=o.contact
     if(hit&&stage.hitClock<hit.tick+hit.delay*HZ)return true
     const age=.72-o.life,local=hit&&!o.remote
     const hop=local&&animate?1-(1-clamp(age/.185))**3:0
     const [x,y]=stage.project(o.x,(o.tag==='boss'?3.27:2.52)+age*2.6+.56*hop,o.z)
     c.globalAlpha=clamp(o.life*5)*(o.remote?.77:1)
     if(o.source==='cadence'){
       const art=cadences[weapons[o.weapon].element]
       label(art.name+' '+o.value,x/zoom+13,y/zoom-19,art.color,o.strong?22:17,'center',true)
     }else if(local){
       const peak=animate?Math.max(0,1-age/.124)**2:0
       const dx=(o.lane===1?-26:o.lane===2?26:0)+(hit.combo===2?-1:1)*hop*8
       const px=Math.round((o.critical?26:hit.finish?23:hit.heavy?21:18)*(1+.43*peak))
       const color=o.critical?'#ffb232':hit.broken?'#96f9ff':hit.finish?'#ffdc74':'#fff7d9'
       const tx=x/zoom+dx,ty=y/zoom-8*hop
       if(o.critical)diamond(tx-(String(o.value).length*.33+.31)*px,ty-1,4+peak*2,'#ffb232')
       label(o.value,tx,ty,color,px,'center',true)
     }else label((o.kind==='ouch'?'−':'')+o.value,x/zoom,y/zoom,o.kind==='ouch'?'#ff8266':o.remote?'#bcdcec':gold,o.kind==='ouch'?20:15,'center',true)
     c.globalAlpha=1
     return (o.life-=dt)>0
   })
   return arrowDue
 }
 function draw(s,stage,dt,full,showFPS,fps,options={}){
   const ratio=Math.min(1.5,devicePixelRatio,stage.quality==='high'?1.5:Math.max(1,Math.sqrt(1900000/(innerWidth*innerHeight))))
   if(canvas.width!==Math.floor(innerWidth*ratio)||canvas.height!==Math.floor(innerHeight*ratio)){
     canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio
   }
   tv=!!options.television&&innerWidth>=870&&innerHeight>=540
   zoom=tv?Math.min(innerWidth/912,innerHeight/536):
     Math.min(1.65,Math.max(.77,Math.min(innerWidth/1100,innerHeight/660)),innerWidth/469)
   w=innerWidth/zoom;h=innerHeight/zoom;cx=w/2;cy=h/2
   c.setTransform(ratio*zoom,0,0,ratio*zoom,0,0)
   c.clearRect(0,0,w,h)
   c.textBaseline='middle';c.lineJoin='round';c.imageSmoothingEnabled=false
   touchscreen=!!options.touch;pad=!!options.gamepad;small=w<740;shallow=h<470
   margin=tv?28:small||shallow?10:21
   if(s.m.skyrail?.riding){
     numbers.length=notices.length=pins.length=0;flash=0
     drawSkyrailHud(c,s,w,h,pad,touchscreen)
     return
   }
   if(s.prologue){
     notices.length=pins.length=0
     damage(s,stage,dt,options.damageFlash!==false)
     drawPrologueHud(s,stage,{c,w,h,zoom,pad,touchscreen,margin,plate,label,box,line,meter,diamond})
     return
   }
   if(s.m.skyrail?.riding){
     numbers.length=notices.length=pins.length=0;flash=0
     drawSkyrailHud(c,s,w,h,pad,touchscreen)
     return
   }
   const g=guide(s),on=s.m.gates.some(g=>g.on),chest=nearestChest(s),angle=stage.angle??.646
   const size=small||shallow?108:tv?152:175
   const cue=!full&&!s.lesson&&cadenceCue(s)
   if(!full&&options.sight!==false)sweepGuide(c,stage,s,zoom)
   if(!full&&options.sight!==false)cadenceGuide(c,stage,s,zoom,cue)
   if(pad&&!full&&options.sight!==false)aimGuide(c,s,stage,zoom)
   const arrowDue=damage(s,stage,dt,options.damageFlash!==false)
   stats(s,stage,showFPS,fps,cue)
   timer(s,g,on,angle)
   const injury=s.injuries?.at(-1)
   if(!full&&s.lesson){
     showLesson(c,s,stage,zoom,w,h,pad,touchscreen,plate,label,meter)
   }else if(!full&&s.practiceRoll>s.tick&&!s.channel){
     const y=cy-Math.min(86,h*.16)
     plate(cx-90,y-15,180,31,panel,aqua)
     label('翻滚 · 趁现在反击',cx,y,aqua,14,'center')
   }else if(!full&&!shallow&&!small&&injury&&s.tick-injury.at<56&&injury.level===s.floor&&s.p.hp>0){
     const y=margin+(s.voyage||s.tide||s.collector?.active||soulHint(s,pad,touchscreen)||s.m.twins?.ids.length&&twinHint(s)||s.tier>1&&s.foes.some(e=>e.hp>0&&e.intercept?.left)?134:83)
     plate(cx-115,y-15,230,30,'#251221e8','#eb7756')
     const hurt=s.injuries.filter(a=>a.level===s.floor&&s.tick-a.at<60)
     const damage=hurt.reduce((sum,a)=>sum+a.loss,0)
     const title=injury.reason+(hurt.length>1?'　'+hurt.length+' 击共':'')+' −'+damage
     label(title,cx,y,'#ffc59f',title.length>16?12:14,'center')
   }else
   if(!full&&!soulHint(s,pad,touchscreen)&&firstGuard(s)&&!s.landingLesson&&!s.readyAtLift&&!s.climbing&&!chest&&options.coaching&&!options.toast&&
       !(s.m.twins&&distance(s.m.twins,s.p)<=s.m.twins.r)&&!(g.d<5&&on)){
     const swing=s.foes.some(e=>e.hp>0&&e.wind&&e.tag!=='bow'&&distance(e,s.p)<enemies[e.tag][4]+.55)
     const retreat=on&&!s.foes.some(e=>e.hp>0&&distance(e,s.p)<7.1)
     const roll=touchscreen?'翻滚':pad?'按 B 翻滚':'按空格翻滚'
     const help=s.p.hp<s.p.max*.45&&s.p.med&&!s.p.heal?(touchscreen?'点药剂回血':pad?'按 Y 喝药':'按 Q 喝药'):
       (swing||arrowDue<31)&&!s.p.dash?(swing?'出红圈 · ':'来箭 · ')+roll:
       retreat?(touchscreen?'按住搜箱走向蓝门':pad?'按住 X 走向蓝门':'按住 V 走向蓝门'):
       touchscreen?'按住挥斩 · 锁敌连击':pad?'按住 RT · 锁敌连击':'按住 J · 锁敌连击'
     const y=cy-Math.min(82,h*.155),tone=swing||arrowDue<31?'#ffae81':retreat?aqua:gold
     plate(cx-103,y-18,206,36,panel,tone)
     label(help,cx,y,tone,15,'center')
   }else if(!full&&(s.p.batted>s.tick||s.p.guardEnd>s.tick)){
     const y=cy-Math.min(81,h*.15),win=s.p.batted>s.tick
     plate(cx-79,y-16,158,32,panel,win?gold:aqua)
     label(win?'弹反成功 · +26':'架势',cx,y,win?gold:aqua,15,'center')
   }else if(!full&&arrowDue<48&&!s.p.roll&&s.p.hp>0){
     const y=cy-Math.min(92,h*.14),color=arrowDue<14?'#ff846b':'#ffcd74'
     const action=s.p.grip===8&&!(s.p.guardReady>s.tick)?(pad?'松 RT 弹反':'松主攻弹反'):s.p.dash?'横移':pad?'B 翻滚':touchscreen?'翻滚':'空格翻滚'
     plate(cx-82,y-15,164,33,panel,color)
     label('来箭 · '+action,cx,y,color,14,'center')
     meter(cx-68,y+13,136,3,Math.min(1,arrowDue/43),color)
   }else if(!options.touch&&!full&&options.coaching&&!s.landingLesson&&!soulHint(s,pad,touchscreen)&&!twinHint(s)&&!s.spar&&!s.rite&&!s.readyAtLift&&!options.toast&&!(g.d<5&&on))coach(s,stage,g,on,chest)
   if(!full&&!s.spar)drawMap(s,w-margin-size/2,margin+size/2,size,angle,false,pad)
   notices=notices.filter(n=>(n.life-=dt)>0).slice(0,shallow?2:4)
   notices.forEach((n,i)=>{
     const y=margin+size+24+i*28,x=w-margin
     c.globalAlpha=clamp(n.life*4)
     if(n.icon){
       plate(x-150,y-13,150,26,'#081423da','#354c5f',3)
       pixel(c,n.icon,x-134,y,19)
     }
     label(n.text,x-8,y,n.color,14,'right',!n.icon)
     c.globalAlpha=1
   })
   if(!options.touch)abilities(s,chest&&(!chest.royal||floorCleared(s)))
   prompt(s,chest,g,on,options.touch)
   if(full){
     box(0,0,w,h,'#0208178f')
     pins.length=0
     drawMap(s,cx,cy,Math.min(h*.89,w*.93,740),angle,true,pad)
   }
 }
 return {draw,events,pick,reset(){pins.length=0;notices=[];numbers=[];flash=0}}
}

