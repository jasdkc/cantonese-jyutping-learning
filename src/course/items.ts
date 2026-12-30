// 课程数据注册表：所有可点读单元（例字 / 词 / 歌词句）都在这里登记一次，
// 课程、速查表、练习都引用 id。加词 = 在这里加一行 + 跑音频生成脚本。
// 粤拼为香港语言学学会方案（Jyutping）；例字避开多音字，确保预生成
// 香港粤语音频与标注一致。讲解与释义用简体中文，例字用繁体。

export type ItemKind = "syllable" | "word" | "line";

export interface Item {
  id: string;
  hanzi: string;
  /** 粤拼，音节间空格分隔，如 "gwong2 zau1" */
  jp: string;
  /** 普通话释义 */
  gloss: string;
  kind: ItemKind;
  /** 朗读文本，默认与 hanzi 相同 */
  speak?: string;
  /** 整句场景标签（如 寒暄问候、出行问路） */
  scene?: string;
  /** 音源与其它卡不同时在卡片上注明（如真人录音、音段拼接） */
  voiceNote?: string;
  /** 懶音读法条目：只出现在懶音对照卡与搜索里，不进练习题池 */
  lazyOnly?: boolean;
}

const S = (jp: string, hanzi: string, gloss: string): Item => ({
  id: jp,
  hanzi,
  jp,
  gloss,
  kind: "syllable",
});

/** 口语/边缘韵母例字：香港语音读不出其口语读法，音源单独注明 */
const SE = (jp: string, hanzi: string, gloss: string, voiceNote: string): Item => ({
  ...S(jp, hanzi, gloss),
  voiceNote,
});

/** 懶音读法条目（《粵音資料集叢》香港真人原生录音，只作对照听力，不进题池） */
const SL = (jp: string, hanzi: string, gloss: string): Item => ({
  ...S(jp, hanzi, gloss),
  voiceNote: "真人录音",
  lazyOnly: true,
});

const W = (hanzi: string, jp: string, gloss: string): Item => ({
  id: `w-${jp.replaceAll(" ", "-")}`,
  hanzi,
  jp,
  gloss,
  kind: "word",
});

const L = (n: number, hanzi: string, jp: string, gloss: string, scene: string): Item => ({
  id: `line-${n}`,
  hanzi,
  jp,
  gloss,
  kind: "line",
  scene,
});

