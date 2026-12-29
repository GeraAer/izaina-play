// The market occupies the tram platform behind the camp. All parts are in
// the same +Z-facing space as the miners, including their articulated tools.
// The Stage owns the materials, lights, instancing and cleanup.
const brass=0xe5a04a,gold=0xffda85,oak=0x975135,walnut=0x542f2c,board=0xbc7541
const iron=0x41465a,steel=0x92a9bb,ink=0x131829,shadow=0x242339,cloth=0xffdfac
const flame=0xff7422,hot=0xffc34a,ice=0x79fff6,violet=0xcb99ff,shine=0xfff1b2
const diamond=Math.PI/4,sides=[-1,1],spacing=4.65

function parts(){
  const blocks=[]
  const b=(x,y,z,w,h,d,c,lit=0,roll=0,pitch=0,yaw=0)=>blocks.push([x,y,z,w,h,d,c,lit,roll,pitch,yaw])
  return {blocks,b}
}
function lamp(b,x,y,z,c){
  b(x,y+.36,z,.042,.49,.042,iron)
  b(x,y,z,.265,.35,.28,c,1)
  b(x,y,z+.146,.13,.26,.02,shine,1)
  for(const s of sides){
    b(x,y+s*.196,z,.35,.071,.335,walnut)
    b(x+s*.12,y,z+.14,.041,.37,.039,brass)
    b(x,y+s*.255,z,.204,.071,.215,brass)
  }
}
function platform(b){
  // Oil-stained planks, brass studs and a projecting step over the rails.
  for(let i=0;i<10;i++){
    const x=(i-4.5)*.465
    b(x,.185,0,.459,.23,3.55,[0x82452f,0x603731,0x754632][i%3])
    for(const z of [-1.63,1.63])b(x,.304,z,.074,.026,.074,iron)
  }
  b(0,.151,1.756,4.63,.203,.13,walnut)
  b(0,.15,1.831,4.625,.049,.04,brass)
  b(0,.143,1.99,2.91,.175,.38,oak)
}
function frame(b,{dark,tone,edge},forge){
  platform(b)
  for(const s of sides){
    const x=s*1.88
    b(x,1.91,-.14,.189,3.25,.205,oak)
    b(x-.065,2.12,-.026,.049,2.8,.04,board)
    b(x*.84,3.07,-.13,.145,1.03,.24,board,0,-s*.76)
    for(const y of [.46,1.31,2.85,3.38]){
      b(x,y,-.14,.29,.207,.307,iron)
      b(x,y,-.14,.31,.062,.33,brass)
    }
    b(x,3.56,-.13,.252,.215,.254,brass)
    b(x,3.73,-.13,.145,.145,.145,gold,0,diamond)
  }
  b(0,3.48,-.15,4.36,.273,.31,walnut)
  b(0,3.5,.021,4.361,.118,.059,board)
  // Four raised sections with a lower inset apron on the counter.
  b(0,.739,.736,3.57,.875,.764,walnut)
  for(let i=0;i<13;i++)b((i-6)*.268,.785,1.131,.257,.747,.039,i%3?oak:board)
  for(const y of [.456,1.079])b(0,y,1.175,3.64,.121,.079,iron)
  for(const x of [-1.52,-.569,.569,1.52]){
    b(x,.765,1.177,.122,.84,.082,brass)
    for(const y of [.48,1.07])b(x,y,1.23,.073,.073,.05,gold)
  }
  b(0,1.181,.777,3.87,.147,1.067,forge?iron:board)
  b(0,1.195,1.321,3.88,.067,.035,forge?steel:brass)
  b(0,.796,1.266,1.046,.953,.066,dark)
  b(0,.476,1.269,.713,.481,.068,dark)
  for(const x of [-.455,.455])b(x,.858,1.305,.048,.83,.04,edge)
  b(0,.81,1.325,.442,.442,.052,brass,0,diamond)
  b(0,.81,1.362,.323,.323,.05,tone,0,diamond)
  b(0,.81,1.394,.144,.144,.036,edge,1,diamond)
}
function awning(b,{dark,tone,edge},striped){
  for(let i=-4;i<=4;i++){
    const c=i%2?striped?cloth:dark:tone
    b(i*.47,3.55,-.476,.464,.141,1.81,c,0,.0,.152)
    b(i*.47,3.407,.808,.464,.132,.891,c,0,0,.27)
    b(i*.47,3.17,1.228,.464,.226,.139,c)
    b(i*.47,3.076,1.238,.307,.147,.137,c)
    b(i*.47,3.015,1.308,.307,.052,.019,gold)
  }
  b(0,3.259,1.304,4.351,.086,.091,brass)
  b(0,3.32,1.37,.538,.538,.175,walnut,0,diamond)
  b(0,3.32,1.471,.474,.474,.093,gold,0,diamond)
  b(0,3.32,1.523,.354,.354,.05,dark,0,diamond)
  b(0,3.32,1.555,.213,.213,.04,edge,1,diamond)
}

