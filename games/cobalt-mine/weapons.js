// IDs are persistent in the vault and in signed-off server run snapshots.
// Values describe this game's 30 Hz combat, not Minecraft item statistics.
export const kinds={sword:'直剑',greatsword:'重剑',dagger:'双匕',spear:'长矛',axe:'战斧',hammer:'重锤',scythe:'战镰',gauntlet:'拳套',staff:'法杖',bow:'长弓',crossbow:'机弩',rapier:'刺剑'}
export const elements={steel:'钢',fire:'火',ice:'霜',storm:'雷',blood:'血',void:'幽影',wind:'风',venom:'毒',light:'圣光'}
export const starterCount=8,redStart=24
const roster=[
 // key, name, chassis, element, colour, cadence, damage, reach, skill, play
 ['miner','开山一式','sword','steel',0x67e8ff,11,24,2.95,'断岩三连','第三剑回身横扫。右键用手弩抢先攻击，翻滚后接近再斩。'],
 ['bloom','流火双牙','dagger','fire',0xff782a,6,14,2.26,'火舌','双刃引燃，第三击引爆火星。右键穿身突进，在身后留火。'],
 ['pike','冻河','spear','ice',0x82edff,13,36,5.25,'透冰枪','沿枪尖贯穿减速。右键扇形冰锥，衔接普攻能打碎寒冰。'],
 ['hammer','雷井桩锤','hammer','storm',0xffc543,22,60,3.3,'落雷','末击撼地。右键在指向落锤，延迟落雷能打断敌人。'],
 ['gale','逐雀','bow','wind',0x71ffe1,12,26,13,'回风箭','左键持续射出风箭，无需弩矢。右键后跃并射五支离弦箭。'],
 ['coil','黑沼蛇杖','staff','venom',0x9cec68,17,33,12,'蛇巢','毒弹会弹向另一名敌人。右键布下持续腐蚀的毒潭。'],
 ['sickle','送葬钟','scythe','void',0xc89cff,17,41,4,'归魂','镰刃环切，击败敌人吸取能量。右键勾回周围非首领目标。'],
 ['knuckles','晨星铁拳','gauntlet','light',0xffde84,7,18,2.5,'百裂','连打第三拳挣得护盾。右键架势招架，成功后冲击周围。'],
 ['crusher','铸钉器','crossbow','steel',0xffb364,8,18,13,'连发棘轮','主手连射不耗弩矢。每三发打出一根贯穿铆钉，右键发射霰弹。'],
 ['wedge','劈轨斧','axe','fire',0xff9743,16,44,3.45,'断轨','第三斧劈出沿线火浪。右键转身飞斧，击穿成排敌人。'],
 ['brace','堤卫重剑','greatsword','light',0xffdb8a,21,61,3.9,'明镜','第三剑清除近身敌弹。右键格挡还击，成功时得到护盾。'],
 ['briar','青棘','rapier','venom',0xb0ef50,9,22,3.85,'钉刺','剑尖刺出毒素。右键消耗附近敌人的中毒状态，提前结算伤害。'],
 ['rime','雪盲弓','bow','ice',0xc6fbff,16,37,14,'霜裂','连续两箭打碎寒霜。右键向前发射一墙寒霜箭。'],
 ['drain','返潮','gauntlet','blood',0xff6380,8,21,2.4,'逆流','第三拳汲取生命。右键消耗少量生命，以冲击换回能量。'],
 ['brand','炉膛钥匙','staff','fire',0xffb336,19,41,13,'流星雨','火球溅射并燃烧。右键连续召唤三颗陨火封路。'],
 ['thunder','磁脉','spear','storm',0xbaa4ff,14,37,5.35,'列阵','直刺产生雷链。右键架设一根闪电桩，定期攻击靠近它的目标。'],
 ['drum','开天鼓','hammer','wind',0x76edd7,23,64,3.6,'鼓点','重击震退近敌。右键向两边振出三道并行冲击波。'],
 ['dash','折光细剑','rapier','light',0xfff1bc,9,25,4.1,'闪剑','连续直刺。右键化作闪光穿身而过，再向原点回刺。'],
 ['shroud','蛛后','crossbow','venom',0xc5fa5f,13,27,13,'结网','毒矢穿透两名敌人。右键在脚下结网，减速并毒伤追兵。'],
 ['divide','日蚀双钩','dagger','void',0xab80ff,6,16,2.5,'蚀影','背击伤害翻倍。右键瞬移至最近目标背后，亮出致命一击。'],
 ['siphon','血河','axe','blood',0xff6263,17,49,3.6,'血债','斧刃造成流血。右键引爆周围流血伤口，按人数恢复生命。'],
 ['glacier','不融冰','greatsword','ice',0x67eaff,21,64,4.16,'冰葬','冰剑重击冻住小怪。右键碎裂附近冰甲，产生穿透冰屑。'],
 ['nova','星坠镰','scythe','storm',0xd9b3ff,17,44,4.22,'引力井','挥镰聚雷。右键放置引力漩涡，将敌人卷到中心后引雷。'],
 ['furnace','万灯','staff','light',0xffe186,17,38,14,'灯阵','光弹贯通。右键点亮圣坛，站在其中恢复生命、灼烧敌人。'],
 ['named_viola','霜弦·Viola','sword','ice',0x8bf8ff,10,31,3.32,'霜衣','命中叠加缓慢与虚弱，叠满冻结。右键奏出霜环，引爆所有霜衣。'],
 ['named_crimson_moon','嗜血·红月','greatsword','blood',0xff334f,22,73,4.25,'赤宴','最终伤害的 20% 转为生命，每秒上限 16。右键献血换取三次强斩。'],
 ['named_arc_cleave','雷弧·横扫','greatsword','storm',0xffde4d,17,52,3.8,'七连天雷','右键扫过 4.5 米、80° 扇面，再向 4 米内不同目标连跳至多七次，每跳 60% 武器伤害。'],
 ['named_cinder','狱火·余烬','sword','fire',0xff832e,13,37,3.46,'焚城','周围每个燃敌对着火目标增伤 15%。右键吸火，下一击每团增伤 30%，引爆 2.5 米。'],
 ['named_night_feather','穿云·夜羽','bow','void',0xb598ff,15,26,15,'双羽','左键同射紫蓝双矢，贯穿留印并引发四次衰减脉冲。右键对所有羽印追加齐射。'],
 ['named_longsword','镇锋·守望','sword','light',0xfff6cf,14,38,3.5,'镇雷反击','右键招架 0.6 秒，成功降雷削去敌人当前生命的 25%，上限 100。接续反击增强。'],
 ['named_soul_end','魂之终','dagger','void',0xb38aff,6,17,2.55,'魂印背刺','连击叠加魂印，六层后右键吸魂闪到背后。背刺 1.5 倍，重置连击。'],
 ['named_storm_glider','风暴滑行者','spear','wind',0x64ffe7,16,49,5.45,'风暴滑行','按住右键架矛并直行，加速卷起半径 3.4 米的风暴。急转损失速度。'],
 ['watchlamp','夜班·归灯','staff','light',0x69ffca,18,34,14,'交班','主攻灯火能穿透回旋。右键留一盏灯，再按一次返回灯下，沿途灼伤敌人。灯亮六秒，只能在 11 米内沿无障碍直线返回。'],
 ['whalehook','潜鲸锚枪','spear','steel',0x4fd9ff,14,37,5.1,'绞盘','直刺穿敌，第三枪打断小怪。右键钩住前方 11 米内的敌人。小怪被拉近，钩中精英或首领则把你拉过去。'],
 ['fernheart','蕨心长弓','bow','venom',0x8af67d,14,29,14,'催芽','毒箭播种，最多传给两名近敌。右键引爆种子。引爆或宿主死亡时长出医疗芽，最多保留三株，走近每株恢复 7 生命。'],
 ['kilnhorn','角炉重锤','hammer','fire',0xff6534,21,56,3.55,'开炉','每锤命中蓄一格热，右键朝准心喷火。可提前排热。满三格后一秒内排热能喷出 9 米烈焰，错过会卡锤一秒。'],
 ['starshuttle','星弦双梭','staff','void',0xce8fff,17,34,14,'移星','星梭贯穿，最近两次命中各留一颗星，持续 5 秒。星间无遮挡时，右键交换两处敌群并斩击沿途目标。首领只受伤。'],
 ['echoarm','鸮眼留声弩','crossbow','steel',0xffbd3c,10,23,16,'倒放齐射','记住最近三次主攻的位置和朝向。满三发后右键架起弩靶，从最后一处开始依次发射贯穿弹。绕行射击，让三条弹道交叉。换装清空记录。'],
 ['mastbreaker','断桅·炮矛','spear','fire',0xff722e,14,36,5.15,'轰退','突刺命中装一发炮弹，最多两发。右键开炮，贯穿直线上的敌人，在末端爆炸。借后坐力向后跃开。'],
 ['rainneedle','飞针·裁雨','rapier','venom',0x42ffb5,10,23,4,'剪雨','刺中后缝住目标，最多两名近敌各承受本次刺伤的 45%。四秒内右键剪线，将小怪拉向中心。单独缝住一名敌人时剪线伤害更高。'],
 ['daysun','食昼·日轮','axe','light',0xffbe32,17,43,3.5,'归日','第三击掷出日轮，去回各贯穿一次。横移改变回程路线。趁日轮在外按右键加速收回，沿途爆发三轮灼光。'],
 ['snapjaw','错牙·双钳','gauntlet','storm',0xffb147,8,19,2.85,'合闸','击中时钉下一枚磁牙，持续四秒。从另一侧再击会合闸放电。战技穿过近敌反手打击，沿途有墙时改为正面格挡。'],
 ['pearlwake','引潮·贝灯','staff','ice',0x53ecd8,14,23,13,'浮沫','主矢命中后留下珍珠，最多三颗。战技引爆附近的珍珠，站在泡内每颗回 6 生命。未结珠时可在脚下种一颗。'],
 ['shears','分水·鲛剪','dagger','wind',0xbbe8ff,6,15,2.6,'分水','战技在身前剪出一道持续三秒的水墙。穿越它的敌箭原路折返。引敌穿墙，第一次穿越的敌人会受到切割伤害。'],
 ['whalebell','吞钟·鲸歌','hammer','storm',0xffca54,18,51,3.75,'三叠浪','战技敲响巨钟，金环向外扩张、回落、再震出。敌人每轮受到一次冲击。第三波击中前两波都命中的敌人时伤害翻倍。'],
 ['railrivet','骆九·铆钉巨锤','hammer','storm',0xff9945,21,53,3.62,'收铆','每锤命中留一枚铆钉，最多三枚，保留五秒。战技收钉贯穿并震晕沿途小怪，每枚到手加 4 护盾。无钉时战技向前打入一钉。'],
 ['splitwing','阿翎·分叉弩','crossbow','wind',0x65e9ff,12,26,15,'合翎','弩矢飞过 4.5 米后分叉，追击前方两敌。战技标定交点，左右各射三轮贯穿箭。横移改变交叉角度。'],
 ['sporarium','苔婆·孢子瓶','staff','venom',0xc4f351,17,16,12,'开伞','主攻喷出三束毒雾，击中毒敌蓄孢。战技在脚下撑起菌伞，拦截 2 至 5 枚敌箭。拦满或三秒后毒爆，蓄孢越多伞越大。'],
 ['forgeclasp','阿锻·迸星钳','gauntlet','fire',0xffa04e,9,22,2.75,'打铁花','钳住燃烧的小怪能打断蓄力。战技抛出红铁，落地三次。在落点金圈内接力，下一跳伤害和范围提升。'],
 ['slagchain','赤枷·流火锤','hammer','blood',0xfc4f68,19,46,4.05,'赤练回旋','锤头在三米外命中时增伤 35%。战技甩出流星锤绕身三圈，跑动放长链条，停步收紧。锤头击中使敌人流血。'],
 ['swallowkite','归港·纸鸢弓','bow','wind',0x79f6df,12,25,15,'乘风','移动射击时主箭多穿一人。战技放飞纸鸢并射箭，随后四秒内每移动三米，纸鸢补射一支追击箭。'],
 ['rainprism','覆雨·棱光仪','staff','storm',0x81bcff,15,31,14,'聚雷','主矢给目标烙下晶印。战技跟随准星扫出六束贯穿雷光，连续照中同一人伤害递增。晶印让首束从第二档起算。'],
 ['lampshield','青隧·护灯剑','sword','light',0x43ffb4,11,28,3.24,'开路','第三剑击退小怪。战技举盾前冲，沿途拦弹。0.4 秒内挡下攻击或敌弹，恢复 8 生命，下次挥剑射出贯穿光刃。'],
 ['powderpick','金轨·开脉镐','axe','fire',0xffbb35,16,38,3.55,'起爆','挥镐向前埋雷，最多三枚。战技点燃最近一枚，4 米内相邻雷管接力爆炸。每次爆炸时，站在圈外可打出双倍伤害。'],
 ['backtrace','失影·回魂镰','scythe','void',0xe396ff,17,36,3.88,'逆行','跑动挥镰，半秒前的残影也会斩击。走满 2 米后发动战技，沿最近两秒的足迹倒行，斩穿沿途敌人。翻滚可中止。']
]
const skyHunts=['甲板击败裂帆舰长','翡翠空港击败雨巷裁缝','蚀星天文台击败食星冕']
const caches=['潜鲸泵坞','蕨轮水渠','角兽焙炉','星弦织坊']
export const rites=['踏碎三枚冰封','避开血潮，守住灯心','依次引三道雷','等炉火熄灭，连踏三盆','收集三片夜羽','扛过三次落雷','穿越三道魂痕','疾行穿过三座风眼']
export const weapons=roster.map(([key,name,kind,element,color,period,power,reach,skill,desc],id)=>{
 const grade=id>=32?2:id<8?0:id<16?1:id<24?2:3
 const floor=1+Math.floor((id-8)/3),slot=(id-8)%3
 const source=id>=52?['2F · 护送矿车走绿轨救人','2F · 护送矿车走金轨抢矿','1F · 追魂夺回遗失武器'][id-52]+'并撤离':
   id>=48?['3F · 熔枷炉救出阿锻','3F · 熔枷炉双槽铸印','4F · 风帆索道救齐三人后回避风港','4F · 风暴索道取满三印'][id-48]+'并撤离':id>=45?'1F · 截击'+['骆九','阿翎','苔婆'][id-45]+'，拾取行囊并撤离':id>=42?'盐灯沉城 · '+['一趟点亮两灯','一趟点亮五灯','击败吞钟巨鲸'][id-42]+'并撤离':id===41?'1F · 唤醒双兽，击败两只后撤离':skyHunts[id-38]?'坠星号 '+(id-37)+'F · 在'+skyHunts[id-38]+'并撤离':
   id===37?'在营地签追猎令，击败铁鸮后撤离':
   caches[id-33]?'完成「'+caches[id-33]+'」机关挑战并带出':
   id===32?'走完 3F 至 5F 的「第十盏灯」并带着矿灯撤离':
   grade===0?'开拓者武器 · 直接装备':
   grade===3?'5F 赤曜君王秘藏 · '+rites[id-redStart]+'，带回鉴定':
   id===23?'同一局击败两位不同楼层的首领并撤离':
   floor+'F · '+['打开任意宝箱','击败精英矿工并搜本层一箱','开启首领秘藏'][slot]+'后撤离'
 const ranged=['bow','crossbow','staff'].includes(kind)
 const perks=grade===3?{edge:2+id%3,crit:5+id%4,burst:12+(id%3)*4,speed:1,energy:2+id%2,kill:4+id%4}:null
 const traits=perks?['锋芒 +'+perks.edge,'会心 +'+perks.crit+'%','暴伤 +'+perks.burst+'%','间隔 −1 帧','返能 +'+perks.energy,'斩获护盾 +'+perks.kill]:[]
 return {id,key,name,kind,element,color,period,power,reach,skill,desc,source,ranged,grade,perks,traits}
})
export const validWeapon=id=>Number.isInteger(id)&&id>=0&&id<weapons.length
export const plainArms=Array.from({length:starterCount},(_,i)=>i)
export const weaponInput=id=>0x2100000+id
export const isWeaponInput=k=>validWeapon(k-0x2100000)&&Number.isInteger(k)