export const ITEMS: Item[] = [
  // —— 声调最小对立组 si / fu / 入声 sik ——
  S("si1", "詩", "诗"),
  S("si2", "史", "历史的史"),
  S("si3", "試", "尝试的试"),
  S("si4", "時", "时间"),
  S("si5", "市", "城市"),
  S("si6", "是", "是"),
  S("sik1", "色", "颜色"),
  SE("sik3", "錫", "锡（金属，书面读 sik3）", "真人录音"),
  S("sik6", "食", "吃"),
  S("fu1", "夫", "丈夫"),
  S("fu2", "虎", "老虎"),
  S("fu3", "副", "副手"),
  S("fu4", "扶", "扶着"),
  S("fu5", "婦", "妇女"),
  S("fu6", "父", "父亲"),

  // —— 声母例字 ——
  S("baa1", "巴", "巴士的巴"),
  S("paa3", "怕", "害怕"),
  S("maa1", "媽", "妈妈"),
  S("faa1", "花", "花"),
  S("daa2", "打", "打"),
  S("taa1", "他", "他"),
  S("naa5", "那", "那"),
  S("laa1", "啦", "啦（语气词）"),
  S("gaa1", "家", "家"),
  S("kaa1", "卡", "卡片"),
  SE("ngaa4", "牙", "牙齿", "真人录音"),
  S("haa1", "蝦", "虾"),
  S("gwaa1", "瓜", "瓜"),
  S("kwaa1", "誇", "夸奖"),
  S("waa1", "蛙", "青蛙"),
  S("zaa1", "渣", "渣"),
  S("caa1", "叉", "叉子"),
  S("saa1", "沙", "沙子"),
  S("jaa5", "也", "也"),
  S("oi3", "愛", "爱（零声母）"),
  SE("ngo5", "我", "我", "真人录音"),
  SE("ng5", "五", "五（鼻音自成音节）", "真人录音"),
  S("m4", "唔", "不（鼻音自成音节）"),
  S("nei5", "你", "你"),
  S("lei5", "李", "姓氏李；与懶音读法的「你」同音"),
  SL("o5", "我", "我（香港口语懶音读法，标准音 ngo5）"),
  // —— 懶音对照例字 ——
  S("leoi5", "旅", "旅行；与懶音读法的「女」同音"),
  S("naam4", "男", "男"),
  S("laam4", "藍", "蓝色；与懶音读法的「男」同音"),
  SE("ngau4", "牛", "牛", "真人录音"),
  SL("aa4", "牙", "牙（香港口语懶音读法，标准音 ngaa4）"),
  SL("au4", "牛", "牛（香港口语懶音读法，标准音 ngau4）"),
  S("gwok3", "國", "国家"),
  S("gok3", "角", "角落；与懶音读法的「國」同音"),
  S("gai3", "計", "计划（计算）"),
  SL("m5", "五", "五（香港口语懶音读法，标准音 ng5）"),

  // —— 送气 / 不送气对立 ——
  S("bou2", "寶", "宝贝"),
  S("pou2", "普", "普通"),
  S("dai2", "底", "底下"),
  S("tai2", "睇", "看（粤语词）"),

  // —— 韵母例字：i 组 ——
  S("siu1", "消", "消失"),
  S("sim2", "閃", "闪"),
  S("sin1", "先", "先"),
  S("sing1", "星", "星星"),
  S("sip3", "攝", "摄影"),
  S("sit3", "泄", "泄漏"),

  // —— yu 组 ——
  S("syu1", "書", "书"),
  S("syun1", "孫", "孙子"),
  S("syut3", "雪", "雪"),

  // —— u 组 ——
  S("fui1", "灰", "灰色"),
  S("fun1", "歡", "欢喜"),
  S("fung1", "風", "风"),
  S("fut3", "闊", "宽阔"),
  S("fuk1", "福", "福气"),

  // —— e 组 ——
  S("se1", "些", "一些"),
  S("sei3", "四", "四"),
  S("zeng6", "鄭", "郑（姓氏）"),
  S("sek6", "石", "石头"),

  // —— eo 组 ——
  S("seoi2", "水", "水"),
  S("seon3", "信", "信件／相信"),
  S("ceot1", "出", "出去"),

  // —— oe 组 ——
  S("goe3", "鋸", "锯子"),
  S("goeng1", "疆", "边疆"),
  S("goek3", "腳", "脚"),
  S("hoeng1", "香", "香"),

  // —— o 组 ——
  S("gon1", "干", "干（韵母 on 的例字）"),
  S("got3", "葛", "葛（韵母 ot 的例字）"),
  S("se2", "寫", "写"),
  S("ho2", "可", "可以"),
  S("hoi1", "開", "开"),
  S("hou2", "好", "好"),
  S("hon3", "看", "看"),
  S("hong1", "康", "健康"),
  S("hot3", "渴", "口渴"),
  S("hok6", "學", "学习"),

  // —— a 组（短 a）——
  S("gai1", "雞", "鸡"),
  S("zau1", "周", "周"),
  S("sam1", "心", "心"),
  S("san1", "新", "新"),
  S("zang1", "增", "增加"),
  S("zap1", "汁", "果汁"),
  S("zat6", "侄", "侄子"),
  S("sat1", "失", "失去"),
  S("zak1", "則", "则"),

  // —— aa 组（长 aa）——
  S("gaai1", "街", "街道"),
  S("zaau1", "嘲", "嘲笑"),
  S("saam1", "三", "三"),
  S("saan1", "山", "山"),
  S("saang1", "生", "生"),
  S("zaap6", "集", "集合"),
  S("baat3", "八", "八"),
  S("haak3", "客", "客人"),

  // —— 韵尾对比 / 入声 ——
  S("gam1", "金", "金子"),
  S("gan1", "跟", "跟随"),
  S("sap6", "十", "十"),
  S("luk6", "六", "六"),
  S("lung4", "龍", "龙"),
  S("baan1", "班", "班级"),
  S("hak1", "黑", "黑色"),
  S("bak1", "北", "北"),
  S("baak3", "百", "一百"),

  // —— 第 1 课 / 日常词音节 ——
  S("gwong2", "廣", "广"),
  S("dung1", "東", "东"),
  S("caa4", "茶", "茶"),
  S("ze6", "謝", "谢谢的谢"),
  S("maa5", "馬", "马"),
  S("gong2", "港", "港口"),
  S("do1", "多", "多"),
  S("goi1", "該", "应该（唔該的該）"),
  S("faan6", "飯", "饭"),
  S("jam2", "飲", "喝"),
  S("dim2", "點", "点／怎么（點解）"),
  S("gaai2", "解", "解（點解＝为什么）"),
  S("bin1", "邊", "边（邊度＝哪里）"),
  S("dou6", "度", "度（邊度＝哪里）"),
  S("gei2", "幾", "几"),
  S("cin2", "錢", "钱"),
  S("zou2", "早", "早"),
  S("san4", "晨", "早晨"),
  S("baai3", "拜", "拜拜"),
  S("saai3", "晒", "全部（唔該晒＝太谢谢了）"),
  S("mou5", "冇", "没有（粤语词）"),
  S("man6", "問", "问"),
  S("tai4", "題", "问题"),
  S("zi1", "知", "知道"),
  S("leng3", "靚", "漂亮（粤语词）"),
  S("neoi5", "女", "女"),
  S("caan1", "餐", "餐"),
  S("teng1", "廳", "厅"),
  S("dei6", "地", "地"),
  S("tit3", "鐵", "铁"),

  // —— 数字与常用字（练习池扩充 & 记调口诀 394052）——
  S("ling4", "零", "零（数字 0，4 调）"),
  S("jat1", "一", "一"),
  S("ji6", "二", "二"),
  S("cat1", "七", "七"),
  S("gau2", "九", "九"),
  S("jan4", "人", "人"),
  S("daai6", "大", "大"),
  S("sai3", "細", "小（粤语常用）"),
  S("hai6", "係", "是（粤语词）"),
  S("ge3", "嘅", "的（粤语词）"),
  S("tin1", "天", "天"),
  S("jit6", "熱", "热"),
  S("laang5", "冷", "冷"),
  S("gwai3", "貴", "贵"),
  S("ping4", "平", "平安的平"),

  // —— 口语/边缘韵母（官方韵母表内，香港合成语音读不出其口语读法：
  //    deu6/lem2/gep6 用《粵音資料集叢》CC BY 4.0 真人原生录音，
  //    pet6/oet6/a6 由同一真人发音人的音段拼接，卡片注明音源）——
  SE("deu6", "掉", "掉落（口语读法）", "真人录音"),
  SE("lem2", "舔", "舔（口语读法）", "真人录音"),
  SE("gep6", "夾", "夹住（口语读法）", "真人录音"),
  SE("pet6", "坺", "一坨（量词：一坺泥）", "真人音段拼接"),
  SE("oet6", "（打嗝声）", "拟声词：打嗝的声音，无固定汉字", "真人音段拼接"),
  SE("a6", "十", "弱读：四十四里「十」的读法", "真人音段拼接"),

  // —— 日常词 ——
  W("你好", "nei5 hou2", "你好"),
  W("多謝", "do1 ze6", "谢谢（收到东西/帮忙时）"),
  W("唔該", "m4 goi1", "麻烦你／谢谢（请人帮忙时）"),
  W("食飯", "sik6 faan6", "吃饭"),
  W("飲茶", "jam2 caa4", "喝茶／吃早茶"),
  W("廣州", "gwong2 zau1", "广州"),
  W("香港", "hoeng1 gong2", "香港"),
  W("點解", "dim2 gaai2", "为什么"),
  W("邊度", "bin1 dou6", "哪里"),
  W("幾多錢", "gei2 do1 cin2", "多少钱"),
  W("早晨", "zou2 san4", "早上好"),
  W("拜拜", "baai3 baai3", "再见"),
  W("唔該晒", "m4 goi1 saai3", "太谢谢了"),
  W("冇問題", "mou5 man6 tai4", "没问题"),
  W("唔知", "m4 zi1", "不知道"),
  W("好食", "hou2 sik6", "好吃"),
  W("女人", "neoi5 jan4", "女人"),
  W("茶餐廳", "caa4 caan1 teng1", "茶餐厅"),
  W("地鐵", "dei6 tit3", "地铁"),
  W("廣東", "gwong2 dung1", "广东"),

  // —— 常见日常粤语句子（第 7 课整句拼读，繁体粤语 + 普通话释义）——
  L(1, "好耐冇見", "hou2 noi6 mou5 gin3", "好久不见", "寒暄问候"),
  L(2, "你食咗飯未", "nei5 sik6 zo2 faan6 mei6", "你吃过饭了吗", "日常关心"),
  L(3, "今日天氣好好", "gam1 jat6 tin1 hei3 hou2 hou2", "今天天气很好", "闲聊天气"),
  L(4, "我想去飲茶食點心", "ngo5 soeng2 heoi3 jam2 caa4 sik6 dim2 sam1", "我想去喝早茶吃点心", "茶楼饮茶"),
  L(5, "請問地鐵站喺邊度", "cing2 man6 dei6 tit3 zaam6 hai2 bin1 dou6", "请问地铁站在哪里", "出行问路"),
  L(6, "邊間茶餐廳最好食", "bin1 gaan1 caa4 caan1 teng1 zeoi3 hou2 sik6", "哪家茶餐厅最好吃", "找吃的"),
  L(7, "得閒一齊去行街", "dak1 haan4 jat1 cai4 heoi3 haang4 gaai1", "有空一起去逛街", "约朋友"),
  L(8, "多謝晒下次再見", "do1 ze6 saai3 haa6 ci3 zoi3 gin3", "太谢谢了，下次再见", "礼貌道别"),
];

