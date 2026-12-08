export interface SubCategoryDossier {
  title: string;
  era: string;
  summary: string;
  keyElements: string[];
  curatorialNote: string;
}

export interface RealmItem {
  id: string;
  name: string;
  sealChar: string;
  code: string;
  enName: string;
  color: string;
  accentHex: number;
  subs: [string, string, string];
  motto: string;
  overview: string;
  accessionCode: string;
  dynastySpan: string;
  imageUrl?: string;
  subDossiers: Record<string, SubCategoryDossier>;
}

export interface ScrollChapter {
  id: string;
  tag: string;
  shortLabel: string;
  title: string;
  desc: string;
  scrollPct: number;
  worldX: number;
  worldY: number;
  accentColor: string;
}

export interface ArtifactMeta {
  id: number;
  code: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  desc: string;
  dynasty: string;
  material: string;
  realmCode: string;
}

export const SHANSHUI_PANORAMA_URL =
  '/src/assets/images/scroll_shanshui_panorama_1796627007142.jpg';

export const GARDEN_JIANGNAN_URL =
  '/src/assets/images/garden_jiangnan_scenery_1796729203857.jpg';

export const BROCADE_YUNJIN_URL =
  '/src/assets/images/brocade_yunjin_texture_1796729205166.jpg';

export const DANQING_ARTWORK_URL =
  '/src/assets/images/realm_danqing_1796626987878.jpg';

