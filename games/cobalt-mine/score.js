// Full stereo sessions, decoded on demand. One current cue and one room bed.
// No download is needed outside the local game server.
const level={terminal:.44,reprise:.9,hearth:.83,warden:.74,quarry:.79,anvil:.91,ironclad:.94,escape:.91,reel:1.01,fire:.44,tunnel:.32}
export function createScore(ctx,bus,clock,offline){
 const tracks=new Map(),pending=new Map(),active=new Set()
 const marks=new Map()
 let disposed=false,serial=0,stage='',begin=0,last=0,danger=0,boss=0,pass=0
 const data=new Map()
 async function decode(id){
  const r=await fetch(new URL('./audio/'+id+'.ogg',import.meta.url))
  if(!r.ok)throw Error('Missing local track '+id)
  return ctx.decodeAudioData(await r.arrayBuffer())
 }
 async function prepare(settings){
  if(!offline||settings.muted||!settings.volume)return
  await Promise.all([settings.music&&'reel',settings.sfx&&!settings.solo&&'tunnel'].filter(Boolean).map(async id=>data.set(id,await decode(id))))
 }
 function fade(track,t,sec){
  if(!track)return
  const g=track.gain.gain
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
  else {g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}
  g.linearRampToValueAtTime(0,t+sec)
  track.player.stop(t+sec+.04)
 }
 function select(lane,id,fadeIn,transition,offset=0,carry=false){
  const prev=tracks.get(lane)
  if(prev?.id===id&&prev.offset===offset&&prev.carry===carry){pending.delete(lane);return}
  if(!id){pending.delete(lane);tracks.delete(lane);fade(prev,clock(),.38);return}
  const waiting=pending.get(lane)
  if(waiting?.id===id&&waiting.offset===offset&&waiting.carry===carry)return
  const token={id,key:++serial,offset,carry}
  pending.set(lane,token)
  function play(buffer){
   if(disposed||pending.get(lane)!==token)return
   pending.delete(lane)
   const now=clock(),gain=ctx.createGain(),player=ctx.createBufferSource()
   if(prev?.carry&&prev.player.buffer.duration)marks.set(prev.id,(now-prev.start)%prev.player.buffer.duration)
   const entry=carry&&marks.has(id)?marks.get(id):offset
   const track={id,gain,player,carry,offset,start:now-entry}
   player.buffer=buffer
   player.loop=id!=='reel'&&id!=='reprise'
   player.connect(gain);gain.connect(bus[lane])
   gain.gain.value=0
   gain.gain.setValueAtTime(0,now)
   gain.gain.linearRampToValueAtTime(level[id],now+fadeIn)
   fade(prev,now,transition)
   player.start(now,entry)
   player.onended=()=>{active.delete(track);player.disconnect();gain.disconnect()}
   tracks.set(lane,track);active.add(track)
  }
  if(offline){
   if(data.has(id))play(data.get(id))
  }else decode(id).then(play).catch(()=>{/* Other cues and controls still work without an audio decoder. */})
 }
 function update(scene,s,paused,settings,combatUntil){
  const now=clock(),inMine=scene==='demo'||scene==='run'
  if(stage!==scene||inMine&&s&&s.tick<last){
   stage=scene;begin=now;danger=boss=0
   if(inMine){pass++;marks.clear()}
  }
  if(s)last=s.tick
  if(paused&&!offline)return
  const chapter=inMine&&s?.prologue?.phase
  const bed=chapter==='echo'||chapter==='now'?null:chapter?'terminal':inMine?'tunnel':'fire'
  select('sfx',!settings.solo&&settings.sfx?bed:null,.85,.9)
  if(chapter){
   // A single continuous phrase over the rescue. Silence after the wheel breaks.
   // The departure is the only place the slow answer to the camp theme is heard.
   let cue='warden',offset=11.16,fade=.46
   if(chapter==='fight'){cue='anvil';offset=29.42;fade=.29}
   if(chapter==='power'||chapter==='ice')cue=null
   if(['farewell','now','echo'].includes(chapter)){cue='reprise';offset=0;fade=1.38}
   select('music',settings.music?cue:null,fade,.63,offset)
   return
  }
  let song='hearth'
  if(offline||scene==='demo'&&s&&!s.players&&s.tier===1&&now-begin<40.9)song='reel'
  else if(inMine&&s){
   const nearBoss=s.foes.some(e=>e.tag==='boss'&&e.hp>0&&Math.hypot(e.x-s.p.x,e.z-s.p.z)<13.5)
   if(nearBoss)boss=now+9
   if(now<combatUntil&&now-begin>5)danger=now+15
   const explore=pass%2?'quarry':'warden'
   const combat=pass%2?'ironclad':'escape'
   song=now<boss?'anvil':now<danger||s.channel?combat:explore
  }
  if(scene==='end'){
   const playing=tracks.get('music')
   if(settings.music&&playing){
     pending.delete('music')
     return
   }
  }
  select('music',settings.music?song:null,offline ? .09:1.02,1.05,0,scene==='run')
 }
 function destroy(){
  disposed=true;pending.clear();data.clear();tracks.clear()
  for(const {player,gain} of active){player.stop();player.disconnect();gain.disconnect()}
  active.clear()
 }
 return {update,prepare,destroy}
}
