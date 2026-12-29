import {bindPhase} from './impact.js'
// The local axes are +Z forward, +Y up. Each rigid part is batched once in
// WebGL and the same cuboids are bevelled in the film exporter.
import {weaponModel} from './weapon-view.js'
import {vestFinish,dressVest} from './vest-view.js'
const ink=0x131a30, iron=0x374056, steel=0x798ba2, brass=0xe39538, gold=0xffda77
const bronze=0x945830, hide=0x66362a, leather=0xa5532e, bone=0xe6d5ac
const sea=0x0e6871, teal=0x13a59d, jade=0x49d6b6, navy=0x143951, ice=0x19ecff
const wine=0x8c1d36, red=0xeb3420, scarlet=0xff6431, ember=0xff3517, fire=0xff9a26
const violet=0x462859, lilac=0x986cc6, coal=0x2a1a31, ash=0x53334f
const sides=[-1,1],diamond=Math.PI/4
const scaleOf={hero:1.04,guard:.92,bow:.91,elite:1.23,boss:1.84}

export function character(tag='hero',style='standard',bareHands=false,vest=0){
  const hero=tag==='hero',boss=tag==='boss',bow=tag==='bow',elite=tag==='elite'
  const suit=hero&&vest&&vestFinish(vest)
  const coat=suit?suit.coat:hero?sea:boss?ash:elite?wine:bow?violet:0x474765
  const helm=suit?suit.dark:hero?navy:boss?coal:elite?0x472536:bow?0x593578:0x302d45
  const trim=suit?suit.trim:hero||boss?gold:elite?brass:bow?lilac:0xb68960
  const rig=[]
  function part(name,...pivot){
    const blocks=[]
    rig.push({name,pivot,blocks})
    return (x,y,z,w,h,d,c,l=0,r=0,p=0,a=0)=>blocks.push([x,y,z,w,h,d,c,l,r,p,a])
  }
  const b=part('body',0,.79,0)
  b(0,.25,0,.73,.83,.49,coat)
  b(0,.07,0,.79,.175,.54,hide)
  b(0,.07,.29,.215,.17,.08,brass)
  b(0,.07,.34,.1,.085,.03,helm)
  b(0,.5,.26,.66,.28,.07,helm)
  b(0,.68,0,.83,.18,.59,suit?suit.cloth:hero?red:bow?lilac:wine)
  if(suit)part('scarf',-.35,1.51,-.398)
  else if(hero){
    // Satchel, bedroll, vials and crossed climbing straps.
    b(0,.36,-.385,.68,.63,.33,hide)
    b(0,.4,-.48,.62,.25,.19,leather)
    b(0,.34,-.61,.125,.13,.09,brass)
    b(0,.63,-.43,.78,.19,.33,0xb96636)
    for(const d of sides){
      b(.22*d,.63,-.43,.092,.212,.35,hide)
      b(.23*d,.295,-.562,.075,.39,.05,bronze)
      b(.21*d,.43,.315,.112,.45,.071,hide,0,-.68*d)
    }
    b(0,.4,.365,.2,.2,.062,brass,0,diamond)
    b(0,.4,.403,.11,.11,.036,ice,1,diamond)
    b(-.296,.066,.29,.17,.25,.13,leather)
    b(.281,.051,.29,.115,.19,.108,ice,1)
    b(.281,.145,.29,.13,.08,.122,brass)
    b(-.05,.599,.334,.54,.155,.125,wine,0,.1)
    b(0,.69,.34,.73,.135,.13,red,0,-.05)
    b(-.29,.72,-.37,.28,.22,.24,scarlet,0,.18)
    const tail=part('scarf',-.26,1.51,-.385)
    tail(-.087,-.032,-.24,.312,.126,.53,red,0,.11,-.14,.305)
    tail(-.173,-.15,-.66,.32,.14,.46,red,0,-.12,-.36,.11)
    tail(-.209,-.222,-.87,.315,.15,.1,scarlet,0,-.12,-.36,.11)
    tail(-.282,-.283,-.992,.177,.13,.21,red,0,-.12,-.36,.11)
    tail(.13,-.181,-.42,.195,.115,.83,wine,0,.15,-.39,-.38)
    tail(.31,-.35,-.777,.188,.105,.248,red,0,.15,-.3,-.39)
  }else{
    b(0,.29,-.29,.758,.892,.15,bow?violet:wine)
    if(bow){
      b(.158,.34,-.444,.364,.64,.25,hide,0,-.27)
      b(.22,.55,-.445,.385,.083,.26,bronze,0,-.27)
      for(let i=0;i<3;i++){
        const y=.92+i*.083
        b(.232+i*.102,y-.14,-.462,.042,.47,.057,bone,0,-.27)
        b(.28+i*.102,y+.02,-.462,.06,.201,.114,red,0,-.27)
      }
    }else if(elite){
      for(const d of sides){
        b(d*.218,.425,-.46,.289,.832,.27,iron)
        b(d*.218,.56,-.46,.298,.144,.29,fire,1)
        b(d*.218,.864,-.46,.194,.164,.203,brass)
      }
    }else if(boss){
      b(0,.04,-.4,1.25,1.17,.19,0x602340)
      for(const d of sides){
        b(d*.56,.055,-.48,.15,1.25,.1,bronze)
        b(d*.387,-.159,-.489,.095,.67,.071,red,0,d*.44)
      }
    }
    const r=boss?.52:.265
    b(0,.397,.34,r,r,.136,boss?brass:trim,0,diamond)
    b(0,.397,.421,r*.77,r*.77,.087,coal,0,diamond)
    b(0,.397,.469,r*.58,r*.58,.04,boss?fire:ember,1,diamond)
    if(boss)b(0,.397,.496,.15,.15,.043,0xffeba4,1,diamond)
  }

  const h=part('head',0,1.5,0)
  h(0,.446,-.023,.899,.76,.761,helm)
  h(0,.404,.383,.813,.548,.121,ink)
  if(hero&&!suit){
    // Stepped hard hat with a wraparound rim and a hooded carbide lamp.
    h(0,.665,0,.973,.271,.918,sea)
    h(0,.815,-.023,.867,.201,.815,teal)
    h(0,.921,-.029,.706,.126,.689,teal)
    h(0,.958,-.03,.155,.138,.787,jade)
    h(0,.604,.054,1.005,.1,1.044,navy)
    h(0,.648,.06,1.049,.076,1.055,teal)
    h(0,.83,-.405,.148,.227,.055,jade)
    h(0,.735,.505,.36,.337,.151,bronze)
    h(0,.749,.586,.309,.29,.113,brass)
    h(0,.754,.65,.209,.202,.054,0xffdb5b,1)
    h(0,.767,.685,.13,.132,.025,0xfffddd,1)
    h(0,.191,.41,.801,.212,.126,wine)
    h(0,.218,.481,.743,.149,.079,red,0,-.07)
    h(-.168,.164,.512,.376,.069,.036,scarlet,0,.08)
    for(const d of sides){
      h(d*.413,.377,.358,.125,.396,.193,sea)
      h(d*.17,.426,.453,.133,.138,.047,0x8ffff6,1)
      h(d*.161,.53,.459,.213,.034,.052,navy,0,.13*d)
      h(d*.47,.339,-.058,.104,.357,.375,navy)
      h(d*.533,.35,-.043,.093,.259,.281,brass)
      h(d*.585,.35,-.043,.04,.14,.143,sea,0,diamond)
      h(d*.44,.831,.125,.04,.066,.166,jade)
      h(d*.23,.382,-.41,.075,.296,.057,sea)
    }
    h(0,.361,-.424,.198,.11,.05,brass)
  }else if(!hero){
    for(const d of sides){
      h(d*.424,.39,.24,.144,.603,.455,helm)
      h(d*.173,.44,.458,boss?.261:.196,.093,.058,boss?fire:ember,1,d*.236)
      h(d*.222,.569,.457,.433,.13,.144,boss?brass:bow?lilac:trim,0,d*.223)
    }
    if(bow){
      // Split hood, half-mask and a swept tail.
      h(0,.728,-.102,.978,.306,.969,violet)
      h(0,.854,-.145,.731,.252,.74,helm)
      h(0,.918,-.394,.502,.262,.503,violet,0,0,-.31)
      h(0,.944,-.663,.287,.185,.294,lilac,0,0,-.35)
      h(0,.714,.411,.153,.153,.126,ember,1,diamond)
      h(0,.181,.436,.675,.231,.116,0x58314d)
      h(0,.217,.486,.585,.092,.079,wine,0,-.139)
      for(const d of sides)h(d*.447,.314,.348,.156,.511,.305,violet,0,d*.12)
    }else{
      h(0,.229,.42,.725,.24,.151,helm)
      h(0,.498,.478,.117,.439,.117,trim)
      for(let n=-2;n<=2;n++)h(n*.124,.222,.51,.06,n%2?.194:.15,.053,n%2?bone:steel)
      h(0,.752,-.01,.967,.229,.911,helm)
      if(elite){
        h(0,.657,0,1.042,.14,.983,red)
        for(let n=0;n<4;n++){
          h(0,1-n*.028,.236-.201*n,.189,.48-.056*n,.173,red,0,0,-.23)
          h(0,1.212-n*.056,.191-.201*n,.19,.078,.176,fire,1,0,0,-.23)
        }
      }else if(boss){
        h(0,.743,.036,1.015,.13,.977,brass)
        h(0,.906,0,.883,.173,.773,ash)
        h(0,.934,.438,.197,.492,.221,gold)
        h(0,1.184,.438,.154,.149,.162,fire,1,diamond)
        h(0,.779,.572,.15,.15,.127,ember,1,diamond)
      }else{
        h(0,.856,-.009,.72,.154,.714,iron)
        h(0,.833,-.007,.113,.23,.913,bronze)
      }
      for(const d of sides){
        h(d*.468,.426,-.025,.155,.322,.334,trim)
        h(d*.55,.426,-.025,.067,.169,.17,iron,0,diamond)
        if(boss){
          // A pair of basalt horns flanking a molten crown.
          h(d*.45,.856,.1,.272,.315,.311,bronze,0,-d*.6)
          h(d*.646,1.039,.064,.274,.451,.28,brass,0,-d*.807)
          h(d*.798,1.263,.055,.228,.358,.223,gold,0,-d*.191)
          h(d*.78,1.503,.036,.152,.251,.158,fire,1,d*.303)
          h(d*.302,1.003,.321,.134,.39,.192,brass,0,-d*.227)
          h(d*.45,.431,.465,.101,.453,.106,brass)
        }else if(!elite){
          h(d*.37,.862,.135,.205,.329,.207,bronze,0,-d*.48)
          h(d*.475,1,.118,.157,.195,.155,bone,0,-d*.568)
        }
      }
    }
  }

  for(const d of sides){
    const leg=part(d<0?'legL':'legR',d*.206,.747,0)
    leg(0,-.27,0,.333,.552,.38,ink)
    leg(0,-.584,.043,.37,.259,.505,hero?hide:helm)
    leg(0,-.683,.052,.382,.115,.557,ink)
    leg(0,-.454,.034,.385,.093,.463,boss?brass:bronze)
    leg(0,-.597,.24,.357,.119,.166,hero?leather:iron)
    leg(0,-.351,.207,.255,.226,.116,suit?suit.plate:hero?navy:helm)
    leg(0,-.35,.266,.134,.074,.048,trim)
    const arm=part(d<0?'armL':'armR',d*(boss?.624:.552),1.367,0)
    arm(0,-.329,0,.296,.713,.352,coat)
    arm(0,-.55,.068,.326,.335,.4,hero?hide:helm)
    arm(0,-.417,.059,.352,.114,.422,suit?suit.plate:hero?brass:trim)
    arm(0,-.649,.185,.29,.148,.209,hero?leather:iron)
    if(!suit){
      arm(0,-.083,0,boss?.67:.416,.341,boss?.78:.51,helm)
      arm(0,.029,0,boss?.711:.451,.124,boss?.804:.543,bow?helm:trim)
      arm(d*.023,.111,-.012,boss?.56:.345,.096,boss?.697:.435,hero?teal:coat)
      arm(0,-.112,boss?.392:.259,.112,.109,.049,trim,0,diamond)
    }
    if(boss){
      arm(d*.116,.206,0,.523,.152,.626,brass)
      for(const q of sides){
        arm(d*.236,.366,q*.164,.187,.402,.187,coal,0,-d*.55)
        arm(d*.338,.526,q*.164,.13,.14,.139,ember,1,-d*.55)
      }
    }
    if(hero&&bareHands)continue
    if(hero&&d===1)sword(arm)
    else if((hero&&d===-1)||(bow&&d===1))crossbow(arm,hero)
    else if(elite)drill(arm,d)
    else if(!bow&&d===1)hammer(arm,boss)
    else if(!bow)shield(arm,boss)
  }
  if(suit)dressVest(rig,vest)
  else if(hero&&style!=='standard'){
    // The helmet and silhouette identify kits even when the name label is hidden.
    const palettes={
      vanguard:[0x414d76,0x7a96b6,0xc8dceb,0x2a304f,0x79272a,0xda4726,0xfc9b29],
      ranger:[0x2b6447,0x62a450,0xb3d874,0x183c3b,0x713643,0xdf8524,0xfcc457],
      partner:[0x483690,0x9557cd,0xe29fff,0x32285a,0x06525b,0x14bdb0,0x70f6db]
    }
    const tones=palettes[style]||palettes.partner
    const source=[sea,teal,jade,navy,wine,red,scarlet]
    for(const {blocks} of rig)for(const block of blocks){
      const i=source.indexOf(block[6])
      if(i!==-1)block[6]=tones[i]
    }
    if(style==='vanguard'){
      for(const d of sides){
        h(d*.296,.863,-.061,.119,.226,.823,iron)
        h(d*.298,.96,-.062,.123,.077,.836,brass)
        h(d*.34,.315,.477,.117,.227,.107,steel)
        const arm=rig.find(p=>p.name===(d===1?'armR':'armL')).blocks
        for(let i=0;i<3;i++){
          arm.push([d*(.047+i*.035),.09-i*.125,0,.53-i*.037,.137,.62-i*.045,i===0?gold:tones[i-1],0,-d*.13,0,0])
        }
        arm.push([d*.31,-.015,0,.065,.148,.148,brass,0,0,diamond,0])
        legPlate(d)
      }
      function legPlate(d){
        const leg=rig.find(p=>p.name===(d===1?'legR':'legL')).blocks
        leg.push([0,-.35,.28,.31,.25,.062,steel,0,0,0,0],[0,-.35,.318,.145,.14,.056,gold,0,diamond,0,0])
      }
    }
    if(style==='ranger'){
      b(.324,.47,-.64,.39,.68,.285,hide,0,-.19)
      b(.372,.753,-.644,.432,.118,.312,brass,0,-.19)
      for(let i=0;i<4;i++){
        const x=.258+i*.095,y=1.09+.092*(i%3)
        b(x,.86,-.646,.046,.63,.065,bone,0,-.18)
        b(x+.036,y,-.646,.08,.203,.132,i%2?tones[2]:gold,0,-.18)
      }
      h(.459,.923,-.188,.13,.392,.081,brass,0,-.26,-.47)
      h(.511,1.093,-.287,.119,.24,.116,tones[2],0,-.26,-.47)
    }
  }
  return {rig,scale:scaleOf[tag]||1}
}