export const REALMS: RealmItem[] = [
  {
    id: '01',
    name: '华服',
    sealChar: '服',
    code: 'huafu',
    enName: 'HUAFU',
    color: '#8C3B4A',
    accentHex: 0x8c3b4a,
    subs: ['汉服形制', '民族服饰', '配饰妆容'],
    motto: '有章服之美谓之华',
    overview:
      '衣冠载礼，经纬成章。从周汉深衣的曲裾交领，到盛唐齐胸襦裙的流光溢彩，再到明代织金妆花的庄重仪度，中国传统服饰以平面剪裁包容身形气韵，将天地五行、礼乐秩序与织绣绝艺熔铸于寸锦尺帛之间。',
    accessionCode: 'HX-01 · 织绣礼服典藏',
    dynastySpan: '西周 — 清代',
    imageUrl: '/src/assets/images/realm_huafu_1796626994538.jpg',
    subDossiers: {
      汉服形制: {
        title: '汉服形制',
        era: '周汉至明代',
        summary: '交领右衽、褒衣博带、上衣下裳与深衣通裁，构建东方人体与衣袂流动的礼仪雕塑感。',
        keyElements: ['曲裾深衣与直裾袍服', '唐代诃子裙与大袖衫', '宋代褙子与百迭裙', '明代马面裙与织金飞鱼服'],
        curatorialNote: '“黄帝尧舜垂衣裳而天下治”，传统平面十字裁剪不破布料完整经纬，行走间衣袂随风而生韵。',
      },
      民族服饰: {
        title: '民族服饰',
        era: '多民族交融谱系',
        summary: '五十六族山川风物化作斑斓衣冠，苗银百褶、藏袍氆氇、壮锦黎锦各映一方水土与族群史诗。',
        keyElements: ['苗族银饰与破线绣百鸟衣', '藏族邦典与氆氇大襟袍', '蒙古族立领长袍与头戴', '彝族漆色托肩与贴布绣'],
        curatorialNote: '针脚即是无字史书，每一段挑花与银铃都铭刻着迁徙路线、山河图腾与节庆记忆。',
      },
      配饰妆容: {
        title: '配饰妆容',
        era: '秦汉至清宫',
        summary: '步摇金钗、点翠凤冠、玉组佩与花钿斜红，以精微金玉珠翠与黛墨胭脂点亮东方容仪。',
        keyElements: ['累丝鎏金点翠凤冠', '汉晋金步摇与双鱼玉佩', '唐代花钿、面靥与桂叶眉', '宋代珍珠贴面与白玉簪'],
        curatorialNote: '步则摇动、行则鸣玉，配饰不仅修饰容颜，更在行止之间节制仪态与声律。',
      },
    },
  },
  {
    id: '02',
    name: '丹青',
    sealChar: '丹',
    code: 'danqing',
    enName: 'DANQING',
    color: '#2F5C6E',
    accentHex: 0x2f5c6e,
    subs: ['石窟与壁画', '国画与书法', '传统雕塑'],
    motto: '气韵生动，骨法用笔',
    overview:
      '丹砂石青，水墨淋漓。自敦煌大漠绵延千年的飞天藻井，到宋元绢本山水里的散点透视与留白意境，再到笔走龙蛇的篆隶楷行草与石窟彩塑，中华视觉艺术始终以“传神写照、澄怀观道”为至高旨归。',
    accessionCode: 'HX-02 · 书画石窟典藏',
    dynastySpan: '北魏 — 近代',
    imageUrl: '/src/assets/images/realm_danqing_1796626987878.jpg',
    subDossiers: {
      石窟与壁画: {
        title: '石窟与壁画',
        era: '十六国至元代',
        summary: '以敦煌莫高窟、麦积山、永乐宫为代表，青金石、孔雀石与朱砂在崖壁上封存丝路文明的辉煌图景。',
        keyElements: ['敦煌莫高窟经变画与飞天', '克孜尔菱格本生故事壁画', '永乐宫《朝元图》沥粉贴金', '唐代墓室仕女与仪仗壁画'],
        curatorialNote: '天然矿物颜料历经千年而不褪色，在昏暗洞窟的微光中折射出跨越时空的庄严慈悲。',
      },
      国画与书法: {
        title: '国画与书法',
        era: '魏晋至清代',
        summary: '以毛笔宣纸为媒，青绿重彩与水墨写意并峙，书画同源，以点画使转直抒胸臆与天地节律。',
        keyElements: ['青绿山水《千里江山图》脉络', '宋元文人水墨与计白当黑', '篆隶楷行草五体法度', '工笔花鸟与没骨设色'],
        curatorialNote: '“外师造化，中得心源”，画卷徐徐展开之时，观者不是旁观风景，而是游目骋怀于画境之中。',
      },
      传统雕塑: {
        title: '传统雕塑',
        era: '秦汉至明清',
        summary: '云冈、龙门石刻的宏阔雄浑，晋祠宋塑与大足石刻的细腻传神，融建筑空间与东方意象于一体。',
        keyElements: ['云冈与龙门卢舍那大佛', '麦积山“东方微笑”泥塑', '晋祠圣母殿宋代侍女彩塑', '汉唐石刻与昭陵六骏'],
        curatorialNote: '不求解剖式的机械写实，而重衣纹线条的韵律流动与神情气韵的内在饱满。',
      },
    },
  },
  {
    id: '03',
    name: '梨园',
    sealChar: '梨',
    code: 'liyuan',
    enName: 'LIYUAN',
    color: '#B83B2A',
    accentHex: 0xb83b2a,
    subs: ['五大剧种', '古典与地方戏', '曲艺与偶戏'],
    motto: '三五步走遍天下，六七人百万雄兵',
    overview:
      '一桌二椅，虚实相生；水袖一扬，山河入戏。中国传统戏曲将诗、乐、舞、武、美术融为高度写意的舞台剧场体系，在锣鼓丝竹与唱念做打之间，演绎悲欢离合与家国忠义。',
    accessionCode: 'HX-03 · 戏曲声腔典藏',
    dynastySpan: '唐宋 — 当代',
    imageUrl: '/src/assets/images/realm_liyuan_1796627002796.jpg',
    subDossiers: {
      五大剧种: {
        title: '五大剧种',
        era: '清代至当代',
        summary: '京剧、越剧、黄梅戏、评剧、豫剧并峙南北，皮黄铿锵、越音清婉，共同撑起中华戏曲的壮阔声景。',
        keyElements: ['京剧生旦净丑与皮黄声腔', '越剧江南水乡才子佳人韵致', '黄梅戏明快清新的采茶曲调', '豫剧与评剧的苍凉高亢与生活气息'],
        curatorialNote: '生旦净丑各有程式，一招一式皆经百年锤炼，于高度凝练的虚拟动作中唤起无穷想象。',
      },
      古典与地方戏: {
        title: '古典与地方戏',
        era: '元明至清代',
        summary: '百戏之祖昆曲水磨清音绕梁，秦腔苍凉激越，粤剧、川剧、藏戏、傩戏各具风骨与古风遗韵。',
        keyElements: ['昆曲水磨腔与《牡丹亭》意境', '川剧变脸吐火与高腔帮腔', '秦腔苦音与西北苍茫气魄', '粤剧南国红豆与古老傩戏'],
        curatorialNote: '每一种方言都孕育了一脉独特的声腔曲线，戏台之下便是活态流淌的乡土文化血脉。',
      },
      曲艺与偶戏: {
        title: '曲艺与偶戏',
        era: '汉唐至当代',
        summary: '苏州评弹琵琶三弦、陕北说书，以及皮影戏、泉州提线木偶，于方寸光影丝线间演化大千世界。',
        keyElements: ['泉州提线木偶与三十六条悬丝', '陕西华县与唐山皮影光影剧场', '苏州评弹吴侬软语与琵琶三弦', '京韵大鼓与相声评书艺术'],
        curatorialNote: '“一口道尽千古事，双手对舞百万兵”，灯光与丝线交织出东方最早的沉浸式影像艺术。',
      },
    },
  },
  {
    id: '04',
    name: '神话',
    sealChar: '神',
    code: 'myth',
    enName: 'MYTH',
    color: '#4B385C',
    accentHex: 0x4b385c,
    subs: ['创世与自然神话', '上古英雄与典籍', '民俗神仙'],
    motto: '山海经纬，万象肇始',
    overview:
      '天开地辟，星宿列张。盘古开天、女娲补天、夸父逐日、精卫填海，以及《山海经》中奇诡瑰丽的昆仑瑶池与四象灵兽，构筑起华夏先民仰观天文、俯察地理的精神原乡与浪漫宇宙观。',
    accessionCode: 'HX-04 · 山海星象典藏',
    dynastySpan: '上古先秦 — 明清',
    imageUrl: '/src/assets/images/realm_myth_1796729201484.jpg',
    subDossiers: {
      创世与自然神话: {
        title: '创世与自然神话',
        era: '先秦两汉口传与文献',
        summary: '盘古化生万物、女娲抟土补天、伏羲画卦与羲和浴日，诠释先民对天地秩序与日月轮转的诗意理解。',
        keyElements: ['盘古开天与化身山川日月', '女娲炼五色石补苍天', '四象青龙白虎朱雀玄武星官', '昆仑悬圃与扶桑若木宇宙树'],
        curatorialNote: '华夏创世神话不尚绝对征服，而强调牺牲化生、顺应自然与修补天地失衡的担当精神。',
      },
      上古英雄与典籍: {
        title: '上古英雄与典籍',
        era: '《山海经》《楚辞》《淮南子》',
        summary: '大禹治水、后羿射日、神农尝百草与仓颉造字，将抗争苦难与创造文明的集体记忆铸成不朽史诗。',
        keyElements: ['《山海经》异兽图谱与山川地理', '大禹疏川导滞与九州划定', '夸父逐日与精卫填海意志象征', '屈原《天问》《九歌》浪漫神系'],
        curatorialNote: '上古英雄几乎皆为治水、播谷、制医药、创文字的文明缔造者，赋予神话深厚的人文底色。',
      },
      民俗神仙: {
        title: '民俗神仙',
        era: '魏晋至明清',
        summary: '八仙过海、妈祖护航、门神灶君与敦煌飞天，神性走进街巷烟火，成为护佑岁时安康的温情象征。',
        keyElements: ['八仙蓬莱渡海与道教神仙谱系', '海神妈祖与东南海洋信仰', '二十八星宿与年画门神灶君', '西王母瑶池与月宫嫦娥玉兔'],
        curatorialNote: '从庄严星官到慈眉善目的灶王门神，民间信仰让神明与凡人共度柴米油盐的每一季流年。',
      },
    },
  },
  {
    id: '05',
    name: '岁时',
    sealChar: '岁',
    code: 'suishi',
    enName: 'SUISHI',
    color: '#C99E4E',
    accentHex: 0xc99e4e,
    subs: ['四大节', '其他节庆', '人生礼仪'],
    motto: '四时有序，灯火人间',
    overview:
      '春祈秋报，寒暑相推。二十四节气标定农耕与自然的精微呼吸，春节、清明、端午、中秋四时大节串联起团圆、追远与祈福，冠婚丧祭则赋予个体生命以庄严的仪式坐标。',
    accessionCode: 'HX-05 · 节令礼俗典藏',
    dynastySpan: '先秦 — 当代',
    imageUrl: '/src/assets/images/realm_suishi_1796729202803.jpg',
    subDossiers: {
      四大节: {
        title: '四大节',
        era: '汉唐定型传承至今',
        summary: '春节守岁、清明踏青祭祖、端午竞渡悬艾、中秋拜月团圆，构成中国人年度情感与时间秩序的四大支点。',
        keyElements: ['春节桃符春联、守岁与社火', '清明寒食禁火、插柳与踏青', '端午龙舟竞渡、挂菖蒲与香囊', '中秋观潮、赏桂与燃灯祭月'],
        curatorialNote: '时间在传统中国并非单向流失的刻度，而是随月圆月缺、花开花落周而复始的人间温情。',
      },
      其他节庆: {
        title: '其他节庆',
        era: '秦汉至明清',
        summary: '上元灯火、上巳曲水流觞、七夕乞巧、重阳登高与冬至消寒，让四季每一月皆有诗意风雅可依。',
        keyElements: ['元宵鳌山灯彩与猜灯谜', '上巳祓禊与兰亭曲水流觞', '七夕穿针乞巧与重阳佩茱萸', '腊八粥与冬至九九消寒图'],
        curatorialNote: '“火树银花合，星桥铁锁开”，无数传世诗词便诞生于这些灯火阑珊的节令之夜。',
      },
      人生礼仪: {
        title: '人生礼仪',
        era: '三礼传承至民俗',
        summary: '抓周开蒙、冠礼笄礼、三书六礼之婚仪与寿诞祭礼，用庄重而含蓄的礼节标记生命成长的每一次蜕变。',
        keyElements: ['婴儿满月、百晬与抓周礼', '男子二十加冠、女子十五及笄', '六礼婚仪、凤冠霞帔与合卺酒', '开笔礼、尊师礼与祝寿礼俗'],
        curatorialNote: '礼仪不是束缚，而是提醒人在每一个重要节点停下脚步，向天地、先祖与挚爱郑重致意。',
      },
    },
  },
  {
    id: '06',
    name: '营造',
    sealChar: '营',
    code: 'yingzao',
    enName: 'YINGZAO',
    color: '#5A656B',
    accentHex: 0x5a656b,
    subs: ['宫殿礼制', '古典园林', '特色民居'],
    motto: '虽由人作，宛自天开',
    overview:
      '土木构宇，法天象地。不用一钉一铆的斗拱榫卯托起凌空飞举的曲线大屋顶；中轴对称的宫殿礼制与曲径通幽的江南园林一刚一柔，各地方民居则顺应山川气候，诠释天人合一的空间哲学。',
    accessionCode: 'HX-06 · 营造法式典藏',
    dynastySpan: '唐宋 — 明清',
    imageUrl: '/src/assets/images/realm_yingzao_1796626987702.jpg',
    subDossiers: {
      宫殿礼制: {
        title: '宫殿礼制',
        era: '汉唐至明清',
        summary: '以紫禁城、天坛与宋代《营造法式》为典范，中轴序列、重檐庑殿与鎏金藻井尽显礼乐秩序与力学奇迹。',
        keyElements: ['宋式《营造法式》材份与斗拱', '紫禁城太和殿重檐庑殿顶', '天坛祈年殿三重檐与天圆地方', '八方藻井与榫卯抗震木构体系'],
        curatorialNote: '斗拱层层出挑如花朵绽放，既分散屋檐千钧重荷，又在地震时以柔克刚，凝结东方结构力学巅峰。',
      },
      古典园林: {
        title: '古典园林',
        era: '宋明至清代',
        summary: '苏州拙政园、网师园与皇家颐和园，以叠山理水、漏窗借景、曲廊步移景异，于咫尺方寸间营建山水意境。',
        keyElements: ['叠石理水与太湖石瘦皱漏透', '冰裂花窗、月洞门与框景借景', '曲桥亭榭与匾额楹联点题', '皇家园林“一池三山”格局'],
        curatorialNote: '园林是立体的山水画与凝固的诗篇，推开一扇花窗，便将四时风月与远处山色收入眼底。',
      },
      特色民居: {
        title: '特色民居',
        era: '地域生态建筑谱系',
        summary: '北京四合院、徽派马头墙、福建土楼、云南一颗印与湘西吊脚楼，因地制宜书写聚族而居的生存智慧。',
        keyElements: ['徽州粉墙黛瓦、马头墙与天井', '福建圆形土楼夯土聚落防御', '北京四合院影壁与垂花门', '川西林盘、窑洞与干栏吊脚楼'],
        curatorialNote: '每一座民居都是当地风土、气候、建材与宗族伦理的精准解，朴素之中见大巧。',
      },
    },
  },
  {
    id: '07',
    name: '珍馐',
    sealChar: '馐',
    code: 'zhenxiu',
    enName: 'ZHENXIU',
    color: '#9E6334',
    accentHex: 0x9e6334,
    subs: ['八大菜系', '地方小吃与面点', '茶酒与药膳'],
    motto: '治大国若烹小鲜',
    overview:
      '五味调和，不时不食。山海江河的丰饶物产，在煎炒烹炸蒸焖煨炖的火候流转中幻化出八大菜系与万千风味；一盏宋代点茶、一壶陈年黄酒、一盅四时药膳，皆是东方生活美学的温润回甘。',
    accessionCode: 'HX-07 · 食礼茶酒典藏',
    dynastySpan: '商周 — 当代',
    imageUrl: '/src/assets/images/realm_zhenxiu_1796729206474.jpg',
    subDossiers: {
      八大菜系: {
        title: '八大菜系',
        era: '宋明清至当代',
        summary: '鲁、川、粤、苏、闽、浙、湘、徽八大风味各擅胜场，讲求色香味形器五美兼备与火候刀工之极。',
        keyElements: ['鲁菜爆扒制汤与淮扬文思刀工', '川菜百菜百味与湘菜香辣腊味', '粤菜生猛清鲜与闽菜佛跳墙煨功', '浙菜清雅秀丽与徽菜重油重色'],
        curatorialNote: '“食不厌精，脍不厌细”，方寸餐盘之间藏着大江南北的地理气候、物候节令与商路变迁。',
      },
      地方小吃与面点: {
        title: '地方小吃与面点',
        era: '汉唐市井至当代',
        summary: '从江南蟹粉小笼、苏式船点，到西北手工拉面、广式早茶点心，烟火市井里的巧思令人流连忘返。',
        keyElements: ['广式一盅两件与虾饺烧卖', '江南汤包、青团与象形酥点', '山西刀削面与兰州牛肉拉面', '长安肉夹馍、泡馍与成都钵钵鸡'],
        curatorialNote: '真正的风味密码往往栖居于清晨街角的蒸汽之中，朴实手艺代代相传而不改其真。',
      },
      茶酒与药膳: {
        title: '茶酒与药膳',
        era: '陆羽《茶经》至宋明清',
        summary: '唐煎、宋点、明清泡茶，曲酿黄酒白酒，配以医食同源的四时药膳，在清雅甘醇间涵养身心。',
        keyElements: ['宋代七汤点茶与茶百戏沫饽', '六大茶类（绿白黄青红黑）工艺', '绍兴黄酒、曲酿白酒与青铜酒礼', '四季药膳与“医食同源”养生智慧'],
        curatorialNote: '一瓯清茗可照见山川灵气，一樽温酒可寄托故人长情，饮食至此便升华为修心之道。',
      },
    },
  },
  {
    id: '08',
    name: '百工',
    sealChar: '工',
    code: 'baigong',
    enName: 'BAIGONG',
    color: '#7C948A',
    accentHex: 0x7c948a,
    subs: ['文房雅玩', '陶瓷冶铸', '织染编结'],
    motto: '天有时，地有气，材有美，工有巧',
    overview:
      '格物致知，器以载道。《考工记》定下造物法则，汝官哥钧定五大名窑烧出雨过天青，商周青铜范铸铭刻礼乐，四大名绣与大漆螺钿于经年累月的打磨中赋予器物以温润生命。',
    accessionCode: 'HX-08 · 考工造物典藏',
    dynastySpan: '新石器 — 明清',
    imageUrl: '/src/assets/images/realm_baigong_1796626998326.jpg',
    subDossiers: {
      文房雅玩: {
        title: '文房雅玩',
        era: '魏晋至明清',
        summary: '湖笔、徽墨、宣纸、端砚文房四宝，辅以竹刻、篆刻、玉雕与明式黄花梨家具，构筑文人案头的精神宇宙。',
        keyElements: ['宣纸百道古法捞制与徽墨松烟', '端溪紫云砚与歙砚雕琢', '明式家具榫卯简素线脚', '金石篆刻、竹木牙角与大漆螺钿'],
        curatorialNote: '文房清供贵在“简、雅、静、润”，器物日日摩挲，遂与主人心性气息相通。',
      },
      陶瓷冶铸: {
        title: '陶瓷冶铸',
        era: '商周至明清官窑',
        summary: '土与火的艺术成就宋代汝窑天青与元明青花，青铜范铸、景泰蓝掐丝珐琅与龙泉宝剑展现古代冶金高峰。',
        keyElements: ['宋代汝窑天青釉与冰裂开片', '景德镇元青花、粉彩与单色釉', '商周青铜礼器范铸与错金银', '景泰蓝掐丝珐琅与花丝镶嵌'],
        curatorialNote: '“雨过天青云破处，这般颜色做将来”，泥土经一千三百度烈火淬炼，竟生出比玉更温润的光泽。',
      },
      织染编结: {
        title: '织染编结',
        era: '汉唐至当代非遗',
        summary: '南京云锦、苏州缂丝、蜀锦宋锦与苏湘粤蜀四大名绣，蓝印花布与草木扎染，以纤丝细缕织就人间锦绣。',
        keyElements: ['通经断纬“一寸缂丝一寸金”', '南京云锦大花楼木织机妆花', '苏绣双面异色与盘金绣法', '草木染、蜡染、竹编与盘扣中国结'],
        curatorialNote: '经纬万缕皆出双手寸心，在机械复制的时代，手工织染的微妙温度愈发珍贵如初。',
      },
    },
  },
];

