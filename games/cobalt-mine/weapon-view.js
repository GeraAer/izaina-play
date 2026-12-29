import {weapons} from './weapons.js'
import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {groundHeight} from './map.js'

// The grip is at the origin. +Z points to the tip, Y is the cutting plane.
// The atlas and the player's hands share the same model, including bevels,
// lit inlays and the nocked arrow. Crossbows turn sideways at the wrist.
const catalog=new Map(weapons.map(w=>[w.id,w])),cache=new Map(),empty=[]
const sides=[-1,1],diamond=Math.PI/4
const ink=0x141c32,leather=0x623429,ivory=0xfff3c7,steel=0x8297b4
function mixColor(a,b,t){
  const channel=n=>Math.round(((a>>n)&255)*(1-t)+((b>>n)&255)*t)
  return channel(16)<<16|channel(8)<<8|channel(0)
}
export function weaponModel(id){
  if(cache.has(id))return cache.get(id)
  const w=catalog.get(id)
  if(!w)return
  const {kind,grade,color,key}=w
  const blocks=[],strings=[],arrow=[]
  const pen=list=>(x,y,z,w,h,d,c,l=0,r=0,p=0,a=0)=>list.push([x,y,z,w,h,d,c,l,r,p,a])
  const b=pen(blocks)
  const relic=grade===3,rare=grade>=2
  const trim=[0xcd925a,0xffbd67,0xffdb7a,0xffbf49][grade]
  const dark=mixColor(ink,color,.15),enamel=mixColor(ink,color,.47)
  const edge=mixColor(color,0xffffff,.65),metal=mixColor(steel,color,.32)
  const gem=grade===3?0xff3a42:color
  const pair=kind==='dagger'||kind==='gauntlet'
  // Different castings use different caps, banding and guard profiles.
  let seed=id
  for(const ch of key||w.name)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  const type=seed%4,sign=type%2?1:-1
  let focus=1.45,fy=0
  function band(z,width,height,c,l=0){
    b(0,0,z,width,width,height,c,l)
  }
  function jewel(y,z,size,depth){
    b(0,y,z,depth,size,size,trim,0,0,diamond)
    b(0,y,z,depth+.026,size*.72,size*.72,dark,0,0,diamond)
    b(0,y,z,depth+.046,size*.47,size*.47,gem,1,0,diamond)
    if(rare)b(0,y,z,depth+.055,size*.18,size*.18,ivory,1,0,diamond)
  }
  function haft(end,tail=.39,r=.125){
    band((end-tail)*.5,r,end+tail,dark)
    band(-tail,r+.082,.12,trim)
    band(-tail-.09,r+.032,.08,enamel)
    band(-tail-.145,r*.7,.052,color,1)
    for(let i=0;i<4+type;i++)band(-.255+i*.49/(3+type),r+.018,.052,i===0?trim:leather)
    if(end>.77){
      for(const s of sides)b(r*.505*s,0,(end+.21)*.5,.019,.043,end-.23,color,.71)
      for(const z of [.335,.441,end-.13])band(z,r+.063,.067,trim)
      if(tail>.57)band(-tail+.124,r+.035,.055,color,.84)
    }
  }
  function guard(z,k){
    band(z-.108,.205,.099,trim)
    b(0,0,z,.176,.51*k,.157,dark)
    for(const s of sides){
      b(0,s*.274*k,z+.056,.163,.317*k,.122,trim,0,0,s*(.29+.092*type))
      b(0,s*.382*k,z+.114,.182,.105,.154,enamel,0,0,s*.34)
      if(rare)b(0,s*.4*k,z+.232,.092,.085,.181,color,1,0,-s*.33)
    }
    jewel(0,z+.028,.204,.216)
  }
  if(key==='lampshield'){
    // A caged signal lamp sits inside the basket. Enamel-covered rails
    // frame the white-hot fuller and narrow to a single spear point.
    const jade=0x0a6e5b,black=0x112d37,copper=0xd9864d,china=0xe7f9db
    haft(.405,.332,.133);focus=.586
    band(-.478,.183,.094,copper)
    band(-.545,.138,.061,color,1)
    b(0,0,1.266,.18,.352,1.384,black)
    b(0,0,1.301,.204,.158,1.342,jade)
    b(0,0,1.392,.213,.065,1.317,color,1)
    for(const d of sides){
      b(0,d*.178,1.33,.152,.115,1.294,china)
      b(0,d*.235,1.402,.094,.055,1.143,edge,1)
      b(0,d*.169,1.958,.139,.128,.32,china,0,0,d*.439)
      b(0,d*.071,2.144,.097,.092,.267,edge,1,0,d*.392)
      for(let i=0;i<3;i++){
        const z=1.005+.147*i
        b(0,d*.128,z,.203,.163,.071,i===0?copper:jade,0,0,-d*.51)
        b(0,d*.105,z+.013,.221,.073,.032,i===0?trim:color,.61,0,-d*.51)
      }
      b(0,d*.237,.374,.272,.64,.131,copper,0,0,d*.489)
      b(0,d*.402,.48,.228,.163,.523,black,0,0,-d*.353)
      b(0,d*.424,.562,.245,.101,.454,jade,0,0,-d*.353)
      b(0,d*.445,.606,.261,.049,.381,color,.81,0,-d*.353)
      b(0,d*.332,.861,.218,.134,.429,china,0,0,d*.578)
      b(0,d*.474,.778,.167,.145,.177,copper,0,0,diamond)
      b(0,d*.474,.778,.195,.075,.086,trim,.31,0,diamond)
      b(0,d*.514,.321,.191,.168,.149,trim,0,0,.313*d)
    }
    // A swept knuckle bow protects the fingers below the light.
    b(0,-.371,.082,.133,.134,.491,jade,0,0,.216)
    b(0,-.264,-.215,.136,.115,.317,copper,0,0,-.501)
    b(0,-.121,-.323,.156,.242,.096,trim)
    for(const r of [0,diamond]){
      b(0,0,focus,.284,.604,.604,copper,0,0,r)
      b(0,0,focus,.313,.536,.536,trim,0,0,r)
      b(0,0,focus,.337,.474,.474,black,0,0,r)
      b(0,0,focus,.362,.404,.404,jade,0,0,r)
    }
    b(0,0,focus,.382,.383,.149,color,1)
    b(0,0,focus,.39,.144,.375,color,1)
    b(0,0,focus,.402,.298,.069,edge,1)
    b(0,0,focus,.41,.069,.297,edge,1)
  }else if(key==='powderpick'){
    // A forged mattock with a curved tungsten bit, a toothed adze and
    // three capped powder cartridges in an exposed copper rack.
    const iron=0x263349,slate=0x50657d,brass=0xe88a23,red=0xd93523,ember=0xff5619
    haft(1.815,.547,.158);focus=1.558;fy=-.096
    band(.645,.246,.249,iron)
    for(let i=0;i<4;i++)band(.527+i*.079,.263,.034,i%2?brass:trim)
    for(const d of sides){
      b(d*.095,0,.984,.055,.142,.502,brass)
      b(d*.127,0,.993,.025,.058,.411,ember,1)
    }
    // Top pick narrows and turns back into the rock face.
    for(let i=0;i<6;i++){
      const a=.13+i*.155,y=.147+1.05*Math.sin(a),z=.559+1.065*Math.cos(a)
      const span=.332-.049*i
      b(0,y,z,.277-.033*i,.235,span,iron,0,0,-a)
      b(0,y,z+.341*span,.281-.032*i,.207,.42*span,i<2?brass:steel,0,0,-a)
      b(0,y,z-.326*span,.245-.03*i,.225,.32*span,i<3?ember:trim,.88,0,-a)
    }
    b(0,1.046,1.104,.091,.162,.075,trim,.62,0,-1.053)
    b(0,1.096,.984,.056,.132,.044,edge,1,0,-1.231)
    b(0,-.322,1.533,.377,.467,.526,brass)
    b(0,-.469,1.533,.372,.247,.792,iron)
    for(let i=-2;i<=2;i++){
      const z=1.535+.189*i,a=.148*i,y=-.637+.013*i*i
      b(0,y+.106,z,.301,.214,.213,slate,0,0,a)
      b(0,y,z,.288,.104,.214,brass,0,0,a)
      b(0,y-.069,z,.238,.086,.139,trim,.49,0,a)
      b(0,y-.117,z,.179,.047,.094,edge,1,0,a)
      b(0,y+.157,z,.404,.144,.079,i%2?ink:color,.22,0,-.412)
    }
    b(0,0,1.54,.426,.625,.698,iron)
    for(const d of sides){
      b(0,0,1.54+.357*d,.457,.59,.101,brass)
      b(0,0,1.54+.419*d,.323,.364,.066,steel)
      for(const k of sides)b(.244*k,.226*d,1.54,.051,.082,.687,brass)
    }
    for(let i=-1;i<=1;i++){
      const z=1.54+i*.184
      b(0,0,z,.548,.397,.145,red)
      b(0,.047,z,.564,.259,.086,ember,.74)
      b(0,.001,z,.578,.064,.148,trim)
      for(const d of sides){
        b(0,d*.206,z,.559,.058,.158,steel)
        b(0,d*.239,z,.505,.044,.115,color,1)
      }
    }
    band(2.018,.297,.195,iron)
    band(2.126,.322,.054,brass)
    band(2.195,.205,.097,ember,1)
    band(2.277,.129,.081,edge,1)
  }else if(key==='backtrace'){
    // Two offset crescents enclose a ribbon of negative space. The inner
    // blade is cold silver. The outer edge breaks up into amethyst teeth.
    const plum=0x3c245d,twilight=0x201d40,silk=0xa148cb,
      lilac=0x9994ef,blue=0x60ddff,pearl=0xf7e6ff
    haft(1.906,.695,.134);focus=1.954;fy=-.018
    for(let i=0;i<4;i++)band(.659+i*.139,.186,.066,i%2?plum:lilac)
    band(1.292,.273,.152,twilight)
    band(1.32,.288,.047,blue,1)
    for(let i=0;i<10;i++){
      const a=.073+.182*i,y=-1.125*Math.sin(a),z=.872+1.241*Math.cos(a)
      const f=.347-.027*i
      b(0,y,z,.198-.011*i,.273,f,twilight,0,0,a)
      b(0,y-.24*f*Math.sin(a),z+.24*f*Math.cos(a),.21-.011*i,.257,.51*f,plum,0,0,a)
      b(0,y-.5*f*Math.sin(a),z+.5*f*Math.cos(a),.122-.006*i,.202,.047,i%3?color:pearl,1,0,a)
      b(0,y+.423*f*Math.sin(a),z-.423*f*Math.cos(a),.196-.009*i,.261,.226*f,i<3?lilac:color,.86,0,a)
      if(i<6){
        const gap=.248+.146*Math.sin(i*.65),rad=1.168-gap
        b(0,-rad*Math.sin(a),.872+rad*Math.cos(a),.106,.207,.098,pearl,.44,0,a)
        b(0,-(rad-.048)*Math.sin(a),.872+(rad-.048)*Math.cos(a),.114,.211,.049,blue,.89,0,a)
        b(0,y,z,.229-.011*i,.071,.24-.023*i,i%2?lilac:trim,0,0,a+.55)
      }
    }
    for(const d of sides){
      b(0,.243,1.948+.157*d,.152,.51,.154,plum,0,0,.216+d*.36)
      b(0,.437,1.992+.23*d,.136,.181,.091,lilac,0,0,.616+d*.272)
      b(0,.533,2.068+.245*d,.087,.112,.073,color,1,0,.719)
      b(0,-.257,1.314+.073*d,.109,.523,.087,silk,0,0,.247+d*.209)
      b(0,-.568,1.153+.129*d,.086,.32,.116,d<0?blue:color,.73,0,.861)
    }
    // An hourglass in an open gilt bearing, seen from both sides.
    for(let i=0;i<8;i++){
      const a=i*diamond
      b(0,.327*Math.cos(a),focus+.327*Math.sin(a),.262,.082,.299,i%2?lilac:trim,0,0,a)
    }
    b(0,0,focus,.298,.417,.417,twilight,0,0,diamond)
    for(const d of sides){
      b(0,d*.189,focus,.319,.057,.311,lilac)
      b(0,d*.123,focus,.325,.086,.19,d>0?color:blue,1)
      b(0,d*.061,focus,.332,.067,.092,pearl,1)
    }
    b(0,0,focus,.358,.067,.067,pearl,1,0,diamond)
  }else if(key==='forgeclasp'){
    // A blacksmith's off-centre tong: a narrow striking beak above
    // a broad shoe with the billet pinched in the gap. The cuff is open.
    const iron=0x36435e,brass=0xe19142,hot=0xff5927
    focus=1.172;fy=.013
    band(-.05,.415,.495,0x62372d)
    band(-.233,.511,.142,iron)
    band(-.127,.457,.054,brass)
    for(const d of sides){
      b(.186*d,.003,.282,.119,.22,.693,iron,0,0,-d*.19)
      b(.235*d,.086,d*.047+.125,.042,.153,.295,brass,0,0,-d*.19)
      b(.196*d,.011,.422,.059,.077,.385,hot,1,0,-d*.19)
      b(0,d*.145,.672,.221,.171,.573,iron,0,0,-d*.573)
      b(0,d*.164,.663,.247,.067,.501,brass,0,0,-d*.579)
      for(let i=0;i<3;i++)b(.268*d,-.011+i*.065,-.219,.034,.036,.082,color,.79)
    }
    b(0,-.281,1.118,.358,.228,.609,iron)
    b(0,-.208,1.259,.394,.094,.572,steel)
    b(0,-.315,1.537,.314,.205,.198,iron)
    b(0,-.236,1.658,.213,.096,.116,trim)
    b(0,.318,1.004,.297,.191,.416,iron)
    b(0,.279,1.282,.246,.173,.32,metal,0,0,.27)
    b(0,.189,1.415,.166,.184,.143,steel,0,0,.44)
    b(0,.119,1.45,.14,.071,.12,edge,1)
    for(const d of sides){
      b(.151*d,-.29,1.109,.079,.122,.555,brass)
      for(let i=0;i<3;i++)b(.183*d,-.281,.938+i*.166,.044,.079,.085,ink,0,0,diamond)
      b(.128*d,.319,1.016,.079,.096,.275,hot,.8)
      b(.08*d,.48,.949,.09,.215,.181,iron,0,0,-.456)
      b(.08*d,.563,.887,.079,.068,.14,color,1)
    }
    for(let i=0;i<4;i++){
      const size=.235+i*.027
      b(0,-.027,1.021+i*.088,size,size,.095,i%2?hot:color,1,diamond)
    }
    b(0,-.024,1.354,.173,.173,.077,ivory,1,diamond)
    jewel(.003,.513,.292,.384)
    jewel(.328,1.124,.134,.321)
  }else if(key==='slagchain'){
    // Alternating, open oval links feed through the collar of a
    // many-pointed iron star. Hot fissures divide its three bands.
    const ox=0x481d36,scale=0x744154,core=0xfe7837
    haft(.41,.418,.158);focus=1.838;fy=.014
    band(.298,.239,.11,ox)
    band(.432,.288,.156,trim)
    band(.519,.169,.096,color,1)
    for(let i=0;i<5;i++){
      const z=.593+i*.174,a=i%2===0,c=i%2===0?steel:trim
      for(const d of sides){
        b(a?d*.086:0,a?0:d*.086,z,.068,.068,.241,c)
        b(0,0,z+d*.101,a?.214:.067,a?.067:.214,.066,c)
      }
      b(0,0,z,.057,.057,.149,core,1)
    }
    band(1.427,.315,.226,ox)
    band(1.49,.39,.09,trim)
    for(const a of [0,diamond]){
      b(0,0,1.873,.842,.842,.647,ox,0,a)
      b(0,0,1.873,.755,.755,.789,scale,0,a)
      b(0,0,1.873,.684,.684,.935,ink,0,a)
      b(0,0,1.873,.885,.885,.191,core,1,a)
      b(0,0,1.873,.927,.927,.103,0x40293a,0,a)
    }
    for(let i=0;i<8;i++){
      const a=i*diamond,dy=Math.cos(a),dx=Math.sin(a),d=i%2===0?.58:.611
      b(dx*.397,dy*.397,1.873,.236,.275,.278,trim,0,-a)
      b(dx*d,dy*d,1.873,.168,.275,.18,scale,0,-a)
      b(dx*(d+.098),dy*(d+.098),1.873,.091,.156,.092,edge,1,-a)
      for(const sign of sides){
        b(dx*.437,dy*.437,1.873+sign*.235,.089,.109,.156,color,.87,-a)
        b(dx*.355,dy*.355,1.873+sign*.344,.119,.124,.159,trim,0,-a)
      }
    }
    jewel(0,1.873,.37,.903)
    band(2.315,.327,.132,trim)
    band(2.443,.214,.17,ox)
    band(2.584,.101,.154,core,1)
  }else if(key==='swallowkite'){
    // Folded paper wings on split bamboo spars. Two red pennants mark
    // the trailing tips. The string and arrow flex with the archer's hand.
    const paper=0xfff1bc,lake=0x156579,reed=0xd9914f,red=0xec5538
    focus=.303
    b(0,0,.026,.164,.444,.168,leather)
    for(const d of sides){
      b(0,d*.23,.045,.201,.154,.238,trim)
      b(0,d*.563,.08,.139,.716,.139,lake,0,0,-d*.142)
      b(0,d*.931,-.082,.122,.428,.104,reed,0,0,-d*.981)
      b(0,d*1.081,-.306,.14,.241,.171,lake,0,0,-d*.368)
      b(0,d*1.178,-.341,.126,.091,.141,color,1)
      for(let i=0;i<5;i++){
        const y=.326+.151*i,z=.131-.084*i,w=.592-.065*i
        b(0,d*y,z,.093,.164,w,paper,0,0,-d*.48)
        b(0,d*(y+.012),z+w*.366,.12,.168,.098,i===3?red:lake,0,0,-d*.48)
        b(0,d*(y+.024),z+w*.426,.138,.163,.061,color,.86,0,-d*.482)
        b(0,d*(y-.056),z-w*.264,.127,.094,.137,lake,0,0,-d*.48)
      }
      b(0,d*.612,.189,.174,.062,.724,reed,0,0,-d*.92)
      b(0,d*.737,.261,.127,.059,.529,red,0,0,-d*.766)
      b(0,d*.886,.41,.081,.099,.164,ivory,.68,0,-d*.733)
      b(0,d*.998,-.347,.102,.207,.27,red,0,0,d*.624)
      b(0,d*.933,-.532,.087,.197,.185,trim,0,0,d*.657)
      jewel(d*.369,.253,.207,.202)
      pen(strings)(0,d*.545,-.455,.023,1.137,.025,edge,1,0,d*.198)
    }
    const a=pen(arrow)
    a(.128,0,.073,.054,.049,1.336,paper)
    a(.128,0,.815,.137,.137,.237,lake,0,diamond)
    a(.128,0,.953,.094,.094,.177,color,1,diamond)
    for(const d of sides){
      a(.128,d*.104,.717,.063,.092,.281,color,1,0,d*.446)
      a(.128,d*.058,-.444,.069,.083,.224,red,0,0,d*.286)
    }
  }else if(key==='rainprism'){
    // Split-blue orrery. Four angled vanes surround a lightning cage
    // pierced by a long hexagonal glass lance.
    const silver=0xc4d8f7,blue=0x354599,indigo=0x242749,azure=0x5575fc
    haft(1.29,.578,.138);focus=1.794
    for(let i=0;i<5;i++)band(.741+i*.091,.192+i*.051,.083,i%2?blue:silver)
    band(1.209,.434,.09,azure,1);band(1.276,.522,.096,trim)
    for(let i=0;i<8;i++){
      const a=i*diamond,x=Math.sin(a),y=Math.cos(a)
      b(x*.48,y*.48,1.729,.377,.103,.104,indigo,0,-a)
      b(x*.47,y*.47,1.764,.354,.098,.057,edge,1,-a)
      if(i%2===0){
        b(x*.278,y*.278,1.485,.122,.111,.663,blue,0,-a,-.47)
        b(x*.423,y*.423,1.946,.124,.18,.52,silver,0,-a,.156)
        b(x*.463,y*.463,2.129,.083,.143,.358,azure,.66,-a,.24)
        b(x*.384,y*.384,2.378,.082,.088,.201,edge,1,-a,.396)
      }
    }
    for(const d of sides){
      b(0,d*.638,1.676,.205,.29,.154,trim,0,0,d*.43)
      b(0,d*.778,1.785,.161,.132,.141,color,1,0,d*.43)
      b(0,d*.517,1.294,.147,.143,.322,blue,0,0,-d*.239)
      jewel(d*.553,1.574,.217,.252)
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI/3
      b(0,0,1.732,.339,.211,.794,azure,1,a)
      b(0,0,2.145,.267,.177,.309,color,1,a)
      b(0,0,2.401,.166,.107,.234,edge,1,a)
    }
    band(2.572,.103,.155,ivory,1)
  }else if(key==='railrivet'){
    // A riveter's ram. A narrow claw on top exposes its return springs,
    // and three bright, square-set dies hang below the wide impact shoe.
    const iron=0x2d4053,gun=0x4c6577,copper=0xb55224,yellow=0xffb73b
    haft(1.52,.625,.169);focus=1.562;fy=-.22
    band(.696,.245,.262,copper)
    for(let i=0;i<4;i++)band(.603+i*.072,.259,.033,i%2?iron:yellow)
    const firstDie=blocks.length
    b(0,.052,1.587,.588,.652,.804,iron)
    b(0,.036,1.577,.632,.481,.735,gun)
    b(0,-.334,1.575,.553,.258,.679,color,1)
    b(0,-.499,1.575,.701,.185,.978,copper)
    b(0,-.597,1.575,.745,.144,1.047,gun)
    b(0,-.674,1.575,.719,.044,1.019,ivory)
    for(let k=-1;k<=1;k++){
      const u=1.575+k*.339
      b(0,-.747,u,.584,.119,.252,iron)
      b(0,-.825,u,.486,.061,.185,color,1)
      b(0,-.879,u,.332,.066,.136,steel)
      b(0,.533,u,.221,.463,.187,iron)
      for(let j=0;j<3;j++)b(0,.414+j*.112,u,.278,.046,.243,color,.82)
    }
    b(0,.763,1.575,.599,.159,.947,copper)
    b(0,.841,1.575,.518,.064,.846,yellow)
    for(const d of sides){
      b(0,.903,1.575+d*.293,.446,.197,.185,steel,0,0,-d*.357)
      b(0,.981,1.575+d*.337,.365,.073,.131,ivory)
      b(0,.044,1.575+d*.401,.438,.704,.091,copper)
      b(0,.081,1.575+d*.453,.346,.489,.041,iron)
      for(let i=-1;i<=1;i++)b(0,.091+i*.132,1.575+d*.487,.266,.071,.035,color,1)
      for(const j of sides){
        b(.301*d,.067,1.575+.315*j,.094,.807,.085,yellow,0,0,.057*j)
        b(.355*d,.221,1.575+.316*j,.087,.089,.089,ivory,0,0,diamond)
        b(.355*d,-.174,1.575+.316*j,.087,.089,.089,iron,0,0,diamond)
      }
      b(d*.356,-.525,1.575,.055,.146,.837,ink)
      for(let i=-1;i<=1;i++)b(d*.397,-.524,1.575+i*.244,.03,.15,.107,yellow,.22,0,-.42)
    }
    for(const r of [0,diamond]){
      b(0,.042,1.575,.711,.378,.378,iron,0,0,r)
      b(0,.042,1.575,.738,.317,.317,copper,0,0,r)
    }
    jewel(.042,1.575,.225,.753)
    // Seat the head higher on its haft. The claw still clears the helmet
    // during a roll, while the three dies stop above the floor at impact.
    for(let j=firstDie;j<blocks.length;j++){
      const v=blocks[j];v[1]=.074+.92*v[1];v[4]*=.92
    }
    fy+=.074
  }else if(key==='splitwing'){
    // The twin rails bend apart ahead of a common stock. Each swept
    // kingfisher wing pulls a separate cable over a gold cam.
    const blue=0x2365a6,night=0x172640,silver=0xcce9ff,teal=0x177a8b
    focus=1.004
    b(0,0,.131,.205,.255,1.229,night)
    b(0,0,-.372,.225,.321,.377,blue)
    b(0,0,-.583,.252,.385,.086,trim)
    b(0,0,.525,.242,.41,.557,teal)
    for(const d of sides){
      b(0,d*.18,.833,.122,.152,.973,night,0,0,-d*.226)
      b(0,d*.229,.928,.14,.069,.831,trim,0,0,-d*.226)
      b(0,d*.322,1.414,.153,.109,.458,blue,0,0,-d*.146)
      b(0,d*.389,1.478,.11,.051,.397,color,1,0,-d*.173)
      // Two fletched bolts follow the fork all the way out of the bow.
      b(-.123,d*.182,.841,.048,.056,1.47,silver,0,0,-d*.217)
      b(-.124,d*.355,1.591,.105,.149,.227,color,1,0,-d*.22)
      b(-.124,d*.388,1.733,.074,.081,.126,ivory,1,0,-d*.22)
      b(-.128,d*.055,.264,.061,.139,.266,blue,0,0,-d*.473)
      b(0,d*.538,.772,.18,.834,.177,trim,0,0,-d*.295)
      b(0,d*1.036,.492,.124,.545,.163,night,0,0,-d*.874)
      b(0,d*1.209,.243,.118,.154,.266,teal,0,0,-d*.287)
      b(0,d*.623,.091,.031,1.269,.024,silver,.75,0,d*.225)
      for(let i=0;i<4;i++){
        const y=d*(.49+i*.179),z=.885-i*.119
        b(0,y,z,.148,.175,.691-.072*i,i%2?blue:teal,0,0,-d*.692)
        b(0,y+d*.069,z+.058,.167,.052,.532-i*.055,i%2?color:silver,.82,0,-d*.692)
        b(0,y+d*(.236-i*.022),z+.218-i*.012,.115,.077,.134,color,1,0,-d*.693)
      }
      jewel(d*.746,.68,.241,.189)
      jewel(d*1.19,.277,.143,.168)
      b(.128,d*.095,-.162,.041,.052,.557,color,1,0,d*.131)
    }
    jewel(0,.535,.242,.26)
  }else if(key==='sporarium'){
    // A blown-glass culture vessel and capped toadstool feed three brass
    // spray jets. A looped siphon and a hand pump flank the luminous broth.
    const moss=0x245c47,glass=0x67af93,brass=0xb87236,stem=0xffe3a8
    const cap=0xd34453,berry=0x8b274c,broth=0x93d62e
    haft(.617,.443,.138);focus=1.042;fy=-.087
    b(0,0,.864,.234,.241,1.116,moss)
    band(.484,.309,.146,brass)
    b(0,.101,.714,.277,.399,.168,trim)
    b(0,.189,.935,.292,.203,.623,berry)
    b(0,.334,1.051,.265,.426,.259,stem)
    for(let i=0;i<4;i++){
      const w=1.057-i*.235
      b(0,.516+i*.125,1.038,w*.778,.133,w,i===0?berry:i===3?0xff9365:cap)
      b(0,.516+i*.125,1.038,w,.131,w*.661,i===0?berry:i===3?0xff9365:cap)
    }
    b(0,.451,1.036,.813,.073,.784,stem)
    for(const d of sides){
      b(.409*d,.634,1.075,.052,.093,.128,ivory,.67)
      b(.248*d,.744,1.158,.107,.1,.094,stem)
      b(.137*d,.646,.626,.136,.106,.056,ivory)
      b(.173*d,.759,1.325,.082,.082,.087,stem)
    }
    // Bright bottom meniscus in the stepped flask and an air space above.
    const widths=[.384,.592,.816,.737,.448]
    for(let i=0;i<widths.length;i++){
      const w=widths[i],y=.087-.163*i
      b(0,y,1.022,w,.173,w*.702,i===0?brass:glass)
      b(0,y,1.022,w*.718,.171,w,i===0?brass:glass)
      if(i>=2){
        b(0,y-.017,1.022,w+.024,.12,w*.532,i===2?color:broth,1)
        b(0,y-.017,1.022,w*.546,.12,w+.021,i===2?color:broth,1)
      }
    }
    for(const d of sides){
      b(.439*d,-.242,.962,.054,.297,.067,ivory,.78,0,.201)
      b(.403*d,-.417,1.172,.061,.055,.056,edge,1)
      b(.397*d,-.13,1.204,.074,.163,.118,glass)
      b(.271*d,-.286,.703,.066,.593,.063,brass,0,0,-.135)
      b(.213*d,.327,.662,.258,.133,.418,moss,0,0,d*.401,d*.313)
      b(.244*d,.421,.513,.14,.076,.283,broth,.37,0,d*.396)
    }
    b(0,-.666,1.022,.563,.112,.516,brass)
    b(0,-.739,1.022,.438,.062,.424,trim)
    b(0,-.346,.465,.108,.484,.104,brass)
    b(0,-.575,.588,.104,.11,.304,trim,0,0,.386)
    b(0,.079,1.49,.168,.258,.389,moss)
    band(1.609,.368,.184,brass)
    band(1.743,.403,.076,trim)
    for(let j=-1;j<=1;j++){
      b(0,j*.151,1.903,.156,.136,.323,moss,0,0,-j*.193)
      b(0,j*.179,2.043,.178,.15,.092,brass,0,0,-j*.193)
      b(0,j*.191,2.105,.119,.106,.056,color,1,0,-j*.193)
    }
    jewel(.044,.63,.156,.3)
  }else if(key==='pearlwake'){
    haft(1.62,.58,.137);focus=1.911
    for(const d of sides){
      b(0,d*.194,1.61,.246,.486,.21,trim,0,0,d*.4)
      for(let i=0;i<6;i++){
        const a=.27+i*.39,z=1.965-.483*Math.cos(a),y=d*.495*Math.sin(a)
        b(0,y,z,.225,.12,.272,[0xe8b6ab,ivory,0xe6ac9f][i%3],0,0,-d*(1.571-a))
        b(0,y*.913,z,.238,.06,.202,color,1,0,-d*(1.571-a))
        b(0,y*1.14,z,.126,.104,.168,trim,0,0,-d*(1.571-a))
      }
    }
    jewel(0,1.983,.413,.374);b(0,.012,1.99,.46,.192,.198,ivory,1,0,diamond)
  }else if(key==='shears'){
    focus=.669
    band(0,.18,.57,leather)
    for(const d of sides){
      b(0,d*.175,-.16,.11,.121,.41,0x498dba,0,0,-d*.68)
      b(0,d*.22,.057,.132,.087,.365,trim,0,0,d*.67)
      b(0,d*.119,.29,.075,.097,.315,trim,0,0,d*.327)
      for(let i=0;i<5;i++){
        const z=.486+i*.198,y=d*(.058+.078*i)
        b(0,y,z,.103,.21-i*.021,.251,metal,0,0,-d*.327)
        b(0,y+d*.087,z,.115,.043,.203,edge,1,0,-d*.327)
        b(0,y-d*.072,z,.132,.082,.113,0x2876b4,0,0,d*.38)
      }
    }
    jewel(0,.347,.218,.194)
  }else if(key==='whalebell'){
    focus=1.648;haft(1.849,.69,.168)
    for(let i=0;i<5;i++){
      const y=.359-i*.179,l=.37+i*.12
      b(0,y,1.79,l,.194,l,i%2?0x285366:0xc06831)
      b(0,y-.084,1.79,l+.066,.052,l+.066,i===2?color:trim,i===2?1:0)
    }
    for(const d of sides){
      b(d*.437,-.149,1.72,.142,.56,.342,0x337783,0,0,0,d*.35)
      b(d*.506,-.043,1.774,.106,.124,.18,edge,1)
      b(0,.314,1.546+d*.165,.18,.207,.274,dark,0,0,d*.46)
      for(let i=0;i<4;i++){
        b(.191*d,.25-i*.107,2.093+i*.031,.09,.107,.11,0xffe0a9)
        b(.243*d,.25-i*.107,2.05+i*.031,.058,.104,.095,color,.92)
      }
      b(0,.338,1.765+.256*d,.178,.201,.165,trim,0,0,diamond)
    }
    b(0,-.522,1.771,.26,.269,.264,dark)
    jewel(-.681,1.782,.185,.182)
  }else if(key==='snapjaw'){
    // Cutaway brass cuff, two opposed rack-driven jaws and an exposed coil.
    focus=.69
    band(.08,.505,.74,dark)
    for(const z of [-.26,-.19,.25,.4])band(z,.56,.065,z<0?metal:trim)
    for(const side of sides){
      b(0,side*.275,.07,.42,.085,.38,metal)
      for(let i=0;i<3;i++)b(0,side*.329,-.03+i*.102,.32,.024,.055,0x5bfcff,1)
      b(0,side*.242,.609,.36,.22,.651,0x602b20,0,0,-side*.24)
      b(0,side*.284,.735,.395,.156,.626,trim,0,0,-side*.24)
      b(0,side*.362,1.123,.313,.208,.387,metal)
      b(0,side*.32,1.29,.227,.224,.232,edge,0,0,side*.5)
      b(0,side*.195,1.361,.158,.232,.113,0xc5ffff,1,0,side*.25)
      for(const z of [.79,.9,1.01])b(0,side*.213,z,.18,.139,.075,0xff783d,1,0,side*.33)
      for(const z of [.45,1.07]){
        b(0,side*.293,z,.43,.178,.178,dark,0,0,diamond)
        b(0,side*.293,z,.45,.114,.114,trim,0,0,diamond)
      }
    }
    band(.666,.152,.55,0x72edff,1)
    for(let i=0;i<4;i++)band(.517+.097*i,.203,.044,ink)
    jewel(0,.937,.207,.251)
  }else if(key==='mastbreaker'){
    // Twin breech chambers feed a flared bombard. The bayonet runs
    // below the bore, leaving its incandescent square muzzle open.
    const gun=0x273959,bronze=0xbd6326
    haft(1.3,.746,.15);focus=2.04
    b(0,0,1.47,.359,.4,1.17,gun)
    for(const z of [.96,1.63,1.95])band(z,.454,.096,bronze)
    for(const z of [1.135,1.385]){
      b(0,0,z,.508,.363,.202,ink)
      b(0,0,z,.548,.303,.149,color,1)
      b(0,0,z,.571,.159,.111,trim)
    }
    for(const d of sides){
      b(0,d*.23,2.063,.56,.105,.275,trim)
      b(d*.23,0,2.063,.105,.36,.275,bronze)
      b(d*.197,.02,1.782,.044,.114,.235,color,1)
      b(0,d*.271,1.196,.18,.104,.63,bronze,0,0,d*.407)
      b(0,d*.424,.916,.128,.137,.222,trim,0,0,d*.407)
    }
    band(2.068,.35,.043,ink)
    band(2.101,.266,.031,color,1)
    band(2.121,.126,.025,ivory,1)
    b(0,.302,1.731,.124,.26,.094,trim)
    b(0,.438,1.731,.171,.083,.116,color,1)
    b(0,-.282,1.824,.166,.222,.188,gun)
    b(0,-.366,2.118,.128,.15,.762,steel)
    b(0,-.421,2.129,.147,.057,.734,edge,1)
    b(0,-.338,2.572,.108,.098,.198,trim)
    b(0,-.325,2.704,.084,.067,.123,ivory,1)
    jewel(0,.762,.212,.225)
  }else if(key==='rainneedle'){
    // Paired scissor bows, an open needle eye and a trailing silk knot.
    const jade=0x075c5b,rose=0xff5881
    haft(.411,.337,.118);focus=1.57
    for(const d of sides){
      for(let i=0;i<8;i++){
        const a=i*diamond
        b(0,d*(.258+.156*Math.cos(a)),.254+.19*Math.sin(a),.115,.067,.166,i%2?trim:jade,0,0,d*a)
      }
      b(0,d*.153,.562,.107,.104,.498,jade,0,0,d*.521)
      b(0,d*.127,.591,.119,.044,.43,color,1,0,d*.521)
      b(0,d*.132,.983,.096,.078,.464,edge,.65,0,-d*.331)
      b(0,d*.135,1.386,.095,.078,.455,metal,0,0,d*.331)
      b(d*.082,0,1.02,.038,.037,.745,rose,1,0,d*.588)
    }
    b(0,0,1.838,.109,.145,.709,jade)
    b(0,0,1.939,.123,.067,.773,color,1)
    band(2.348,.08,.156,edge,1)
    band(2.47,.044,.1,ivory,1)
    jewel(0,.442,.207,.178)
    for(let i=0;i<5;i++){
      const a=.659-i*.328
      b(0,-.438-.373*(1-Math.cos(a)),.235-.38*(.665-Math.sin(a)),.046,.059,.152,i===4?trim:rose,1,0,-a)
    }
  }else if(key==='daysun'){
    // Crescent edges encircle a black sun, with two open windows
    // between the spokes and a stepped crown above the socket.
    haft(1.552,.459,.158);focus=1.492
    const copper=0xb25425,night=0x351939
    for(const d of sides){
      b(0,d*.336,focus,.219,.562,.213,copper)
      b(0,d*.361,focus,.238,.463,.066,ivory,1)
      for(let i=-3;i<=3;i++){
        const a=i*.363,y=Math.cos(a),z=Math.sin(a)
        const width=.253-.032*Math.abs(i)
        b(0,d*.552*y,focus+.552*z,.201,width,.241,i%2?copper:trim,0,0,d*a)
        b(0,d*.656*y,focus+.656*z,.128,.089,.26,color,1,0,d*a)
        if(i%2===0)b(0,d*.75*y,focus+.75*z,.092,.151,.073,ivory,1,0,d*a)
      }
    }
    for(const a of [0,diamond]){
      b(0,0,focus,.312,.477,.477,color,1,0,a)
      b(0,0,focus,.335,.371,.371,night,0,0,a)
    }
    jewel(0,focus,.148,.354)
    band(1.888,.154,.45,trim)
    band(2.153,.093,.128,ivory,1)
    band(.697,.25,.162,copper)
    band(.701,.262,.062,color,1)
  }else if(key==='whalehook'){
    // A drum of brass cable below a split fluke. The chain alternates
    // face-on open links and edge-on links along the shaft.
    haft(1.86,.77,.128);focus=1.97
    const brass=0xdb8f44
    b(0,-.16,.55,.351,.36,.36,brass,0,0,diamond)
    jewel(-.16,.55,.263,.38)
    for(let i=0;i<4;i++){
      const z=.794+i*.223,y=-.224-.138*Math.sin((i+.5)*Math.PI/4)
      const pitch=(1.5-i)*.28
      for(const side of sides){
        b(0,y+side*.058*Math.cos(pitch),z+side*.058*Math.sin(pitch),.053,.034,.172,metal,0,0,pitch)
        b(0,y-side*.071*Math.sin(pitch),z+side*.071*Math.cos(pitch),.054,.11,.034,edge,1,0,pitch)
      }
      if(i<3)b(0,-.222-.138*Math.sin((i+1)*Math.PI/4),z+.111,.116,.061,.156,brass,0,0,(1-i)*.317)
    }
    b(0,0,2.043,.202,.218,.69,enamel)
    b(0,0,2.096,.222,.073,.732,color,1)
    band(2.406,.136,.19,edge,1)
    band(2.556,.076,.121,ivory,1)
    for(const d of sides){
      b(0,d*.169,1.587,.152,.452,.112,brass)
      b(0,d*.263,1.949,.175,.149,.63,metal,0,0,d*.693)
      b(0,d*.319,2.011,.19,.046,.559,color,1,0,d*.693)
      b(0,d*.488,1.877,.138,.128,.385,enamel,0,0,d*.124)
      b(0,d*.459,2.075,.089,.091,.19,edge,1,0,d*.57)
    }
    jewel(0,1.831,.252,.231)
  }else if(key==='fernheart'){
    // Two unrolling fern tips with a seed pod in each curl.
    focus=.09
    b(0,0,0,.147,.56,.168,leather)
    for(const d of sides){
      b(0,.24*d,0,.19,.127,.206,trim)
      b(0,.557*d,-.044,.146,.643,.145,0x326148,0,0,-d*.15)
      b(0,.926*d,-.214,.128,.381,.159,0x32553d,0,0,-d*.814)
      for(let i=0;i<4;i++){
        const y=.34+i*.154,z=.125-i*.029
        b(0,y*d,z,.12,.139,.34-i*.025,enamel,0,0,d*.678)
        b(0,(y+.034)*d,z+.053,.129,.056,.301-i*.025,i%2?edge:color,1,0,d*.678)
      }
      for(let i=0;i<6;i++){
        const a=i*.79,y=1.083+.183*Math.sin(a),z=-.17-.183*Math.cos(a)
        b(0,d*y,z,.118,.164,.078,i===5?color:trim,i===5?1:0,0,d*a)
      }
      jewel(d*1.079,-.17,.137,.148)
      pen(strings)(0,d*.541,-.444,.024,1.102,.027,edge,1,0,d*.165)
    }
    const a=pen(arrow)
    a(.119,0,.1,.047,.049,1.284,ivory)
    a(.119,0,.763,.166,.166,.235,color,1,diamond)
    a(.119,0,.93,.077,.078,.128,edge,1)
    for(const d of sides){
      a(.119,d*.091,.676,.074,.068,.243,enamel,0,0,-d*.413)
      a(.119,d*.057,-.422,.068,.072,.181,color,1,0,d*.327)
    }
  }else if(key==='kilnhorn'){
    // The three glowing vents are set into a ram-headed furnace.
    haft(1.47,.502,.17);focus=1.48
    b(0,0,focus,.522,1.053,.701,0x382033)
    b(0,0,focus,.545,.477,.662,color,1)
    for(const d of sides){
      b(0,d*.38,focus,.593,.125,.793,0xc66b37)
      b(0,d*.505,focus,.546,.112,.71,0xffad39,1)
      b(0,d*.627,focus,.623,.159,.824,dark)
      b(0,d*.698,focus,.548,.079,.743,metal)
      b(0,0,focus+d*.35,.484,.591,.081,0x7e4030)
      for(let i=-1;i<=1;i++)b(.196*i,0,focus+d*.395,.096,.403,.028,color,1)
      for(let i=-1;i<=1;i++){
        b(d*.289,0,focus+i*.206,.066,.569,.075,ink,0,0,-.21)
        b(d*.327,0,focus+i*.206,.026,.208,.042,ivory,1,0,-.21)
      }
      b(d*.25,.151,1.743,.22,.233,.325,trim,0,0,-.517,d*.48)
      b(d*.364,.316,1.97,.198,.196,.39,0xffae44,0,0,-.59,d*.174)
      b(d*.388,.543,2.167,.137,.146,.328,ivory,1,0,-1.204)
      b(d*.385,.752,2.181,.085,.094,.186,edge,1,0,-1.855)
      b(d*.317,-.415,1.646,.091,.109,.197,color,1)
    }
    band(.868,.26,.096,trim)
    band(.996,.211,.129,color,1)
  }else if(key==='starshuttle'){
    // Two offset, open shuttles. A blue and a mauve star are woven
    // into the threads that bridge the central slot of the loom.
    haft(1.17,.644,.129);focus=1.695
    band(1.131,.237,.154,trim)
    for(const d of sides){
      const c=d>0?color:0x70e3ff,y=d*.247,z=focus+d*.098
      b(0,d*.158,1.227,.125,.116,.446,metal,0,0,-d*.798)
      b(0,y,z,.06,.034,1.041,c,1)
      for(const side of sides)for(const end of sides){
        const a=side*end*.396
        b(0,y+side*.111,z+end*.258,.127,.084,.604,end===d?trim:enamel,0,0,a)
        b(0,y+side*.127,z+end*.258,.14,.038,.519,c,1,0,a)
      }
      b(0,y,z,.162,.191,.191,c,1,0,diamond)
      b(0,y,z,.112,.347,.054,edge,1)
      b(0,y,z,.112,.054,.347,edge,1)
      b(0,y,z,.196,.092,.092,ivory,1,0,diamond)
      for(const k of [-1,0,1])b(.094*d,0,focus+.118*k,.026,.698,.024,c,1,0,d*.494)
    }
    jewel(0,.934,.164,.169)
  }else if(kind==='sword'||kind==='greatsword'||kind==='dagger'||kind==='rapier'){
    const heavy=kind==='greatsword',short=kind==='dagger',foil=kind==='rapier'
    const width=(heavy?.487:short?.231:foil?.108:.271)*(1+type*.043)
    const thick=heavy?.194:short||foil?.105:.141
    const z=heavy?.493:.365,len=(heavy?1.65:short?.829:foil?1.68:1.33)+.04*type
    focus=z+len*.74
    haft(z,heavy?.538:.325)
    guard(z,heavy?1.31:short?.63:foil?.83:1)
    b(0,0,z+len*.5,thick,width,len,metal)
    b(0,0,z+len*.45,thick+.016,width*.59,len*.9,enamel)
    b(0,0,z+len*.56,thick+.032,width*.202,len*.862,color,1)
    for(const s of sides){
      b(0,s*width*.468,z+len*.54,thick*.78,width*.18,len*.942,s<0?edge:color,s<0?.52:.93)
      if(heavy||rare)b(0,s*width*.34,z+.191,thick+.058,.072,.345,trim,0,0,-s*.22)
    }
    for(let i=0;i<3;i++){
      const step=short?.071:heavy?.124:.095
      b(0,0,z+len+(i+.5)*step,thick*(.88-i*.148),width*(.774-.26*i),step+.004,i===2?edge:color,.68)
    }
    if(foil){
      // Swept basket with an opening for the fingers.
      b(0,-.343,.106,.093,.079,.508,trim,0,0,.173)
      b(0,-.215,-.209,.091,.41,.074,trim,0,0,.778)
      jewel(-.34,.139,.114,.127)
    }else if(short){
      b(0,sign*.122,z+.348,.1,.085,.326,trim,0,0,sign*.304)
    }else{
      for(let i=0;i<(heavy?4:2)+type;i++){
        const p=z+.406+i*.147
        b(0,0,p,thick+.049,width*.53,.047,i%2?dark:trim,0,0,sign*.576)
      }
    }
    if(key==='glacier'){
      for(const d of sides)for(let i=0;i<3;i++){
        b(0,d*(.279+i*.039),.915+i*.178,.108,.116,.358,edge,.831,0,-d*.621)
      }
    }else if(key==='divide'){
      b(0,-.162,1.147,.099,.263,.151,dark,0,0,.273)
      b(0,-.244,1.076,.091,.071,.247,color,1,0,.346)
    }else if(key==='briar'){
      for(let i=0;i<4;i++)b(0,(i%2?.091:-.091),.681+i*.194,.079,.079,.215,color,.68,0,i%2?-.625:.625)
    }else if(key==='named_viola'){
      // A forked ice blade with three strings and tuning pins.
      for(const d of sides){
        b(0,d*.235,1.024,.082,.083,1.125,edge,.61,0,d*.136)
        for(let i=0;i<3;i++){
          const r=.359+i*.113
          b(0,d*r,z+.179-i*.117,.142,.115,.489-i*.081,enamel,0,0,d*.582)
          b(0,d*(r-.111),z+.394-i*.134,.085,.085,.218,color,1,0,d*.582)
          b(0,d*r,z+.074-i*.095,.207,.066,.062,trim)
        }
      }
      for(let i=-1;i<=1;i++)b(0,i*.064,1.056,.211,.026,1.037,i?ivory:color,.81)
    }else if(key==='named_crimson_moon'){
      // Concave cutting edge flares into a hooked red crescent at the tip.
      for(let i=0;i<7;i++){
        const a=(i-3)*.327,y=-.725+.683*Math.cos(a),q=1.827+.702*Math.sin(a)
        const h=.209-.044*Math.abs(i-3)
        b(0,y,q,.227,.148+h,.272,dark,0,0,a)
        b(0,y-.123*Math.cos(a),q-.123*Math.sin(a),.241,h,.267,color,.94,0,a)
      }
      for(let i=0;i<3;i++)b(0,.249+i*.071,.964+i*.261,.18,.257,.12,trim,0,0,.612)
      jewel(0,.931,.291,.268)
    }else if(key==='named_arc_cleave'){
      // Offset lightning conductors with a live zigzag bus.
      for(const d of sides)for(let i=0;i<3;i++){
        const q=z+.344+i*.438
        b(0,d*.289,q,.152,.155,.461,dark,0,0,d*.284)
        b(0,d*.329,q,.104,.116,.407,color,.94,0,d*.349)
        b(0,d*.315,q-.162,.173,.181,.079,trim,0,0,d*.358)
      }
      for(let i=0;i<6;i++)b(0,0,z+.335+.217*i,.267,.069,.302,edge,1,0,i%2?.734:-.734)
    }else if(key==='named_cinder'){
      // One-sided flame teeth with a white-hot inner channel.
      for(let i=0;i<5;i++){
        const q=z+.285+i*.243,y=.216+(i%2)*.059
        b(0,y,q,.14,.164,.367,enamel,0,0,-.619)
        b(0,y+.097,q+.032,.112,.071,.319,color,.94,0,-.625)
        b(0,y+.184,q+.188,.085,.086,.181,trim,.8,0,-.21)
      }
      b(0,-.151,1.095,.101,.072,1.284,ivory,.82)
      jewel(0,.734,.176,.218)
    }else if(key==='named_longsword'){
      // A tower shield set into the guard, flanked by stepped golden wings.
      b(0,0,.574,.239,.439,.413,dark)
      jewel(0,.656,.293,.264)
      for(const d of sides)for(let i=0;i<3;i++){
        const y=.301+i*.141,q=.612-i*.032
        b(0,d*y,q,.158,.147,.49-i*.049,trim,0,0,d*.206)
        b(0,d*y,q+.109,.171,.086,.181-i*.019,edge,1,0,d*.206)
      }
    }else if(key==='named_soul_end'){
      for(const d of sides){
        b(0,d*.172,.753,.113,.093,.622,dark,0,0,d*.052)
        b(0,d*.184,.855,.086,.053,.588,color,1,0,d*.121)
        b(0,d*.132,1.157,.081,.071,.266,edge,.72,0,d*.29)
      }
      jewel(0,.657,.194,.195)
      jewel(0,-.419,.156,.155)
    }
  }else if(kind==='spear'){
    haft(1.608,.895)
    focus=2.09
    band(1.64,.228,.153,trim)
    for(const s of sides){
      b(0,.099*s,1.974,.122,.121,.645,metal,0,0,s*.173)
      b(0,.149*s,1.984,.089,.061,.644,edge,.67,0,s*.174)
      b(0,.149*s,1.571,.087,.081,.294,trim,0,0,-s*(.49+.096*type))
      if(rare)b(0,.257*s,1.701,.085,.083,.257,color,.9,0,-s*.161)
    }
    b(0,0,2.043,.14,.105,.858,enamel)
    band(2.126,.07,.911,color,1)
    b(0,0,2.095,.162,.047,.679,color,1)
    jewel(0,1.672,.196,.248)
    // Two lengths of cloth tied beneath the ferrule.
    for(let i=0;i<2;i++)b(0,-.158-i*.089,1.215+i*.115,.064,.092,.623-i*.17,i?trim:gem,.2,0,-.374-i*.26)
    if(key==='thunder'){
      for(const d of sides){
        b(0,.253*d,1.862,.119,.112,.609,metal,0,0,d*.118)
        b(0,.214*d,2.238,.081,.076,.211,color,1,0,d*.188)
      }
      for(let i=0;i<3;i++)band(.71+i*.158,.219,.081,i===1?trim:enamel)
    }
    if(key==='named_storm_glider')for(const d of sides)for(let i=0;i<3;i++){
      const r=.237+.097*i,q=1.479-.133*i
      b(0,d*r,q,.131,.122,.513-i*.056,enamel,0,0,d*.621)
      b(0,d*(r+.052),q+.052,.113,.052,.529-i*.061,i===1?trim:color,.91,0,d*.621)
    }
  }else if(kind==='axe'){
    haft(1.69,.479,.151)
    focus=1.477
    for(const d of sides){
      if(d>0&&type<2&&!relic){
        b(0,.28,1.51,.185,.394,.204,metal)
        b(0,.506,1.511,.109,.133,.107,edge,.6)
        continue
      }
      b(0,.271*d,1.467,.236,.418,.357,dark)
      b(0,.424*d,1.464,.211,.233,.638,enamel)
      for(let i=-2;i<=2;i++){
        const y=.629-.047*i*i,z=1.457+i*.181
        b(0,d*(y-.094),z,.169,.184,.191,metal,0,0,-d*i*.386)
        b(0,d*y,z,.111,.091,.214,i===0?edge:color,1,0,-d*i*.386)
      }
      b(0,.324*d,1.478,.264,.161,.161,trim,0,0,diamond)
      b(0,.324*d,1.478,.286,.091,.091,color,1,0,diamond)
    }
    jewel(0,1.48,.364,.277)
    band(1.779,.124,.164,trim)
  }else if(kind==='hammer'){
    haft(1.464,.515,.166)
    focus=1.446
    b(0,0,1.446,.506,.972,.665,dark)
    for(const d of sides){
      b(0,.369*d,1.446,.582,.158,.736,trim)
      b(0,.493*d,1.446,.497,.084,.67,color,1)
      b(0,.58*d,1.446,.567,.121,.753,metal)
      for(let i=-1;i<=1;i++)b(.179*i,.65*d,1.446,.141,.086,.638,enamel)
      b(0,0,1.446+.319*d,.537,.589,.091,enamel)
      b(0,0,1.446+.369*d,.313,.402,.031,color,.85)
    }
    jewel(0,1.445,.392,.537)
    if(type%2)band(1.868,.196,.183,trim)
    if(key==='drum')for(const d of sides)for(let i=0;i<3;i++){
      b(.294*d,0,1.254+i*.199,.043,.678,.045,i%2?color:trim,.639,0,i%2?.484:-.484)
    }
  }else if(kind==='scythe'){
    haft(1.916,.789)
    focus=1.803;fy=-.542
    b(0,.172,1.867,.163,.63,.16,trim,0,0,-.478)
    for(let i=0;i<7;i++){
      const angle=(i+.35)*.213,r=1.122,p=.311-i*.037
      const y=-Math.sin(angle)*r,z=.789+Math.cos(angle)*r
      b(0,y,z,.173-.013*i,.267,p,enamel,0,0,angle)
      b(0,y+Math.sin(angle)*p*.386,z-Math.cos(angle)*p*.386,.111,.282,p*.34,i===6?edge:color,1,0,angle)
      if(i<4)b(0,y,z,.188,.044,p*.814,trim,0,0,angle+.535)
    }
    jewel(0,1.921,.276,.251)
    if(key==='nova'){
      for(let i=0;i<3;i++)b(0,.119+i*.087,2.109+i*.129,.09,.115,.296-i*.029,color,.913,0,.663)
      for(let i=0;i<4;i++)band(1.037+i*.162,.234,.063,i%2?trim:enamel)
    }
  }else if(kind==='gauntlet'){
    focus=.409
    band(.026,.443,.52,dark)
    band(-.175,.511,.141,trim)
    band(-.073,.475,.072,color,.91)
    band(.153,.489,.22,enamel)
    for(let i=-1;i<=1;i++){
      b(0,i*.156,.311,.47,.132,.174,metal)
      b(0,i*.156,.418,.363,.104,.101,trim)
      b(0,i*.156,.505-Math.abs(i)*.053,.13,.074,.171,color,1,0,i*.16)
    }
    jewel(0,.118,.235,.51)
    if(key==='drain')for(const s of sides){
      b(0,s*.221,.443,.218,.129,.419,enamel,0,0,s*.108)
      b(0,s*.153,.651,.138,.086,.218,color,.911,0,s*.513)
    }
  }else if(key==='watchlamp'){
    // Tenth lamp. An iron cage, brass roof, pulley handle and nine lit
    // apertures around a tenth floating wick.
    haft(1.22,.44,.128);focus=1.66
    for(const d of sides){
      b(0,0,focus+d*.41,.56,.56,.09,d>0?trim:dark)
      b(0,0,focus+d*.339,.48,.48,.06,trim)
      for(const j of sides)b(d*.207,j*.207,focus,.065,.065,.7,dark)
      for(let i=-1;i<=1;i++)b(.26*d,.122*i,focus,.037,.069,.42,edge,1)
    }
    b(0,0,focus,.36,.36,.55,color,1)
    b(0,0,focus+.51,.38,.38,.13,dark)
    b(0,0,focus+.61,.25,.25,.09,trim)
    b(0,0,focus+.735,.14,.14,.19,ivory,.9,diamond,diamond)
    for(let i=0;i<3;i++)b(0,.23,.6+i*.15,.14,.12,.082,trim)
    jewel(0,.872,.19,.191)
  }else if(kind==='staff'){
    haft(1.26,.736)
    focus=1.718
    band(1.289,.256,.178,trim)
    for(const d of sides){
      for(let i=0;i<5;i++){
        const angle=(i-2.31)*.519
        const y=.391*Math.cos(angle),z=focus+.391*Math.sin(angle)
        b(0,d*y,z,.154,.123,.239,i===2?enamel:trim,0,0,d*angle)
      }
      b(0,.167*d,2.121,.111,.099,.364,color,1,0,d*.333)
      jewel(.394*d,focus,.146,.181)
    }
    b(0,0,focus,.277,.339,.339,color,.786,diamond,diamond)
    b(0,0,focus,.336,.224,.224,edge,.9,0,diamond)
    b(0,0,focus,.361,.112,.112,ivory,1,0,diamond)
    if(key==='coil'){
      for(let i=0;i<10;i++){
        const a=i*.796
        b(.131*Math.sin(a),.131*Math.cos(a),.53+i*.086,.113,.113,.137,i%2?metal:enamel)
      }
      for(const d of sides)b(0,.186*d,1.977,.106,.048,.184,ivory,.621,0,-d*.416)
    }else if(key==='brand'){
      for(const d of sides)for(let i=0;i<3;i++){
        b(0,d*(.379+i*.064),1.54+i*.181,.137,.117,.342,trim,.54,0,-d*.532)
      }
    }else if(key==='furnace'){
      for(const d of sides){
        b(0,.44*d,1.287,.066,.048,.561,trim)
        jewel(.44*d,1.046,.159,.184)
      }
      band(2.207,.147,.166,color,.931)
    }
  }else if(kind==='bow'){
    focus=.043
    b(0,0,0,.137,.496,.16,leather)
    for(const d of sides){
      b(0,d*.261,0,.192,.146,.218,trim)
      b(0,d*.461,-.014,.159,.397,.158,enamel,0,0,-d*.126)
      b(0,d*.771,-.142,.126,.424,.155,metal,0,0,-d*.599)
      b(0,d*.967,-.291,.115,.206,.129,trim,0,0,-d*.58)
      b(0,d*1.108,-.33,.085,.223,.095,color,1,0,d*.15)
      b(0,d*.51,.089,.086,.495,.053,color,1,0,-d*.127)
      b(0,d*.822,-.056,.085,.356,.051,color,1,0,-d*.602)
      jewel(d*.561,-.027,.147,.181)
      pen(strings)(0,d*.549,-.428,.022,1.115,.025,edge,.6,0,d*.178)
      if(key==='rime')for(let i=0;i<3;i++){
        b(0,d*(.748+i*.127),.037-i*.052,.129,.117,.379-i*.032,i%2?edge:color,.83,0,d*.74)
      }
      if(key==='named_night_feather')for(let i=0;i<4;i++){
        const y=d*(.438+i*.174),z=.266-.055*i
        b(0,y,z,.104,.151,.452-i*.042,dark,0,0,d*.463)
        b(0,y,z+.131,.125,.052,.241-i*.029,i%2?trim:color,.91,0,d*.463)
      }
    }
    const a=pen(arrow)
    a(.113,0,.118,.052,.046,1.289,ivory)
    a(.113,0,.794,.095,.15,.197,color,1,0,diamond)
    a(.113,0,.932,.064,.083,.114,edge,.73)
    a(.113,0,-.407,.079,.143,.18,enamel)
  }else if(key==='echoarm'){
    // The wrist rolls the crossbow onto its side. Through-slots expose
    // the three cartridges in both the armoury and the firing pose.
    const blue=0x255071,night=0x16223c,silver=0xd7f1ff,brass=0xc97b35
    focus=.88
    b(0,0,.32,.205,.267,1.58,night)
    b(0,0,-.38,.237,.338,.27,brass)
    b(0,0,.65,.246,.435,.91,blue)
    b(.129,0,.96,.088,.155,.9,silver)
    b(.184,0,.97,.047,.051,.96,color,1)
    b(.176,0,1.422,.123,.163,.187,trim,.55,diamond,diamond)
    for(const d of sides){
      // Swept wing spars and a taut string meeting the ratchet.
      b(0,d*.485,.808,.189,.83,.195,brass,0,0,-d*.355)
      b(0,d*.984,.519,.132,.578,.14,night,0,0,-d*.824)
      b(0,d*1.16,.312,.167,.14,.16,trim,0,0,-d*.824)
      b(0,d*.58,.087,.027,1.24,.027,silver,.62,0,d*.37)
      for(let i=0;i<4;i++){
        const y=.483+.18*i,z=.825-i*.113,tilt=-d*(.45+.13*i)
        b(0,d*y,z,.155,.18,.534-i*.043,i%2?night:blue,0,0,tilt)
        b(0,d*(y+.074),z+.088,.165,.067,.295-i*.024,i===3?color:silver,.68,0,tilt)
      }
      // Concentric gold irises and swept silver brows on both faces.
      const y=d*.313
      b(0,y,.856,.248,.407,.407,night,0,0,diamond)
      b(0,y,.856,.269,.296,.296,brass,0,0,diamond)
      b(0,y,.856,.292,.237,.237,color,1,0,diamond)
      b(0,y,.856,.308,.088,.162,ink)
      b(0,y+d*.041,.901,.322,.054,.054,ivory,1)
      b(0,d*.382,1.069,.194,.581,.072,silver,0,0,d*.47)
      b(0,d*.216,.328,.21,.05,.63,trim)
    }
    for(let i=0;i<3;i++){
      const z=.117+.184*i
      b(0,0,z,.32,.388,.152,ink)
      b(0,0,z,.384,.285,.089,color,1)
      b(0,.14,z,.404,.072,.109,silver)
    }
    // Silver coin in the stock with a stamped square hole.
    for(const angle of [0,diamond])b(0,0,-.362,.263,.331,.331,silver,0,0,angle)
    b(0,0,-.362,.284,.234,.234,steel,0,0,diamond)
    b(0,0,-.362,.295,.134,.134,silver,.54)
    b(0,0,-.362,.306,.087,.087,ink)
  }else if(kind==='crossbow'){
    focus=.971
    b(0,0,.344,.228,.193,1.587,dark)
    b(0,0,-.367,.288,.247,.297,enamel)
    b(0,0,.652,.273,.26,.609,metal)
    b(-.151,0,.61,.071,.113,1.194,trim)
    b(-.197,0,.648,.048,.052,1.348,color,1)
    b(-.201,0,1.318,.115,.128,.235,edge,.68,0,diamond)
    for(const d of sides){
      b(0,d*.33,.859,.166,.617,.168,trim,0,0,-d*.335)
      b(0,d*.714,.605,.136,.439,.138,enamel,0,0,-d*.975)
      b(0,d*.754,.677,.093,.409,.051,color,1,0,-d*.969)
      b(0,d*.829,.434,.15,.142,.138,trim)
      b(0,d*.415,.235,.033,.926,.027,ivory,0,0,d*.441)
      jewel(d*.524,.784,.139,.186)
      if(key==='shroud')for(let i=0;i<3;i++){
        b(0,d*(.318+i*.137),1.069-i*.096,.105,.086,.415,enamel,0,d*.327)
        b(0,d*(.318+i*.137),1.31-i*.096,.072,.073,.121,color,1)
      }
    }
  }
  let preview=blocks
  if(pair){
    preview=[]
    for(const side of sides)for(const block of blocks){
      const v=block.slice()
      v[1]+=side*(kind==='dagger'?.367:key==='forgeclasp'?.556:key==='snapjaw'?.51:.339);v[2]+=side*.116
      preview.push(v)
    }
  }else if(strings.length)preview=blocks.concat(strings,arrow)
  const model={...w,pair,blocks,strings,arrow,preview,focus,fy,edge}
  cache.set(id,model)
  return model
}
export function weaponBlocks(id){
  return weaponModel(id)?.preview||empty
}

