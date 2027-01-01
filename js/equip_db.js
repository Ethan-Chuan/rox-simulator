/**
 * ROX 新世代的誕生 - 裝備鍛造規則與目錄組裝層
 *
 * 裝備與套裝實際數值已完全獨立拆分為 js/data/ 底下 5 個純資料檔，方便每次改版手動增修：
 *   - js/data/equip_suits.js   (EQUIP_SUITS_DATA)
 *   - js/data/equip_white.js   (EQUIP_WHITE_DATA)
 *   - js/data/equip_blue.js    (EQUIP_BLUE_DATA)
 *   - js/data/equip_purple.js  (EQUIP_PURPLE_DATA)
 *   - js/data/equip_gold.js    (EQUIP_GOLD_DATA)
 */

// 1. 強化覺醒 / 精煉覺醒階段門檻 (I ~ X)
// prettier-ignore
const UPGRADE_AWAKEN_TIERS = [
  { tier: 1,  label: "階段 I",    bonusPct: 10,  reqCount: 2, reqWeapon: 60,  reqArmor: 30,  reqAcc: 15 },
  { tier: 2,  label: "階段 II",   bonusPct: 20,  reqCount: 4, reqWeapon: 80,  reqArmor: 40,  reqAcc: 20 },
  { tier: 3,  label: "階段 III",  bonusPct: 30,  reqCount: 6, reqWeapon: 100, reqArmor: 50,  reqAcc: 25 },
  { tier: 4,  label: "階段 IV",   bonusPct: 40,  reqCount: 8, reqWeapon: 120, reqArmor: 60,  reqAcc: 30 },
  { tier: 5,  label: "階段 V",    bonusPct: 50,  reqCount: 8, reqWeapon: 140, reqArmor: 70,  reqAcc: 35 },
  { tier: 6,  label: "階段 VI",   bonusPct: 60,  reqCount: 8, reqWeapon: 160, reqArmor: 80,  reqAcc: 40 },
  { tier: 7,  label: "階段 VII",  bonusPct: 70,  reqCount: 8, reqWeapon: 180, reqArmor: 90,  reqAcc: 45 },
  { tier: 8,  label: "階段 VIII", bonusPct: 80,  reqCount: 8, reqWeapon: 200, reqArmor: 100, reqAcc: 50 },
  { tier: 9,  label: "階段 IX",   bonusPct: 90,  reqCount: 8, reqWeapon: 220, reqArmor: 110, reqAcc: 55 },
  { tier: 10, label: "階段 X",    bonusPct: 100, reqCount: 8, reqWeapon: 240, reqArmor: 120, reqAcc: 60 }
];

// prettier-ignore
const REFINE_AWAKEN_TIERS = [
  { tier: 1,  label: "階段 I",    bonusPct: 10,  reqCount: 2, reqRefine: 6 },
  { tier: 2,  label: "階段 II",   bonusPct: 20,  reqCount: 4, reqRefine: 7 },
  { tier: 3,  label: "階段 III",  bonusPct: 30,  reqCount: 6, reqRefine: 8 },
  { tier: 4,  label: "階段 IV",   bonusPct: 40,  reqCount: 8, reqRefine: 9 },
  { tier: 5,  label: "階段 V",    bonusPct: 50,  reqCount: 8, reqRefine: 10 },
  { tier: 6,  label: "階段 VI",   bonusPct: 60,  reqCount: 8, reqRefine: 11 },
  { tier: 7,  label: "階段 VII",  bonusPct: 70,  reqCount: 8, reqRefine: 12 },
  { tier: 8,  label: "階段 VIII", bonusPct: 80,  reqCount: 8, reqRefine: 13 },
  { tier: 9,  label: "階段 IX",   bonusPct: 90,  reqCount: 8, reqRefine: 14 },
  { tier: 10, label: "階段 X",    bonusPct: 100, reqCount: 8, reqRefine: 15 }
];

