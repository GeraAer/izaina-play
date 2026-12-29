import {scoreHits,comboBuffer} from './impact.js'
import {seaArts,artRank} from './sea-arts.js'
import {escorting,convoyDirection} from './caravan.js'
import {createPrologue,prologueTarget,prologueDirection,prologueResult} from './prologue.js'
import {railStart,timetable,railwayUI} from './ui/railway.js'
import {stations,stationOpen,ticketOpen} from './railway.js'
import {scoutPanel,bindScouts} from './ui/scouting.js'
import {oathStatus} from './oaths.js'
import {ports as islands,nextRoute,tideName,lightIds} from './tide.js'
import {chapters,enemiesAtSea,atSea,benefits,letters} from './voyage.js'
import {matchStyle} from './weapons.js'
import {disciplineKinds,disciplines,disciplineBit} from './discipline.js'
import {dispatchFates,promoted,promotionText} from './dispatch.js'
import {vests,vestRewards} from './vest.js'
import {followRoute} from './streams.js'
import {beacon as objectiveBeacon,climbInput} from './wayfinding.js'
import {guide as exitGuide,nearestChest} from './sim.js'
import {assisted} from './gamepad.js'
import {reactions} from './reactions.js'
import {lesson} from './ui/instinct.js'
import {racers} from './racer.js'
import {navModes,nextNav} from './wayfinding.js'
import {buddies} from './buddies.js'
import {buddyBlocks} from './buddy-view.js'
import {sprite} from './ui/armory-art.js'
import {weapons,weaponInput,kinds} from './weapons.js'
import {provingGround,tickSpar} from './proving.js'
import {armoryPanel,bindArmory,weaponIcon} from './ui/armory.js'
import {planRoute} from './routes.js'
import {variants} from './route-seeds.js'
import {shifts} from './shifts.js'
import {graphicsDefaults,frameLimit,frameOptions,nextFrame,FrameBudget} from './pacing.js'
const budget=new FrameBudget()
let cap=graphicsDefaults(localStorage)
import {ledger} from './ui/ledger.js'
import {keepsakes} from './keepsakes.js'
import {wardens,villageWardens} from './wardens.js'
import {contract} from './hunts.js'
import {contractsPanel,bindContracts} from './ui/contracts.js'
import {catalysts} from './catalysts.js'
import {estate,expedition,trade,settle,jobs,warrantReward} from './estate.js'
import {styles,affixes} from './forge.js'
import {enchantments,enchantTitle} from './enchant.js'
import {enchantPanel,bindEnchant} from './ui/enchant.js'
import {FLOORS} from './floors.js'
import {enterVillage,forgePanel,villageMap} from './village.js'
import {threatProfile} from './threat.js'
import {marketPanel,bindMarket} from './ui/market.js'
import {Stage} from './render.js'
import {display,clock} from './hud.js'
import {step,create,input,HZ,summary,value,kits,createDuo,stepDuo} from './sim.js'
import {snapshot,discard,resume} from './resume.js'
import {createPartyClient} from './party-client.js'
import {recordRaid,reviewShot} from './review.js'
import challenge from './ui/challenge.js'
import {campMenu,loadoutPanel,bindLoadout,squadPanel,squadRefresh,bindSquad} from './ui/camp.js'
import {createGamepad} from './gamepad.js'
import {controllerEntry} from './ui/entry.js'
import {downloadReport} from './ui/card.js'
import {calibrationPanel,bindCalibration} from './ui/calibrate.js'
import {createSound} from './sound.js'
import {packCoat} from './ui/pack-coats.js'
import {packFrame,mountPack,packReport} from './ui/pack.js'
import {gearInput,pieces,locker} from './satchel.js'
import {pixelMarkup} from './ui/pixels.js'
import {demoSeed,shot,director} from './director.js'
import {bag,tiers,panelMarkup} from './ui/panels.js'
import {relicReady,relicInput,canPromptRelic} from './relics.js'
import {relicPanel,bookPanel,bindBook,relicInventory,relicReport,relicGuide} from './ui/relics.js'
import {silverRun,silverResult,silverPanel,silverTitle,silverRules} from './ui/silver.js'
const $=s=>document.getElementById(s),dlg=$('modal'),panel=$('panel'),hud=display($('hud'))
let stage,user=null,mode='rush',tier=1,state='lobby',s,ticket,log=[],pointer=null,keys=new Set(),taps=new Set(),map=false,paused=false,showFPS=localStorage.fps==='1',freeze=false
const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
const preferences={volume:.8,music:.55,sfx:.8,assist:true,vibration:true,sight:true,shake:motion,damageFlash:motion,muted:false,layout:'auto',coaching:true}
try{Object.assign(preferences,JSON.parse(localStorage.mineSettings||'{}'))}catch{}
const entry=controllerEntry(dlg)
let television=false,hasPad=false
function layout(){
 television=preferences.layout==='tv'||preferences.layout==='auto'&&hasPad
 document.body.classList.toggle('tv',television)
}
layout()
const audio=createSound(preferences)
const strikes=comboBuffer()
let kit='standard',room=null,active=null,saveProblem=false
let duoLog=[],review=null,special=null,drill=null,showSticks=null
let settleUntil=0
let guestPages=0,offeredSlot=-1,marketScene=null,shopping=false
let guest={estate:estate(),level:0,coins:0},guestRaids=0
const home=()=>user?.estate?user:guest
const archive=()=>user?.pages??guestPages
const coop=createPartyClient({
 controls:()=>state==='run'&&s?.players&&!paused&&!dlg.open&&s.p.hp>0?controls():null,
 onRoom(r){
   const reopen=room?.code!==r.code||room?.host!==r.host
   room=r;renderMenu()
   if(dlg.open&&$('squadPanel')){if(reopen)squad();else squadRefresh(r)}
 },
 onStart({seed,levels,slot,members}){
   if(dlg.open)close()
   room=null;state='run';paused=false;active=ticket=null;duoLog=[]
   s=createDuo(seed,levels);s.p=s.players[slot];s.names=members.map(m=>m.name)
   startScreen();audio.cue('start')
   toast('两人都进入蓝门即可撤离 · 靠近倒地队友 2 秒可救援')
 },
 onFrame(pair,fast){
   duoLog.push(pair[0],pair[1])
   if(!fast){stage.capture();pairedAt=performance.now()}
   stepDuo(s,pair);s.ping=Math.round(coop.ping||0)
   if(!fast)effects()
 },
 onFinish(data){
   room=null
   if(state==='run'&&s.players){s.done=data.done;end(data)}
   else renderMenu()
 },
 onLost(msg){
   room=null
   if(state==='run'&&s.players){s.done='abandon';end({done:'abandon',reason:msg,saved:false})}
   else{renderMenu();if($('squadPanel')&&dlg.open)squad();toast(msg)}
 },
 onStatus:toast
})
const pad=createGamepad({
 village:event=>village?.control(event),
 pause,inventory,navigate,follow:followTrail,swap:quickSwap,inParty:()=>!!s?.players,
 back(){if(dlg.open)backPanel();else if(state==='demo')exitCinema()},
 map(){if(s?.prologue){inventory();return}map=!map},
 zoom(delta){stage.zoom=Math.min(1.46,Math.max(.73,stage.zoom+delta))},
 onConnection(active){hasPad=active;layout();if($('connected'))$('connected').textContent=active?'已连接':'未连接'},
 entry:entry.open,notify:toast,wake:()=>audio.unlock(),change(){pointer=null;keys.clear();taps.clear();strikes.clear()},
 ui:kind=>audio.cue(kind),assist:preferences.assist,vibration:preferences.vibration,
 moveZone:preferences.moveZone,aimZone:preferences.aimZone
})
let last=performance.now(),acc=0,t=0,frameAvg=48,toastID,nextPaint=0,pairedAt=0
function toast(msg){
 const target=dlg.open?$('pkMessage')||$('modalNotice'):$('hint')
 clearTimeout(toastID)
 $('hint').textContent=$('modalNotice').textContent=''
 target.textContent=msg
 toastID=setTimeout(()=>target.textContent='',3700)
}
import {localCareer} from './local-career.mjs'
const api=localCareer(localStorage)
function saveSettings(){
 localStorage.mineSettings=JSON.stringify(preferences)
 audio.configure(preferences);pad.configure(preferences)
}
const stat=(name,val)=>'<div class="stat"><span>'+name+'</span><b>'+val+'</b></div>'
function open(title,html){
 entry.dismiss(false)
 $('modalNotice').textContent=''
 showSticks=null
 panel.innerHTML=panelMarkup(title,html)
 if(!dlg.open){dlg.showModal();audio.cue('open')}
 dlg.scrollTop=0
}
function close(){
 if(state==='lobby'&&$('wardrobe'))renderMenu()
 entry.dismiss(false);showSticks=null
 $('auth')?.reset()
 dlg.close();paused=false;keys.clear();taps.clear();strikes.clear();last=performance.now();nextPaint=0;budget.reset();audio.cue('back')
}
function backPanel(){
 if($('packRoot')?.onPackBack?.())return
 if($('packLog')?.getAttribute('aria-expanded')==='true'){$('packLog').click();return}
 if(state==='end'&&performance.now()<settleUntil&&pad.active)return
 if(state==='end'&&$('return')?.hasAttribute('aria-busy'))return
 if(entry.dismiss())return
 if($('artBack')){$('artBack').click();return}
 if($('leaveGate')){$('leaveGate').click();return}
 if($('am-back')){$('am-back').click();return}
 if($('laterRelic')){$('laterRelic').click();return}
 if($('drillBack')){$('drillBack').click();return}
 if($('ledgerBack')){$('ledgerBack').click();return}
 if($('huntsBack')){$('huntsBack').click();return}
 if($('enchantBack')){$('enchantBack').click();return}
 if($('marketBack')&&village){close();return}
 if($('marketBack')){$('marketBack').click();return}
 if($('bookBack')){$('bookBack').click();return}
 if($('silverBack')){$('silverBack').click();return}
 let restore
 if(showSticks){settings();restore=$('calibrate')}
 else if(state==='run'&&paused&&($('kb')||$('assist'))){
   const button=$('kb')?'guideBook':'tune'
   pausePanel();restore=$(button)
 }else{close();return}
 if(pad.active)restore.dataset.padRestore=''
 restore.focus()
}
$('close').onclick=backPanel
dlg.oncancel=e=>{e.preventDefault();backPanel()}
dlg.onclose=()=>{if(!dlg.open&&state==='end')lobby()}
function useProfile(data){
 user=data.user;active=data.active||null
 if(active){tier=active.tier;mode=active.mode}
 kit=user?localStorage.getItem('mine.kit.'+user.name):'standard'
 if(!Object.hasOwn(kits,kit)||kits[kit].cost>(user?.coins||0))kit='standard'
 renderMenu()
 
}
// Route preference is a UI hint only. Never change the replay, ticket or equipment.
let plan=0,trailWeapon=null
const trailLabels=['远征图','登金梯','救伙伴','夜班线','打首领','找宝箱','挑战台','夺行囊','熔枷炉','风帆线','紫灯追魂']
function tripRows(e){
 const own=id=>e.arsenal.includes(id)
 return [
   [0,4,'自由搜寻','蓝门开启后，进圈守满 3 秒。想多带一箱，随时可以离开。'],
   [1,e.target??24,'登金梯 · 5F 命名神器',e.target==null?'赤曜君王还守着最后一箱。':'登顶击败君王，开秘藏完成誓约，带回'+weapons[e.target].name+'。'],
   ...(e.progress.wins?[[7,44+(e.rivalTarget||1),'截击矿工 · 1F','对手也在搜箱。截住归途、拾取行囊，夺走对方的招牌武器。']]:[]),
   [8,own(48)?49:48,'熔枷炉 · 3F','踩阀导流，烧断炉链。救铸匠开金梯，或冒险再铸一枚神印。'],
   [9,own(50)?51:50,'风帆索道 · 4F','搭乘风帆接回悬空的矿工。返航走避风港，或驶入风暴找三道晶印。'],
   [6,([33,34,35,36].find(id=>!own(id))??33),'工匠台 · 4 件兵器','找到橙色菱形，在工匠台前启动挑战。躲潮、射蕨、借火或截梭。'],
   [4,10,'本层首领 · 夺王箱','找首领，战胜后再开秘藏。同一局击败两层首领可带回万灯。'],
   [2,13,'出发救援 · 2F 起','上楼后找到补给台，清掉守卫，带回一位新伙伴。'],
   [3,32,'第十盏灯 · 3F 至 5F','去三层接班，把光带到顶层。走完夜班，取回夜班·归灯。'],
   [5,8,'短线掘金 · 附近宝箱','搜完一箱继续寻下一箱。优先找精英，清掉它再搜箱能拿两件武器。']
 ]
}
let spin=0
function dressing(id=home().estate.vest||1){
 if(state!=='lobby'||room||active||freeze)return
 const e=home().estate,own=n=>!!(e.wardrobe&1<<(n-1)),wear=e.vest===id,v=vests[id]
 const rows=vests.slice(1).map((o,i)=>{
   const n=i+1
   return '<button data-vest="'+n+'" aria-pressed="'+(n===id)+'" style="--tone:'+o.color+'"><i>0'+n+'</i><b>'+o.name+'</b><small>'+(e.vest===n?'穿戴中':own(n)?'可穿戴':'未获得')+'</small></button>'
 }).join('')
 open('防具间','<section id="wardrobe" style="--tone:'+v.color+'"><div class="hanger"><header><b>防具间</b>　'+vests.slice(1).filter((_,i)=>own(i+1)).length+' / 8</header><div class="rack">'+rows+'</div><h3>'+v.name+'</h3><p>'+v.desc+'</p><p class="pattern">'+(own(id)?'来历':'获取')+'　'+v.condition+'</p><footer><button id="leaveVest">返回</button><button id="turnVest" aria-pressed="'+(spin===Math.PI)+'">转身</button><button id="wearVest" class="primary" '+(own(id)?'':'disabled')+'>'+(wear?'换回矿服':own(id)?'穿戴':'待解锁')+'</button></footer></div></section>')
 stage.preview(kit,e.style,e.weapon,id)
 for(const btn of panel.querySelectorAll('[data-vest]'))btn.onclick=()=>dressing(+btn.dataset.vest)
 $('leaveVest').onclick=()=>{close();$('tailor').focus()}
 $('turnVest').onclick=()=>{spin=spin?0:Math.PI;$('turnVest').setAttribute('aria-pressed',String(!!spin))}
 $('wearVest').onclick=()=>transact({type:'vest',id:wear?0:id},$('wardrobe'),()=>{close();$('go').focus()})
 panel.querySelector('[data-vest="'+id+'"]').focus({preventScroll:true})
}
$('tailor').onclick=()=>{spin=0;dressing()}
function deepBrief(){
 const e=home().estate
 const rewards=[42,43,44].map((id,i)=>'<article>'+weaponIcon(id,68)+'<div><strong>'+weapons[id].name+'</strong><b>　'+['点亮两灯','点亮五灯','击败吞钟巨鲸'][i]+'</b><p>'+['留珠布阵，唤潮引爆','张开水墙，让飞矢折返','砸出三声钟鸣，连中增伤'][i]+'　'+(e.arsenal.includes(id)?'已入库':'未带出')+'</p></div></article>').join('')
 const chart=islands.map(([name,kind,hint,benefit],i)=>'<div class="'+((i===2?e.whales:e.lampLog&1<<i)?'lit':'')+'" title="'+hint+' · '+benefit+'"><small>'+kind+'</small> '+name+'</div>').join('')
 open('盐灯沉城','<section id="skyBrief" class="deepBrief"><div class="skyTicket"><b>潮汐图　'+lightIds.filter(i=>e.lampLog&1<<i).length+' / 7 灯</b><span>猎鲸 '+e.whales+' 次　 T'+tier+'　'+(mode==='rush'?'04:00':'20:00')+'</span></div>'+
 '<p>那年海水漫过钟楼，最后一个守夜人把自己的名字刻进鲸骨。如今每逢退潮，七座灯塔还在等他归来。</p>'+
 '<div class="deepChart">'+chart+'</div><p>从码头出发，到塔心互动。亮一灯可撤离，三灯唤醒巨鲸。'+(mode==='rush'?'速掘限时四分钟，初访可回营选标准。':'标准航程二十分钟。')+'</p>'+rewards+
 '<div class="row"><button id="toSky">坠星号</button><button id="toPort">回营</button><button id="submerge" data-pad-default class="primary">潜入沉城</button></div></section>')
 $('toSky').onclick=()=>{close();skyBrief()}
 $('toPort').onclick=close
 $('submerge').onclick=()=>{if(!shopping&&!freeze&&!active&&!room){close();begin(false,2)}}
 $('submerge').focus({preventScroll:true})
}
function artPage(i=0){
 const a=seaArts[i],e=home().estate,n=artRank(e,i)
 const current=seaArts.map((t,j)=>'<button type="button" data-teach="'+j+'" style="--ink:'+t.color+'" aria-pressed="'+(j===i)+'">'+weaponIcon(38+j,56)+'<strong>'+t.name+'</strong><small>'+['待领悟','已掌握','已进阶'][artRank(e,j)]+'</small></button>').join('')
 open('船员的战技','<section id="artLog" style="--ink:'+a.color+'"><div id="artList">'+current+'</div><h3>'+enemiesAtSea[i]+'　·　'+a.name+'</h3><p>'+a.challenge+'</p>'+
   '<div class="folio"><b>领悟</b><p>'+a.effect+'</p><b>进阶</b><p>'+a.mastery+'</p></div>'+
   '<p>'+(n===2?'已精通，正式单人出击时自动生效。':n?'携带遗技去 T2 或更高难度，再次破招、击败对手并撤离，即可进阶。':'远航破招后当场领悟，击败对手并撤离即可永久掌握。正式单人出击时自动生效。')+'</p>'+
   '<button type="button" data-pad-default class="primary" id="artBack">返回航线图</button></section>')
 for(const item of panel.querySelectorAll('[data-teach]'))item.onclick=()=>artPage(+item.dataset.teach)
 $('artBack').onclick=()=>{skyBrief();const focus=panel.querySelector('[data-art="'+i+'"]');focus.dataset.padRestore='';focus.focus()}
 const select=panel.querySelector('[data-teach="'+i+'"]')
 select.dataset.padRestore='';select.focus({preventScroll:true})
}
function skillLetter(run){
 if(!run?.seaArts)return ''
 const e=home().estate,{caught=0,mastery=0}=run.seaArts
 const rows=seaArts.map((art,i)=>{
   const rank=artRank(e,i)
   if(!(caught&1<<i)&&!rank)return ''
   const text=mastery&1<<i?'进阶待撤离':!rank?'初悟待撤离':rank===2?'进阶':'掌握'
   return '<p><b style="color:'+art.color+'">'+art.name+' · '+text+'</b>　'+art.effect+(rank===2||mastery&1<<i?' '+art.mastery:'')+'</p>'
 }).join('')
 return rows?'<div class="folio">'+rows+'</div>':''
}
function skyBrief(){
 const e=home().estate
 const stations=chapters.map((name,i)=>{
   const b=e.skyLog&(1<<i),w=weapons[38+i],a=seaArts[i],n=artRank(e,i)
   return '<article>'+weaponIcon(w.id,78)+'<div><b>0'+(i+1)+'　'+name+'</b><p>'+enemiesAtSea[i]+'　·　<strong>'+w.name+'</strong></p><small>'+(b?letters[i]:['躲双炮，诱舰长撞墙，打碎背甲。','翻滚穿金线，等裁缝坠地再抢攻。','钻进光环，引落星击穿王冠。'][i])+'</small></div><button class="shipArt" data-art="'+i+'" style="--ink:'+a.color+'"><strong>'+a.name+' ›</strong><small>'+['学破招','已掌握','精通'][n]+'</small></button></article>'
 }).join('')
 open('坠星号 · 浮空远航','<section id="skyBrief"><div class="skyTicket"><b>第 '+(e.voyages+1)+' 次归航</b><span>T'+tier+'　 /　'+(mode==='rush'?'04:00':'20:00')+'</span></div>'+
 '<p>今晚，矿井上空驶来一艘无人驾驶的船。舱里有一颗会敲门的星星。</p>'+
 stations+'<p>每战后进蓝门带走武器，或选航标继续。沉船失去本趟新装备。</p>'+
 '<p class="skyHold">携带 '+weapons[e.weapon].name+' · '+(catalysts[e.catalyst]?.name||'未装矿心')+' · '+kits[kit].name+(kits[kit].cost?' · 押金 '+kits[kit].cost:'')+' · 不计悬赏与晋级</p>'+
 '<div class="row"><button id="deepSea">盐灯沉城</button><button id="stayHome">回营整备</button><button class="primary" data-pad-default id="setSail">解缆出航</button></div></section>')
 for(const item of panel.querySelectorAll('[data-art]'))item.onclick=()=>artPage(+item.dataset.art)
 $('deepSea').onclick=()=>{close();deepBrief()}
 $('stayHome').onclick=close
 $('setSail').onclick=()=>{if(!shopping&&!freeze&&!active&&!room){close();begin(false,true)}}
 $('setSail').focus({preventScroll:true})
}
$('airship').onclick=skyBrief
function trailPicker(){
 const e=home().estate,rows=tripRows(e)
 const help=pad.active?'选路线后按住 X 跟随，按下左摇杆更换。':'ontouchstart' in window?'在地图上点选目标，按住搜箱寻路。':'按住 V 跟随，G 换路线，H 回蓝门。'
 const focus=plan===10?0:plan
 const bounty=e.revenant?'<button id="soulRoute">'+weaponIcon(e.revenant.id,42)+'<span>紫灯追魂 · '+weapons[e.revenant.id].name+'</span><small>1F　胜出带回 +3 碎晶</small></button>':''
 open('远征地图',bounty+scoutPanel(rows,e,focus,help))
 if(bounty)$('soulRoute').onclick=()=>{plan=10;trailWeapon=null;close();renderMenu();$('go').focus()}
 bindScouts(panel,rows,e,focus,id=>{
   close()
   if(id===10)return skyBrief()
   if(id===11)return deepBrief()
   trailWeapon=null;plan=id;renderMenu();$('go').focus()
   toast(navModes[plan]+' · '+(pad.active?'按住 X 跟随':'进矿后沿指引前进'))
 })
}
$('trail').onclick=trailPicker
let settledIn=localStorage.getItem('mine.showCamp')==='1'
$('openCamp').onclick=()=>{
 settledIn=true
 try{localStorage.setItem('mine.showCamp','1')}catch{}
 renderMenu();$('go').focus({preventScroll:true})
}
function renderMenu(){
 if(state!=='lobby')return
 const shown=room?'standard':active?.kit||kit
 campMenu({user,kit:shown,kits,room})
 const current=room?undefined:active?active.expedition?.weapon:home().estate.weapon
 stage.preview(shown,room?undefined:(active?.expedition?.style??home().estate.style),current,room?0:active?active.expedition?.vest||0:home().estate.vest)
 $('visitHome').disabled=!!(room||active)
 village?.refresh(home(),tier,shown)
 $('openPack').disabled=!!(active||room)
 $('tailor').disabled=!!(active||room)
 $('tailor').classList.toggle('worn',!!home().estate.vest)
 const vault=home().estate,arms=$('arms')
 const simple=!settledIn&&!active&&!room&&!vault.progress.wins&&!user?.raids&&!guestRaids&&!vault.revenant
 $('lobby').classList.toggle('arrival',simple)
 if(simple){
   const mission=plan?tripRows(vault).find(row=>row[0]===plan):null
   const first=trailWeapon!=null?weapons[trailWeapon].source:mission?.[3]||'开箱挑一件遗物，守住蓝门 3 秒，把新武器带回家。'
   $('firstBrief').innerHTML='<b>'+(trailWeapon!=null?'追寻 · '+weapons[trailWeapon].name:mission?mission[2]:'第一次下井')+'</b><span>速掘　04:00</span><p>'+first+'</p>'
 }
 const history=$('lastNight')
 history.hidden=!!(active||room)
 history.innerHTML=weaponIcon(24,48)+'<b>序章　封灯之夜</b><span>'+(localStorage.getItem('mine.train.home')?'重温往事':'亲历神器失落之夜')+'　›</span>'
 const train=$('railStation')
 train.disabled=!!(room||active)
 train.classList.toggle('available',stations.some((_,i)=>stationOpen(vault,i)&&!ticketOpen(vault,i)))
 train.title='接回失踪乘客 · 修好汽笛号'
 const banner=$('gearSummary')
 banner.hidden=!!(room||active)
 if(!banner.hidden){
   const items=[['流派',styles[vault.style].name],['副手',weapons[vault.offhand].name],['防具',vests[vault.vest]?.name||'矿工服'],['随行',buddies[vault.buddy]?.[0]||'独行']]
   const icons=[pixelMarkup(styles[vault.style].icon),weaponIcon(vault.offhand),packCoat(vault.vest),pixelMarkup('partner')]
   banner.innerHTML=items.map(([kind,value],i)=>'<div aria-label="'+kind+' '+value+'">'+icons[i]+'<b>'+value+'</b></div>').join('')
 }
 arms.disabled=!!(room||active)
 const warrant=$('warrant')
 warrant.disabled=arms.disabled
 warrant.setAttribute('aria-pressed',String(!!vault.warrant))
 warrant.querySelector('span').textContent=vault.warrant?'猎杀中':'追猎令'
 warrant.title=vault.warrant?'已签 · 开第一箱惊动铁鸮 · 点击可取消':'高危委托 · 带回鸮眼留声弩'
 arms.innerHTML=armLine(current??0,vault.sealed?.length?'<span class="seal">待鉴定 × '+vault.sealed.length+'</span>':vault.arsenal.length+' / '+weapons.length)
 $('go').textContent=room?'返回小队':active?'继续探索':'进入矿井'
 const stone=$('stoneCase'),stoneType=catalysts[vault.catalyst]
 stone.disabled=!!(active||room)
 stone.style.setProperty('--stone',stoneType?.color||'#a5f2d7')
 stone.innerHTML=pixelMarkup(stoneType?.icon||'ore2')+'<span>'+(stoneType?.name||'矿心')+'</span>'
 stone.title=stoneType?stoneType.desc:'开箱后激活 · 任选一种特殊能力'
 $('trail').disabled=!!(room||active)
 if(trailWeapon!=null&&vault.arsenal.includes(trailWeapon)){trailWeapon=null;plan=0}
 if(plan===10&&!vault.revenant){plan=0;trailWeapon=null}
 if(plan===7&&!vault.progress.wins){plan=0;trailWeapon=null}
 $('trail').textContent=trailWeapon==null?trailLabels[plan]:'取武线'
 $('trail').title=trailWeapon==null?'选择探索目标':weapons[trailWeapon].name+' · '+weapons[trailWeapon].source
 $('trail').setAttribute('aria-pressed',String(plan!==0))
 $('airship').disabled=!!(room||active)
 $('demo').disabled=!!room
 const address=$('homestead'),e=home().estate
 address.disabled=!!(room||active)
 address.innerHTML=pixelMarkup('chest')+'集市'+(jobs(e).some(j=>!j.claimed&&j.current>=j.target)?'<i></i>':'')
 if(!room&&!active&&e.contract!=null){
   const c=contract(e.contract)
   $('go').textContent='出发 · '+c.name
 }
 if(!room&&!active&&vault.warrant)$('go').textContent='出发 · 猎铁鸮'
 address.title='流派与词条 · 商人交易 · 安全员赎回'
 $('loadout').disabled=!!(room||active)
 $('squad').disabled=!!active;$('squad').textContent=silverTitle
 $('account').textContent='本机仓库'
 $('status').textContent=user?('单人 · 银币 '+user.coins+' · 锻造 +'+user.level+' · 撤离 '+user.wins+' 次'):'正在读取本机存档'
 if(active)$('status').textContent='有未完成的探索 · 两小时内可从这台设备继续'
 if(room)$('status').textContent='小队 '+room.code+'　·　'+(room.ready?'已准备':'等待准备')
 $('tiers').innerHTML=tiers(room?1:tier,user?.tier||1)
 if(room||active)for(const b of document.querySelectorAll('[data-tier]'))b.disabled=true
 document.querySelectorAll('[data-mode]').forEach(b=>{
   b.disabled=!!(room||active)
   const on=b.dataset.mode===(room?'rush':mode)
   b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))
 })
}
const banner=document.createElement('div')
banner.id='lootWeapon';banner.hidden=true;document.body.append(banner)
let nextGear=null,gearTaps=0
let offeredWeapon=null,lastWeapon=null,lootTimer,previousWeapon,pendingWeapon=null
function heartRack(id=home().estate.catalyst??0){
 const e=home().estate,own=n=>!!(e.hearts&(1<<n)),g=catalysts[id],equipped=e.catalyst===id
 const line=catalysts.map((o,n)=>'<button data-heart="'+n+'" style="--spark:'+o.color+'" aria-pressed="'+(n===id)+'">'+pixelMarkup(o.icon)+'<b>'+o.name+'</b><small>'+(n===e.catalyst?'已装入':own(n)?'已点亮':'可使用')+'</small></button>').join('')
 open('矿心匣 · '+catalysts.filter((o,n)=>own(n)).length+' / '+catalysts.length,'<div id="rockCase">'+
 '<p>任选一颗装入。开出第一箱就会激活，成功撤离可点亮图鉴。</p>'+
 '<div class="rocks">'+line+'</div><section style="--spark:'+g.color+'">'+pixelMarkup(g.icon)+
 '<div><b>'+g.name+'</b><p>'+g.desc+'</p><small>'+(own(id)?g.story:'带回矿心后，解开它的来历。')+'</small></div></section>'+
 '<div class="row"><button id="heartBack">返回</button><button class="primary" data-pad-default id="installHeart">'+(equipped?'卸下矿心':'装入 · '+g.name)+'</button></div></div>')
 for(const b of panel.querySelectorAll('[data-heart]'))b.onclick=()=>{
   const scroll=dlg.scrollTop
   heartRack(Number(b.dataset.heart))
   dlg.scrollTop=scroll
 }
 $('heartBack').onclick=close
 $('installHeart').onclick=()=>transact({type:'catalyst',id:equipped?null:id},$('rockCase'),()=>{close();$('go').focus()})
 panel.querySelector('[data-heart="'+id+'"]').focus({preventScroll:true})
}
$('stoneCase').onclick=()=>heartRack()
function rivalMenu(n){
 const id=n-44,r=racers[id],e=home().estate
 const active=e.rivalTarget===id
 open('收集对手武器','<section id="rivalCard"><div class="fit-main">'+weaponIcon(n,62)+'<span>'+r.title+' · '+r.name+'</span><strong>'+r.weapon+'</strong></div>'+
 '<p>完成首次撤离后，竞争矿工会来一层抢箱。先开自己的第一箱，再按指引截击。对方开锁需要三秒，夺货后会跑回绳索。命中可以打断攀绳。</p><p><b>'+['','举锤时正面挡箭，绕到背后打断。','横移躲开三线分叉弩，再追上疾跑的阿翎。','药瓶会炸两次，避开毒雾，把她引出治疗圈。'][id]+'</b></p>'+
 '<p>击败后贴近行囊拾取武器，撤离才会入库。标记后每次进矿都能遇到这个对手，直到带回武器或改回随机。</p><div class="row"><button id="rivalBack">返回</button><button id="markRival" class="primary" data-pad-default '+(e.progress.wins?'':'disabled')+'>'+(e.progress.wins?active?'沿路线截击':'标记 '+r.name:'先成功撤离一次')+'</button>'+(active?'<button id="unmark">随机</button>':'')+'</div></section>')
 $('rivalBack').onclick=()=>armory(n)
 const choose=()=>{plan=7;trailWeapon=n;close();renderMenu();$('go').focus()}
 $('markRival').onclick=()=>active?choose():transact({type:'rival',id},$('rivalCard'),choose)
 if(active)$('unmark').onclick=()=>transact({type:'rival',id:0},$('rivalCard'),()=>{plan=0;trailWeapon=null;close();renderMenu()})
}
function warrantMenu(){
 const e=home().estate,armed=e.warrant,w=weapons[37]
 open('讨债人 · 铁鸮','<section id="warrantCard"><div class="w-contract">'+weaponIcon(w.id,106)+'<div><b>'+(e.arsenal.includes(37)?'已收藏':'首次猎获')+' · '+w.name+'</b><p>'+w.desc+'</p></div></div>'+
 '<p>「别让它听见箱盖声。」矿工在井口留下一枚刻着爪痕的银币。</p>'+
 '<p><strong>签令后</strong>，开第一箱会引来铁鸮。它会追上楼，每开一箱升一阶，最高四阶。<strong>离开红线</strong>，等银币亮起再反击。震荡可击碎两片甲，三片全碎后猛攻核心。</p>'+
 '<p>守住蓝门即可脱身，每阶得 1 碎晶。击败再撤离，改得 5 至 11 碎晶和专属弩。阵亡会失去本次猎获。</p>'+
 stat('猎杀带回 / 带货脱身',e.owlKills+' / '+e.escapes)+stat('最高猎获',e.highestPursuit?e.highestPursuit+' 阶':'尚未猎获')+
 '<p>签令持续有效，随时可回营撕掉。仅单人探索生效。</p><div class="row"><button id="cancelWarrant">返回</button><button class="primary" data-pad-default id="signWarrant">'+(armed?'撕掉追猎令':'签下追猎令')+'</button></div></section>')
 $('cancelWarrant').onclick=close
 $('signWarrant').onclick=()=>transact({type:'warrant',id:!armed},$('warrantCard'),()=>{close();$('go').focus()})
 $('signWarrant').focus({preventScroll:true})
}
$('warrant').onclick=warrantMenu
function armLine(id,right){
 return weaponIcon(id,45)+'<b>武器库</b><span>'+weapons[id].name+'</span><small>'+right+'</small>'
}
function weaponDrop(id){
 const w=weapons[id],red=w.grade===3
 if(!red)lastWeapon=id
 banner.style.setProperty('--t',red?'#ff8167':'#ffe29a')
 banner.innerHTML=weaponIcon(id,56)+'<div><b>'+(red?'未鉴定神器':'新武器')+' · '+w.name+'</b><small>'+(red?'守住蓝门，回武器库鉴定':pad.active?'按下右摇杆切换 · 撤离入库':'R 切换 · 背包换装 · 撤离入库')+'</small></div>'
 clearTimeout(lootTimer);banner.hidden=false
 lootTimer=setTimeout(()=>banner.hidden=true,s.novice&&!s.voyage&&!s.kills.some(Boolean)?1190:3450)
}
function followTrail(run){
 if(run.prologue)return prologueDirection(run)
 if(run.m.skyrail?.riding)return null
 if(!run.armory||run.spar)return null
 if(escorting(run))return convoyDirection(run)
 if(run.tide?.task&&run.nav===run.tide.task.id+10)return null
 if(!run.nav)run.exitIntent=run.m
 const target=objectiveBeacon(run)
 if(target?.kilnManual||run.m.skyrail?.riding)return null
 if(run.nav&&run.artifact==null&&!target)return null
 if(run.questWeapon===41&&run.m.twins?.phase!=='idle')return null
 if(run.nav===10&&!run.tide&&run.m.revenant&&!['idle','drop','away'].includes(run.m.revenant.phase))return null
 if(run.nav===6&&run.m.trials?.some(c=>c.phase==='active'))return null
 const lock=run.m.lock
 if(lock&&target?.flight===lock.stair&&!lock.flare){
   return followRoute(run,{room:lock.stair.room,x:lock.x,z:lock.z,objective:'解开封印'})
 }
 const dir=followRoute(run,target||exitGuide(run).target)
 if(dir!=null&&run.nav&&!run.novice&&!run.voyage&&run.artifact==null){
   const hostile=run.foes.find(o=>{
     if(o.hp<=0||o.stun||!(o.tag==='elite'||o.tag==='boss')||!o.wind)return false
     const dx=o.x-run.p.x,dz=o.z-run.p.z
     return dx*dx+dz*dz<39&&dx*Math.sin(dir)+dz*Math.cos(dir)>.9
   })
   if(hostile){
     if(!run.hazardTip||run.tick-run.hazardTip>210){
       toast(pad.active?'重击来袭 · 摇杆走位或按 B 闪避':'重击来袭 · 自行走位或按空格闪避')
       run.hazardTip=run.tick
     }
     return null
   }
 }
 return dir
}
function releaseConvoy(){
 if(escorting(s)){s.leftConvoy=s.m.caravan;s.leftPhase=s.leftConvoy.phase}
}
function navigate(home=false){
 if(s?.prologue){toast(prologueTarget(s)?.objective||'守住末班车');return}
 if(state!=='run'||!s.armory||s.spar||s.artifact!=null)return
 releaseConvoy();
 s.marker=null;s.questWeapon=null
 if(s.tide){
   if(home&&!s.tide.count){toast('点亮任意一灯开启码头蓝门');return}
   s.nav=home?0:nextRoute(s)
   toast('潮汐图 · '+tideName(s.nav)+(s.nav>=10?' · '+islands[s.nav-10][1]:''))
   return
 }
 if(s.voyage){
   if(s.voyage.cleared!==s.floor||s.floor===3){toast(s.voyage.cleared===3?'带走星冕 · 进入蓝门':'击败'+enemiesAtSea[s.floor-1]+'开启蓝门');return}
   s.nav=home?0:((s.nav||0)+1)%4
   const port=s.voyage.ports[s.nav-1]
   toast(s.nav?port.name+' · '+benefits[port.n]:'蓝门撤离 · 守门 3 秒')
   return
 }
 s.nav=home===true?0:nextNav(s)
 s.exitIntent=s.nav?null:s.m
 toast('路线 · '+navModes[s.nav]+(s.nav===0?'　守门 3 秒':''))
}
function quickWeapon(){
 if(!s?.armory||!s.expedition)return
 const can=n=>n!=null&&n!==s.p.weapon&&s.armory.includes(n)
 if(can(lastWeapon))return lastWeapon
 if(can(previousWeapon))return previousWeapon
 if(can(s.expedition.offhand))return s.expedition.offhand
 return s.armory.find(can)
}
function quickSwap(){
 if(state!=='run'||!s.armory||dlg.open||paused||s.readyAtLift)return
 pendingWeapon=quickWeapon()
}
function takeSwap(id){
 previousWeapon=s.p.weapon;lastWeapon=null;banner.hidden=true;pendingWeapon=null
 return weaponInput(id)
}
function armory(id,fromPack=false){
 if(state==='run'&&s.prologue){inventory();return}
 const playing=state==='run',run=playing?s:null
 if(playing&&!run.armory||!playing&&(state!=='lobby'||room||active||freeze))return
 const info=home(),e=info.estate
 id??=playing?s.p.weapon:e.sealed[0]??e.weapon
 if(playing){keys.clear();taps.clear();strikes.clear();paused=true;backup()}
 banner.hidden=true
 open('武器库',armoryPanel(info,id,run))
 if(!playing)$('am-runes').onclick=()=>runeBook(id)
 if(!playing)$('am-buddies').onclick=()=>companions(id)
 const buy=(type,n)=>transact({type,id:n},$('armoryHub'),()=>armory(n))
 bindArmory(panel,info,id,run,{
   select(n){id=n},
   seek(n){
     if(playing||active||room)return
     close()
     if(n===54&&!home().estate.revenant){
       open('失影 · 回魂镰','<p>在一层紫灯前击败执灯魇，回到灯边再按一次互动。拿回失物时也能得到回魂镰，带出蓝门才能留住。</p><p>携带一件新发现的普通武器阵亡会留下紫灯。也可以先完成绿轨救人与金轨抢矿，带回护灯剑和开脉镐。两把都在仓库时，执灯魇会主动现身。</p><button data-pad-default class="primary" id="findRail">先去二层护车</button>')
       $('findRail').onclick=()=>{trailWeapon=home().estate.arsenal.includes(52)?53:52;plan=1;close();renderMenu();$('go').focus()}
       return
     }
     if(n>=52){
       trailWeapon=n;plan=n===54?10:1;renderMenu();$('go').focus()
       toast(n===54?'一层紫灯 · 空手追魂，先别开箱':'登上二层，金灯接车，岔道选'+(n===52?'绿轨救人':'金轨抢矿'))
       return
     }
     if(n>=48){
       trailWeapon=n;plan=n>=50?9:8
       renderMenu();$('go').focus()
       toast('取武 · '+weapons[n].name+'　'+weapons[n].source)
       return
     }
     if(n>=45)return rivalMenu(n)
     if(n>=42)return deepBrief()
     if(n===37)return warrantMenu()
     if(n>=38&&n<=40)return skyBrief()
     trailWeapon=n;plan=n===32?3:n>=33&&n<=36?6:1
     renderMenu();$('go').focus()
     toast('取武 · '+weapons[n].name+'　'+weapons[n].source)
   },
   fit(n){
     const i=matchStyle(weapons[n]),v=styles[i]
     const list=v.synergy.filter(i=>info.estate.owned[i]).map(i=>affixes[i].name)
     open(v.name+'套装','<div class="fit-main">'+weaponIcon(n,54)+'<span>主武器</span><strong>'+weapons[n].name+'</strong><small>'+weapons[n].skill+'</small></div>'+'<p>'+v.desc+'</p><p>'+v.tip+'</p>'+stat('装入已有词条',list.join(' · '))+
       '<p>替换当前主手、流派和词条，不花银币。剩余的推荐词条可去集市锻造。</p><button class="primary" id="takeFit" data-pad-default>一键穿戴</button><button id="cancelFit">返回武器库</button>')
     $('takeFit').onclick=()=>transact({type:'fit',id:n},panel,()=>armory(n))
     $('cancelFit').onclick=()=>armory(n)
   },
   offhand:n=>buy('offhand',n),track:n=>buy('track',n),identify:n=>transact({type:'identify',id:n},$('armoryHub'),()=>unseal(n)),
   equip(n){
     if(!playing)return buy('weapon',n)
     if(!s.armory.includes(n))return
     if(s.readyAtLift){pendingWeapon=n;close();toast('已选 '+weapons[n].name+' · 首次行动生效');return}
     pendingWeapon=n;close()
   },
   back(){
     if(playing&&fromPack){paused=false;inventory();$('packArms')?.focus();return}
     close()
     if(!playing)$('arms').focus()
   },
   trial(n){
     if(playing||active||ticket||room)return
     close();audio.unlock()
     state='run';drill=null;log=[];s=provingGround(n,e.style)
     startScreen();audio.cue('start')
   }
 })
}
const legends=[
 '最后的提琴手把弓留在风井。风过四弦，霜就爬上了矿王的甲。',
 '矿工把半轮熔铁浇在伤口上。等他抬起手，月亮从掌中升起。',
 '七座避雷塔只剩一根铜丝。横过剑锋，七盏井灯竟同时亮了。',
 '天炉熄灭那天，守火人分给孩子们每人一粒余烬。它们在等这一声召唤。',
 '小满用紫羽标出进矿的路，用蓝羽标出回家的路。两支箭从没分开。',
 '守桥人独自挡了九次落雷。第十次，他把雷声还给了井底的王。',
 '每一道刻痕都替一个人记住归途。刻到第六道时，影子先一步抵达。',
 '信使解开绳结，顺着上升的热风冲出矿井。那一夜，山下收到了九封信。'
]
function unseal(id){
 const w=weapons[id]
 open('命名神器 · '+w.name,'<section id="unseal"><div>'+weaponIcon(id,165)+'</div><blockquote>'+legends[id-24]+'</blockquote><h3>'+w.skill+'</h3><p>'+w.desc+'</p><aside>'+w.traits.map(t=>'<b>'+t+'</b>').join('')+'</aside><button id="am-back" class="primary" data-pad-default>已鉴定并装备 · 返回武器库</button></section>')
 $('am-back').onclick=()=>armory(id)
 $('am-back').focus({preventScroll:true});audio.cue('win')
}
function runeBook(selected){
 const e=home().estate
 const rows=reactions.map(([name,seq,desc,bonus,a,b],i)=>{
   const known=!!(e.engraved&1<<i),free=e.arsenal.includes(a)&&e.arsenal.includes(b)
   const label=free?'装上这套':'查看武器'
   return `<button data-pair="${i}" class="${known?'known':''}"><div>${weaponIcon(a)}${weaponIcon(b)}</div><span><strong>${name}</strong>　${seq}<small>${desc}</small><small>${known?'已刻印':'待带出'} · ${bonus}</small></span><i>${label}</i></button>`
 }).join('')
 open('元素刻印','<p>对同一个敌人连用两种攻击。按 R 或按下右摇杆切副手。触发反应并撤离，下一局起永久获得额外效果，间隔 3 秒。</p><div id="runeShelf">'+rows+'</div><button id="am-back">返回武器库</button>')
 $('am-back').onclick=()=>{armory(selected);$('am-runes')?.focus()}
 for(const b of panel.querySelectorAll('[data-pair]'))b.onclick=()=>{
   const [a,c]=reactions[Number(b.dataset.pair)].slice(4)
   if(!e.arsenal.includes(a)||!e.arsenal.includes(c)){armory(e.arsenal.includes(a)?c:a);return}
   transact({type:'pair',id:Number(b.dataset.pair)},$('runeShelf'),()=>armory(a))
 }
}
const buddyIcons=[]
function companions(selected){
 const e=home().estate
 const cards=buddies.map(([name,skill,detail,color],n)=>{
   const active=e.buddy===n,free=!!(e.rescued&1<<n)
   const picture=buddyIcons[n]??=sprite(n,true,buddyBlocks(n))
   return `<button data-buddy="${n}" style="--c:${color}" ${free?'':'disabled'} aria-pressed="${active}" ${active?'data-pad-default':''}>
      <img src="${picture}" alt=""><span><b>${name} · ${skill}</b><small>${detail}</small></span><i>${active?'随行 · 收起':free?'带上':n===5?'调车站 · 早班铃':n+1+'F 待救援'}</i></button>`
 }).join('')
 open('矿井伙伴','<p>小满的修理簿　·　清掉蓝门房间的守卫，靠近补给台找回伙伴。带出后可选一只随行。</p><div id="bd-shelf">'+cards+'</div><button id="am-back">返回武器库</button>')
 $('am-back').onclick=()=>{armory(selected);$('am-buddies')?.focus()}
 for(const b of panel.querySelectorAll('[data-buddy]'))b.onclick=()=>{
   const n=Number(b.dataset.buddy)
   transact({type:'buddy',id:n===e.buddy?null:n},$('bd-shelf'),()=>companions(selected))
 }
 panel.querySelector('[data-pad-default], [data-buddy]:not(:disabled)')?.focus({preventScroll:true})
}
$('arms').onclick=()=>armory()
function endSpar(){
 const id=s.p.weapon,h=s.spar,seconds=Math.max(1,s.tick/HZ)
 const best='mine.spar.'+id+'.'+s.expedition.style
 let record=0
 try{
   record=Number(localStorage[best])||0
   if(!h.mixed&&s.done==='win'&&(!record||s.tick<record)){record=s.tick;localStorage[best]=String(record)}
 }catch{}
 settleUntil=performance.now()+(s.done==='dead'?850:0)
 state='end';paused=false;keys.clear();taps.clear();strikes.clear();banner.hidden=true
 open(s.done==='win'?'试武通过':'试武结束',stat(weapons[id].name,'第 '+h.wave+' 轮 / 3')+stat('伤害 / 每秒',h.damage+' / '+Math.round(h.damage/seconds))+stat('用时 / 最快',seconds.toFixed(1)+' 秒 / '+(record?(record/HZ).toFixed(1)+' 秒':'—'))+'<p>'+(h.mixed?'混合试武，不记入单把武器最快时间。':'本次试武不改动仓库与正式排行。')+'</p><button class="primary" id="againArm" data-pad-default>更换武器</button><button id="return">回营地</button>')
 $('againArm').onclick=()=>{lobby();armory(id)};$('return').onclick=e=>{if(!e.detail&&performance.now()<settleUntil)return;close()}
}
function openRail(i=railStart(home().estate),arrival=false){
 if(state!=='lobby'||room||active||freeze)return
 const e=home().estate
 open('末班车',timetable(e,i))
 railwayUI(panel,e,i,{leave(){close();$('railStation').focus()},go:n=>openRail(n),cue:k=>audio.cue(k),
   send:(id,screen)=>transact({type:'rail',id},screen,()=>openRail(i,true))})
 if(arrival){
   $('rNews').textContent=i===1?'在武器库点矿井伙伴，选汽笛号随行。':i===6?'全线通车。最后一位乘客，是当年没来得及上车的你。':'乘客到站，奖励已收好。'
   const next=panel.querySelector('.arrive')
   if(next)next.focus({preventScroll:true})
 }
}
$('railStation').onclick=()=>openRail()
function enchant(back=close,id,token){
 if(!village||state!=='lobby'||room||active||freeze)return
 const e=home().estate
 id??=e.enchant??e.style
 open('星棠 · 附魔',enchantPanel(e,id,token))
 const root=$('enchantRoot')
 bindEnchant(root,e,{back,act(action,selection,pick){
   return transact(action,root,()=>enchant(back,selection,pick))
 }})
}
function market(tab='hub',selection,focus){
 if(state!=='lobby'||room||active||freeze)return
 const {estate:e,coins}=home()
 open('灯火集市',marketPanel({estate:e,coins,tab,selection,guest:!user}))
 bindMarket(panel,{
   focus,go:market,
   back(){close();$('homestead').focus()},
   depart(){if(!shopping){close();begin()}},
   act(action,restore){return transact(action,$('marketHub'),()=>market(tab,restore?.startsWith('#mk-pick-')?+restore.slice(9):selection,restore))}
 })
 if(village){
   $('marketBack').textContent='村庄'
   $('marketBack').onclick=e=>{e.stopPropagation();close()}
 }
 if($('contractsBtn'))$('contractsBtn').onclick=()=>hunts()
 if($('codexBtn'))$('codexBtn').onclick=()=>showLedger()
}
function showLedger(floor,focus){
 const e=home().estate
 floor??=e.seal||1
 open('首领信物',ledger(e,floor))
 if(village)$('ledgerBack').textContent='村庄记录'
 $('ledgerBack').onclick=()=>village?villageBook():market('hub',undefined,'#codexBtn')
 $('useSeal').onclick=()=>transact({type:'seal',id:e.seal===floor?0:floor},$('ledger'),()=>showLedger(floor,'#useSeal'))
 for(const b of panel.querySelectorAll('button[data-floor]'))b.onclick=()=>showLedger(Number(b.dataset.floor))
 const target=panel.querySelector(focus||'button[data-floor].on')
 target.dataset.padRestore='';target.focus({preventScroll:true})
}
async function transact(action,screen,redraw){
 if(shopping||room||active)return
 shopping=true
 try{
   let message
   if(!user)useProfile(await api('me'))
   if(user){
     const data=await api('market',action)
     user=data.user;message=data.message
     if(user.coins<kits[kit].cost)kit='standard'
   }else{
     const data=trade(guest,action)
     guest={...guest,coins:data.coins,estate:data.estate};message=data.message
   }
   renderMenu()
   if(dlg.open&&screen?.isConnected){
     redraw()
     toast(message)
   }
 }catch(err){toast(err.message)}
 finally{shopping=false}
}
function hunts(id,focus){
 const e=home().estate
 const c=contract(id??e.contract??0)
 open('远征悬赏',contractsPanel(c,e))
 $('routePreview').onclick=()=>drillPanel(c.id)
 bindContracts(panel,c,{
   focus,go:hunts,back:()=>market('hub',undefined,'#contractsBtn'),
   act:id=>transact({type:'contract',id},$('huntsBack'),()=>hunts(c.id,id==null?'#takeHunt':'#departHunt')),
   depart(){if(!shopping){close();begin()}}
 })
}
 $('homestead').onclick=()=>market()