function sword(a){
  a(0,-.58,.207,.127,.139,.911,hide)
  a(0,-.58,-.248,.167,.178,.15,brass)
  a(0,-.58,.463,.177,.191,.223,navy)
  a(0,-.58,.56,.207,.58,.158,brass)
  a(0,-.58,.583,.26,.278,.162,navy,0,diamond)
  a(0,-.58,.671,.173,.177,.066,ice,1,diamond)
  a(0,-.58,1.217,.147,.282,1.141,0xa6e8fd)
  a(0,-.579,1.294,.18,.126,1.266,0x0983ae)
  a(0,-.451,1.217,.133,.056,1.145,ice,1)
  a(0,-.58,1.829,.149,.218,.173,ice,1)
  a(0,-.58,1.98,.101,.109,.147,0xd9ffff,1)
  for(const d of sides){
    a(0,d*.306-.58,.635,.158,.13,.242,gold,0,0,-d*.27)
    a(d*.098,-.58,1.281,.036,.057,1.142,ice,1)
    a(d*.118,-.58,.794,.026,.116,.161,gold)
  }
}

function crossbow(a,player){
  const k=player?.75:1, rail=player?navy:hide, edge=player?brass:lilac, tip=player?ice:ember
  a(0,-.555,.418*k,.193,.191,1.42*k,rail)
  a(0,-.442,.664*k,.123,.098,.957*k,edge)
  a(0,-.384,.742*k,.063,.06,1.104*k,tip,1)
  a(0,-.381,1.264*k,.145,.11,.193*k,tip,1,diamond)
  for(const d of sides){
    a(d*.284*k,-.53,.81*k,.591*k,.135,.146*k,edge,0,0,0,d*.382)
    a(d*.615*k,-.528,.571*k,.371*k,.114,.129*k,rail,0,0,0,d*.852)
    a(d*.733*k,-.529,.443*k,.121*k,.145,.145*k,edge)
    a(d*.37*k,-.519,.286*k,.801*k,.034,.035,player?bone:red,0,0,0,-d*.421)
  }
}