// A perfect evade primes one follow-up. Choose the weapon at contact.
export const ripostes={
 sword:['破军','斩落近身敌弹，每支化作 6 护盾。'],
 greatsword:['断山','裂地，将一线敌人震晕。'],
 dagger:['影步','闪到敌人背后，留下延迟爆裂的残影。'],
 spear:['贯月','沿枪尖向后贯出三道冰刃。'],
 axe:['追斧','飞斧在敌群间折返，撕开伤口。'],
 hammer:['崩岩','原地连落两锤，震晕来敌。'],
 scythe:['招魂','把周围敌人拉到镰下，按人数回血。'],
 gauntlet:['寸劲','把敌人打退，撞上后排造成连击。'],
 staff:['法阵','击中处留下灼烧敌人、治疗自己的法阵。'],
 bow:['雁返','从落点反向射出一排穿透箭。'],
 crossbow:['围猎','布网缠住追兵，立即重置战技。'],
 rapier:['穿心','引爆目标毒素，刷新翻滚。']
}

export function matchStyle(w){
  if(w.kind==='crossbow')return 1
  if(w.element==='fire')return 2
  if(w.element==='storm')return 4
  if(w.element==='blood')return 5
  if(w.element==='ice')return 3
  if(w.kind==='dagger'||w.kind==='rapier')return 7
  if(w.kind==='staff')return 9
  if(w.kind==='gauntlet'||w.kind==='greatsword')return 6
  if(w.ranged)return 1
  return 0
}
