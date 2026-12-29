// Widths and depths are half-extents, in metres. Deliberately keep the
// central firing lanes, bridgehead, spawn fan and extraction pad clear.
const decks=[
 ['坠星号甲板','amber',[
   ['capstan',-8.88,-3.14,.86,.86],['freight',8.64,3.05,1.08,.71],
   ['freight',-4.73,8.83,.91,.69],['capstan',4.35,-8.86,.84,.84],
   ['vent',-4.66,-8.93,1.09,.63,true],['vent',4.66,8.93,1.09,.63,true]
 ]],
 ['翡翠空港','moss',[
   ['jade',-9.13,3.12,.78,.78],['jade',8.93,-3.16,.78,.78],
   ['freight',-4.28,-8.52,1.28,.82],['freight',4.48,8.82,1.26,.83],
   ['pallet',8.84,8.89,.99,.71,true],['pallet',-8.8,-8.94,.96,.74,true]
 ]],
 ['蚀星天文台','cobalt',[
   ['lens',-8.79,3.07,.79,.79],['lens',8.79,-3.07,.79,.79],
   ['shard',-3.86,-8.73,.86,.69],['shard',3.86,8.73,.86,.69],
   ['shard',-8.75,-3.14,.84,.68],['shard',8.75,3.14,.84,.68]
 ]]
]

export function skyMap(index,seed){
 if(!Number.isInteger(index)||!decks[index])throw RangeError('未知航段')
 const [title,theme,props]=decks[index]
 const solids=props.map(([prop,x,z,w,d,low=false])=>({prop,x,z,w,d,low}))
 const room={id:0,x:0,z:0,kind:'deck',title,theme,links:[],seen:true,solids,rim:22}
 return {seed,sky:index+1,w:1,h:1,start:0,boss:-1,rooms:[room],
   gates:[{x:0,z:7.5,room:0,on:false}],chests:[],rocks:[],spawns:[],stairs:[],caches:[]}
}