// 同音同拼只登记一次（如 周/州 都是 zau1）；词的逐音节拆解用词本身的
// 汉字配音节音频，不依赖音节条目的例字。
const seen = new Set<string>();
export const ALL_ITEMS: Item[] = ITEMS.filter((it) => {
  if (seen.has(it.id)) return false;
  seen.add(it.id);
  return true;
});

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(
  ALL_ITEMS.map((it) => [it.id, it]),
);

export const SYLLABLES = ALL_ITEMS.filter((i) => i.kind === "syllable" && !i.lazyOnly);
export const WORDS = ALL_ITEMS.filter((i) => i.kind === "word");
export const LINES = ALL_ITEMS.filter((i) => i.kind === "line");

// —— 粤拼拆解 ——

export const INITIALS = [
  "gw", "kw", "ng",
  "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "w", "z", "c", "s", "j",
] as const;

export interface ParsedSyllable {
  initial: string; // "" = 零声母
  final: string;
  tone: number;
  raw: string;
}

export function parseSyllable(raw: string): ParsedSyllable {
  const tone = Number(raw.slice(-1));
  const body = raw.slice(0, -1);
  // 鼻音自成音节：m4 唔 / ng5 五
  if (body === "m" || body === "ng") {
    return { initial: "", final: body, tone, raw };
  }
  for (const ini of INITIALS) {
    if (body.startsWith(ini) && body.length > ini.length) {
      return { initial: ini, final: body.slice(ini.length), tone, raw };
    }
  }
  return { initial: "", final: body, tone, raw };
}

