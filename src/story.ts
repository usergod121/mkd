const passages = [
  [
    "我们初到河边的那几年，村里还没死过人。",
    "我丈夫为此一直把自己当作外乡人。",
    "For years after we came to the river, nobody died here.",
    "On that account my husband still considered himself a stranger.",
  ],
  [
    "自从我瞎了，家里倒很少丢东西。",
    "各人总在原来的地方犯原来的糊涂。",
    "Once I went blind, hardly anything went missing.",
    "Everyone made the same mistakes in the same places.",
  ],
  [
    "我一停刀，隔壁的小锤子也就不响了。",
    "有一回，一小块肉我剁了整整一下午。",
    "Whenever I stopped chopping, his little hammer fell silent.",
    "Once I spent a whole afternoon on a scrap of meat.",
  ],
  [
    "那封信在十七号信箱里搁了半个世纪。",
    "信封上的字，是我还看得见的时候写的。",
    "The letter lay in box seventeen for half a century.",
    "The hand on the envelope was mine, from before I went blind.",
  ],
  [
    "我叫他别往下念了。",
    "他说，外婆，这句话我刚才已经念过了。",
    "I told him to stop reading.",
    "Grandmother, he said, I just read that part.",
  ],
];
export const routeNames = ["/workshop", "/post-office"];
export const stops = [
  {
    image: "vista",
    x: 72,
    y: 51,
    zh: "序章",
    en: "Prologue",
    title: "Yellow",
    accent: "Afternoon",
  },
  {
    image: "court",
    x: 75,
    y: 52,
    zh: "归途",
    en: "The return",
    title: "The road",
    accent: "home",
  },
  {
    image: "forge",
    x: 70,
    y: 61,
    zh: "作坊",
    en: "Workshop",
    title: "The golden",
    accent: "fish",
  },
  {
    image: "letter",
    x: 67,
    y: 77,
    zh: "邮局",
    en: "Post office",
    title: "The lost",
    accent: "letter",
  },
  {
    image: "vista",
    x: 70,
    y: 51,
    zh: "尾声",
    en: "Epilogue",
    title: "Still",
    accent: "afternoon",
  },
].map((stop, i) => ({
  ...stop,
  text: [0, 2].map((lang) => passages[i].slice(lang, lang + 2).join("\n")),
}));
export const rooms = [
  {
    title: "Workshop",
    zh: "作坊",
    label: ["轻敲金鱼", "Tap the fish"],
    hint: [
      "他总把刻过字的那一面朝下。",
      "He always laid it with the engraving face down.",
    ],
    reveal: [
      "十七。\n我在邮局给他租的信箱，也是这个号码。",
      "Seventeen.\nThe number of the box I rented for him at the post office.",
    ],
  },
  {
    title: "Post office",
    zh: "邮局",
    label: ["拆开信封", "Open the letter"],
    hint: [
      "收信人一栏写着，住在隔壁的人。",
      "Addressed to whoever lives next door.",
    ],
    reveal: [
      "劳驾，\n\n他敲两下，您也敲两下。\n哪怕锅里没什么可煮的，也请您切几下菜。",
      "A small favour,\n\nWhen he knocks twice, knock twice in reply. Even if the pot is empty, let him hear the knife on the board.",
    ],
  },
];
export const art = (i: number, small: boolean) =>
  "/story/rain-" + stops[i].image + (small ? "-sm" : "") + ".webp";