let village=null
function villageBook(){
 if(!village||shopping||freeze)return
 const {estate:e,level=0}=home(),a=threatProfile(e,level,tier,1,kit)
 const count=n=>n.toString(2).replaceAll('0','').length
 const seals=villageWardens.map(([name],i)=>'<button data-record="'+i+'" class="'+(e.crowns&(1<<i)?'hasSeal':'')+'">'+pixelMarkup(['sword','heal','ore4','prism','crown'][i])+'<b>'+(i+1)+'F</b></button>').join('')
 open('灯火村 · 记录','<section id="vBook"><div class="careerRank"><strong>Lv.'+a.level+'</strong><b>战力 '+a.power+'</b><span>经验 '+(a.next?a.xp+' / '+a.next:'已满')+'</span></div>'+
   '<progress value="'+(a.next?a.xp:1)+'" max="'+(a.next||1)+'"></progress>'+
   '<p>每级增加 3 点生命、2% 攻击。击杀和搜箱的经验要撤离才带得回家。</p>'+
   stat('矿井 · T'+tier+'　首层','小怪 Lv.'+a.enemyLevel+'　首领 Lv.'+(a.enemyLevel+4))+
   stat('累计撤离 / 击败',e.progress.wins+' / '+e.progress.kills)+
   stat('河岸信物 / 通车站点',count(e.crowns)+' / 5　·　'+count(e.railLog||0)+' / 7')+
   '<div class="vSeals">'+seals+'</div><div class="row"><button id="vBookBack">回村</button><button id="vFriends">随行伙伴</button><button id="vArms">武器库</button></div></section>')
 for(const b of panel.querySelectorAll('[data-record]'))b.onclick=()=>showLedger(+b.dataset.record+1)
 $('vBookBack').onclick=close
 $('vFriends').onclick=()=>companions(e.weapon)
 $('vArms').onclick=()=>armory()
}
function travel(to,id){
 if(state!=='lobby'||room||active||freeze||shopping)return
 if(dlg.open)close()
 if(!village){
   audio.unlock()
   s=create(demoSeed);s.foes=[];s.m=villageMap(s.m.seed)
   Object.assign(s.p,{x:0,z:3.58,angle:.23,walk:false})
   marketScene=null;startScreen()
   village=enterVillage(stage,s.p,{
     exit(){if(shopping)return;lobby();$('visitHome').focus({preventScroll:true})},
     depart:()=>begin(),pack:campPack,career:villageBook,rail:()=>openRail(),
     talk(key,slot){
       if(key==='smith')forgeDesk(slot)
       else if(key==='enchant')enchant()
       else market(key)
     }
   })
   renderMenu();audio.cue('open')
 }
 if(to==='smith')village.visit(1,true,id)
}
$('visitHome').onclick=()=>travel()
function forgeDesk(id){
 if(!village||room||active||freeze)return
 open('铁砂',forgePanel(home(),id,kit))
 const now=$('forgeNow'),gear=pieces[id],desk=$('forgeDesk')
 $('forgeBack').onclick=close
 $('forgeGoods').onclick=()=>gear?campPackFromSmith(id):market('smith')
 now.onclick=async()=>{
   if(shopping||now.disabled||!village||room||active)return
   if(gear){
     await transact({type:'temperGear',id},desk,()=>campPackFromSmith(id+1))
     return
   }
   shopping=true
   now.disabled=true
   try{
     if(user){
       user=(await api('upgrade',{})).user
       if(user.coins<kits[kit].cost)kit='standard'
     }else{
       const fee=80*(guest.level+1)
       if(guest.level>=6||guest.coins<fee)throw Error('银币不足或锻造已满级')
       guest={...guest,level:guest.level+1,coins:guest.coins-fee}
     }
     renderMenu()
     if(dlg.open&&desk.isConnected)forgeDesk()
     audio.cue('open');toast('锻造成功　生命 +8　攻击 +12%')
   }catch(err){now.disabled=false;toast(err.message)}
   finally{shopping=false}
 }
}
function campPackFromSmith(id){
 if(!village)return
 close()
 showCampPack('g'+id)
}