function prism(b,x,y,z,s,roll,c){
  b(x,y+.28*s,z,.27*s,.61*s,.27*s,c,1,roll)
  b(x-.25*s*roll,y+.575*s,z,.19*s,.17*s,.2*s,shine,1,roll)
  b(x+.04*s,y+.29*s,z+.141*s,.045*s,.42*s,.022*s,ice,1,roll)
}
function shop(b,palette){
  awning(b,palette,true)
  // Cloth screens, a hanging brass balance and crossed bars on a lidded chest.
  for(const s of sides){
    for(let i=0;i<4;i++)b(s*(.34+i*.436),1.97,-.93,.43,2.93,.121,i%2?palette.tone:palette.dark)
    b(1.16+s*.23,1.85,.812,.06,.19,.476,brass)
    b(1.16+s*.23,1.59,.842,.064,.36,.412,brass)
    b(-1.21+s*.291,2.277,-.097,.022,.371,.029,brass)
    b(-1.21+s*.291,2.081,-.097,.32,.053,.29,brass)
    b(-1.21+s*.291,2.12,-.097,.188,.055,.183,gold)
  }
  b(-1.21,2.223,-.097,.074,1.036,.068,brass)
  b(-1.21,2.49,-.097,.834,.066,.08,gold,0,-.083)
  b(-1.21,2.759,-.097,.119,.119,.119,gold,0,diamond)
  b(-1.21,1.698,-.097,.362,.105,.32,brass)
  b(1.16,1.585,.798,.762,.346,.368,walnut)
  b(1.16,1.833,.798,.744,.15,.44,board)
  b(1.16,1.756,1.01,.785,.026,.036,hot,1)
  b(1.16,1.726,1.059,.116,.118,.079,gold,0,diamond)
  b(1.16,1.341,.815,.953,.166,.723,palette.dark)
  b(-1.109,1.351,.809,1.068,.18,.562,walnut)
  b(-1.109,1.425,1.08,1.072,.065,.069,brass)
  for(const [x,s,angle,c] of [[-1.34,.67,.32,violet],[-1.06,.986,-.117,ice],[-.829,.53,-.38,0x6da8ff]]){
    prism(b,x,1.419,.812,s,angle,c)
  }
  for(let i=0;i<4;i++){
    for(let j=0;j<(i+2)%4+1;j++)b(.498+.133*i,1.284+j*.047,1.041,.141,.046,.151,j%2?gold:brass,0,0,0,.13*i)
  }
}
function smith(b,palette){
  // Firebricks surround the open kiln. A toothed winch lifts the bellows.
  b(0,3.69,-.12,4.29,.28,1.81,iron)
  b(0,3.79,-.11,4.06,.25,1.74,shadow)
  for(let i=-4;i<=4;i++)b(i*.45,3.653,.846,.437,.26,.14,i%2?walnut:oak)
  for(const y of [3.477,3.812])b(0,y,.866,4.291,.088,.149,brass)
  for(let i=0;i<8;i++){
    const a=i*.785398
    b(.694+.391*Math.cos(a),2.481+.391*Math.sin(a),-.782,.228,.331,.087,steel,0,a)
    b(.694+.501*Math.cos(a),2.481+.501*Math.sin(a),-.786,.128,.14,.081,board,0,a)
  }
  b(.696,2.481,-.722,.277,.277,.129,iron,0,diamond)
  b(.696,2.481,-.63,.128,.128,.129,gold)
  b(1.408,2.698,-.737,.549,2.959,.553,iron)
  b(1.408,4.164,-.737,.712,.205,.724,brass)
  b(-1.104,1.834,-.321,1.149,2.897,.844,shadow)
  b(-1.104,2.116,.111,.84,.866,.091,flame,1)
  for(let i=-2;i<=2;i++){
    b(-1.103+i*.156,1.957,.175,.167,.296+.353*Math.abs(Math.sin(i*1.75+1)),.174,hot,1)
    b(-1.103+i*.172,1.87,.274,.061,.526,.078,iron)
    for(const y of [1.59,2.668])b(-1.106+i*.242,y,.154,.234,.21,.165,iron)
  }
  b(-1.104,2.876,.154,1.234,.105,.215,brass)
  b(-1.104,2.149,.337,.22,.09,.112,shine,1)
  // Blackened, tapered anvil. The billet sits directly below the hammer face.
  b(-.797,1.328,.812,.882,.14,.545,iron)
  b(-.797,1.462,.812,.521,.177,.394,shadow)
  b(-.881,1.583,.812,1.009,.184,.557,iron)
  b(-.905,1.691,.812,1.171,.061,.58,steel)
  b(-1.526,1.618,.812,.322,.125,.271,iron)
  b(-.758,1.764,.813,.486,.084,.187,hot,1)
  for(let i=0;i<3;i++){
    b(1.237,1.321+i*.13,.81,.79,.129,.412,i===2?brass:steel,0,0,0,.14*i)
    b(1.237,1.301+i*.13,1.025,.792,.053,.041,i===2?board:iron,0,0,0,.14*i)
  }
  for(let i=0;i<2;i++){
    b(1.013+i*.435,2.699,.01,.083,.874,.104,oak,0,.07)
    b(1.013+i*.435,2.279,.01,.328,.213,.234,steel,0,.07)
    b(1.013+i*.435,2.28,.132,.069,.179,.03,brass,0,.07)
  }
  b(0,3.579,1.006,.526,.526,.173,iron,0,diamond)
  b(.028,3.603,1.118,.085,.476,.098,brass,0,-.398)
  b(.119,3.778,1.116,.436,.187,.11,gold,0,-.398)
}
function jobs(b,palette){
  awning(b,palette,false)
  // A drafting board, pinned contracts, tied scrolls, pigeonholes and a seal.
  b(0,2.189,-.938,3.563,1.891,.211,walnut)
  for(const [i,x] of [-1.447,-.806,.87,1.414].entries()){
    const y=i%2?2.174:2.393,a=i%2?.084:-.088
    b(x,y,-.79,.466,.635,.096,i===2?0xf0b972:cloth,0,a)
    for(let j=0;j<3;j++)b(x+.03*a,y+.14-j*.1,-.727,j===2?.159:.287,.035,.038,oak,0,a)
    b(x+.097,y-.178,-.725,.134,.129,.038,0xa3243e,0,a)
    b(x,y+.287,-.727,.084,.084,.054,brass)
  }
  for(let i=0;i<4;i++){
    b(-1.163,1.319+i*.134,.799,.711,.106,.521,cloth)
    for(const side of sides)b(-1.163,1.319+i*.134+side*.062,.799,.76,.033,.557,i%2?palette.dark:0x8c294b)
    b(-1.139,1.319+i*.134,1.052,.742,.132,.072,i%2?palette.tone:0xab3856)
    for(const x of [-1.417,-.866])b(x,1.319+i*.134,1.097,.049,.119,.031,brass)
  }
  for(let i=0;i<3;i++){
    const x=.934+i*.229
    b(x,1.704,.789,.167,i===1?.862:.616,.161,cloth,0,(1-i)*.19)
    b(x,1.805,.786,.189,.079,.189,brass,0,(1-i)*.19)
  }
  b(1.128,1.44,.785,.79,.416,.477,oak)
  for(const y of [1.309,1.624])b(1.128,y,.785,.815,.061,.516,brass)
  b(.065,1.268,.981,.918,.036,.473,cloth)
  b(.286,1.293,1.051,.111,.043,.103,0xb73146)
  b(.62,1.384,1.044,.203,.188,.191,ink)
  b(.62,1.495,1.044,.169,.069,.159,gold)
}

