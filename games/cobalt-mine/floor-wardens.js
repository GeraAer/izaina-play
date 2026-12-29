// Higher guardians share the original boss skeleton, contact points and
// animation timings. Only their rigid armour, headgear and tools differ.
const original=[0x53334f,0x2a1a31,0x8c1d36,0x602340,0xeb3420,0x945830,0xe39538,0xffda77,0xff9a26,0xff3517]
const liveries=[
  null,
  [0x235e54,0x16363c,0x4a8443,0x28502f,0x8bc543,0x776249,0xc19b56,0xffde8a,0xa0ffb0,0x3fe8ae],
  [0x764333,0x303449,0x753630,0x573131,0xf05528,0x9a522e,0xcd8136,0xffc965,0xffea71,0xff7a17],
  [0x4e367b,0x20254a,0x513aa1,0x3d2567,0x825dca,0x585887,0x93a5db,0xc4eaff,0xa7ffff,0xe398ff],
  [0x6e2237,0x27182f,0xa4212f,0x5b1026,0xff3732,0x9a4929,0xe5a434,0xffec84,0xffcb4e,0xff3b1c]
]
const diamond=Math.PI/4
const sides=[-1,1]
// Two spare slots in the rigid rig. Keep the hinge at the spine so the
// silhouettes also read when the keeper faces away from the camera.
export function outfitMantle(rig,floor){
  const [,dark,,,,bronze,trim,gold,core,fire]=liveries[floor-1]||original
  if(floor===1){
    // Replace just the old hammer head. The haft remains in the fist.
    const arm=rig.find(q=>q.name==='armR')
    arm.blocks=arm.blocks.filter(b=>b[2]<.7)
    arm.blocks.push([0,-.56,1.21,.54,.52,.5,dark,0,diamond,0,0],
      [0,-.56,1.47,.36,.36,.09,gold,0,diamond,0,0],
      [0,-.56,1.54,.23,.23,.07,0x8dffff,1,diamond,0,0])
    for(const k of sides){
      for(let j=0;j<3;j++){
        const v=k>0?.39+.25*j:.31+.178*j
        arm.blocks.push([0,-.56+k*v,1.23-(k>0?.092:.067)*j*j,.396-.09*j,.33,.354-.069*j,
          [trim,0xbad6ee,0xdfffff][j],j===2?1:0,0,-k*(.16+.372*j),0])
      }
    }
  }
  for(const k of sides){
    const blocks=[]
    rig.push({name:k<0?'mantleL':'mantleR',pivot:[.32*k,1.41,floor===2?-.92:-.62],blocks})
    function add(x,y,z,w,h,d,c,lit=0,roll=0,pitch=0,yaw=0){
      blocks.push([x*k,y,z,w,h,d,c,lit,k*roll,pitch,k*yaw])
    }
    add(.09,.04,0,.43,.43,.45,bronze,0,diamond)
    if(floor===1){
      // Jointed pick arms with cold, white cutting edges.
      add(.62,.27,0,1.32,.24,.25,dark,0,.415)
      add(.63,.36,.08,1.33,.097,.259,trim,0,.415)
      add(1.26,.52,0,.52,.52,.38,bronze,0,diamond)
      for(const sign of sides){
        add(1.26,.52,.209*sign,.32,.32,.081,gold,0,diamond)
        add(1.26,.52,.263*sign,.164,.164,.071,0x67f9ff,1,diamond)
      }
      for(let i=0;i<4;i++){
        const a=.97-i*.463
        add(1.46+.24*i,.58+.25*Math.sin(i*1.22),.02,.378,.349-.069*i,.274-.034*i,
          i<2?0x6f849f:0xcbf0fd,0,a)
        add(1.46+.24*i,.65+.25*Math.sin(i*1.22),.02,.355,.077,.287-.034*i,0x96efff,1,a)
      }
    }else if(floor===2){
      // Valve-hinged fern fronds and staggered seed capsules.
      add(.78,.41,0,1.74,.16,.22,0x367956,0,.498)
      for(let j=0;j<4;j++){
        const x=.44+.345*j,y=.22+.176*j
        for(const direction of sides){
          const angle=.48+direction*.78
          add(x+.19*Math.cos(angle),y+.19*Math.sin(angle),.03,.56,.234,.191,
            j%2?0x53ac58:0x2b9770,0,angle)
          add(x+.48*Math.cos(angle),y+.48*Math.sin(angle),.03,.214,.128,.121,
            direction<0?0xbdda50:core,1,angle)
        }
      }
      add(1.66,.95,0,.421,.48,.405,trim,0,.67)
      add(1.75,1.05,0,.329,.41,.449,0xb7ff66,1,.67)
    }else if(floor===3){
      // Steam piston, fluted barrel, slotted muzzle.
      add(.61,.16,0,1.27,.276,.386,dark,0,.32)
      add(1.13,.44,0,.371,.734,.394,bronze)
      add(1.26,.75,.09,.614,.63,1.65,dark)
      for(const z of [-.62,-.125,.123,.757]){
        add(1.26,.75,z,.69,.696,.143,trim)
      }
      for(const x of [1.07,1.26,1.45])add(x,1.08,0,.088,.071,1.31,fire,1)
      for(const z of [-.76,.956]){
        add(1.26,.75,z,.5,.5,.094,bronze)
        add(1.26,.75,z+.061*Math.sign(z),.36,.356,.069,core,1)
      }
    }else if(floor===4){
      // A broken faceted lens, forming a pair of half star wheels.
      for(let i=-2;i<=2;i++){
        const a=.34+.447*i,x=Math.cos(a),y=Math.sin(a),r=1.21+.16*(i%2)
        add(.19+x*.724,.13+y*.724,0,.42,.117,.177,trim,0,a)
        add(.19+x*r,.13+y*r,0,.45,.45,.263,0x6b52c5,0,a+diamond)
        add(.19+x*r,.13+y*r,0,.259,.259,.341,fire,1,a+diamond)
        add(.19+x*(r+.552),.13+y*(r+.552),0,.267,.267,.217,core,1,a+diamond)
      }
    }else{
      // Long articulated gold coverts over red and ivory flight feathers.
      add(.72,.45,0,1.77,.224,.313,trim,0,.521)
      for(let i=0;i<5;i++){
        const x=.56+.366*i,y=.27+.237*i,a=-.96+.315*i
        const c=i%2?0xb72b30:0xee6e29
        add(x,y,0,.331,1.31,.14,c,0,a)
        add(x+.103*Math.sin(a),y-.103*Math.cos(a),.02,.127,1.31,.18,gold,0,a)
        add(x-.65*Math.sin(a),y+.65*Math.cos(a),0,.233,.326,.169,core,1,a)
        add(x+.71*Math.sin(a),y-.71*Math.cos(a),0,.189,.289,.154,0xf4a442,0,a)
      }
    }
  }
}
export function outfitGuardian(rig,floor){
  const palette=liveries[floor-1]
  if(!palette)return
  const [,dark,,,,bronze,trim,gold,core,fire]=palette
  const parts=Object.fromEntries(rig.map(p=>[p.name,p]))
  // The old crest and horns are a single set. Retain the brow, ear
  // fittings, face grille and the helmet rim below them.
  parts.head.blocks=parts.head.blocks.filter(v=>v[1]<.829)
  for(const part of rig)for(const v of part.blocks){
    const i=original.indexOf(v[6])
    if(i!==-1)v[6]=palette[i]
  }
  const part=name=>(x,y,z,w,h,d,c,lit=0,roll=0,pitch=0,yaw=0)=>
    parts[name].blocks.push([x,y,z,w,h,d,c,lit,roll,pitch,yaw])
  const h=part('head'),body=part('body'),shield=part('armL'),hammer=part('armR')
  if(floor===2){
    // The pump keeper carries two pressurised tanks and a valve-wheel
    // shield. Alternating fern leaves grow out of a split copper circlet.
    h(0,.894,0,.978,.156,.776,0x447940)
    for(const side of sides){
      body(side*.285,.398,-.672,.407,1.058,.379,dark)
      for(const y of [-.012,.706,.918])body(side*.285,y,-.672,.448,.098,.426,bronze)
      body(side*.285,.351,-.868,.173,.574,.046,fire,1)
      body(side*.285,1.016,-.661,.28,.199,.27,trim)
      h(side*.437,.949,.162,.162,.412,.162,bronze,0,-side*.537)
      h(side*.612,1.19,.13,.137,.361,.141,trim,0,-side*.648)
      for(let j=0;j<4;j++){
        const x=side*(.139+j*.181),y=1.133+j*.081,z=.286-j*.148
        h(x,y,z,.169,.411,.107,j%2?0x70aa4d:0x429658,0,-side*(.276+j*.135))
        h(x+side*.106,y+.159,z,.128,.181,.104,j%2?0xb5df66:core,j%2?0:1,-side*.763)
      }
      for(let j=0;j<3;j++)h(side*(.552+.053*Math.sin(j*2)),.735-j*.198,-.207,.129,.256,.106,0x5d9146,0,side*(j%2?.348:-.348))
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      shield(.36*Math.sin(a),-.49+.36*Math.cos(a),.566,.193,.071,.082,trim,0,-a)
      if(i%3===0)shield(.22*Math.sin(a),-.49+.22*Math.cos(a),.556,.064,.238,.076,bronze,0,-a)
    }
    h(0,1.196,.267,.117,.339,.117,0x8ae975,1)
    hammer(0,-.559,1.591,.278,.694,.063,dark)
    for(const y of [-.326,-.556,-.788])hammer(0,y,1.634,.195,.121,.054,core,1)
  }else if(floor===3){
    // A ribbed iron hood, twin chimneys and a transverse forge hammer.
    h(0,.947,-.031,1.007,.237,.782,dark)
    h(0,1.098,-.031,.884,.117,.686,bronze)
    for(let i=-2;i<=2;i++){
      h(i*.148,1.002,.376,.089,.305,.064,i%2?fire:gold,1)
      h(i*.148,1.176,-.026,.109,.067,.784,trim)
    }
    for(const side of sides){
      h(side*.479,.909,-.23,.23,.373,.33,trim)
      h(side*.479,1.274,-.23,.182,.481,.225,dark)
      h(side*.479,1.456,-.23,.27,.118,.305,bronze)
      h(side*.479,1.531,-.23,.152,.071,.163,fire,1)
      hammer(side*.381,-.56,1.11,.192,1.078,.717,bronze)
      hammer(side*.514,-.56,1.11,.096,.881,.629,dark)
      for(let j=-2;j<=2;j++)hammer(side*.569,-.56+.158*j,1.11,.038,.082,.47,j%2?fire:core,1)
      hammer(0,-.56+side*.541,1.11,1.032,.133,.774,trim)
      shield(side*.211,-.49,.527,.081,.582,.089,fire,1)
    }
    hammer(0,-.56,1.595,.31,.574,.054,core,1)
  }else if(floor===4){
    // Prism forks and a six-point lens. The luminous facets remain visible
    // in the caster's back view as it aims down a bridge.
    for(let i=-2;i<=2;i++){
      const q=Math.abs(i),height=q===1?.47:q===2?.827:.652
      const x=i*.231,a=-i*.322
      const stem=(t,w,length,c,lit)=>h(x-Math.sin(a)*height*t,.84+Math.cos(a)*height*t,.226-q*.139,
        w,length*height,w*1.1,c,lit,a)
      stem(.251,.219,.63,0x6742ad,0)
      stem(.669,.166,.394,fire,1)
      stem(.929,.096,.21,core,1)
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      shield(Math.sin(a)*.253,-.49+Math.cos(a)*.253,.571,.106,.313,.123,i%2?trim:fire,i%2?0:1,-a)
      body(Math.sin(a)*.231,.397+Math.cos(a)*.231,.463,.062,.167,.057,gold,0,-a)
    }
    shield(0,-.49,.621,.223,.223,.163,core,1,diamond)
    for(const side of sides){
      hammer(side*.29,-.56,1.396,.164,.761,.189,0x8060c1,0,.193*side)
      hammer(side*.303,-.56,1.506,.102,.468,.117,core,1,.193*side)
    }
  }else{
    // Stepped gold diadem, red sunstone and a split royal mantle.
    h(0,.948,0,1.097,.244,1.006,trim)
    h(0,.958,0,1.135,.103,1.057,dark)
    for(let j=-2;j<=2;j++){
      const q=Math.abs(j),len=q===1?.211:q===2?.455:.582
      const edge=j*.237,turn=-j*.144
      h(edge,1.04+len*.466,.406-q*.078,.187,len,.215,gold,0,turn)
      h(edge*1.11,1.044+len,.406-q*.078,.148,.148,.171,fire,1,diamond)
      h(edge*1.064,1.017+len*.347,-.388,.162,len*.816,.179,trim,0,turn)
    }
    h(0,1.052,.565,.316,.316,.111,gold,0,diamond)
    h(0,1.052,.644,.214,.214,.095,fire,1,diamond)
    for(const side of sides){
      body(side*.31,-.059,-.544,.464,.956,.119,0x99162b,0,-side*.112)
      body(side*.31,-.42,-.632,.339,.074,.046,gold,0,-side*.112)
      body(side*.31,.033,-.629,.238,.238,.057,trim,0,diamond)
      body(side*.31,.033,-.668,.129,.129,.036,fire,1,diamond)
      shield(side*.237,-.49,.542,.089,.702,.133,gold,0,-side*.193)
      hammer(side*.382,-.56,1.11,.11,.944,.442,trim)
      hammer(side*.457,-.56,1.11,.066,.442,.28,fire,1)
    }
    hammer(0,-.56,1.597,.467,.467,.074,gold,0,diamond)
    hammer(0,-.56,1.662,.301,.301,.087,fire,1,diamond)
  }
}
