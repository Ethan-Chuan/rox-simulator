/**
 * ROX 卡片資料庫統一索引與查詢層 (Phase 3)
 * 資料來源已獨立拆分至 js/data/：
 *   - cards_normal.js   (一般魔物卡)
 *   - cards_boss.js     (MVP / MINI / 副本BOSS 卡)
 *   - cards_event.js    (活動 / 聯動 / 限定卡)
 *   - card_suits.js     (套卡效果)
 *   - card_awakening.js (卡片覺醒 6 大分類羈絆 + 單卡典藏)
 */

// 全部卡片槽位定義（動態依 weaponGrip 決定武器主／副手啟用槽位）
const ALL_CARD_SLOT_KEYS = [
  "weapon_1", "weapon_2", "weapon_3", "weapon_4", "weapon_5",
  "offhand_1", "offhand_2", "offhand_3",
  "armor_1", "armor_2",
  "cloak_1", "cloak_2",
  "shoes_1", "shoes_2",
  "acc_1_1", "acc_1_2",
  "acc_2_1", "acc_2_2",
  "talisman_1", "talisman_2",
  "head_1", "head_2",
  "face_1", "face_2",
  "mouth_1", "mouth_2",
  "back_1", "back_2",
  "tail_1", "tail_2",
  "costume_1", "costume_2",
];

// 舊版單洞 key 遷移對照
const LEGACY_CARD_SLOT_MAP = {
  weapon_6: "offhand_3",
  armor: "armor_1",
  cloak: "cloak_1",
  shoes: "shoes_1",
  acc_1: "acc_1_1",
  acc_2: "acc_2_1",
  talisman: "talisman_1",
  head: "head_1",
  face: "face_1",
  mouth: "mouth_1",
  back: "back_1",
};

const CARD_SLOT_TYPE_MAP = {
  weapon_1: "weapon", weapon_2: "weapon", weapon_3: "weapon",
  weapon_4: "weapon", weapon_5: "weapon",
  offhand_1: "weapon", offhand_2: "weapon", offhand_3: "weapon",
  armor_1: "armor", armor_2: "armor",
  cloak_1: "cloak", cloak_2: "cloak",
  shoes_1: "shoes", shoes_2: "shoes",
  acc_1_1: "accessory", acc_1_2: "accessory",
  acc_2_1: "accessory", acc_2_2: "accessory",
  talisman_1: "accessory", talisman_2: "accessory",
  head_1: "headgear", head_2: "headgear",
  face_1: "headgear", face_2: "headgear",
  mouth_1: "headgear", mouth_2: "headgear",
  back_1: "back", back_2: "back",
  tail_1: "back", tail_2: "back",
  costume_1: "back", costume_2: "back",
};

