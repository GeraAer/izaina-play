import {revenantTarget,soulColor} from '../revenant.js'
import {racerTarget,racers} from '../racer.js'
import {landmarkName} from '../landmarks.js'
import {beacon} from '../wayfinding.js'
import {FLOORS,floorCleared} from '../floors.js'
import {distance,roomAt} from '../map.js'

// The camera looks towards (-sin(a),-cos(a)) in the X/Z plane. Its screen
// right is (cos(a),-sin(a)). Keep the map, player arrow and WASD axes aligned.
const sea='#78f9f5', ember='#ff694f', lilac='#d79dff', loot='#ffcb62'
const legend=[['gate','蓝门',sea],['chest','宝箱',loot],['elite','精英',lilac],['boss','首领',ember],['foe','敌人','#ff5c57']]

export function atlas(ctx,{label,plate,line,diamond,box,pins}) {
  function marker(type,x,y,r,color) {
    ctx.save()
    ctx.translate(x,y)
    ctx.fillStyle=color
    ctx.strokeStyle='#071421'
    ctx.lineWidth=1.4
    if(type==='stair'){
      ctx.fillStyle='#09191e'
      ctx.fillRect(-r-1,-r-1,2*r+2,2*r+2)
      ctx.fillStyle=color
      for(let j=0;j<3;j++)ctx.fillRect((j*2/3-1)*r,(1-(j+1)*2/3)*r,2*r/3,(j+1)*2*r/3)
    }else if(type==='gate'){
      ctx.beginPath()
      ctx.arc(0,0,r+1,0,Math.PI*2)
      ctx.fillStyle='#071421'
      ctx.fill()
      ctx.strokeStyle=color
      ctx.lineWidth=r*.48
      ctx.stroke()
      diamond(0,0,r*.48,color)
    }else if(type==='boss'){
      ctx.beginPath()
      ctx.moveTo(-r,r*.7)
      ctx.lineTo(-r*1.25,-r*.8)
      ctx.lineTo(-r*.52,-r*.25)
      ctx.lineTo(0,-r*1.25)
      ctx.lineTo(r*.52,-r*.25)
      ctx.lineTo(r*1.25,-r*.8)
      ctx.lineTo(r,r*.7)
      ctx.closePath()
      ctx.stroke()
      ctx.fill()
    }else if(type==='elite'){
      diamond(0,0,r+1,'#091327')
      diamond(0,0,r,color)
      diamond(0,0,r*.42,'#172137')
    }else if(type==='vein'){
      diamond(0,0,r+1.5,'#301826')
      diamond(0,0,r,color)
      diamond(0,0,r*.38,'#fffcdb')
    }else if(type==='aid'||type==='down'){
      box(-r-1,-r*.4-1,r*2+2,r*.8+2,'#061324')
      box(-r*.4-1,-r-1,r*.8+2,r*2+2,'#061324')
      box(-r,-r*.35,r*2,r*.7,color)
      box(-r*.35,-r,r*.7,r*2,color)
    }else if(type==='chest'){
      box(-r-1,-r-1,r*2+2,r*2+2,'#061324')
      box(-r,-r,r*2,r*2,color)
    }else{
      ctx.beginPath()
      ctx.arc(0,0,r,0,Math.PI*2)
      ctx.stroke()
      ctx.fill()
    }
    ctx.restore()
  }

  function chart(s,cx,cy,w,h,angle,full) {
    const {m,p}=s
    const soul=revenantTarget(s)
    const cos=Math.cos(angle),sin=Math.sin(angle)
    const span=(x,z)=>x*Math.abs(cos)+z*Math.abs(sin)
    const u=Math.min(w/span(m.w,m.h), h/span(m.h,m.w))
    function point(o){
      const x=(o.x/32-(m.w-1)*.5)*u,z=(o.z/32-(m.h-1)*.5)*u
      return [cx+x*cos-z*sin,cy+x*sin+z*cos]
    }
    // Only the expanded atlas lays out text. Reserve the symbol and click zone first.
    const blocked=full?[]:null,captions=full?[]:null
    const keep=(x,y,r)=>blocked.push([x,y,r,r])
    function caption(text,x,y,tone,size,offset,order){
      captions.push({text,x,y,tone,size,offset,order})
    }
    function trialSpot(b){
      const [x,y]=point(b)
      for(const g of m.gates){
        const [a,d]=point(g),dx=x-a,dy=y-d,n=Math.hypot(dx,dy),limit=u*.14+10
        if(n<limit)return n?[a+dx*limit/n,d+dy*limit/n]:[a,d-limit]
      }
      return [x,y]
    }
    if(full){
      for(const g of m.gates)keep(...point(g),s.voyage?12:u*.14+1)
      for(const b of m.chests)if(!b.open&&(distance(p,b)<18||m.rooms[b.room].seen))keep(...point(b),4)
      for(const o of m.caches||[])if(!o.spent)keep(...point(o),8)
      keep(...point(p),12)
    }
    if(full&&pins&&s.armory&&!s.spar&&s.expedition?.quarry&&s.artifact==null){
      pins.length=0
      const mark=(o,mode,text)=>{const [x,y]=mode===6?trialSpot(o):point(o);pins.push({x,y,o,m,mode,text})}
      const rival=m.racer&&racerTarget(s)
      if(rival)mark(rival,7,racers[m.racer.kind].name)
      if(soul)mark(soul,10,soul.objective)
      for(const b of m.trials||[])if(b.phase!=='done')mark(b,6,b.name)
      for(const g of m.gates)if(!s.voyage&&!s.tide||g.on)mark(g,0,'蓝门')
      if(s.voyage&&s.voyage.cleared===s.floor&&s.floor<3)for(const [index,port] of s.voyage.ports.entries())mark(port,index+1,port.name)
      if(s.tide)for(const o of m.rooms){
        if(o.id===2&&s.tide.live&&!s.tide.won)mark(o,3,'吞钟巨鲸')
        if(o.id!==2&&o.id!==6&&!(s.tide.mask&1<<o.id))mark(o,10+o.id,o.title)
      }
      if(!s.voyage&&!s.tide&&!floorCleared(s))mark(m.rooms[m.boss],4,'本层首领')
      for(const o of m.caches||[])if(!o.spent)mark(o,2,'补给台')
      for(const o of m.chests)if(!s.tide&&!s.voyage&&!o.open&&(distance(p,o)<18||m.rooms[o.room].seen))mark(o,5,o.royal?'秘藏':'宝箱')
    }
    const here=roomAt(m,p)
    for(const room of m.rooms)for(const id of room.links){
      if(id<room.id)continue
      const next=m.rooms[id]
      line(...point(room),...point(next),room.seen||next.seen?'#7e9ba8':'#3d5061',u*.15)
    }
    for(const room of m.rooms){
      const [x,y]=point(room),r=u*.37
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(angle)
      plate(-r,-r,r*2,r*2,room===here?'#206477':room.seen?'#385369':'#233446',
            room===here?sea:room.seen?'#819db2':'#496076',r*.31)
      ctx.restore()
      if(room.kind==='boss'&&!floorCleared(s))marker('boss',x,y,u*.183,ember)
      else if(room.kind==='elite'&&s.foes.some(f=>f.tag==='elite'&&f.room===room.id&&f.hp>0)){
        const shared=m.gates.some(g=>g.room===room.id)
        marker('elite',x,shared?y-u*.32:y,u*(shared?.115:.162),lilac)
      }
      if(s.tide){
        if(room.id!==6&&room.id!==2)diamond(x,y,u*.11,s.tide.mask&1<<room.id?'#61ffde':'#ffd26b')
        if(full)caption(room.title,x,y,room===here?sea:'#e0effa',12,-Math.max(16,u*.28),1)
      }
      if(full&&(room.kind==='boss'||room.kind==='elite'||s.tide))keep(x,y,u*(room.kind==='boss'?.19:.115))
      if(full&&!s.tide&&!s.voyage&&u>55&&room.seen)caption(landmarkName(m,room)||room.title,x,y,room===here?sea:'#e0effa',12,u*.31,4)
    }
    for(const stair of m.stairs||[]){
      const [xx,yy]=point({x:stair.x+stair.dx*8.4,z:stair.z+stair.dz*8.4}),up=stair.dir>0
      marker('stair',xx,yy,full?6:3.5,up?loot:sea)
      if(full){keep(xx,yy,6);caption(stair.to+'F',xx,yy,up?loot:sea,12,-15,0)}
    }
    for(const spot of m.caches||[])if(!spot.spent)marker('aid',...point(spot),full?7:4,spot.ready?'#74ff93':'#99a8b0')
    if(full)for(const b of m.trials||[]){
      if(b.phase==='done')continue
      const [x,y]=trialSpot(b)
      keep(x,y,7)
      diamond(x,y,7,'#142031');diamond(x,y,5,'#ffaa42');diamond(x,y,2,'#421738')
      if(u>=68)caption(b.name,x,y,'#ffd797',11,16,2)
    }
    for(const w of m.workshops||[])if(full||m.rooms[w.room].seen){
      const [x,y]=point(w)
      ctx.strokeStyle=w.age>=0?'#fd7864':w.cool?'#a7abb4':'#ffba67'
      ctx.lineWidth=1.7;ctx.strokeRect(x-3,y-3,6,6)
      if(full){keep(x,y,4);if(u>=78)caption(w.name,x,y,'#ffcf86',11,-15,3)}
    }
    if(s.voyage){
      for(const o of m.rooms[0].solids){
        const [x,y]=point(o),k=u/32
        ctx.save();ctx.translate(x,y);ctx.rotate(angle)
        box(-o.w*k,-o.d*k,2*o.w*k,2*o.d*k,o.low?'#7199a5':'#122d43')
        ctx.restore()
      }
      if(s.voyage.cleared===s.floor&&s.floor<3)for(const port of s.voyage.ports){
        const [x,y]=point(port)
        marker('vein',x,y,full?8:3.2,port.color)
        if(full)label(port.name,x,y-16,port.color,12,'center',true)
      }
    }
    for(const gate of m.gates){
      marker('gate',...point(gate),s.voyage?(full?11:4.8):u*.14,gate.on?sea:'#5084ad')
      if(gate.on){
        const [x,y]=point(gate)
        ctx.beginPath();ctx.arc(x,y,(s.voyage?u*.21:u)*(.25+.028*Math.sin(s.tick*.15)),0,Math.PI*2)
        ctx.strokeStyle='#74ffef8a';ctx.lineWidth=1.5;ctx.stroke()
      }
    }
    const dest=beacon(s)
    if(dest){
      const [x,y]=point(dest)
      ctx.beginPath();ctx.arc(x,y,full?13:7,0,Math.PI*2)
      ctx.strokeStyle=dest.color;ctx.lineWidth=2;ctx.stroke()
    }
    for(const chest of m.chests){
      if(!chest.open&&(distance(p,chest)<18||full&&m.rooms[chest.room].seen))
        marker('chest',...point(chest),full?3.3:1.8,loot)
    }
    for(const foe of s.foes){
      if(s.voyage&&foe.hp>0&&(foe.star||foe.tag==='elite'))marker(foe.star?'boss':'elite',...point(foe),full?9:4.5,foe.star?ember:lilac)
      else if(foe.hp>0&&(s.voyage||distance(p,foe)<12.6))marker('foe',...point(foe),full?3.8:2,'#ff5c57')
    }
    const {vein,aid}=s.encounters||{}
    if(vein)marker('vein',...point(vein),full?8:4.7,loot)
    if(aid)marker('aid',...point(aid),full?8:4.7,'#74ff93')
    if(s.players){
      const mate=s.players[1-p.slot]
      marker(mate.hp?'foe':'down',...point(mate),full?7:4,mate.hp?'#80ffae':ember)
    }
    const rival=m.racer&&racerTarget(s)
    if(rival){
      const [a,b]=point(rival)
      diamond(a,b,full?10:6,'#281713');diamond(a,b,full?8:4,'#ff995c');diamond(a,b,2,'#fff2cf')
      if(full)label(m.racer.phase==='drop'?'行囊':racers[m.racer.kind].name,a,b-17,'#ffe0a6',13,'center',true)
    }
    if(soul){
      const [x,y]=point(soul)
      marker('vein',x,y,full?8:3.5,soulColor)
      if(full){keep(x,y,8);caption('追魂',x,y,soulColor,13,-17,0)}
    }
    if(full)for(const {text,x,y,tone,size,offset,order} of captions.sort((a,b)=>a.order-b.order)){
      const sw=Math.ceil(text.length*size*.5)+2,sh=Math.ceil(size/2)+1
      for(const d of [offset,-offset,offset*1.65,-offset*1.65,offset*2.2,-offset*2.2]){
        const z=y+d
        if(Math.abs(x-cx)+sw>w/2||Math.abs(z-cy)+sh>h/2||Math.abs(d)>Math.max(23,u*.46))continue
        if(blocked.some(([u,v,a,b])=>Math.abs(u-x)<sw+a&&Math.abs(v-z)<sh+b))continue
        label(text,x,z,tone,size,'center',true)
        blocked.push([x,z,sw+2,sh+2])
        break
      }
    }
    const [px,py]=point(p)
    ctx.save()
    ctx.translate(px,py)
    ctx.rotate(angle-p.angle)
    const r=full?10:6.6
    ctx.beginPath()
    ctx.moveTo(0,r*1.28)
    ctx.lineTo(-r*.77,-r*.82)
    ctx.lineTo(0,-r*.5)
    ctx.lineTo(r*.77,-r*.82)
    ctx.closePath()
    ctx.strokeStyle='#061223'
    ctx.lineWidth=2.2
    ctx.stroke()
    ctx.fillStyle='#fffbef'
    ctx.fill()
    ctx.restore()
  }
  return function drawMap(s,cx,cy,size,angle,full,pad) {
    const x=Math.round(cx-size/2),y=Math.round(cy-size/2)
    const compact=size<145,tall=full?51:0,foot=full?48:compact?0:24
    plate(x,y,size,size,'#071626ec','#547185',9)
    const top=y+tall,bottom=y+size-foot
    const grid=full?32:18
    for(let dx=grid;dx<size-8;dx+=grid)line(x+dx,top+6,x+dx,bottom-6,'#83a2b312',1)
    for(let dy=top+grid;dy<bottom-8;dy+=grid)line(x+6,dy,x+size-6,dy,'#83a2b312',1)
    chart(s,cx,(top+bottom)/2,size-9,bottom-top-8,angle,full)
    if(!full){
      if(!compact){
        line(x+8,bottom,x+size-8,bottom,'#42556a')
        label((pad?'View   ':'M   ')+(s.tide?'潮汐图':s.voyage?'航海图':'矿区图'),cx,bottom+11,'#c6dce7',12,'center')
      }
      return
    }
    label(s.tide?'盐灯沉城 · '+s.tide.count+' 灯':s.voyage?s.m.rooms[0].title:s.floor?s.floor+'F · '+FLOORS[s.floor-1].name:'T'+s.tier+'   /   矿区图',x+21,y+25,'#ffe1a0',18)
    if(s.tide&&size>450)label('点选灯塔 · 金色待点亮',cx+32,y+25,'#abfbf2',13,'center')
    else if(s.voyage&&size>450)label(s.voyage.cleared<s.floor?'击败首领打开蓝门':s.floor===3?'前往蓝门 · 守住三秒':pad?'按左摇杆切换航标':'点选航标 · 或从蓝门撤离',cx+32,y+25,'#c2dce5',13,'center')
    else if(pins?.length&&size>450)label(pad?'按左摇杆切换目的地':'点图标标记 · 橙菱为工匠台',cx+32,y+25,'#c2dce5',13,'center')
    label((pad?'View':'M')+'   收起',x+size-21,y+25,sea,14,'right')
    line(x+18,top-1,x+size-18,top-1,'#455d71')
    line(x+18,bottom,x+size-18,bottom,'#455d71')
    const keys=[...legend]
    if(!s.tide&&!s.voyage&&s.floor&&size>=392)keys.push(['stair','楼梯',loot])
    if(s.encounters?.vein)keys.push(['vein','矿脉',loot])
    if(s.encounters?.aid)keys.push(['aid','补给','#74ff93'])
    if(s.players)keys.push(['foe','队友','#80ffae'])
    const spacing=Math.min((size-14)/keys.length,92)
    keys.forEach(([type,caption,color],i)=>{
      const px=cx+(i-(keys.length-1)/2)*spacing
      marker(type,px-17,bottom+23,type==='foe'?4:5,color)
      label(caption,px-7,bottom+23,'#dce7ed',spacing<53?11:13)
    })
  }
}

