// Local metres, [left, near, right, far]. Both the dug-out floor and the
// collision shape use these boundaries. Low channels let shots pass through.
const yards=[
 {name:'潜鲸泵坞',side:-1,cuts:[[-7,3,-5,8],[-6,9,-3,10],[5,-9,7,-6]]},
 {name:'蕨轮水渠',side:1,cuts:[[-10,2,-6,4],[7,2,10,4],[-7,7,-5,10]]},
 {name:'角兽焙炉',side:1,cuts:[[-6,6,-3,9]],walls:[[-6,-10,-2.6,-8.4],[2.6,-10,6,-8.4]]},
 {name:'星弦织坊',side:-1,cuts:[[-4,5,-3,10],[6,-10,7,-6]],walls:[[2.45,3,4.5,4.4]]}
]

// Reserve the two story rooms first. Deal the other rooms cyclically so even
// the 3x3 map has every layout. Do not draw from any random stream.
export function cutQuarries(m){
 const lift=m.gates[0].room,landing=m.rooms.length-1
 let index=(m.seed>>>7)%yards.length
 for(const t of m.rooms){
   if(t.kind!=='normal'&&t.kind!=='elite')continue
   const kind=t.id===landing&&m.floor>1?(m.floor-1)%4:
     t.id===lift?(m.floor===1?0:m.floor%4):index++%4
   const plan=yards[kind],side=plan.side
   t.quarry={kind,side,beds:[]}
   t.title=plan.name+(t.kind==='elite'?' · 钻芒哨所 ':' · ')+(t.id+1)
   // Keep the four indexed mineral deposits. A worked south deposit now
   // carries a round machine footing. The other stands clear of the cut.
   const base=m.rocks[t.id*4+(side===1?3:1)]
   Object.assign(base,{x:t.x+side*8.31,z:t.z+8.35,r:1.82})
   const opposite=m.rocks[t.id*4+(side===1?1:3)]
   Object.assign(opposite,{x:t.x-side*8.84,z:t.z+8.28,r:1.43})
   if(kind===0||kind===3){
     const east=m.rocks[t.id*4+2]
     Object.assign(east,{x:t.x+8.89,z:t.z-8.25,r:1.48})
   }
   const upper=t.stairs?.some(a=>a.dz===-1)
   function bed([left,north,right,south],low){
     // Leave the stone under the return flight's handrail and its lamps.
     if(t.id===landing&&m.floor>1&&left===7&&north===2)north=3
     // When a stair occupies the north vein, reserve the full 4.03 m
     // dodge radius around the alternate southwest seam (-2.82,2.46).
     if(upper&&left<0&&north>0&&north<7){
       if(south<=4)right=-7
       else north=7
     }
     const w=(right-left)/2,d=(south-north)/2
     const shape={x:t.x+left+w,z:t.z+north+d,w,d,low}
     t.solids.push(shape)
     t.quarry.beds.push(shape)
   }
   // The second level carries two possible approaches to the cart fork.
   // Keep the complete swept paths free, even when a room is re-entered
   // from another shaft before the player accepts the delivery.
   if(m.floor===2&&kind===2)bed([-6,7,-5,10],true)
   else if(m.floor===2&&kind===3){
     bed([-5,9,-3,10],true)
     bed(plan.cuts[1],true)
   }else for(const cut of plan.cuts)bed(cut,true)
   if(plan.walls&&!(m.floor===2&&kind===3))for(const wall of plan.walls)bed(wall,false)
 }
}
