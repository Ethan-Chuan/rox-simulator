/**
 * ROX 裝備套裝常駐數值加成映射表（手動維護，資料重建工具不會覆蓋）
 * 結構：套裝名稱 → 觸發件數 → EQUIP_SUITS_DATA tiers[].effects[].values 索引 → STAT_DICT key 陣列
 * 僅收錄「常駐、無條件」的屬性加成；觸發型/疊層型效果（如能量超載、宵月奔雷、狂湧）僅於介面顯示文字，不直接計入面板。
 * 套裝名稱須與 js/data/equip_suits.js 的 name 完全一致（含間隔號「·」）。
 */
const EQUIP_SUIT_BONUS = {
  "洩能湧泉": { 3: { 1: ["max_hp_pct"], 2: ["final_p_dmg"], 3: ["final_m_dmg"] } },
  "訓誡化身": { 3: { 2: ["final_p_reduce"], 3: ["final_m_reduce"], 4: ["final_p_dmg"], 5: ["final_m_dmg"] } },
  "以戰養戰": { 3: { 1: ["vit"], 2: ["str"], 3: ["agi"], 4: ["final_p_dmg", "final_m_dmg"] } },
  "冰封": { 3: { 1: ["vit"], 2: ["int"], 3: ["dex"], 4: ["final_p_dmg", "final_m_dmg"] } },
  "核心的記憶·其一": { 3: { 0: ["int_pct"], 1: ["max_sp_pct"] } },
  "核心的記憶·其二": { 3: { 0: ["str_pct"], 1: ["m_def"] } },
  "核心的記憶·其三": { 3: { 0: ["agi_pct"], 1: ["m_def"] } },
};
