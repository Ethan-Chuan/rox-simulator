/**
 * ====================================================================================
 * 全站統一詞條定義規範 (附魔 / 裝備 / 素質 / 未來卡片與傷害引擎 共用單一標準)
 * ====================================================================================
 */
// prettier-ignore
const STAT_DICT = [
  // 六維主屬性
  { key: "str", label: "力量 (STR)", unit: "", equipSelectable: true },
  { key: "agi", label: "敏捷 (AGI)", unit: "", equipSelectable: true },
  { key: "vit", label: "體質 (VIT)", unit: "", equipSelectable: true },
  { key: "int", label: "智力 (INT)", unit: "", equipSelectable: true },
  { key: "dex", label: "靈巧 (DEX)", unit: "", equipSelectable: true },
  { key: "luk", label: "幸運 (LUK)", unit: "", equipSelectable: true },
  { key: "str_pct", label: "力量 %", unit: "%", equipSelectable: true },
  { key: "agi_pct", label: "敏捷 %", unit: "%", equipSelectable: true },
  { key: "vit_pct", label: "體質 %", unit: "%", equipSelectable: true },
  { key: "int_pct", label: "智力 %", unit: "%", equipSelectable: true },
  { key: "dex_pct", label: "靈巧 %", unit: "%", equipSelectable: true },
  { key: "luk_pct", label: "幸運 %", unit: "%", equipSelectable: true },

  // 攻擊與穿透
  { key: "p_atk", label: "物理攻擊", unit: "", equipSelectable: true },
  { key: "m_atk", label: "魔法攻擊", unit: "", equipSelectable: true },
  { key: "p_atk_pct", label: "物理攻擊 %", unit: "%", equipSelectable: true },
  { key: "m_atk_pct", label: "魔法攻擊 %", unit: "%", equipSelectable: true },
  { key: "p_pen", label: "物防穿透", unit: "", equipSelectable: true },
  { key: "m_pen", label: "魔防穿透", unit: "", equipSelectable: true },
  { key: "p_pen_pct", label: "物理穿透 %", unit: "%", equipSelectable: true },
  { key: "m_pen_pct", label: "魔法穿透 %", unit: "%", equipSelectable: true },
  { key: "final_pen", label: "最終物防穿透 %", unit: "%", equipSelectable: true },
  { key: "final_m_pen", label: "最終魔防穿透 %", unit: "%", equipSelectable: true },

  // 傷附與最終傷加深/減免
  { key: "p_dmg_add", label: "物傷附加", unit: "", equipSelectable: true },
  { key: "m_dmg_add", label: "魔傷附加", unit: "", equipSelectable: true },
  { key: "p_dmg_add_pct", label: "物傷附加 %", unit: "%", equipSelectable: true },
  { key: "m_dmg_add_pct", label: "魔傷附加 %", unit: "%", equipSelectable: true },
  { key: "final_p_dmg", label: "最終物理傷害附加 %", unit: "%", equipSelectable: true },
  { key: "final_m_dmg", label: "最終魔法傷害附加 %", unit: "%", equipSelectable: true },
  { key: "final_dmg_deepen", label: "最終傷害加深 %", unit: "%", equipSelectable: true },
  { key: "final_dmg_red", label: "最終傷害減免 %", unit: "%", equipSelectable: true },

  // 攻速 / 暴擊 / 急速 / 命中
  { key: "aspd_pts", label: "攻速點數", unit: "", equipSelectable: true },
  { key: "aspd_pct", label: "攻速提升 %", unit: "%", equipSelectable: true },
  { key: "final_aspd", label: "最終攻速 %", unit: "%", equipSelectable: true },
  { key: "crit_pts", label: "暴擊點數", unit: "", equipSelectable: true },
  { key: "crit_pct", label: "暴擊 %", unit: "%", equipSelectable: true },
  { key: "final_crit", label: "最終暴擊 %", unit: "%", equipSelectable: true },
  { key: "crit_dmg", label: "暴傷附加 %", unit: "%", equipSelectable: true },
  { key: "haste_pts", label: "急速點數", unit: "", equipSelectable: true },
  { key: "haste_pct", label: "急速提升 %", unit: "%", equipSelectable: true },
  { key: "final_haste", label: "最終急速 %", unit: "%", equipSelectable: true },
  { key: "hit_pts", label: "命中點數", unit: "", equipSelectable: true },
  { key: "hit_pct", label: "命中 %", unit: "%", equipSelectable: true },
  { key: "final_hit", label: "最終命中 %", unit: "%", equipSelectable: true },

  // 生存與防禦
  { key: "max_hp", label: "最大 HP", unit: "", equipSelectable: true },
  { key: "max_hp_pct", label: "最大 HP %", unit: "%", equipSelectable: true },
  { key: "max_sp", label: "最大 SP", unit: "", equipSelectable: true },
  { key: "max_sp_pct", label: "最大 SP %", unit: "%", equipSelectable: true },
  { key: "p_def", label: "物理防禦", unit: "", equipSelectable: true },
  { key: "m_def", label: "魔法防禦", unit: "", equipSelectable: true },
  { key: "p_def_pct", label: "物理防禦 %", unit: "%", equipSelectable: true },
  { key: "m_def_pct", label: "魔法防禦 %", unit: "%", equipSelectable: true },
  { key: "final_p_def", label: "最終物防效果 %", unit: "%", equipSelectable: true },
  { key: "final_m_def", label: "最終魔防效果 %", unit: "%", equipSelectable: true },
  { key: "p_dmg_reduce", label: "物傷減免", unit: "", equipSelectable: true },
  { key: "m_dmg_reduce", label: "魔傷減免", unit: "", equipSelectable: true },
  { key: "p_reduce_pct", label: "物傷減免 %", unit: "%", equipSelectable: true },
  { key: "m_reduce_pct", label: "魔傷減免 %", unit: "%", equipSelectable: true },
  { key: "final_p_reduce", label: "最終物傷減免 %", unit: "%", equipSelectable: true },
  { key: "final_m_reduce", label: "最終魔傷減免 %", unit: "%", equipSelectable: true },
  { key: "crit_dmg_reduce", label: "暴傷減免 %", unit: "%", equipSelectable: true },
  { key: "flee_pts", label: "閃避點數", unit: "", equipSelectable: true },
  { key: "flee_pct", label: "閃避 %", unit: "%", equipSelectable: true },
  { key: "final_flee", label: "最終閃避 %", unit: "%", equipSelectable: true },
  { key: "anti_crit_pts", label: "防暴點數", unit: "", equipSelectable: true },
  { key: "anti_crit_pct", label: "防暴 %", unit: "%", equipSelectable: true },
  { key: "final_anti_crit", label: "最終防暴 %", unit: "%", equipSelectable: true },
  { key: "heal_bonus", label: "治療加成 %", unit: "%", equipSelectable: false },
  { key: "heal_receive_bonus", label: "接受治療加成 %", unit: "%", equipSelectable: false },
  { key: "hp_regen_pct", label: "每5秒恢復HP %", unit: "%", equipSelectable: false },
  { key: "sp_regen_pct", label: "每5秒恢復SP %", unit: "%", equipSelectable: false },
  { key: "p_lifesteal", label: "物理吸血 %", unit: "%", equipSelectable: false },
  { key: "m_lifesteal", label: "魔法吸血 %", unit: "%", equipSelectable: false },
  { key: "p_reflect", label: "物理傷害反彈 %", unit: "%", equipSelectable: false },
  { key: "m_reflect", label: "魔法傷害反彈 %", unit: "%", equipSelectable: false },
  { key: "debuff_reduce", label: "負面狀態減免", unit: "", equipSelectable: false },
  { key: "debuff_resist", label: "負面狀態抵抗", unit: "", equipSelectable: false },
  { key: "debuff_pen", label: "負面狀態穿透", unit: "", equipSelectable: false },
  { key: "debuff_boost", label: "負面狀態增強", unit: "", equipSelectable: false },

  // PVP 專用
  { key: "pvp_p_dmg_add", label: "PVP 物傷附加", unit: "", equipSelectable: true },
  { key: "pvp_m_dmg_add", label: "PVP 魔傷附加", unit: "", equipSelectable: true },
  { key: "pvp_final_p_dmg", label: "PVP 最終物傷附加 %", unit: "%", equipSelectable: true },
  { key: "pvp_final_m_dmg", label: "PVP 最終魔傷附加 %", unit: "%", equipSelectable: true },
  { key: "pvp_p_reduce", label: "PVP 物傷減免", unit: "", equipSelectable: true },
  { key: "pvp_m_reduce", label: "PVP 魔傷減免", unit: "", equipSelectable: true },
  { key: "pvp_final_p_reduce", label: "PVP 最終物傷減免 %", unit: "%", equipSelectable: true },
  { key: "pvp_final_m_reduce", label: "PVP 最終魔傷減免 %", unit: "%", equipSelectable: true },
  { key: "pvp_hit", label: "PVP 命中", unit: "", equipSelectable: false },
  { key: "pvp_flee", label: "PVP 閃避", unit: "", equipSelectable: false },
  { key: "pvp_crit", label: "PVP 暴擊", unit: "", equipSelectable: false },
  { key: "pvp_anti_crit", label: "PVP 防暴", unit: "", equipSelectable: false },
  { key: "pvp_final_hit", label: "PVP 最終命中 %", unit: "%", equipSelectable: false },
  { key: "pvp_final_aspd", label: "PVP 最終攻速 %", unit: "%", equipSelectable: false },
  { key: "pvp_final_haste", label: "PVP 最終急速 %", unit: "%", equipSelectable: false },
  { key: "pvp_final_crit", label: "PVP 最終暴擊 %", unit: "%", equipSelectable: false },
  { key: "pvp_final_anti_crit", label: "PVP 最終防暴 %", unit: "%", equipSelectable: false },
  { key: "pvp_debuff_pen", label: "PVP 負面狀態穿透", unit: "", equipSelectable: false },
  { key: "pvp_debuff_boost", label: "PVP 負面狀態增強", unit: "", equipSelectable: false },
  { key: "pvp_debuff_reduce", label: "PVP 負面狀態減免", unit: "", equipSelectable: false },
  { key: "pvp_debuff_resist", label: "PVP 負面狀態抵抗", unit: "", equipSelectable: false },

  // 元素屬性增強 (供武器專屬與飾品共用)
  { key: "elem_neutral", label: "無屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_fire", label: "火屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_water", label: "水屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_wind", label: "風屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_earth", label: "地屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_poison", label: "毒屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_holy", label: "聖屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_dark", label: "暗屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_ghost", label: "念屬性增強 %", unit: "%", equipSelectable: true },
  { key: "elem_undead", label: "不死屬性增強 %", unit: "%", equipSelectable: true }
];