const drillKey=id=>'mine.tower.drill.v1.'+id
function drillPanel(id){
 if(shopping||active||room)return
 const c=contract(id),route=planRoute(id,variants[id])
 if(route.failed){toast('教学路线不可用，仍可正常接单');return}
 const {cfg,result,s:film,log:frames}=route
 const best=Number(localStorage.getItem(drillKey(id)))
 open('同图演练',stat('悬赏 #'+(id+1),c.floor+'F · '+c.name+' / '+c.hazard)+
  '<p>'+c.desc+'，从任意楼层撤离。'+c.detail+'</p>'+
  stat('参考路线',clock(result.seconds)+'　·　'+result.score+' 分')+stat('本机最快',best?clock(Math.ceil(best/HZ)):'未挑战')+
  '<p>使用本单固定地图和训练配装。T1 速掘，锻造 +6，重甲鸣钟人，装备长刃、快切、聚电、蓄响。演练不扣押金、不入库、不盖章。正式接单时地图随机。</p>'+
  '<div class="camp-actions"><button id="drillBack">悬赏</button><button id="guideClip" data-pad-default>看路线</button><button id="drillStart" class="primary">挑战用时</button></div>')
 $('drillBack').onclick=()=>hunts(id,'#routePreview')
 $('guideClip').onclick=()=>{
   audio.unlock()
   watch(recordRaid(film,frames,[]),null,null)
   review.route=id
   $('endDemo').textContent='退出路线'
   $('endDemo').setAttribute('aria-label','退出路线')
   $('cutTitle').hidden=false
   $('cutTitle').textContent='路线 #'+(id+1)+'　/　'+c.floor+'F '+c.name+' · '+c.hazard
 }
 $('drillStart').onclick=()=>{
   if(active||room||shopping)return
   close();audio.unlock()
   drill={id,target:film.tick};ticket=null;log=[]
   s=create(cfg.seed,cfg.tier,cfg.mode,cfg.level,cfg.kit,cfg.expedition)
   state='run';startScreen();audio.cue('start')
   toast('演练 · 目标 '+clock(result.seconds)+' 内完成悬赏并撤离')
 }
}
function endDrill(){
 const {id,target}=drill,passed=s.done==='win'&&s.hunt.complete
 const key=drillKey(id),best=Number(localStorage.getItem(key))
 let note=passed?s.tick<=target?'追上了参考路线！':'已完成悬赏，试试更短的路线。':s.done==='win'?'已撤离，悬赏目标尚未完成。':'本次未完成，演练没有物品损失。'
 if(passed&&(!best||s.tick<best)){
   try{localStorage.setItem(key,String(s.tick));note+=' 已刷新本机纪录。'}catch{note+=' 无法写入本机纪录。'}
 }
 drill=null;state='end';paused=false;keys.clear();audio.cue(passed?'win':'lose')
 open(passed?'演练成功':'演练结束',stat('本次用时 / 参考路线',clock(Math.ceil(s.tick/HZ))+' / '+clock(Math.ceil(target/HZ)))+
   stat(s.hunt.name,s.hunt.progress+' / '+s.hunt.target)+'<p>'+note+'</p><button class="primary" data-pad-default id="endDrill">回到演练</button><button id="return">返回营地</button>')
 $('return').onclick=close
 $('endDrill').onclick=()=>{lobby();drillPanel(id)}
}
function haul(run,report=false){
 if(!run.expedition)return ''
 const spec=styles[run.expedition.style],items=run.finds||[],equipped=run.expedition.affixes
 const names=ids=>ids.map(id=>affixes[id].name).join(' · ')||'无'
 const seals=keepsakes.slice(1).filter((_,n)=>run.crowns&(1<<n)).map(k=>k[0])
 const wearing=keepsakes[run.expedition.seal]
 const lost=report&&run.done!=='win',h=run.hunt
 const bounty=h?stat(h.floor+'F · '+h.name,h.complete?(report&&!lost?'已盖章':lost?'撤离失败':'待撤离'):h.progress+' / '+h.target)+
  '<p>'+h.desc+'。'+h.hazard+' · '+h.detail+'</p>':''
 const voyage=run.voyage
 const count=run.tide?stat('盐灯沉城',run.tide.count+' / 7 灯 · '+(run.tide.won?'巨鲸安息':run.tide.live?'巨鲸苏醒':'巨鲸沉睡'))+lightIds.filter(i=>run.tide.mask&1<<i).map(i=>stat(islands[i][0],islands[i][3])).join(''):voyage?stat('浮空远航',chapters[run.floor-1]+' · '+voyage.cleared+' / 3')+(voyage.boons.length?stat('船员',voyage.boons.map(i=>atSea[i]).join(' · ')):'')+(report&&!lost&&voyage.cleared?'<p>'+letters[voyage.cleared-1]+'</p>':''):report?stat('到达最高层',run.bestFloor+'F · '+FLOORS[run.bestFloor-1].name):stat('当前位置',run.floor+'F · '+FLOORS[run.floor-1].name)
 const patterns=run.expedition.wardrobe?vestRewards({...summary(run),success:true}).filter(n=>!(run.expedition.wardrobe&1<<(n-1))):[]
 const progress=Object.keys(run.oathState||{}).map(key=>{
   const q=oathStatus(run,+key)
   if(!q)return ''
   const caption=q.unlocked?'回响触发 '+q.uses+' 次':q.ready?lost?'撤离失败 · 未觉醒':report?'已觉醒':'达成 · 需撤离':q.value+' / '+q.target
   return stat(weapons[q.id].name+' · '+q.name,caption)+'<p>'+(q.unlocked||q.ready&&!lost?q.ability:q.goal+'，随后撤离。')+'</p>'
 }).join('')
 const kiln=run.kilnResult,air=run.skyrailResult
 const journeyman=(kiln?stat('熔枷炉',({active:'中止',lost:'熄炉',cast:'熔铸神印',rescue:'救出阿锻'})[kiln.outcome]+' · 灼伤 '+kiln.burns+' 敌'):'')+
  (air?stat('风帆索道 · 救出 '+air.saved+' 人',air.path==='storm'?'穿过风暴 · '+air.seals+' / 3 印':'驶回避风港'):'')
 const duel=run.racerResult
 const collected=duel?stat('竞争矿工 · '+racers[duel.kind].name,({first:'抢先开箱',dropped:'行囊未拾取',claimed:lost?'行囊遗失':report?'夺包带回':'夺包成功',escaped:'对手逃脱',left:'对手离开'})[duel.outcome]):''
 const outfits=(patterns.length?stat(lost?'失去防具图样':report?'新防具入库':'待带出防具',patterns.map(id=>vests[id].name).join(' · ')):'')+
   (run.vest?stat('身穿防具',vests[run.vest.id].name):'')+(run.twinsWon?stat('双生矿兽','击败焰角与霜钳'):'')
 const loot=(run.weaponFinds||[]).map(n=>weapons[n].name)
 const arms=loot.length?stat(lost?'遗失武器':report?'武器入库':'待带出武器',loot.join(' · ')):''
 const artifact=run.artifact!=null?stat(lost?'遗失神器':report?'武器库待鉴定':'未鉴定神器',weapons[run.artifact].name):!run.tide&&!voyage&&run.expedition.target!=null&&!report?'<p class="v-target">追寻 '+weapons[run.expedition.target].name+' · 在 5F 击败君王，搜秘藏并完成誓约。</p>':''
 const learned=disciplineKinds.filter(kind=>run.masterFinds&disciplineBit(kind))
 const school=learned.length?stat(lost?'失去领悟':report?'已习得专精':'撤离领悟',learned.map(kind=>disciplines[kind].name).join(' · '))+(report&&!lost?'<p>下次携带同类武器，击杀和完美闪避攒满六格，发动战技。</p>':''):''
 const runes=run.flashes?stat(lost?'遗失刻印':report?'已刻印':'待带出刻印',reactions.filter((r,i)=>run.flashes&1<<i).map(r=>r[0]).join(' · ')):''
 const rescued=run.rescued?stat(lost?'救援失败':report?'伙伴已修复':'待救出',buddies.filter((b,i)=>run.rescued&1<<i).map(b=>b[0]).join(' · ')):''
 const result=run.dispatchResult
 const lesson=({ore:'追击命中，战技冷却减少 1 秒',rescue:'完美闪避，获得 6 护盾'})[result]
 const lamp=run.night?.complete?stat('第十盏灯',lost?'归灯遗失':report?'夜班·归灯 已入库':'携灯撤离 · 夜班·归灯'):''
 const escort=lamp+(result?stat('最后一班矿车',dispatchFates[result]):'')+(lesson&&!lost?'<p>'+(report?'永久习得':'撤离习得')+' · '+lesson+'</p>':'')+(run.returns?stat('闪避追击',run.returns+' 次'):'')
 const strike=run.injuries?.at(-1)
 const gem=catalysts[run.expedition.catalyst]
 const heart=gem?stat(gem.name,run.catalystState?(lost?'点亮失败':report?'图鉴已点亮':'已激活'):'首箱激活')+'<p>'+gem.desc+'</p>':''
 const magic=run.expedition.enchant,spell=enchantments[magic?.id]
 const magicLine=spell?stat('附魔 · '+enchantTitle(magic),'触发 '+(run.forge.enchantUses||0)+' 次')+
   (report?'':'<p>'+spell.describe(spell.powers[magic.rank-1])+'</p>'):''
 const owl=run.collector
 const pursuit=owl?.rank?stat('追猎令 · '+owl.rank+' 阶',owl.dead?'铁鸮已毁':lost?'追猎失败':report?'带货脱身':'铁鸮追击中')+
   (lost?'':stat(report?'猎赏入库':'撤离可得','碎晶 +'+warrantReward(owl.rank,owl.dead))):''
 const salvage=run.done==='dead'&&run.expedition?.lantern&&items.length?stat('白栎回收','碎晶 +'+Math.min(3,items.length)):''
 const wound=strike&&run.done==='dead'?stat('致命一击',strike.reason+'　−'+strike.loss)+'<p>'+strike.tip+'</p>':!report&&strike?stat('上次受伤',strike.reason+'　−'+strike.loss)+'<p>'+strike.tip+'</p>':''
 return '<section class="haul">'+wound+journeyman+collected+pursuit+heart+salvage+artifact+arms+progress+outfits+school+escort+runes+rescued+count+bounty+
  (seals.length?stat(lost?'遗失信物':report?'带回信物':'待撤离信物',seals.join(' · ')):'')+
  (wearing&&!report?'<p><b>'+wearing[0]+'</b>　'+wearing[1]+'</p>':'')+(report||voyage||run.tide?'':'<p>'+(run.expedition?.village===1?villageWardens:wardens)[run.floor-1][0]+' · '+(run.expedition?.village===1?villageWardens:wardens)[run.floor-1][2]+'</p>')+stat(spec.name,names(equipped))+
  (report?'':'<p>'+spec.desc+' '+spec.tip+'</p>')+magicLine+
  (items.length?'<p><b>'+(lost?'遗失':report?'带出':'待撤离')+'词条 × '+items.length+'</b>　'+names(items.slice(-8))+(items.length>8?' 等':'')+'</p>':'')+
  (items.length&&run.done==='dead'?'<p>最近 '+Math.min(8,items.length)+' 枚已交给白栎，到家园集市的安全员处赎回。</p>':'')+'</section>'
}
function nightBook(back,first){
 const mask=archive()
 open('夜班名册',bookPanel(mask,!user))
 bindBook(mask,()=>{
   back()
   if($('openBook')){
     if(pad.active)$('openBook').dataset.padRestore=''
     $('openBook').focus()
   }
 },first)
}
function loadout(selected=kit){
 open('出击整备',loadoutPanel({user,kit:selected,kits,mode,tier,pages:archive()}))
 $('silverTrial').onclick=()=>silverBrief(panel.querySelector('.kit.on').dataset.kit)
 $('openBook').onclick=()=>{
   const pending=panel.querySelector('.kit.on').dataset.kit
   nightBook(()=>loadout(pending))
 }
 bindLoadout(id=>{
   kit=id
   if(user)localStorage.setItem('mine.kit.'+user.name,id)
   renderMenu();close()
 },account)
}
$('loadout').onclick=()=>loadout()
function silverBrief(pending){
 if(state!=='lobby'||freeze||active||room)return
 open(silverTitle,silverPanel())
 $('silverBack').onclick=()=>{
   loadout(pending)
   if(pad.active)$('silverTrial').dataset.padRestore=''
   $('silverTrial').focus()
 }
 const button=$('startSilver')
 button.focus()
 button.onclick=async()=>{
   if(state!=='lobby'||freeze||active||room||button.disabled)return
   button.disabled=true
   try{
     audio.unlock()
     // Catch a run started in another tab since camp opened. This read is
     // the only account call here. No ticket, equipment, log or vault writes.
     const profile=await api('me')
     if(!button.isConnected||!dlg.open||state!=='lobby'||freeze)return
     if(profile.active||active||room){
       close();useProfile(profile);toast('请先结束当前探索或离开小队');return
     }
     close()
     ticket=null;log=[];s=silverRun();state='run';startScreen()
     audio.cue('start');toast(silverTitle+' · 搜满后从蓝门撤离')
   }catch(e){if(button.isConnected)toast(e.message)}
   finally{button.disabled=false}
 }
}
function squad(){silverBrief(kit)}
$('squad').onclick=squad
$('tiers').onclick=e=>{const b=e.target.closest('[data-tier]');if(b&&!b.disabled){tier=Number(b.dataset.tier);renderMenu();if(tier<4&&tier===user?.tier)toast('晋级 T'+(tier+1)+' · '+promotionText[tier]+'后撤离');$('tiers').querySelector('.on')?.focus()}}
$('modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(b){mode=b.dataset.mode;renderMenu()}}
function account(){
 if(user){
   const stats=threatProfile(user.estate,user.level,tier,1,kit)
   open(user.name+' 的仓库',stat('等级 / 战力','Lv.'+stats.level+' / '+stats.power)+stat('成功撤离 / 出击',user.wins+' / '+user.raids)+stat('单局最高分',user.best)+stat('银币',user.coins)+bag(user.vault)+'<p>战利品自动折算银币，保留收藏记录。到灯火村找铁砂升级。</p><button id="up">去铁匠铺　+'+user.level+'</button><p>单人版自动保存在当前浏览器。清除浏览器数据或移动文件可能导致记录丢失。</p>')
   if(room||active)$('up').disabled=true
   $('up').onclick=()=>travel('smith')
  }else toast('请允许浏览器保存本机数据')
}
$('account').onclick=account
async function board(which=mode){
 open('本机撤离榜','<button id="short">速掘</button><button id="long">标准</button><div id="rank">正在读取…</div>')
 for(const [id,key] of [['short','rush'],['long','mine']]){
   $(id).onclick=()=>{board(key);$(id).focus()}
   $(id).classList.toggle('on',key===which)
 }
 const target=$('rank')
 try{let {rows}=await api('board?mode='+which)
 target.innerHTML=rows.length?'<table><tr><th>名次</th><th>矿工</th><th>层级</th><th>时间</th><th>得分</th></tr>'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+r.name+'</td><td>T'+r.tier+'</td><td>'+clock(r.seconds)+'</td><td>'+r.points+'</td></tr>').join('')+'</table>':'<p>还没有成功撤离的记录。带回第一批钴芒，即可上榜。</p>'
 }catch(e){target.textContent=e.message}
}
$('board').onclick=()=>board()
function manual(controller=pad.active){
 const row=(label,kb,gp)=>stat(label,controller?gp:kb)
 open('矿井手册','<button id="kb" class="'+(controller?'':'on')+'">键鼠</button><button id="gp" class="'+(controller?'on':'')+'">手柄</button>'+
 '<p class="quick-start">'+(controller?'按住 RT 连斩，红圈蓄满前按 B 翻滚。靠近宝箱按 A 搜箱。':'按住 J 自动锁敌连击，红圈蓄满前按空格翻滚。靠近宝箱按 F 搜箱。')+'蓝门亮起后，跟随蓝色箭头，进门坚守 3 秒。</p>'+
 row('移动 / 瞄准','WASD / 鼠标','左摇杆 / 右摇杆')+row('主攻 / 武器战技','左键或按住 J / 右键','RT / LT')+row('武器库 / 快切','T / R','背包 / 按下右摇杆')+row('切路线 / 跟随','G / 按住 V','按下左摇杆 / 按住 X')+row('翻滚闪避 / 药剂','空格 / Q','B 或 RB / Y')+row('满能量震荡 / 搜箱','E / F','LB / A 或 X')+row('矿区图 / 背包','M / B','↑ 或 View / ↓')+row('缩放 / 暂停','滚轮 / Esc','← → / Menu')+
 (controller?'<h3>手柄菜单</h3><p>用方向键或左摇杆选择，A 确定，B 返回。LB 和 RB 切换选项，右摇杆滚动。选中输入框后按 A 打开手柄键盘。浏览器静音时，可点击页面或按键盘启用声音。</p>':'')+'<h3>换手连携</h3><p>两次连续主攻命中，或成功弹反、招架、完美闪避后，头顶亮环。1.2 秒内用 R、按下右摇杆或点触屏「连携」，会放出新武器的换手技。前 0.4 秒打出强拍，伤害多 35%。第一层遇见铜盾卫，等它举盾就换武，或翻滚到背后再出手。</p><h3>紫灯追魂</h3><p>在矿井里阵亡，部分没入库的普通武器能去一层紫灯夺回。先唤醒执灯魇，横移离开红道，收魂时躲进青环。打赢后再回灯下搜取、守住蓝门。命名神器和特殊悬赏仍要重走对应路线。</p><h3>战斗与撤离</h3><p>三段连击的最后一击可以横扫身后。击中敌人可积累能量，蓄满后释放震荡。</p><p>速掘开局 35 秒、标准开局 5 分钟后亮门。击败本层首领可提前点亮本层全部蓝门。离开门内范围会中断撤离。</p><p>晋级要在对应难度达成目标并撤离。T1 搜一箱，T2 到达二楼后完成押运或全局开两箱，T3 至少开三箱并击败三楼及以上的首领。倒地、超时或放弃会丢失本局收获。</p><p>得分 =（100 + 普通怪 × 20 + 精英 × 90 + 首领 × 500 + 战利品价值）× 矿层等级。</p>')
 $(controller?'gp':'kb').dataset.padDefault=''
 panel.insertAdjacentHTML('beforeend','<h3>闪避追击</h3><p>在受击前一瞬翻滚，两秒内用主攻命中可触发当前武器的追击。中途可以换武器。救人后撤离，今后完美闪避额外获得 6 护盾。抢矿后撤离，今后追击可回转 1 秒战技。</p><h3>第十盏灯</h3><p>切换路线追查灯号。从三楼起，每层换轨站都有一段故事。记灯号，寻找送饭的人，敲三次收工钟。带灯撤离，解锁法杖「夜班·归灯」。</p><h3>最后一班矿车</h3><p>二楼楼梯附近有金灯矿车。贴车按搜箱键接单，红圈出现时再按一次震碎落石。到岔路站上绿板救人或金板夺矿，按搜箱键确认。</p><h3>金梯封印</h3><p>T2 起，二楼走进蓝圈用主攻，三楼把陨火引进橙圈，四楼翻滚踩碎两枚印。本层开两箱、击败该层首领、完成押运或当层夜班故事也能解封。</p><h3>王印</h3><p>五楼君王封甲后，走进蓝色冰环用主攻破印。高难度还要把陨火引进橙圈。搜过三箱后也能在橙圈内用震荡破印，追击时间更长。</p><h3>元素与神器</h3><p>武器库内打开元素刻印，可一键配两把武器。对同一名敌人打出反应并撤离，解锁跨局效果。追寻神器后，在五层击败赤曜君王，搜首领秘藏并完成誓约，将神器带回鉴定。</p><h3>五层矿塔</h3><p>普通单人探索可上下楼。顺着金色台阶走到底上楼，沿青色台阶下楼。楼层共用倒计时，每层都有蓝门和独立的首领秘藏。高层可清理守卫，取走补给。</p><h3>灯火集市</h3><p>出发前任选流派，混搭四枚词条。击杀和开箱可能拾取新词条，撤离后才入库。阵亡可到白栎处赎回最近八枚，超时和放弃无法赎回。双人和固定挑战使用独立规则。</p><h3>矿脉与补给</h3><p>单人探索满 42 秒后，金色矿脉会出现在地图上。圈内累计开采 3 秒即可取矿，红圈蓄满时翻滚躲避。生命低于或等于 35% 时会掉落一次绿十字补给。</p><h3>触屏</h3><p>左侧摇杆移动，右侧按住近战或弩攻击。接近宝箱再点搜箱。点击地图可切换全图，背包可以暂停。推荐横屏操作。</p>')
 $('kb').onclick=()=>{manual(false);$('kb').focus()};$('gp').onclick=()=>{manual(true);$('gp').focus()}
 panel.insertAdjacentHTML('beforeend',relicGuide)
}
$('help').onclick=()=>manual()
function settings(){
 const slider=(k,label)=>'<label class="stat slider">'+label+'<input aria-label="'+label+'" type="range" min="0" max="100" step="5" data-level="'+k+'" value="'+Math.round(preferences[k]*100)+'"><b>'+Math.round(preferences[k]*100)+'</b></label>'
 const button=(id,label,on)=>'<button id="'+id+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'">'+label+'　'+(on?'开':'关')+'</button>'
 const choices=(key,selected,values,names)=>'<div class="option-row">'+values.map((id,i)=>
   '<button data-'+key+'="'+id+'" aria-pressed="'+(selected===id)+'" class="'+(selected===id?'on':'')+'">'+names[i]+'</button>').join('')+'</div>'
 open('视听设置','<h3>界面大小</h3>'+choices('layout',preferences.layout,['auto','desktop','tv'],['自动','桌面','电视大字'])+
   '<p>自动模式下，连接手柄后放大菜单和战斗信息，留出电视画面边距。</p>'+
   '<div class="option-row">'+button('coaching','战斗提示与初战慢放',preferences.coaching)+button('shake','镜头晃动',preferences.shake)+button('damageFlash','受击红闪',preferences.damageFlash)+'</div>'+
   '<h3>渲染档位</h3>'+choices('q',stage.quality,['high','auto','low'],['最高画质','自适应','省电'])+
   '<h3>帧率上限</h3>'+choices('cap',frameLimit(cap,stage.quality),frameOptions,['随屏幕','60 FPS','90 FPS','120 FPS'])+
   '<p>最高画质锁定清晰度，保留多重采样抗锯齿和实时软阴影。随屏幕模式下，帧率取决于刷新率和设备性能。自适应会调整清晰度，省电关闭阴影并限制在 60 帧。</p>'+
   button('fps','性能显示',showFPS)+button('sfx','静音',preferences.muted)+
   slider('music','音乐音量')+slider('sfx','音效音量')+'<h3>手柄　<span id="connected">'+(pad.connected?'已连接':'未连接')+'</span></h3>'+
   button('assist','辅助瞄准',preferences.assist)+button('vibration','振动',preferences.vibration)+
   button('sight','攻击指示',preferences.sight)+'<button id="calibrate">手柄校准</button>')
 panel.querySelector('[data-layout].on')?.toggleAttribute('data-pad-default',true)
 const clips=[['blade','sword','重斩'],['bolt','bow','弩箭'],['walk','roll','脚步'],['cache','chest','开箱']]
 panel.querySelector('[data-level=sfx]').closest('label').insertAdjacentHTML('afterend',
   '<div class="listen" role="group" aria-label="音效试听">'+clips.map(([id,icon,text])=>
    '<button data-listen="'+id+'" aria-label="试听'+text+'">'+pixelMarkup(icon)+text+'</button>'
   ).join('')+'</div><div id="soundNote" role="status"></div>')
 function showLevels(){
   const reason=preferences.muted?'已静音，关闭静音后可试听':!preferences.sfx?'调高音效音量后可试听':''
   $('soundNote').textContent=reason||'选择音效试听 · 脚步先走石砖，再过木桥'
   for(const el of panel.querySelectorAll('[data-listen]'))el.disabled=!!reason
 }
 showLevels()
 for(const el of panel.querySelectorAll('[data-listen]'))el.onclick=()=>{
   const kind=el.dataset.listen
   if(!audio.preview(kind))return
   for(const btn of panel.querySelectorAll('[data-listen]'))btn.classList.remove('hearing')
   el.classList.add('hearing')
   clearTimeout(heard)
   heard=setTimeout(()=>el.classList.remove('hearing'),kind==='walk'?970:kind==='cache'?565:340)
 }
 let heard
 $('calibrate').onclick=()=>{
  open('手柄校准',calibrationPanel())
  showSticks=bindCalibration(panel,pad,preferences,saveSettings,backPanel)
  showSticks()
  panel.querySelector('[data-zone]').focus({preventScroll:true})
 }
 function refresh(selector){settings();panel.querySelector(selector)?.focus()}
 panel.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{
   preferences.layout=b.dataset.layout;saveSettings();layout()
   refresh('[data-layout="'+b.dataset.layout+'"]')
 })
 panel.querySelectorAll('[data-cap]').forEach(b=>{
   b.disabled=stage.quality==='low'
   b.onclick=()=>{cap=Number(b.dataset.cap);localStorage.mineCap=cap;nextPaint=0;budget.reset();refresh('[data-cap="'+cap+'"]')}
 })
 panel.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{stage.quality=localStorage.quality=b.dataset.q;stage.scale=1;budget.reset();nextPaint=0;stage.resize();refresh('[data-q="'+b.dataset.q+'"]')})
 panel.querySelectorAll('[data-level]').forEach(b=>b.oninput=()=>{preferences[b.dataset.level]=Number(b.value)/100;b.nextElementSibling.textContent=b.value;saveSettings();showLevels()})
 for(const id of ['sfx','assist','vibration','sight','shake','coaching','damageFlash'])$(id).onclick=()=>{const prop=id==='sfx'?'muted':id;preferences[prop]=!preferences[prop];saveSettings();refresh('#'+id)}
 $('fps').onclick=()=>{showFPS=!showFPS;localStorage.fps=+showFPS;refresh('#fps')}
}
$('gear').onclick=settings
function startScreen(){touch.cancel()
 nextGear=null;gearTaps=0;offeredWeapon=lastWeapon=previousWeapon=pendingWeapon=null;banner.hidden=true
 if(village){village.release();village=null}
 if(state!=='lobby')marketScene=null
 // Let the player read the first move before the initial aggro and clock.
 // No simulation ticks or replay inputs are generated during this hold.
 if(state==='run'&&s.expedition&&!s.tick&&!drill)s.readyAtLift=true
 offeredSlot=s.tick&&relicReady(s)?s.relics.length:-1
 nextPaint=pairedAt=0;frameAvg=60;budget.reset()
 document.body.classList.toggle('play',state!=='lobby')
 $('reviewBar').hidden=!review;$('cutTitle').hidden=!!review
 $('cutTitle').textContent=special?'T4　/　米索斯熔炉':'BTC DUNGEON　 /　 钴芒矿井'
 $('variant').hidden=!!review
 $('variant').textContent=special?'切换至速掘':'切换至首领战'
 $('endDemo').textContent=review?'回到战报':'退出演示'
 $('endDemo').setAttribute('aria-label',$('endDemo').textContent)
 const esc=document.createElement('kbd');esc.textContent='Esc';$('endDemo').append(' ',esc)
 $('hud').hidden=state!=='run';$('cinema').hidden=state!=='demo'
 $('hint').textContent='';acc=0;t=0;last=performance.now();map=false;pointer=null;keys.clear();taps.clear();strikes.clear();hud.reset();stage.load(s)
}
function lobby(){
 state='lobby';paused=false;freeze=false;ticket=null;special=null;drill=null
 s=create(demoSeed);s.foes=[];s.p.angle=1.02
 marketScene=null;startScreen();renderMenu()
}
function logStep(k){
 if(log.length&&log.at(-1)[0]===k)log.at(-1)[1]++
 else log.push([k,1])
}
function backup(){
 if(!active||!ticket||!user)return
 if(!snapshot(user.name,active,log)&&!saveProblem){
   saveProblem=true;toast('无法写入本机存档，请在本页完成本局')
 }
}
window.addEventListener('pagehide',()=>{if(state==='run')backup()})
function effects(){
 const list=scoreHits(s),feedback=[]
 for(const e of list){
   if(e.kind==='chest'&&state==='run')s.chestAt=s.tick
   if(e.kind==='weapon'&&state==='run'&&!s.spar)weaponDrop(e.value)
   if(e.kind==='gearDrop'&&state==='run'&&!drill&&!s.spar){
     const a=pieces[e.value]
     toast('拾取　'+a.quality+' '+a.name+'　·　'+(pad.active?'十字键↓':'B')+' 背包')
   }
   if(!e.departed)stage.effect(e,preferences.shake)
   if(!e.remote||['gate','boss','loot','break','revive','down'].includes(e.kind))feedback.push(e)
 }
 hud.events(list);pad.events(feedback);audio.events(list,s)
}
function startLegend(){
 if(active||room||shopping||freeze)return
 audio.unlock()
 if(dlg.open)close()
 ticket=null;special=null;review=null;log=[];drill=null
 state='run';paused=false;map=false;s=createPrologue()
 startScreen();audio.cue('start')
}
function endLegend(){
 const result=prologueResult(s)
 state='end';paused=false;keys.clear();taps.clear();strikes.clear();audio.cue(result.success?'win':'lose')
 if(result.success)try{localStorage.setItem('mine.train.home','1')}catch{}
 const title=result.success?'末班车驶出了矿城':'灯火熄灭'
 open(title,'<section id="nightEnd"><p>'+ (result.success?result.ending:result.reason||'没来得及发车。')+'</p>'+
    stat('乘客',result.saved+' / '+result.total)+stat('车体',result.train+' / 100')+stat('用时',clock(result.seconds))+
    '<p>霜弦和雷弧仍封存在矿井。前往五层开秘藏，完成誓约后撤离，再到武器库鉴定。</p><div class="debrief"><button id="return">回营地</button><button id="legendRetry" '+(!result.success?'class="primary" data-pad-default':'')+'>再试一次</button><button id="legendHunt" '+(result.success?'class="primary" data-pad-default':'')+'>查看霜弦</button></div></section>')
 $('return').onclick=close
 $('legendRetry').onclick=startLegend
 $('legendHunt').onclick=()=>{close();lobby();armory(24)}
}
$('lastNight').onclick=()=>{
 if(state!=='lobby'||active||room||freeze||shopping)return
 open('封灯之夜','<section id="nightBefore"><div class="legendSeal">'+weaponIcon(24,100)+weaponIcon(26,100)+'</div><p>Burcotech 矿城的最后一夜，站台上还有三个人。<br>握紧霜弦与雷弧，带守灯人赶上末班车。</p>'+
   stat('主攻 / 战技',pad.active?'RT / LT':'J / 右键')+stat('跟随 / 互动',pad.active?'按住 X / A':'按住 V / F')+stat('换手 / 翻滚',pad.active?'按下右摇杆 / B':'R / 空格')+
   '<p>序章可重玩。武器留在过去，不影响仓库和战绩。</p><button id="storyPlay" class="primary" data-pad-default>回到那一夜</button></section>')
 $('storyPlay').onclick=startLegend
 $('storyPlay').focus()
}
async function begin(demo=false,voyage=false){
 if(freeze||shopping||state!=='lobby')return
 if(room){squad();return}
 freeze=true
 try{
   audio.unlock()
   if(!demo&&!user)useProfile(await api('me'))
   let cfg=demo?{seed:demoSeed,tier:1,mode:'rush',level:0}:user?active||await api('start',{mode,tier,kit,expedition:true,...(voyage===2?{tide:1}:voyage?{voyage:1}:{})}):{seed:crypto.getRandomValues(new Uint32Array(1))[0],tier:1,mode,level:guest.level,expedition:expedition(guest.estate,guestRaids++,voyage)}
   ticket=cfg.ticket;log=[];saveProblem=false
   if(ticket&&active){
     const data=resume(user.name,cfg)
     s=data.s;log=data.log
   }else{
     s=create(cfg.seed,cfg.tier,cfg.mode,cfg.level,cfg.kit,cfg.expedition)
     if(!s.tide&&!s.voyage&&s.armory&&plan&&!demo){s.nav=plan;s.questWeapon=trailWeapon}
     if(ticket){user=cfg.user;active=cfg;backup()}
   }
   if(!demo)settledIn=true
   state=demo?'demo':'run';paused=false;startScreen();audio.cue('start')
   if(s.done)end()
   else if(s.tick>0)toast('已恢复探索 · '+clock(s.tick/HZ))
   else if(s.tide)toast("盐灯沉城 · 去海草园的中央点灯，地图可改道")
   else if(s.voyage)toast(chapters[0]+' · '+enemiesAtSea[0]+'登船')
   else if(s.nav===10)toast('追魂 · 先去紫灯，避开首箱　'+(pad.active?'按住 X':('ontouchstart' in window?'向右走':'按住 V')))
   else if(s.questWeapon!=null)toast('取武 · '+weapons[s.questWeapon].name+'　'+(pad.active?'按住 X':'按住 V')+' 跟随金线')
   else if(s.nav)toast(navModes[s.nav]+(pad.active?' · 按住 X 跟随':('ontouchstart' in window?' · 打开地图改道':' · 按住 V 跟随，H 回蓝门')))
   else if(s.expedition?.shift)toast(shifts[s.expedition.shift].join(' · '))
   else if(s.hunt)toast(s.hunt.floor+'F · '+s.hunt.desc+'　'+s.hunt.hazard+' · '+s.hunt.detail)
 }catch(e){
   if(user)try{useProfile(await api('me'))}catch{}
   toast(e.message)
 }finally{freeze=false}
}
$('go').onclick=()=>begin();$('demo').onclick=()=>begin(true);$('endDemo').onclick=exitCinema
$('variant').onclick=()=>{
 if(state!=='demo'||review)return
 if(!special){
   const {seed,tier,mode,level,kit}=challenge.config
   s=create(seed,tier,mode,level,kit)
   const frames=new Uint32Array(challenge.log.reduce((n,row)=>n+row[1],0))
   let start=0
   for(const [k,count] of challenge.log){frames.fill(k,start,start+count);start+=count}
   special=frames
 }else{
   special=null;s=create(demoSeed)
 }
 startScreen();audio.cue('start')
}
function exitCinema(){
 if(!review){lobby();return}
 if(review.route!=null){const id=review.route;review=null;lobby();drillPanel(id);return}
 const {report,original}=review
 review=null;state='end';paused=false;s=original
 $('cinema').hidden=true
 report()
}
function watch(clip,original,report){
 const replay=clip.start()
 review={...replay,original,report,clip,angle:0,speed:1,still:false}
 state='demo';s=replay.scene;close();startScreen()
 $('clipProgress').style.transform='scaleX(0)'
 $('playClip').textContent='暂停';$('clipSpeed').textContent='1×';$('clipAngle').textContent='跟随'
 $('reviewTime').textContent='00:00'
}
$('playClip').onclick=()=>{
 if(!review)return
 review.still=!review.still
 $('playClip').textContent=review.still?'播放':'暂停'
 last=performance.now()
}
$('clipSpeed').onclick=()=>{
 if(!review)return
 review.speed=review.speed>=4?.5:review.speed*2
 $('clipSpeed').textContent=review.speed+'×'
}
$('clipAngle').onclick=()=>{
 if(!review)return
 review.angle=(review.angle+1)%(s.players?3:2)
 $('clipAngle').textContent=['跟随','全景','队友'][review.angle]
}
function chooseRelic(){
 if(state!=='run'||!relicReady(s))return
 offeredSlot=s.relics.length
 keys.clear();taps.clear();strikes.clear();paused=true;backup()
 open('挑选遗物　'+(offeredSlot+1)+' / 3',relicPanel(s,archive()))
 if(s.opened&&s.tick-s.chestAt<=240){
   $('relicPanel').insertAdjacentHTML('afterbegin','<div id="openedStamp">'+pixelMarkup('chest')+'<b>已搜第 '+s.opened+' 箱</b><span>战利品在背包 · 撤离后入库</span></div>')
 }
 if(lastWeapon!=null&&lastWeapon!==offeredWeapon&&s.armory?.includes(lastWeapon)&&s.p.weapon!==lastWeapon){
   banner.hidden=true
   const n=lastWeapon,w=weapons[n]
   offeredWeapon=n
   panel.querySelector('.relic-quote').outerHTML='<button type="button" id="tryLoot"></button>'
   function showDrop(){
     const equip=pendingWeapon===n
     $('tryLoot').setAttribute('aria-pressed',String(equip))
     $('tryLoot').innerHTML=weaponIcon(n,52)+'<b>'+(equip?'已选 · ':'找到 · ')+w.name+'</b><em>'+w.skill+'</em><span>'+(equip?'选遗物后出战 · 取消':'立即换上')+'</span>'
   }
   $('tryLoot').onclick=()=>{pendingWeapon=pendingWeapon===n?null:n;lastWeapon=n;showDrop();audio.cue('open')}
   showDrop()
 }
 for(const b of panel.querySelectorAll('[data-relic]'))b.onclick=()=>{
   if(!b.isConnected||!dlg.open||!relicReady(s))return
   const k=relicInput(Number(b.dataset.relic))
   close();acc=0
   stage.capture();logStep(k);step(s,k);effects();backup()
   if(s.done)end()
 }
 $('laterRelic').onclick=()=>{
   paused=false
   inventory()
   if($('claimRelic')){$('claimRelic').dataset.padRestore='';$('claimRelic').focus({preventScroll:true})}
 }
 panel.querySelector('[data-pad-default]').focus({preventScroll:true})
}
$('openPack').insertAdjacentHTML('afterbegin',pixelMarkup('pack'))
$('openPack').onclick=campPack
function campPack(){
 if(state!=='lobby'||active||room||shopping||freeze||dlg.open)return
 showCampPack()
}
function showCampPack(pick){
 open('营地背包',packFrame)
 $('pkFoot').innerHTML='<button id="pkPlans">配装方案</button><button id="packArms">武器库</button><button id="back">返回营地</button>'
 $('packArms').onclick=()=>armory()
 $('back').onclick=close
 fitPack(null,pick)
}
function fitPack(run,pick){
 const root=$('packRoot')
 $('pkFoot').insertAdjacentHTML('afterend','<div id="pkMessage" role="status"></div>')
 mountPack(root,{run,pick,profile:home,notify:toast,pending:()=>nextGear,second:quickWeapon,value:()=>value(run),
   wear(slot,id){
     if(!nextGear)nextGear=run.pack.worn.slice()
     nextGear[slot]=id
     toast((id==null?'已卸下':'已选 '+pieces[id].name)+(run.readyAtLift?' · 首次行动生效':' · 恢复战斗后生效'))
   },
   equip(id){pendingWeapon=id;close()},
   trade(type,id,done){if(type==='temperGear')travel('smith',id);else transact({type,id},root,done)},
   sound(){audio.cue('open')}
 })
}
function loadPack(){
 const head=panel.querySelector('.panel-head')
 head.insertAdjacentHTML('afterend',packFrame)
 const root=$('packRoot'),foot=$('pkFoot')
 const shelf=document.createElement('div')
 shelf.id='packNotes';shelf.hidden=true
 $('packArms').textContent='武器库'
 if($('packSwap'))$('packSwap').textContent='快速换手'
 if($('gateNow'))$('gateNow').textContent='指向蓝门'
 const note=document.createElement('button')
 note.id='packLog';note.textContent='探索记录';note.setAttribute('aria-expanded','false')
 note.onclick=()=>{
   shelf.hidden=!shelf.hidden
   note.setAttribute('aria-expanded',String(!shelf.hidden))
   note.textContent=shelf.hidden?'探索记录':'收起记录'
   if(!shelf.hidden)shelf.scrollIntoView({block:'nearest'})
   else dlg.scrollTop=0
 }
 foot.append(note)
 if($('claimRelic'))$('claimRelic').textContent='挑选遗物'
 $('back').textContent='继续探索'
 $('back').classList.remove('primary')
 for(const id of ['packArms','claimRelic','back'])if($(id))foot.append($(id))
 for(const id of ['packSwap','navGoal','gateNow'])if($(id))shelf.append($(id))
 for(const child of Array.from(panel.children))if(child!==head&&child!==root)shelf.append(child)
 panel.append(shelf)
 fitPack(s)
}
function inventory(){
 if(state==='run'&&s.prologue){
   if(dlg.open)return
   paused=true;keys.clear();taps.clear();strikes.clear()
   open('封灯之夜',stat('当前任务',prologueTarget(s)?.objective||'守住末班车')+
    s.armory.map(id=>'<div class="legendLine">'+weaponIcon(id,68)+'<div><b>'+weapons[id].name+' · '+weapons[id].skill+'</b><p>'+weapons[id].desc+'</p></div></div>').join('')+
    '<button id="back" class="primary" data-pad-default>回到站台</button>')
   $('back').onclick=close;return
 }
 if(state!=='run'||paused)return
 keys.clear();taps.clear();strikes.clear();paused=true;if(s.players)coop.neutral();else backup()
 const amount=drill?stat('同图演练','目标 '+clock(Math.ceil(drill.target/HZ))):s.silverGoal?stat(silverTitle,value(s)+' / '+s.silverGoal):stat('预计入库',value(s)+' 银币')
 open('随身背包',amount+skillLetter(s)+bag(s.bag)+stat('补给','药剂 × '+s.p.med+'　弩矢 × '+s.p.arrows)+stat('本局搜箱 / 击败',s.opened+' / '+s.kills.reduce((a,b)=>a+b,0))+stat('配装 / 押金',kits[s.kit].name+' / '+(drill?0:kits[s.kit].cost))+'<p>'+(drill?'演练不影响仓库。完成指定目标并撤离，刷新本机最快时间。':s.silverGoal?silverRules:s.players?'战利品共享。查看背包时战局仍在继续。':'成功撤离后带回所有藏品。原地打开背包会暂停战局。')+'</p><button id="back" class="primary">继续探索</button>')
 if(s.spar)open('试武背包',stat('试武',weapons[s.p.weapon].name)+'<p>'+weapons[s.p.weapon].desc+' 每轮开场专精蓄满，发动战技即可试招。可切换所有武器，不改变正式仓库。</p><button id="back" class="primary">继续试武</button>')
 $('back').insertAdjacentHTML('beforebegin',s.spar?'':haul(s)+relicInventory(s))
 if(s.armory){
   banner.hidden=true
   panel.querySelector('.panel-head').insertAdjacentHTML('afterend','<button id="packArms">'+armLine(s.p.weapon,'切换武器')+'</button>')
   if(s.expedition.deflect)$('packArms').insertAdjacentHTML('afterend','<p class="guardNote">弹反　按住主攻至少 0.27 秒，面向敌人，在普攻或箭矢命中前松手。成功反打并获得 26 能量。范围招式仍需翻滚。</p>')
   $('packArms').onclick=()=>armory(lastWeapon??s.p.weapon,true)
   const other=[lastWeapon,previousWeapon,s.expedition.offhand,...s.armory].find(i=>s.armory.includes(i)&&i!==s.p.weapon)
   if(other!=null){
      $('packArms').insertAdjacentHTML('afterend','<button id="packSwap">'+armLine(other,'快速切换')+'</button>')
      $('packSwap').onclick=()=>{pendingWeapon=other;close()}
   }
   if(!s.spar&&s.artifact==null){
     $('packArms').insertAdjacentHTML('afterend','<button id="navGoal"></button>')
     const update=()=>$('navGoal').textContent=s.tide?tideName(s.nav)+'　›　'+tideName(nextRoute(s)):s.voyage?'航标　'+(s.voyage.ports[s.nav-1]?.name||'蓝门撤离')+'　›':'切换路线　'+navModes[s.nav||0]+'　›　'+navModes[nextNav(s)]
     $('navGoal').onclick=()=>{navigate();update()}
     $('navGoal').insertAdjacentHTML('afterend','<button id="gateNow">直接指向蓝门</button>')
     $('gateNow').onclick=()=>{navigate(true);$('back').click()}
     update()
   }
 }
 if($('claimRelic')){
   const pick=$('claimRelic')
   pick.onclick=chooseRelic
   pick.textContent='有遗物待选 · 挑选遗物'
   panel.querySelector('.panel-head').insertAdjacentElement('afterend',pick)
   $('back').textContent='继续探索 · 恢复战斗'
 }
 $('back').onclick=close
 if(s.pack&&s.armory&&!s.spar&&!s.players&&!drill)loadPack()
}
// Route selection is client-side. If a non-exit route crosses a live
// gate, record the player's decision as ordinary movement in the replay.
function confirmGate(){
 paused=true;keys.clear();taps.clear();strikes.clear();map=false
 const stay=s.tide?'留在沉城':s.voyage?'留在船上':'退回矿井'
 open('正在蓝门内',stat('当前目标',s.tide?tideName(s.nav):s.voyage?'继续航行 · '+s.voyage.ports[s.nav-1].name:s.questWeapon!=null?'搜寻 '+weapons[s.questWeapon].name:!s.nav?(s.m.caravan?'矿车沿线 · 自由探索':'自由探索'):navModes[s.nav])+stat('可带出',value(s)+' 银币')+
   '<p>继续守门会结束本局。'+stay+'可以接着探索。</p><div class="pause-actions"><button id="leaveGate" class="primary" data-pad-default>'+stay+'</button><button id="takeGate">守门撤离</button></div>')
 $('leaveGate').onclick=()=>{
   const gate=s.m.gates.find(g=>g.on&&Math.hypot(g.x-s.p.x,g.z-s.p.z)<1.7)
   if(gate)s.stepOff={dir:Math.atan2(s.p.x-gate.x,s.p.z-gate.z),until:s.tick+24}
   close()
 }
 $('takeGate').onclick=()=>{releaseConvoy();s.marker=null;s.questWeapon=null;s.nav=0;s.exitIntent=s.m;close()}
 $('leaveGate').focus()
}
function pause(){
 if(state!=='run'||paused)return
 keys.clear();taps.clear();strikes.clear();paused=true;if(s.players)coop.neutral();else backup()
 pausePanel()
}
function pausePanel(){
 if(s.prologue){
   const result=prologueResult(s)
   open('封灯之夜',stat('乘客',result.saved+' / '+result.total)+stat('车体',result.train+' / 100')+
     '<p>这里是过去的矿城。离开后可以重新开始，仓库、银币和战绩不受影响。</p><div class="pause-actions"><button data-pad-default class="primary" id="back">继续护送</button><button id="abandon">结束序章</button><button id="tune">设置</button><button id="guideBook">操作</button></div>')
   $('back').onclick=close;$('tune').onclick=settings;$('guideBook').onclick=()=>manual()
   $('abandon').onclick=()=>{close();lobby()}
   return
 }
 open(s.players?'小队探索':'暂停探索',stat('随身战利品',value(s)+' 银币')+bag(s.bag)+'<p>'+(s.players?'联机中无法暂停。退出会使全队失去本局战利品。':'离开矿井会失去本局全部战利品。'+(kits[s.kit].cost?'押金 '+kits[s.kit].cost+' 银币也会丢失。':''))+'</p><div class="pause-actions"><button id="back" class="primary">继续探索</button><button id="abandon">放弃本局</button><button id="tune">设置</button><button id="guideBook">操作</button></div>')
 if(s.spar){
   $('panel-title').textContent='试武 · '+weapons[s.p.weapon].name
   panel.querySelector('p').textContent=weapons[s.p.weapon].desc
   $('abandon').textContent='结束试武'
 }
 if(drill){
   $('panel-title').textContent='演练暂停'
   panel.querySelector('p').textContent='同图演练不影响仓库或押金。退出演练不会损失物品。'
 }
 if(s.silverGoal){
   $('panel-title').textContent=silverTitle
   panel.querySelector('p').textContent=silverRules
 }
 $('back').onclick=close;$('tune').onclick=settings;$('guideBook').onclick=()=>manual()
 $('abandon').onblur=e=>{
   delete e.target.dataset.sure
   e.target.textContent=s.spar?'结束试武':'放弃本局'
 }
 $('abandon').onclick=async()=>{
   if(!s.spar&&(s.players||ticket||value(s)||kits[s.kit].cost)){
     if(!$('abandon').dataset.sure){$('abandon').dataset.sure='1';$('abandon').textContent='确认放弃';return}
   }
   if(s.players){
     try{await coop.leave()}catch(e){toast(e.message)}
   }else{s.done='abandon';end()}
 }
}
async function end(team){
 if(s.prologue){settleUntil=performance.now()+480;endLegend();return}
 if(review){exitCinema();return}
 if(s.spar){endSpar();return}
 banner.hidden=true
 if(drill){endDrill();return}
 if(state==='demo'){lobby();toast('演示结束 · 进入矿井，选择你自己的路线');return}
 state='end';paused=false;keys.clear()
 const run=s,clip=recordRaid(s,log,duoLog)
 settleUntil=performance.now()+(run.done==='dead'?1400:0)
 const trial=silverResult(run)
 let r=team?.result||summary(s),notice='游客试炼，本次战绩未入榜。'
 const departure=run.threat
 const prior=archive(),priorGear=locker(home().estate).stash
 let archived=false
 if(!ticket&&!team&&run.expedition){
   guest={...guest,coins:guest.coins+r.coins,estate:settle(guest.estate,r)}
   notice='游客家园仅在本次打开游戏期间保留。'
 }
 if(!trial&&!ticket&&!team&&r.pages){guestPages|=r.pages;archived=true}
 audio.cue((trial?.passed??r.success)?'win':'lose')
 const title=trial?trial.title:r.success?'撤离成功':s.done==='dead'?(s.tide?'葬身潮下':s.voyage?'沉船失守':'倒在井下'):s.done==='time'?'撤离超时':'已放弃探索'
 const deposit=kits[s.kit].cost
 const tally=trial?stat('搜得银币',trial.held)+stat('安全带出 / 挑战目标',trial.secured+' / '+trial.goal+' 银币'):stat('得分 / 入库银币',r.score+' / '+r.coins)
 const result=stat('用时 / 击败',clock(r.seconds)+' / '+r.kills.reduce((a,b)=>a+b,0))+stat('搜寻宝箱',r.opened)+tally+(deposit?stat('押金',deposit+' 银币 · '+(r.success?'退回':'遗失')):'')+bag(r.bag)
 function show(ready=true){
   if(ready&&run.done==='dead')settleUntil=Math.max(settleUntil,performance.now()+850)
   const replay=clip&&ready?'<button id="watchClip">回放本局</button>':''
   const card=ready&&!team&&!run.players
   const save=card?'<button id="saveCard" aria-describedby="cardHint">保存战报图</button>':''
   const note=card?'<p id="cardHint" role="status">战报图不含账号信息。欢迎在 B 站或抖音分享给 Izarus。</p>':''
   const advance=!trial&&!run.tide&&!run.voyage&&run.expedition?.dispatch&&ticket&&r.success&&r.tier<4&&promoted(r)===r.tier&&user?.tier<=r.tier?'<p class="promotion">想去 T'+(r.tier+1)+'？在 T'+r.tier+' '+promotionText[r.tier]+'，再撤离。</p>':''
   const vault=home().estate,found=r.success?(run.artifact??run.weaponFinds?.at(-1)):null
   const carry=found!=null&&(vault.arsenal.includes(found)||vault.sealed.includes(found))
   const next=carry?found:run.tide?(!vault.arsenal.includes(42)?42:!vault.arsenal.includes(43)?43:44):run.voyage?Math.min(40,38+run.voyage.cleared):
     [run.weaponFinds?.at(-1),run.opened?11:8,41,38,42,10,32,vault.target].find(n=>n!=null&&!vault.arsenal.includes(n)&&!vault.sealed.includes(n))
   const offer=next!=null?weapons[next]:null
   const link=ready&&!active&&!team&&!trial&&run.expedition?.dispatch&&offer?
     '<button id="haulWeapon">'+weaponIcon(next,53)+'<span><strong>'+(carry?(vault.sealed.includes(next)?'去鉴定':'查看新武器'):'下次目标')+'　'+offer.name+'</strong><small>'+(carry?offer.skill+' · '+offer.desc:offer.source)+'</small></span><b>›</b></button>':''
   const lost=vault.revenant
   const inSoul=ready&&!team&&!trial&&!active&&lost
   const claim=inSoul?'<button id="soulSeek">'+weaponIcon(lost.id,46)+'<span>追魂 · 夺回'+weapons[lost.id].name+'<small>1F 紫灯　执灯魇会模仿'+weapons[lost.weapon].name+'　·　带回 +3 碎晶</small></span></button>':''
   const souvenir=r.success&&r.revenant?.outcome==='claimed'?stat('追魂 · 夺回'+weapons[r.revenant.id].name,'碎晶 +3'):''
   const rhythm=run.cadence?.casts?stat('换手连携 '+run.cadence.casts+' 次','强拍 '+(run.cadence.strongCasts||0)+' 次'):''
   const skills=seaArts.map((art,i)=>r.artMastery&1<<i?stat('遗技进阶 · '+art.name,r.success?'已进阶':'未带回'):r.artFinds&1<<i?stat('遗技 · '+art.name,r.success?'已掌握':'未带回'):!r.success&&run.seaArts?.caught&1<<i?stat('遗技 · '+art.name,'破招成功 · 未撤离'):'').join('')
   const levelled=ready&&departure&&r.success&&!active?threatProfile(vault,home().level):null
   const gain=levelled?'<button id="vReturn">'+pixelMarkup('miner')+'<b>Lv.'+departure.level+(levelled.level>departure.level?'　›　Lv.'+levelled.level:'')+'</b><span>经验 +'+(levelled.totalXP-departure.totalXP)+'</span><strong>回村　›</strong></button>':''
   open(title,gain+result+(ready&&(!ticket||!active)?packReport(r,priorGear):'')+skills+souvenir+claim+link+rhythm+advance+haul(run,true)+relicReport(run,prior,archived)+'<p id="reportNotice"></p><div class="debrief">'+save+replay+'<button class="primary" data-pad-default id="return">返回营地</button></div>'+note)
   if($('vReturn'))$('vReturn').onclick=()=>{close();lobby();travel()}
   if($('soulSeek'))$('soulSeek').onclick=()=>{
     if(performance.now()<settleUntil)return
     plan=10;trailWeapon=null;close();lobby();$('go').focus()
     toast('前往紫灯 · '+weapons[lost.id].name+'　取回后守住蓝门')
   }
   if($('haulWeapon'))$('haulWeapon').onclick=()=>{
     if(performance.now()<settleUntil)return
     lobby();armory(next)
   }
   if(card){
    const button=$('saveCard'),status=$('cardHint')
    button.onclick=async()=>{
     if(button.getAttribute('aria-busy')==='true')return
     button.setAttribute('aria-busy','true')
     status.textContent='正在生成战报图…'
     try{
      await downloadReport({result:r,title,kit:run.kit,relicIds:run.relics||[],trial})
      status.textContent='已生成 PNG，请查看下载列表。欢迎在 B 站或抖音分享给 Izarus。'
     }catch{
      status.textContent='战报图生成失败，请重试。'
     }finally{button.removeAttribute('aria-busy')}
    }
   }
   if($('openBook'))$('openBook').onclick=()=>nightBook(show,run.relics.find(id=>!(prior&(1<<id))))
   if(trial)$('reportNotice').classList.add('silver-report')
   $('reportNotice').textContent=trial?trial.outcome+silverRules:(r.success?'':'本局战利品已遗失。')+notice
   $('return').onclick=e=>{if(!e.detail&&performance.now()<settleUntil)return;close()}
   if(!ready){$('return').onclick=()=>{};$('return').setAttribute('aria-busy','true');$('return').textContent='正在保存…'}
   if($('watchClip'))$('watchClip').onclick=()=>watch(clip,run,show)
 }
 if(ticket){
   backup()
   notice='正在复盘…';show(false)
   const id=ticket,name=user.name
   try{
     const data=await api('finish',{ticket:id,log,abandon:s.done==='abandon'})
     if(active?.ticket===id&&user?.name===name){
       active=null;user=data.user;discard(name)
       archived=!!data.result.pages
       if(kits[kit].cost>user.coins)kit='standard'
       notice=r.success?'已入库 · 当前最高可进入 T'+user.tier:'战绩已记录。'
       renderMenu()
     }
   }catch(e){
     notice='未能保存 · '+e.message+'。回营地后点继续探索可重试。'
     if(s.done==='abandon'||e.message==='本局已失效'){
       try{const fresh=await api('me');if(user?.name===name){active=fresh.active;user=fresh.user;renderMenu()}}catch{}
     }
   }
 }else if(team){
   notice=team.reason||(team.saved?(r.success?'小队撤离 · 战利品已共享入库':'合作战绩已记录。'):'合作记录未保存。')
   show()
   const name=user?.name
   try{const data=await api('me');if(user?.name===name){user=data.user;renderMenu()}}catch{}
 }
 if(state==='end'&&s===run)show()
}
window.addEventListener('blur',()=>{keys.clear();taps.clear();strikes.clear();if(state==='run'&&!s.players)pause()})
window.addEventListener('keydown',e=>{
 if(state==='end'&&dlg.open&&e.code==='Space'&&(e.repeat||performance.now()<settleUntil)){e.preventDefault();return}
 if(dlg.open){if(e.code==='KeyB'&&!e.repeat&&(state==='run'||$('packRoot'))&&$('back')&&!$('abandon'))close();return}
 if(e.repeat)return
 if(village){
   if(e.code==='Escape')$('vExit').click()
   else if(['KeyE','KeyF','Space','Enter'].includes(e.code))village.talk()
   else if(e.code==='KeyB')campPack()
   else if(e.code==='KeyC')villageBook()
   else if(e.code==='KeyH')travel('smith')
   else if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))keys.add(e.code)
   else return
   e.preventDefault();return
 }
 if(state==='lobby'&&e.code==='KeyH'){travel();return}
 if(e.code==='Escape'){e.preventDefault();if(state==='run')pause();else if(state==='demo')exitCinema();return}
 if(e.code==='KeyB'&&state==='lobby'){campPack();return}
 if(e.code==='KeyT'&&(state==='lobby'||state==='run')){armory();return}
 if(e.code==='KeyR'){quickSwap();return}
 if(e.code==='KeyG'){navigate();return}
 if(e.code==='KeyH'){navigate(true);return}
 if(review&&e.code==='Space'){e.preventDefault();$('playClip').click();return}
 if(state!=='run')return
 e.preventDefault()
 if(e.code==='KeyM'&&s.prologue){inventory();return}
 if(e.code==='KeyM')map=!map
 if(e.code==='KeyB'){inventory();return}
 keys.add(e.code);taps.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
