import {chapters,lastDeparture,chapterLength,interactPrologue,prologueTarget,supply} from './prologue.js'
import {distance} from './map.js'
import {weapons} from './weapons.js'
const paper='#ffefcf',yellow='#ffe186',blue='#7effef',red='#ff9174',chalk='#bdd6ef',ink='#091124e8',edge='#4d647e'
const clamp=t=>Math.min(1,Math.max(0,t))

// Hand-drawn 16 px speaker tiles. Use the same lamp, scarf and apron colours as the cast.
const faces=[
 ['小满','#ef6073','#952947','#442538','#ffae79'],
 ['柏叔','#e39946','#ad4d2e','#64362b','#df9156'],
 ['阿芹','#4cd3b5','#19786d','#332745','#f7b08b'],
 ['米索斯','#76b7d3','#275379','#152138','#c8815d']
]
const head=[
 '      gggg      ',
 '    hhhgggha    ',
 '   ahhhwwhhaa   ',
 '   hhhgwwghaa   ',
 '  gygggggggggy  ',
 '  bbbssbbssbb   ',
 '  bbsksmssksb   ',
 '  bbsksmssksb   ',
 '  bsssssssssb   ',
 '  bbmmmmmmmbb   ',
 '   bbaaaaabb    ',
 '   ahhggghha    ',
 '  aahhaaghaaa   ',
 '  ahhaaagghaa   '
]
function portrait(who,x,y,n,box){
 let id=faces.findIndex(f=>who.includes(f[0]))
 if(id<0&&who==='你')id=3
 if(id<0)return
 const [,h,a,b,s]=faces[id]
 const shade={k:'#10162c',w:'#fffee1',y:'#ed8038',m:'#c76e51',s,b,h,a,g:'#ffc361'}
 const q=(i,j,w,t,c)=>box(x+i*n,y+j*n,w*n,t*n,c)
 q(0,0,16,16,a);q(.45,.45,15.1,15.1,'#102137')
 q(1.2,1.2,13.6,13.6,'#183348')
 for(let j=0;j<head.length;j++){
   const row=head[j]
   for(let i=0;i<row.length;i++)if(row[i]!==' ')q(i,j+1,1.09,1.09,shade[row[i]])
 }
 if(id===0){q(1,10,2,4,b);q(1,12,2,1,h);q(12,8,1,1,h);q(4,8,1,1,h)}
 if(id===1){q(4,9,8,1,b);q(5,10,6,1,'#dfceae');q(6,11,4,1,'#dfceae')}
 if(id===2){q(5,9,7,2,'#e1f4e8');q(7,12,1,3,'#e1f4e8');q(6,13,3,1,'#e1f4e8')}
 if(id===3){q(4,7,9,3,b);q(5,8,2,1,'#78faff');q(10,8,2,1,'#78faff');q(4,11,8,2,'#ae4f39')}
 return h
}

