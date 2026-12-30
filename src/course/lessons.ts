// 8 课课程配置：每课由内容块（block）拼成，加课/改课只动这里。
// 讲解一律简体中文（普通话说明），例字繁体 + 粤拼 + 普通话释义。

export type Block =
  | { type: "text"; title?: string; body: string[] }
  | { type: "hero"; itemId: string; caption: string }
  | { type: "cards"; title?: string; itemIds: string[]; note?: string; sequenceLabel?: string }
  | { type: "contrast"; title?: string; pairs: [string, string][]; note?: string }
  | { type: "tones" }
  | { type: "initials"; collapsible?: string }
  | { type: "finals"; nuclei?: string[]; collapsible?: string }
  | { type: "finalCards"; title?: string; finals: string[]; note?: string }
  | { type: "lazy"; groupIds?: string[]; collapsible?: string }
  | { type: "words"; title?: string; itemIds: string[]; note?: string }
  | { type: "lines"; itemIds: string[] }
  | { type: "tips"; items: { title: string; body: string; itemIds?: string[] }[] };

export type LessonQuizMode = "listen-jp" | "jp-listen" | "tone" | "final-listen";

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  goal: string;
  blocks: Block[];
  /** 课末小练习题池（item id） */
  quizPool: string[];
  /** 课末小练习题型，默认 ["listen-jp", "jp-listen"] */
  quizModes?: LessonQuizMode[];
}

