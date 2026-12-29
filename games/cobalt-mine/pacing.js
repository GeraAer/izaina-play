// Fixed-step simulation is independent of the display's render budget.
// Zero follows every presentation callback, including displays above 120 Hz.
export const frameOptions=[0,60,90,120]
export function graphicsDefaults(storage){
 if(storage.mineGraphics!=='3'){
   // Existing adaptive profiles get the full-quality preset once. Preserve
   // explicit battery saving on the devices where a player selected it.
   if(storage.quality!=='low')storage.quality='high'
   if(storage.mineCap==='120')storage.mineCap='0'
   storage.mineGraphics='3'
 }
 return frameLimit(storage.mineCap,'auto')
}
export function frameLimit(requested,quality){
 const target=frameOptions.includes(+requested)?+requested:0
 return quality==='low'?60:target
}
// Carry phase through normal refresh jitter, drop stale deadlines after a stall.
export function nextFrame(now,deadline,hz){
 if(!hz)return now
 const interval=1000/hz
 return now-deadline>=interval?now+interval:deadline+interval
}
// This budget affects only the WebGL buffer, never the DOM or input coordinates.
export function pixelRatio(width,height,dpr,quality,scale=1){
 const native=Math.min(1.45,dpr)
 if(quality==='high')return native
 const area=width*height
 const target=quality==='low'?Math.min(native*.78,Math.sqrt(740000/area)):
    Math.min(native,Math.sqrt(1380000/area))*scale
 return Math.min(native,Math.max(Math.min(1,Math.sqrt((quality==='low'?560000:890000)/area)),target))
}
export class FrameBudget{
 constructor(){this.refresh=60;this.reset()}
 reset(){this.start=0;this.frames=0;this.headroom=0;this.raf=0}
 observe(now){
  const dt=now-this.raf
  if(this.raf&&dt>4&&dt<18)this.refresh=Math.max(this.refresh*.998,Math.min(144,1000/dt))
  this.raf=now
 }
 adjust(now,limit,scale){
  if(!this.start){this.start=now;return scale}
  this.frames++
  const elapsed=now-this.start
  if(elapsed<980)return scale
  const fps=1000*this.frames/elapsed
  this.start=now;this.frames=0
  const goal=Math.min(limit||Infinity,this.refresh>76?90:60)
  if(fps<goal*.8){
    this.headroom=0
    return Math.max(.74,scale*(fps<goal*.6?.84:.93))
  }
  if(fps>=goal*.975){
    if(++this.headroom>=4){this.headroom=0;return Math.min(1.52,scale*1.07)}
  }else this.headroom=0
  return scale
 }
}