export const SCROLL_CHAPTERS: ScrollChapter[] = [
  {
    id: 'kunlun',
    tag: '卷首 · 神话',
    shortLabel: '卷首 · 昆仑神话',
    title: '昆仑天际 · 万象肇始',
    desc: '石青与石绿层叠染就昆仑仙山，云海流转之间，创世神祇与上古灵兽隐现于苍茫天际，拉开华夏文明的史诗长卷。',
    scrollPct: 0.41,
    worldX: -24,
    worldY: 1.2,
    accentColor: '#4B385C',
  },
  {
    id: 'citadel',
    tag: '卷中 · 营造 · 岁时 · 梨园',
    shortLabel: '卷中 · 营造梨园岁时',
    title: '飞檐画栋 · 盛世欢歌',
    desc: '宫殿斗拱凌空飞举，园林曲径通幽；城廓之中万家灯火映照四时节庆，勾栏瓦舍里水袖翻飞、丝竹盈耳。',
    scrollPct: 0.48,
    worldX: -8,
    worldY: -0.6,
    accentColor: '#B83B2A',
  },
  {
    id: 'market',
    tag: '卷近 · 华服 · 珍馐',
    shortLabel: '卷近 · 华服珍馐',
    title: '锦绣衣冠 · 人间烟火',
    desc: '长桥流水畔，锦绣华服摇曳生姿；茶肆酒楼间，八方珍馐与清茗佳酿升腾出千年不绝的东方生活美学。',
    scrollPct: 0.54,
    worldX: 9,
    worldY: 1.0,
    accentColor: '#8C3B4A',
  },
  {
    id: 'studio',
    tag: '卷尾 · 丹青 · 百工',
    shortLabel: '卷尾 · 丹青百工',
    title: '格物雅室 · 匠心入微',
    desc: '步入静谧雅室，案头铺展传世丹青，汝窑天青与文房雅玩静默生辉——推近镜头，步入微观造物之境。',
    scrollPct: 0.6,
    worldX: 25,
    worldY: -0.5,
    accentColor: '#2E5A58',
  },
];