function drill(a,d){
  a(0,-.544,.298,.394,.405,.434,iron)
  a(0,-.542,.532,.458,.462,.135,brass)
  for(let i=0;i<5;i++){
    const k=.385-.067*i
    a(0,-.54,.674+i*.184,k,k,.211,i%2?steel:coal,0,d*i*.43)
    a(0,-.54,.757+i*.184,k+.028,k+.028,.055,i===4?fire:red,1,d*i*.43)
  }
}

function hammer(a,boss){
  const rim=boss?gold:0xb68960
  a(0,-.56,.431,.152,.16,1.69,bronze)
  a(0,-.56,-.348,.226,.213,.196,rim)
  a(0,-.56,1.113,boss?.652:.411,boss?1.29:.816,boss?.698:.47,boss?coal:iron)
  a(0,-.56,boss?1.461:1.355,boss?.542:.334,boss?1.122:.67,.092,bronze)
  a(0,-.56,boss?1.535:1.408,boss?.392:.211,boss?.964:.487,.081,ember,1)
  for(const q of sides){
    a(0,q*(boss?.574:.36)-.56,1.118,boss?.704:.477,.139,boss?.81:.593,rim)
    if(boss){
      a(q*.324,-.56,1.119,.076,.465,.465,brass,0,Math.PI/4)
      a(q*.372,-.56,1.119,.053,.291,.291,fire,1,Math.PI/4)
      a(0,q*.689-.56,1.118,.524,.124,.593,ember,1)
    }
  }
}