// 舊版 equip_db.js 詞條 Key 相容自動轉換表
// prettier-ignore
const LEGACY_STAT_KEY_MAP = {
  crit_dmg_pct: "crit_dmg",
  final_p_pen: "final_pen",
  final_p_dmg_add: "final_p_dmg",
  final_m_dmg_add: "final_m_dmg",
  p_dmg_red: "p_dmg_reduce",
  m_dmg_red: "m_dmg_reduce",
  final_p_dmg_red: "final_p_reduce",
  final_m_dmg_red: "final_m_reduce",
  pvp_p_dmg_red: "pvp_p_reduce",
  pvp_m_dmg_red: "pvp_m_reduce",
  pvp_final_p_dmg_add: "pvp_final_p_dmg",
  pvp_final_m_dmg_add: "pvp_final_m_dmg",
  pvp_final_p_dmg_red: "pvp_final_p_reduce",
  pvp_final_m_dmg_red: "pvp_final_m_reduce"
};

/**
 * ====================================================================================
 * ROX 全職業對照表 (四轉最終名稱 + Phase 2 主屬性/HP/SP係數設定)
 * 含舊版存檔代號相容轉換表 (LEGACY_JOB_MAP)
 */
// prettier-ignore
const JOB_DATABASE = [
  // ⚔️ 劍士系
  { id: "rune_knight_4th",   group: "⚔️ 劍士系", name: "盧恩龍爵 (騎士 / 盧恩)",       primaryStat: "str", atkType: "melee",  hpPerLvVit: 5.0,  spPerLvInt: 0.25 },
  { id: "royal_guard_4th",   group: "⚔️ 劍士系", name: "帝國聖衛軍 (十字軍 / 皇家)",   primaryStat: "str", atkType: "melee",  hpPerLvVit: 5.2,  spPerLvInt: 0.25 },
  // ✨ 服事系
  { id: "archbishop_4th",    group: "✨ 服事系", name: "樞機主教 (牧師 / 主教)",       primaryStat: "int", atkType: "magic",  hpPerLvVit: 2.2,  spPerLvInt: 0.35 },
  { id: "sura_4th",          group: "✨ 服事系", name: "聖裁者 (武僧 / 修羅)",         primaryStat: "str", atkType: "melee",  hpPerLvVit: 3.2,  spPerLvInt: 0.28 },
  // 🔮 魔法師系
  { id: "warlock_4th",       group: "🔮 魔法師系", name: "禁咒魔導士 (巫師 / 咒術)",   primaryStat: "int", atkType: "magic",  hpPerLvVit: 2.0,  spPerLvInt: 0.35 },
  { id: "sorcerer_4th",      group: "🔮 魔法師系", name: "元素支配者 (賢者 / 元素使)", primaryStat: "int", atkType: "magic",  hpPerLvVit: 2.1,  spPerLvInt: 0.35 },
  // 🗡️ 盜賊系
  { id: "guillotine_4th",    group: "🗡️ 盜賊系", name: "十字影武 (刺客 / 斬首)",       primaryStat: "str", atkType: "melee",  hpPerLvVit: 2.8,  spPerLvInt: 0.24 },
  { id: "shadow_chaser_4th", group: "🗡️ 盜賊系", name: "深淵追跡者 (流氓 / 逐影)",     primaryStat: "str", atkType: "melee",  hpPerLvVit: 2.8,  spPerLvInt: 0.25 },
  // 🏹 弓箭手系
  { id: "ranger_4th",        group: "🏹 弓箭手系", name: "風鷹狩獵者 (獵人 / 遊俠)",   primaryStat: "dex", atkType: "ranged", hpPerLvVit: 2.4,  spPerLvInt: 0.25 },
  { id: "minstrel_4th",      group: "🏹 弓箭手系", name: "天籟頌者 (詩人 / 樂師)",     primaryStat: "dex", atkType: "ranged", hpPerLvVit: 2.4,  spPerLvInt: 0.28 },
  { id: "wanderer_4th",      group: "🏹 弓箭手系", name: "樂之舞靈 (舞孃 / 浪姬)",     primaryStat: "dex", atkType: "ranged", hpPerLvVit: 2.4,  spPerLvInt: 0.28 },
  // ⚒️ 商人系
  { id: "mechanic_4th",      group: "⚒️ 商人系", name: "機甲神匠 (鐵匠 / 工匠)",       primaryStat: "str", atkType: "melee",  hpPerLvVit: 3.4,  spPerLvInt: 0.25 },
  { id: "genetic_4th",       group: "⚒️ 商人系", name: "生命締造者 (鍊金 / 基因)",     primaryStat: "str", atkType: "melee",  hpPerLvVit: 3.2,  spPerLvInt: 0.28 },
  // 🌟 擴充與特殊職業
  { id: "star_emperor_4th",  group: "🌟 擴充與特殊職業", name: "天帝 (跆拳 / 拳聖)",               primaryStat: "str", atkType: "melee",  hpPerLvVit: 3.0,  spPerLvInt: 0.25 },
  { id: "soul_linker_4th",   group: "🌟 擴充與特殊職業", name: "契靈士 (悟靈士 / 獵靈士)",         primaryStat: "int", atkType: "magic",  hpPerLvVit: 2.2,  spPerLvInt: 0.32 },
  { id: "ninja_male_4th",    group: "🌟 擴充與特殊職業", name: "蜃氣樓 (男忍 / 影狼 / 須佐)",       primaryStat: "str", atkType: "melee",  hpPerLvVit: 2.6,  spPerLvInt: 0.28 },
  { id: "ninja_female_4th",  group: "🌟 擴充與特殊職業", name: "不知火 (女忍 / 朧 / 月讀)",         primaryStat: "str", atkType: "melee",  hpPerLvVit: 2.6,  spPerLvInt: 0.28 },
  { id: "rebellion_4th",     group: "🌟 擴充與特殊職業", name: "夜行使 (神槍手 / 反叛者)",         primaryStat: "dex", atkType: "ranged", hpPerLvVit: 2.53, spPerLvInt: 0.25, testedHp: true },
  { id: "super_novice_4th",  group: "🌟 擴充與特殊職業", name: "終極初心者 (超級初心者)",         primaryStat: "str", atkType: "melee",  hpPerLvVit: 1.9,  spPerLvInt: 0.25 },
  { id: "summoner_4th",      group: "🌟 擴充與特殊職業", name: "魂靈師 (喵族 / 召喚師)",           primaryStat: "str", atkType: "melee",  hpPerLvVit: 1.8,  spPerLvInt: 0.24, testedHp: true, testedSp: true }
];

