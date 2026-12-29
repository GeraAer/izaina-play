import {threatProfile} from './threat.js'
import {pixelMarkup as icon} from './ui/pixels.js'
import {pieces} from './satchel.js'

export const villagers=[
 {key:'shop',name:'岚灯',role:'蓝图',x:-8.04,z:.94,ink:'#72eff9'},
 {key:'smith',name:'铁砂',role:'升级',x:-2.68,z:.12,ink:'#ffd073'},
 {key:'enchant',name:'星棠',role:'附魔',x:2.68,z:.12,ink:'#efb8ff'},
 {key:'jobs',name:'白栎',role:'委托',x:8.04,z:.94,ink:'#bcf595'}
]
export function villageMap(seed){
 return {seed,village:true,w:1,h:1,rooms:[],rocks:[],chests:[],gates:[]}
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const yaw=.115
export function stroll(p,dt,dx,dy,point){
 let x=dx*Math.cos(yaw)+dy*Math.sin(yaw),z=dy*Math.cos(yaw)-dx*Math.sin(yaw)
 if(point){x=point.x-p.x;z=point.z-p.z}
 const d=Math.hypot(x,z),step=Math.min(point?d:Infinity,dt*6.55*(point?1:Math.min(1,d)))
 const a=p.x,b=p.z
 if(d>0){
   p.x=clamp(p.x+x*step/d,-9.65,9.65)
   p.z=clamp(p.z+z*step/d,Math.abs(p.x)>5.01?.66:-.21,Math.abs(p.x)>4.18?5.97:6.54)
   p.angle+=Math.atan2(Math.sin(Math.atan2(x,z)-p.angle),Math.cos(Math.atan2(x,z)-p.angle))*(1-Math.exp(-dt*20))
 }
 const stride=Math.hypot(p.x-a,p.z-b)
 p.walk=stride>.0001
 p.step=(p.step||0)+stride*2.26
 return point&&Math.hypot(point.x-p.x,point.z-p.z)<.12
}
export function forgePanel({coins,estate:e,level=0},id,kit){
 const gear=pieces[id],up=gear?pieces[id+1]:null
 const fee=gear?gear.cost:(level+1)*80,amount=gear?e.shards:coins
 const hasNext=gear?!!gear.cost:level<6
 const stat=threatProfile(e,level,1,1,kit)
 const reason=!hasNext?'已满级':gear&&e.stash.includes(id+1)?'已有高一阶装备':amount<fee?'还差 '+(fee-amount)+(gear?' 碎晶':' 银币'):''
 const value=(n,plus,end='')=>'<strong>'+n+end+'</strong>'+(hasNext?' <b>›</b> <em>'+(n+plus)+end+'</em>':'')
 return '<section id="forgeDesk"><header>'+icon(gear?'prism':'sword')+'<div><small>铁砂的铁匠铺</small><h3>'+
    (gear?gear.name:'矿工锻造　+'+level)+'</h3></div><span>'+icon(gear?'ore3':'coin')+amount+'</span></header>'+
    (gear?'<p>'+gear.quality+(hasNext?'　›　'+up.quality:'')+'　'+gear.ability+'</p><p>'+(hasNext?up:gear).desc+'</p>':
    '<div class="forgeStats"><div>锻造生命<br>'+value(level*8,8)+'</div><div>锻造攻击<br>'+value(level*12,12,'%')+'</div><div>总战力<br>'+value(stat.power,20)+'</div></div>')+
    '<div class="row"><button id="forgeBack">返回</button><button id="forgeGoods">'+(gear?'回背包':'锻造词条')+'</button>'+
    '<button data-pad-default class="primary" id="forgeNow" '+(reason?'disabled':'')+'>'+(reason||(gear?'升阶':'升级')+'　'+fee+(gear?' 碎晶':' 银币'))+'</button></div></section>'
}
const html='<div class="vTop"><button id="vExit" title="返回营地 Esc"><b>‹</b> 营地</button><button id="vStats" aria-label="村庄记录"></button><div id="vFunds"></div></div>'+
 villagers.map(({key,name,role,ink},i)=>'<button class="vName" id="v-'+key+'" style="--tone:'+ink+'" data-stop="'+i+'"><small>'+name+'</small>'+role+'</button>').join('')+
 '<div class="vBottom"><button id="vPack">'+icon('pack')+'背包</button><button id="vTalk" class="primary"></button><button id="vRail">调车站</button>'+
 '<button id="vGo">'+icon('sword')+'下井</button></div><div id="vGuide"></div>'

export function enterVillage(stage,p,handlers){
 const root=document.createElement('section')
 root.id='village';root.setAttribute('aria-label','灯火村');root.innerHTML=html
 document.body.append(root);document.body.classList.add('inVillage')
 const find=id=>root.querySelector('#'+id),tags=Array.from(root.querySelectorAll('.vName'))
 const view=stage.village(villagers)
 let goal=null,near=-1,chosen=1,last='',stickX=0,stickY=0
 function refresh({estate,level,coins},tier,kit){
   const stats=threatProfile(estate,level,tier,1,kit)
   view.record(estate.crowns,estate.railLog||0)
   find('vStats').innerHTML='<strong>灯火村</strong><span>Lv.'+stats.level+'　战力 '+stats.power+'</span>'+
      '<i style="--xp:'+(stats.next?100*stats.xp/stats.next:100)+'%"></i>'
   find('vStats').title=stats.next?'经验 '+stats.xp+' / '+stats.next+'　·　撤离后结算':'等级已满'
   find('vFunds').innerHTML=icon('coin')+coins+icon('ore3')+estate.shards
 }
 function visit(i,auto=true,gear){
   chosen=i;goal={...villagers[i],npc:i,auto,gear}
 }
 function talk(gear){
   if(near<0){visit(chosen);return}
   p.angle=Math.PI;goal=null
   handlers.talk(villagers[near].key,gear)
 }
 for(const [i,n] of tags.entries())n.onclick=()=>visit(i)
 find('vTalk').onclick=()=>talk()
 find('vExit').onclick=handlers.exit
 find('vStats').onclick=handlers.career
 find('vPack').onclick=handlers.pack
 find('vGo').onclick=handlers.depart
 find('vRail').onclick=handlers.rail
 let shot
 root.onpointerdown=e=>{
   if(e.target!==root||!shot||e.button!==0)return
   const sx=(e.clientX-innerWidth*.5)*shot.span/innerHeight
   const sz=((e.clientY/innerHeight-.5)*shot.span-shot.y*Math.cos(shot.height))/Math.sin(shot.height)
   const x=shot.x+sx*Math.cos(yaw)+sz*Math.sin(yaw),z=shot.z+sz*Math.cos(yaw)-sx*Math.sin(yaw)
   const i=villagers.findIndex(a=>Math.abs(a.x-x)<2.34&&z<a.z-.58&&z>a.z-8)
   if(i!==-1)visit(i)
   else goal={x:clamp(x,-9.65,9.65),z:clamp(z,.75,5.94),npc:null}
 }
 function control(event){
   stickX=event.x;stickY=event.y
   if(event.exit)handlers.exit()
   else if(event.depart)handlers.depart()
   else if(event.career)handlers.career()
   else if(event.pack)handlers.pack()
   else if(event.cycle)visit((chosen+event.cycle+4)%4,false)
   else if(event.talk)talk()
 }
 function draw(time,dt,keys,pad,modal,tab){
   if(!pad||modal)stickX=stickY=0
   const down=(a,b)=>+(keys.has(a)||keys.has(b))
   const dx=stickX+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
   const dy=stickY+down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
   if(dx||dy||modal)goal=null
   if(modal)p.walk=false
   else{
     const arrived=stroll(p,dt,dx,dy,goal)
     near=villagers.findIndex(v=>Math.hypot(p.x-v.x,p.z-v.z)<1.94)
     if(arrived){
       const target=goal;goal=null;p.walk=false
       if(target.npc!=null){p.angle=Math.PI;chosen=target.npc;if(target.auto&&near===target.npc)talk(target.gear)}
     }else if(!goal&&near>=0)chosen=near
   }
   const aspect=innerWidth/innerHeight,span=Math.max(12.63,Math.min(16.5,26.25/aspect))
   const edge=Math.max(.96,12.48-span*aspect/2)
   shot={angle:yaw,height:.488,span,x:clamp(p.x*.94,-edge,edge),z:1.04+(p.z-3)*.23,y:1.69}
   const who=villagers.find(a=>a.key===tab)
   const focus=who||(tab==='forge'?villagers[1]:null)
   p.gear=!!(focus&&aspect>1)
   if(focus&&aspect>1)shot={angle:0,height:.24,span:6.2,x:focus.x+(tab==='forge'?1.48:1.84)*aspect,y:1.88,z:focus.z-2.39}
   view.draw(time,near)
   stage.draw(dt,time,shot)
   if(modal)return
   for(const [i,v] of villagers.entries()){
     const [x,y]=stage.project(v.x,4.04,v.z-2.17),n=tags[i]
     n.hidden=x<47||x>innerWidth-47
     n.style.left=Math.round(x)+'px';n.style.top=Math.max(innerHeight<510?78:113,Math.round(y))+'px'
     n.classList.toggle('vOn',near===i||goal?.npc===i)
   }
   const line=(pad?'A　':'')+(near>=0?villagers[near].role+' · '+villagers[near].name:'找'+villagers[chosen].name)
   if(line!==last){
     find('vTalk').textContent=last=line
     find('vGuide').textContent=pad?'左摇杆 移动　 LB / RB 找人　 A 交谈　 Y 记录　 B 返回':('ontouchstart' in window?'点招牌找人　·　点地面走动':'WASD 移动　·　E 交谈　·　C 记录　·　点击招牌找人')
   }
 }
 return {draw,control,talk,visit,refresh,release(){root.remove();document.body.classList.remove('inVillage')}}
}
