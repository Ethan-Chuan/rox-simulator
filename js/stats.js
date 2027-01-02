/**
 * 人物六維素質配點與能力換算引擎 (Phase 2A + Phase 2B 裝備連動版)
 */

let pendingStatAlloc = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };

// 1. BaseLv ➔ 總可用素質點數 (經 Lv.33/34/146/147/164 實測 0 誤差驗證)
function getTotalStatPointsByLevel(lv) {
  const n = Math.max(1, parseInt(lv) || 1);
  let total = 7;
  for (let L = 2; L <= n; L++) {
    total += Math.floor((L - 1) / 5) + 3;
  }
  return total;
}

// 2. 升 1 點所需素質點數
function getStatUpgradeCost(currentVal) {
  return Math.floor((Math.max(1, parseInt(currentVal) || 1) - 1) / 10) + 2;
}

// 3. 累積消耗點數 (1 ➔ targetVal)
function getStatTotalCost(targetVal) {
  const v = Math.max(1, parseInt(targetVal) || 1);
  const k = v - 1;
  const q = Math.floor(k / 10);
  const r = k % 10;
  return 5 * q * (q + 3) + r * (q + 2);
}

// 4. 百點奧丁階梯加成 (上限 3,000 點 = 2.5 倍)
function getOdinMultiplier(totalStat) {
  const capped = Math.min(Math.max(0, totalStat), 3000);
  return 1 + 0.05 * Math.floor(capped / 100);
}

// 5. ROX 邊際遞減分段公式
function convertWhiteStat(pts, M, B) {
  const val = Math.max(0, pts);
  if (val === 0) return 0;
  const N = Math.floor((Math.sqrt(1 + (8 * val) / M) - 1) / 2);
  const prevSum = (M * N * (N + 1)) / 2;
  const rem = val - prevSum;
  return (N * M + rem / (N + 1)) / B;
}

// 6. VIT 暴傷減免曲線
function calcVitCritDmgRed(vit) {
  const v = Math.max(0, vit);
  if (v === 0) return 0;
  if (v <= 4) return v / 3.6;
  return 0.521 * Math.pow(v, 0.545);
}

function getActiveJobInfo() {
  const jobId = playerProfile.jobClass || JOB_DATABASE[0].id;
  return JOB_DATABASE.find((j) => j.id === jobId) || JOB_DATABASE[0];
}

function getEffectivePrimaryStat() {
  const override = playerProfile.stats.atkStatOverride || "auto";
  if (override !== "auto") return override;
  return getActiveJobInfo().primaryStat;
}

function getSingleStatCap() {
  const st = playerProfile.stats;
  if (st.mode === "free") return Infinity;
  return Math.max(1, parseInt(playerProfile.serverMaxLv) || 170);
}

function hasAnyPendingStats() {
  return STAT_META.some((m) => (pendingStatAlloc[m.key] || 0) !== 0);
}

function getStatPointsStatus() {
  const st = playerProfile.stats;
  const baseLv = parseInt(playerProfile.baseLv) || 170;
  const levelPts = getTotalStatPointsByLevel(baseLv);
  const totalAvailable = levelPts + (parseInt(st.extraStatPts) || 0);

  let confirmedSpent = 0;
  let previewSpent = 0;
  STAT_META.forEach((m) => {
    const baseAlloc = parseInt(st.alloc[m.key]) || 1;
    const pend = parseInt(pendingStatAlloc[m.key]) || 0;
    confirmedSpent += getStatTotalCost(baseAlloc);
    previewSpent += getStatTotalCost(Math.max(1, baseAlloc + pend));
  });

  return {
    baseLv,
    levelPts,
    totalAvailable,
    confirmedSpent,
    spent: previewSpent,
    remaining: totalAvailable - previewSpent,
    confirmedRemaining: totalAvailable - confirmedSpent,
  };
}

// 統一屬性來源模組註冊表（方便 Phase 4A/4B/5 新增養成、寵物、精靈、職業技能、影裝等模組）
const STAT_MODULE_REGISTRY = [];

function registerStatModule(mod) {
  if (!mod || !mod.id) return;
  const idx = STAT_MODULE_REGISTRY.findIndex((m) => m.id === mod.id);
  if (idx >= 0) STAT_MODULE_REGISTRY[idx] = mod;
  else STAT_MODULE_REGISTRY.push(mod);
}

// 內建基礎來源模組（附魔 / 裝備 / 卡片 / 養成系統）
registerStatModule({
  id: "enchant",
  label: "附魔配置",
  toggleKey: "includeEnchants",
  getStats() {
    const t = typeof latestEnchantTotals !== "undefined" ? latestEnchantTotals : {};
    const out = {};
    Object.keys(t).forEach((k) => {
      const v = t[k] ? parseFloat(t[k].final) : 0;
      if (Number.isFinite(v) && v !== 0) out[k] = v;
    });
    return out;
  },
  getMeta(key) {
    const t = typeof latestEnchantTotals !== "undefined" ? latestEnchantTotals : {};
    return t[key] ? { label: t[key].name, isPct: !!t[key].isPct } : null;
  },
});

registerStatModule({
  id: "equip",
  label: "裝備鍛造",
  toggleKey: "includeEquips",
  getStats() {
    if (typeof latestEquipTotalsInitialized !== "undefined" && !latestEquipTotalsInitialized && typeof computeEquipTotalsSilent === "function") {
      computeEquipTotalsSilent();
    }
    return typeof latestEquipTotals !== "undefined" && latestEquipTotals ? latestEquipTotals : {};
  },
});

registerStatModule({
  id: "cards",
  label: "卡片與覺醒",
  toggleKey: "includeCards",
  getStats() {
    if (typeof latestCardTotalsInitialized !== "undefined" && !latestCardTotalsInitialized && typeof computeCardTotalsSilent === "function") {
      computeCardTotalsSilent();
    }
    return typeof latestCardTotals !== "undefined" && latestCardTotals ? latestCardTotals : {};
  },
});

registerStatModule({
  id: "growth",
  label: "養成系統",
  toggleKey: "includeGrowth",
  getStats() {
    if (typeof latestGrowthTotalsInitialized !== "undefined" && !latestGrowthTotalsInitialized && typeof computeGrowthTotalsSilent === "function") {
      computeGrowthTotalsSilent();
    }
    return typeof latestGrowthTotals !== "undefined" && latestGrowthTotals ? latestGrowthTotals : {};
  },
  getEffects() {
    if (typeof latestGrowthTotalsInitialized !== "undefined" && !latestGrowthTotalsInitialized && typeof computeGrowthTotalsSilent === "function") {
      computeGrowthTotalsSilent();
    }
    return typeof latestGrowthActiveEffects !== "undefined" && Array.isArray(latestGrowthActiveEffects)
      ? latestGrowthActiveEffects
      : [];
  },
});

function collectActiveModuleTotals() {
  const st = (typeof playerProfile !== "undefined" && playerProfile.stats) || {};
  const combined = {};
  const metaLookup = {};
  STAT_MODULE_REGISTRY.forEach((mod) => {
    if (mod.toggleKey && st[mod.toggleKey] === false) return;
    const stats = typeof mod.getStats === "function" ? mod.getStats() : null;
    if (!stats || typeof stats !== "object") return;
    Object.keys(stats).forEach((k) => {
      const v = parseFloat(stats[k]);
      if (!Number.isFinite(v) || v === 0) return;
      combined[k] = (combined[k] || 0) + v;
      if (!metaLookup[k] && typeof mod.getMeta === "function") {
        const m = mod.getMeta(k);
        if (m) metaLookup[k] = m;
      }
    });
  });
  return { combined, metaLookup };
}

function collectActiveModuleEffects() {
  const st = (typeof playerProfile !== "undefined" && playerProfile.stats) || {};
  const effects = [];
  STAT_MODULE_REGISTRY.forEach((mod) => {
    if (mod.toggleKey && st[mod.toggleKey] === false) return;
    if (typeof mod.getEffects !== "function") return;
    const list = mod.getEffects();
    if (Array.isArray(list)) {
      list.forEach((ef) => {
        if (ef) effects.push(ef);
      });
    }
  });
  return effects;
}

function getEnchantBonusForStats() {
  const { combined } = collectActiveModuleTotals();
  const getFinal = (key) => {
    const v = parseFloat(combined[key]);
    return Number.isFinite(v) ? v : 0;
  };

  return {
    flat: {
      str: getFinal("str"),
      agi: getFinal("agi"),
      vit: getFinal("vit"),
      int: getFinal("int"),
      dex: getFinal("dex"),
      luk: getFinal("luk"),
    },
    pct: {
      str: getFinal("str_pct"),
      agi: getFinal("agi_pct"),
      vit: getFinal("vit_pct"),
      int: getFinal("int_pct"),
      dex: getFinal("dex_pct"),
      luk: getFinal("luk_pct"),
    },
    combat: {
      p_atk: getFinal("p_atk"),
      m_atk: getFinal("m_atk"),
      p_atk_pct: getFinal("p_atk_pct"),
      m_atk_pct: getFinal("m_atk_pct"),
      p_pen: getFinal("p_pen"),
      m_pen: getFinal("m_pen"),
      p_pen_pct: getFinal("p_pen_pct"),
      m_pen_pct: getFinal("m_pen_pct"),
      final_pen: getFinal("final_pen"),
      final_m_pen: getFinal("final_m_pen"),
      p_dmg_add: getFinal("p_dmg_add"),
      m_dmg_add: getFinal("m_dmg_add"),
      p_dmg_add_pct: getFinal("p_dmg_add_pct"),
      m_dmg_add_pct: getFinal("m_dmg_add_pct"),
      final_p_dmg: getFinal("final_p_dmg"),
      final_m_dmg: getFinal("final_m_dmg"),
      p_dmg_reduce: getFinal("p_dmg_reduce"),
      m_dmg_reduce: getFinal("m_dmg_reduce"),
      p_reduce_pct: getFinal("p_reduce_pct"),
      m_reduce_pct: getFinal("m_reduce_pct"),
      final_p_reduce: getFinal("final_p_reduce"),
      final_m_reduce: getFinal("final_m_reduce"),
      aspd_pts: getFinal("aspd_pts"),
      aspd_pct: getFinal("aspd_pct"),
      final_aspd: getFinal("final_aspd"),
      crit_pts: getFinal("crit_pts"),
      crit_pct: getFinal("crit_pct"),
      final_crit: getFinal("final_crit"),
      crit_dmg: getFinal("crit_dmg"),
      haste_pts: getFinal("haste_pts"),
      haste_pct: getFinal("haste_pct"),
      final_haste: getFinal("final_haste"),
      hit_pts: getFinal("hit_pts"),
      hit_pct: getFinal("hit_pct"),
      final_hit: getFinal("final_hit"),
      flee_pts: getFinal("flee_pts"),
      flee_pct: getFinal("flee_pct"),
      final_flee: getFinal("final_flee"),
      anti_crit_pts: getFinal("anti_crit_pts"),
      anti_crit_pct: getFinal("anti_crit_pct"),
      final_anti_crit: getFinal("final_anti_crit"),
      p_def: getFinal("p_def"),
      m_def: getFinal("m_def"),
      p_def_pct: getFinal("p_def_pct"),
      m_def_pct: getFinal("m_def_pct"),
      final_p_def: getFinal("final_p_def"),
      final_m_def: getFinal("final_m_def"),
      crit_dmg_reduce: getFinal("crit_dmg_reduce"),
      max_hp: getFinal("max_hp"),
      max_hp_pct: getFinal("max_hp_pct"),
      max_sp: getFinal("max_sp"),
      max_sp_pct: getFinal("max_sp_pct"),
      hp_regen_pct: getFinal("hp_regen_pct"),
      sp_regen_pct: getFinal("sp_regen_pct"),
      final_dmg_deepen: getFinal("final_dmg_deepen"),
      final_dmg_red: getFinal("final_dmg_red"),
    },
  };
}