function getActiveCardSections(gripMode) {
  const grip =
    gripMode ||
    (typeof playerProfile !== "undefined" && playerProfile.weaponGrip) ||
    "2H";

  let weaponPieces;
  let weaponTitle;
  if (grip === "1H_SHIELD") {
    weaponTitle = "⚔️ 武器插卡 — 單手武器 (3洞) + 盾牌 (2洞)";
    weaponPieces = [
      {
        pieceName: "主手：單手武器",
        cardSlot: "weapon",
        isWeaponActive: true,
        slots: [
          { key: "weapon_1", label: "洞 1", fullLabel: "單手武器 洞1", cardSlot: "weapon" },
          { key: "weapon_2", label: "洞 2", fullLabel: "單手武器 洞2", cardSlot: "weapon" },
          { key: "weapon_3", label: "洞 3", fullLabel: "單手武器 洞3", cardSlot: "weapon" },
        ],
      },
      {
        pieceName: "副手：盾牌",
        cardSlot: "weapon",
        isWeaponActive: true,
        slots: [
          { key: "offhand_1", label: "洞 1", fullLabel: "盾牌 洞1", cardSlot: "weapon" },
          { key: "offhand_2", label: "洞 2", fullLabel: "盾牌 洞2", cardSlot: "weapon" },
        ],
      },
    ];
  } else if (grip === "DUAL_DAGGER") {
    weaponTitle = "⚔️ 武器插卡 — 雙持短劍 (主手 3洞 + 副手 3洞)";
    weaponPieces = [
      {
        pieceName: "主手：短劍",
        cardSlot: "weapon",
        isWeaponActive: true,
        slots: [
          { key: "weapon_1", label: "洞 1", fullLabel: "主手短劍 洞1", cardSlot: "weapon" },
          { key: "weapon_2", label: "洞 2", fullLabel: "主手短劍 洞2", cardSlot: "weapon" },
          { key: "weapon_3", label: "洞 3", fullLabel: "主手短劍 洞3", cardSlot: "weapon" },
        ],
      },
      {
        pieceName: "副手：短劍",
        cardSlot: "weapon",
        isWeaponActive: true,
        slots: [
          { key: "offhand_1", label: "洞 1", fullLabel: "副手短劍 洞1", cardSlot: "weapon" },
          { key: "offhand_2", label: "洞 2", fullLabel: "副手短劍 洞2", cardSlot: "weapon" },
          { key: "offhand_3", label: "洞 3", fullLabel: "副手短劍 洞3", cardSlot: "weapon" },
        ],
      },
    ];
  } else {
    weaponTitle = "⚔️ 武器插卡 — 雙手武器 (主手 5洞 / 副手鎖定)";
    weaponPieces = [
      {
        pieceName: "主手：雙手武器",
        cardSlot: "weapon",
        isWeaponActive: true,
        slots: [
          { key: "weapon_1", label: "洞 1", fullLabel: "雙手武器 洞1", cardSlot: "weapon" },
          { key: "weapon_2", label: "洞 2", fullLabel: "雙手武器 洞2", cardSlot: "weapon" },
          { key: "weapon_3", label: "洞 3", fullLabel: "雙手武器 洞3", cardSlot: "weapon" },
          { key: "weapon_4", label: "洞 4", fullLabel: "雙手武器 洞4", cardSlot: "weapon" },
          { key: "weapon_5", label: "洞 5", fullLabel: "雙手武器 洞5", cardSlot: "weapon" },
        ],
      },
      {
        pieceName: "副手 / 盾牌",
        cardSlot: "weapon",
        isLocked: true,
        lockedMsg: "主手已選「雙手武器模式」，副手自動停用。",
        slots: [],
      },
    ];
  }

  return [
    { key: "weapon", title: weaponTitle, pieces: weaponPieces },
    {
      key: "armor",
      title: "🛡️ 防具插卡（每件 2 洞）",
      pieces: [
        {
          pieceName: "盔甲",
          cardSlot: "armor",
          slots: [
            { key: "armor_1", label: "洞 1", fullLabel: "盔甲 洞1", cardSlot: "armor" },
            { key: "armor_2", label: "洞 2", fullLabel: "盔甲 洞2", cardSlot: "armor" },
          ],
        },
        {
          pieceName: "披風",
          cardSlot: "cloak",
          slots: [
            { key: "cloak_1", label: "洞 1", fullLabel: "披風 洞1", cardSlot: "cloak" },
            { key: "cloak_2", label: "洞 2", fullLabel: "披風 洞2", cardSlot: "cloak" },
          ],
        },
        {
          pieceName: "鞋子",
          cardSlot: "shoes",
          slots: [
            { key: "shoes_1", label: "洞 1", fullLabel: "鞋子 洞1", cardSlot: "shoes" },
            { key: "shoes_2", label: "洞 2", fullLabel: "鞋子 洞2", cardSlot: "shoes" },
          ],
        },
      ],
    },
    {
      key: "accessory",
      title: "💍 飾品與護符插卡（每件 2 洞）",
      pieces: [
        {
          pieceName: "飾品 1",
          cardSlot: "accessory",
          slots: [
            { key: "acc_1_1", label: "洞 1", fullLabel: "飾品1 洞1", cardSlot: "accessory" },
            { key: "acc_1_2", label: "洞 2", fullLabel: "飾品1 洞2", cardSlot: "accessory" },
          ],
        },
        {
          pieceName: "飾品 2",
          cardSlot: "accessory",
          slots: [
            { key: "acc_2_1", label: "洞 1", fullLabel: "飾品2 洞1", cardSlot: "accessory" },
            { key: "acc_2_2", label: "洞 2", fullLabel: "飾品2 洞2", cardSlot: "accessory" },
          ],
        },
        {
          pieceName: "護符",
          cardSlot: "accessory",
          slots: [
            { key: "talisman_1", label: "洞 1", fullLabel: "護符 洞1", cardSlot: "accessory" },
            { key: "talisman_2", label: "洞 2", fullLabel: "護符 洞2", cardSlot: "accessory" },
          ],
        },
      ],
    },
    {
      key: "costume",
      title: "👑 時裝插卡（每件 2 洞｜頭/眼/嘴吃頭飾卡，背/尾/時裝吃背飾卡）",
      pieces: [
        {
          pieceName: "頭飾",
          cardSlot: "headgear",
          slots: [
            { key: "head_1", label: "洞 1", fullLabel: "頭飾 洞1", cardSlot: "headgear" },
            { key: "head_2", label: "洞 2", fullLabel: "頭飾 洞2", cardSlot: "headgear" },
          ],
        },
        {
          pieceName: "眼睛",
          cardSlot: "headgear",
          slots: [
            { key: "face_1", label: "洞 1", fullLabel: "眼睛 洞1", cardSlot: "headgear" },
            { key: "face_2", label: "洞 2", fullLabel: "眼睛 洞2", cardSlot: "headgear" },
          ],
        },
        {
          pieceName: "嘴巴",
          cardSlot: "headgear",
          slots: [
            { key: "mouth_1", label: "洞 1", fullLabel: "嘴巴 洞1", cardSlot: "headgear" },
            { key: "mouth_2", label: "洞 2", fullLabel: "嘴巴 洞2", cardSlot: "headgear" },
          ],
        },
        {
          pieceName: "背部",
          cardSlot: "back",
          slots: [
            { key: "back_1", label: "洞 1", fullLabel: "背部 洞1", cardSlot: "back" },
            { key: "back_2", label: "洞 2", fullLabel: "背部 洞2", cardSlot: "back" },
          ],
        },
        {
          pieceName: "尾巴",
          cardSlot: "back",
          slots: [
            { key: "tail_1", label: "洞 1", fullLabel: "尾巴 洞1", cardSlot: "back" },
            { key: "tail_2", label: "洞 2", fullLabel: "尾巴 洞2", cardSlot: "back" },
          ],
        },
        {
          pieceName: "時裝",
          cardSlot: "back",
          slots: [
            { key: "costume_1", label: "洞 1", fullLabel: "時裝 洞1", cardSlot: "back" },
            { key: "costume_2", label: "洞 2", fullLabel: "時裝 洞2", cardSlot: "back" },
          ],
        },
      ],
    },
  ];
}