// —— 声母表（19 + 零声母）——

export interface InitialRow {
  initial: string; // "" = 零声母
  label: string;
  exampleId: string;
  tip: string;
  group: string;
}

export const INITIAL_ROWS: InitialRow[] = [
  { initial: "b", label: "b", exampleId: "baa1", group: "唇音", tip: "不送气，近普通话拼音 b。不是英语浊音 b，声带不振动。" },
  { initial: "p", label: "p", exampleId: "paa3", group: "唇音", tip: "送气，近普通话拼音 p。b/p 之别只在送气。" },
  { initial: "m", label: "m", exampleId: "maa1", group: "唇音", tip: "同普通话 m。" },
  { initial: "f", label: "f", exampleId: "faa1", group: "唇音", tip: "同普通话 f。" },
  { initial: "d", label: "d", exampleId: "daa2", group: "舌尖音", tip: "不送气，近普通话拼音 d。" },
  { initial: "t", label: "t", exampleId: "taa1", group: "舌尖音", tip: "送气，近普通话拼音 t。" },
  { initial: "n", label: "n", exampleId: "naa5", group: "舌尖音", tip: "同普通话 n。香港懶音常把 n 读成 l（你 nei5 读成 lei5），教学以 n 为准，对照卡见第 3 课。" },
  { initial: "l", label: "l", exampleId: "laa1", group: "舌尖音", tip: "同普通话 l。" },
  { initial: "g", label: "g", exampleId: "gaa1", group: "舌根音", tip: "不送气，近普通话拼音 g。" },
  { initial: "k", label: "k", exampleId: "kaa1", group: "舌根音", tip: "送气，近普通话拼音 k。" },
  { initial: "ng", label: "ng", exampleId: "ngaa4", group: "舌根音", tip: "普通话没有的声母：先发「嗯」的尾音，再接元音。香港口语懶音常把 ng- 脱落，听得懂即可，标准音要带 ng（对照卡见第 3 课）。" },
  { initial: "h", label: "h", exampleId: "haa1", group: "舌根音", tip: "比普通话 h 更靠后、更轻，近英语 h。" },
  { initial: "gw", label: "gw", exampleId: "gwaa1", group: "圆唇舌根音", tip: "g 的同时圆唇，近普通话「瓜」gua 的开头，但 w 更明显。香港懶音常把 gw 的圆唇丢掉（廣 gwong2 读成 gong2），对照卡见第 3 课。" },
  { initial: "kw", label: "kw", exampleId: "kwaa1", group: "圆唇舌根音", tip: "k 的同时圆唇，送气版 gw。香港懶音常把 kw 的圆唇丢掉（誇 kwaa1 读成 kaa1），对照卡见第 3 课。" },
  { initial: "w", label: "w", exampleId: "waa1", group: "圆唇舌根音", tip: "同英语 w。" },
  { initial: "z", label: "z", exampleId: "zaa1", group: "舌叶音", tip: "不送气，近普通话拼音 z。粤语没有 zh/ch/sh，不要卷舌。" },
  { initial: "c", label: "c", exampleId: "caa1", group: "舌叶音", tip: "送气，近普通话拼音 c。不是英语 k 音。" },
  { initial: "s", label: "s", exampleId: "saa1", group: "舌叶音", tip: "近普通话 s，不要卷舌成 sh。" },
  { initial: "j", label: "j", exampleId: "jaa5", group: "舌叶音", tip: "是英语 yes 的 y 音！不是普通话拼音 j。" },
  { initial: "", label: "零声母", exampleId: "oi3", group: "零声母", tip: "直接以元音开头，粤拼不写任何字母，例字就是右边的愛。" },
];