// The thrown copy shares the hand model. Bake its two fixed instance
// buffers once, then rotate the entire head about the eclipse.
export function createSunAxeView(scene,s,cube,solid,glow){
  let wheel
  function cast(){
    const root=new T.Group(),pen=new T.Object3D(),tint=new T.Color()
    const item=weaponModel(40)
    for(const lit of [false,true]){
      const parts=item.blocks.filter(q=>!!q[7]===lit)
      const mesh=new T.InstancedMesh(cube,lit?glow:solid,parts.length)
      mesh.name=lit?'日轮 · 冕':'日轮 · 斧'
      mesh.receiveShadow=!lit
      parts.forEach(([x,y,z,w,h,d,c,l,r,p,a],i)=>{
        pen.position.set(x,y,z-item.focus+.19)
        pen.rotation.set(p,a,r);pen.scale.set(w,h,d);pen.updateMatrix()
        mesh.setMatrixAt(i,pen.matrix);mesh.setColorAt(i,tint.setHex(c))
      })
      root.add(mesh)
    }
    scene.add(root)
    return root
  }
  function draw(s,time,dt,alpha=1){
    const v=s.weaponState,q=v?.sunAxe
    if(!q||s.p.weapon!==40||s.floor!==v.floor||s.spar?.wave!==v.cacheWave){
      if(wheel)wheel.visible=false
      return
    }
    wheel??=cast();wheel.visible=true
    const age=s.tick-q.born+alpha
    const x=q.prevX+(q.x-q.prevX)*alpha,z=q.prevZ+(q.z-q.prevZ)*alpha
    const kick=q.recall==null?0:s.tick-q.recall+alpha
    wheel.position.set(x,groundHeight(s.m,x,z)+1.19+.16*Math.sin(age*.23),z)
    wheel.rotation.set(.18*Math.sin(age*.42),q.a+age*.48+kick*.36,1.36,'YXZ')
    wheel.scale.setScalar(kick?.97:.81)
  }
  function release(){
    if(!wheel)return
    wheel.removeFromParent()
    for(const mesh of wheel.children)mesh.dispose()
    wheel=null
  }
  return {draw,release}
}

