// Local hinge space. +Z is the front latch and +Y the top of a closed lid.
// Each variant becomes two static meshes shared by every chest of that grade.
export function coffer(grade=0){
 const basin=[],lid=[]
 const piece=target=>(x,y,z,w,h,d,c,lit=0,roll=0,pitch=0,yaw=0)=>target.push([x,y,z,w,h,d,c,lit,roll,pitch,yaw])
 const b=piece(basin),a=piece(lid)
 const [wood,grain,bright,band,glint]=[
    [0x633226,0xa25b31,0xbb7843,0xe39542,0xffc355],
    [0x292c55,0x3c477c,0x6475aa,0xc28ce0,0xb79aff],
    [0x570e39,0x982347,0xcc3e54,0xf1b52e,0xff603a]
 ][grade]
 const iron=0x313849,lining=0x181627,brass=0xa96332,sun=0xffda7a,gem=0x4aeeff
 b(0,.135,0,1.7,.18,1.21,iron)
 b(0,.255,0,1.66,.099,1.18,brass)
 b(0,.307,0,1.46,.065,1.04,lining)
 for(let side of [-1,1]){
   b(0,.541,side*.531,1.6,.58,.11,wood)
   b(side*.769,.541,0,.098,.58,1.047,wood)
   b(0,.814,side*.535,1.63,.066,.118,band)
   b(side*.771,.814,0,.11,.066,1.048,band)
   for(let n=0;n<3;n++){
     b(0,.36+n*.165,side*.588,1.58,.151,.038,n===1?bright:grain)
     b(side*.823,.36+n*.165,0,.044,.151,1.043,n%2?grain:bright)
   }
   b(side*.597,.535,0,.134,.638,1.246,band)
   for(let y of [.367,.686])b(side*.597,y,.631,.059,.063,.056,iron)
   b(side*.883,.589,0,.065,.095,.42,iron)
   b(side*.91,.462,0,.071,.057,.432,band)
   for(let z of [-.2,.2])b(side*.908,.534,z,.069,.172,.061,band)
   b(side*.57,.84,-.606,.25,.15,.14,iron)
 }
 // A velvet-lined cavity with individual ingots left below the rim.
 for(let i=0;i<9;i++){
   const x=(i%3-1)*.34,z=(Math.floor(i/3)-1)*.232
   b(x,.365+Math.sin(i*7)*.014,z,.309,.087,.197,i%3?brass:band,0,0,.03,.12*Math.sin(i))
 }
 for(let i=0;i<5;i++){
   const x=.46*Math.sin(i*2.31),z=.26*Math.cos(i*2.72)
   b(x,.442+i*.016,z,.183,.108,.171,i%2?sun:gem,i===4?.45:0,Math.PI/4,.17,.4)
 }
 b(0,.58,.63,.403,.302,.077,iron)
 b(0,.65,.681,.285,.271,.066,band,0,Math.PI/4)
 b(0,.642,.73,.13,.133,.042,glint,1,Math.PI/4)
 // Rings and latch move with the lid around the rear hinge.
 a(0,.139,.558,1.661,.272,1.199,wood)
 a(0,.302,.558,1.571,.122,1.045,grain)
 for(let i=-2;i<=2;i++)a(0,.361,.563+i*.194,1.506,.031,.181,i%2?grain:bright)
 for(let side of [-1,1]){
   a(side*.597,.139,.558,.157,.31,1.252,band)
   a(side*.597,.33,.558,.165,.103,1.088,band)
   for(let z of [.122,.982])a(side*.597,.395,z,.072,.031,.072,sun)
 }
 a(0,.026,1.18,.209,.304,.078,band)
 a(0,.381,.556,.399,.069,.393,iron,0,0,0,Math.PI/4)
 a(0,.423,.556,.258,.038,.258,band,0,0,0,Math.PI/4)
 a(0,.452,.556,.135,.055,.134,glint,1,0,0,Math.PI/4)
 if(grade>0){
   for(const side of [-1,1]){
     a(.339*side,.394,.549,.051,.058,.847,band)
     if(grade===2){
       a(.617*side,.457,.338,.174,.273,.174,iron,0,-side*.35)
       a(.671*side,.592,.338,.113,.164,.113,sun,0,-side*.35)
     }
   }
 }
 return {basin,lid,glint}
}