// —— 韵母表（按韵腹分组，香港语言学学会方案）——
// 官方口径：1993 年原方案 56 个韵母，2018 年新增 a 与 oet，共 58 个；
// 其中 en 只有韵母格、没有例字音节，m/ng 为鼻音自成音节、官方单列。
// 本表列有例字的 57 个韵母 + m/ng，共 59 格，逐格例字可点听。
// en、um、up 没有对应音节例字，不列卡。

export interface FinalRow {
  final: string;
  exampleId?: string;
  note?: string;
}

export interface FinalGroup {
  nucleus: string;
  label: string;
  tip: string;
  finals: FinalRow[];
}

export const FINAL_GROUPS: FinalGroup[] = [
  {
    nucleus: "aa", label: "aa 组（长 a）",
    tip: "aa 是长音，嘴巴张大、拖长。跟短 a 是两个不同的韵母，写错就变字。",
    finals: [
      { final: "aa", exampleId: "saa1" },
      { final: "aai", exampleId: "gaai1" },
      { final: "aau", exampleId: "zaau1" },
      { final: "aam", exampleId: "saam1" },
      { final: "aan", exampleId: "saan1" },
      { final: "aang", exampleId: "saang1" },
      { final: "aap", exampleId: "zaap6" },
      { final: "aat", exampleId: "baat3" },
      { final: "aak", exampleId: "haak3" },
    ],
  },
  {
    nucleus: "a", label: "a 组（短 a）",
    tip: "a 是短促放松的轻音（嘴微张、不拉长，近英语 about 开头的 a）。日常字里的短 a 多带韵尾；单独的 a 是 2018 年新增韵母，只出现在弱读音节，如四十四中间的「十」。下面九个逐个点听。",
    finals: [
      { final: "a", exampleId: "a6" },
      { final: "ai", exampleId: "gai1" },
      { final: "au", exampleId: "zau1" },
      { final: "am", exampleId: "sam1" },
      { final: "an", exampleId: "san1" },
      { final: "ang", exampleId: "zang1" },
      { final: "ap", exampleId: "zap1" },
      { final: "at", exampleId: "zat6" },
      { final: "ak", exampleId: "zak1" },
    ],
  },
  {
    nucleus: "i", label: "i 组",
    tip: "i 近普通话「衣」。但 ing/ik 里的 i 读得短而松，近英语 sit 的 i。",
    finals: [
      { final: "i", exampleId: "si1" },
      { final: "iu", exampleId: "siu1" },
      { final: "im", exampleId: "sim2" },
      { final: "in", exampleId: "sin1" },
      { final: "ing", exampleId: "sing1" },
      { final: "ip", exampleId: "sip3" },
      { final: "it", exampleId: "sit3" },
      { final: "ik", exampleId: "sik1" },
    ],
  },
  {
    nucleus: "yu", label: "yu 组",
    tip: "yu 就是普通话拼音 ü（鱼）。写 yu 不写 ü，也不要读成英语 you。",
    finals: [
      { final: "yu", exampleId: "syu1" },
      { final: "yun", exampleId: "syun1" },
      { final: "yut", exampleId: "syut3" },
    ],
  },
  {
    nucleus: "u", label: "u 组",
    tip: "u 近普通话「乌」。ung/uk 里的 u 读得短而松，近英语 book 的 oo。",
    finals: [
      { final: "u", exampleId: "fu1" },
      { final: "ui", exampleId: "fui1" },
      { final: "un", exampleId: "fun1" },
      { final: "ung", exampleId: "fung1" },
      { final: "ut", exampleId: "fut3" },
      { final: "uk", exampleId: "fuk1" },
    ],
  },
  {
    nucleus: "e", label: "e 组",
    tip: "e 近英语 bed 的 e，嘴张得比普通话「欸」大。ei 里的 e 则收窄些。eu、em、ep、et 是口语韵母（掉、舔、夾、坺），读书音里是另一个读法；掉、舔、夾用《粵音資料集叢》香港真人录音，坺由同一真人发音人音段拼接，卡片上注明。官方表里 en 只有格、没有例字音节，本表不列。",
    finals: [
      { final: "e", exampleId: "se1" },
      { final: "ei", exampleId: "sei3" },
      { final: "eu", exampleId: "deu6" },
      { final: "em", exampleId: "lem2" },
      { final: "eng", exampleId: "zeng6" },
      { final: "ep", exampleId: "gep6" },
      { final: "et", exampleId: "pet6" },
      { final: "ek", exampleId: "sek6" },
    ],
  },
  {
    nucleus: "oe", label: "oe 组",
    tip: "oe 是圆唇的 e：先发 e 的音、舌头不动，把嘴唇慢慢撅圆像吹口哨。普通话和英语都没有，要单独练。oet 是 2018 年新增韵母，只见于打嗝等拟声词，音频由同一真人发音人的音段拼接，卡片上注明。",
    finals: [
      { final: "oe", exampleId: "goe3" },
      { final: "oeng", exampleId: "goeng1" },
      { final: "oet", exampleId: "oet6" },
      { final: "oek", exampleId: "goek3" },
    ],
  },
  {
    nucleus: "eo", label: "eo 组",
    tip: "eo 是短促的圆唇中元音（嘴唇微撅），只出现在 eoi/eon/eot 里。eoi 近「需」的粤语读法，嘴唇先圆再迅速滑向 i。",
    finals: [
      { final: "eoi", exampleId: "seoi2" },
      { final: "eon", exampleId: "seon3" },
      { final: "eot", exampleId: "ceot1" },
    ],
  },
  {
    nucleus: "o", label: "o 组",
    tip: "o 近普通话「哦」，嘴更圆。ou 里的 o 收窄，近英语 go 的元音。",
    finals: [
      { final: "o", exampleId: "ho2" },
      { final: "oi", exampleId: "hoi1" },
      { final: "ou", exampleId: "hou2" },
      { final: "on", exampleId: "gon1" },
      { final: "ong", exampleId: "gong2" },
      { final: "ot", exampleId: "got3" },
      { final: "ok", exampleId: "gok3" },
    ],
  },
  {
    nucleus: "m/ng", label: "鼻音自成音节",
    tip: "m 和 ng 可以自己构成一个音节，没有元音。唔 m4、五 ng5 就这样读。",
    finals: [
      { final: "m", exampleId: "m4" },
      { final: "ng", exampleId: "ng5" },
    ],
  },
];