// 2. 金/紫裝「通用改良 6~15級」雙曲線倍率表 (供自訂範本或欠缺單級數值時換算)
// prettier-ignore
const GOLD_ASCEND_MULT = {
  6: 1.0, 7: 1.375, 8: 1.875, 9: 2.375, 10: 3.0,
  11: 3.625, 12: 4.375, 13: 5.125, 14: 6.0, 15: 6.875, 16: 7.875
};

// prettier-ignore
const GOLD_ASCEND_MULT_HP_ADD = {
  6: 1.0, 7: 30 / 19.5, 8: 46 / 19.5, 9: 64 / 19.5, 10: 89 / 19.5,
  11: 116.5 / 19.5, 12: 152.5 / 19.5, 13: 191.5 / 19.5, 14: 240.5 / 19.5, 15: 293 / 19.5
};

const GOLD_ASCEND_HP_ADD_KEYS = new Set(["max_hp", "p_dmg_add", "m_dmg_add", "p_dmg_reduce", "m_dmg_reduce"]);

// 2B. 白/藍裝「通用改良 3~15級」倍率表
// prettier-ignore
const WHITE_ASCEND_MULT = {
  3: 0.625, 4: 1.0, 5: 1.375, 6: 1.875, 7: 2.375, 8: 3.0, 9: 3.625,
  10: 4.375, 11: 5.125, 12: 6.0, 13: 6.875, 14: 7.875, 15: 8.875
};

// prettier-ignore
const WHITE_ASCEND_HP_WEIGHT = {
  3: 10.5, 4: 19.5, 5: 30, 6: 46, 7: 64, 8: 89, 9: 116.5,
  10: 152.5, 11: 191.5, 12: 240.5, 13: 293, 14: 355.5, 15: 423
};

// prettier-ignore
const WHITE_MIN_ASCEND_BY_LV = {
  25: 3, 40: 4, 50: 5, 60: 6, 70: 7, 80: 8, 90: 9, 100: 10, 110: 11, 120: 12, 130: 13
};

// 3. 武器覺醒階段 (獨立乘區：最終傷害加深 / 最終傷害減免)
// prettier-ignore
const WEAPON_AWAKEN_TIERS = [
  { tier: 0,  label: "未覺醒",    scoreReq: 0,     finalDmgAdd: 0,   finalDmgRed: 0 },
  { tier: 1,  label: "階段 I",    scoreReq: 250,   finalDmgAdd: 12,  finalDmgRed: 12 },
  { tier: 2,  label: "階段 II",   scoreReq: 500,   finalDmgAdd: 25,  finalDmgRed: 25 },
  { tier: 3,  label: "階段 III",  scoreReq: 1200,  finalDmgAdd: 45,  finalDmgRed: 45 },
  { tier: 4,  label: "階段 IV",   scoreReq: 2000,  finalDmgAdd: 65,  finalDmgRed: 65 },
  { tier: 5,  label: "階段 V",    scoreReq: 2500,  finalDmgAdd: 85,  finalDmgRed: 85 },
  { tier: 6,  label: "階段 VI",   scoreReq: 5000,  finalDmgAdd: 110, finalDmgRed: 110 },
  { tier: 7,  label: "階段 VII",  scoreReq: 6500,  finalDmgAdd: 135, finalDmgRed: 135 },
  { tier: 8,  label: "階段 VIII", scoreReq: 9000,  finalDmgAdd: 170, finalDmgRed: 170 },
  { tier: 9,  label: "階段 IX",   scoreReq: 12000, finalDmgAdd: 210, finalDmgRed: 210 },
  { tier: 10, label: "階段 X",    scoreReq: 14000, finalDmgAdd: 250, finalDmgRed: 250 }
];