export const ARTIFACT_META: ArtifactMeta[] = [
  {
    id: 0,
    code: '01 · 营造',
    tabLabel: '营造 · 宋式斗拱',
    eyebrow: '营造法式 · 榫卯解构',
    title: '宋式木构斗拱',
    desc: '不用一钉一铆，全凭斗、拱、昂、枋层层咬合出挑，将屋顶千钧之重化于无形。滚动滚轮拆解构件，继续下滚即化作八角大殿。',
    dynasty: '北宋 · 李诫《营造法式》',
    material: '金丝楠木 · 榫卯咬合',
    realmCode: 'yingzao',
  },
  {
    id: 1,
    code: '02 · 百工',
    tabLabel: '百工 · 汝窑天青',
    eyebrow: '陶瓷冶铸 · 釉胎分层',
    title: '汝窑天青长颈瓶',
    desc: '“雨过天青云破处”，胎骨细腻如香灰，外覆玛瑙入釉之天青冰裂纹。向下滚动可剥离釉层与内胎，透视宋代官窑造物肌理。',
    dynasty: '北宋 · 汝州清凉寺官窑',
    material: '香灰胎 · 玛瑙天青釉',
    realmCode: 'baigong',
  },
  {
    id: 2,
    code: '03 · 华服',
    tabLabel: '华服 · 鎏金冠饰',
    eyebrow: '配饰妆容 · 鎏金点翠',
    title: '鎏金点翠凤冠',
    desc: '以金丝累作流云冠架，嵌翡翠主珠与点翠羽翼，垂以珍珠步摇。向下滚动拆解礼制配饰的精微层级结构。',
    dynasty: '明代 · 宫廷花丝镶嵌',
    material: '累丝鎏金 · 点翠翡翠东珠',
    realmCode: 'huafu',
  },
];