function instruction(s,keys,target){
 const p=s.p,q=s.prologue,{swap,follow,slash,skill,action,dash}=keys,go='按住 '+follow+' 寻路'
 if(interactPrologue(s))return action+'  '+(q.phase==='now'?'听剑鸣':q.phase==='power'?'留下雷弧，为列车送电':q.phase==='ice'?'把霜弦钉入断轨':'救起'+target.objective.split(' · ').pop())
 switch(q.phase){
 case 'street':return target.enemy?go+'，贴近后按住 '+slash+' 连斩':go+'，靠近药师按 '+action
 case 'crane':return target.enemy?(p.weapon===24?swap+' 换雷弧，靠近后用 '+skill+' 连锁':'近身 '+skill+' 连锁，按住 '+slash+' 追击'):go+'，靠近柏叔按 '+action
 case 'run':return go+' 冲过桥 · '+dash+' 翻滚躲落岩'
 case 'escort':
   if(q.waiting)return '灯车失去掩护！'+go+' 返回灯圈'
   if(target.enemy)return '贴近连斩 · 雷弧命中可修复灯车'
   return '留在灯圈内护送 · '+go
 case 'fight':
   if(q.vulnerable>s.tick)return q.side?'炉心正在坠落，准备近战':'铁钳即将落地，先破左右两钳'
   if(q.side)return p.weapon===24?'连斩叠霜，再用 '+skill+' 霜环打断':swap+' 换霜弦，连斩后用 '+skill+' 引爆'
   return go+' 砍断双钳 · '+dash+' 可反击天锤'
 case 'power':
   if(q.live)return go+' 返回电座'
   if(p.weapon!==26)return '按 '+swap+' 切到雷弧，去金圈接电'
   if(distance(p,supply)>2.45)return go+'，到金圈里用 '+skill
   return '现在按 '+skill+' 七连天雷，给电座充能'
 case 'ice':return go+' · 赶在断轨坍塌前封轨'
 case 'now':return go+' · 靠近两把剑按 '+action
 }
}
function time(n){
 n=Math.max(0,Math.ceil(n/30))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
export function drawPrologueHud(s,stage,{c,w,h,zoom,pad,touchscreen:touch,margin,plate,label,box,line,meter,diamond}){
 const p=s.p,q=s.prologue,t=s.tick,cx=w/2,cy=h/2,g=prologueTarget(s)
 const keys=pad?{follow:'X',swap:'RS',action:'A',skill:'LT',slash:'RT',dash:'B',heal:'Y',burst:'LB'}:
   touch?{follow:'搜箱',swap:'换武',action:'搜箱',skill:'战技',slash:'近战',dash:'翻滚',heal:'喝药',burst:'震荡'}:
   {follow:'V',swap:'R',action:'F',skill:'右键',slash:'J',dash:'空格',heal:'Q',burst:'E'}
 const cut=q.phase==='farewell'||q.phase==='echo',age=t-q.since
 const slim=w<885,low=h<510,top=margin
 const world=(x,y,z)=>stage.project(x,y,z).map(k=>k/zoom)
 const stamp=(text,x,y,color=paper,px=14)=>label(text,x,y,color,px,'center',true)
 const [x,y]=world(p.x,0,p.z)
 const strips=low?41:53,band=slim?46:62
 const captionY=h-margin-(cut?20:low?strips+3:touch?130:strips+13)
 const row=top+(slim?band+4:0)
 const offset=slim?row+53:top+68
 // Show both the locked footprint and impact time in projection. Attack
 // contact still comes entirely from simulation geometry.
 for(const a of q.hazards){
   if(a.fired)continue
   const left=a.at-t,u=clamp(1-left/a.delay)
   const tint=left<=8?'#fff5a6':'#ff695d'
   c.save()
   const zone=(r,fill,stroke,width)=>{
     c.beginPath()
     if(a.type==='横扫'){
       for(const [i,[X,Z]] of [[52,-1],[76,-1],[76,1],[52,1]].entries()){
         const pos=world(X,.08,a.z+r*Z)
         if(i)c.lineTo(...pos);else c.moveTo(...pos)
       }
       c.closePath()
     }else{
       const [X,Y]=world(a.x,.08,a.z),[X1,Y1]=world(a.x+r,.08,a.z),[X2,Y2]=world(a.x,.08,a.z+r)
       c.ellipse(X,Y,Math.hypot(X1-X,X2-X),Math.hypot(Y1-Y,Y2-Y),0,0,Math.PI*2)
     }
     c.fillStyle=fill;c.fill()
     c.strokeStyle=stroke;c.lineWidth=width;c.stroke()
   }
   zone(a.r,'#ff31252a','#390516e8',5)
   zone(a.r,'#ff312514',tint,2.6)
   zone(a.r*u,'#ff472940','#ffcf91',1.5)
   c.restore()
   if((a.type==='横扫'?Math.abs(p.z-a.z):distance(a,p))<a.r){
     stamp(a.type+'  ·  '+(p.dash?'移出红区':keys.dash+' 翻滚'),x,y+36,tint,15)
   }
 }
 for(const u of s.foes){
   if(!u.gear||u.hp<=0)continue
   const [X,Y]=world(u.x,3.68,u.z)
   if(Y<offset+19||X<42||X>w-42)continue
   const cold=u.frost>0&&u.weakUntil>=t
   stamp(u.gear+(cold?' · 霜 '+u.frost:''),X,Y-10,cold?blue:paper,13)
   meter(X-41,Y,82,6,u.hp/u.max,cold?blue:red,4)
 }
 if(g&&!cut&&(q.phase!=='fight'||g.enemy)){
   const [X,Y]=world(g.x,.13,g.z)
   const point=q.guide(s).point,[tx,ty]=world(point.x,.13,point.z)
   const a=Math.atan2(ty-y,tx-x),len=Math.hypot(tx-x,ty-y)
   const far=X<45||X>w-45||Y<offset+50||Y>captionY-58
   if(len>56&&!(g.enemy&&distance(g,p)<3.4)){
     c.save();c.translate(x,y);c.rotate(a)
     c.translate(Math.min(76,len*.58),0)
     c.beginPath();c.moveTo(12,0);c.lineTo(-8,10);c.lineTo(-3,0);c.lineTo(-8,-10);c.closePath()
     c.strokeStyle='#271529';c.lineWidth=4;c.stroke();c.fillStyle=g.color;c.fill()
     c.restore()
   }
   if(!g.enemy&&q.phase!=='escort'||far&&distance(g,p)>7){
     const left=Math.max(70,Math.min(w-70,X))
     const high=Math.min(captionY-84,Math.max(offset+33,Y-70))
     const words=(interactPrologue(s)?keys.action+'  ':'')+g.objective
     const width=Math.max(76,words.length*13+18)
     plate(left-width/2,high-12,width,24,ink,g.color,4)
     label(words,left,high,g.color,13,'center')
     if(!far)diamond(left,high+18,5,g.color)
   }
 }
 if(cut){
   const bars=clamp(age/16)*(low?18:35)
   box(0,0,w,bars,'#050a16');box(0,h-bars,w,bars,'#050a16')
 }else{
   const card=Math.min(235,(w-2*margin-10)*.5),r=w-margin-card
   const now=q.phase==='now',active=interactPrologue(s)
   plate(margin,top,card,band,ink,edge)
   plate(r,top,card,band,ink,q.hitAt>t-25?red:edge)
   const a=p.weapon===24?blue:p.weapon===26?yellow:chalk
   label(weapons[p.weapon].name,margin+11,top+14,a,slim?13:15)
   label(p.hp+(s.forge.shield?' +'+s.forge.shield:'')+' / '+p.max,margin+card-11,top+14,p.hp<50?red:paper,13,'right')
   meter(margin+11,top+27,card-22,slim?8:9,p.hp/p.max,p.hp<50?red:'#68dfa6',4)
   if(!slim)label(s.armory.length>1?keys.swap+'   切换  '+weapons[p.weapon===24?26:24].name:now?'故地重返':q.phase==='power'?'电座已充能':'雷弧已接入电座',margin+11,top+48,chalk,12)
   label(now?'北井站遗址':'乘客  '+q.saved+' / 9',r+12,top+14,paper,14)
   const timer=(q.phase==='ice'?q.breaks:now?chapterLength-195:lastDeparture)-t
   label(time(timer),w-margin-11,top+14,timer<900?red:yellow,15,'right')
   if(!slim)for(let j=0;j<9;j++)diamond(r+102+j*8,top+14,3.3,j<q.saved?yellow:edge)
   label(now?'剑鸣':q.phase==='escort'?'灯车':'列车',r+12,top+31,chalk,12)
   meter(r+46,top+27,card-92,8,q.train/100,q.train<42?red:yellow,5)
   label(q.train+'%',w-margin-11,top+31,paper,12,'right')
   if(!slim)label(now?'两把剑的余响':q.phase==='ice'?'断轨倒计时':q.phase==='fight'?'下次绞轨  '+time(q.strain-t):'封灯之夜  /  BURCOTECH',r+12,top+49,now?blue:chalk,12)
   const cw=Math.min(465,slim?w-margin*2:w-2*card-2*margin-18)
   const bad=q.waiting&&q.phase==='escort'
   plate(cx-cw/2,row,cw,slim?47:62,ink,bad?red:active?blue:'#8e7655')
   const tag=chapters[q.phase]+(q.phase==='fight'?(q.side?'  ·  炉心':'  ·  双钳'):'')
   const order=instruction(s,keys,g)
   label(tag,cx,row+(slim?13:17),yellow,slim?14:16,'center')
   label(order,cx,row+(slim?33:40),bad?red:active?blue:paper,Math.min(slim?14:16,(cw-16)/order.length),'center')
   if(q.phase==='fight'){
     const es=s.foes.slice(-3)
     const hp=es.reduce((n,e)=>n+Math.max(0,e.hp),0)+(q.side?0:2450)
     meter(cx-cw/2+10,row+(slim?44:55),cw-20,5,q.vulnerable>t&&!q.side?1:hp/4410,red,3)
   }
   if(!touch){
     const deck=[ [keys.slash,'连斩',p.blade],[keys.skill,p.weapon?weapons[p.weapon].skill:'弩矢',p.weapon?s.weaponState.cool:p.bolt],
       [keys.dash,'翻滚',p.dash],[keys.heal,'药剂 '+p.med,p.heal],[keys.burst,'震荡',p.charge===100?0:-1],
       [keys.action,'互动',active?0:-1] ]
     const pitch=Math.min((w-2*margin)/6,87)
     deck.forEach(([key,name,left],i)=>{
       const x=cx+(i-2.5)*pitch,y=h-margin-strips,busy=left>0
       const lit=!left&&(i===5||i===4||q.phase==='power'&&!q.live&&i===1)
       const text=busy&&left>20?(left/30).toFixed(1)+' s':name
       plate(x-pitch/2+2,y,pitch-4,strips,lit?'#144455ee':ink,lit?blue:edge,4)
       label(key,x,y+strips*.275,busy?chalk:yellow,low?12:14,'center')
       label(text,x,y+strips*.715,lit?blue:left?chalk:paper,low?12:13,'center')
       if(i===4)meter(x-pitch/2+5,y+strips-3,pitch-10,2,p.charge/100,blue)
     })
     if(w>953){
       label(pad?'LS  移动    X  寻路':'WASD  移动    V  寻路',margin,h-margin-20,paper,14,'left',true)
       label(pad?'Menu  暂停':'Esc  暂停',w-margin,h-margin-20,paper,14,'right',true)
     }
   }
   const proc=q.parried>t-23?'翻滚反击':q.iced>t?'霜环打断':q.pulse>t+94?'雷弧修复':null
   if(proc)stamp(proc,x,y-92,blue,16)
 }
 const voiceAge=t-q.said
 if(cut||voiceAge<160){
   const width=Math.min(w-2*margin,660),height=low?40:60,bottom=cut?h-(low?24:49):captionY
   const y=bottom-height
   c.save();c.globalAlpha=cut?1:clamp((160-voiceAge)/17)
   plate(cx-width/2,y,width,height,'#080e20ec','#74664f',5)
   const n=low?2:3
   const tint=width>=450&&portrait(q.who,cx-width/2+10,y+(height-16*n)/2,n,box)
   const inset=tint?16*n+24:0
   if(!tint)diamond(cx-width/2+12,y+height*.5,4,yellow)
   diamond(cx+width/2-12,y+height*.5,4,tint||yellow)
   const anchor=tint?cx-width/2+inset:cx,align=tint?'left':'center'
   label(q.who,anchor,y+height*.264,tint||yellow,low?12:14,align)
   label(q.text,anchor,y+height*.694,paper,Math.min(low?13:17,(width-inset-32)/q.text.length),align)
   c.restore()
 }
 const black=q.phase==='farewell'?clamp((age-255)/26):q.phase==='now'?clamp(1-age/25):q.phase==='echo'?clamp((age-172)/23):0
 if(black){c.save();c.globalAlpha=black;box(0,0,w,h,'#061128');c.restore()}
}
