import {vestFinish} from '../vest-view.js'
import {packCanvas} from './pack-icons.js'

// The same plate, enamel, scarf and lamp colours as the jointed model.
// Portraits face slightly left so the near shoulder can show its equipment.
const miner={dark:0x143951,coat:0x0e6871,plate:0x13a59d,trim:0xffda77,cloth:0xeb3420,glow:0x19ecff}
const ink='0a1025',ivory='fffbd3',brass='e39538',hide='692f29',aqua='4cfff5'
const cache=new Map()
const hex=n=>n.toString(16).padStart(6,'0')
function lighten(n){
 let out=0
 for(const shift of [0,8,16]){
   const v=n>>shift&255
   out|=Math.round(v+(255-v)*.45)<<shift
 }
 return hex(out)
}

export function packCoat(id){
 const finish=id===0?miner:vestFinish(id)
 if(!finish)return ''
 if(!cache.has(id))cache.set(id,portrait(id,finish))
 return cache.get(id)
}

function portrait(id,f){
 const [dark,coat,plate,trim,cloth,glow]=[f.dark,f.coat,f.plate,f.trim,f.cloth,f.glow].map(hex)
 const shine=lighten(f.plate),fold=lighten(f.cloth)
 const {poly:p,oval:o,line:l,gem,glint,svg}=packCanvas()
 const metal=[dark,coat,plate,glow,trim,shine,ivory]
 function jewel(x,y,w,h,c){
   gem(x,y,w+1,h+1,metal)
   p(dark,x-w,y,x,y-h,x+w,y,x,y+h)
   p(c,x-w+1,y,x,y-h+1,x+w-1,y,x,y+h-1)
   l(ivory,x-1,y-1,x,y-2)
 }
 function box(x,y,w,h,c){p(c,x,y,x+w,y,x+w,y+h,x,y+h)}
 // Back gear rises above the shoulder line.
 if(id===0){
   p('8c1d36',26,26,38,20,46,19,42,23,46,25,33,30)
   p(cloth,31,24,41,18,46,19,38,24)
 }else if(id===1){
   for(const x of [4,35]){
     box(x,14,8,18,hide);box(x,14,8,8,cloth)
     box(x+2,14,3,8,trim);box(x,22,8,2,plate)
   }
 }else if(id===2){
   for(const d of [-1,1])for(let i=2;i>=0;i--){
     const x=24+(22-i)*d,y=5+i*7
     p(dark,24+d*10,18+i*3,x,y,x-d,y+8,24+10*d,31+i)
     p(plate,24+d*10,19+i*3,x,y,x-2*d,y+7,24+10*d,29+i)
     p(i===1?glow:trim,24+d*10,18+i*3,x,y,x-2*d,y+4,24+10*d,24+i*2)
   }
 }else if(id===3){
   for(const x of [4,38]){
     box(x,12,6,21,coat);box(x,11,4,11,plate)
     p(glow,x,15,x+2,7,x+5,14,x+4,19,x,18)
     l(ivory,x+1,14,x+2,9)
   }
 }else if(id===6||id===8){
   p(cloth,9,24,37,21,44,42,34,40,29,46,19,40,8,45)
   l(trim,9,43,13,30);l(trim,40,29,43,41)
 }

 // Stepped cuirass, belt and shoulder caps.
 p(dark,12,24,34,23,40,36,34,42,22,45,11,42,9,34)
 p(coat,11,28,28,26,34,39,22,43,12,40)
 p(plate,12,29,21,31,20,40,12,37)
 p(plate,22,31,31,28,30,37,22,40)
 l(trim,13,39,21,42);l(brass,22,42,31,39)
 for(const right of [false,true]){
   const x=right?36:10,y=right?28:27
   const m=id===6&&!right?'228a9a':plate
   p(ink,x-6,y+1,x-4,y-3,x+4,y-3,x+7,y+4,x+6,y+10,x,y+13,x-6,y+10)
   p(dark,x-5,y+1,x+4,y-1,x+6,y+9,x,y+12,x-5,y+9)
   l(trim,x-4,y+8,x,y+10);l(coat,x,y+10,x+5,y+8)
   const count=id===3||id===5?3:1
   for(let i=count-1;i>=0;i--){
     const a=x+i*(right?1:-1),b=y+i*3
     p(coat,a-6,b,a+4,b-3,a+7,b+2,a+6,b+6,a,b+8,a-6,b+5)
     p(m,a-6,b,a+3,b-3,a+6,b+1,a,b+6,a-6,b+4)
     p(right?shine:trim,a-6,b,a+3,b-3,a+6,b+1,a,b+3)
     l(i===0?trim:dark,a-6,b+4,a,b+6)
   }
   if(id===1){
     for(const u of [-4,-1])l(dark,x+u,y+2,x+u+1,y+5)
     box(x-3,y+8,6,4,hide);box(x-3,y+8,6,2,brass)
   }
   if(id===3||id===6)jewel(x,y+3,3,4,id===6&&!right?aqua:glow)
   if(id===8)jewel(x,y+4,3,3,glow)
 }
 for(const d of [-1,1]){
   l(dark,21+d*8,31,21+d*3,37,1.6)
   l(id===0?hide:trim,21+d*8,31,21+d*3,36,1.1)
 }
 jewel(21,36,4,5,glow)
 if(id===0||id===1){
   box(11,37,6,6,hide);box(11,37,6,3,brass);box(13,39,2,2,trim)
   box(27,36,4,6,dark);box(27,36,4,2,trim);box(28,39,2,2,glow)
 }

 // Hood, wrap and shadowed visor.
 p(dark,10,12,24,6,37,11,36,24,30,30,21,33,10,29)
 p(ink,10,14,30,16,29,26,21,30,10,26)
 p(plate,9,15,13,16,13,25,10,26)
 p(plate,27,16,31,15,31,25,27,27)
 p(coat,31,16,36,14,36,24,31,26)
 p(cloth,10,23,20,25,31,23,31,29,21,32,10,28)
 p(fold,10,23,20,25,31,23,28,26,17,27,10,26)
 p(dark,11,28,21,30,30,28,22,32)
 for(const x of [15,23]){
   box(x,19,3,4,'53dfff')
   box(x,19,3,3,'bdffff')
   l(plate,x-1,17,x+2,18)
 }
 // Faceted helmet with a projecting brow, lit on the left.
 p(coat,9,15,11,9,17,6,30,6,36,10,38,15,29,18,16,17)
 p(plate,9,15,11,9,17,6,29,6,31,11,28,16)
 p(shine,11,10,17,6,29,6,34,9,26,11)
 p(trim,15,7,20,5,28,6,24,8)
 p(dark,8,14,29,15,38,12,38,16,29,19,8,17)
 p(id===0?plate:trim,8,13,29,15,38,12,37,14,29,17,8,15)
 if(id!==7)jewel(33,20,3,4,id===0?brass:glow)

 switch(id){
 case 0:
   p('49d6b6',16,11,19,5,24,4,21,11)
   box(14,10,10,8,hide);box(14,9,9,8,brass)
   box(15,10,7,6,trim);box(16,10,5,5,ivory)
   break
 case 1:
   p(brass,9,10,14,5,29,4,36,8,29,12)
   p(trim,9,10,14,5,29,4,34,7,24,9)
   for(const x of [12,25]){
     p(coat,x,13,x+3,5,x+7,4,x+4,13)
     l(shine,x+1,11,x+4,5)
   }
   l(trim,6,14,27,16,1.1)
   box(14,10,10,8,coat);box(14,10,9,7,trim)
   box(16,11,5,5,brass);box(17,11,3,4,ivory)
   break
 case 2:
   p(cloth,17,11,18,5,31,2,24,7,22,13)
   l(trim,18,7,29,2)
   p(glow,26,16,36,13,43,6,38,17,28,19)
   l(trim,28,16,37,12)
   jewel(19,14,5,6,glow)
   break
 case 3:
   for(const x of [10,24]){
     box(x,5,8,8,coat);box(x,5,6,7,plate)
     box(x,4,8,3,trim);box(x,4,5,2,ivory)
   }
   box(12,24,17,6,dark)
   for(let x=13;x<29;x+=3)l(glow,x,25,x,28)
   jewel(20,13,5,6,glow)
   break
 case 4:
   p(coat,6,16,10,10,21,7,36,10,40,15,28,18,18,15)
   p(plate,6,16,10,9,21,7,30,10,18,15)
   p(shine,7,14,12,8,25,7,18,10)
   p(trim,6,15,15,12,27,16,40,14,29,18,16,15)
   p(coat,20,10,12,7,9,3,16,3,21,7,26,2,35,2,29,7)
   p(glow,21,8,26,2,35,2,28,5)
   p(plate,10,3,17,3,21,8)
   jewel(19,14,4,5,glow)
   // Lantern carried on the exposed shoulder.
   box(34,23,10,13,hide);box(35,24,8,10,coat)
   box(36,24,6,8,glow);box(37,25,3,6,ivory)
   box(33,22,12,3,brass);box(34,22,8,1,trim)
   box(34,32,10,2,brass);box(36,20,5,2,trim)
   break
 case 5:
   for(const right of [false,true]){
     const d=right?1:-1,x=right?30:14
     p(ink,x,15,x+9*d,11,x+12*d,3,x+6*d,7,x,8)
     p(coat,x,13,x+7*d,10,x+11*d,4,x+5*d,8,x,9)
     p(glow,x+6*d,8,x+12*d,2,x+10*d,8,x+7*d,10)
     p(trim,x+6*d,8,x+12*d,2,x+9*d,7)
     const v=right?24:16
     p(ivory,v-2,24,v+2,24,v-d,30)
     l(glow,v-2,18-d,v+1,18+d)
   }
   for(const x of [17,21,25])p(glow,x,9,x+2,2,x+4,8)
   jewel(20,13,5,6,glow)
   break
 case 6:
   for(const d of [-1,1]){
     const x=d<0?11:35,c=d<0?aqua:glow
     p(dark,x,19,x+6*d,15,x+7*d,6,x-3*d,2,x-6*d,7,x+d,10)
     p(d<0?'228a9a':plate,x,17,x+5*d,15,x+6*d,7,x-3*d,3,x-4*d,7,x+2*d,9)
     l(trim,x+6*d,6,x-2*d,3,1.2)
     box(x-2*d-2,2,4,5,c)
     l(c,x+4*d,8,x+3*d,14)
   }
   jewel(20,13,5,6,glow)
   break
 case 7:
   // Double brass collars and the green glass of the spotting scope.
   p(hide,20,10,30,3,38,4,41,10,32,16,24,16)
   p(brass,20,9,30,3,38,4,29,11)
   p(trim,21,8,30,2,38,4,29,7)
   l(dark,32,6,35,13,1.6)
   o(hide,25,12,8);o(trim,24,11,7)
   o(dark,24,11,5);o(coat,24,11,4)
   o(glow,23,11,3);box(21,9,3,2,ivory)
   box(11,17,9,7,trim);box(12,18,7,5,dark)
   box(13,19,4,3,glow)
   for(const x of [32,36,40]){
     box(x,28,3,8,hide);box(x,28,3,3,trim);box(x,31,2,4,brass)
   }
   break
 case 8:
   for(const d of [-1,1]){
     const x=d<0?10:36
     p(trim,x-d*4,32,x+d*3,25,x+d*8,20,x+d*6,30,x+d*3,32)
     p(glow,x,29,x+d*8,18,x+d*6,26)
   }
   jewel(20,14,5,6,glow)
   o(trim,23,7,19,5);o(dark,23,7,17,3)
   p(plate,13,10,18,6,29,6,34,10)
   p(glow,18,9,22,4,26,9,22,12)
   box(21,6,2,3,ivory)
   l(glow,12,10,30,11)
   glint(7,7,glow);glint(36,10,glow)
   o(glow,21,36,5);o(dark,23,34,4)
   break
 }
 return svg()
}