const EXTRA_STAT_LABEL_MAP = {
  all_race_dmg: { label: "對所有種族增傷 %", isPct: true },
  res_neutral: { label: "無屬性抵抗 %", isPct: true },
  res_fire: { label: "火屬性抵抗 %", isPct: true },
  res_water: { label: "水屬性抵抗 %", isPct: true },
  res_wind: { label: "風屬性抵抗 %", isPct: true },
  res_earth: { label: "地屬性抵抗 %", isPct: true },
  res_poison: { label: "毒屬性抵抗 %", isPct: true },
  res_holy: { label: "聖屬性抵抗 %", isPct: true },
  res_dark: { label: "暗屬性抵抗 %", isPct: true },
  res_ghost: { label: "念屬性抵抗 %", isPct: true },
  res_undead: { label: "不死屬性抵抗 %", isPct: true },
  size_large: { label: "大體型增傷 %", isPct: true },
  size_medium: { label: "中體型增傷 %", isPct: true },
  size_small: { label: "小體型增傷 %", isPct: true },
  size_red_large: { label: "受大體型減傷 %", isPct: true },
  size_red_medium: { label: "受中體型減傷 %", isPct: true },
  size_red_small: { label: "受小體型減傷 %", isPct: true },
  race_angel: { label: "對天使系增傷 %", isPct: true },
  race_demon: { label: "對惡魔系增傷 %", isPct: true },
  race_formless: { label: "對無形系增傷 %", isPct: true },
  race_insect: { label: "對昆蟲系增傷 %", isPct: true },
  race_fish: { label: "對魚貝系增傷 %", isPct: true },
  race_human: { label: "對人形系增傷 %", isPct: true },
  race_undead: { label: "對不死系增傷 %", isPct: true },
  race_dragon: { label: "對龍族系增傷 %", isPct: true },
  race_plant: { label: "對植物系增傷 %", isPct: true },
  race_brute: { label: "對動物系增傷 %", isPct: true },
  race_red_angel: { label: "受天使系減傷 %", isPct: true },
  race_red_demon: { label: "受惡魔系減傷 %", isPct: true },
  race_red_formless: { label: "受無形系減傷 %", isPct: true },
  race_red_insect: { label: "受昆蟲系減傷 %", isPct: true },
  race_red_fish: { label: "受魚貝系減傷 %", isPct: true },
  race_red_human: { label: "受人形系減傷 %", isPct: true },
  race_red_undead: { label: "受不死系減傷 %", isPct: true },
  race_red_dragon: { label: "受龍族系減傷 %", isPct: true },
  race_red_plant: { label: "受植物系減傷 %", isPct: true },
  race_red_brute: { label: "受動物系減傷 %", isPct: true },
  elem_tgt_neutral: { label: "對無屬性魔物增傷 %", isPct: true },
  elem_tgt_fire: { label: "對火屬性魔物增傷 %", isPct: true },
  elem_tgt_water: { label: "對水屬性魔物增傷 %", isPct: true },
  elem_tgt_wind: { label: "對風屬性魔物增傷 %", isPct: true },
  elem_tgt_earth: { label: "對地屬性魔物增傷 %", isPct: true },
  elem_tgt_poison: { label: "對毒屬性魔物增傷 %", isPct: true },
  elem_tgt_holy: { label: "對聖屬性魔物增傷 %", isPct: true },
  elem_tgt_dark: { label: "對暗屬性魔物增傷 %", isPct: true },
  elem_tgt_ghost: { label: "對念屬性魔物增傷 %", isPct: true },
  elem_tgt_undead: { label: "對不死屬性魔物增傷 %", isPct: true },
  elem_red_neutral: { label: "受無屬性魔物減傷 %", isPct: true },
  elem_red_fire: { label: "受火屬性魔物減傷 %", isPct: true },
  elem_red_water: { label: "受水屬性魔物減傷 %", isPct: true },
  elem_red_wind: { label: "受風屬性魔物減傷 %", isPct: true },
  elem_red_earth: { label: "受地屬性魔物減傷 %", isPct: true },
  elem_red_poison: { label: "受毒屬性魔物減傷 %", isPct: true },
  elem_red_holy: { label: "受聖屬性魔物減傷 %", isPct: true },
  elem_red_dark: { label: "受暗屬性魔物減傷 %", isPct: true },
  elem_red_ghost: { label: "受念屬性魔物減傷 %", isPct: true },
  elem_red_undead: { label: "受不死屬性魔物減傷 %", isPct: true },
};

function escapeStatsHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 彙整各模組之進階/PVP/元素/種族體型詞條（僅回傳非 0 項目）
function collectExtraDetailedStats() {
  const { combined, metaLookup } = collectActiveModuleTotals();

  const dictMap = {};
  const dictOrder = {};
  if (typeof STAT_DICT !== "undefined") {
    STAT_DICT.forEach((d, idx) => {
      dictMap[d.key] = d;
      dictOrder[d.key] = idx;
    });
  }

  const utilityKeys = new Set([
    "heal_bonus",
    "heal_receive_bonus",
    "p_lifesteal",
    "m_lifesteal",
    "p_reflect",
    "m_reflect",
    "debuff_reduce",
    "debuff_resist",
    "debuff_pen",
    "debuff_boost",
    "move_speed",
    "sp_cost_pct",
  ]);

  const elemResKeys = new Set([
    "res_neutral",
    "res_fire",
    "res_water",
    "res_wind",
    "res_earth",
    "res_poison",
    "res_holy",
    "res_dark",
    "res_ghost",
    "res_undead",
  ]);

  const groups = {
    utility: [],
    pvp: [],
    elemRaceSize: [],
    custom: [],
  };

  Object.keys(combined).forEach((key) => {
    const val = combined[key];
    if (!Number.isFinite(val) || Math.abs(val) < 1e-6) return;

    let bucket = null;
    if (utilityKeys.has(key) || (key.startsWith("res_") && !elemResKeys.has(key))) bucket = "utility";
    else if (key.startsWith("pvp_")) bucket = "pvp";
    else if (key.startsWith("elem_") || elemResKeys.has(key) || key.startsWith("size_") || key.startsWith("race_") || key === "all_race_dmg" || key.startsWith("all_race_")) bucket = "elemRaceSize";
    else if (key.startsWith("custom_")) bucket = "custom";
    if (!bucket) return;

    const def = dictMap[key];
    const modMeta = metaLookup[key];
    const extraMeta = EXTRA_STAT_LABEL_MAP[key] || (typeof CARD_EXTRA_STAT_LABELS !== "undefined" ? CARD_EXTRA_STAT_LABELS[key] : null);
    const label = def ? def.label : extraMeta ? extraMeta.label : modMeta ? modMeta.label : key;
    const isPct = def ? def.unit === "%" : extraMeta ? extraMeta.isPct : modMeta ? !!modMeta.isPct : false;
    groups[bucket].push({ key, label, val, isPct });
  });

  Object.values(groups).forEach((arr) => {
    arr.sort((a, b) => {
      const ia = dictOrder[a.key] !== undefined ? dictOrder[a.key] : 99999;
      const ib = dictOrder[b.key] !== undefined ? dictOrder[b.key] : 99999;
      return ia - ib || a.key.localeCompare(b.key);
    });
  });

  return groups;
}

// 計算 6 維總屬性（含大祭司生戒 / 邪靈手套依最高與次高主屬動態 +X% / +Y%）
function computeSixStatsWithDynamic(allocMap, st, enchBonus) {
  const preStats = {};
  const extFlats = {};
  const basePcts = {};
  STAT_META.forEach((m) => {
    const k = m.key;
    const allocVal = Math.max(1, parseInt(allocMap[k]) || 1);
    const extFlat = (parseFloat(st.jobBonus[k]) || 0) + (parseFloat(st.otherBonus[k]) || 0) + (enchBonus.flat[k] || 0);
    const pctSum = (enchBonus.pct[k] || 0) + (parseFloat(st.otherPctBonus[k]) || 0);
    extFlats[k] = extFlat;
    basePcts[k] = pctSum;
    preStats[k] = Math.floor((allocVal + extFlat) * (1 + pctSum / 100));
  });

  const orderIdx = {};
  STAT_META.forEach((m, idx) => {
    orderIdx[m.key] = idx;
  });
  const ranked = STAT_META.map((m) => m.key).sort((a, b) => preStats[b] - preStats[a] || orderIdx[a] - orderIdx[b]);
  const top1Key = ranked[0];
  const top2Key = ranked[1];

  const includeEquip = st.includeEquips !== false;
  const dynList =
    includeEquip && typeof latestEquipDynamicTopStats !== "undefined" && Array.isArray(latestEquipDynamicTopStats)
      ? latestEquipDynamicTopStats
      : [];

  let top1PctTotal = 0;
  let top2PctTotal = 0;
  dynList.forEach((d) => {
    if (Number.isFinite(d.top1Pct)) top1PctTotal += d.top1Pct;
    if (Number.isFinite(d.top2Pct)) top2PctTotal += d.top2Pct;
  });

  const dynPctByKey = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
  if (top1PctTotal !== 0) dynPctByKey[top1Key] += top1PctTotal;
  if (top2PctTotal !== 0) dynPctByKey[top2Key] += top2PctTotal;

  const stats = {};
  STAT_META.forEach((m) => {
    const k = m.key;
    const allocVal = Math.max(1, parseInt(allocMap[k]) || 1);
    const finalPct = basePcts[k] + dynPctByKey[k];
    stats[k] = Math.floor((allocVal + extFlats[k]) * (1 + finalPct / 100));
  });

  return { stats, dynPctByKey, top1Key, top2Key, top1PctTotal, top2PctTotal };
}