function getActiveCardSlotsFlat(gripMode) {
  const out = [];
  getActiveCardSections(gripMode).forEach((sec) => {
    sec.pieces.forEach((p) => {
      p.slots.forEach((s) => out.push(s));
    });
  });
  return out;
}

const CARD_SLOT_LABELS = {
  weapon: "武器",
  armor: "盔甲",
  cloak: "披風",
  shoes: "鞋子",
  accessory: "飾品",
  headgear: "頭飾",
  back: "背飾",
};

const CARD_SOURCE_META = {
  normal: { label: "一般魔物", badgeClass: "card-src-normal" },
  mini: { label: "MINI", badgeClass: "card-src-mini" },
  mvp: { label: "MVP", badgeClass: "card-src-mvp" },
  instance: { label: "副本BOSS", badgeClass: "card-src-instance" },
  event: { label: "活動限定", badgeClass: "card-src-event" },
};

const CARD_RARITY_META = {
  gold: { label: "金卡", badgeClass: "card-rar-gold" },
  blue: { label: "藍卡", badgeClass: "card-rar-blue" },
  white: { label: "白卡", badgeClass: "card-rar-white" },
};

// 補充卡片與覺醒專用屬性標籤（與 STAT_DICT / EXTRA_STAT_LABEL_MAP 互補）
const CARD_EXTRA_STAT_LABELS = {
  m_pen_pct: { label: "魔防穿透 %", isPct: true },
  p_dmg_add_pct: { label: "物傷附加 %", isPct: true },
  m_dmg_add_pct: { label: "魔傷附加 %", isPct: true },
  size_large: { label: "對大體型增傷", isPct: true },
  size_medium: { label: "對中體型增傷", isPct: true },
  size_small: { label: "對小體型增傷", isPct: true },
  size_red_large: { label: "受大體型減傷", isPct: true },
  size_red_medium: { label: "受中體型減傷", isPct: true },
  size_red_small: { label: "受小體型減傷", isPct: true },
  race_angel: { label: "對天使系增傷", isPct: true },
  race_demon: { label: "對惡魔系增傷", isPct: true },
  race_formless: { label: "對無形系增傷", isPct: true },
  race_insect: { label: "對昆蟲系增傷", isPct: true },
  race_fish: { label: "對魚貝系增傷", isPct: true },
  race_human: { label: "對人形系增傷", isPct: true },
  race_undead: { label: "對不死系增傷", isPct: true },
  race_dragon: { label: "對龍族系增傷", isPct: true },
  race_plant: { label: "對植物系增傷", isPct: true },
  race_brute: { label: "對動物系增傷", isPct: true },
  race_red_angel: { label: "受天使系減傷", isPct: true },
  race_red_demon: { label: "受惡魔系減傷", isPct: true },
  race_red_formless: { label: "受無形系減傷", isPct: true },
  race_red_insect: { label: "受昆蟲系減傷", isPct: true },
  race_red_fish: { label: "受魚貝系減傷", isPct: true },
  race_red_human: { label: "受人形系減傷", isPct: true },
  race_red_undead: { label: "受不死系減傷", isPct: true },
  race_red_dragon: { label: "受龍族系減傷", isPct: true },
  race_red_plant: { label: "受植物系減傷", isPct: true },
  race_red_brute: { label: "受動物系減傷", isPct: true },
  elem_tgt_neutral: { label: "對無屬性增傷", isPct: true },
  elem_tgt_fire: { label: "對火屬性增傷", isPct: true },
  elem_tgt_water: { label: "對水屬性增傷", isPct: true },
  elem_tgt_wind: { label: "對風屬性增傷", isPct: true },
  elem_tgt_earth: { label: "對地屬性增傷", isPct: true },
  elem_tgt_poison: { label: "對毒屬性增傷", isPct: true },
  elem_tgt_holy: { label: "對聖屬性增傷", isPct: true },
  elem_tgt_dark: { label: "對暗屬性增傷", isPct: true },
  elem_tgt_ghost: { label: "對念屬性增傷", isPct: true },
  elem_tgt_undead: { label: "對不死屬性增傷", isPct: true },
  elem_red_neutral: { label: "受無屬性魔物減傷", isPct: true },
  elem_red_fire: { label: "受火屬性魔物減傷", isPct: true },
  elem_red_water: { label: "受水屬性魔物減傷", isPct: true },
  elem_red_wind: { label: "受風屬性魔物減傷", isPct: true },
  elem_red_earth: { label: "受地屬性魔物減傷", isPct: true },
  elem_red_poison: { label: "受毒屬性魔物減傷", isPct: true },
  elem_red_holy: { label: "受聖屬性魔物減傷", isPct: true },
  elem_red_dark: { label: "受暗屬性魔物減傷", isPct: true },
  elem_red_ghost: { label: "受念屬性魔物減傷", isPct: true },
  elem_red_undead: { label: "受不死屬性魔物減傷", isPct: true },
  elem_res_neutral: { label: "無屬性抵抗", isPct: true },
  elem_res_fire: { label: "火屬性抵抗", isPct: true },
  elem_res_water: { label: "水屬性抵抗", isPct: true },
  elem_res_wind: { label: "風屬性抵抗", isPct: true },
  elem_res_earth: { label: "地屬性抵抗", isPct: true },
  elem_res_poison: { label: "毒屬性抵抗", isPct: true },
  elem_res_holy: { label: "聖屬性抵抗", isPct: true },
  elem_res_dark: { label: "暗屬性抵抗", isPct: true },
  elem_res_ghost: { label: "念屬性抵抗", isPct: true },
  elem_res_undead: { label: "不死屬性抵抗", isPct: true },
  p_lifesteal: { label: "物理吸血", isPct: true },
  m_lifesteal: { label: "魔法吸血", isPct: true },
  p_reflect: { label: "物理反彈", isPct: true },
  m_reflect: { label: "魔法反彈", isPct: true },
  heal_bonus: { label: "治療加成", isPct: true },
  heal_receive_bonus: { label: "受治療加成", isPct: true },
  move_speed: { label: "移動速度", isPct: true },
  sp_cost_pct: { label: "技能消耗SP", isPct: true },
  debuff_pen: { label: "負面狀態穿透", isPct: false },
  debuff_resist: { label: "負面狀態抵抗", isPct: false },
  debuff_reduce: { label: "負面狀態減免", isPct: false },
  debuff_boost: { label: "負面狀態增強", isPct: false },
  pvp_debuff_pen: { label: "PVP負面穿透", isPct: false },
  pvp_debuff_res: { label: "PVP負面抵抗", isPct: false },
  pvp_debuff_red: { label: "PVP負面減免", isPct: false },
  res_stun: { label: "眩暈抗性", isPct: true },
  res_stone: { label: "石化抗性", isPct: true },
  res_bleed: { label: "流血抗性", isPct: true },
  res_slow: { label: "減速抗性", isPct: true },
  res_blind: { label: "黑暗抗性", isPct: true },
  res_curse: { label: "詛咒抗性", isPct: true },
  res_freeze: { label: "冰凍抗性", isPct: true },
  res_root: { label: "定身抗性", isPct: true },
  res_poison: { label: "中毒抗性", isPct: true },
  res_sleep: { label: "睡眠抗性", isPct: true },
  res_silence: { label: "沉默抗性", isPct: true },
  res_armor_break: { label: "鎧甲損壞抗性", isPct: true },
  res_weapon_break: { label: "武器損壞抗性", isPct: true },
};