// Tool-specific moving parts are one metal mesh + one emissive mesh.
// A menu preview never allocates either buffer. The stage owns the shared
// cube and materials. This view owns only the two small instance buffers.
export function createBranchView(scene,s,cube,solid,glow){
 const {sin,cos,atan2,hypot,PI,min,max}=Math,tau=2*PI
 const turn=new T.Euler(),size=new T.Vector3(),tint=new T.Color()
 const local=new T.Matrix4(),frame=new T.Matrix4()
 const mix=(x,y,a)=>x+(y-x)*a
 const gold=0xffcb55,orange=0xf65121,white=0xfff6ce,scarlet=0xff4160
 const sea=0x6effeb,navy=0x116b87,bolt=0x5a90ff,frost=0x87dfff
 let hull,fire,px,pz,py
 function layer(mat,lit){
   const m=new T.InstancedMesh(cube,mat,112)
   m.name=lit?'回响 · 引光':'回响 · 锻件'
   m.frustumCulled=false;m.count=0
   m.castShadow=m.receiveShadow=!lit
   if(!lit)m.customDepthMaterial=boxShadow
   m.setColorAt(0,tint)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(m)
   return m
 }
 function send(m){
   m.visible=m.count>0
   if(!m.visible)return
   for(const attr of [m.instanceMatrix,m.instanceColor]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,m.count*attr.itemSize)
     attr.needsUpdate=true
   }
 }
 function pose(x,y,z,a=0,p=0,r=0){
   frame.makeRotationFromEuler(turn.set(p,a,r,'YXZ'))
   frame.setPosition(x,y,z)
 }
 function box(x,y,z,w,h,d,c,lit=false,p=0,a=0,r=0){
   const m=lit?fire:hull,i=m.count++
   local.makeRotationFromEuler(turn.set(p,a,r,'XYZ'))
   local.scale(size.set(w,h,d));local.setPosition(x,y,z)
   local.premultiply(frame)
   m.setMatrixAt(i,local);m.setColorAt(i,tint.setHex(c))
 }
 function iron(o,age){
   const u=min(1,max(0,age/15)),y=4*u*(1-u)
   const x=mix(o.from.x,o.pad.x,u),z=mix(o.from.z,o.pad.z,u)
   const base=groundHeight(s.m,x,z)
   pose(x,base+.238+(1.33+.255*o.bonus)*y+(o.bounce?0:.85*(1-u)),z,o.a,age*.285)
   box(0,0,0,.493,.226,.433,0x662123)
   box(0,.14,.035,.641,.102,.589,steel)
   box(0,-.141,0,.595,.094,.423,orange,true)
   for(const k of sides){
     box(k*.247,0,0,.068,.226,.374,gold,true)
     box(.041,.146,.416*k,.249,.097,.187,k<0?ink:orange,k>0)
   }
   for(let i=0;i<3;i++)box(0,.204,.169*(i-1),.415,.034,.057,white,true)
   pose(o.pad.x,groundHeight(s.m,o.pad.x,o.pad.z)+.133,o.pad.z,o.a)
   for(let i=0;i<14;i++){
     const a=i*tau/14,d=o.pad.r*(1-u*.56)
     box(d*sin(a),0,d*cos(a),.117,.054,.163,i%2?gold:white,true,0,a)
   }
   for(let i=0;i<12;i++){
     const v=max(0,u-.024*i),k=4*v*(1-v)
     const r=.073*(1-i/16)
     box(sin(i*5)*.262,k*(1.35+.244*o.bonus)+.15+.19*sin(i),2.48*(v-1),r,r,r*1.7,i%3?gold:orange,true,i)
   }
 }
 function flail(o,age,alpha){
   if(!o.head)return
   const x=mix(o.prev.x,o.head.x,alpha),z=mix(o.prev.z,o.head.z,alpha)
   const y=groundHeight(s.m,x,z)+1+.097*sin(age*.36)
   const a=atan2(x-px,z-pz),l=hypot(x-px,z-pz),dy=y-py
   pose(px,py,pz,a,-atan2(dy,l))
   const length=hypot(l,dy),n=max(3,min(16,Math.round(length/.268)))
   for(let i=0;i<n;i++){
     const d=length*(i+.5)/n,h=-.229*sin(PI*(i+.5)/n)
     for(const k of sides){
       box(i%2?.07*k:0,h+(i%2?0:.07*k),d,.052,.052,length/n+.092,steel)
       box(0,h,d+k*(.5*length/n+.027),i%2?.192:.049,i%2?.049:.192,.052,gold,true)
     }
   }
   pose(x,y,z,a,age*.26,age*.16)
   for(const r of [0,diamond]){
     box(0,0,0,.712,.712,.584,0x64253b,false,0,0,r)
     box(0,0,0,.767,.767,.168,scarlet,true,0,0,r)
     box(0,0,0,.586,.586,.699,0x39273d,false,0,0,r)
   }
   for(let i=0;i<8;i++){
     const a=i*diamond,dx=sin(a),dy=cos(a)
     box(.411*dx,.411*dy,0,.142,.259,.174,gold,false,0,0,-a)
     box(.566*dx,.566*dy,0,.084,.145,.081,white,true,0,0,-a)
   }
   box(0,0,0,.211,.211,.897,orange,true,0,0,diamond)
   pose(px,py,pz,a)
   for(let i=0;i<14;i++){
     const b=(i+1)*.062,r=.104-i*.005
     box(-l*sin(b),dy+.232*sin(i*.58),l*cos(b),.206,r,r,i<5?gold:scarlet,true,0,-b)
   }
 }
 function kite(o,age,alpha){
   const x=mix(o.prevX,o.x,alpha),z=mix(o.prevZ,o.z,alpha)
   const y=groundHeight(s.m,x,z)+3.52+.157*sin(age*.18)
   const dx=x-px,dz=z-pz,dy=y-py,r=hypot(dx,dz),l=hypot(r,dy)
   pose(px,py,pz,atan2(dx,dz),-atan2(dy,r))
   box(0,0,l*.5,.026,.026,l,white,true)
   for(let k=1;k<=3;k++)box(0,0,l*k/4,.147,.068,.111,k%2?orange:sea,true,0,0,k)
   pose(x,y,z,.656+sin(age*.082)*.362,-.66,.207*sin(age*.15))
   box(0,0,0,.071,1.577,.134,navy)
   box(0,.064,0,1.97,.077,.11,gold)
   for(const k of sides){
     for(let i=0;i<7;i++){
       const h=1.377-.174*i
       box((.101+.146*i)*k,-.066+.043*i,.025,.156,h,.086,i===0||i===4?navy:white)
       box((.101+.146*i)*k,-.048+.043*i+h*.41,.091,.157,.132,.069,i%3?sea:orange,true)
       box((.101+.146*i)*k,-.08+.043*i-h*.44,.081,.157,.091,.066,navy,true)
     }
     for(let i=0;i<8;i++)box((.269+.052*i+.081*sin(.31*age-i*.38))*k,-.495-i*.133,.029+.12*cos(.19*age-i*.41),.1,.173,.05,i%3?sea:orange,true,.18,.05,k*.363)
   }
   box(0,.089,0,.445,.445,.257,gold,false,0,0,diamond)
   box(0,.089,0,.284,.284,.328,orange,true,0,0,diamond)
   box(0,.089,0,.14,.14,.39,white,true,0,0,diamond)
 }
 function focus(o,age,alpha){
   const a=mix(o.prev,o.a,alpha),d=o.length
   if(!(d>.1))return
   pose(px,py+.15,pz,a)
   const pulse=.074+.115*max(0,1-(age%9)/5)
   box(0,0,d*.5,pulse,pulse,d,0xf4faff,true)
   for(const k of sides){
     for(let i=0;i<16;i++){
       const v=(i+.5)/16,b=v*PI*3+age*.268,r=.11+.17*sin(v*PI)
       box(k*r*sin(b),k*r*cos(b),v*d,.046,.046,d*.069,k<0?frost:bolt,true)
     }
   }
   for(let i=0;i<8;i++){
     const a=i*diamond+age*.117,r=.536-pulse*.5
     box(sin(a)*r,cos(a)*r,min(1.57,d),.326,.109,.162,i%2?bolt:frost,true,0,0,-a)
     box(sin(a)*r,cos(a)*r,min(1.38,d),.301,.134,.123,steel,false,0,0,-a)
     box(sin(a)*pulse*1.6,cos(a)*pulse*1.6,d,.11,.189,.127,frost,true,0,0,-a)
   }
 }
 function draw(s,time,dt,alpha=1){
   const q=s.weaponState?.branch
   const active=q&&q.floor===s.floor&&q.wave===s.spar?.wave&&q.id===s.p.weapon
   const mark=active&&q.stamp?.end>=s.tick&&s.foes.find(e=>e.id===q.stamp.id&&e.hp>0)
   if(!active||!q.iron&&!q.flail&&!q.kite&&!q.beam&&!mark){
     if(hull)hull.visible=fire.visible=false
     return
   }
   hull??=layer(solid,false);fire??=layer(glow,true)
   hull.count=fire.count=0
   px=s.p.x;pz=s.p.z;py=groundHeight(s.m,px,pz)+1.15
   const age=o=>max(0,s.tick-o.born-1+alpha)
   if(q.iron)iron(q.iron,age(q.iron))
   if(q.flail)flail(q.flail,age(q.flail),alpha)
   if(q.kite)kite(q.kite,age(q.kite),alpha)
   if(q.beam)focus(q.beam,age(q.beam),alpha)
   if(mark){
     pose(mark.x,groundHeight(s.m,mark.x,mark.z)+2.49+.078*sin(time*6),mark.z,time*2)
     box(0,0,0,.288,.288,.288,frost,true,diamond,0,diamond)
     for(let i=0;i<4;i++){
       const a=i*PI/2
       box(.32*sin(a),0,.32*cos(a),.071,.238,.082,bolt,true,0,a)
     }
   }
   send(hull);send(fire)
 }
 function release(){
   if(!hull)return
   for(const m of [hull,fire]){m.removeFromParent();m.dispose()}
   hull=fire=null
 }
 return {draw,release}
}