function computeCapabilitySnapshot(statValues, includeExternal) {
  const baseLv = parseInt(playerProfile.baseLv) || 170;
  const jobInfo = getActiveJobInfo();
  const primaryStat = getEffectivePrimaryStat();
  const ench = getEnchantBonusForStats().combat;
  const adj = playerProfile.stats.flatAdjust;

  const odin = {};
  STAT_META.forEach((m) => {
    odin[m.key] = getOdinMultiplier(statValues[m.key]);
  });

  let statPAtk = Math.floor(statValues.luk * 0.5 * odin.luk);
  if (primaryStat === "str") {
    statPAtk += Math.floor(statValues.str * 4 * odin.str);
  } else if (primaryStat === "dex") {
    statPAtk += Math.floor(statValues.dex * 4 * odin.dex);
  }
  const statMAtk = Math.floor(statValues.int * 4 * odin.int);

  const statPDef = Math.floor(statValues.str) + Math.floor(statValues.vit * 0.4);
  const statMDef = Math.floor(statValues.int) + Math.floor(statValues.vit * 0.4);

  const statAspdPts = Math.floor(statValues.agi * 2 * odin.agi);
  const statCritPts = Math.floor(statValues.luk * 2 * odin.luk);
  const statAntiCritPts = Math.floor(statValues.luk * 2 * odin.luk);
  const statHastePts = Math.floor(statValues.dex * 2 * odin.dex);
  const statHitPts = baseLv + Math.floor(statValues.dex * 2 * odin.dex);
  const statFleePts = baseLv + Math.floor(statValues.agi * 2 * odin.agi);

  const ext = includeExternal ? 1 : 0;
  const off = includeExternal ? playerProfile.stats.baseOffsets || {} : {};
  const offNum = (k) => parseFloat(off[k]) || 0;

  const totalPAtkRaw = statPAtk + ext * (ench.p_atk + adj.p_atk);
  const totalPAtkFinal = Math.floor(totalPAtkRaw * (1 + ext * (ench.p_atk_pct / 100))) + offNum("pAtk");

  const totalMAtkRaw = statMAtk + ext * (ench.m_atk + adj.m_atk);
  const totalMAtkFinal = Math.floor(totalMAtkRaw * (1 + ext * (ench.m_atk_pct / 100))) + offNum("mAtk");

  const totalAspdPts = Math.floor((statAspdPts + ext * (ench.aspd_pts + adj.aspd_pts)) * (1 + ext * ((ench.aspd_pct + adj.aspd_pct) / 100))) + offNum("aspdPts");
  const aspdPctFromPts = convertWhiteStat(totalAspdPts, 50, 1);
  const totalAspdPct = Math.min(1000, aspdPctFromPts + ext * (ench.final_aspd + adj.final_aspd));

  const totalCritPts = Math.floor((statCritPts + ext * (ench.crit_pts + adj.crit_pts)) * (1 + ext * ((ench.crit_pct + adj.crit_pct) / 100))) + offNum("critPts");
  const totalCritPct = convertWhiteStat(totalCritPts, 25, 5) + ext * (ench.final_crit + adj.final_crit);

  const totalAntiCritPts = Math.floor((statAntiCritPts + ext * (ench.anti_crit_pts + adj.anti_crit_pts)) * (1 + ext * ((ench.anti_crit_pct + adj.anti_crit_pct) / 100))) + offNum("antiCritPts");
  const totalAntiCritPct = convertWhiteStat(totalAntiCritPts, 25, 5) + ext * (ench.final_anti_crit + adj.final_anti_crit);

  const totalHastePts = Math.floor((statHastePts + ext * (ench.haste_pts + adj.haste_pts)) * (1 + ext * ((ench.haste_pct + adj.haste_pct) / 100))) + offNum("hastePts");
  const hasteCdSec = convertWhiteStat(totalHastePts, 50, 25);
  const hasteCtSec = hasteCdSec / 4;
  const finalHastePct = ext * (ench.final_haste + adj.final_haste);

  const totalHitPts = Math.floor((statHitPts + ext * (ench.hit_pts + adj.hit_pts)) * (1 + ext * ((ench.hit_pct + adj.hit_pct) / 100))) + offNum("hitPts");
  const totalHitPct = convertWhiteStat(totalHitPts, 25, 5) + ext * (ench.final_hit + adj.final_hit);

  const totalFleePts = Math.floor((statFleePts + ext * (ench.flee_pts + adj.flee_pts)) * (1 + ext * ((ench.flee_pct + adj.flee_pct) / 100))) + offNum("fleePts");
  const totalFleePct = convertWhiteStat(totalFleePts, 25, 5) + ext * (ench.final_flee + adj.final_flee);

  const totalPDefPts = Math.floor((statPDef + ext * (ench.p_def + adj.p_def)) * (1 + ext * (ench.p_def_pct / 100))) + offNum("pDefPts");
  const totalPDefPct = convertWhiteStat(totalPDefPts, 25, 5) + ext * ench.final_p_def;

  const totalMDefPts = Math.floor((statMDef + ext * (ench.m_def + adj.m_def)) * (1 + ext * (ench.m_def_pct / 100))) + offNum("mDefPts");
  const totalMDefPct = convertWhiteStat(totalMDefPts, 25, 5) + ext * ench.final_m_def;

  const totalPPenPts = Math.floor(ext * (ench.p_pen + (adj.p_pen || 0)) * (1 + ext * (ench.p_pen_pct / 100))) + offNum("pPenPts");
  const totalPPenPct = convertWhiteStat(totalPPenPts, 25, 5) + ext * (ench.final_pen + (adj.final_pen || 0));

  const totalMPenPts = Math.floor(ext * (ench.m_pen + (adj.m_pen || 0)) * (1 + ext * (ench.m_pen_pct / 100))) + offNum("mPenPts");
  const totalMPenPct = convertWhiteStat(totalMPenPts, 25, 5) + ext * (ench.final_m_pen + (adj.final_m_pen || 0));

  const totalPDmgAdd = Math.floor(ext * (ench.p_dmg_add + (adj.p_dmg_add || 0)) * (1 + ext * (ench.p_dmg_add_pct / 100))) + offNum("pDmgAdd");
  const totalMDmgAdd = Math.floor(ext * (ench.m_dmg_add + (adj.m_dmg_add || 0)) * (1 + ext * (ench.m_dmg_add_pct / 100))) + offNum("mDmgAdd");

  const totalPDmgRed = Math.floor(ext * ench.p_dmg_reduce * (1 + ext * (ench.p_reduce_pct / 100))) + offNum("pDmgRed");
  const totalMDmgRed = Math.floor(ext * ench.m_dmg_reduce * (1 + ext * (ench.m_reduce_pct / 100))) + offNum("mDmgRed");

  const critDmg = ext * (ench.crit_dmg + (adj.crit_dmg || 0));
  const critDmgRed = calcVitCritDmgRed(statValues.vit) + ext * ench.crit_dmg_reduce;

  const vitHpGain = Math.floor(baseLv * jobInfo.hpPerLvVit * statValues.vit * odin.vit);
  const intSpGain = Math.floor(baseLv * jobInfo.spPerLvInt * statValues.int * odin.int);
  const totalHpGain = Math.floor((vitHpGain + ext * ench.max_hp) * (1 + ext * (ench.max_hp_pct / 100))) + offNum("hpGain");
  const totalSpGain = Math.floor((intSpGain + ext * ench.max_sp) * (1 + ext * (ench.max_sp_pct / 100))) + offNum("spGain");

  return {
    pAtk: totalPAtkFinal,
    mAtk: totalMAtkFinal,
    aspdPts: totalAspdPts,
    aspdPct: totalAspdPct,
    critPts: totalCritPts,
    critPct: totalCritPct,
    critDmg,
    antiCritPts: totalAntiCritPts,
    antiCritPct: totalAntiCritPct,
    hastePts: totalHastePts,
    hasteCdSec,
    hasteCtSec,
    finalHastePct,
    hitPts: totalHitPts,
    hitPct: totalHitPct,
    fleePts: totalFleePts,
    fleePct: totalFleePct,
    pDefPts: totalPDefPts,
    pDefPct: totalPDefPct,
    mDefPts: totalMDefPts,
    mDefPct: totalMDefPct,
    pPenPts: totalPPenPts,
    pPenPct: totalPPenPct,
    mPenPts: totalMPenPts,
    mPenPct: totalMPenPct,
    pDmgAdd: totalPDmgAdd,
    mDmgAdd: totalMDmgAdd,
    pDmgAddPct: ext * ench.p_dmg_add_pct,
    mDmgAddPct: ext * ench.m_dmg_add_pct,
    finalPDmg: ext * (ench.final_p_dmg + (adj.final_p_dmg || 0)),
    finalMDmg: ext * (ench.final_m_dmg + (adj.final_m_dmg || 0)),
    pDmgRed: totalPDmgRed,
    mDmgRed: totalMDmgRed,
    pRedPct: ext * ench.p_reduce_pct,
    mRedPct: ext * ench.m_reduce_pct,
    finalPReduce: ext * ench.final_p_reduce,
    finalMReduce: ext * ench.final_m_reduce,
    critDmgRed,
    hpGain: totalHpGain,
    spGain: totalSpGain,
    hpRegenPct: Math.max(0, 1 + ext * ench.hp_regen_pct),
    spRegenPct: Math.max(0, 1 + ext * ench.sp_regen_pct),
    hasHighTierWarning:
      totalCritPts > 35000 ||
      totalAntiCritPts > 35000 ||
      totalHitPts > 35000 ||
      totalFleePts > 35000 ||
      totalPDefPts > 35000 ||
      totalMDefPts > 35000 ||
      totalPPenPts > 35000 ||
      totalMPenPts > 35000,
    finalDmgDeepen: ext * ench.final_dmg_deepen,
    finalDmgRed: ext * ench.final_dmg_red,
  };
}