// 合併三份卡片資料（順序：活動/BOSS/一般魔物，方便索引）
const ALL_CARDS_DB = [
  ...(typeof CARDS_BOSS_DATA !== "undefined" ? CARDS_BOSS_DATA : []),
  ...(typeof CARDS_EVENT_DATA !== "undefined" ? CARDS_EVENT_DATA : []),
  ...(typeof CARDS_NORMAL_DATA !== "undefined" ? CARDS_NORMAL_DATA : []),
];

const CARD_BY_ID = {};
const CARD_BY_NAME = {};
const CARDS_BY_SLOT = {
  weapon: [],
  armor: [],
  cloak: [],
  shoes: [],
  accessory: [],
  headgear: [],
  back: [],
};

ALL_CARDS_DB.forEach((card) => {
  CARD_BY_ID[card.id] = card;
  if (!CARD_BY_NAME[card.name]) CARD_BY_NAME[card.name] = card;
  if (CARDS_BY_SLOT[card.slot]) {
    CARDS_BY_SLOT[card.slot].push(card);
  }
});

const CARD_SUIT_BY_ID = {};
(typeof CARD_SUITS_DATA !== "undefined" ? CARD_SUITS_DATA : []).forEach((suit) => {
  CARD_SUIT_BY_ID[suit.id] = suit;
});