export const LESSONS: Lesson[] = [
  {
    id: "l1",
    title: "音节结构",
    subtitle: "声母 + 韵母 + 声调数字",
    goal: "看懂任意粤拼的构成：哪部分是声母、哪部分是韵母、数字是什么。",
    blocks: [
      {
        type: "text",
        body: [
          "粤拼（Jyutping）是香港语言学学会制定的粤语拼音方案。每个汉字对应一个音节，每个音节写成三部分：声母 + 韵母 + 声调数字。",
          "全站用同一套颜色：蓝色是声母，绿色是韵母，红色是声调数字。先看一个完整的例子，点卡片听读音：",
        ],
      },
      { type: "hero", itemId: "gwong2", caption: "廣：gw 是声母（圆唇的 g），ong 是韵母，2 是声调（高升）。" },
      {
        type: "text",
        title: "三条基本规则",
        body: [
          "1. 声调数字永远写在音节最后，1–6 共六个调（下一课细讲）。",
          "2. 没有声母时什么都不写，直接以韵母开头，如 oi3 愛。",
          "3. 每个音节只读一个字；多字词就把音节用空格分开，如 gwong2 zau1 廣州。",
        ],
      },
      {
        type: "cards",
        title: "拆给你看：点每张卡听读音，注意三色分段",
        itemIds: ["dung1", "caa4", "ze6", "maa5", "gong2", "oi3"],
      },
      {
        type: "text",
        title: "和普通话拼音最大的不同",
        body: [
          "粤拼的字母不完全等于普通话拼音：j 读英语 yes 的 y（英语对照），z/c 近普通话 z/c 但不卷舌（普通话对照），韵母里有 aa/a 长短对立，还有 -m、-p、-t、-k 这些普通话没有的韵尾。下面把刚提到的每个音都给例卡先听一遍，后面几课再逐个拆。",
          "学完这门课的目标：看到没见过的粤拼，也能自己拼出读音。",
        ],
      },
      {
        type: "cards",
        title: "上面提到的区别音，逐个点听",
        itemIds: ["jaa5", "zaa1", "caa1", "gaai1", "gai1", "sam1", "sap6", "baat3", "luk6", "zau1"],
        note: "依次是：j（也 jaa5）、z（渣 zaa1）、c（叉 caa1）、长 aa（街 gaai1）、短 a（雞 gai1）、-m 韵尾（心 sam1）、-p 韵尾（十 sap6）、-t 韵尾（八 baat3）、-k 韵尾（六 luk6），最后一张是前面廣州的州 zau1。",
      },
    ],
    quizPool: ["gwong2", "dung1", "caa4", "ze6", "maa5", "gong2", "oi3"],
  },
  {
    id: "l2",
    title: "六个声调",
    subtitle: "si1 詩到 si6 是，一组听全",
    goal: "分清六个声调的音高走向，知道入声为什么短促。",
    blocks: [
      {
        type: "text",
        body: [
          "粤语有六个声调，比普通话多两个。好消息是：粤拼把调号直接写成数字 1–6，不用背符号。下面曲度图里的 5 代表你嗓子自然发出的最高音、1 代表最低音，两位数字就是起点到终点（如 55 从头高到尾，35 从中间扬到最高）。同一组 si，换数字就是不同的字，逐个点来听：",
        ],
      },
      { type: "tones" },
      {
        type: "text",
        title: "怎么记",
        body: [
          "1、3、6 是平调，区别只在高低：1 最高，3 中间，6 最低。2 是高升，5 是低升（升得缓），4 是低降。",
          "普通话背景最容易混的是 3 和 6（都是平的）、2 和 5（都是升的）。如果你已经会用粤语数数，记住下面这句六字口诀，比背「阴平 55 / 阳上 23」快十倍：",
        ],
      },
      {
        type: "cards",
        title: "经典记调口诀：三九四零五二（3-9-4-0-5-2）",
        itemIds: ["saam1", "gau2", "sei3", "ling4", "ng5", "ji6"],
        sequenceLabel: "连念 3-9-4-0-5-2",
        note: "这六个数字按粤语读出来，声调正好依次是 1、2、3、4、5、6 调！平时忘了几调怎么读，默念一遍「三九四零五二」就能秒校音高。",
      },
      {
        type: "cards",
        title: "换一组 fu 再听一遍",
        itemIds: ["fu1", "fu2", "fu3", "fu4", "fu5", "fu6"],
        sequenceLabel: "1→6 顺听",
      },
      {
        type: "text",
        title: "入声：短促的第七种感觉",
        body: [
          "以 -p、-t、-k 结尾的音节叫入声：发完元音立刻用嘴唇（-p）、舌尖（-t）或舌根（-k）把气流憋住不喷出来，所以听起来短促、戛然而止。粤拼里入声不单独编号，仍按音高归到 1、3、6 调：",
        ],
      },
      {
        type: "cards",
        title: "入声三调对比：sik1 / sik3 / sik6",
        itemIds: ["sik1", "sik3", "sik6"],
        sequenceLabel: "1→3→6 连听",
        note: "sik1 色（高）、sik3 錫（中）、sik6 食（低）——韵尾 -k 一收，声音立刻停住，这就是入声。",
      },
      {
        type: "cards",
        title: "入声韵尾 -p / -t / -k，逐个点听",
        itemIds: ["sap6", "baat3", "luk6"],
        sequenceLabel: "三连听",
        note: "十 sap6 收 -p（双唇闭合）、八 baat3 收 -t（舌尖抵齿龈）、六 luk6 收 -k（舌根抬起）。三个都是短促戛然而止，第 5 课细讲。",
      },
    ],
    quizPool: ["si1", "si2", "si3", "si4", "si5", "si6", "fu1", "fu2", "fu3", "fu4", "fu5", "fu6", "sik1", "sik3", "sik6", "sap6", "baat3", "luk6", "ling4"],
    quizModes: ["tone", "listen-jp", "jp-listen"],
  },
  {
    id: "l3",
    title: "声母",
    subtitle: "19 个 + 零声母，重点纠误区",
    goal: "掌握全部声母，搞清送气/不送气，避开 j、z、c、ng 的坑。",
    blocks: [
      {
        type: "text",
        body: [
          "粤语声母共 19 个，外加「零声母」（没有声母、直接张嘴发韵母）。大部分和普通话拼音接近，真正的坑只有几个，先讲清再按发音位置逐组听。",
        ],
      },
      {
        type: "tips",
        items: [
          {
            title: "b/p、d/t、g/k、z/c、gw/kw：区别在送气，不在清浊",
            body: "这五对和普通话拼音一样：前一个不送气，后一个送气（喷一口气）。不要按英语 b/p 的浊/清去读。纸巾测试：把纸巾放在嘴前，读 paa3 怕，纸巾应该被气流吹动；读 baa1 巴，几乎不动。",
            itemIds: ["baa1", "paa3"],
          },
        ],
      },
      {
        type: "contrast",
        title: "送气对立五对，成对点听：b/p、d/t、g/k、z/c、gw/kw",
        pairs: [["bou2", "pou2"], ["dai2", "tai2"], ["gaa1", "kaa1"], ["zaa1", "caa1"], ["gwaa1", "kwaa1"]],
        note: "左边不送气，右边送气，五对都在这里。自己读时用纸巾验一下。",
      },
      {
        type: "tips",
        items: [
          {
            title: "j 是英语 yes 的 y",
            body: "jaa5 也、jam2 飲——j 永远读 y 音，和普通话拼音 j 毫无关系。这是普通话背景者最常见的误读。",
            itemIds: ["jaa5", "jam2"],
          },
          {
            title: "z/c/s 不卷舌",
            body: "粤语没有 zh、ch、sh。zaa1 渣、caa1 叉、saa1 沙，舌头放平，近普通话 z、c、s。",
            itemIds: ["zaa1", "caa1", "saa1"],
          },
          {
            title: "ng 可以做声母，也可以自成音节",
            body: "ngaa4 牙、ngo5 我是 ng 做声母；ng5 五、m4 唔是鼻音自己成一个音节，没有元音。发音：先哼「嗯」，保持鼻音接下去。",
            itemIds: ["ngaa4", "ngo5", "ng5", "m4"],
          },
          {
            title: "gw/kw 带圆唇",
            body: "gwaa1 瓜、kwaa1 誇、gwong2 廣：发 g/k 的同时嘴唇收圆，w 的成分要听得出来。",
            itemIds: ["gwaa1", "kwaa1", "gwong2"],
          },
          {
            title: "香港懶音：听力变体，不用学着说",
            body: "香港口语有四种常见懶音：n 读成 l、ng- 声母脱落、gw/kw 圆唇脱落、自成音节 ng 读成 m。教学和粤拼以标准音为准；下面每组做成标准音 vs 懶音对照卡，左右两边分别点听，或点「对比播放」依次听两遍，听清区别即可，不用学着说。",
          },
        ],
      },
      {
        type: "lazy",
        collapsible: "香港懶音 10 组标准音 vs 懶音对照卡（听力变体，听懂即可）",
      },
      {
        type: "text",
        title: "19 个声母 + 零声母，逐组点听",
        body: ["下面按嘴巴挡气的位置分组（唇、舌尖、舌根、圆唇、舌叶），每个声母一张例卡，全部点一遍就齐了。"],
      },
      { type: "cards", title: "唇音：b、p、m、f", itemIds: ["baa1", "paa3", "maa1", "faa1"] },
      { type: "cards", title: "舌尖音：d、t、n、l", itemIds: ["daa2", "taa1", "naa5", "laa1"] },
      { type: "cards", title: "舌根音：g、k、ng、h", itemIds: ["gaa1", "kaa1", "ngaa4", "haa1"] },
      { type: "cards", title: "圆唇舌根音：gw、kw、w", itemIds: ["gwaa1", "kwaa1", "waa1"] },
      { type: "cards", title: "舌叶音：z、c、s、j", itemIds: ["zaa1", "caa1", "saa1", "jaa5"] },
      {
        type: "cards",
        title: "零声母与鼻音自成音节",
        itemIds: ["oi3", "m4", "ng5"],
        note: "愛 oi3 是零声母，直接以元音开头；唔 m4、五 ng5 是鼻音自己成一个音节，没有元音。",
      },
      {
        type: "initials",
        collapsible: "声母全表（19 个 + 零声母，含普通话/英语对照提示，与速查表相同）",
      },
    ],
    quizPool: ["baa1", "paa3", "maa1", "faa1", "daa2", "taa1", "naa5", "laa1", "gaa1", "kaa1", "ngaa4", "haa1", "gwaa1", "kwaa1", "waa1", "zaa1", "caa1", "saa1", "jaa5", "oi3", "ngo5", "bou2", "pou2", "dai2", "tai2", "nei5", "lei5", "m4", "ng5"],
  },
  {
    id: "l4",
    title: "韵母与元音",
    subtitle: "aa 与 a 长短对立是核心",
    goal: "分清 aa/a，掌握 oe、eo、yu 三个特殊元音和主要复合韵母。",
    blocks: [
      {
        type: "text",
        body: [
          "韵母是音节里声母之后的部分。粤语韵母比普通话丰富，但按元音分组就很清楚。最重要的一条：aa 和 a 是两个不同的韵母。",
        ],
      },
      {
        type: "contrast",
        title: "aa（长） vs a（短）：读错就变字",
        pairs: [["gaai1", "gai1"], ["saam1", "sam1"], ["haak3", "hak1"], ["baak3", "bak1"]],
        note: "街 gaai1 vs 雞 gai1、三 saam1 vs 心 sam1：aa 嘴张大拖长，a 短促收住。双写 aa 不是拼写习惯，是长音标记。",
      },
      {
        type: "text",
        title: "核心元音",
        body: [
          "aa/a 之外，i、u、e、o 都能在普通话或英语里找到近似音（对照说法，不是粤语读音本身）。真正要单独练的是三个：yu、oe、eo。下面九个核心元音逐个给例卡：",
          "提示：韵母卡上区是《粵音資料集叢》香港真人男声纯韵母（零声母原生录音），下区是女声例字整字（少数口语字同用真人男声），声线不同属正常。",
        ],
      },
      {
        type: "finalCards",
        title: "核心元音逐个点听：i、u、e、o、aa、a、yu、oe、eo（上区听韵母本身，下区听例字整字）",
        finals: ["i", "u", "e", "o", "aa", "a", "yu", "oe", "eoi"],
        note: "每张卡上半区只播韵母单独音（带例字声调），不用自己从整字里拆；下半区是例字整字。a 的例字是弱读的「十」a6，eo 出现在 eoi（水 seoi2）里。",
      },
      {
        type: "tips",
        items: [
          {
            title: "yu = 普通话 ü",
            body: "syu1 書就是普通话「书」的 ü 韵母。写 yu、读 ü，不要读成英语 you。",
            itemIds: ["syu1", "syun1", "syut3"],
          },
          {
            title: "oe：圆唇的 e",
            body: "先发 e（英语 bed 的 e），舌头别动，把嘴唇慢慢撅圆像吹口哨，就是 oe。goe3 鋸、hoeng1 香都是它。",
            itemIds: ["goe3", "hoeng1", "goek3"],
          },
          {
            title: "eo：只出现在 eoi/eon/eot",
            body: "seoi2 水、seon3 信、ceot1 出。嘴唇先微撅发短促圆唇音，再迅速滑向 i、n 或 t。",
            itemIds: ["seoi2", "seon3", "ceot1"],
          },
          {
            title: "复合韵母九个：ai、aai、au、aau、ei、oi、ou、iu、ui",
            body: "规律：aa 开头的都是长音版。九个都在下面一组韵母卡里，上区听韵母本身、下区听例字，照字母滑读即可。",
          },
        ],
      },
      {
        type: "finalCards",
        title: "复合韵母九个：ai、aai、au、aau、ei、oi、ou、iu、ui",
        finals: ["ai", "aai", "au", "aau", "ei", "oi", "ou", "iu", "ui"],
        note: "上区听韵母单独音，下区听例字整字（雞 gai1、街 gaai1、周 zau1、嘲 zaau1、四 sei3、開 hoi1、好 hou2、消 siu1、灰 fui1）。",
      },
      {
        type: "finalCards",
        title: "口语/边缘韵母六个：eu、em、ep、et、oet、a",
        finals: ["eu", "em", "ep", "et", "oet", "a"],
        note: "掉 deu6、舔 lem2、夾 gep6 是口语读法（读书音是另一个读法）；坺 pet6 是量词（一坺泥）；oet6 是打嗝的拟声，没有固定汉字；a6 是四十四中间「十」的弱读。这六个音香港合成语音读不出：掉、舔、夾采用《粵音資料集叢》香港真人录音，坺、oet6、a6 由同一真人发音人的音段拼接，卡片上注明音源。",
      },
      {
        type: "text",
        title: "韵母全表（官方 58 个口径，按元音分组）",
        body: ["香港语言学学会粤拼方案 1993 年原有 56 个韵母，2018 年新增 a 与 oet，共 58 个。其中 en 只有韵母格、没有例字音节；m、ng 是鼻音自成音节，官方单列。下面折叠区收纳全部 59 格（57 个有例字韵母 + m/ng，en/um/up 无对应音节不列卡），需要全览时点开，或随时去「速查」搜索。"],
      },
      {
        type: "finals",
        collapsible: "全部 59 格韵母全表（按元音分组，每格含真人纯韵母 + 例字）",
      },
    ],
    quizPool: ["gaai1", "gai1", "saam1", "sam1", "syu1", "goe3", "seoi2", "hoeng1", "sei3", "hoi1", "hou2", "siu1", "fui1", "se1", "ho2", "saa1", "syun1", "ceot1", "zau1", "zaau1", "goek3", "seon3", "syut3"],
    quizModes: ["final-listen", "listen-jp", "jp-listen"],
  },
  {
    id: "l5",
    title: "韵尾",
    subtitle: "-m/-n/-ng 鼻音与 -p/-t/-k 入声",
    goal: "分清三种鼻音韵尾的口腔位置，读准入声的短促收尾。",
    blocks: [
      {
        type: "text",
        body: [
          "普通话只有 -n 和 -ng 两种鼻音韵尾，粤语多一个 -m。三种韵尾对应三个口腔位置，成组对比最清楚：",
        ],
      },
      {
        type: "finalCards",
        title: "六个韵尾逐个点听：-m、-n、-ng、-p、-t、-k（上区听韵母本身，下区听例字）",
        finals: ["am", "an", "aang", "ap", "at", "uk"],
        note: "心 sam1（am）、新 san1（an）、生 saang1（aang）是鼻音韵尾；汁 zap1（ap）、侄 zat6（at）、福 fuk1（uk）是对应的入声韵尾，短促收住。",
      },
      {
        type: "cards",
        title: "三联对比：三 / 山 / 生",
        itemIds: ["saam1", "saan1", "saang1"],
        sequenceLabel: "三连听",
        note: "saam1 三：双唇闭合收 -m。saan1 山：舌尖抵上齿龈收 -n。saang1 生：舌根抬起收 -ng，嘴巴不闭。",
      },
      {
        type: "cards",
        title: "再来一组短 a 的",
        itemIds: ["sam1", "san1", "zang1"],
        sequenceLabel: "三连听",
        note: "心 sam1、新 san1、增 zang1。普通话背景者最容易把 -m 读成 -n，记住：-m 收尾时嘴唇是闭上的。",
      },
      {
        type: "text",
        title: "入声韵尾 -p/-t/-k：堵住憋气，绝不喷出来",
        body: [
          "入声韵尾和鼻音韵尾位置一一对应：-p 对 -m（双唇闭紧）、-t 对 -n（舌尖顶上牙龈）、-k 对 -ng（舌根抬起堵住喉咙）。口诀：摆好嘴型后把气流憋住不松开，声音立刻停住，千万不要读成英语 cap/cat 的爆破喷气。",
        ],
      },
      {
        type: "contrast",
        title: "鼻音 vs 入声（同位置）",
        pairs: [["sam1", "sap6"], ["san1", "sat1"], ["baan1", "baat3"], ["lung4", "luk6"]],
        note: "心 sam1 vs 十 sap6（am/ap）、新 san1 vs 失 sat1（an/at）、班 baan1 vs 八 baat3（aan/aat）、龍 lung4 vs 六 luk6（ung/uk）。右边都是短促收住。",
      },
      {
        type: "cards",
        title: "入声三兄弟",
        itemIds: ["sap6", "baat3", "luk6"],
        sequenceLabel: "三连听",
        note: "十 sap6、八 baat3、六 luk6——数字里就藏着三个入声韵尾。",
      },
    ],
    quizPool: ["saam1", "saan1", "saang1", "sam1", "san1", "zang1", "sap6", "baat3", "luk6", "gam1", "gan1", "lung4", "baan1", "sat1"],
  },
  {
    id: "l6",
    title: "拼读实战",
    subtitle: "日常词逐音节拆解",
    goal: "把声母、韵母、声调拼起来，读准十个高频日常词。",
    blocks: [
      {
        type: "text",
        body: [
          "现在把前五课拼起来。每个词先看粤拼，自己出声拼读，再点音节听单音、点整词听整词，对照纠正。",
        ],
      },
      {
        type: "words",
        itemIds: [
          "w-nei5-hou2", "w-do1-ze6", "w-m4-goi1", "w-sik6-faan6", "w-jam2-caa4",
          "w-gwong2-zau1", "w-hoeng1-gong2", "w-dim2-gaai2", "w-bin1-dou6", "w-gei2-do1-cin2",
        ],
        note: "注意 多謝 do1 ze6（收到东西时说）和 唔該 m4 goi1（请人帮忙时说）的区别；唔 m4 是鼻音自成音节。",
      },
      {
        type: "words",
        title: "再加十个，读顺了日常够用",
        itemIds: [
          "w-zou2-san4", "w-baai3-baai3", "w-m4-goi1-saai3", "w-mou5-man6-tai4", "w-m4-zi1",
          "w-hou2-sik6", "w-neoi5-jan4", "w-caa4-caan1-teng1", "w-dei6-tit3", "w-gwong2-dung1",
        ],
      },
    ],
    quizPool: [
      "w-nei5-hou2", "w-do1-ze6", "w-m4-goi1", "w-sik6-faan6", "w-jam2-caa4",
      "w-gwong2-zau1", "w-hoeng1-gong2", "w-dim2-gaai2", "w-bin1-dou6", "w-gei2-do1-cin2",
      "w-zou2-san4", "w-mou5-man6-tai4", "w-caa4-caan1-teng1", "w-dei6-tit3",
    ],
  },
  {
    id: "l7",
    title: "日常句子拼读",
    subtitle: "只看粤拼，连读常见粤语句子",
    goal: "把单字和词的拼读能力迁移到整句：只看粤拼也能顺口读出常见日常粤语句子。",
    blocks: [
      {
        type: "text",
        body: [
          "下面八句都是香港与珠三角每天都会听到的地道日常粤语。玩法：先只看粤拼，出声读一遍（也可以点下方跟读先录下自己的发音），再点「揭示」对照汉字、普通话释义和标准朗读。读对了标已会，不熟的进复习队列。",
        ],
      },
      {
        type: "lines",
        itemIds: ["line-1", "line-2", "line-3", "line-4", "line-5", "line-6", "line-7", "line-8"],
      },
      {
        type: "text",
        body: [
          "能把这八句只看粤拼读顺，说明声母、韵母、声调已经拼成系统了。平时遇到任何生词或整句粤拼，都可以先自己拼读，不确定时去「速查」拆解声韵调。",
        ],
      },
    ],
    quizPool: ["line-1", "line-2", "line-3", "line-4", "line-5", "line-6", "line-7", "line-8"],
  },
  {
    id: "l8",
    title: "常见误读总结",
    subtitle: "普通话 / 英语背景者自查清单",
    goal: "逐条自查最容易读错的九个点，全部过关即结业。",
    blocks: [
      {
        type: "tips",
        items: [
          {
            title: "1. j 读成普通话 j",
            body: "j 永远是英语 yes 的 y。jam2 飲、jaa5 也、jat1 一。",
            itemIds: ["jam2", "jaa5", "jat1"],
          },
          {
            title: "2. z/c/s 卷舌成 zh/ch/sh",
            body: "粤语不卷舌。zaa1 渣、caa1 叉、saa1 沙，舌头放平。",
            itemIds: ["zaa1", "caa1", "saa1"],
          },
          {
            title: "3. aa 和 a 混读",
            body: "aa 长、a 短，是不同韵母。gaai1 街 ≠ gai1 雞，saam1 三 ≠ sam1 心。",
            itemIds: ["gaai1", "gai1", "saam1", "sam1"],
          },
          {
            title: "4. -m 韵尾读成 -n",
            body: "sam1 心、saam1 三、gam1 金：收尾双唇闭合。普通话没有 -m 韵尾，要刻意练。",
            itemIds: ["sam1", "saam1", "gam1"],
          },
          {
            title: "5. 入声读得太长或送气",
            body: "sap6 十、baat3 八、luk6 六：短促堵住，不送气，不要读成英语的 p/t/k 爆破。",
            itemIds: ["sap6", "baat3", "luk6"],
          },
          {
            title: "6. ng- 声母直接跳过",
            body: "ngo5 我、ngaa4 牙：先哼鼻音再接元音。标准音有 ng；香港口语懶音把 ng- 脱落（ngo5 读成 o5），对照卡在本课下方，听得懂即可，自己读要带 ng。",
            itemIds: ["ngo5", "ngaa4", "ng5"],
          },
          {
            title: "7. gw/kw 丢掉圆唇 w",
            body: "gwong2 廣、gwaa1 瓜：g 的同时圆唇，w 要听得见。香港懶音常把圆唇丢掉（廣读成 gong2），对照卡在本课下方。",
            itemIds: ["gwong2", "gwaa1", "kwaa1"],
          },
          {
            title: "8. oe/eo/yu 用普通话元音硬套",
            body: "yu 是 ü（syu1 書）；oe 是圆唇 e（hoeng1 香）；eo 在 eoi 里圆唇滑读（seoi2 水）。三个都要单独练口型。",
            itemIds: ["syu1", "hoeng1", "seoi2"],
          },
          {
            title: "9. 声调 3/6、2/5 不分",
            body: "si3 試（中平）vs si6 是（低平）；si2 史（高升）vs si5 市（低升）。去练习页的声调听辨专项磨。",
            itemIds: ["si3", "si6", "si2", "si5"],
          },
        ],
      },
      {
        type: "text",
        title: "懶音对照复查（第 6、7 条）",
        body: ["左边标准音、右边香港懶音，点「对比播放」依次听两遍，确认能听出 ng- 脱落与 gw/kw 圆唇脱落。"],
      },
      { type: "lazy", groupIds: ["ng-drop", "gw-kw"] },
      {
        type: "text",
        title: "结业标准",
        body: [
          "做完本课小练习，再去练习页完成一轮拼读挑战：只看粤拼能读对八成以上，就可以去学唱页挑战整首歌的粤拼了。速查表随时可查，复习队列会把不熟的反复推给你。",
        ],
      },
    ],
    quizPool: ["jam2", "zaa1", "gaai1", "gai1", "sam1", "sap6", "ngo5", "gwong2", "syu1", "hoeng1", "seoi2", "si3", "si6"],
  },
];