// —— 声调表 ——

export interface ToneRow {
  tone: number;
  name: string;
  contour: string;
  /** 音高曲线点（0-5 度），画图用 */
  points: [number, number][];
  exampleId: string;
  tip: string;
}

export const TONES: ToneRow[] = [
  { tone: 1, name: "阴平", contour: "高平 55", points: [[0, 5], [1, 5]], exampleId: "si1", tip: "最高、最平，像普通话一声但更高更稳。" },
  { tone: 2, name: "阴上", contour: "高升 35", points: [[0, 3], [1, 5]], exampleId: "si2", tip: "从中音升到高音，像普通话二声但起点更高。" },
  { tone: 3, name: "阴去", contour: "中平 33", points: [[0, 3], [1, 3]], exampleId: "si3", tip: "中音平调，普通话没有完全对应的调。" },
  { tone: 4, name: "阳平", contour: "低降 21", points: [[0, 2], [1, 1]], exampleId: "si4", tip: "低音再往下沉，像叹气收尾。" },
  { tone: 5, name: "阳上", contour: "低升 23", points: [[0, 2], [1, 3]], exampleId: "si5", tip: "从低音缓缓升到中音，升幅比 2 调小。" },
  { tone: 6, name: "阳去", contour: "低平 22", points: [[0, 2], [1, 2]], exampleId: "si6", tip: "低音平调，比 3 调低一截。" },
];

