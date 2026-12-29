// Quiet light well behind the equipment portrait. All marks use the same
// 200 × 256 pixel grid and are painted from the back of the mine forward.
let cached
export function packStage(){
  if(cached)return cached
  const id='btcPackMine19'
  let defs='',art=''
  function gradient(name,axis,stops){
    const tag=axis.length===3?'radialGradient':'linearGradient'
    const [x,y,z,w]=axis
    const attrs=axis.length===3?`cx="${x}" cy="${y}" r="${z}"`:`x1="${x}" y1="${y}" x2="${z}" y2="${w}"`
    const colors=stops.map(([at,c,a=1])=>`<stop offset="${at}" stop-color="#${c}" stop-opacity="${a}"/>`).join('')
    defs+=`<${tag} id="${id}${name}" gradientUnits="userSpaceOnUse" ${attrs}>${colors}</${tag}>`
    return 'url(#'+id+name+')'
  }
  const path=(ink,d,a=1)=>{
    const fill=ink.startsWith('url')?ink:'#'+ink
    art+=`<path fill="${fill}" opacity="${a}" d="${d}"/>`
  }
  const block=(x,y,w,h)=>`M${x} ${y}h${w}v${h}H${x}Z`
  const field=block(0,0,200,256)
  const well=gradient('Well',[100,107,125],[[0,'489aaa'],[.35,'337e94'],[.71,'234865'],[1,'111524']])
  const ray=gradient('Ray',[0,0,0,146],[[0,'93e7ff',.17],[.58,'6adfff',.08],[1,'68e3e8',0]])
  const haze=gradient('Haze',[99,100,93],[[0,'70e0eb',.46],[.6,'4abbdc',.18],[1,'4484b8',0]])
  const dim=gradient('Depth',[0,147,0,196],[[0,'111524',0],[.5,'111524',.37],[1,'111524']])
  path(well,field)

  // Back wall and high fractured basalt vault.
  path('172b46','M0 0H89V4H82V10H75V32H72V46H70V35H64V23H58V56H54V67H48V88H39V98H0ZM200 0H132V6H141V16H147V37H152V63H156V41H162V66H166V75H169V89H200Z',.57)
  path('214261','M49 34H54V66H49ZM63 20H66V33H63ZM140 0H146V16H140ZM156 14H163V40H156Z',.7)
  path('1b3957','M0 83H18V100H31V123H48V108H55V99H61V92H63V111H69V137H76V151H91V163H118V136H127V130H133V101H138V125H149V97H154V81H160V104H183V88H200V220H0Z',.66)
  path('2d5776','M52 112H55V102H59V125H52ZM141 124H144V113H147V133H141ZM156 86H160V122H156Z',.65)
  path(ray,'M103 0H143L84 146H26ZM153 0H161L109 146H97ZM85 0H94L13 146H0Z')
  path(ray,'M112 0H119L55 146H43ZM126 0H139L79 146H63Z',.66)
  path('70c1de','M93 0H98L61 68H59ZM149 0H151L128 60H127Z',.07)

  // Distant cable tramway, trestles and a single ore skip.
  let ties=''
  for(let x=27;x<179;x+=8)ties+=block(x,116,1,6)
  path('11253d',ties+block(21,117,162,1)+block(20,121,164,3)+block(39,124,3,30)+block(46,124,2,33)+block(153,124,3,37)+block(160,124,3,27),.67)
  path('162b45','M28 124H32L41 134V139ZM47 135L57 124H61L47 140ZM140 124H144L154 135V139ZM161 133L170 124H174L161 139ZM35 114H38V112H41V110H43V113H45V114H48V116H47V119H36V116H35ZM37 119H39V121H37ZM44 119H46V121H44Z',.86)
  path('5896a3',block(25,120,10,1)+block(48,120,18,1)+block(142,120,39,1)+block(35,114,13,1)+block(41,110,2,1),.62)
  path('f5ad58',block(32,116,2,1)+block(53,116,1,1)+block(149,116,1,1)+block(165,116,2,1),.71)
  path(haze,field)

  // Near rock faces. Leave a notch in the right wall for the old headframe.
  path('142942','M0 0H68V7H59V13H53V24H47V47H44V65H40V56H34V82H28V87H32V103H24V130H37V140H52V158H63V181H0ZM200 0H161V10H154V15H162V25H168V49H171V60H174V78H178V111H174V133H159V151H143V177H200Z')
  path('20415f','M45 23H47V46H44V37H41V32H45ZM26 47H33V82H28V64H26ZM25 87H31V103H28V114H25ZM25 130H36V137H31V135H25ZM41 140H52V145H47V154H41ZM162 15H166V21H162ZM169 34H171V51H169ZM174 58H178V76H174ZM174 133H159V146H165V138H174Z')
  path('13243a','M164 116V90H161V86H166V83H172V80H181V116H177V91H169V116ZM166 102H180V105H166Z')
  path('3c6580','M161 86H178V87H161ZM164 91H166V99H164ZM164 104H166V115H164ZM166 83H171V84H166Z')
  path('df9651',block(170,95,2,3)+block(174,95,2,3),.75)
  path('101c30','M0 0H55V10H48V18H36V29H29V37H20V61H17V67H10V108H16V128H23V142H32V155H46V174H57V195H86V256H0ZM200 0H172V7H165V11H173V22H182V39H187V48H191V88H185V105H181V143H171V157H156V171H149V195H120V256H200Z')
  path('1d344b','M28 29H35V31H28ZM14 38H20V53H17V60H14ZM11 107H16V125H13V115H11ZM20 127H23V141H20ZM173 20H181V22H173ZM188 49H191V77H188ZM182 106H186V134H182ZM170 143H182V146H170Z')
  path('0e1527','M0 0H35V8H23V16H11V25H6V42H0ZM200 0H181V8H188V19H194V35H200ZM0 114H9V141H16V152H24V171H0ZM200 105H193V121H189V148H200Z')

  // Hanging service lamps. Group alternating links by colour.
  function lamp(x,y,top){
    const halo=gradient('Lamp'+x,[x,y,20],[[0,'ffb03a',.56],[.36,'f48525',.19],[1,'ec701a',0]])
    let links='',glints=''
    for(let j=top;j<y-6;j+=6){
      links+=block(x-1,j,3,3)
      glints+=block(x-1,j,1,3)+block(x+1,j+1,1,2)
    }
    path('10192a',block(x,top,1,y-top)+links+block(x-5,y-5,11,2)+block(x-4,y-3,9,9)+block(x-2,y+6,5,2))
    path('3b4858',glints,.78)
    path(halo,block(x-20,y-20,40,40))
    path('ad5932',block(x-3,y-3,7,8)+block(x-2,y-6,5,1))
    path('ffa83f',block(x-3,y-2,7,5)+block(x-3,y+6,6,1))
    path('ffdf85',block(x-2,y-2,4,5))
    path('fff3c7',block(x-1,y-2,2,4))
  }
  lamp(18,81,24)
  lamp(181,51,12)

  // Splintered crystal seams in the foreground scree.
  path('152d47','M0 151H12V154H22V163H36V168H47V178H59V187H80V212H0ZM200 142H190V153H180V163H163V173H144V184H131V210H200Z')
  for(const x of [12,185]){
    const light=gradient('Ore'+x,[x,154,26],[[0,'3baac5',.33],[1,'33679b',0]])
    path(light,block(x-26,128,52,52))
  }
  path('29617b','M8 168L4 143L8 138L14 145L15 165L19 151L24 148L26 154L20 169ZM171 174L168 158L172 153L177 159L178 166L183 144L191 138L192 146L184 170L195 158L198 160L192 176Z')
  path('173e60','M8 138L14 145L15 165L11 166ZM24 148L26 154L20 169H17ZM172 153L177 159L178 166L174 171ZM191 138L192 146L184 170H181ZM198 160L192 176H187Z')
  path('5ebad2','M4 143L8 138L9 143L6 145L8 161ZM19 151L24 148L23 152L20 153L17 161ZM168 158L172 153V158L170 160L171 166ZM183 144L191 138L189 145L184 148L180 159ZM194 159L198 157L197 160L191 166Z',.83)
  path('98eaf3','M4 143L8 138L8 140L5 144ZM19 151L24 148L20 152ZM183 144L191 138L187 143L183 146ZM168 158L172 153L170 157Z',.8)
  path('317299','M10 146L13 152V156L11 154ZM18 160L22 156L21 159L17 163ZM180 160L187 153L185 158L179 164Z',.66)
  path('0d192e','M0 163H9V161H15V166H26V174H40V177H50V190H65V201H150V182H165V169H182V163H191V169H200V256H0Z')
  path('23506a','M0 162H15V163H0ZM16 166H26V168H16ZM27 174H40V175H27ZM167 169H182V170H167ZM182 163H191V165H182ZM3 166H8V169H3ZM12 172H18V173H12ZM174 172H179V175H174ZM189 168H194V171H189Z')
  path('101829','M0 175H16V182H26V187H52V195H163V184H175V179H190V174H200V256H0Z')
  path(dim,field)

  let motes=''
  for(const [x,y] of [[32,72],[45,95],[56,64],[65,30],[72,45],[89,19],[107,34],[134,24],[145,53],[158,66],[167,42],[36,135],[53,157],[26,182],[148,150],[166,144],[177,130],[191,79],[6,94]]){
    motes+=block(x,y,1,1)
  }
  path('96eaff',motes,.72)
  path('8bd7f4',block(49,48,2,2)+block(129,36,1,2)+block(151,92,1,2)+block(27,131,2,1),.58)
  cached=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 256" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges"><defs>${defs}</defs>${art}</svg>`
  return cached
}