const stalls=[
  {tab:'shop',dark:0x124058,tone:0x1a9a9f,edge:ice,light:0x35dbe9,dress:shop},
  {tab:'smith',dark:0x6c2729,tone:0xc65122,edge:hot,light:0xff8331,dress:smith},
  {tab:'jobs',dark:0x1d5349,tone:0x6a9d49,edge:0xd7ff8d,light:0xb9e471,dress:jobs}
]
// Star chart, suspended runes and a brass-bound grimoire at the village shrine.
function shrine(b,palette){
  awning(b,palette,false)
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(.86+j*.3)
      b(x,2.19,-.68,.289,2.35,.14,j%2?0x512d70:0x352257)
      b(x,1.23+j*.18,-.57,.18,.18,.1,0xf4bd65,0,diamond)
    }
    b(s*1.11,1.39,.84,.76,.12,.61,brass)
    b(s*1.11,1.51,.84,.68,.14,.54,palette.dark)
    if(s===1)prism(b,1.1,1.59,.84,1.14,.13,0xe486ff)
    else for(let i=0;i<3;i++){
      b(-1.12,1.65+.16*i,.89,.67,.141,.45,[0x974462,0x4876ad,0x644589][i],0,0,0,i*.14)
      b(-1.1,1.66+.16*i,.938,.58,.065,.453,cloth,0,0,0,i*.14)
    }
  }
}
function keeper(b,h,arm,{tab,dark,tone,edge}){
  const forge=tab==='smith',clerk=tab==='jobs'
  // The face is recessed behind the hood, so the moving eyes read even
  // in the unshadowed low-power mode. A separate forearm carries each prop.
  b(0,1.168,0,.874,1.031,.54,dark)
  b(0,1.401,.293,.73,.512,.074,forge?0x985333:tone)
  b(0,1.697,.029,.892,.16,.638,forge?walnut:dark)
  b(0,1.663,.369,.828,.145,.102,forge?oak:cloth,0,-.062)
  b(0,1.574,.411,.181,.18,.069,brass,0,diamond)
  b(0,1.572,.45,.104,.104,.032,edge,1,diamond)
  for(const s of sides){
    b(s*.297,1.389,.347,forge?.146:.104,.505,.07,forge?walnut:dark,0,-s*.13)
    b(s*.296,1.518,.394,.101,.101,.066,brass)
    b(s*.473,1.513,.047,.29,.38,.45,tone,0,s*.123)
    b(s*.473,1.64,.054,.341,.11,.501,forge?steel:brass,0,s*.123)
    h(s*.414,.404,.167,.18,.56,.477,dark)
  }
  h(0,.433,-.046,.976,.789,.811,dark)
  h(0,.356,.345,.831,.505,.157,ink)
  for(const s of sides){
    h(s*.177,.39,.427,.11,.148,.047,forge?hot:edge,1)
    h(s*.175,.485,.438,.203,.039,.052,dark,0,s*.152)
  }
  if(forge){
    // Rolled bandanna, raised bronze goggles, ear defenders and split beard.
    h(0,.686,.011,1.067,.24,.884,tone)
    h(0,.823,.011,.918,.145,.762,dark)
    h(0,.899,.014,.619,.095,.654,walnut)
    h(0,.689,.474,1.081,.102,.095,walnut)
    h(0,.106,.426,.658,.225,.148,0x86412a)
    for(const s of sides){
      h(s*.555,.402,.064,.158,.437,.374,iron)
      h(s*.58,.399,.105,.156,.293,.372,brass)
      h(s*.217,.701,.537,.341,.274,.156,brass)
      h(s*.217,.704,.621,.271,.203,.059,ink)
      h(s*.217,.706,.657,.196,.133,.045,0x48c3cb)
      h(s*.217-.044,.733,.686,.068,.047,.032,ice,1)
      h(s*.368,.192,.428,.184,.324,.183,oak)
      h(s*.157,.188,.517,.33,.106,.113,board,0,-s*.235)
      h(s*.146,.029,.469,.187,.242,.129,0x723728,0,s*.132)
      h(s*.146,-.039,.489,.152,.061,.121,brass)
    }
  }else if(clerk){
    // Peaked cap, oak leaves, a brass half-monocle and a sandy scarf.
    h(0,.733,-.014,1.092,.233,.969,tone)
    h(0,.881,-.064,.893,.13,.798,tone,0,.082)
    h(0,.623,.093,1.011,.125,.925,dark)
    h(0,.597,.503,.961,.079,.243,brass)
    h(0,.744,.486,.227,.227,.057,gold,0,diamond)
    h(0,.749,.522,.127,.128,.037,dark,0,diamond)
    h(.427,.941,.12,.097,.39,.112,edge,0,-.432)
    h(.579,.975,.117,.097,.334,.097,brass,0,-.77)
    h(-.188,.401,.457,.282,.264,.076,brass)
    h(-.188,.402,.506,.215,.193,.043,dark)
    h(-.188,.403,.535,.106,.122,.022,edge,1)
    h(-.304,.235,.511,.042,.182,.024,gold)
    h(0,.157,.441,.803,.162,.122,cloth,0,.052)
    h(.255,.098,.467,.239,.209,.14,brass,0,.156)
    for(const s of sides)h(s*.451,.27,.291,.116,.482,.225,0xd3a365)
  }else{
    // The astrologer wears a folded, gold-sewn pointed hat.
    if(tab==='enchant'){
      h(0,.682,.144,1.45,.135,1.17,dark,0,-.07)
      h(.02,.753,.134,1.33,.046,1.12,gold,0,-.07)
      for(let i=0;i<4;i++)h(.035*i*i,.8+i*.159,.054,1-.182*i,.198,.89-.163*i,i%2?tone:dark,0,-.082*i)
      h(.49,1.28,.18,.139,.139,.139,edge,1,diamond)
      for(const s of sides){
        h(.414*s,.241,.393,.203,.659,.265,0xd4a5ef)
        h(.473*s,.051,.45,.213,.128,.249,gold)
      }
    }else{
    // A stitched hood and hanging turquoise earrings.
    h(0,.632,.026,1.073,.24,.89,tone)
    h(0,.787,-.033,.909,.179,.814,tone)
    h(0,.916,-.066,.721,.143,.651,dark)
    h(0,.729,.417,.964,.153,.167,0x50bdb2,0,.101)
    h(0,.592,.466,.984,.063,.127,brass,0,-.028)
    h(0,.739,.54,.251,.251,.085,gold,0,diamond)
    h(0,.739,.59,.163,.163,.048,0x1acdf0,1,diamond)
    h(0,.146,.428,.814,.224,.144,tone,0,.055)
    h(0,.216,.502,.81,.061,.049,0x69d4c3,0,.061)
    for(const s of sides){
      h(s*.441,.342,.375,.183,.437,.236,tone)
      h(s*.475,.263,.502,.105,.104,.049,brass)
      h(s*.474,.104,.49,.142,.142,.054,gold,0,diamond)
      h(s*.474,.104,.529,.073,.073,.036,ice,1,diamond)
    }
  }
  }
  const sign=clerk?1:-1
  b(-sign*.51,1.404,.345,.233,.251,.53,dark,0,0,.31)
  b(-sign*.48,1.347,.612,.212,.17,.226,oak)
  arm(0,-.067,.195,.232,.255,.41,dark,0,0,.208)
  arm(0,-.074,.399,.246,.24,.105,brass)
  arm(0,-.079,.514,.198,.198,.196,walnut)
  if(forge){
    arm(-.091,.087,.542,.084,.67,.106,board,0,.219,.328)
    arm(-.23,.401,.636,.521,.269,.277,iron,0,0,.0,-.065)
    arm(-.229,.401,.64,.136,.28,.293,brass)
    for(const s of sides)arm(-.23+.236*s,.405,.64,.105,.279,.294,steel)
  }else if(clerk){
    arm(-.081,.043,.506,.039,.552,.051,brass,0,-.47,-.3)
    arm(-.013,.208,.454,.116,.326,.07,cloth,0,-.475,-.3)
    arm(.048,.237,.457,.081,.224,.078,edge,0,-.475,-.3)
  }else{
    arm(.141,.186,.623,.556,.483,.045,tab==='enchant'?0xae62f6:0x1671ad,0,-.131)
    for(const s of sides)arm(.141+s*.031,.19+s*.249,.624,.667,.075,.091,cloth,0,-.131)
    arm(.177,.222,.656,.169,.169,.023,0x98f8f6,0,.668)
    arm(.041,.117,.656,.179,.025,.021,ice,1,-.11)
    arm(.26,.112,.656,.109,.025,.021,ice,1,-.11)
  }
}