// —— 香港懶音对照（标准音 vs 懶音 A/B）——
// 教学与粤拼以标准音为准；懶音是香港口语的听力变体，只需听懂。
// 每对两边读音必须同声线且实测可区分：n/l 与 gw/kw 组采用同音字录音
// （李/旅/藍/講/角/卡），ng- 脱落与自成音节 ng→m 四组（ngo5/o5、ngaa4/aa4、
// ngau4/au4、ng5/m5）双侧均采用《粵音資料集叢》同一真人发音人 kt 原生录音，
// 零剪声母/变调派生痕迹。

export interface LazyPair {
  standardId: string;
  lazyId: string;
  /** 标准侧显示字（默认取条目汉字） */
  standardText?: string;
  /** 懶音侧显示字，如「你（同李）」 */
  lazyText: string;
  note: string;
}

export interface LazyGroup {
  id: string;
  title: string;
  desc: string;
  pairs: LazyPair[];
}

export const LAZY_GROUPS: LazyGroup[] = [
  {
    id: "n-l",
    title: "n / l 不分",
    desc: "香港口语常把 n- 读成 l-。你、女、男听起来像李、旅、藍，靠语境分。",
    pairs: [
      { standardId: "nei5", lazyId: "lei5", lazyText: "你（同李）", note: "你 nei5 → lei5" },
      { standardId: "neoi5", lazyId: "leoi5", lazyText: "女（同旅）", note: "女 neoi5 → leoi5" },
      { standardId: "naam4", lazyId: "laam4", lazyText: "男（同藍）", note: "男 naam4 → laam4" },
    ],
  },
  {
    id: "ng-drop",
    title: "ng- 声母脱落",
    desc: "ng- 开头的字，香港口语常把 ng 直接丢掉，以元音开头。我、牙、牛最常见。",
    pairs: [
      { standardId: "ngo5", lazyId: "o5", lazyText: "我", note: "我 ngo5 → o5" },
      { standardId: "ngaa4", lazyId: "aa4", lazyText: "牙", note: "牙 ngaa4 → aa4" },
      { standardId: "ngau4", lazyId: "au4", lazyText: "牛", note: "牛 ngau4 → au4" },
    ],
  },
  {
    id: "gw-kw",
    title: "gw / kw 圆唇脱落",
    desc: "gw、kw 的圆唇 w 常被丢掉，变成 g、k。廣听起来像講，國像角。",
    pairs: [
      { standardId: "gwong2", lazyId: "gong2", lazyText: "廣（同講）", note: "廣 gwong2 → gong2" },
      { standardId: "gwok3", lazyId: "gok3", lazyText: "國（同角）", note: "國 gwok3 → gok3" },
      { standardId: "kwaa1", lazyId: "kaa1", lazyText: "誇（同卡）", note: "誇 kwaa1 → kaa1" },
    ],
  },
  {
    id: "ng-m",
    title: "自成音节 ng → m",
    desc: "鼻音自成音节的五 ng5，香港口语常读成双唇的 m5，和唔 m4 只差声调。",
    pairs: [
      { standardId: "ng5", lazyId: "m5", lazyText: "五", note: "五 ng5 → m5" },
    ],
  },
];

/** 韵母 -> 例字条目 id（韵母单独音音频 id 为 `final-<韵母>`） */
export const FINAL_EXAMPLE: Record<string, string> = Object.fromEntries(
  FINAL_GROUPS.flatMap((g) =>
    g.finals
      .filter((f) => f.exampleId)
      .map((f) => [f.final, f.exampleId as string]),
  ),
);