function shield(a,boss){
  const k=boss?1.36:1
  a(0,-.49,.302,.57*k,.659*k,.146,bronze)
  a(0,-.49,.387,.484*k,.531*k,.117,boss?ash:iron)
  a(0,-.49,.454,.217*k,.217*k,.124,boss?brass:0xb68960,0,diamond)
  a(0,-.49,.529,.12*k,.12*k,.071,boss?fire:ember,1,diamond)
  for(const d of sides)a(d*.226*k,-.491,.452,.063,.533*k,.08,boss?brass:0xb68960)
}

// Unit clocks count down at 30 Hz. Every pose is sampled solely from the
// current tick, so a seek in the replay produces the same joint transforms.
const tau=Math.PI*2, clamp=n=>Math.max(0,Math.min(1,n))
function ease(n){n=clamp(n);return n*n*(3-2*n)}
const mix=(a,b,n)=>a+(b-a)*n
function blend(v,n,x,y,z){
  v[0]=mix(v[0],x,n);v[1]=mix(v[1],y,n);v[2]=mix(v[2],z,n)
}
const warn={boss:32,bow:22,elite:24,guard:16}
// The keeper's facing stays on its locked bearing. All anticipation and
// follow-through are on the shoulders, torso, hips and back hinges.
function keeperStance(u,j,clock){
  const q=u.warden,m=!u.ward&&q.move
  const {armL,armR,legL,legR,head,body}=j
  const bloom=q.bloom,open=bloom*.5
  let fold=.87-.87*open,tilt=.22-.22*open,spread=.41+.31*bloom
  let roll=Math.sin(clock*1.34)*(.032+.045*open)
  armL[2]-=.19*open;armR[2]+=.19*open
  if(m){
    const t=u.wardenAge??m.age,id=m.id
    const strike=x=>ease((t-x+5)/6.26)
    const w=ease((t+m.wind+1)/14)*ease((m.last+(m.rest||16)-t)/11)
    const pause=q.open?ease((t-m.last)/7):0
    const a=w*(1-pause),first=strike(0)
    let lean=0,twist=0
    if(id==='hook'||id==='double'){
      const v=first-(id==='double'&&!m.parried?strike(17):0)
      twist=.53-1.12*v;lean=.036+.136*v
      blend(armR,a,-.473+.12*v,1.43-2.78*v,.735-.75*v)
      blend(armL,a,-.488-.3*v,-.786-.36*v,-.426)
      roll+=.29*twist*a
    }else if(id==='ram'||id==='sun'){
      lean=.284+.167*first;twist=-.265
      blend(armL,a,-1.037-.216*first,.454,-.237)
      blend(armR,a,.017,1.689,.591)
      fold+=.81*a;tilt-=.393*a
    }else if(id==='pick'||id==='forge'){
      const v=id==='pick'?first:first-strike(6)+strike(11)-strike(17)+strike(22)
      lean=-.145+.468*v;twist=.26-.4*v
      blend(armR,a,-1.92+(id==='pick'?1.57:1.61)*v,.24-.58*v,.28)
      blend(armL,a,id==='pick'?-.882+.45*v:-.38+.497*v,id==='pick'?.29:-.74,-.407)
      tilt-=.27*a
    }else if(id==='leap'||id==='dive'){
      const jump=clamp((t+16)/16),rise=4*jump*(1-jump)
      lean=.31-.448*rise;twist=.185-.35*first
      blend(armR,a,-.31-1.547*rise+.11*first,.71-.88*first,.661)
      blend(armL,a,-.39-.68*rise,-.71-.41*rise,-.477)
      blend(legL,a,.57+.459*rise,-.22,-.317)
      blend(legR,a,-.47-.436*rise,.22,.317)
      j.y+=2.28*rise
      fold+=a*(.94-1.19*rise);roll+=.295*rise
    }else if(id==='pool'){
      lean=-.15+.431*first
      blend(armR,a,-1.422+1.302*first,.754,.463)
      blend(armL,a,-1.538+1.841*first,-.683,-.624)
      tilt+=a*(.73-.926*first);fold-=.24*a
    }else if(id==='rails'){
      lean=.241-.123*first
      blend(armL,a,-.224,.276,-.106);blend(armR,a,-.278,.188,.207)
      tilt=mix(tilt,-.123,a);fold=mix(fold,0,a);spread=mix(spread,.89,a)
    }else if(id==='cross'){
      const v=first-strike(6)+strike(12)
      lean=.155*v;twist=.12-.25*v
      blend(armL,a,-.893, -1.091+1.63*v,-.44)
      blend(armR,a,-.622,1.156-1.71*v,.26)
      fold+=a*(-.47+1.048*v)
    }else{
      // The two lens arms turn in the same direction as the crystal
      // volleys. The pump rocks side to side before the three jets.
      const wheel=id==='wheel'||id==='spiral'
      twist=id==='jets'?.43*Math.cos(Math.PI*clamp(t/16)):0
      lean=-.153+.26*first
      blend(armL,a,-.926+.69*first,-1.35,-.813)
      blend(armR,a,-.837+.86*first,1.359,.826)
      fold-=a*.447;tilt+=a*(.47-.5*first)
      if(wheel)roll+=a*(.216-.405*clamp(t/(m.last||1)))
    }
    if(id!=='leap'&&id!=='dive'){
      blend(legL,a,-.387,-.194,-.235)
      blend(legR,a,.38,.154,.176)
    }
    blend(body,a,lean*.44,twist,.22*twist)
    blend(head,a,-lean*.49,0,-.14*twist)
    j.pitch=mix(j.pitch,lean,a)
    // A spent or parried keeper sags visibly before recovering.
    const sag=w*pause
    blend(head,sag,.431,0,.093)
    blend(armL,sag,.29,-.836,-.187)
    blend(armR,sag,-.21,.841,.18)
    j.pitch=mix(j.pitch,.24,sag)
    tilt-=.36*sag;spread+=.106*a
  }
  j.mantleL=[-.077,-fold,roll-tilt]
  j.mantleR=[-.077,fold,roll+tilt]
  j.mantleScale=spread
}
// The sword and its light trail use the same clock. On contact the blade
// catches briefly before it cuts through. Only the pose pauses, never input.
export function cutPhase(seconds,combo,connected=false,profile){
  if(connected&&profile)return bindPhase(seconds,combo===3,profile)
  const spin=combo===3
  if(!connected)return ease((seconds+.018)/(spin?.24:.145))
  const stop=spin?.224:.5,contact=spin?.042:.037
  if(seconds<contact)return stop*ease((seconds+.017)/(contact+.017))
  return stop+(1-stop)*ease((seconds-contact-(spin?.042:.03))/(spin?.145:.081))
}
// Exact bottom of the cuboid boot sole under the composed XYZ rotations.
function sole(leg,pitch){
  const x=pitch+leg[0],sx=Math.sin(x),cx=Math.cos(x)
  const sy=Math.sin(leg[1]),sz=Math.sin(leg[2]),cz=Math.cos(leg[2])
  const dx=cx*sz+sx*sy*cz,dy=cx*cz-sx*sy*sz,dz=-sx*Math.cos(leg[1])
  return 1-.253*Math.cos(pitch)-.683*dy+.052*dz-.191*Math.abs(dx)-.0575*Math.abs(dy)-.2785*Math.abs(dz)
}
export function pose(u,time,wrist){
  const tag=u.tag||'hero',hero=tag==='hero',boss=tag==='boss',bow=tag==='bow',elite=tag==='elite'
  const step=u.step||0, speed=u.walk?(hero?Math.sqrt(u.pace??1):boss?.56:.7):0
  const clock=time*(boss?2.3:3.46)+(u.id||0)*2.07
  const breath=Math.sin(clock), gaze=Math.sin(.427*clock)
  const stride=Math.sin(step)*speed, recoil=Math.cos(step*2)*speed
  const dir=(u.moveAngle??u.angle??0)-(u.angle??0), side=Math.sin(dir)*stride, fwd=Math.cos(dir)*stride
  const idle=1-speed
  let y=.051+idle*.013*breath+speed*.033-recoil*.034
  let pitch=speed*(hero?.147:.1)+.014*breath*idle, yaw=u.angle||0
  const legL=[.089+.785*fwd,-.088,-.079-.489*side]
  const legR=[-.089-.785*fwd,.088,.079+.489*side]
  const body=[-.027*breath,fwd*.151,-.037*stride]
  const head=[-.084-.087*speed+.029*breath,.145*gaze*idle-.058*fwd,-.034*gaze+.041*stride]
  const armL=[-.195-fwd*.394+.036*breath,hero?-.41:-.246,-.121+.035*breath]
  const armR=[-.269+fwd*.291-.033*breath,hero?.565:bow?.08:elite?.23:.375,.156+.036*breath]
  const scarf=[-.186+.394*speed+.078*Math.sin(clock*2.4)+stride*.147,.258+.116*Math.cos(clock*1.8)-.437*side,.084*Math.cos(clock*2.7)]

  const item=hero&&u.weapon!=null?weaponModel(u.weapon):null
  if(hero){
    if(item){
      // Wrists are expressed relative to the torso's parent. The grip follows
      // the glove, but the blade can turn independently of the shoulder.
      const g=wrist||new Float32Array(8)
      const {kind,key}=item,staff=kind==='staff',bow=kind==='bow',bowgun=kind==='crossbow'
      const spear=kind==='spear',thrust=spear||kind==='rapier'
      const punch=kind==='gauntlet',twin=kind==='dagger',hammer=kind==='hammer'
      const heavy=hammer||kind==='greatsword'||kind==='axe',hook=kind==='scythe'
      const draw=bow||bowgun
      const lift=staff?1.056:bow?.088:bowgun?.1:heavy?.846:spear?.329:punch?.03:hook?.649:.405
      g[0]=-lift+.111*fwd+.041*breath
      g[1]=(draw?.728:thrust?.83:punch?.18:.975)-.096*stride
      g[2]=bow?-.763:bowgun?.883:hook?.361:hammer?.217:.42
      g[3]=punch?.031:twin?-.399:-.091
      g[4]=twin?-1.109:-.372
      g[5]=key==='miner'?1.57:-.692
      g[6]=0;g[7]=1
      if(draw||punch||staff){
        blend(armR,.83,bow?-1.021:draw||punch?-.792:-.312,.009,.162)
        blend(armL,.74,punch?-.93:-.321,-.129,-.101)
      }
      if(u.glide){
        const v=clamp(u.glide*3)
        blend(g,v,-.24,-.115,1.31)
        blend(armR,v,-.69,-.188,-.287)
        blend(armL,v,-.26,-1.23,-.955)
        blend(body,v,.166,.383,-.217)
        scarf[0]+=.4*v
      }
      if(u.parry){
        const v=ease(u.parry*.35)
        blend(g,v,punch?-.582:-.737,punch?-.288:-1.39,.278)
        blend(armR,v,-1.137,-.176,-.334)
        blend(armL,v,-1.146,.312,.314)
        blend(body,v,-.122,.321,.125)
        blend(head,v,-.033,-.104,-.159)
        g[3]=-.655;g[4]=.28
      }
      if(u.shoot){
        const t=clamp(1-u.shoot/12),w=1-ease((t-.392)/.608)
        const recoil=(1-ease((t-.107)/.33))*(.21+.79*ease(t/.098))
        const pull=Math.sin(Math.PI*clamp((t-.235)/.765))
        const off=key==='miner'
        if(off){
          g[3]=-.019-.295*recoil+.312*pull;g[4]=mix(g[4],.265,w)
          blend(armL,w,-.62-.354*recoil+.301*pull,.162,.38)
          blend(armR,w,-.095,1.112,.109)
          blend(g,w,-.263,1.442,.58)
        }else{
          blend(armR,w,-.971-.245*recoil+.32*pull,-.319,draw?-.664:-.426)
          blend(armL,w,bow?-.112-.954*pull:bowgun?-.66+.391*pull:-.56,
            bow?.205:.57,draw?.906-.821*recoil:-.524-.451*recoil)
          blend(g,w,staff?-.056-.598*recoil:-.084-.14*recoil+.127*pull,-.073,bow?-.725:bowgun?1.57:.348)
          if(bow){
            g[6]=1-ease(t/.125)
            g[7]=t<.071?1:ease((t-.42)/.243)
          }
        }
        blend(body,w,-.131*recoil,off?.284:-.352+.17*recoil,.086*recoil)
        blend(head,w,-.052-.09*recoil,0,off?-.128:.112)
        pitch=mix(pitch,.076-.151*recoil,w)
        legL[0]-=.201*w;legR[0]+=.172*w;scarf[0]+=.288*recoil
      }
      if(u.swing&&!u.parry){
        const t=clamp(1-u.swing/10),third=u.combo===3,d=u.combo===2?-1:1
        const spin=third&&!punch&&!thrust&&!twin||hook
        const cut=cutPhase(t/3,spin?3:1,u.connected,u.contact)
        const w=1-ease((t-(spin?.686:heavy?.564:.49))/(spin?.314:heavy?.436:.51))
        const drive=Math.sin(Math.PI*cut),follow=Math.sin(Math.PI*clamp(t*(spin?1.254:1.59)))
        const sweep=d*(1.395-2.937*cut)
        if(spin)yaw-=tau*cut
        if(!spin&&(thrust||punch)){
          const left=punch&&d<0,lunge=ease(cut*1.932)
          blend(left?armL:armR,w,-.128-.971*lunge,left?.227:-.227,(left?1:-1)*(.266+.41*lunge))
          blend(left?armR:armL,w,punch?-.67:-.36,left?.379:-.632,left?.27:-.42)
          blend(g,w,-.262+.13*lunge,left?.407:-.137,punch?.049:.943)
          g[3]=mix(g[3],-.111,w);g[4]=mix(g[4],left?.134:-.435,w)
          blend(body,w,-.048+.291*drive,-.415*d*lunge,-.142*d*follow)
          pitch=mix(pitch,-.108+.226*lunge,w)
        }else if(!spin&&hammer){
          blend(armR,w,-.396-.541*drive,.172,-.191)
          blend(armL,w,-.639+.596*cut,-.89,-.537)
          blend(g,w,-1.413+1.332*ease(cut*1.68),.613-.907*cut,.122)
          blend(body,w,-.225+.411*cut,.286-.633*cut,-.14*follow)
          pitch=mix(pitch,-.198+.336*cut,w)
          y+=.208*drive
        }else{
          const left=twin&&d<0
          blend(armR,w,-.291-(left?.186:.534)*drive,spin?.677:sweep*.38,.195-.331*drive)
          blend(armL,w,twin?-.229-.527*drive:-.181,twin?sweep*.291:-.928,-.211-.244*drive)
          blend(g,w,spin?-.084:-.176+.286*d*(2*cut-1),spin?1.21:sweep,hook?-1.445:1.24*d)
          g[3]=mix(g[3],-.319*d*(2*cut-1),w)
          g[4]=mix(g[4],spin?-1.45: -sweep,w)
          if(left){g[4]=mix(g[4],sweep,w);g[1]=mix(g[1],-sweep,w)}
          blend(body,w,-.062+.151*drive,sweep*(heavy?.5:.35),-.147*d*follow)
          pitch=mix(pitch,-.103+.224*drive+.127*cut,w)
          y+=(spin?.286:heavy?.122:.049)*follow
        }
        blend(head,w,-.021-.153*drive,sweep*.089,-.092*d*follow)
        legL[0]+=d*.314*w;legR[0]-=d*.261*w
        scarf[1]-=d*(spin?.923:.465)*follow
        scarf[0]+=(spin?.46:.24)*drive
      }
      if(u.roll||u.nova){
        blend(g,1,0,1.52,1.543)
        g[3]=0;g[4]=-1.49;g[5]=1.511
      }
      wrist=g
    }else if(u.shoot){
      const t=(12-u.shoot)/12,aim=1-ease((t-.37)/.63)
      const kick=(1-ease((t-.087)/.26))*(.28+.72*ease(t/.087))
      const reload=Math.sin(Math.PI*clamp((t-.27)/.56))
      blend(armL,aim,-.172-.306*kick+.317*reload,.362-.28*reload,.239-.348*reload)
      blend(armR,aim,.011+kick*.076,1.051-.37*reload,.208)
      blend(body,aim,-.128*kick,.254-.189*kick,.045+.071*kick)
      blend(head,aim,-.012-.073*kick,.031,-.121+.068*reload)
      pitch=mix(pitch,.09-.151*kick,aim)
      legL[0]-=.221*aim;legR[0]+=.143*aim
      scarf[0]+=.276*kick
    }
    if(u.drink&&!u.shoot){
      const t=(16-u.drink)/16, sip=ease(t*3.8)*(1-ease((t-.54)*2.3))
      blend(head,sip,-.281,-.13,.072)
      blend(armL,sip,-1.031,-.689,-.316)
      blend(body,sip,-.104,-.21,0)
    }
    if(u.swing&&!item){
      const t=(10-u.swing)/10,third=u.combo===3,direction=u.combo===2?-1:1
      const cut=cutPhase(t/3,u.combo,u.connected,u.contact),w=1-ease((t-(third?.67:.493))/(third?.33:.507))
      const angle=direction*(1.35-2.65*cut)
      const drive=Math.sin(Math.PI*cut), extend=Math.sin(Math.PI*clamp(t*(third?1.26:1.64)))
      if(third)yaw-=tau*cut
      blend(armR,w,third?-.18+.113*cut:-.229+.226*direction*(2*cut-1),third?1.18:angle,.124+drive*.226)
      blend(armL,w,-.061,third?-1.21:-.794-.22*cut,-.306-drive*.232)
      blend(body,w,-.052+.146*drive,angle*.39,-.137*direction*extend)
      blend(head,w,-.014-.175*drive,angle*.093,-.078*direction*extend)
      pitch=mix(pitch,-.095+.24*drive+.133*cut,w)
      y+=third?.286*extend:.051*extend
      legL[0]+=direction*.311*w;legR[0]-=direction*.241*w
      scarf[1]-=direction*(third?.91:.47)*extend
      scarf[0]+=(third?.44:.22)*drive
    }
    if(u.contact&&u.swing&&!u.parry&&!u.roll){
      // Brace on the forward leg. The shoulder compresses against the
      // target, then the scarf and off hand follow on the release.
      const h=u.contact,t=(10-u.swing)/30-h.delay
      const push=ease(1+t/h.delay)*(1-ease((t-h.hold)/.102))
      const brace=ease((t+.005)/.018)*(1-ease((t-h.hold)/.033))
      const release=Math.sin(Math.PI*clamp((t-h.hold)/.109))
      const side=u.combo===2?-1:1,k=(h.heavy?1.2:h.thrust?.89:.73)*h.drive
      pitch+=k*(.107*push-.074*brace+.048*release)
      if(item){
        const spin=item.kind==='scythe'||h.finish&&!h.thrust&&item.kind!=='dagger'&&item.kind!=='gauntlet'
        // Aim the grip across the shoulder offset when the torso turns.
        if(spin)wrist[1]+=.385*push
        else if(item.kind==='hammer')wrist[1]-=.287*push
        else if(!h.thrust&&item.kind!=='gauntlet'&&!item.pair)wrist[1]-=.18*push
      }
      body[0]+=.084*k*brace
      body[1]+=.134*k*side*(brace-release)
      head[0]-=.113*k*brace
      armR[0]+=.138*k*(brace-.52*release)
      armL[2]-=.22*k*side*release
      scarf[0]+=.253*k*release
      legL[0]+=.146*k*side*push
      legR[0]-=.126*k*side*push
      y-=k*(.067*brace+.035*release)
    }
    if(u.nova){
      const t=(16-u.nova)/16,burst=ease((t+.064)*3.37),w=1-ease((t-.461)/.539)
      pitch=mix(pitch,-.183+.38*burst,w)
      y+=.257*Math.sin(Math.PI*clamp(t*1.89))
      blend(head,w,-.162+.288*burst,0,0)
      blend(armL,w,-.99+.976*burst,-.376-1.065*burst,-.515)
      blend(armR,w,-1.156+1.16*burst,.487+.98*burst,.541)
      blend(legL,w,.38,-.14,-.33);blend(legR,w,-.381,.14,.327)
      scarf[0]+=.54*w
    }
    if(u.roll){
      const t=(8.65-u.roll)/8.36,spin=ease(t),tuck=Math.sin(Math.PI*t)
      yaw=u.rollDir??yaw; pitch=tau*spin
      y=.049+.574*tuck*tuck
      blend(armL,1,-.352,-1.46,-.19)
      blend(armR,1,-.126,1.56,.049)
      blend(head,1,.259*tuck,0,0)
      blend(legL,1,-.58*tuck,-.026,-.025)
      blend(legR,1,-.93*tuck,.043,.025)
      scarf[0]=.61*tuck
    }
  }else{
    const barrage=boss&&(u.pattern==='barrage'||u.pattern===1)
    if(!u.warden?.move&&(u.wind||u.strike)){
      const prep=u.wind?ease((1-u.wind/warn[tag])*1.96+.102):1
      const t=(12-(u.strike||12))/12, swing=u.strike?ease(.456+3.7*t):0
      const w=prep*(1-ease((t-.317)/.683))
      const brace=Math.sin(Math.PI*clamp(t*1.648))
      if(bow){
        blend(armR,w,-.189-.34*brace,-.326,-.138)
        blend(armL,w,-.652+.59*swing,.452,-.072)
        blend(head,w,-.129,.054,.108)
        blend(body,w,-.128*brace,-.279,0)
        pitch=mix(pitch,.105-.159*brace,w)
      }else{
        const lift=barrage?1.181:elite?.658:1.213
        const wind=barrage?1.274:.39, follow=barrage?1.459:elite?-.154:-.355
        blend(armR,w,-lift+(lift-(boss?.103:.032))*swing,wind+(follow-wind)*swing,.281+.112*brace)
        blend(armL,w,barrage?-.876+.898*swing:elite?-.556+.526*swing:-.283+.215*swing,barrage?-1.334:elite?-.285+.377*swing:-.425,-.205-.206*brace)
        blend(body,w,-.13+.291*swing,.378-.682*swing,.09-.172*swing)
        blend(head,w,-.113+.188*swing,.104-.171*swing,0)
        pitch=mix(pitch,-.146+(barrage?.141:.323)*swing,w)
        legL[0]-=.205*w;legR[0]+=.117*w
        y+=.116*brace
      }
    }
  }
  let stance
  if(boss&&u.warden?.village){
    stance={y,pitch,body,head,armL,armR,legL,legR}
    keeperStance(u,stance,clock)
    y=stance.y;pitch=stance.pitch
  }
  if(u.flash&&!u.roll){
    const impact=Math.sin(Math.PI*clamp(u.flash/(hero?7:6)))*(boss?.41:1)
    pitch-=.158*impact;body[2]+=.146*impact;head[0]-=.218*impact
    armL[2]-=.232*impact;armR[2]+=.239*impact
    y+=.081*impact
  }
  if(!u.roll)y=Math.max(y,.023-Math.min(sole(legL,pitch),sole(legR,pitch))*(scaleOf[tag]||1))
  const joints={y,pitch,yaw,body,head,armL,armR,legL,legR}
  if(stance){
    joints.mantleL=stance.mantleL;joints.mantleR=stance.mantleR
    joints.mantleScale=stance.mantleScale
  }
  if(item)joints.wrist=wrist
  if(hero)joints.scarf=scarf
  return joints
}