$('hud').oncontextmenu=e=>e.preventDefault()
$('hud').onpointermove=e=>pointer=[e.clientX,e.clientY]
$('hud').onpointerdown=e=>{if(e.pointerType==='touch'&&!map)return;
 if(map&&state==='run'&&s.armory&&!s.spar&&!dlg.open&&s.artifact==null){
   const pin=hud.pick(s,e.clientX,e.clientY)
   if(pin){
     releaseConvoy();
     s.questWeapon=null;s.marker=pin;s.nav=pin.mode;s.exitIntent=s.nav?null:s.m;map=false
     toast('已标记 · '+pin.text+(e.pointerType==='touch'?'　按住搜箱寻路':'　按住 V 寻路'))
   }
   return
 }
 keys.add('m'+e.button);taps.add('m'+e.button);pointer=[e.clientX,e.clientY]}
window.addEventListener('pointerup',e=>keys.delete('m'+e.button))
$('hud').onwheel=e=>stage.zoom=Math.min(1.46,Math.max(.73,stage.zoom+Math.sign(e.deltaY)*.08))
import {thumbs} from './touch.js'
const touch=thumbs({pause,inventory,swap:quickSwap,follow:followTrail,toggleMap(){if(s?.prologue){inventory();return}map=!map},assist:()=>preferences.assist})
function controls(){
 if(touch.active)return touch.consume(s)
 if(pad.active)return pad.input(s)
 const x=+keys.has('KeyD')-keys.has('KeyA'),z=+keys.has('KeyS')-keys.has('KeyW')
 const d=x||z?Math.atan2(x,z)+.646:keys.has('KeyV')?followTrail(s):null
 let mask=keys.has('KeyJ')||taps.has('KeyJ')?1:0
 ;['m0','m2','Space','KeyQ','KeyF','KeyE'].forEach((k,i)=>{if(taps.has(k)||(i<2&&keys.has(k)))mask|=1<<i})
 taps.clear()
 let face=pointer?stage.aim(...pointer):d??s.p.angle
 if(s.armory&&preferences.assist&&(mask&1)){
   face=assisted(s,face,!!pointer&&!s.novice&&!keys.has('KeyJ'),true)
 }
 return input(d,face,mask)
}
function frame(now){
 requestAnimationFrame(frame)
 if(s?.m.skyrail?.riding)map=false
 pad.poll(now,village?'village':state,paused||freeze,map)
 showSticks?.();touch.update(state==='run'&&!pad.active&&!paused&&!dlg.open,s,map)
 audio.update(state,s,paused||review?.still||document.hidden)
 if(document.hidden||review?.still||paused&&!s.players||state==='end'){last=now;return}
 const elapsed=(now-last)/1000
 const limit=frameLimit(cap,stage.quality)
 budget.observe(now)
 if(elapsed<=0||now+.55<nextPaint)return
 nextPaint=nextFrame(now,nextPaint,limit)
 last=now
 const dt=Math.min(elapsed,.175)
 frameAvg=1/(.94/frameAvg+.06*elapsed)
 if(stage.quality==='auto'){
   const scale=budget.adjust(now,limit,stage.scale??1)
   if(scale!==stage.scale){stage.scale=scale;stage.resize()}
 }
 t+=dt*(review?.speed||1)
 if(state==='lobby'){
   if(village){
     const wideBook=innerWidth>=1200&&innerWidth/innerHeight>=1.45&&$('enchantRoot')
     const tab=dlg.open&&($('forgeDesk')?'forge':wideBook?'enchant':$('marketHub')?.dataset.tab)
     village.draw(t,dt,keys,pad.active,dlg.open,tab)
     return
   }
   let a=.69+Math.sin(t*.13)*.12,portrait=innerWidth/innerHeight<=.75,offset=(portrait?.35:2.05)*innerWidth/innerHeight
   if(dlg.open&&$('wardrobe')){
     const aspect=innerWidth/innerHeight,slim=innerWidth<=640&&aspect<1.11
     const angle=.51,span=slim?11.4:Math.max(5.5,6.52/aspect)
     const x=slim?0:.233*span*aspect
     s.p.angle=1.04+spin+Math.sin(t*.74)*.18
     stage.draw(dt,t,{x:s.p.x+x*Math.cos(angle),z:s.p.z-x*Math.sin(angle),height:.28,angle,span,y:slim?-2.15:1.34})
     return
   }
   const tab=dlg.open&&$('marketHub')?$('marketHub').dataset.tab:null
   s.p.angle=tab==='hub'?2.82+Math.sin(t*.55)*.08:.98+Math.sin(t*.55)*.17
   if(tab&&!marketScene)marketScene=stage.market?.()
   const marketShot=marketScene?.draw(t,innerWidth/innerHeight,tab)
   stage.draw(dt,t,marketShot||{x:s.p.x-offset*Math.cos(a),z:s.p.z+offset*Math.sin(a),angle:a,height:.47,span:portrait?9.65:8.1,y:1.3})
   return
 }
 const slow=state==='run'&&!s.players&&!review?lesson(s,preferences.coaching&&!map&&!drill):1
 if(review||!s.players)acc+=dt*(review?.speed||slow)
 if(slow<1&&taps.has('Space'))acc=Math.max(acc,1/HZ)
 while(acc>=1/HZ){
   stage.capture()
   if(review){
     if(!review.advance()){exitCinema();return}
   }else{
     let k=state==='demo'?(special?special[s.tick]:director(s)):strikes.sample(s,controls(),pendingWeapon!=null||!!nextGear||map)
     if(state==='run'&&s.stepOff){
       if(!s.channel||s.stepOff.until<=s.tick||k&65536)s.stepOff=null
       else k=input(s.stepOff.dir,s.p.angle)
     }
     if(s.landingLesson){
       if(!(k&65536)&&!((k>>>17)&63)){acc=0;break}
       s.landingLesson=false
     }
     if(s.readyAtLift){
       if(!(k&65536)&&!((k>>>17)&63)){acc=0;break}
       s.readyAtLift=false
     }
     if(state==='run'&&pendingWeapon!=null){
       const action=takeSwap(pendingWeapon)
       logStep(action);step(s,action);effects()
       if(s.done){end();return}
     }
     if(state==='run'){
       // Each changed slot consumes a real, replayable tick. Discard edits
       // cancelled before resuming and leave the lift's hold untouched.
       const slot=nextGear&&s.pack?nextGear.findIndex((n,i)=>n!==s.pack.worn[i]):-1
       if(slot<0)nextGear=null
       if(slot>=0&&!s.m.skyrail?.riding){
         gearTaps|=k&(63<<17)
         k=gearInput(nextGear[slot]??36+slot)
       }else if(!s.prologue){
         k=climbInput(s,k|gearTaps,followRoute)
         gearTaps=0
       }
       logStep(k)
     }
     const first=s.floor===1&&s.novice&&s.expedition?.twins===1&&!s.nav&&!s.spar&&state==='run'&&preferences.coaching
     step(s,k)
     if(nextGear&&state==='run')backup()
     if(first&&s.floor===2&&!s.seenLanding&&!s.kills.some(Boolean)){
       s.seenLanding=true;s.landingLesson=true
     }
     if(s.spar)tickSpar(s)
     if(s.lesson&&(s.p.roll||s.p.immune))lesson(s,true)
   }
   if(s.leftConvoy&&(s.leftConvoy!==s.m.caravan||s.leftConvoy.phase!==s.leftPhase))s.leftConvoy=null
   if(!s.tide&&((s.nav===8&&s.kilnResult&&s.kilnResult.outcome!=='active')||(s.nav===9&&s.skyrailResult))){s.nav=0;s.marker=null}
   if(s.nav===10&&!s.tide&&(s.floor!==1||!s.m.revenant||['claimed','found'].includes(s.m.revenant.phase))){s.nav=0;s.marker=null}
   if(s.nav===7&&!s.tide&&(s.floor!==1||s.m.racer&&['done','escaped'].includes(s.m.racer.phase))){s.nav=0;s.marker=null}
   if(s.questWeapon!=null&&(s.armory?.includes(s.questWeapon)||s.artifact===s.questWeapon)){
     s.questWeapon=null;s.nav=0;s.marker=null
     toast('目标已到手 · 进蓝门守住三秒，撤离入库')
   }
   effects();acc-=1/HZ
   if(!review&&ticket&&s.tick%(HZ*5)===0)backup()
   if(s.done){end();return}
   if(state==='run'&&!s.prologue&&s.expedition?.quarry&&!s.spar&&s.artifact==null&&s.channel===21&&
      (s.nav||(!s.players&&!review&&!drill&&!s.silverGoal&&!s.tide&&!s.voyage&&s.floor>=2&&s.exitIntent!==s.m))){
     confirmGate();acc=0;break
   }
   if(state==='run'&&!s.prologue&&!s.spar&&!map&&!s.tide?.task&&!s.m.skyrail?.riding&&(!s.m.kiln||s.m.kiln.phase==='idle'||s.m.kiln.phase==='done'||s.m.kiln.phase==='lost')&&!s.voyage&&offeredSlot!==s.relics.length&&canPromptRelic(s)
     &&!(s.armory&&(s.tick-s.chestAt<(s.novice?0:9)||nearestChest(s)&&!(s.tick-s.chestAt<60)||s.collector?.active||s.m.trials?.some(c=>c.phase==='active')))){
     chooseRelic();acc=0;break
   }
 }
 if(review){
   const elapsed=clock(s.tick/HZ)+' / '+clock(Math.ceil(review.clip.count/HZ))
   if($('reviewTime').textContent!==elapsed)$('reviewTime').textContent=elapsed
   $('clipProgress').style.transform='scaleX('+s.tick/review.clip.count+')'
 }
 const alpha=s.players&&!review?Math.max(0,Math.min(1,(performance.now()-pairedAt)*HZ/1000)):acc*HZ
 stage.draw(dt*(review?.speed||1),t,review?reviewShot(s,review.angle):special?reviewShot(s):state==='demo'?shot(s):null,alpha)
 if(state==='run'&&s.armory)s.quickWeapon=quickWeapon()
 if(state==='run')hud.draw(s,stage,dt,map,showFPS,frameAvg,{touch:touch.active,gamepad:pad.active,sight:preferences.sight,television,coaching:preferences.coaching,damageFlash:preferences.damageFlash,toast:!!$('hint').textContent})
}
try{
 stage=new Stage($('world'))
 lobby();window.addEventListener('resize',()=>stage.resize())
 api('me').then(useProfile).catch(()=>toast('无法读取本机存档，请检查浏览器的存储权限'))
 requestAnimationFrame(frame)
}catch(e){$('fatal').hidden=false;$('fatal').textContent='无法加载 3D 场景，请使用支持 WebGL 2 的浏览器。'+e.message;console.error(e)}
