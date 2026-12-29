import {styles} from './forge.js'

// Body, helmet, dark leather, scarf, luminous edge, metallic trim.
// Keep all job-specific parts on the original seven animation pivots.
const tones={
  breaker:[0x135965,0x227f8a,0x1d344d,0xf34c2e,0xffc657,0xffd682],
  ranger:[0x174678,0x287eb1,0x112642,0x36bfc7,0x62eaff,0xb3dfff],
  smith:[0x722e28,0xbe4e28,0x302335,0xff811b,0xff6322,0xffaf52],
  hunter:[0x325b84,0x6bb3d6,0x1d3558,0x4363a8,0x9dffff,0xe4f7ff],
  storm:[0x543781,0x8156be,0x232043,0xe07fe3,0xc48cff,0xd98a56],
  reaper:[0x622036,0x9a2646,0x211628,0xde274d,0xff4161,0xffab78],
  sentinel:[0x384d77,0x718ba7,0x212b4b,0x3d85cc,0x7bd9ff,0xc5dcf5],
  shadow:[0x193b3c,0x256057,0x111d2f,0x3abc95,0x58ffc0,0x7ba891],
  chemist:[0x346440,0x71995c,0x1d3a36,0xe9d9ac,0x96ff6f,0xf0d89d],
  bell:[0x613d7a,0xa2649d,0x35254e,0x9e3d63,0xff9eff,0xffd978],
  engineer:[0x73422a,0xbb7038,0x293047,0xd0532f,0xffb151,0xffce76],
  scout:[0x91612c,0xe69d31,0x453041,0x159187,0xffdf5b,0xffef99]
}
const bases={
  standard:[0x0e6871,0x13a59d,0x49d6b6,0x143951,0x8c1d36,0xeb3420,0xff6431],
  vanguard:[0x414d76,0x7a96b6,0xc8dceb,0x2a304f,0x79272a,0xda4726,0xfc9b29],
  ranger:[0x2b6447,0x62a450,0xb3d874,0x183c3b,0x713643,0xdf8524,0xfcc457]
}
const sides=[-1,1],diamond=Math.PI/4,steel=0x8094a7,copper=0xba7739,cream=0xfff8bf
export function outfitMiner(rig,kit,id){
  const job=styles[id]?.key
  if(!tones[job]||!bases[kit])return
  const [coat,helm,dark,cloth,edge,trim]=tones[job]
  const base=bases[kit],dyes=[coat,helm,trim,dark,dark,cloth,trim]
  const pieces=Object.fromEntries(rig.map(p=>[p.name,p]))
  for(const p of rig)for(const v of p.blocks){
    const old=v[6],i=base.indexOf(old)
    if(i>=0)v[6]=dyes[i]
    else if(old===0x19ecff)v[6]=edge
    else if(old===0x0983ae)v[6]=coat
    else if(old===0xa6e8fd)v[6]=trim
  }
  const pen=name=>(x,y,z,w,h,d,c,l=0,r=0,p=0,a=0)=>pieces[name].blocks.push([x,y,z,w,h,d,c,l,r,p,a])
  const h=pen('head'),body=pen('body'),left=pen('armL'),blade=pen('armR')
  const shoulder=d=>d===1?blade:left
  if(job==='breaker'){
    // Broad split spine, capped teeth and a deep, notched crossguard.
    for(const v of pieces.armR.blocks)if(v[2]>.72){
      v[0]*=1.33;v[3]*=1.33;v[1]=-.58+(v[1]+.58)*1.42;v[4]*=1.42
    }
    for(const d of sides){
      blade(0,-.58+d*.349,.626,.196,.182,.298,trim,0,0,-d*.32)
      for(let i=0;i<3;i++)blade(.129*d,-.58,.952+.29*i,.048,.181,.084,edge,1,0,.298)
      shoulder(d)(d*.108,.098,.021,.496,.157,.542,copper)
      shoulder(d)(d*.158,.196,.021,.352,.089,.354,trim)
    }
  }else if(job==='ranger'){
    // A long draw, two recurved limbs, a forked sight and fletched bolts.
    for(const d of sides){
      left(d*.619,-.521,.449,.289,.119,.125,trim,0,0,0,-d*.776)
      left(d*.727,-.523,.574,.097,.133,.199,edge,1,0,0,d*.42)
      left(d*.086,-.295,.604,.054,.174,.086,trim)
      h(d*.504,.71,-.152,.089,.157,.582,trim,0,0,-.421)
    }
    left(0,-.521,.954,.164,.108,.617,dark)
    left(0,-.407,1.074,.082,.084,.593,edge,1)
    for(let i=0;i<3;i++){
      body(-.357+i*.118,.592,-.726,.062,1.08,.057,copper,0,.108)
      body(-.413+i*.118,1.091+.065*(i%2),-.729,.105,.257,.091,i===1?trim:edge,i===1?0:1,.108)
    }
  }else if(job==='smith'||job==='chemist'){
    const aid=job==='chemist'
    for(const d of sides){
      // Filter glass and end caps are separate from the metal vessel.
      body(d*.248,.321,-.762,.377,.676,.317,dark)
      body(d*.248,.365,-.928,.218,.409,.046,edge,1)
      for(const y of [.064,.611])body(d*.248,y,-.774,.407,.116,.371,trim)
      body(d*.248,.779,-.76,.237,.247,.231,copper)
      const arm=shoulder(d)
      arm(d*.246,.038,.017,.186,.371,.422,aid?0xefe4cd:dark)
      if(aid){
        arm(d*.349,.038,.017,.034,.079,.301,0xdf4338)
        arm(d*.355,.038,.017,.034,.274,.084,0xdf4338)
        h(d*.546,.514,-.109,.111,.463,.292,0xecebd4)
        h(d*.616,.514,-.109,.048,.255,.144,edge,1)
      }else{
        h(d*.422,.255,.386,.241,.278,.284,dark)
        for(let j=-1;j<=1;j++)h(d*.422+j*.062,.257,.536,.036,.146,.039,edge,1)
        for(let j=0;j<3;j++)arm(.349*d,.036,-.116+j*.133,.062,.24,.066,edge,1)
      }
    }
    if(aid){
      body(.296,.116,.34,.205,.281,.182,edge,1)
      body(.296,.283,.34,.126,.074,.126,copper)
    }
  }else if(job==='hunter'){
    for(const d of sides){
      h(d*.489,.723,-.072,.178,.236,.472,trim,0,d*.16)
      h(d*.621,.808,-.169,.113,.252,.202,edge,1,-d*.671)
      for(let j=0;j<3;j++){
        const x=d*(.172+j*.146),z=.896-j*.113
        left(x,-.51,z-.164,.116,.128,.462,steel)
        left(x,-.51,z+.098,.102,.092,.223,edge,1,diamond)
      }
      shoulder(d)(.094*d,.112,0,.449,.202,.572,trim)
      shoulder(d)(.168*d,.248,0,.268,.092,.412,edge,1)
    }
  }else if(job==='storm'){
    for(const d of sides){
      const arm=shoulder(d)
      arm(.247*d,.239,-.087,.219,.534,.236,dark,0,-d*.163)
      for(let j=0;j<4;j++)arm((.231+.017*j)*d,.142+j*.104,-.087,.308,.067,.32,trim,0,-d*.163)
      arm(.306*d,.578,-.087,.172,.172,.171,edge,1,diamond)
      h(.479*d,.653,-.175,.112,.162,.573,copper,0,0,-.316)
      h(.519*d,.759,-.274,.091,.134,.288,edge,1,0,-.316)
    }
    for(let j=0;j<4;j++)blade(0,-.562,.813+j*.155,.232,.32,.073,trim)
  }else if(job==='reaper'||job==='shadow'){
    // Replace only the forward blade. Preserve the hilt, guards and pivots
    // so the grip, combo and the left-hand crossbow still line up.
    pieces.armR.blocks=pieces.armR.blocks.filter(v=>v[2]<.73)
    if(job==='reaper'){
      blade(0,-.58,1.14,.132,.133,.99,dark)
      blade(0,-.58,1.595,.184,.214,.231,trim)
      blade(0,-.421,1.556,.147,.261,.544,coat,0,0,-.296)
      blade(0,-.314,1.477,.154,.083,.493,edge,1,0,-.324)
      blade(0,-.165,1.271,.113,.154,.462,edge,1,0,-.658)
      blade(0,-.063,1.033,.08,.086,.197,cream,1)
      for(const d of sides){
        h(d*.458,.598,.36,.198,.445,.133,dark,0,-d*.631)
        h(d*.587,.782,.36,.116,.239,.108,edge,1,-d*.293)
      }
    }else{
      for(const d of sides){
        const arm=shoulder(d),u=d===1?0:-.183
        arm(u,-.638,1.057,.117,.166,.911,trim)
        arm(u,-.576,1.093,.132,.064,.994,edge,1)
        arm(u,-.618,1.578,.108,.116,.202,edge,1)
        arm(u,-.619,1.716,.074,.064,.103,cream,1)
        h(d*.474,.469,-.156,.189,.602,.671,dark)
        h(d*.567,.474,-.149,.068,.081,.554,edge,1,0,-.332)
      }
    }
  }else if(job==='sentinel'){
    // The shield is fixed to the outside of the bow arm.
    left(-.396,-.284,-.058,.173,.779,.674,dark)
    left(-.396,-.284,-.058,.176,.679,.777,dark)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      left(-.493,-.284+.398*Math.cos(a),-.058+.398*Math.sin(a),.095,.087,.217,trim,0,0,a)
    }
    left(-.509,-.284,-.058,.096,.372,.372,steel,0,0,diamond)
    left(-.582,-.284,-.058,.065,.221,.221,edge,1,0,diamond)
    for(const d of sides){
      h(d*.39,.433,.376,.134,.483,.184,trim)
      h(d*.347,.264,.446,.144,.186,.093,steel)
    }
  }else if(job==='bell'){
    for(const d of sides){
      const arm=shoulder(d)
      arm(d*.208,.197,.046,.175,.388,.17,dark)
      arm(d*.257,.352,.046,.258,.249,.258,copper)
      arm(d*.257,.304,.046,.34,.151,.34,trim)
      arm(d*.257,.228,.046,.389,.078,.39,dark)
      arm(d*.257,.176,.046,.381,.055,.384,trim)
      arm(d*.295,.117,.226,.107,.118,.097,edge,1,diamond)
      blade(d*.172,-.566,.981,.082,.143,.65,trim)
      blade(d*.172,-.566,1.339,.07,.099,.137,edge,1)
    }
  }else if(job==='engineer'){
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2
      left(-.287,-.255+.214*Math.cos(a),.214*Math.sin(a),.111,.148,.117,trim,0,0,a)
    }
    left(-.251,-.255,0,.125,.382,.382,dark)
    left(-.343,-.255,0,.126,.143,.143,edge,1,0,diamond)
    body(.477,.777,-.272,.236,.643,.199,dark)
    body(.609,1.019,-.087,.383,.334,.576,copper)
    for(const d of sides){
      body(.613+.099*d,1.019,.363,.145,.187,.51,dark)
      body(.613+.099*d,1.019,.634,.093,.096,.058,edge,1)
    }
  }else if(job==='scout'){
    body(0,.361,-.657,.814,.556,.408,0x9c5125)
    body(0,.537,-.657,.853,.167,.432,trim)
    body(0,.391,-.887,.177,.176,.078,edge,1,diamond)
    for(const d of sides){
      body(d*.305,.349,-.665,.081,.593,.458,dark)
      h(d*.464,.476,.013,.214,.383,.354,copper)
      h(d*.572,.476,.013,.083,.263,.271,edge,1)
      h(d*.624,.476,.013,.047,.143,.151,cream,1,0,diamond)
      left(-.277,-.286+d*.172,.078,.237,.064,.236,trim)
    }
    left(-.277,-.286,.078,.191,.307,.19,edge,1)
  }
  return edge
}