const CARD_STAT_DICT_MAP = {};
if (typeof STAT_DICT !== "undefined" && Array.isArray(STAT_DICT)) {
  STAT_DICT.forEach((d) => {
    CARD_STAT_DICT_MAP[d.key] = { label: d.label, isPct: d.unit === "%" };
  });
}

function getCardStatMeta(key) {
  if (CARD_STAT_DICT_MAP[key]) {
    return CARD_STAT_DICT_MAP[key];
  }
  if (CARD_EXTRA_STAT_LABELS[key]) {
    return CARD_EXTRA_STAT_LABELS[key];
  }
  if (typeof EXTRA_STAT_LABEL_MAP !== "undefined" && EXTRA_STAT_LABEL_MAP[key]) {
    return EXTRA_STAT_LABEL_MAP[key];
  }
  return { label: key, isPct: false };
}

function formatCardStatValue(key, val) {
  const num = parseFloat(val) || 0;
  const meta = getCardStatMeta(key);
  const cleanLabel = meta.label.replace(/\s*%$/, "");
  const sign = num >= 0 ? "+" : "";
  const formatted = Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
  return `${cleanLabel} ${sign}${formatted}${meta.isPct ? "%" : ""}`;
}

function getCardSlotDisplayLabel(slotDef) {
  return slotDef.fullLabel || slotDef.label;
}