function renderStatsUI() {
  ensureStatsProfile();
  const st = playerProfile.stats;

  const modeEl = document.getElementById("statModeSelect");
  const extraEl = document.getElementById("statExtraPtsInput");
  const overrideEl = document.getElementById("atkStatOverrideSelect");
  const incEl = document.getElementById("statIncludeEnchantsCheck");
  const incEqEl = document.getElementById("statIncludeEquipsCheck");
  const incCardEl = document.getElementById("statIncludeCardsCheck");
  const incGrowthEl = document.getElementById("statIncludeGrowthCheck");
  const incJobShadowEl = document.getElementById("statIncludeJobShadowCheck");
  if (modeEl) modeEl.value = st.mode;
  if (extraEl) extraEl.value = st.extraStatPts;
  if (overrideEl) overrideEl.value = st.atkStatOverride;
  if (incEl) incEl.checked = st.includeEnchants !== false;
  if (incEqEl) incEqEl.checked = st.includeEquips !== false;
  if (incCardEl) incCardEl.checked = st.includeCards !== false;
  if (incGrowthEl) incGrowthEl.checked = st.includeGrowth !== false;
  if (incJobShadowEl) incJobShadowEl.checked = st.includeJobShadow !== false;

  renderStatAllocRows();
  renderJobBonusCard();
  renderStatsAdjustGrid();
  updateStatsCalculations();
}