// prettier-ignore
const STAT_META = [
  { key: "str", name: "力量", short: "STR" },
  { key: "agi", name: "敏捷", short: "AGI" },
  { key: "vit", name: "體質", short: "VIT" },
  { key: "int", name: "智力", short: "INT" },
  { key: "dex", name: "靈巧", short: "DEX" },
  { key: "luk", name: "幸運", short: "LUK" }
];

// 舊版存檔代號自動相容轉換
// prettier-ignore
const LEGACY_JOB_MAP = {
  knight_lord: "rune_knight_4th",
  assassin_cross: "guillotine_4th",
  sniper: "ranger_4th",
  other: "super_novice_4th"
};

/**
 * ====================================================================================
 * ROX 官方標準主城附魔資料庫 (349條全詞條逐條編號完整版)
 * 順序：1~13 由低階至高階排序
 * 武器：以「雙手武器 (3/3)」Lv.1 基準值記錄 (單手自動乘 2/3、短劍 1/2、盾牌 1/3)
 * 防具：以「防具」Lv.1 基準值記錄
 * 飾品：以「飾品」Lv.1 基準值記錄
 */
// prettier-ignore
const CITY_ORDER = [
  { key: "prontera",   name: "1. 普隆德拉" },
  { key: "morroc",     name: "2. 夢羅克 (與艾音布羅克同階)" },
  { key: "einbroch",   name: "3. 艾音布羅克 (與夢羅克同階)" },
  { key: "izlude",     name: "4. 依斯魯得島 (與艾爾貝塔同階)" },
  { key: "alberta",    name: "5. 艾爾貝塔 (與依斯魯得島同階)" },
  { key: "payon",      name: "6. 斐揚" },
  { key: "geffen",     name: "7. 吉芬" },
  { key: "glast_heim", name: "8. 古城 (克雷斯特漢姆)" },
  { key: "comodo",     name: "9. 克魔島" },
  { key: "umbala",     name: "10. 汶巴拉" },
  { key: "juno",       name: "11. 朱諾" },
  { key: "rachel",     name: "12. 拉赫" },
  { key: "biolab",     name: "13. 生體實驗室" }
];