// 4. 全 20 職業嚴格武器規範 (直接依 JOB_DATABASE.id 精確對應)
// prettier-ignore
const JOB_WEAPON_RULES_BY_ID = {
  rune_knight_4th:   { branch: "騎士系 (盧恩龍爵)",     allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_sword"],                 allowedTwoHand: ["2h_sword", "2h_spear"],                  allowShield: true },
  royal_guard_4th:   { branch: "十字軍系 (帝國聖衛軍)", allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_sword"],                 allowedTwoHand: ["2h_spear"],                              allowShield: true },
  archbishop_4th:    { branch: "牧師系 (樞機主教)",     allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["mace", "1h_wand"],          allowedTwoHand: ["book"],                                  allowShield: true },
  sura_4th:          { branch: "武僧系 (聖裁者)",       allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["mace"],                     allowedTwoHand: ["h_knuckle", "l_knuckle"],                allowShield: true },
  warlock_4th:       { branch: "巫師系 (禁咒魔導士)",   allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_wand"],                  allowedTwoHand: ["2h_staff"],                              allowShield: true },
  sorcerer_4th:      { branch: "賢者系 (元素支配者)",   allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_wand"],                  allowedTwoHand: ["book"],                                  allowShield: true },
  guillotine_4th:    { branch: "刺客系 (十字影武)",     allowedGrips: ["2H", "DUAL_DAGGER", "1H_SHIELD"],  allowedMainHand: ["dagger"],                   allowedTwoHand: ["katar"],                                 allowShield: true },
  shadow_chaser_4th: { branch: "流氓系 (深淵追跡者)",   allowedGrips: ["2H", "DUAL_DAGGER", "1H_SHIELD"],  allowedMainHand: ["dagger"],                   allowedTwoHand: ["short_bow", "long_bow"],                 allowShield: true },
  ranger_4th:        { branch: "獵人系 (風鷹狩獵者)",   allowedGrips: ["2H"],                              allowedMainHand: [],                           allowedTwoHand: ["long_bow", "short_bow"],                 allowShield: false },
  minstrel_4th:      { branch: "詩人系 (天籟頌者)",     allowedGrips: ["2H"],                              allowedMainHand: [],                           allowedTwoHand: ["instrument"],                            allowShield: false },
  wanderer_4th:      { branch: "舞孃系 (樂之舞靈)",     allowedGrips: ["2H"],                              allowedMainHand: [],                           allowedTwoHand: ["whip"],                                  allowShield: false },
  mechanic_4th:      { branch: "鐵匠系 (機甲神匠)",     allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_axe", "mace"],           allowedTwoHand: ["2h_axe"],                                allowShield: true },
  genetic_4th:       { branch: "鍊金系 (生命締造者)",   allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_axe", "mace"],           allowedTwoHand: ["2h_axe"],                                allowShield: true },
  star_emperor_4th:  { branch: "跆拳系 (天帝)",         allowedGrips: ["2H"],                              allowedMainHand: [],                           allowedTwoHand: ["taekwon_scroll"],                        allowShield: false },
  soul_linker_4th:   { branch: "悟靈系 (契靈士)",       allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_wand", "dagger"],        allowedTwoHand: ["book", "2h_staff"],                      allowShield: true },
  ninja_male_4th:    { branch: "忍者系 (蜃氣樓)",       allowedGrips: ["2H", "DUAL_DAGGER"],               allowedMainHand: ["ninja_dagger"],             allowedTwoHand: ["shuriken", "light_sword"],               allowShield: false },
  ninja_female_4th:  { branch: "忍者系 (不知火)",       allowedGrips: ["2H", "DUAL_DAGGER"],               allowedMainHand: ["ninja_dagger"],             allowedTwoHand: ["shuriken", "light_sword"],               allowShield: false },
  rebellion_4th:     { branch: "神槍手系 (夜行使)",     allowedGrips: ["2H", "DUAL_DAGGER"],               allowedMainHand: ["pistol"],                   allowedTwoHand: ["rifle", "shotgun", "sniper", "gatling"], allowShield: false },
  super_novice_4th:  { branch: "終極初心者",            allowedGrips: ["2H", "1H_SHIELD"],                 allowedMainHand: ["1h_sword", "1h_axe", "1h_wand", "mace", "dagger"], allowedTwoHand: ["2h_staff", "book"],       allowShield: true },
  summoner_4th:      { branch: "喵族 (魂靈師/召喚師)",  allowedGrips: ["1H_SHIELD", "DUAL_DAGGER"],        allowedMainHand: ["dagger", "1h_wand"],        allowedTwoHand: [],                                        allowShield: true }
};

function getJobWeaponRule(jobInfo) {
  if (!jobInfo || !jobInfo.id) return null;
  return JOB_WEAPON_RULES_BY_ID[jobInfo.id] || null;
}

// 5. 裝備屬性詞條字典 (直接衍生自 database.js 的 STAT_DICT，維持全站唯一名稱規範)
const EQUIP_STAT_DEFS = typeof STAT_DICT !== "undefined" ? STAT_DICT.filter((d) => d.equipSelectable) : [];

// 6. 8大部位設定
// prettier-ignore
const EQUIP_SLOT_META = [
  { key: "mainHand", label: "主手武器",    role: "weapon" },
  { key: "offHand",  label: "副手 / 盾牌", role: "weapon" },
  { key: "armor",    label: "盔甲",        role: "armor" },
  { key: "cloak",    label: "披風",        role: "armor" },
  { key: "shoes",    label: "鞋子",        role: "armor" },
  { key: "acc1",     label: "飾品 1",      role: "acc" },
  { key: "acc2",     label: "飾品 2",      role: "acc" },
  { key: "talisman", label: "護符",        role: "acc" }
];

// 7. 統一裝備圖鑑資料庫 (由 js/data/equip_*.js 自動組裝 + 32 個自訂範本)
const EQUIP_CATALOG = [];

(function buildEquipCatalog() {
  const pushItem = (item) => EQUIP_CATALOG.push(item);

  // 合併四個獨立稀有度資料檔
  const sources = [
    typeof EQUIP_WHITE_DATA !== "undefined" ? EQUIP_WHITE_DATA : [],
    typeof EQUIP_BLUE_DATA !== "undefined" ? EQUIP_BLUE_DATA : [],
    typeof EQUIP_PURPLE_DATA !== "undefined" ? EQUIP_PURPLE_DATA : [],
    typeof EQUIP_GOLD_DATA !== "undefined" ? EQUIP_GOLD_DATA : [],
  ];
  sources.forEach((arr) => {
    arr.forEach((it) => {
      pushItem({
        ...it,
        base: it.base || {},
        set: it.set || "",
      });
    });
  });

  // 自訂範本統一置於清單最末
  // prettier-ignore
  const customSlots = [
    { slot: "mainHand",  name: "【自訂】單手武器範本",  upg: ["p_atk", "p_pen"],    ref: ["p_atk_pct", "final_pen"] },
    { slot: "twoHand",   name: "【自訂】雙手武器範本",  upg: ["p_atk", "aspd_pts"], ref: ["final_aspd", "p_atk_pct"] },
    { slot: "offHand",   name: "【自訂】副手/盾牌範本", upg: ["max_hp", "p_pen"],   ref: ["max_hp_pct", "final_pen"] },
    { slot: "armor",     name: "【自訂】盔甲範本",      upg: ["p_def", "m_def"],    ref: ["final_p_def", "final_m_def"] },
    { slot: "cloak",     name: "【自訂】披風範本",      upg: ["p_def", "max_hp"],   ref: ["max_hp_pct", "final_p_def"] },
    { slot: "shoes",     name: "【自訂】鞋子範本",      upg: ["m_def", "max_hp"],   ref: ["max_hp_pct", "final_m_def"] },
    { slot: "accessory", name: "【自訂】飾品範本",      upg: ["p_atk", "crit_pts"], ref: ["final_crit", "p_atk_pct"] },
    { slot: "talisman",  name: "【自訂】護符範本",      upg: ["p_pen"],             ref: ["final_pen"] }
  ];
  ["white", "blue", "purple", "gold"].forEach((rarity) => {
    customSlots.forEach((cs) => {
      pushItem({
        id: `custom_${rarity}_${cs.slot}`,
        rarity,
        slot: cs.slot,
        sub: "custom",
        lv: 0,
        set: "",
        name: rarity === "gold" && ["armor", "cloak", "shoes"].includes(cs.slot) ? `${cs.name} (遊戲內無金防具，供測試)` : cs.name,
        base: {},
        upg: cs.upg,
        ref: cs.ref,
        isCustom: true,
      });
    });
  });
})();