function renderStatAllocRows() {
  const container = document.getElementById("statAllocRows");
  if (!container) return;

  const st = playerProfile.stats;
  const enchBonus = getEnchantBonusForStats();
  const ptsStatus = getStatPointsStatus();
  const primaryStat = getEffectivePrimaryStat();
  const isLevelMode = st.mode === "level";
  const singleCap = getSingleStatCap();

  const jobInfo = getActiveJobInfo();
  const hintEl = document.getElementById("statsJobHintTag");
  if (hintEl) {
    const statLabel = STAT_META.find((m) => m.key === primaryStat)?.short || "STR";
    hintEl.innerText = `${jobInfo.name} ➔ 主攻屬性: ${statLabel}`;
  }

  let html = "";
  let isOverCap = false;

  const confirmedAllocMap = {};
  const previewAllocMap = {};
  STAT_META.forEach((m) => {
    const allocVal = parseInt(st.alloc[m.key]) || 1;
    const pendVal = parseInt(pendingStatAlloc[m.key]) || 0;
    confirmedAllocMap[m.key] = allocVal;
    previewAllocMap[m.key] = Math.max(1, allocVal + pendVal);
  });
  const confirmedCalc = computeSixStatsWithDynamic(confirmedAllocMap, st, enchBonus);
  const previewCalc = computeSixStatsWithDynamic(previewAllocMap, st, enchBonus);

  STAT_META.forEach((m) => {
    const allocVal = confirmedAllocMap[m.key];
    const pendVal = parseInt(pendingStatAlloc[m.key]) || 0;
    const previewVal = previewAllocMap[m.key];

    if (isLevelMode && previewVal > singleCap) isOverCap = true;

    const nextCost = getStatUpgradeCost(previewVal);
    const atCap = isLevelMode && previewVal >= singleCap;
    const canAdd1 = !isLevelMode || (!atCap && ptsStatus.remaining >= nextCost);
    const canSub1 = previewVal > 1;

    const confirmedAll = confirmedCalc.stats[m.key];
    const previewAll = previewCalc.stats[m.key];
    const allDelta = previewAll - confirmedAll;

    const isPrimary = m.key === primaryStat;
    const isRebellionLuk = jobInfo.id === "rebellion_4th" && m.key === "luk";

    const pendClass = pendVal > 0 ? "pending-pos" : pendVal < 0 ? "pending-neg" : "pending-zero";
    const pendText = pendVal > 0 ? `+${pendVal}` : `${pendVal}`;
    const costLabel = atCap ? "MAX" : `${nextCost}`;

    html += `
      <div class="stat-alloc-row ${isPrimary ? "is-primary-stat" : ""}">
        <div class="stat-name-cell">
          <strong>${m.name} (${m.short})</strong>
          ${isPrimary ? `<span class="stat-tag-primary">主攻</span>` : ""}
          ${isRebellionLuk ? `<span class="stat-tag-sub">副主屬</span>` : ""}
        </div>

        <div class="stat-btn-cell">
          <button onclick="changeStatAlloc('${m.key}', -10)" ${!canSub1 ? "disabled" : ""}>-10</button>
          <button onclick="changeStatAlloc('${m.key}', -1)" ${!canSub1 ? "disabled" : ""}>-1</button>
        </div>

        <div class="stat-total-cell" style="text-align:center;" id="stat_total_${m.key}">
          <span class="${allDelta !== 0 ? "stat-preview-num" : ""}">${previewAll.toLocaleString()}</span>
        </div>

        <div class="stat-input-cell">
          <input
            type="number"
            min="1"
            value="${previewVal}"
            class="${pendVal !== 0 ? "is-pending-input" : ""}"
            onchange="setStatAllocDirect('${m.key}', this.value)"
          />
        </div>

        <div class="stat-pending-cell ${pendClass}">
          ${pendText}
        </div>

        <div class="stat-cost-cell">
          <span class="cost-pill" title="${atCap ? "已達版本等級上限" : `升下 1 點消耗 ${nextCost}`}">${costLabel}</span>
        </div>

        <div class="stat-btn-cell">
          <button onclick="changeStatAlloc('${m.key}', 1)" ${!canAdd1 ? "disabled" : ""}>+1</button>
          <button onclick="changeStatAlloc('${m.key}', 10)" ${!canAdd1 ? "disabled" : ""}>+10</button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  const hasPend = hasAnyPendingStats();
  const btnCancel = document.getElementById("btnCancelPending");
  const btnConfirm = document.getElementById("btnConfirmPending");
  const noticeEl = document.getElementById("statPendingNotice");
  const barEl = document.getElementById("statConfirmBar");

  if (btnCancel) btnCancel.disabled = !hasPend;
  if (btnConfirm) {
    btnConfirm.disabled = !hasPend || (isLevelMode && (ptsStatus.remaining < 0 || isOverCap));
  }
  if (barEl) barEl.classList.toggle("has-pending", hasPend);
  if (noticeEl) {
    if (hasPend) {
      const diffPts = ptsStatus.spent - ptsStatus.confirmedSpent;
      noticeEl.innerHTML = `<span style="color:#ff5c5c; font-weight:bold;">⚡ 試點預覽中</span>（將${diffPts >= 0 ? "消耗" : "退還"} ${Math.abs(diffPts)} 素質點，確定後生效）`;
    } else {
      noticeEl.innerText = "尚未有暫時試點變更（點擊「+1 / +10」可先紅色預覽變化）";
    }
  }
}

function renderJobBonusCard() {
  const grid = document.getElementById("statJobBonusGrid");
  if (!grid) return;

  const st = playerProfile.stats;
  const enchBonus = getEnchantBonusForStats();
  const order = ["str", "agi", "vit", "int", "dex", "luk"];
  const dynCalc = computeSixStatsWithDynamic(st.alloc, st, enchBonus);

  grid.innerHTML = order
    .map((key) => {
      const meta = STAT_META.find((m) => m.key === key);
      const jobVal = parseFloat(st.jobBonus[key]) || 0;
      const otherVal = parseFloat(st.otherBonus[key]) || 0;
      const enchFlat = enchBonus.flat[key] || 0;
      const totalPct = (enchBonus.pct[key] || 0) + (parseFloat(st.otherPctBonus[key]) || 0) + (dynCalc.dynPctByKey[key] || 0);

      return `
        <div class="job-bonus-row">
          <span class="job-bonus-name">${meta.name} (${meta.short})</span>
          <div class="job-bonus-inputs">
            <label>Job
              <input
                type="number"
                value="${jobVal}"
                onchange="onExternalStatChange('jobBonus', '${key}', this.value)"
              />
            </label>
            <label>其他
              <input
                type="number"
                value="${otherVal}"
                onchange="onExternalStatChange('otherBonus', '${key}', this.value)"
              />
            </label>
            <span class="job-bonus-ench">
              附魔/裝備 +${Math.round(enchFlat * 10) / 10}${totalPct > 0 ? ` (+${totalPct.toFixed(1)}%)` : ""}
            </span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderStatsAdjustGrid() {
  const grid = document.getElementById("statsAdjustGrid");
  if (!grid) return;

  const st = playerProfile.stats;
  const fields = [
    { group: "otherPctBonus", key: "str", label: "額外力量 % (神格/其他)" },
    { group: "otherPctBonus", key: "agi", label: "額外敏捷 % (神格/其他)" },
    { group: "otherPctBonus", key: "vit", label: "額外體質 % (神格/其他)" },
    { group: "otherPctBonus", key: "int", label: "額外智力 % (神格/其他)" },
    { group: "otherPctBonus", key: "dex", label: "額外靈巧 % (神格/其他)" },
    { group: "otherPctBonus", key: "luk", label: "額外幸運 % (神格/其他)" },
    { group: "flatAdjust", key: "p_atk", label: "額外固定物攻 (神格/被動)" },
    { group: "flatAdjust", key: "m_atk", label: "額外固定魔攻 (神格/被動)" },
    { group: "flatAdjust", key: "aspd_pts", label: "額外攻速點數" },
    { group: "flatAdjust", key: "final_aspd", label: "額外最終攻速 %" },
    { group: "flatAdjust", key: "crit_pts", label: "額外暴擊點數" },
    { group: "flatAdjust", key: "final_crit", label: "額外最終暴擊 %" },
    { group: "flatAdjust", key: "haste_pts", label: "額外急速點數" },
    { group: "flatAdjust", key: "final_haste", label: "額外最終急速 %" },
    { group: "flatAdjust", key: "final_hit", label: "額外最終命中 % (如蛇眼)" },
    { group: "flatAdjust", key: "p_pen", label: "額外物防穿透點數" },
    { group: "flatAdjust", key: "final_pen", label: "額外最終物防穿透 %" },
    { group: "flatAdjust", key: "m_pen", label: "額外魔防穿透點數" },
    { group: "flatAdjust", key: "final_m_pen", label: "額外最終魔防穿透 %" },
    { group: "flatAdjust", key: "crit_dmg", label: "額外暴傷附加 %" },
    { group: "flatAdjust", key: "p_dmg_add", label: "額外物傷附加" },
    { group: "flatAdjust", key: "m_dmg_add", label: "額外魔傷附加" },
    { group: "flatAdjust", key: "final_p_dmg", label: "額外最終物傷附加 %" },
    { group: "flatAdjust", key: "final_m_dmg", label: "額外最終魔傷附加 %" },
  ];

  grid.innerHTML = fields
    .map((f) => {
      const val = st[f.group][f.key] || 0;
      return `
        <div class="stats-adjust-item">
          <label>${f.label}</label>
          <input
            type="number"
            step="0.1"
            value="${val}"
            onchange="onExternalStatChange('${f.group}', '${f.key}', this.value)"
          />
        </div>
      `;
    })
    .join("");
}

function toggleStatsExtraBox() {
  const box = document.getElementById("statsExtraAdjustBox");
  const tag = document.getElementById("statsExtraToggleTag");
  if (!box) return;
  const open = box.style.display === "none";
  box.style.display = open ? "block" : "none";
  if (tag) tag.innerText = open ? "▲ 收合微調" : "▼ 展開微調";
}

function onStatSettingChange() {
  const st = playerProfile.stats;
  st.mode = document.getElementById("statModeSelect").value;
  st.extraStatPts = parseInt(document.getElementById("statExtraPtsInput").value) || 0;
  st.atkStatOverride = document.getElementById("atkStatOverrideSelect").value;
  const incEl = document.getElementById("statIncludeEnchantsCheck");
  if (incEl) st.includeEnchants = incEl.checked;
  const incEqEl = document.getElementById("statIncludeEquipsCheck");
  if (incEqEl) st.includeEquips = incEqEl.checked;
  const incCardEl = document.getElementById("statIncludeCardsCheck");
  if (incCardEl) st.includeCards = incCardEl.checked;
  const incGrowthEl = document.getElementById("statIncludeGrowthCheck");
  if (incGrowthEl) st.includeGrowth = incGrowthEl.checked;
  const incJobShadowEl = document.getElementById("statIncludeJobShadowCheck");
  if (incJobShadowEl) st.includeJobShadow = incJobShadowEl.checked;
  saveProfile();
  renderStatAllocRows();
  renderJobBonusCard();
  updateStatsCalculations();
}

function onExternalStatChange(group, key, val) {
  playerProfile.stats[group][key] = parseFloat(val) || 0;
  saveProfile();
  renderStatAllocRows();
  renderJobBonusCard();
  updateStatsCalculations();
}

function changeStatAlloc(statKey, delta) {
  const st = playerProfile.stats;
  const baseVal = parseInt(st.alloc[statKey]) || 1;
  let pend = parseInt(pendingStatAlloc[statKey]) || 0;
  const singleCap = getSingleStatCap();

  if (delta > 0) {
    for (let i = 0; i < delta; i++) {
      const curPreview = baseVal + pend;
      const cost = getStatUpgradeCost(curPreview);
      if (st.mode === "level" && (curPreview >= singleCap || getStatPointsStatus().remaining < cost)) {
        break;
      }
      pend += 1;
      pendingStatAlloc[statKey] = pend;
    }
  } else {
    const minPend = 1 - baseVal;
    pendingStatAlloc[statKey] = Math.max(minPend, pend + delta);
  }

  renderStatAllocRows();
  updateStatsCalculations();
}

function confirmPendingStats() {
  const st = playerProfile.stats;
  const ptsStatus = getStatPointsStatus();
  const singleCap = getSingleStatCap();
  const isOverCap = st.mode === "level" && STAT_META.some((m) => Math.max(1, (parseInt(st.alloc[m.key]) || 1) + (parseInt(pendingStatAlloc[m.key]) || 0)) > singleCap);

  if (st.mode === "level" && (ptsStatus.remaining < 0 || isOverCap)) {
    alert("剩餘點數不足或超過版本單項上限，無法套用！");
    return;
  }
  STAT_META.forEach((m) => {
    const baseVal = parseInt(st.alloc[m.key]) || 1;
    const pend = parseInt(pendingStatAlloc[m.key]) || 0;
    st.alloc[m.key] = Math.max(1, baseVal + pend);
    pendingStatAlloc[m.key] = 0;
  });
  saveProfile();
  renderStatAllocRows();
  updateStatsCalculations();
  showToast("✅ 已套用本次素質配點！");
}

function cancelPendingStats() {
  STAT_META.forEach((m) => {
    pendingStatAlloc[m.key] = 0;
  });
  renderStatAllocRows();
  updateStatsCalculations();
}

function setStatAllocDirect(statKey, rawVal) {
  const st = playerProfile.stats;
  let target = Math.max(1, parseInt(rawVal) || 1);
  pendingStatAlloc[statKey] = 0;

  if (st.mode === "level") {
    const singleCap = getSingleStatCap();
    const cappedTarget = Math.min(target, singleCap);
    let otherSpent = 0;
    STAT_META.forEach((m) => {
      if (m.key !== statKey) otherSpent += getStatTotalCost(st.alloc[m.key]);
    });
    const maxAllowedTotal = getStatPointsStatus().totalAvailable;
    let cur = 1;
    while (cur < cappedTarget) {
      const cost = getStatUpgradeCost(cur);
      if (otherSpent + getStatTotalCost(cur) + cost > maxAllowedTotal) break;
      cur++;
    }
    target = cur;
  }

  st.alloc[statKey] = target;
  saveProfile();
  renderStatAllocRows();
  updateStatsCalculations();
}

function resetStatAlloc() {
  if (!confirm("確定要將 6 維素質加點全部歸 1 重置嗎？")) return;
  STAT_META.forEach((m) => {
    playerProfile.stats.alloc[m.key] = 1;
    pendingStatAlloc[m.key] = 0;
  });
  saveProfile();
  renderStatAllocRows();
  updateStatsCalculations();
  showToast("🔄 已重置 6 維素質配點！");
}

function updateStatsCalculations() {
  if (typeof playerProfile === "undefined" || !playerProfile.stats) return;
  const st = playerProfile.stats;
  const ptsStatus = getStatPointsStatus();
  const enchBonus = getEnchantBonusForStats();
  const jobInfo = getActiveJobInfo();

  renderStatAllocRows();
  renderJobBonusCard();

  const badgeEl = document.getElementById("statPointsBadge");
  const summaryEl = document.getElementById("statPointsSummaryText");
  const detailEl = document.getElementById("statPointsDetailText");

  if (badgeEl && summaryEl && detailEl) {
    if (st.mode === "level") {
      const singleCap = getSingleStatCap();
      const isOver = ptsStatus.remaining < 0;
      badgeEl.className = isOver ? "badge badge-manual" : "badge badge-auto";
      badgeEl.innerText = isOver ? "點數超額" : `Lv.${ptsStatus.baseLv} 制限`;
      summaryEl.style.color = isOver ? "var(--accent-red)" : "var(--accent-gold)";
      summaryEl.innerText = `剩餘點數: ${ptsStatus.remaining.toLocaleString()}`;
      detailEl.innerText = `版本單項上限: ${singleCap} ｜ 等級總點數: ${ptsStatus.levelPts.toLocaleString()} ｜ 已使用: ${ptsStatus.spent.toLocaleString()} / ${ptsStatus.totalAvailable.toLocaleString()}`;
    } else {
      badgeEl.className = "badge badge-manual";
      badgeEl.innerText = "自由模式";
      summaryEl.style.color = "var(--accent-gold)";
      summaryEl.innerText = `自由測試中（已消耗 ${ptsStatus.spent.toLocaleString()} 點）`;
      detailEl.innerText = `Lv.${ptsStatus.baseLv} 原生總點為 ${ptsStatus.levelPts.toLocaleString()} 點（目前不鎖總點與單項上限）`;
    }
  }

  const confirmedAllocMap = {};
  const previewAllocMap = {};
  STAT_META.forEach((m) => {
    const baseAlloc = parseInt(st.alloc[m.key]) || 1;
    const pend = parseInt(pendingStatAlloc[m.key]) || 0;
    confirmedAllocMap[m.key] = baseAlloc;
    previewAllocMap[m.key] = Math.max(1, baseAlloc + pend);
  });

  const confirmedCalc = computeSixStatsWithDynamic(confirmedAllocMap, st, enchBonus);
  const previewCalc = computeSixStatsWithDynamic(previewAllocMap, st, enchBonus);
  const confirmedStats = confirmedCalc.stats;
  const previewStats = previewCalc.stats;

  const confirmedSnap = computeCapabilitySnapshot(confirmedStats, true);
  const previewSnap = computeCapabilitySnapshot(previewStats, true);

  renderStatsSummaryPanels(confirmedSnap, previewSnap, jobInfo, confirmedStats, previewStats, confirmedCalc);
}

function onBaseOffsetInput(snapKey, newOffsetVal) {
  playerProfile.stats.baseOffsets[snapKey] = Math.round(parseFloat(newOffsetVal) || 0);
  saveProfile();
  updateStatsCalculations();
}

function onCalibrateInput(snapKey, targetGameVal) {
  const st = playerProfile.stats;
  const enchBonus = getEnchantBonusForStats();
  const baseStats = computeSixStatsWithDynamic(st.alloc, st, enchBonus).stats;

  const prevOff = st.baseOffsets[snapKey] || 0;
  st.baseOffsets[snapKey] = 0;
  const rawSnap = computeCapabilitySnapshot(baseStats, true);
  const rawVal = rawSnap[snapKey] || 0;
  const parsed = parseFloat(targetGameVal);
  st.baseOffsets[snapKey] = !Number.isFinite(parsed) ? prevOff : Math.round(parsed - rawVal);

  saveProfile();
  updateStatsCalculations();
}

function resetBaseOffsets() {
  if (!confirm("確定要將所有基底值歸零嗎？")) return;
  Object.keys(playerProfile.stats.baseOffsets).forEach((k) => {
    playerProfile.stats.baseOffsets[k] = 0;
  });
  saveProfile();
  updateStatsCalculations();
  showToast("🔄 已歸零所有基底值！");
}

let statsEffectsFilter = "all";

function setStatsEffectsFilter(cat) {
  statsEffectsFilter = cat || "all";
  if (typeof updateStatsCalculations === "function") updateStatsCalculations();
}

function detectHasTriggerText(text) {
  if (!text) return false;
  return /機率|冷卻|CD|持續\s*\d|每\s*\d+\s*秒|觸發|攻擊時|受擊|被攻擊|暴擊時|被治療|釋放|施放|技能傷害時|普攻或技能|擊敗|斬殺|自動念咒/.test(String(text));
}

function formatPassiveStatsSummary(statMap) {
  if (!statMap || typeof statMap !== "object") return "";
  const dictMap = {};
  if (typeof STAT_DICT !== "undefined") {
    STAT_DICT.forEach((d) => {
      dictMap[d.key] = d;
    });
  }
  const parts = [];
  Object.entries(statMap).forEach(([k, rawV]) => {
    const v = parseFloat(rawV);
    if (!Number.isFinite(v) || Math.abs(v) < 1e-6) return;
    const def = dictMap[k];
    const extraMeta = EXTRA_STAT_LABEL_MAP[k] || (typeof CARD_EXTRA_STAT_LABELS !== "undefined" ? CARD_EXTRA_STAT_LABELS[k] : null);
    const rawLabel = def ? def.label : extraMeta ? extraMeta.label : k;
    const cleanLabel = rawLabel.replace(/\s*%$/, "").replace(/^對/, "");
    const isPct = def ? def.unit === "%" : extraMeta ? !!extraMeta.isPct : /_pct$|_dmg$|_red$|_reduce$|^final_|^elem_|^race_|^size_|^res_|^all_race_/.test(k);
    const rounded = Math.round(v * 100) / 100;
    const numTxt = Number.isInteger(rounded) ? rounded.toLocaleString() : rounded.toFixed(1);
    parts.push(`${cleanLabel} ${v >= 0 ? "+" : ""}${numTxt}${isPct ? "%" : ""}`);
  });
  return parts.join("、");
}

function renderStatsSummaryPanels(base, preview, jobInfo, baseStats, previewStats, dynMeta) {
  const baseBox = document.getElementById("statsBaseSummaryContent");
  const detailBox = document.getElementById("statsDetailSummaryContent");
  if (!baseBox || !detailBox) return;

  const hasPend = hasAnyPendingStats();
  const off = playerProfile.stats.baseOffsets || {};

  const badgeDetail = document.getElementById("statsPendingBadgeDetail");
  if (badgeDetail) badgeDetail.innerText = hasPend ? "🔴 含本次暫時增加" : "";

  const fmtFloatDelta = (bVal, pVal, unit = "%", decimals = 2) => {
    const diff = pVal - bVal;
    const baseStr = `${bVal.toFixed(decimals)}${unit}`;
    if (!hasPend || Math.abs(diff) < 0.005) return baseStr;
    const sign = diff > 0 ? "+" : "";
    return `${baseStr}<span class="stat-pending-delta">${sign}${diff.toFixed(decimals)}${unit}</span>`;
  };

  const baseRows = [
    { key: "hpGain", label: "最大HP", highlight: false },
    { key: "spGain", label: "最大SP", highlight: false },
    { key: "pAtk", label: "物理攻擊", highlight: true },
    { key: "mAtk", label: "魔法攻擊", highlight: true },
    { key: "pDefPts", label: "物理防禦", highlight: false },
    { key: "mDefPts", label: "魔法防禦", highlight: false },
    { key: "pPenPts", label: "物防穿透", highlight: false },
    { key: "mPenPts", label: "魔防穿透", highlight: false },
    { key: "pDmgAdd", label: "物傷附加", highlight: false },
    { key: "mDmgAdd", label: "魔傷附加", highlight: false },
    { key: "pDmgRed", label: "物傷減免", highlight: false },
    { key: "mDmgRed", label: "魔傷減免", highlight: false },
    { key: "hitPts", label: "命中", highlight: false },
    { key: "fleePts", label: "閃避", highlight: false },
    { key: "critPts", label: "暴擊", highlight: false },
    { key: "antiCritPts", label: "防暴", highlight: false },
    { key: "aspdPts", label: "攻速", highlight: false },
    { key: "hastePts", label: "急速", highlight: false },
  ];

  let baseHtml = baseRows
    .map((r) => {
      const offVal = Math.round(parseFloat(off[r.key]) || 0);
      const diff = preview[r.key] - base[r.key];
      const deltaHtml = hasPend && diff !== 0 ? `<span class="stat-pending-delta">${diff > 0 ? "+" : ""}${diff.toLocaleString()}</span>` : `<span style="color:var(--text-sub); opacity:0.35;">-</span>`;

      return `
        <div class="base-stat-row">
          <span class="stat-label">${r.label}</span>
          <input
            type="number"
            class="base-offset-input"
            value="${offVal}"
            title="先天/等級/其他基底值 (可直接修改)"
            onchange="onBaseOffsetInput('${r.key}', this.value)"
          />
          <input
            type="number"
            class="base-total-input ${r.highlight ? "is-highlight" : ""}"
            value="${base[r.key]}"
            title="直接輸入遊戲面板數字，會自動反推左側基底"
            onchange="onCalibrateInput('${r.key}', this.value)"
          />
          <div class="base-delta-cell">${deltaHtml}</div>
        </div>
      `;
    })
    .join("");

  const critDiff = preview.critDmgRed - base.critDmgRed;
  const critDeltaHtml =
    hasPend && Math.abs(critDiff) >= 0.005 ? `<span class="stat-pending-delta">${critDiff > 0 ? "+" : ""}${critDiff.toFixed(2)}%</span>` : `<span style="color:var(--text-sub); opacity:0.35;">-</span>`;

  baseHtml += `
    <div class="base-stat-row">
      <span class="stat-label">暴傷減免</span>
      <span style="text-align:center; font-size:11px; color:var(--text-sub);">VIT=${baseStats.vit}</span>
      <span class="stat-value highlight" style="text-align:center;">${base.critDmgRed.toFixed(2)}%</span>
      <div class="base-delta-cell">${critDeltaHtml}</div>
    </div>
  `;
  baseBox.innerHTML = baseHtml;

  const baseHpRegen = Math.max(0, Math.floor(Math.max(0, base.hpGain) * (base.hpRegenPct / 100)));
  const prevHpRegen = Math.max(0, Math.floor(Math.max(0, preview.hpGain) * (preview.hpRegenPct / 100)));
  const baseSpRegen = Math.max(0, Math.floor(Math.max(0, base.spGain) * (base.spRegenPct / 100)));
  const prevSpRegen = Math.max(0, Math.floor(Math.max(0, preview.spGain) * (preview.spRegenPct / 100)));

  const fmtIntDelta = (bVal, pVal) => {
    const diff = pVal - bVal;
    const baseStr = `${bVal.toLocaleString()}`;
    if (!hasPend || diff === 0) return baseStr;
    const sign = diff > 0 ? "+" : "";
    return `${baseStr}<span class="stat-pending-delta">${sign}${diff.toLocaleString()}</span>`;
  };

  const fmtPctVal = (v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
  const fmtExtraVal = (item) => {
    if (item.isPct) return `${item.val >= 0 ? "+" : ""}${item.val.toFixed(2)}%`;
    const r = Math.round(item.val * 10) / 10;
    const txt = Number.isInteger(r) ? r.toLocaleString() : r.toFixed(1);
    return `${r >= 0 ? "+" : ""}${txt}`;
  };

  const extraGroups = collectExtraDetailedStats();
  const shortDetailLabel = (lbl) =>
    String(lbl || "")
      .replace(/\s*%$/, "")
      .replace(/魔物(?=增傷|減傷)/g, "");

  const renderPairCell = (cell, side) => {
    const sideCls = side === "atk" ? "is-atk-cell" : "is-def-cell";
    if (!cell) {
      return `<div class="stat-row ${sideCls} is-empty-cell"><span class="stat-label">-</span><span class="stat-value">-</span></div>`;
    }
    const labelTxt = escapeStatsHtml(shortDetailLabel(cell.label));
    const valHtml = cell.valHtml !== undefined ? cell.valHtml : fmtExtraVal(cell);
    const vCls = cell.valClass || "";
    const emptyCls = cell.isEmpty ? "is-empty-cell" : "";
    return `
      <div class="stat-row ${sideCls} ${emptyCls}" title="${escapeStatsHtml(cell.label)}">
        <span class="stat-label">${labelTxt}</span>
        <span class="stat-value ${vCls}">${valHtml}</span>
      </div>`;
  };

  const renderPairedSection = (title, pairs, leftHead = "⚔️ 攻擊 / 增傷", rightHead = "🛡️ 防禦 / 減傷") => {
    if (!pairs || pairs.length === 0) return "";
    const rows = pairs
      .map((p) => `${renderPairCell(p.left, "atk")}${renderPairCell(p.right, "def")}`)
      .join("");
    return `
      <div class="stat-section">
        <div class="stat-section-title">${title}</div>
        <div class="stats-detail-pair-head">
          <span class="stats-col-tag is-atk">${leftHead}</span>
          <span class="stats-col-tag is-def">${rightHead}</span>
        </div>
        <div class="stats-detail-kv-grid">${rows}</div>
      </div>`;
  };

  const buildSpecPairs = (items, defs) => {
    if (!items || items.length === 0) return [];
    const byKey = {};
    items.forEach((it) => {
      byKey[it.key] = it;
    });
    const used = new Set();
    const pairs = [];
    defs.forEach(([atkKey, defKey, atkFallback, defFallback, atkCls = "green", defCls = ""]) => {
      const a = byKey[atkKey];
      const d = byKey[defKey];
      if (!a && !d) return;
      if (a) used.add(atkKey);
      if (d) used.add(defKey);
      pairs.push({
        left: a
          ? { label: a.label, val: a.val, isPct: a.isPct, valClass: atkCls }
          : { label: atkFallback, valHtml: "-", isEmpty: true },
        right: d
          ? { label: d.label, val: d.val, isPct: d.isPct, valClass: defCls }
          : { label: defFallback, valHtml: "-", isEmpty: true },
      });
    });
    // 未配對的殘餘項目依增傷/減傷關鍵字分列左右
    const remAtk = [];
    const remDef = [];
    items.forEach((it) => {
      if (used.has(it.key)) return;
      if (/red|res_|def|reduce|resist|heal_receive|reflect/.test(it.key) || /減傷|減免|抗性|抵抗|防禦/.test(it.label)) {
        remDef.push({ label: it.label, val: it.val, isPct: it.isPct, valClass: "" });
      } else {
        remAtk.push({ label: it.label, val: it.val, isPct: it.isPct, valClass: "green" });
      }
    });
    const maxLen = Math.max(remAtk.length, remDef.length);
    for (let i = 0; i < maxLen; i++) {
      pairs.push({ left: remAtk[i] || null, right: remDef[i] || null });
    }
    return pairs;
  };

  const ELEM_LIST = [
    ["neutral", "無屬性"],
    ["fire", "火屬性"],
    ["water", "水屬性"],
    ["wind", "風屬性"],
    ["earth", "地屬性"],
    ["poison", "毒屬性"],
    ["holy", "聖屬性"],
    ["dark", "暗屬性"],
    ["ghost", "念屬性"],
    ["undead", "不死屬性"],
  ];
  const RACE_LIST = [
    ["angel", "天使系"],
    ["brute", "動物系"],
    ["demon", "惡魔系"],
    ["dragon", "龍族系"],
    ["fish", "魚貝系"],
    ["formless", "無形系"],
    ["human", "人形系"],
    ["insect", "昆蟲系"],
    ["plant", "植物系"],
    ["undead", "不死系"],
  ];
  const elemRaceSizeDefs = [
    ["size_large", "size_red_large", "大體型增傷", "受大體型減傷"],
    ["size_medium", "size_red_medium", "中體型增傷", "受中體型減傷"],
    ["size_small", "size_red_small", "小體型增傷", "受小體型減傷"],
    ...ELEM_LIST.map(([e, n]) => [`elem_${e}`, `res_${e}`, `${n}增強`, `${n}抵抗`]),
    ...ELEM_LIST.map(([e, n]) => [`elem_tgt_${e}`, `elem_red_${e}`, `對${n}增傷`, `受${n}減傷`]),
    ["all_race_dmg", "all_race_red", "全種族增傷", "受全種族減傷"],
    ...RACE_LIST.map(([r, n]) => [`race_${r}`, `race_red_${r}`, `對${n}增傷`, `受${n}減傷`]),
  ];
  const pvpPairDefs = [
    ["pvp_final_p_dmg", "pvp_final_p_reduce", "PVP 最終物傷", "PVP 最終物減", "highlight", "highlight"],
    ["pvp_final_m_dmg", "pvp_final_m_reduce", "PVP 最終魔傷", "PVP 最終魔減", "highlight", "highlight"],
    ["pvp_p_dmg_add", "pvp_p_dmg_red", "PVP 物傷附加", "PVP 物傷減免", "highlight", "highlight"],
    ["pvp_m_dmg_add", "pvp_m_dmg_red", "PVP 魔傷附加", "PVP 魔傷減免", "highlight", "highlight"],
    ["pvp_dmg_add", "pvp_dmg_red", "PVP 增傷", "PVP 減傷", "highlight", "highlight"],
  ];
  const utilityPairDefs = [
    ["p_lifesteal", "heal_bonus", "物理吸血", "治療加成", "green", ""],
    ["m_lifesteal", "heal_receive_bonus", "魔法吸血", "受治療加成", "green", ""],
    ["p_reflect", "debuff_reduce", "物理反彈", "異常時間減免", "", ""],
    ["m_reflect", "debuff_resist", "魔法反彈", "異常狀態抗性", "", ""],
    ["debuff_pen", "move_speed", "異常狀態穿透", "移動速度", "", ""],
    ["debuff_boost", "sp_cost_pct", "異常效果強化", "SP 消耗調整", "", ""],
  ];

  const renderExtraSection = (title, items, valClass = "") => {
    if (!items || items.length === 0) return "";
    const rows = items
      .map(
        (it) => `
      <div class="stat-row">
        <span class="stat-label">${escapeStatsHtml(it.label)}:</span>
        <span class="stat-value ${valClass}">${fmtExtraVal(it)}</span>
      </div>`,
      )
      .join("");
    return `
      <div class="stat-section">
        <div class="stat-section-title">${title}</div>
        <div class="stats-detail-kv-grid">${rows}</div>
      </div>`;
  };

  const hpRegenLabel = Math.abs(base.hpRegenPct - 1) > 1e-4 ? `HP 恢復 (${base.hpRegenPct.toFixed(1)}%)` : "HP 恢復 (1%)";
  const spRegenLabel = Math.abs(base.spRegenPct - 1) > 1e-4 ? `SP 恢復 (${base.spRegenPct.toFixed(1)}%)` : "SP 恢復 (1%)";

  const includeEquip = playerProfile.stats.includeEquips !== false;
  const top1Short = dynMeta && dynMeta.top1Key ? (STAT_META.find((m) => m.key === dynMeta.top1Key)?.short || "") : "";
  const top2Short = dynMeta && dynMeta.top2Key ? (STAT_META.find((m) => m.key === dynMeta.top2Key)?.short || "") : "";

  const activeSuits =
    includeEquip && typeof latestEquipActiveSuits !== "undefined" && Array.isArray(latestEquipActiveSuits) ? latestEquipActiveSuits : [];
  const activeExclusives =
    includeEquip && typeof latestEquipExclusives !== "undefined" && Array.isArray(latestEquipExclusives) ? latestEquipExclusives : [];
  const includeCards = playerProfile.stats.includeCards !== false;
  const activeCardSuits =
    includeCards && typeof latestCardActiveSuits !== "undefined" && Array.isArray(latestCardActiveSuits) ? latestCardActiveSuits : [];
  const activeCardSpecials =
    includeCards && typeof latestCardSpecialEffects !== "undefined" && Array.isArray(latestCardSpecialEffects)
      ? latestCardSpecialEffects
      : [];
  const activeModuleEffects = collectActiveModuleEffects();

  const marginalPairs = [
    {
      left: { label: "最終暴擊 %", valHtml: fmtFloatDelta(base.critPct, preview.critPct, "%"), valClass: "green" },
      right: { label: "最終防暴 %", valHtml: fmtFloatDelta(base.antiCritPct, preview.antiCritPct, "%") },
    },
    {
      left: { label: "最終命中 %", valHtml: fmtFloatDelta(base.hitPct, preview.hitPct, "%") },
      right: { label: "最終閃避 %", valHtml: fmtFloatDelta(base.fleePct, preview.fleePct, "%") },
    },
    {
      left: { label: "最終物穿 %", valHtml: fmtFloatDelta(base.pPenPct, preview.pPenPct, "%"), valClass: "green" },
      right: { label: "物防效果 %", valHtml: fmtFloatDelta(base.pDefPct, preview.pDefPct, "%") },
    },
    {
      left: { label: "最終魔穿 %", valHtml: fmtFloatDelta(base.mPenPct, preview.mPenPct, "%"), valClass: "green" },
      right: { label: "魔防效果 %", valHtml: fmtFloatDelta(base.mDefPct, preview.mDefPct, "%") },
    },
    {
      left: { label: "最終攻速 %", valHtml: fmtFloatDelta(base.aspdPct, preview.aspdPct, "%"), valClass: "green" },
      right: { label: "急速減冷卻", valHtml: `-${fmtFloatDelta(base.hasteCdSec, preview.hasteCdSec, "s")}`, valClass: "highlight" },
    },
    {
      left: { label: "最終急速 %", valHtml: fmtPctVal(base.finalHastePct), valClass: "highlight" },
      right: { label: "急速減吟唱", valHtml: `-${fmtFloatDelta(base.hasteCtSec, preview.hasteCtSec, "s")}`, valClass: "highlight" },
    },
  ];

  const dmgMultPairs = [
    {
      left: { label: "最終物傷附加", valHtml: fmtPctVal(base.finalPDmg), valClass: "green" },
      right: { label: "最終物傷減免", valHtml: fmtPctVal(base.finalPReduce) },
    },
    {
      left: { label: "最終魔傷附加", valHtml: fmtPctVal(base.finalMDmg), valClass: "green" },
      right: { label: "最終魔傷減免", valHtml: fmtPctVal(base.finalMReduce) },
    },
  ];
  if (Math.abs(base.pDmgAddPct) > 1e-6 || Math.abs(base.pRedPct) > 1e-6) {
    dmgMultPairs.push({
      left: { label: "物傷附加 %", valHtml: fmtPctVal(base.pDmgAddPct), valClass: "green" },
      right: { label: "物傷減免 %", valHtml: fmtPctVal(base.pRedPct) },
    });
  }
  if (Math.abs(base.mDmgAddPct) > 1e-6 || Math.abs(base.mRedPct) > 1e-6) {
    dmgMultPairs.push({
      left: { label: "魔傷附加 %", valHtml: fmtPctVal(base.mDmgAddPct), valClass: "green" },
      right: { label: "魔傷減免 %", valHtml: fmtPctVal(base.mRedPct) },
    });
  }
  dmgMultPairs.push(
    {
      left: { label: "最終傷害加深", valHtml: fmtPctVal(base.finalDmgDeepen), valClass: "highlight" },
      right: { label: "最終傷害減免", valHtml: fmtPctVal(base.finalDmgRed), valClass: "highlight" },
    },
    {
      left: { label: "暴傷附加 %", valHtml: fmtPctVal(base.critDmg), valClass: "highlight" },
      right: { label: "暴傷減免 %", valHtml: fmtFloatDelta(base.critDmgRed, preview.critDmgRed, "%") },
    },
  );

  detailBox.innerHTML = `
    ${renderPairedSection("邊際遞減換算 % (含附魔、裝備、卡片與養成最終%)", marginalPairs, "⚔️ 攻擊向", "🛡️ 防禦／輔助向")}
    ${renderPairedSection("傷害倍率與減傷 % (含套裝與武器覺醒)", dmgMultPairs, "⚔️ 增傷倍率", "🛡️ 減傷倍率")}

    <div class="stat-section">
      <div class="stat-section-title">高級屬性 (5秒恢復)</div>
      <div class="stats-detail-kv-grid">
        <div class="stat-row is-def-cell">
          <span class="stat-label">${hpRegenLabel}</span>
          <span class="stat-value">${fmtIntDelta(baseHpRegen, prevHpRegen)}</span>
        </div>
        <div class="stat-row is-def-cell">
          <span class="stat-label">${spRegenLabel}</span>
          <span class="stat-value">${fmtIntDelta(baseSpRegen, prevSpRegen)}</span>
        </div>
      </div>
    </div>

    ${renderPairedSection("元素 / 體型 / 種族特化", buildSpecPairs(extraGroups.elemRaceSize, elemRaceSizeDefs), "⚔️ 攻擊增傷", "🛡️ 防禦減傷 / 抗性")}
    ${renderPairedSection("PVP 對戰特化", buildSpecPairs(extraGroups.pvp, pvpPairDefs), "⚔️ PVP 攻擊", "🛡️ PVP 防禦")}
    ${renderPairedSection("治療 / 吸血 / 反彈與負面狀態", buildSpecPairs(extraGroups.utility, utilityPairDefs), "⚔️ 吸血 / 輸出輔助", "🛡️ 治療 / 防禦抗性")}
    ${renderExtraSection("其他 / 自訂詞條", extraGroups.custom)}
  `;

  // 底部全寬：全站生效套裝、專屬、卡片、養成與影裝特效（三態雙標籤：純常駐 / 混合型 / 純觸發）
  const effectsWrap = document.getElementById("statsEffectsSummaryWrap");
  const effectsTitle = document.getElementById("statsEffectsSummaryTitle");
  const effectsFilterBar = document.getElementById("statsEffectsFilterBar");
  const effectsContent = document.getElementById("statsEffectsSummaryContent");
  if (effectsWrap && effectsContent) {
    const buildEffectBadges = (mode, customPassiveLabel, mutedLabel) => {
      if (mutedLabel) {
        return `<span class="growth-active-pill is-muted">${escapeStatsHtml(mutedLabel)}</span>`;
      }
      if (mode === "hybrid") {
        return `<div class="growth-active-pill-group"><span class="growth-active-pill is-passive">${escapeStatsHtml(customPassiveLabel || "✓ 含常駐")}</span><span class="growth-active-pill">⚡ 實戰觸發</span></div>`;
      }
      if (mode === "passive") {
        return `<span class="growth-active-pill is-passive">${escapeStatsHtml(customPassiveLabel || "✓ 常駐已計入")}</span>`;
      }
      return `<span class="growth-active-pill">⚡ 實戰觸發</span>`;
    };

    const unified = [];
    activeSuits.forEach((su) => {
      const plainDesc = String(su.descHtml || "").replace(/<[^>]+>/g, "");
      const hasTrigger = detectHasTriggerText(plainDesc);
      const isHybrid = !!su.hasPanelBonus && hasTrigger;
      const mode = isHybrid ? "hybrid" : su.hasPanelBonus ? "passive" : "trigger";
      const mutedLabel = !su.hasPanelBonus && su.hasSuitBonusRule ? "未計入面板" : "";
      const passiveNote = isHybrid ? formatPassiveStatsSummary(su.passiveStats) : "";
      unified.push({
        cat: "equip",
        title: `${su.name}${su.rarTag ? ` (${su.rarTag})` : ""}`,
        source: `套裝·${su.tierCount}件${su.skill ? ` · ${su.skill}` : ""} · 吃改${su.ascendLv}`,
        badgeHtml: buildEffectBadges(mode, "", mutedLabel),
        passiveNote,
        descHtml: su.descHtml,
        cardMode: mutedLabel ? "trigger" : mode,
      });
    });
    activeExclusives.forEach((ex) => {
      const hasTrigger = detectHasTriggerText(ex.text);
      const hasPassive = !!ex.hasPassive || !!ex.hasDynamic;
      let mutedLabel = "";
      let customPassiveLabel = "";
      let dynamicNote = "";
      if (ex.hasDynamic && Array.isArray(ex.dynamicTopStats) && ex.dynamicTopStats.length > 0) {
        const d = ex.dynamicTopStats[0];
        const targetHint = top1Short && top2Short ? `${top1Short}+${d.top1Pct}%/${top2Short}+${d.top2Pct}%` : "";
        customPassiveLabel = hasTrigger ? "✓ 含動態常駐" : `✓ 動態計入${targetHint ? ` ${targetHint}` : ""}`;
        dynamicNote = targetHint;
      } else if (!hasPassive) {
        if (ex.disabledByToggle) mutedLabel = "未計入面板";
        else if (ex.skippedDuplicate) mutedLabel = "同裝備僅生效 1 件";
        else if (ex.skippedSlotOnly) mutedLabel = "僅主手生效";
        else if (ex.minRefineHint != null) mutedLabel = `精煉 +${ex.minRefineHint} 起計入`;
      }
      const isHybrid = hasPassive && hasTrigger;
      const mode = isHybrid ? "hybrid" : hasPassive ? "passive" : "trigger";
      const staticNote = formatPassiveStatsSummary(ex.appliedStats);
      const passiveNote = isHybrid ? [staticNote, dynamicNote].filter(Boolean).join("、") : "";
      unified.push({
        cat: "equip",
        title: `${ex.name} (改${ex.ascendLv})`,
        source: "裝備專屬",
        badgeHtml: buildEffectBadges(mode, customPassiveLabel, mutedLabel),
        passiveNote,
        descHtml: escapeStatsHtml(ex.text).replace(/\n/g, "<br>"),
        cardMode: mutedLabel ? "trigger" : mode,
      });
    });
    activeCardSuits.forEach((cs) => {
      const hasTrigger = detectHasTriggerText(cs.effect);
      const mode = hasTrigger ? "trigger" : "passive";
      unified.push({
        cat: "card",
        title: cs.name,
        source: `套卡 ${cs.matchedCount}/${cs.totalCount}`,
        badgeHtml: hasTrigger
          ? `<div class="growth-active-pill-group"><span class="growth-active-pill is-passive">✓ 套卡已啟用</span><span class="growth-active-pill">⚡ 實戰觸發</span></div>`
          : `<span class="growth-active-pill is-passive">✓ 套卡已啟用</span>`,
        passiveNote: "",
        descHtml: escapeStatsHtml(cs.effect).replace(/\n/g, "<br>"),
        cardMode: hasTrigger ? "hybrid" : "passive",
      });
    });
    activeCardSpecials.forEach((sp) => {
      unified.push({
        cat: "card",
        title: sp.cardName,
        source: `卡片·${sp.slotLabel}`,
        badgeHtml: `<span class="growth-active-pill">⚡ 實戰觸發</span>`,
        passiveNote: "",
        descHtml: escapeStatsHtml(sp.text).replace(/\n/g, "<br>"),
        cardMode: "trigger",
      });
    });
    activeModuleEffects.forEach((ef) => {
      const isShadow = (ef.id && String(ef.id).startsWith("shadow_")) || (ef.source && String(ef.source).startsWith("影裝"));
      const hasTrigger = ef.hasTrigger !== undefined ? !!ef.hasTrigger : detectHasTriggerText(ef.text);
      const isHybrid = !!ef.hasPassive && hasTrigger;
      const mode = isHybrid ? "hybrid" : ef.hasPassive ? "passive" : "trigger";
      const passiveNote = isHybrid ? formatPassiveStatsSummary(ef.passiveStats) : "";
      unified.push({
        cat: isShadow ? "shadow" : "growth",
        title: ef.name,
        source: ef.source || (isShadow ? "影裝技能" : "養成特效"),
        badgeHtml: buildEffectBadges(mode, "", ""),
        passiveNote,
        descHtml: escapeStatsHtml(ef.text || "").replace(/\n/g, "<br>"),
        cardMode: mode,
      });
    });

    if (unified.length === 0) {
      effectsWrap.style.display = "none";
      effectsContent.innerHTML = "";
    } else {
      effectsWrap.style.display = "";
      if (effectsTitle) {
        effectsTitle.textContent = `✦ 全站生效套裝、專屬與實戰特效（共 ${unified.length} 項）`;
      }
      const counts = {
        all: unified.length,
        equip: unified.filter((x) => x.cat === "equip").length,
        card: unified.filter((x) => x.cat === "card").length,
        growth: unified.filter((x) => x.cat === "growth").length,
        shadow: unified.filter((x) => x.cat === "shadow").length,
      };
      if (statsEffectsFilter !== "all" && counts[statsEffectsFilter] === 0) {
        statsEffectsFilter = "all";
      }
      if (effectsFilterBar) {
        const cats = [
          { id: "all", label: "全部" },
          { id: "equip", label: "⚔️ 裝備" },
          { id: "card", label: "🃏 卡片" },
          { id: "growth", label: "✨ 養成" },
          { id: "shadow", label: "📖 影裝" },
        ];
        effectsFilterBar.innerHTML = cats
          .filter((c) => c.id === "all" || counts[c.id] > 0)
          .map(
            (c) => `
          <button
            type="button"
            class="card-filter-chip ${statsEffectsFilter === c.id ? "active" : ""}"
            onclick="setStatsEffectsFilter('${c.id}')"
          >${c.label} (${counts[c.id]})</button>`,
          )
          .join("");
      }
      const shown = statsEffectsFilter === "all" ? unified : unified.filter((x) => x.cat === statsEffectsFilter);
      effectsContent.innerHTML = `
        <div class="stats-effects-grid">
          ${shown
            .map((item) => {
              const cardCls = item.cardMode === "hybrid" ? "is-hybrid" : item.cardMode === "passive" ? "is-passive" : "";
              const noteHtml = item.passiveNote
                ? `<div class="growth-active-passive-note">已計入面板：${escapeStatsHtml(item.passiveNote)}</div>`
                : "";
              return `
            <div class="growth-active-effect-card ${cardCls}">
              <div class="growth-active-effect-head">
                <strong>${escapeStatsHtml(item.title)}</strong>
                ${item.badgeHtml}
              </div>
              <div class="growth-active-effect-meta">${escapeStatsHtml(item.source)}</div>
              ${noteHtml}
              <div class="growth-active-effect-desc">${item.descHtml}</div>
            </div>`;
            })
            .join("")}
        </div>`;
    }
  }
}