// prettier-ignore
const DEFAULT_MASTER_DB = {
  weapon: {
    prontera: {
      name: "1. 普隆德拉",
      affixes: {
        str: { name: "1. 力量 (STR)", base: 6, isPct: false },
        agi: { name: "2. 敏捷 (AGI)", base: 6, isPct: false },
        vit: { name: "3. 體質 (VIT)", base: 6, isPct: false },
        int: { name: "4. 智力 (INT)", base: 6, isPct: false },
        dex: { name: "5. 靈巧 (DEX)", base: 6, isPct: false },
        luk: { name: "6. 幸運 (LUK)", base: 6, isPct: false }
      }
    },
    morroc: {
      name: "2. 夢羅克",
      affixes: {
        p_atk:         { name: "1. 物理攻擊 (固定值)",     base: 54,  isPct: false },
        m_atk:         { name: "2. 魔法攻擊 (固定值)",     base: 54,  isPct: false },
        p_pen:         { name: "3. 物理防禦穿透 (固定值)", base: 54,  isPct: false },
        m_pen:         { name: "4. 魔法防禦穿透 (固定值)", base: 54,  isPct: false },
        p_dmg_add:     { name: "5. 物傷附加 (固定值)",     base: 162, isPct: false },
        m_dmg_add:     { name: "6. 魔傷附加 (固定值)",     base: 162, isPct: false },
        p_dmg_add_pct: { name: "7. 物傷附加 %",            base: 3.0, isPct: true },
        m_dmg_add_pct: { name: "8. 魔傷附加 %",            base: 3.0, isPct: true },
        crit_dmg:      { name: "9. 暴傷附加 %",            base: 3.6, isPct: true }
      }
    },
    einbroch: {
      name: "3. 艾音布羅克",
      affixes: {
        pvp_p_dmg_add:    { name: "1. PVP 物傷附加",       base: 54,  isPct: false },
        pvp_m_dmg_add:    { name: "2. PVP 魔傷附加",       base: 54,  isPct: false },
        pvp_final_p_dmg:  { name: "3. PVP 最終物傷附加 %", base: 0.9, isPct: true },
        pvp_final_m_dmg:  { name: "4. PVP 最終魔傷附加 %", base: 0.9, isPct: true },
        pvp_debuff_pen:   { name: "5. PVP 負面狀態穿透",   base: 0.9, isPct: false },
        pvp_debuff_boost: { name: "6. PVP 負面狀態增強",   base: 0.9, isPct: false },
        p_lifesteal:      { name: "7. 物理吸血 %",         base: 1.8, isPct: true },
        m_lifesteal:      { name: "8. 魔法吸血 %",         base: 1.8, isPct: true }
      }
    },
    izlude: {
      name: "4. 依斯魯得島",
      affixes: {
        race_angel:    { name: "1. 對天使系魔物增傷 %",  base: 3.0, isPct: true },
        race_demon:    { name: "2. 對惡魔系魔物增傷 %",  base: 3.0, isPct: true },
        race_formless: { name: "3. 對無形系魔物增傷 %",  base: 3.0, isPct: true },
        race_insect:   { name: "4. 對昆蟲系魔物增傷 %",  base: 3.0, isPct: true },
        race_fish:     { name: "5. 對魚貝系魔物增傷 %",  base: 3.0, isPct: true },
        race_human:    { name: "6. 對人形系魔物增傷 %",  base: 3.0, isPct: true },
        race_undead:   { name: "7. 對不死系魔物增傷 %",  base: 3.0, isPct: true },
        race_dragon:   { name: "8. 對龍族系魔物增傷 %",  base: 3.0, isPct: true },
        race_plant:    { name: "9. 對植物系魔物增傷 %",  base: 3.0, isPct: true },
        race_brute:    { name: "10. 對動物系魔物增傷 %", base: 3.0, isPct: true }
      }
    },
    alberta: {
      name: "5. 艾爾貝塔",
      affixes: {
        elem_tgt_neutral: { name: "1. 對無屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_fire:    { name: "2. 對火屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_water:   { name: "3. 對水屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_wind:    { name: "4. 對風屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_earth:   { name: "5. 對地屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_poison:  { name: "6. 對毒屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_holy:    { name: "7. 對聖屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_dark:    { name: "8. 對暗屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_ghost:   { name: "9. 對念屬性魔物增傷 %",    base: 3.0, isPct: true },
        elem_tgt_undead:  { name: "10. 對不死屬性魔物增傷 %", base: 3.0, isPct: true },
        final_p_dmg:      { name: "11. 最終物傷附加 %",       base: 2.4, isPct: true },
        final_m_dmg:      { name: "12. 最終魔傷附加 %",       base: 2.4, isPct: true }
      }
    },
    payon: {
      name: "6. 斐揚",
      affixes: {
        p_atk:     { name: "1. 物理攻擊 (固定值)",     base: 90,  isPct: false },
        m_atk:     { name: "2. 魔法攻擊 (固定值)",     base: 90,  isPct: false },
        p_pen:     { name: "3. 物理防禦穿透 (固定值)", base: 90,  isPct: false },
        m_pen:     { name: "4. 魔法防禦穿透 (固定值)", base: 90,  isPct: false },
        p_dmg_add: { name: "5. 物傷附加 (固定值)",     base: 360, isPct: false },
        m_dmg_add: { name: "6. 魔傷附加 (固定值)",     base: 360, isPct: false },
        str:       { name: "7. 力量 (STR)",            base: 15,  isPct: false },
        agi:       { name: "8. 敏捷 (AGI)",            base: 15,  isPct: false },
        int:       { name: "9. 智力 (INT)",            base: 15,  isPct: false },
        dex:       { name: "10. 靈巧 (DEX)",           base: 15,  isPct: false },
        luk:       { name: "11. 幸運 (LUK)",           base: 15,  isPct: false },
        vit:       { name: "12. 體質 (VIT)",           base: 15,  isPct: false },
        crit_dmg:  { name: "13. 暴傷附加 %",           base: 5.4, isPct: true }
      }
    },
    geffen: {
      name: "7. 吉芬",
      affixes: {
        p_atk_pct:   { name: "1. 物理攻擊 %",     base: 3.6, isPct: true },
        m_atk_pct:   { name: "2. 魔法攻擊 %",     base: 3.6, isPct: true },
        heal_bonus:  { name: "3. 治療加成 %",     base: 3.6, isPct: true },
        crit_dmg:    { name: "4. 暴傷附加 %",     base: 7.2, isPct: true },
        p_lifesteal: { name: "5. 物理吸血 %",     base: 3.6, isPct: true },
        m_lifesteal: { name: "6. 魔法吸血 %",     base: 3.6, isPct: true },
        final_pen:   { name: "7. 最終物防穿透 %", base: 3.6, isPct: true },
        final_m_pen: { name: "8. 最終魔防穿透 %", base: 3.6, isPct: true },
        final_p_dmg: { name: "9. 最終物傷附加 %", base: 3.6, isPct: true },
        final_m_dmg: { name: "10. 最終魔傷附加 %", base: 3.6, isPct: true }
      }
    },
    glast_heim: {
      name: "8. 古城 (克雷斯特漢姆)",
      affixes: {
        pvp_p_dmg_add:   { name: "1. PVP 物傷附加",       base: 126,  isPct: false },
        pvp_m_dmg_add:   { name: "2. PVP 魔傷附加",       base: 126,  isPct: false },
        pvp_final_p_dmg: { name: "3. PVP 最終物傷附加 %", base: 2.1,  isPct: true },
        pvp_final_m_dmg: { name: "4. PVP 最終魔傷附加 %", base: 2.1,  isPct: true },
        str_pct:         { name: "5. 力量 %",             base: 1.68, isPct: true },
        agi_pct:         { name: "6. 敏捷 %",             base: 1.68, isPct: true },
        vit_pct:         { name: "7. 體質 %",             base: 1.68, isPct: true },
        int_pct:         { name: "8. 智力 %",             base: 1.68, isPct: true },
        dex_pct:         { name: "9. 靈巧 %",             base: 1.68, isPct: true },
        luk_pct:         { name: "10. 幸運 %",            base: 1.68, isPct: true },
        p_dmg_add_pct:   { name: "11. 物傷附加 %",        base: 6.99, isPct: true, grip: { dagger: 3.49 } },
        m_dmg_add_pct:   { name: "12. 魔傷附加 %",        base: 6.99, isPct: true, grip: { dagger: 3.49 } }
      }
    },
    comodo: {
      name: "9. 克魔島",
      affixes: {
        pvp_final_p_dmg: { name: "1. PVP 最終物傷附加 %", base: 2.4, isPct: true },
        pvp_final_m_dmg: { name: "2. PVP 最終魔傷附加 %", base: 2.4, isPct: true },
        pvp_p_dmg_add:   { name: "3. PVP 物傷附加",       base: 144, isPct: false },
        pvp_m_dmg_add:   { name: "4. PVP 魔傷附加",       base: 144, isPct: false },
        crit_dmg:        { name: "5. 暴傷附加 %",         base: 9.6, isPct: true },
        str:             { name: "6. 力量 (STR)",         base: 24,  isPct: false },
        dex:             { name: "7. 靈巧 (DEX)",         base: 24,  isPct: false },
        int:             { name: "8. 智力 (INT)",         base: 24,  isPct: false },
        agi:             { name: "9. 敏捷 (AGI)",         base: 24,  isPct: false },
        final_pen:       { name: "10. 最終物防穿透 %",    base: 4.8, isPct: true },
        final_m_pen:     { name: "11. 最終魔防穿透 %",    base: 4.8, isPct: true },
        final_p_dmg:     { name: "12. 最終物傷附加 %",    base: 4.8, isPct: true },
        final_m_dmg:     { name: "13. 最終魔傷附加 %",    base: 4.8, isPct: true },
        luk:             { name: "14. 幸運 (LUK)",        base: 24,  isPct: false }
      }
    },
    umbala: {
      name: "10. 汶巴拉",
      affixes: {
        final_p_dmg: { name: "1. 最終物傷附加 %", base: 5.4,  isPct: true },
        final_m_dmg: { name: "2. 最終魔傷附加 %", base: 5.4,  isPct: true },
        p_dmg_add:   { name: "3. 物傷附加",       base: 1296, isPct: false },
        m_dmg_add:   { name: "4. 魔傷附加",       base: 1296, isPct: false },
        crit_dmg:    { name: "5. 暴傷附加 %",     base: 10.8, isPct: true },
        final_pen:   { name: "6. 最終物防穿透 %", base: 5.4,  isPct: true },
        final_m_pen: { name: "7. 最終魔防穿透 %", base: 5.4,  isPct: true }
      }
    },
    juno: {
      name: "11. 朱諾",
      affixes: {
        pvp_final_p_dmg:  { name: "1. PVP 最終物傷附加 %", base: 3.0, isPct: true },
        pvp_final_m_dmg:  { name: "2. PVP 最終魔傷附加 %", base: 3.0, isPct: true },
        pvp_p_dmg_add:    { name: "3. PVP 物傷附加",       base: 180, isPct: false },
        pvp_m_dmg_add:    { name: "4. PVP 魔傷附加",       base: 180, isPct: false },
        p_dmg_add_pct:    { name: "5. 物傷附加 %",         base: 10,  isPct: true, grip: { "1H": 6.8, shield: 3.4 } },
        pvp_debuff_pen:   { name: "6. PVP 負面狀態穿透",   base: 3.0, isPct: false },
        pvp_debuff_boost: { name: "7. PVP 負面狀態增強",   base: 3.0, isPct: false },
        m_dmg_add_pct:    { name: "8. 魔傷附加 %",         base: 10,  isPct: true, grip: { "1H": 6.8, shield: 3.4 } }
      }
    },
    rachel: {
      name: "12. 拉赫",
      affixes: {
        final_p_dmg: { name: "1. 最終物傷附加 %",  base: 7.2,  isPct: true },
        final_m_dmg: { name: "2. 最終魔傷附加 %",  base: 7.2,  isPct: true },
        crit_dmg:    { name: "3. 暴傷附加 %",      base: 14.4, isPct: true },
        final_pen:   { name: "4. 最終物防穿透 %",  base: 7.2,  isPct: true },
        final_m_pen: { name: "5. 最終魔防穿透 %",  base: 7.2,  isPct: true },
        p_atk_pct:   { name: "6. 物理攻擊 %",      base: 7.2,  isPct: true },
        m_atk_pct:   { name: "7. 魔法攻擊 %",      base: 7.2,  isPct: true },
        p_lifesteal: { name: "8. 物理吸血 %",      base: 7.2,  isPct: true },
        m_lifesteal: { name: "9. 魔法吸血 %",      base: 7.2,  isPct: true },
        p_dmg_add:   { name: "10. 物傷附加",       base: 1944, isPct: false },
        m_dmg_add:   { name: "11. 魔傷附加",       base: 1944, isPct: false }
      }
    },
    biolab: {
      name: "13. 生體實驗室",
      affixes: {
        pvp_final_m_dmg:  { name: "1. PVP 最終魔傷附加 %", base: 3.6, isPct: true },
        pvp_final_p_dmg:  { name: "2. PVP 最終物傷附加 %", base: 3.6, isPct: true },
        pvp_debuff_boost: { name: "3. PVP 負面狀態增強",   base: 3.6, isPct: false },
        pvp_debuff_pen:   { name: "4. PVP 負面狀態穿透",   base: 3.6, isPct: false },
        p_dmg_add_pct:    { name: "5. 物傷附加 %",         base: 12,  isPct: true },
        m_dmg_add_pct:    { name: "6. 魔傷附加 %",         base: 12,  isPct: true },
        heal_bonus:       { name: "7. 治療加成 %",         base: 7.2, isPct: true }
      }
    }
  },
  armor: {
    prontera: {
      name: "1. 普隆德拉",
      affixes: {
        str: { name: "1. 力量 (STR)", base: 2, isPct: false },
        agi: { name: "2. 敏捷 (AGI)", base: 2, isPct: false },
        vit: { name: "3. 體質 (VIT)", base: 2, isPct: false },
        int: { name: "4. 智力 (INT)", base: 2, isPct: false },
        dex: { name: "5. 靈巧 (DEX)", base: 2, isPct: false },
        luk: { name: "6. 幸運 (LUK)", base: 2, isPct: false }
      }
    },
    morroc: {
      name: "2. 夢羅克",
      affixes: {
        max_hp:       { name: "1. 最大 HP",    base: 1080, isPct: false },
        max_sp:       { name: "2. 最大 SP",    base: 90,   isPct: false },
        p_def:        { name: "3. 物理防禦",   base: 18,   isPct: false },
        m_def:        { name: "4. 魔法防禦",   base: 18,   isPct: false },
        p_dmg_reduce: { name: "5. 物傷減免",   base: 54,   isPct: false },
        m_dmg_reduce: { name: "6. 魔傷減免",   base: 54,   isPct: false },
        p_reduce_pct: { name: "7. 物傷減免 %", base: 1.5,  isPct: true },
        m_reduce_pct: { name: "8. 魔傷減免 %", base: 1.5,  isPct: true }
      }
    },
    einbroch: {
      name: "3. 艾音布羅克",
      affixes: {
        pvp_p_reduce:       { name: "1. PVP 物傷減免",       base: 18,   isPct: false },
        pvp_m_reduce:       { name: "2. PVP 魔傷減免",       base: 18,   isPct: false },
        pvp_final_p_reduce: { name: "3. PVP 最終物傷減免 %", base: 0.45, isPct: true },
        pvp_final_m_reduce: { name: "4. PVP 最終魔傷減免 %", base: 0.45, isPct: true },
        crit_dmg_reduce:    { name: "5. 暴傷減免 %",         base: 1.2,  isPct: true },
        final_p_def:        { name: "6. 最終物防效果 %",     base: 0.6,  isPct: true },
        final_m_def:        { name: "7. 最終魔防效果 %",     base: 0.6,  isPct: true },
        max_hp_pct:         { name: "8. 最大 HP %",          base: 1.2,  isPct: true },
        max_sp_pct:         { name: "9. 最大 SP %",          base: 1.2,  isPct: true }
      }
    },
    izlude: {
      name: "4. 依斯魯得島",
      affixes: {
        race_red_angel:    { name: "1. 受天使系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_demon:    { name: "2. 受惡魔系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_formless: { name: "3. 受無形系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_insect:   { name: "4. 受昆蟲系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_fish:     { name: "5. 受魚貝系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_human:    { name: "6. 受人形系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_undead:   { name: "7. 受不死系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_dragon:   { name: "8. 受龍族系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_plant:    { name: "9. 受植物系魔物減傷 %",  base: 1.0, isPct: true },
        race_red_brute:    { name: "10. 受動物系魔物減傷 %", base: 1.0, isPct: true }
      }
    },
    alberta: {
      name: "5. 艾爾貝塔",
      affixes: {
        elem_red_neutral: { name: "1. 受無屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_fire:    { name: "2. 受火屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_water:   { name: "3. 受水屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_wind:    { name: "4. 受風屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_earth:   { name: "5. 受地屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_poison:  { name: "6. 受毒屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_holy:    { name: "7. 受聖屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_dark:    { name: "8. 受暗屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_ghost:   { name: "9. 受念屬性魔物減傷 %",    base: 1.0, isPct: true },
        elem_red_undead:  { name: "10. 受不死屬性魔物減傷 %", base: 1.0, isPct: true }
      }
    },
    payon: {
      name: "6. 斐揚",
      affixes: {
        max_hp:       { name: "1. 最大 HP",      base: 2400, isPct: false },
        max_sp:       { name: "2. 最大 SP",      base: 150,  isPct: false },
        p_def:        { name: "3. 物理防禦",     base: 30,   isPct: false },
        m_def:        { name: "4. 魔法防禦",     base: 30,   isPct: false },
        p_dmg_reduce: { name: "5. 物傷減免",     base: 120,  isPct: false },
        m_dmg_reduce: { name: "6. 魔傷減免",     base: 120,  isPct: false },
        str:          { name: "7. 力量 (STR)",   base: 5,    isPct: false },
        vit:          { name: "8. 體質 (VIT)",   base: 5,    isPct: false },
        int:          { name: "9. 智力 (INT)",   base: 5,    isPct: false },
        luk:          { name: "10. 幸運 (LUK)",  base: 5,    isPct: false },
        dex:          { name: "11. 靈巧 (DEX)",  base: 5,    isPct: false },
        agi:          { name: "12. 敏捷 (AGI)",  base: 5,    isPct: false }
      }
    },
    geffen: {
      name: "7. 吉芬",
      affixes: {
        max_hp_pct:         { name: "1. 最大 HP %",        base: 2.4, isPct: true },
        max_sp_pct:         { name: "2. 最大 SP %",        base: 2.4, isPct: true },
        heal_receive_bonus: { name: "3. 接受治療加成 %",   base: 1.2, isPct: true },
        crit_dmg_reduce:    { name: "4. 暴傷減免 %",       base: 2.4, isPct: true },
        hp_regen_pct:       { name: "5. 每5秒恢復HP %",    base: 0.6, isPct: true },
        sp_regen_pct:       { name: "6. 每5秒恢復SP %",    base: 0.6, isPct: true },
        final_p_def:        { name: "7. 最終物防效果 %",   base: 1.2, isPct: true },
        final_m_def:        { name: "8. 最終魔防效果 %",   base: 1.2, isPct: true },
        final_p_reduce:     { name: "9. 最終物傷減免 %",   base: 1.2, isPct: true },
        final_m_reduce:     { name: "10. 最終魔傷減免 %",  base: 1.2, isPct: true }
      }
    },
    glast_heim: {
      name: "8. 古城 (克雷斯特漢姆)",
      affixes: {
        pvp_p_reduce:       { name: "1. PVP 物傷減免",       base: 42,   isPct: false },
        pvp_m_reduce:       { name: "2. PVP 魔傷減免",       base: 42,   isPct: false },
        pvp_final_p_reduce: { name: "3. PVP 最終物傷減免 %", base: 0.7,  isPct: true },
        pvp_final_m_reduce: { name: "4. PVP 最終魔傷減免 %", base: 0.7,  isPct: true },
        str_pct:            { name: "5. 力量 %",             base: 0.56, isPct: true },
        agi_pct:            { name: "6. 敏捷 %",             base: 0.56, isPct: true },
        vit_pct:            { name: "7. 體質 %",             base: 0.56, isPct: true },
        int_pct:            { name: "8. 智力 %",             base: 0.56, isPct: true },
        dex_pct:            { name: "9. 靈巧 %",             base: 0.56, isPct: true },
        luk_pct:            { name: "10. 幸運 %",            base: 0.56, isPct: true },
        p_reduce_pct:       { name: "11. 物傷減免 %",        base: 3.5,  isPct: true },
        m_reduce_pct:       { name: "12. 魔傷減免 %",        base: 3.5,  isPct: true }
      }
    },
    comodo: {
      name: "9. 克魔島",
      affixes: {
        final_p_def:        { name: "1. 最終物防效果 %",     base: 1.6, isPct: true },
        final_m_def:        { name: "2. 最終魔防效果 %",     base: 1.6, isPct: true },
        pvp_p_reduce:       { name: "3. PVP 物傷減免",       base: 48,  isPct: false },
        pvp_m_reduce:       { name: "4. PVP 魔傷減免",       base: 48,  isPct: false },
        pvp_final_p_reduce: { name: "5. PVP 最終物傷減免 %", base: 1.2, isPct: true },
        pvp_final_m_reduce: { name: "6. PVP 最終魔傷減免 %", base: 1.2, isPct: true },
        vit:                { name: "7. 體質 (VIT)",         base: 8,   isPct: false },
        str:                { name: "8. 力量 (STR)",         base: 8,   isPct: false },
        int:                { name: "9. 智力 (INT)",         base: 8,   isPct: false },
        dex:                { name: "10. 靈巧 (DEX)",        base: 8,   isPct: false },
        agi:                { name: "11. 敏捷 (AGI)",        base: 8,   isPct: false },
        luk:                { name: "12. 幸運 (LUK)",        base: 8,   isPct: false }
      }
    },
    umbala: {
      name: "10. 汶巴拉",
      affixes: {
        final_p_def:       { name: "1. 最終物防效果 %",   base: 1.8, isPct: true },
        final_m_def:       { name: "2. 最終魔防效果 %",   base: 1.8, isPct: true },
        p_dmg_reduce:      { name: "3. 物傷減免",         base: 432, isPct: false },
        m_dmg_reduce:      { name: "4. 魔傷減免",         base: 432, isPct: false },
        final_p_reduce:    { name: "5. 最終物傷減免 %",   base: 1.8, isPct: true },
        final_m_reduce:    { name: "6. 最終魔傷減免 %",   base: 1.8, isPct: true },
        pvp_debuff_reduce: { name: "7. PVP 負面狀態減免", base: 0.9, isPct: false },
        pvp_debuff_resist: { name: "8. PVP 負面狀態抵抗", base: 0.9, isPct: false },
        final_anti_crit:   { name: "9. 最終防暴 %",       base: 1.8, isPct: true },
        final_hit:         { name: "10. 最終命中 %",      base: 1.8, isPct: true }
      }
    },
    juno: {
      name: "11. 朱諾",
      affixes: {
        final_p_def:        { name: "1. 最終物防效果 %",     base: 2.0, isPct: true },
        final_m_def:        { name: "2. 最終魔防效果 %",     base: 2.0, isPct: true },
        pvp_final_p_reduce: { name: "3. PVP 最終物傷減免 %", base: 1.5, isPct: true },
        pvp_final_m_reduce: { name: "4. PVP 最終魔傷減免 %", base: 1.5, isPct: true },
        final_p_reduce:     { name: "5. 最終物傷減免 %",     base: 2.0, isPct: true },
        final_m_reduce:     { name: "6. 最終魔傷減免 %",     base: 2.0, isPct: true },
        pvp_debuff_reduce:  { name: "7. PVP 負面狀態減免",   base: 1.0, isPct: false },
        pvp_debuff_resist:  { name: "8. PVP 負面狀態抵抗",   base: 1.0, isPct: false },
        final_anti_crit:    { name: "9. 最終防暴 %",         base: 2.0, isPct: true },
        final_hit:          { name: "10. 最終命中 %",        base: 2.0, isPct: true }
      }
    },
    rachel: {
      name: "12. 拉赫",
      affixes: {
        str:     { name: "1. 力量 (STR)",  base: 12,   isPct: false },
        int:     { name: "2. 智力 (INT)",  base: 12,   isPct: false },
        dex:     { name: "3. 靈巧 (DEX)",  base: 12,   isPct: false },
        agi:     { name: "4. 敏捷 (AGI)",  base: 12,   isPct: false },
        luk:     { name: "5. 幸運 (LUK)",  base: 12,   isPct: false },
        vit:     { name: "6. 體質 (VIT)",  base: 12,   isPct: false },
        str_pct: { name: "7. 力量 %",      base: 0.96, isPct: true },
        agi_pct: { name: "8. 敏捷 %",      base: 0.96, isPct: true },
        int_pct: { name: "9. 智力 %",      base: 0.96, isPct: true },
        dex_pct: { name: "10. 靈巧 %",     base: 0.96, isPct: true },
        luk_pct: { name: "11. 幸運 %",     base: 0.96, isPct: true },
        vit_pct: { name: "12. 體質 %",     base: 0.96, isPct: true }
      }
    },
    biolab: {
      name: "13. 生體實驗室",
      affixes: {
        final_p_def:        { name: "1. 最終物防效果 %",     base: 2.4, isPct: true },
        final_m_def:        { name: "2. 最終魔防效果 %",     base: 2.4, isPct: true },
        crit_dmg_reduce:    { name: "3. 暴傷減免 %",         base: 4.8, isPct: true },
        pvp_final_p_reduce: { name: "4. PVP 最終物傷減免 %", base: 1.8, isPct: true },
        pvp_final_m_reduce: { name: "5. PVP 最終魔傷減免 %", base: 1.8, isPct: true },
        final_p_reduce:     { name: "6. 最終物傷減免 %",     base: 2.4, isPct: true },
        final_m_reduce:     { name: "7. 最終魔傷減免 %",     base: 2.4, isPct: true },
        pvp_debuff_reduce:  { name: "8. PVP 負面狀態減免",   base: 1.2, isPct: false },
        pvp_debuff_resist:  { name: "9. PVP 負面狀態抵抗",   base: 1.2, isPct: false }
      }
    }
  },
  accessory: {
    prontera: {
      name: "1. 普隆德拉",
      affixes: {
        str: { name: "1. 力量 (STR)", base: 2, isPct: false },
        agi: { name: "2. 敏捷 (AGI)", base: 2, isPct: false },
        vit: { name: "3. 體質 (VIT)", base: 2, isPct: false },
        int: { name: "4. 智力 (INT)", base: 2, isPct: false },
        dex: { name: "5. 靈巧 (DEX)", base: 2, isPct: false },
        luk: { name: "6. 幸運 (LUK)", base: 2, isPct: false }
      }
    },
    morroc: {
      name: "2. 夢羅克",
      affixes: {
        aspd_pts:      { name: "1. 攻速點數",      base: 18,   isPct: false },
        haste_pts:     { name: "2. 急速點數",      base: 18,   isPct: false },
        hit_pts:       { name: "3. 命中點數",      base: 18,   isPct: false },
        flee_pts:      { name: "4. 閃避點數",      base: 18,   isPct: false },
        crit_pts:      { name: "5. 暴擊點數",      base: 18,   isPct: false },
        anti_crit_pts: { name: "6. 防暴點數",      base: 18,   isPct: false },
        debuff_reduce: { name: "7. 負面狀態減免",  base: 0.75, isPct: false },
        debuff_resist: { name: "8. 負面狀態抵抗",  base: 0.75, isPct: false },
        debuff_pen:    { name: "9. 負面狀態穿透",  base: 0.75, isPct: false },
        debuff_boost:  { name: "10. 負面狀態增強", base: 0.75, isPct: false }
      }
    },
    einbroch: {
      name: "3. 艾音布羅克",
      affixes: {
        pvp_debuff_reduce:  { name: "1. PVP 負面狀態減免",   base: 0.3,  isPct: false },
        pvp_debuff_resist:  { name: "2. PVP 負面狀態抵抗",   base: 0.3,  isPct: false },
        pvp_final_p_dmg:    { name: "3. PVP 最終物傷附加 %", base: 0.3,  isPct: true },
        pvp_final_m_dmg:    { name: "4. PVP 最終魔傷附加 %", base: 0.3,  isPct: true },
        pvp_final_p_reduce: { name: "5. PVP 最終物傷減免 %", base: 0.45, isPct: true },
        pvp_final_m_reduce: { name: "6. PVP 最終魔傷減免 %", base: 0.45, isPct: true },
        p_reflect:          { name: "7. 物理傷害反彈 %",     base: 0.6,  isPct: true },
        m_reflect:          { name: "8. 魔法傷害反彈 %",     base: 0.6,  isPct: true }
      }
    },
    izlude: {
      name: "4. 依斯魯得島",
      affixes: {
        size_large:   { name: "1. 對大體型魔物增傷 %",  base: 1.0, isPct: true },
        size_medium:  { name: "2. 對中體型魔物增傷 %",  base: 1.0, isPct: true },
        size_small:   { name: "3. 對小體型魔物增傷 %",  base: 1.0, isPct: true },
        elem_fire:    { name: "4. 火屬性增強 %",        base: 1.0, isPct: true },
        elem_water:   { name: "5. 水屬性增強 %",        base: 1.0, isPct: true },
        elem_wind:    { name: "6. 風屬性增強 %",        base: 1.0, isPct: true },
        elem_earth:   { name: "7. 地屬性增強 %",        base: 1.0, isPct: true },
        elem_poison:  { name: "8. 毒屬性增強 %",        base: 1.0, isPct: true },
        elem_holy:    { name: "9. 聖屬性增強 %",        base: 1.0, isPct: true },
        elem_ghost:   { name: "10. 念屬性增強 %",       base: 1.0, isPct: true },
        elem_undead:  { name: "11. 不死屬性增強 %",     base: 1.0, isPct: true },
        elem_dark:    { name: "12. 暗屬性增強 %",       base: 1.0, isPct: true },
        elem_neutral: { name: "13. 無屬性增強 %",       base: 1.0, isPct: true }
      }
    },
    alberta: {
      name: "5. 艾爾貝塔",
      affixes: {
        aspd_pct:      { name: "1. 攻速提升 %",  base: 1.6, isPct: true },
        haste_pct:     { name: "2. 急速提升 %",  base: 1.6, isPct: true },
        hit_pct:       { name: "3. 命中 %",      base: 1.6, isPct: true },
        flee_pct:      { name: "4. 閃避 %",      base: 1.6, isPct: true },
        crit_pct:      { name: "5. 暴擊 %",      base: 1.6, isPct: true },
        anti_crit_pct: { name: "6. 防暴 %",      base: 1.6, isPct: true },
        p_def_pct:     { name: "7. 物理防禦 %",  base: 1.6, isPct: true },
        m_def_pct:     { name: "8. 魔法防禦 %",  base: 1.6, isPct: true },
        p_pen_pct:     { name: "9. 物理穿透 %",  base: 1.6, isPct: true },
        m_pen_pct:     { name: "10. 魔法穿透 %", base: 1.6, isPct: true }
      }
    },
    payon: {
      name: "6. 斐揚",
      affixes: {
        aspd_pts:      { name: "1. 攻速點數",      base: 30, isPct: false },
        haste_pts:     { name: "2. 急速點數",      base: 30, isPct: false },
        hit_pts:       { name: "3. 命中點數",      base: 30, isPct: false },
        flee_pts:      { name: "4. 閃避點數",      base: 30, isPct: false },
        crit_pts:      { name: "5. 暴擊點數",      base: 30, isPct: false },
        anti_crit_pts: { name: "6. 防暴點數",      base: 30, isPct: false },
        agi:           { name: "7. 敏捷 (AGI)",    base: 5,  isPct: false },
        vit:           { name: "8. 體質 (VIT)",    base: 5,  isPct: false },
        dex:           { name: "9. 靈巧 (DEX)",    base: 5,  isPct: false },
        luk:           { name: "10. 幸運 (LUK)",   base: 5,  isPct: false },
        str:           { name: "11. 力量 (STR)",   base: 5,  isPct: false },
        int:           { name: "12. 智力 (INT)",   base: 5,  isPct: false }
      }
    },
    geffen: {
      name: "7. 吉芬",
      affixes: {
        final_aspd:      { name: "1. 最終攻速 %",      base: 6.0, isPct: true },
        final_haste:     { name: "2. 最終急速 %",      base: 0.6, isPct: true },
        p_reflect:       { name: "3. 物理傷害反彈 %",  base: 1.2, isPct: true },
        m_reflect:       { name: "4. 魔法傷害反彈 %",  base: 1.2, isPct: true },
        debuff_resist:   { name: "5. 負面狀態抵抗",    base: 1.5, isPct: false },
        debuff_reduce:   { name: "6. 負面狀態減免",    base: 1.5, isPct: false },
        final_hit:       { name: "7. 最終命中 %",      base: 1.2, isPct: true },
        final_flee:      { name: "8. 最終閃避 %",      base: 1.2, isPct: true },
        final_crit:      { name: "9. 最終暴擊 %",      base: 1.2, isPct: true },
        final_anti_crit: { name: "10. 最終防暴 %",     base: 1.2, isPct: true },
        debuff_boost:    { name: "11. 負面狀態增強",   base: 1.5, isPct: false },
        debuff_pen:      { name: "12. 負面狀態穿透",   base: 1.5, isPct: false },
        crit_dmg:        { name: "13. 暴傷附加 %",     base: 2.4, isPct: true },
        final_pen:       { name: "14. 最終物防穿透 %", base: 1.2, isPct: true },
        final_m_pen:     { name: "15. 最終魔防穿透 %", base: 1.2, isPct: true }
      }
    },
    glast_heim: {
      name: "8. 古城 (克雷斯特漢姆)",
      affixes: {
        pvp_p_dmg_add:      { name: "1. PVP 物傷附加",       base: 42,  isPct: false },
        pvp_m_dmg_add:      { name: "2. PVP 魔傷附加",       base: 42,  isPct: false },
        pvp_p_reduce:       { name: "3. PVP 物傷減免",       base: 42,  isPct: false },
        pvp_m_reduce:       { name: "4. PVP 魔傷減免",       base: 42,  isPct: false },
        pvp_debuff_reduce:  { name: "5. PVP 負面狀態減免",   base: 0.7, isPct: false },
        pvp_debuff_resist:  { name: "6. PVP 負面狀態抵抗",   base: 0.7, isPct: false },
        pvp_final_p_dmg:    { name: "7. PVP 最終物傷附加 %", base: 0.7, isPct: true },
        pvp_final_m_dmg:    { name: "8. PVP 最終魔傷附加 %", base: 0.7, isPct: true },
        pvp_final_p_reduce: { name: "9. PVP 最終物傷減免 %", base: 0.7, isPct: true },
        pvp_final_m_reduce: { name: "10. PVP 最終魔傷減免 %", base: 0.7, isPct: true },
        pvp_debuff_boost:   { name: "11. PVP 負面狀態增強",  base: 0.7, isPct: false },
        pvp_debuff_pen:     { name: "12. PVP 負面狀態穿透",  base: 0.7, isPct: false }
      }
    },
    comodo: {
      name: "9. 克魔島",
      affixes: {
        pvp_final_p_dmg:    { name: "1. PVP 最終物傷附加 %",  base: 0.8, isPct: true },
        pvp_final_m_dmg:    { name: "2. PVP 最終魔傷附加 %",  base: 0.8, isPct: true },
        pvp_final_p_reduce: { name: "3. PVP 最終物傷減免 %",  base: 1.2, isPct: true },
        pvp_final_m_reduce: { name: "4. PVP 最終魔傷減免 %",  base: 1.2, isPct: true },
        pvp_p_reduce:       { name: "5. PVP 物傷減免",        base: 48,  isPct: false },
        pvp_m_reduce:       { name: "6. PVP 魔傷減免",        base: 48,  isPct: false },
        pvp_p_dmg_add:      { name: "7. PVP 物傷附加",        base: 48,  isPct: false },
        pvp_m_dmg_add:      { name: "8. PVP 魔傷附加",        base: 48,  isPct: false },
        elem_fire:          { name: "9. 火屬性增強 %",        base: 2.0, isPct: true },
        elem_water:         { name: "10. 水屬性增強 %",       base: 2.0, isPct: true },
        elem_wind:          { name: "11. 風屬性增強 %",       base: 2.0, isPct: true },
        elem_earth:         { name: "12. 地屬性增強 %",       base: 2.0, isPct: true },
        elem_poison:        { name: "13. 毒屬性增強 %",       base: 2.0, isPct: true },
        elem_holy:          { name: "14. 聖屬性增強 %",       base: 2.0, isPct: true },
        elem_ghost:         { name: "15. 念屬性增強 %",       base: 2.0, isPct: true },
        elem_undead:        { name: "16. 不死屬性增強 %",     base: 2.0, isPct: true },
        elem_dark:          { name: "17. 暗屬性增強 %",       base: 2.0, isPct: true },
        elem_neutral:       { name: "18. 無屬性增強 %",       base: 2.0, isPct: true }
      }
    },
    umbala: {
      name: "10. 汶巴拉",
      affixes: {
        race_angel:    { name: "1. 對天使系魔物增傷 %",   base: 2.25, isPct: true },
        race_demon:    { name: "2. 對惡魔系魔物增傷 %",   base: 2.25, isPct: true },
        race_formless: { name: "3. 對無形系魔物增傷 %",   base: 2.25, isPct: true },
        race_insect:   { name: "4. 對昆蟲系魔物增傷 %",   base: 2.25, isPct: true },
        race_fish:     { name: "5. 對魚貝系魔物增傷 %",   base: 2.25, isPct: true },
        race_human:    { name: "6. 對人形系魔物增傷 %",   base: 2.25, isPct: true },
        race_undead:   { name: "7. 對不死系魔物增傷 %",   base: 2.25, isPct: true },
        final_hit:     { name: "8. 最終命中 %",           base: 1.8,  isPct: true },
        final_crit:    { name: "9. 最終暴擊 %",           base: 1.8,  isPct: true },
        race_brute:    { name: "10. 對動物系魔物增傷 %",  base: 2.25, isPct: true },
        size_large:    { name: "11. 對大體型魔物增傷 %",  base: 2.25, isPct: true },
        size_medium:   { name: "12. 對中體型魔物增傷 %",  base: 2.25, isPct: true },
        size_small:    { name: "13. 對小體型魔物增傷 %",  base: 2.25, isPct: true },
        final_pen:     { name: "14. 最終物防穿透 %",      base: 1.8,  isPct: true },
        final_m_pen:   { name: "15. 最終魔防穿透 %",      base: 1.8,  isPct: true },
        crit_dmg:      { name: "16. 暴傷附加 %",          base: 3.6,  isPct: true }
      }
    },
    juno: {
      name: "11. 朱諾",
      affixes: {
        pvp_debuff_reduce: { name: "1. PVP 負面狀態減免",  base: 1.0,  isPct: false },
        pvp_debuff_resist: { name: "2. PVP 負面狀態抵抗",  base: 1.0,  isPct: false },
        pvp_debuff_pen:    { name: "3. PVP 負面狀態穿透",  base: 1.0,  isPct: false },
        pvp_debuff_boost:  { name: "4. PVP 負面狀態增強",  base: 1.0,  isPct: false },
        elem_res_neutral:  { name: "5. 無屬性抵抗 %",      base: 6.75, isPct: true },
        elem_res_fire:     { name: "6. 火屬性抵抗 %",      base: 6.75, isPct: true },
        elem_res_water:    { name: "7. 水屬性抵抗 %",      base: 6.75, isPct: true },
        elem_res_wind:     { name: "8. 風屬性抵抗 %",      base: 6.75, isPct: true },
        elem_res_earth:    { name: "9. 地屬性抵抗 %",      base: 6.75, isPct: true },
        elem_res_poison:   { name: "10. 毒屬性抵抗 %",     base: 6.75, isPct: true },
        elem_res_holy:     { name: "11. 聖屬性抵抗 %",     base: 6.75, isPct: true },
        elem_res_ghost:    { name: "12. 念屬性抵抗 %",     base: 6.75, isPct: true },
        elem_res_dark:     { name: "13. 暗屬性抵抗 %",     base: 6.75, isPct: true },
        elem_res_undead:   { name: "14. 不死屬性抵抗 %",   base: 6.75, isPct: true }
      }
    },
    rachel: {
      name: "12. 拉赫",
      affixes: {
        final_p_dmg:  { name: "1. 最終物傷附加 %",  base: 2.4, isPct: true },
        final_m_dmg:  { name: "2. 最終魔傷附加 %",  base: 2.4, isPct: true },
        elem_fire:    { name: "3. 火屬性增強 %",    base: 3.0, isPct: true },
        elem_water:   { name: "4. 水屬性增強 %",    base: 3.0, isPct: true },
        elem_wind:    { name: "5. 風屬性增強 %",    base: 3.0, isPct: true },
        elem_earth:   { name: "6. 地屬性增強 %",    base: 3.0, isPct: true },
        elem_poison:  { name: "7. 毒屬性增強 %",    base: 3.0, isPct: true },
        elem_holy:    { name: "8. 聖屬性增強 %",    base: 3.0, isPct: true },
        elem_undead:  { name: "9. 不死屬性增強 %",  base: 3.0, isPct: true },
        elem_dark:    { name: "10. 暗屬性增強 %",   base: 3.0, isPct: true },
        elem_ghost:   { name: "11. 念屬性增強 %",   base: 3.0, isPct: true },
        elem_neutral: { name: "12. 無屬性增強 %",   base: 3.0, isPct: true }
      }
    },
    biolab: {
      name: "13. 生體實驗室",
      affixes: {
        pvp_final_p_dmg:    { name: "1. PVP 最終物傷附加 %",  base: 1.2, isPct: true },
        pvp_final_m_dmg:    { name: "2. PVP 最終魔傷附加 %",  base: 1.2, isPct: true },
        pvp_final_p_reduce: { name: "3. PVP 最終物傷減免 %",  base: 1.8, isPct: true },
        pvp_final_m_reduce: { name: "4. PVP 最終魔傷減免 %",  base: 1.8, isPct: true },
        pvp_debuff_reduce:  { name: "5. PVP 負面狀態減免",    base: 1.2, isPct: false },
        pvp_debuff_resist:  { name: "6. PVP 負面狀態抵抗",    base: 1.2, isPct: false },
        pvp_debuff_pen:     { name: "7. PVP 負面狀態穿透",    base: 1.2, isPct: false },
        pvp_debuff_boost:   { name: "8. PVP 負面狀態增強",    base: 1.2, isPct: false },
        final_p_reduce:     { name: "9. 最終物傷減免 %",      base: 2.4, isPct: true },
        final_m_reduce:     { name: "10. 最終魔傷減免 %",     base: 2.4, isPct: true }
      }
    }
  }
};

// prettier-ignore
const AWAKEN_TIERS = [
  { tier: 10, name: "階段 X",    reqCount: 8, reqLvl: 45, bonus: 1.0 },
  { tier: 9,  name: "階段 IX",   reqCount: 8, reqLvl: 42, bonus: 0.9 },
  { tier: 8,  name: "階段 VIII", reqCount: 8, reqLvl: 39, bonus: 0.8 },
  { tier: 7,  name: "階段 VII",  reqCount: 8, reqLvl: 36, bonus: 0.7 },
  { tier: 6,  name: "階段 VI",   reqCount: 8, reqLvl: 33, bonus: 0.6 },
  { tier: 5,  name: "階段 V",    reqCount: 8, reqLvl: 30, bonus: 0.5 },
  { tier: 4,  name: "階段 IV",   reqCount: 8, reqLvl: 27, bonus: 0.4 },
  { tier: 3,  name: "階段 III",  reqCount: 6, reqLvl: 24, bonus: 0.3 },
  { tier: 2,  name: "階段 II",   reqCount: 4, reqLvl: 21, bonus: 0.2 },
  { tier: 1,  name: "階段 I",    reqCount: 2, reqLvl: 18, bonus: 0.1 }
];

// prettier-ignore
const BASE_SLOTS = [
  { id: "weapon_main", name: "主手武器",    category: "weapon" },
  { id: "weapon_sub",  name: "副手 / 盾牌", category: "weapon" },
  { id: "armor",       name: "盔甲",        category: "armor" },
  { id: "cloak",       name: "披風",        category: "armor" },
  { id: "shoes",       name: "鞋子",        category: "armor" },
  { id: "acc1",        name: "飾品 1",      category: "accessory" },
  { id: "acc2",        name: "飾品 2",      category: "accessory" },
  { id: "talisman",    name: "護符",        category: "accessory" }
];