function station(root,palette,i,{group,batch,halo,shadow,counter=batch}){
  const {tab,dress,light}=palette,forge=tab==='smith',clerk=tab==='jobs'
  const x=(i-1)*spacing,site=group(root,x,0,0)
  const fixed=parts(),face=parts(),tool=parts()
  site.name='Market / '+tab
  frame(fixed.b,palette,forge)
  dress(fixed.b,palette)
  keeper(fixed.b,face.b,tool.b,palette)
  const lanternX=clerk?-1.614:1.614
  lamp(fixed.b,lanternX,2.631,1.023,forge?hot:clerk?shine:ice)
  const glow=halo(site,lanternX,2.631,1.19,light,2.73,.78)
  if(!forge)halo(site,0,3.32,1.614,light,1.53,.53)
  const bounce=[[lanternX,2.631,1.258,light,3.9,6.4],[0,2.1,1.829,0xffcca7,3.4,2.8]]
  if(forge){
    bounce.push([-1.104,2.05,.267,flame,3.4,9.85])
    halo(site,-1.11,2.09,.436,flame,3.15,.91)
  }else if(!clerk){
    bounce.push([-1.14,1.849,1.051,ice,2.61,6.45])
    halo(site,-1.065,1.955,1.059,ice,1.84,.59)
  }
  counter(site,fixed.blocks,bounce)
  const head=group(site,0,1.681,palette.village?.294:.021),arm=group(site,clerk?.469:-.477,1.542,.089)
  // Supply local-space fill so the cap brim casts a shadow without obscuring the eyes.
  batch(head,face.blocks,[[.126,.69,1.03,light,2.45,4.3]])
  batch(arm,tool.blocks,[[0,.48,.976,light,1.893,3.7]])
  shadow(site,0,.549,6.53)
  const spark=forge&&halo(site,-.737,1.839,.943,hot,1.59,.86)
  return function animate(t,active){
    const phase=t*1.78+i*2.3,breath=Math.sin(phase)
    head.position.y=1.681+.019*breath
    head.rotation.y=Math.sin(phase*.47)*(active?.072:.152)+(1-i)*.076
    head.rotation.x=-.054+.042*Math.sin(phase*1.25)
    glow.scale.setScalar(2.69+.21*Math.sin(t*5.9+i))
    if(forge){
      // Ease into the backswing, accelerate on the way down, then let the
      // head and apron settle for a beat before the next stroke.
      const beat=(t*.587)%1
      const lift=beat<.6?.5-.5*Math.cos(beat/.6*Math.PI):beat<.795?1-((beat-.6)/.195)**2:0
      arm.rotation.x=-lift*1.17
      head.rotation.x=.136-lift*.184
      spark.scale.setScalar(beat>=.795?2.9*Math.max(0,1-(beat-.795)*9):0)
    }else if(clerk){
      arm.rotation.y=-.214+Math.sin(t*3.44)*.147
      arm.rotation.x=-.037+.063*Math.sin(t*8.1)
      head.rotation.x+=.1+.092*Math.sin(phase*.51)
    }else{
      arm.rotation.x=-.134-.092*breath
      arm.rotation.y=.041*Math.sin(phase*.81)
    }
  }
}
export function villageCounter(root,tab,api){
  const palette=stalls.find(p=>p.tab===tab)||{tab:'enchant',dark:0x452b6c,tone:0x9754be,edge:0xffc6ff,light:0xcb72ff,dress:shrine}
  return station(root,{...palette,village:true},1,api)
}
export function marketView(scene,player,api){
  const center={x:player.x+spacing*.5,z:player.z-5.958}
  const root=api.group(scene,center.x,0,center.z)
  root.name='Market'
  const animate=stalls.map((stall,i)=>station(root,stall,i,api))
  return {draw(time,aspect,tab){
    root.visible=!!tab
    if(!tab)return
    const index=stalls.findIndex(s=>s.tab===tab)
    for(let i=0;i<animate.length;i++)animate[i](time,index===i)
    if(tab==='hub'){
      // The three counters align with the three HTML hit areas. Keep a
      // stable horizontal span on tall screens and headroom on ultrawides.
      const span=Math.max(7.49,16.16/aspect)
      return {...center,angle:0,height:.302,span,y:2.07-(aspect<.96?.164:.099)*span}
    }
    const person=index<0
    const target=person?player:{x:center.x+(index-1)*spacing,z:center.z}
    const a=person?.619:index===0?-.162:index===1?.29:.08
    const span=person?4.926:5.756
    const offset=.307*span*aspect
    return {x:target.x+offset*Math.cos(a),z:target.z-offset*Math.sin(a),angle:a,
      height:person?.243:.149,span,y:person?.923:1.727}
  }}
}
