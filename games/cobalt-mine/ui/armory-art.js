import {weaponBlocks} from '../weapon-view.js'

// Orthographic sprites from the same local boxes as the live model. A depth
// buffer keeps crossed blades, inset gems and a bow's strings in the right order.
const sprites=new Map()
const {abs,min,max,cos,sin,hypot}=Math
const hex=v=>'#'+v.toString(16).padStart(6,'0')
function project(blocks,angle){
  const c=cos(angle),s=sin(angle)
  function view(x,y,z){
    const u=.32*x+.947*z,d=-.947*x+.32*z,v=.95*y-.312*d
    return [u*c-v*s,-u*s-v*c,.95*d+.312*y]
  }
  // XYZ Euler rotation. Each axis spans half a box edge.
  return blocks.map(([x,y,z,w,h,d,rgb,glow=0,rz=0,rx=0,ry=0])=>{
    const a=cos(rx),b=sin(rx),e=cos(ry),f=sin(ry),g=cos(rz),i=sin(rz)
    const axes=[[w/2,0,0],[0,h/2,0],[0,0,d/2]].map(([x,y,z])=>{
      const u=x*g-y*i,v=x*i+y*g,t=z*e-u*f
      return view(u*e+z*f,a*v-b*t,b*v+a*t)
    })
    return {center:view(x,y,z),axes,rgb,glow}
  })
}

export function sprite(id,hero,custom){
  const blocks=custom||weaponBlocks(id)
  if(!blocks.length)return ''
  const boxes=project(blocks,custom?0:hero ? .49 : .74)
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const {center:[x,y],axes} of boxes){
    const span=i=>axes.reduce((sum,v)=>sum+abs(v[i]),0)
    left=min(left,x-span(0));right=max(right,x+span(0))
    top=min(top,y-span(1));bottom=max(bottom,y+span(1))
  }
  const scale=min((hero?312:84)/(right-left),(hero?190:84)/(bottom-top))
  const w=Math.ceil((right-left)*scale)+6,h=Math.ceil((bottom-top)*scale)+6
  const depth=new Float32Array(w*h).fill(-Infinity),pixels=new Uint32Array(w*h)
  for(const {center,axes,rgb,glow} of boxes){
    const x=(center[0]-left)*scale+3,y=(center[1]-top)*scale+3,z=center[2]*scale
    const edge=axes.map(v=>v.map(n=>n*scale))
    for(let k=0;k<3;k++){
      const [dx,dy,dz]=edge[k],side=Math.sign(dz)
      const [a,b,c]=edge[(k+1)%3],[d,e,f]=edge[(k+2)%3]
      const det=a*e-b*d
      if(abs(det)<.0001)continue
      const cx=x+side*dx,cy=y+side*dy,cz=z+abs(dz)
      const rx=abs(a)+abs(d),ry=abs(b)+abs(e)
      const light=side*(.64*dz-.73*dy-.24*dx)/hypot(dx,dy,dz)
      const gain=.65+.6*light+.28*glow,shine=max(0,light-.69)*125+13*glow
      const channel=shift=>min(255,max(0,((rgb>>shift)&255)*gain+shine))|0
      const color=(channel(16)<<16)|(channel(8)<<8)|channel(0)
      // Invert the two projected edge vectors at each pixel centre.
      for(let Y=Math.floor(cy-ry);Y<=cy+ry;Y++){
        for(let X=Math.floor(cx-rx);X<=cx+rx;X++){
          const u=((X+.5-cx)*e-(Y+.5-cy)*d)/det
          const v=((Y+.5-cy)*a-(X+.5-cx)*b)/det
          if(abs(u)>1||abs(v)>1)continue
          const i=Y*w+X,t=cz+u*c+v*f
          if(depth[i]>t)continue
          depth[i]=t;pixels[i]=color||1
        }
      }
    }
  }
  // Group horizontal runs by ink so a sprite stays one crisp, scalable image.
  const paths=new Map()
  for(let y=1;y<h-1;y++){
    let start=0,last=0
    for(let x=1;x<w;x++){
      const i=y*w+x
      let ink=pixels[i]
      if(!ink&&(pixels[i-1]||pixels[i+1]||pixels[i-w]||pixels[i+w]))ink=0x050d1b
      if(ink===last)continue
      if(last)paths.set(last,(paths.get(last)||'')+`M${start} ${y}h${x-start}v1H${start}Z`)
      last=ink;start=x
    }
  }
  const shapes=Array.from(paths,([ink,path])=>`<path fill="${hex(ink)}" d="${path}"/>`).join('')
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${shapes}</svg>`)
}

export function weaponSprite(id,hero=false){
  const key=id*2+Number(hero)
  if(!sprites.has(key))sprites.set(key,sprite(id,hero))
  return sprites.get(key)
}
