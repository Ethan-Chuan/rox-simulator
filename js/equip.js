/**
 * 裝備鍛造庫與強化/精煉雙覺醒引擎 (Phase 2B 完整修正版)
 */

let latestEquipTotals = {};
let latestEquipExclusives = [];
let latestEquipDynamicTopStats = [];
let latestEquipActiveSuits = [];
let latestEquipTotalsInitialized = false;

function escapeEquipHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveEquipAscendKey(item, ascendLv) {
  if (!item || !item.effectByAscend) return ascendLv;
  const keys = Object.keys(item.effectByAscend)
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (keys.length === 0) return ascendLv;
  if (ascendLv <= keys[0]) return keys[0];
  if (ascendLv >= keys[keys.length - 1]) return keys[keys.length - 1];
  let chosen = keys[0];
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] <= ascendLv) chosen = keys[i];
  }
  return chosen;
}

function getEquipExclusiveText(item, ascendLv) {
  if (!item || !item.effectByAscend) return "";
  const chosenKey = resolveEquipAscendKey(item, ascendLv);
  const ref = item.effectByAscend[chosenKey];
  if (typeof ref === "string") return ref;
  if (typeof ref === "number" && typeof EQUIP_EFFECTS_DATA !== "undefined") {
    return EQUIP_EFFECTS_DATA[ref] || "";
  }
  return "";
}

function getEquipExclusiveRules(item, ascendLv) {
  if (!item || typeof EQUIP_EFFECT_BONUS === "undefined") return [];
  const entry = EQUIP_EFFECT_BONUS[item.id];
  if (!entry) return [];
  const chosenKey = resolveEquipAscendKey(item, ascendLv);
  if (entry[chosenKey]) return entry[chosenKey];
  if (entry.default) return entry.default;
  return [];
}

function buildBestUniqueSlotMap(eq, handMode) {
  const best = {};
  EQUIP_SLOT_META.forEach((m) => {
    if (m.key === "offHand" && handMode === "2H") return;
    const s = eq.slots[m.key];
    if (!s || !s.itemId) return;
    const item = getCatalogItem(s.itemId);
    if (!item) return;
    const asc = Math.max(item.minAscend || 0, parseInt(s.ascendLv) || 0);
    const ref = parseInt(s.refineLv) || 0;
    const prev = best[item.id];
    if (!prev || asc > prev.asc || (asc === prev.asc && ref > prev.ref)) {
      best[item.id] = { slotKey: m.key, asc, ref };
    }
  });
  return best;
}

function evaluateSlotExclusiveRules(item, slotKey, ascendLv, refineLv, bestUniqueMap) {
  const rules = getEquipExclusiveRules(item, ascendLv);
  const applied = {};
  const dynamicTopStats = [];
  let minRefineHint = null;
  let skippedDuplicate = false;
  let skippedSlotOnly = false;

  rules.forEach((rule) => {
    if (rule.slotOnly && rule.slotOnly !== slotKey) {
      skippedSlotOnly = true;
      return;
    }
    if (rule.unique && bestUniqueMap && bestUniqueMap[item.id] && bestUniqueMap[item.id].slotKey !== slotKey) {
      skippedDuplicate = true;
      return;
    }
    if (Array.isArray(rule.dynamicTopStats) && rule.dynamicTopStats.length >= 2) {
      const t1 = parseFloat(rule.dynamicTopStats[0]);
      const t2 = parseFloat(rule.dynamicTopStats[1]);
      if (Number.isFinite(t1) && Number.isFinite(t2)) {
        dynamicTopStats.push({ top1Pct: t1, top2Pct: t2 });
      }
    }
    if (rule.perRefine) {
      const minR = rule.minRefine || 0;
      if (refineLv >= minR) {
        const steps = refineLv - minR + 1;
        Object.entries(rule.perRefine).forEach(([k, v]) => {
          const num = parseFloat(v) * steps;
          if (Number.isFinite(num) && num !== 0) applied[k] = (applied[k] || 0) + num;
        });
      } else if (minRefineHint === null || minR < minRefineHint) {
        minRefineHint = minR;
      }
    }
    if (rule.stats) {
      const minR = rule.minRefine != null ? rule.minRefine : 0;
      const maxR = rule.maxRefine != null ? rule.maxRefine : Infinity;
      if (refineLv >= minR && refineLv <= maxR) {
        Object.entries(rule.stats).forEach(([k, v]) => {
          const num = parseFloat(v);
          if (Number.isFinite(num) && num !== 0) applied[k] = (applied[k] || 0) + num;
        });
      } else if (refineLv < minR && (minRefineHint === null || minR < minRefineHint)) {
        minRefineHint = minR;
      }
    }
  });

  const hasApplied = Object.keys(applied).length > 0 || dynamicTopStats.length > 0;
  return {
    applied,
    dynamicTopStats,
    hasDynamic: dynamicTopStats.length > 0,
    hasRules: rules.length > 0,
    minRefineHint,
    skippedDuplicate: skippedDuplicate && !hasApplied,
    skippedSlotOnly: skippedSlotOnly && !hasApplied,
  };
}

function computeExclusiveEffectBonuses(eq, handMode) {
  const bonuses = {};
  const activeExclusives = [];
  const dynamicTopStats = [];
  const bestUniqueMap = buildBestUniqueSlotMap(eq, handMode);
  const applyBonuses = eq.applySetBonuses !== false;

  EQUIP_SLOT_META.forEach((m) => {
    if (m.key === "offHand" && handMode === "2H") return;
    const s = eq.slots[m.key];
    if (!s) return;
    const item = getCatalogItem(s.itemId);
    if (!item) return;

    const ascLv = Math.max(item.minAscend || 0, parseInt(s.ascendLv) || 0);
    const refLv = parseInt(s.refineLv) || 0;
    const text = getEquipExclusiveText(item, ascLv);
    const evalRes = evaluateSlotExclusiveRules(item, m.key, ascLv, refLv, bestUniqueMap);

    if (applyBonuses) {
      Object.entries(evalRes.applied).forEach(([k, v]) => {
        bonuses[k] = (bonuses[k] || 0) + v;
      });
      evalRes.dynamicTopStats.forEach((d) => {
        dynamicTopStats.push({ itemId: item.id, name: item.name, top1Pct: d.top1Pct, top2Pct: d.top2Pct });
      });
    }

    if (text) {
      const hasAnyStaticOrDyn = evalRes.hasDynamic || Object.keys(evalRes.applied).length > 0;
      activeExclusives.push({
        slotKey: m.key,
        slotLabel: m.label,
        itemId: item.id,
        name: item.name,
        ascendLv: ascLv,
        refineLv: refLv,
        text,
        appliedStats: applyBonuses ? evalRes.applied : {},
        dynamicTopStats: applyBonuses ? evalRes.dynamicTopStats : [],
        hasDynamic: applyBonuses && evalRes.hasDynamic,
        hasPassive: applyBonuses && Object.keys(evalRes.applied).length > 0,
        disabledByToggle: !applyBonuses && hasAnyStaticOrDyn,
        minRefineHint: evalRes.minRefineHint,
        skippedDuplicate: evalRes.skippedDuplicate,
        skippedSlotOnly: evalRes.skippedSlotOnly,
      });
    }
  });

  return { bonuses, activeExclusives, dynamicTopStats };
}

function createDefaultEquipSlot() {
  return {
    rarity: "white",
    itemId: "",
    ascendLv: 0,
    upgradeLv: 0,
    refineLv: 0,
    baseStats: {},
    upgStats: {},
    refStats: {},
  };
}

function ensureEquipProfile() {
  if (typeof playerProfile === "undefined") return null;
  if (!playerProfile.equip) {
    playerProfile.equip = {
      handMode: "2H",
      jobFilterEnabled: true,
      applySetBonuses: true,
      upgradeAwakenMode: "auto",
      manualUpgradeAwaken: 0,
      refineAwakenMode: "auto",
      manualRefineAwaken: 0,
      weaponAwakenTier: 0,
      slots: {},
    };
  }
  const eq = playerProfile.equip;
  if (eq.applySetBonuses === undefined) eq.applySetBonuses = true;
  if (eq.jobFilterEnabled === undefined) eq.jobFilterEnabled = true;
  if (!eq.slots) eq.slots = {};
  EQUIP_SLOT_META.forEach((m) => {
    if (!eq.slots[m.key]) eq.slots[m.key] = createDefaultEquipSlot();
  });
  return eq;
}

function getCurrentEquipJobRule() {
  const eq = ensureEquipProfile();
  if (!eq || !eq.jobFilterEnabled) return null;
  if (typeof getActiveJobInfo === "function" && typeof getJobWeaponRule === "function") {
    return getJobWeaponRule(getActiveJobInfo());
  }
  return null;
}

function getEquipHandMode() {
  const eq = ensureEquipProfile();
  const gripEl = document.getElementById("weaponGripMode");
  const raw = (typeof playerProfile !== "undefined" && playerProfile.weaponGrip) || (gripEl ? gripEl.value : "") || (eq ? eq.handMode : "") || "2H";
  let mode = String(raw).toUpperCase();

  const rule = getCurrentEquipJobRule();
  if (rule && rule.allowedGrips && !rule.allowedGrips.includes(mode)) {
    mode = rule.allowedGrips[0];
    if (eq) eq.handMode = mode;
    if (typeof playerProfile !== "undefined") playerProfile.weaponGrip = mode;
    if (gripEl && gripEl.value !== mode) gripEl.value = mode;
  }
  return mode;
}

function setEquipHandMode(mode) {
  const eq = ensureEquipProfile();
  if (!eq) return;
  const normalized = String(mode).toUpperCase();
  eq.handMode = normalized;
  playerProfile.weaponGrip = normalized;

  const gripSel = document.getElementById("weaponGripMode");
  if (gripSel && gripSel.value !== normalized) gripSel.value = normalized;

  if (typeof onWeaponModeChange === "function") {
    onWeaponModeChange(normalized);
  } else {
    if (typeof saveProfile === "function") saveProfile();
    renderEquipUI();
  }
}

function onEquipJobFilterChange() {
  const eq = ensureEquipProfile();
  if (!eq) return;
  const chk = document.getElementById("equipJobFilterCheck");
  eq.jobFilterEnabled = chk ? chk.checked : true;
  if (typeof syncJobWeaponGrip === "function") syncJobWeaponGrip();
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
  if (typeof renderCardsUI === "function") renderCardsUI();
  if (typeof renderStatsUI === "function") renderStatsUI();
}

function getCatalogItem(itemId) {
  return EQUIP_CATALOG.find((x) => x.id === itemId) || null;
}

function getFilteredCatalog(slotKey, rarity) {
  const handMode = getEquipHandMode();
  const rule = getCurrentEquipJobRule();

  const filtered = EQUIP_CATALOG.filter((item) => {
    if (rarity !== "all" && item.rarity !== rarity) return false;

    if (slotKey === "mainHand") {
      const wantSlot = handMode === "2H" ? "twoHand" : "mainHand";
      if (item.slot !== wantSlot) return false;
      if (rule && !item.isCustom) {
        const allowed = handMode === "2H" ? rule.allowedTwoHand : rule.allowedMainHand;
        if (allowed && !allowed.includes(item.sub)) return false;
      }
      return true;
    }

    if (slotKey === "offHand") {
      if (handMode === "DUAL_DAGGER") {
        if (item.slot !== "mainHand") return false;
        if (rule && !item.isCustom) {
          return rule.allowedMainHand.includes(item.sub);
        }
        return true;
      }
      if (item.slot !== "offHand") return false;
      if (rule && !item.isCustom && !rule.allowShield) return false;
      return true;
    }

    if (slotKey === "acc1" || slotKey === "acc2") {
      return item.slot === "accessory";
    }
    return item.slot === slotKey;
  });

  // 依遊戲釋出進程排序：最新／最高階置頂，自訂範本統一置底
  return filtered.sort((a, b) => {
    if (!!a.isCustom !== !!b.isCustom) return a.isCustom ? 1 : -1;
    const isLevelA = a.rarity === "white" || a.rarity === "blue";
    const isLevelB = b.rarity === "white" || b.rarity === "blue";
    if (isLevelA && isLevelB && (a.lv || 0) !== (b.lv || 0)) {
      return (b.lv || 0) - (a.lv || 0);
    }
    if ((a.minAscend || 0) !== (b.minAscend || 0)) {
      return (b.minAscend || 0) - (a.minAscend || 0);
    }
    if ((a.lv || 0) !== (b.lv || 0)) return (b.lv || 0) - (a.lv || 0);
    return (b.gameId || 0) - (a.gameId || 0);
  });
}

function calcUpgradeAwakenStatus() {
  const eq = ensureEquipProfile();
  if (!eq) return { tier: 0, label: "未覺醒", bonusPct: 0, isManual: false };
  const handMode = getEquipHandMode();

  if (eq.upgradeAwakenMode === "manual") {
    const t = UPGRADE_AWAKEN_TIERS.find((x) => x.tier === parseInt(eq.manualUpgradeAwaken));
    return {
      tier: t ? t.tier : 0,
      label: t ? t.label : "未覺醒",
      bonusPct: t ? t.bonusPct : 0,
      isManual: true,
    };
  }

  let best = { tier: 0, label: "未覺醒", bonusPct: 0 };
  for (let i = UPGRADE_AWAKEN_TIERS.length - 1; i >= 0; i--) {
    const t = UPGRADE_AWAKEN_TIERS[i];
    let qualified = 0;

    EQUIP_SLOT_META.forEach((m) => {
      if (m.key === "offHand" && handMode === "2H") return;
      const lv = parseInt(eq.slots[m.key].upgradeLv) || 0;
      const req = m.role === "weapon" ? t.reqWeapon : m.role === "armor" ? t.reqArmor : t.reqAcc;
      if (lv >= req) {
        qualified += m.key === "mainHand" && handMode === "2H" ? 2 : 1;
      }
    });

    if (qualified >= t.reqCount) {
      best = t;
      break;
    }
  }

  return {
    tier: best.tier,
    label: best.label,
    bonusPct: best.bonusPct,
    isManual: false,
  };
}

function calcRefineAwakenStatus() {
  const eq = ensureEquipProfile();
  if (!eq) return { tier: 0, label: "未覺醒", bonusPct: 0, isManual: false };
  const handMode = getEquipHandMode();

  if (eq.refineAwakenMode === "manual") {
    const t = REFINE_AWAKEN_TIERS.find((x) => x.tier === parseInt(eq.manualRefineAwaken));
    return {
      tier: t ? t.tier : 0,
      label: t ? t.label : "未覺醒",
      bonusPct: t ? t.bonusPct : 0,
      isManual: true,
    };
  }

  let best = { tier: 0, label: "未覺醒", bonusPct: 0 };
  for (let i = REFINE_AWAKEN_TIERS.length - 1; i >= 0; i--) {
    const t = REFINE_AWAKEN_TIERS[i];
    let qualified = 0;

    EQUIP_SLOT_META.forEach((m) => {
      if (m.key === "offHand" && handMode === "2H") return;
      const lv = parseInt(eq.slots[m.key].refineLv) || 0;
      if (lv >= t.reqRefine) {
        qualified += m.key === "mainHand" && handMode === "2H" ? 2 : 1;
      }
    });

    if (qualified >= t.reqCount) {
      best = t;
      break;
    }
  }

  return {
    tier: best.tier,
    label: best.label,
    bonusPct: best.bonusPct,
    isManual: false,
  };
}

function applyCatalogDefaultsToSlot(slotKey, resetStats = true) {
  const eq = ensureEquipProfile();
  if (!eq) return;
  const slotData = eq.slots[slotKey];
  const item = getCatalogItem(slotData.itemId);
  if (!item) return;

  if (item.baseByAscend) {
    const minAsc = item.minAscend || 8;
    let lv = parseInt(slotData.ascendLv) || minAsc;
    if (lv < minAsc) lv = minAsc;
    if (lv > 15) lv = 15;
    slotData.ascendLv = lv;
    slotData.baseStats = {
      ...(item.baseByAscend[lv] || item.baseByAscend[minAsc] || {}),
    };
  } else if ((item.rarity === "gold" || item.rarity === "purple") && item.baseAtLv6) {
    const minAsc = item.minAscend || 6;
    if ((parseInt(slotData.ascendLv) || 0) < minAsc) slotData.ascendLv = minAsc;
    if (slotData.ascendLv > 15) slotData.ascendLv = 15;

    const shift = item.ascendShift || 0;
    const multIdx = slotData.ascendLv + shift;
    const scaled = {};
    Object.entries(item.baseAtLv6).forEach(([k, v]) => {
      const mult = GOLD_ASCEND_HP_ADD_KEYS.has(k) ? GOLD_ASCEND_MULT_HP_ADD[multIdx] || GOLD_ASCEND_MULT_HP_ADD[slotData.ascendLv] || 1 : GOLD_ASCEND_MULT[multIdx] || GOLD_ASCEND_MULT[slotData.ascendLv] || 1;
      scaled[k] = Math.round(v * mult);
    });
    if (item.passiveStats) {
      Object.entries(item.passiveStats).forEach(([k, v]) => {
        scaled[k] = (scaled[k] || 0) + v;
      });
    }
    slotData.baseStats = scaled;
  } else if (item.base && Object.keys(item.base).length > 0 && (item.rarity === "white" || item.rarity === "blue")) {
    const minAsc = item.minAscend || (typeof WHITE_MIN_ASCEND_BY_LV !== "undefined" && WHITE_MIN_ASCEND_BY_LV[item.lv]) || 3;
    let lv = parseInt(slotData.ascendLv) || minAsc;
    if (lv < minAsc) lv = minAsc;
    if (lv > 15) lv = 15;
    slotData.ascendLv = lv;

    if (lv === minAsc) {
      slotData.baseStats = { ...(item.base || {}) };
    } else {
      const scaled = {};
      const tierMult = item.lv >= 90 ? 1.5 : 1.0;
      Object.entries(item.base).forEach(([k, v]) => {
        if (GOLD_ASCEND_HP_ADD_KEYS.has(k) && typeof WHITE_ASCEND_HP_WEIGHT !== "undefined") {
          const wMin = WHITE_ASCEND_HP_WEIGHT[minAsc] || 19.5;
          const wCur = WHITE_ASCEND_HP_WEIGHT[lv] || wMin;
          scaled[k] = Math.round(v * (wCur / wMin));
        } else if (typeof WHITE_ASCEND_MULT !== "undefined") {
          const mMin = WHITE_ASCEND_MULT[minAsc] || 1.0;
          const mCur = WHITE_ASCEND_MULT[lv] || mMin;
          // 還原 40級整數基準後再乘目標改良倍率，避免從 Lv.3 進位時產生 ±1 累積誤差
          const unitLv4 = Math.round(v / mMin / tierMult / 5) * 5 * tierMult;
          scaled[k] = unitLv4 > 0 ? Math.round(unitLv4 * mCur) : Math.round(v * (mCur / mMin));
        } else {
          scaled[k] = v;
        }
      });
      slotData.baseStats = scaled;
    }
  } else if (resetStats) {
    if (item.minAscend && (parseInt(slotData.ascendLv) || 0) < item.minAscend) {
      slotData.ascendLv = item.minAscend;
    }
    const baseCopy = { ...(item.base || {}) };
    if (item.passiveStats) {
      Object.entries(item.passiveStats).forEach(([k, v]) => {
        baseCopy[k] = (baseCopy[k] || 0) + v;
      });
    }
    slotData.baseStats = baseCopy;
  }

  if (resetStats) {
    const newUpg = {};
    (item.upg || []).forEach((k) => {
      newUpg[k] = slotData.upgStats[k] || 0;
    });
    slotData.upgStats = newUpg;

    const newRef = {};
    (item.ref || []).forEach((k) => {
      if (item.refinePerLv && item.refinePerLv[k]) {
        newRef[k] = Number(((parseInt(slotData.refineLv) || 0) * item.refinePerLv[k]).toFixed(2));
      } else {
        newRef[k] = slotData.refStats[k] || 0;
      }
    });
    slotData.refStats = newRef;
  }
}

function computeEquipTotalsSilent() {
  const eq = ensureEquipProfile();
  if (!eq) return {};
  const handMode = getEquipHandMode();
  const upgAwk = calcUpgradeAwakenStatus();
  const refAwk = calcRefineAwakenStatus();

  const upgMult = 1 + upgAwk.bonusPct / 100;
  const refMult = 1 + refAwk.bonusPct / 100;

  const totals = {};
  const addVal = (key, val) => {
    const v = parseFloat(val) || 0;
    if (v !== 0) totals[key] = (totals[key] || 0) + v;
  };
  const suitPieces = {};

  EQUIP_SLOT_META.forEach((m) => {
    if (m.key === "offHand" && handMode === "2H") return;
    const s = eq.slots[m.key];
    const item = getCatalogItem(s.itemId);

    Object.entries(s.baseStats || {}).forEach(([k, v]) => addVal(k, v));
    Object.entries(s.upgStats || {}).forEach(([k, v]) => {
      addVal(k, (parseFloat(v) || 0) * upgMult);
    });
    Object.entries(s.refStats || {}).forEach(([k, v]) => {
      addVal(k, (parseFloat(v) || 0) * refMult);
    });

    const pieceCount = m.key === "mainHand" && handMode === "2H" ? 2 : 1;
    const ascLv = parseInt(s.ascendLv) || 0;
    const minAsc = (item && item.minAscend) || 0;

    if (item && Array.isArray(item.suits) && item.suits.length > 0) {
      item.suits.forEach((si) => {
        if (!suitPieces[si]) suitPieces[si] = [];
        for (let c = 0; c < pieceCount; c++) {
          suitPieces[si].push({
            ascendLv: ascLv,
            relLv: Math.max(0, ascLv - minAsc),
            rarity: item.rarity,
          });
        }
      });
    }
  });

  // 武器覺醒：獨立計算「最終傷害加深 %」與「最終傷害減免 %」
  const wAwk = WEAPON_AWAKEN_TIERS.find((x) => x.tier === (parseInt(eq.weaponAwakenTier) || 0));
  if (wAwk && wAwk.tier > 0) {
    addVal("final_dmg_deepen", wAwk.finalDmgAdd);
    addVal("final_dmg_red", wAwk.finalDmgRed);
  }

  // 套裝常駐固定效果 + 金裝專屬常駐效果計入
  let appliedSetBonuses = [];
  const exclusiveRes = computeExclusiveEffectBonuses(eq, handMode);
  if (eq.applySetBonuses !== false) {
    const suitRes = computeSuitBonusTotals(suitPieces);
    Object.entries(suitRes.bonuses).forEach(([k, v]) => addVal(k, v));
    appliedSetBonuses = suitRes.appliedSetBonuses;

    Object.entries(exclusiveRes.bonuses).forEach(([k, v]) => addVal(k, v));
  }

  // 整理已觸發的套裝效果清單（供人物素質頁詳細屬性同步呈現）
  const activeSuits = [];
  if (typeof EQUIP_SUITS_DATA !== "undefined" && suitPieces) {
    Object.entries(suitPieces)
      .sort((a, b) => b[1].length - a[1].length)
      .forEach(([si, list]) => {
        const suit = EQUIP_SUITS_DATA[si];
        if (!suit) return;
        const sorted = [...list].sort((a, b) => b.ascendLv - a.ascendLv || b.relLv - a.relLv);
        const count = sorted.length;
        const rarTag = formatSuitRarityTag(suit.rarities);
        (suit.tiers || []).forEach((t) => {
          if (count < t.count) return;
          const eff = sorted[t.count - 1] || { ascendLv: 0, relLv: 0 };
          const suitRuleObj = typeof EQUIP_SUIT_BONUS !== "undefined" && EQUIP_SUIT_BONUS[suit.name] && EQUIP_SUIT_BONUS[suit.name][t.count];
          const hasSuitBonusRule = !!suitRuleObj;
          const hasPanelBonus = eq.applySetBonuses !== false && hasSuitBonusRule;
          activeSuits.push({
            name: suit.name,
            rarTag,
            count,
            tierCount: t.count,
            skill: t.skill || "",
            ascendLv: eff.ascendLv,
            descHtml: formatSuitTierText(t, eff.relLv),
            hasSuitBonusRule,
            hasPanelBonus,
            passiveStats: hasPanelBonus ? suitRuleObj : null,
          });
        });
      });
  }

  latestEquipTotals = totals;
  latestEquipExclusives = exclusiveRes.activeExclusives;
  latestEquipDynamicTopStats = exclusiveRes.dynamicTopStats;
  latestEquipActiveSuits = activeSuits;
  latestEquipTotalsInitialized = true;
  return { totals, suitPieces, appliedSetBonuses, activeExclusives: exclusiveRes.activeExclusives, dynamicTopStats: exclusiveRes.dynamicTopStats, activeSuits, upgAwk, refAwk, wAwk };
}

function updateEquipCalculations() {
  const res = computeEquipTotalsSilent();
  if (!res || !res.totals) return;
  renderEquipAwakenHeaders(res.upgAwk, res.refAwk);
  renderEquipSummary(res.totals, res.suitPieces, res.activeExclusives, res.upgAwk, res.refAwk, res.wAwk);

  if (typeof updateStatsCalculations === "function") {
    updateStatsCalculations();
  }
}

function renderEquipUI() {
  const eq = ensureEquipProfile();
  if (!eq) return;
  const handMode = getEquipHandMode();
  const rule = getCurrentEquipJobRule();

  const handSel = document.getElementById("equipHandModeSelect");
  if (handSel) {
    handSel.value = handMode;
    Array.from(handSel.options).forEach((opt) => {
      opt.disabled = rule ? !rule.allowedGrips.includes(opt.value) : false;
    });
  }

  const jobFilterChk = document.getElementById("equipJobFilterCheck");
  if (jobFilterChk) jobFilterChk.checked = eq.jobFilterEnabled !== false;

  const upgModeEl = document.getElementById("upgAwakenModeSelect");
  const upgManEl = document.getElementById("upgAwakenManualSelect");
  const refModeEl = document.getElementById("refAwakenModeSelect");
  const refManEl = document.getElementById("refAwakenManualSelect");
  const wAwkEl = document.getElementById("weaponAwakenTierSelect");

  if (upgModeEl) upgModeEl.value = eq.upgradeAwakenMode;
  if (upgManEl) {
    upgManEl.value = eq.manualUpgradeAwaken;
    upgManEl.style.display = eq.upgradeAwakenMode === "manual" ? "inline-block" : "none";
  }
  if (refModeEl) refModeEl.value = eq.refineAwakenMode;
  if (refManEl) {
    refManEl.value = eq.manualRefineAwaken;
    refManEl.style.display = eq.refineAwakenMode === "manual" ? "inline-block" : "none";
  }
  if (wAwkEl) wAwkEl.value = eq.weaponAwakenTier || 0;

  renderEquipSlotsGrid();
  updateEquipCalculations();
}

function renderEquipAwakenHeaders(upgAwk, refAwk) {
  const uBadge = document.getElementById("upgAwakenBadge");
  const uText = document.getElementById("upgAwakenText");
  if (uBadge) {
    uBadge.className = upgAwk.isManual ? "badge badge-manual" : "badge badge-auto";
    uBadge.innerText = upgAwk.isManual ? "手動覆蓋" : "自動判定";
  }
  if (uText) {
    uText.innerText = `強化覺醒：${upgAwk.label} (+${upgAwk.bonusPct}% 強化效果)`;
  }

  const rBadge = document.getElementById("refAwakenBadge");
  const rText = document.getElementById("refAwakenText");
  if (rBadge) {
    rBadge.className = refAwk.isManual ? "badge badge-manual" : "badge badge-auto";
    rBadge.innerText = refAwk.isManual ? "手動覆蓋" : "自動判定";
  }
  if (rText) {
    rText.innerText = `精煉覺醒：${refAwk.label} (+${refAwk.bonusPct}% 精煉效果)`;
  }
}

function renderStatEditorRows(slotKey, section, statObj) {
  const entries = Object.entries(statObj || {});
  const rowsHtml = entries
    .map(([k, v]) => {
      const opts = EQUIP_STAT_DEFS.map((d) => `<option value="${d.key}" ${d.key === k ? "selected" : ""}>${d.label}</option>`).join("");
      return `
        <div class="eq-stat-pair">
          <select onchange="onEquipStatKeyChange('${slotKey}','${section}','${k}', this.value)">
            ${opts}
          </select>
          <input type="number" step="0.1" value="${v}" onchange="onEquipStatValChange('${slotKey}','${section}','${k}', this.value)" />
          <button type="button" class="eq-del-btn" title="移除詞條" onclick="removeEquipStatRow('${slotKey}','${section}','${k}')">✕</button>
        </div>
      `;
    })
    .join("");

  return `
    <div class="eq-stat-rows">${rowsHtml || `<div class="eq-empty-hint">尚無詞條</div>`}</div>
    <button type="button" class="eq-add-btn" onclick="addEquipStatRow('${slotKey}','${section}')">+ 新增詞條</button>
  `;
}

function renderEquipSlotCard(m, eq, handMode, bestUniqueMap) {
  const isLocked = m.key === "offHand" && handMode === "2H";
  if (isLocked) {
    return `
      <div class="equip-slot-card is-locked">
        <div class="equip-slot-header">
          <span class="equip-slot-title">${m.label}</span>
          <span class="badge badge-manual">雙手鎖定中</span>
        </div>
        <div class="eq-locked-msg">主手已選「雙手武器模式」，副手自動停用（覺醒與套裝主手計 2 件）。</div>
      </div>
    `;
  }

  const s = eq.slots[m.key];
  const items = getFilteredCatalog(m.key, s.rarity);
  if (!s.itemId || !items.some((x) => x.id === s.itemId)) {
    if (items.length > 0) {
      s.itemId = items[0].id;
      applyCatalogDefaultsToSlot(m.key, true);
    }
  }
  const curItem = getCatalogItem(s.itemId);
  const hasLv6Scale = curItem && (curItem.rarity === "gold" || curItem.baseByAscend || (curItem.rarity === "purple" && curItem.baseAtLv6));
  const whiteMin = curItem && (curItem.rarity === "white" || curItem.rarity === "blue") ? curItem.minAscend || (typeof WHITE_MIN_ASCEND_BY_LV !== "undefined" && WHITE_MIN_ASCEND_BY_LV[curItem.lv]) || 3 : 0;
  const ascMin = curItem && curItem.minAscend ? curItem.minAscend : hasLv6Scale ? 6 : whiteMin;
  const ascMax = hasLv6Scale || whiteMin > 0 || ascMin >= 6 ? 15 : 5;

  const baseLv = parseInt(playerProfile.baseLv) || 170;
  const maxUpg = m.role === "weapon" ? baseLv * 2 : m.role === "armor" ? baseLv : Math.floor(baseLv / 2);

  const itemOpts = items
    .map((it) => {
      let tag = "";
      if (it.isCustom) {
        tag = "";
      } else if (it.rarity === "white" || it.rarity === "blue") {
        tag = it.lv ? `[Lv.${it.lv}] ` : "";
      } else if (it.minAscend) {
        tag = `[改${it.minAscend}起] `;
      } else if (it.lv > 1) {
        tag = `[Lv.${it.lv}] `;
      }
      return `<option value="${it.id}" ${it.id === s.itemId ? "selected" : ""}>${tag}${it.name}</option>`;
    })
    .join("");

  const curAscend = Math.max(ascMin, parseInt(s.ascendLv) || 0);
  const exclText = getEquipExclusiveText(curItem, curAscend);
  let exclHtml = "";
  if (exclText) {
    const evalPreview = evaluateSlotExclusiveRules(curItem, m.key, curAscend, parseInt(s.refineLv) || 0, bestUniqueMap || null);
    const hasStaticOrDyn = evalPreview.hasDynamic || Object.keys(evalPreview.applied).length > 0;
    const applyOn = eq.applySetBonuses !== false;
    const hasPassiveNow = applyOn && Object.keys(evalPreview.applied).length > 0;
    const hasDynamicNow = applyOn && evalPreview.hasDynamic;
    const statusTag = hasDynamicNow
      ? `<span class="eq-excl-badge is-applied">✓ 依六維動態計入</span>`
      : hasPassiveNow
        ? `<span class="eq-excl-badge is-applied">✓ 已計入面板</span>`
        : !applyOn && hasStaticOrDyn
          ? `<span class="eq-excl-badge">未計入面板</span>`
          : evalPreview.skippedDuplicate
            ? `<span class="eq-excl-badge">同裝備僅生效 1 件</span>`
            : evalPreview.skippedSlotOnly
              ? `<span class="eq-excl-badge">僅主手生效</span>`
              : evalPreview.minRefineHint != null
                ? `<span class="eq-excl-badge is-pending">精煉 +${evalPreview.minRefineHint} 起計入</span>`
                : `<span class="eq-excl-badge">觸發型</span>`;
    exclHtml = `
      <div class="eq-exclusive-box">
        <div class="eq-exclusive-title">
          <span>✨ 裝備專屬 (改${curAscend})</span>
          ${statusTag}
        </div>
        <div class="eq-exclusive-text">${escapeEquipHtml(exclText).replace(/\n/g, "<br>")}</div>
      </div>
    `;
  }

  return `
    <div class="equip-slot-card rarity-${s.rarity}">
      <div class="equip-slot-header">
        <span class="equip-slot-title">
          ${m.label}
          ${m.key === "mainHand" && handMode === "2H" ? `<small style="color:var(--accent-blue);">(雙手計2件)</small>` : ""}
        </span>
        <select class="eq-rarity-select" onchange="onEquipRarityChange('${m.key}', this.value)">
          <option value="white"  ${s.rarity === "white" ? "selected" : ""}>白裝</option>
          <option value="blue"   ${s.rarity === "blue" ? "selected" : ""}>藍裝</option>
          <option value="purple" ${s.rarity === "purple" ? "selected" : ""}>紫裝</option>
          <option value="gold"   ${s.rarity === "gold" ? "selected" : ""}>金裝</option>
        </select>
      </div>

      <div class="eq-item-select-row">
        <select onchange="onEquipItemChange('${m.key}', this.value)">${itemOpts}</select>
        <button type="button" class="btn-sm eq-search-btn" onclick="openEquipPicker('${m.key}')">🔍 搜尋</button>
      </div>

      <div class="eq-levels-row">
        <label>改良階級
          <input type="number" min="${ascMin}" max="${ascMax}" value="${curAscend}"
            onchange="onEquipLevelChange('${m.key}', 'ascendLv', this.value)" />
        </label>
        <label>強化 (上限${maxUpg})
          <input type="number" min="0" max="${maxUpg}" value="${s.upgradeLv}"
            onchange="onEquipLevelChange('${m.key}', 'upgradeLv', this.value)" />
        </label>
        <label>精煉等級
          <input type="number" min="0" max="15" value="${s.refineLv}"
            onchange="onEquipLevelChange('${m.key}', 'refineLv', this.value)" />
        </label>
      </div>

      ${exclHtml}

      <div class="eq-section-box">
        <div class="eq-section-title">基礎白字（含改良/專屬，不吃覺醒）</div>
        ${renderStatEditorRows(m.key, "baseStats", s.baseStats)}
      </div>

      <div class="eq-section-box">
        <div class="eq-section-title">強化數值（填面板原值，自動乘強化覺醒）</div>
        ${renderStatEditorRows(m.key, "upgStats", s.upgStats)}
      </div>

      <div class="eq-section-box">
        <div class="eq-section-title">精煉數值（填面板原值，自動乘精煉覺醒）</div>
        ${renderStatEditorRows(m.key, "refStats", s.refStats)}
      </div>
    </div>
  `;
}

function renderEquipSlotsGrid() {
  const container = document.getElementById("equipSlotsContainer");
  if (!container) return;

  const eq = ensureEquipProfile();
  const handMode = getEquipHandMode();
  const rule = getCurrentEquipJobRule();
  const metaMap = {};
  EQUIP_SLOT_META.forEach((m) => {
    metaMap[m.key] = m;
  });

  const bestUniqueMap = buildBestUniqueSlotMap(eq, handMode);
  const renderGroup = (title, rowClass, keys) => {
    const cardsHtml = keys.map((k) => renderEquipSlotCard(metaMap[k], eq, handMode, bestUniqueMap)).join("");
    return `
      <div class="equip-group-section">
        <div class="equip-group-title">${title}</div>
        <div class="${rowClass}">${cardsHtml}</div>
      </div>
    `;
  };

  const weaponTitle = rule ? `⚔️ 武器（主手 / 副手）— 已套用【${rule.branch}】武器規範` : "⚔️ 武器（主手 / 副手）— 自由模式（未限制職業武器）";

  container.innerHTML =
    renderGroup(weaponTitle, "equip-row-weapons", ["mainHand", "offHand"]) +
    renderGroup("🛡️ 防具（盔甲 / 披風 / 鞋子）", "equip-row-trio", ["armor", "cloak", "shoes"]) +
    renderGroup("💍 飾品與護符（飾品 1 / 飾品 2 / 護符）", "equip-row-trio", ["acc1", "acc2", "talisman"]);
}

function formatSuitRarityTag(rarities) {
  const map = { gold: "金裝", purple: "紫裝", blue: "藍裝", white: "白裝" };
  if (!Array.isArray(rarities) || rarities.length === 0) return "";
  return rarities.map((r) => map[r] || r).join("/");
}

function pickSuitEffect(tier, relLv) {
  const effects = (tier && tier.effects) || [];
  if (effects.length === 0) return null;
  if (relLv < effects[0].from) return effects[0];
  return effects.find((e) => relLv >= e.from && relLv <= e.to) || effects[effects.length - 1];
}

function computeSuitBonusTotals(suitPieces) {
  const bonuses = {};
  const appliedSetBonuses = [];
  if (typeof EQUIP_SUITS_DATA === "undefined" || typeof EQUIP_SUIT_BONUS === "undefined" || !suitPieces) {
    return { bonuses, appliedSetBonuses };
  }
  const addBonus = (key, val) => {
    const v = parseFloat(val);
    if (!Number.isFinite(v) || v === 0) return;
    bonuses[key] = (bonuses[key] || 0) + v;
  };

  Object.entries(suitPieces).forEach(([si, list]) => {
    const suit = EQUIP_SUITS_DATA[si];
    if (!suit) return;
    const bonusMap = EQUIP_SUIT_BONUS[suit.name];
    if (!bonusMap) return;
    const sorted = [...list].sort((a, b) => b.ascendLv - a.ascendLv || b.relLv - a.relLv);
    const count = sorted.length;
    (suit.tiers || []).forEach((t) => {
      const tierMap = bonusMap[t.count];
      if (!tierMap || count < t.count) return;
      const eff = sorted[t.count - 1];
      const effect = pickSuitEffect(t, eff ? eff.relLv : 0);
      if (!effect || !Array.isArray(effect.values)) return;
      Object.entries(tierMap).forEach(([valIdx, statKeys]) => {
        const num = parseFloat(effect.values[Number(valIdx)]);
        if (!Number.isFinite(num) || num === 0) return;
        statKeys.forEach((k) => addBonus(k, num));
      });
      appliedSetBonuses.push(`${suit.name}(${t.count}件)`);
    });
  });

  return { bonuses, appliedSetBonuses };
}

function formatSuitTierText(tier, relLv) {
  const parts = tier.text || [];
  const chosen = pickSuitEffect(tier, relLv);
  const vals = chosen ? chosen.values || [] : [];
  let out = "";
  for (let i = 0; i < parts.length; i++) {
    out += escapeEquipHtml(parts[i]);
    if (i < vals.length) out += `<b>${escapeEquipHtml(vals[i])}</b>`;
  }
  return out.replace(/\n/g, "<br>");
}

function renderEquipSummary(totals, suitPieces, activeExclusives, upgAwk, refAwk, wAwk) {
  const box = document.getElementById("equipSummaryContent");
  if (!box) return;

  const shownKeys = new Set();
  const fmtSignedVal = (val, isPct) => {
    const sign = val >= 0 ? "+" : "";
    return isPct ? `${sign}${val.toFixed(2)}%` : `${sign}${Math.round(val).toLocaleString()}`;
  };

  const statDictList = typeof STAT_DICT !== "undefined" ? STAT_DICT : EQUIP_STAT_DEFS;
  const primaryRows = statDictList
    .filter((d) => Math.abs(totals[d.key] || 0) > 1e-6)
    .map((d) => {
      shownKeys.add(d.key);
      const val = totals[d.key];
      const text = fmtSignedVal(val, d.unit === "%");
      return `
        <div class="stat-row">
          <span class="stat-label">${escapeEquipHtml(d.label)}:</span>
          <span class="stat-value highlight">${text}</span>
        </div>
      `;
    });

  // 額外顯示不在 STAT_DICT 內的常駐專屬詞條（例如種族/體型/元素對象增減傷）
  const extraLabelMap = typeof EXTRA_STAT_LABEL_MAP !== "undefined" ? EXTRA_STAT_LABEL_MAP : {};
  Object.entries(totals).forEach(([k, val]) => {
    if (shownKeys.has(k) || !Number.isFinite(val) || Math.abs(val) <= 1e-6) return;
    const meta = extraLabelMap[k];
    const label = meta ? meta.label : k;
    const isPct = meta ? meta.isPct : true;
    primaryRows.push(`
      <div class="stat-row">
        <span class="stat-label">${escapeEquipHtml(label)}:</span>
        <span class="stat-value highlight">${fmtSignedVal(val, isPct)}</span>
      </div>
    `);
  });
  const statRows = primaryRows.join("");

  const exclRows =
    Array.isArray(activeExclusives) && activeExclusives.length > 0
      ? activeExclusives
          .map((ex) => {
            const badge = ex.hasDynamic
              ? `<span style="color:var(--accent-green, #34d399);font-weight:bold;"> ✓ 依六維動態計入</span>`
              : ex.hasPassive
                ? `<span style="color:var(--accent-green, #34d399);font-weight:bold;"> ✓ 已計入面板</span>`
                : ex.disabledByToggle
                  ? `<span style="color:var(--text-muted, #94a3b8);"> （未計入面板）</span>`
                  : ex.skippedDuplicate
                    ? `<span style="color:var(--text-muted, #94a3b8);"> （同裝備僅生效 1 件）</span>`
                    : ex.skippedSlotOnly
                      ? `<span style="color:var(--text-muted, #94a3b8);"> （僅主手生效）</span>`
                      : ex.minRefineHint != null
                        ? `<span style="color:var(--text-muted, #94a3b8);"> （精煉 +${ex.minRefineHint} 起計入）</span>`
                        : "";
            return `
          <div class="eq-set-item ${ex.hasPassive || ex.hasDynamic ? "is-active" : ""}">
            <div><strong>${escapeEquipHtml(ex.name)}</strong> <small style="color:var(--text-sub);">(${escapeEquipHtml(ex.slotLabel)} · 改${ex.ascendLv})</small>${badge}</div>
            <div class="eq-set-desc" style="margin-top:4px;">${escapeEquipHtml(ex.text).replace(/\n/g, "<br>")}</div>
          </div>
        `;
          })
          .join("")
      : "";

  const setRows =
    typeof EQUIP_SUITS_DATA !== "undefined" && suitPieces && Object.keys(suitPieces).length > 0
      ? Object.entries(suitPieces)
          .sort((a, b) => b[1].length - a[1].length)
          .map(([si, list]) => {
            const suit = EQUIP_SUITS_DATA[si];
            if (!suit) return "";
            const sorted = [...list].sort((a, b) => b.ascendLv - a.ascendLv || b.relLv - a.relLv);
            const count = sorted.length;
            const rarTag = formatSuitRarityTag(suit.rarities);
            const maxTierActive = (suit.tiers || []).some((t) => count >= t.count);
            const tierHtml = (suit.tiers || [])
              .map((t) => {
                const active = count >= t.count;
                const effIdx = Math.min(t.count - 1, sorted.length - 1);
                const eff = sorted[effIdx] || { ascendLv: 0, relLv: 0 };
                const relLv = active ? eff.relLv : 0;
                const desc = formatSuitTierText(t, relLv);
                const ascNote = active ? `（吃改${eff.ascendLv}）` : `（未達 ${t.count} 件，預設預覽）`;
                const hasPanelBonus =
                  active &&
                  typeof EQUIP_SUIT_BONUS !== "undefined" &&
                  EQUIP_SUIT_BONUS[suit.name] &&
                  EQUIP_SUIT_BONUS[suit.name][t.count];
                const appliedBadge = hasPanelBonus
                  ? ` <span style="color:var(--accent-green, #34d399);font-weight:bold;">✓ 已計入面板</span>`
                  : "";
                return `<div class="eq-set-desc" style="margin-top:4px;opacity:${active ? "1" : "0.6"};">
              <span style="color:${active ? "var(--accent-green, #34d399)" : "var(--text-muted, #94a3b8)"};">[${t.count}件${t.skill ? " · " + t.skill : ""}]</span>${appliedBadge} ${ascNote}<br>${desc}
            </div>`;
              })
              .join("");
            return `
          <div class="eq-set-item ${maxTierActive ? "is-active" : ""}">
            <div><strong>${suit.name}${rarTag ? ` (${rarTag})` : ""}</strong>：目前 <b>${count}</b> 件</div>
            ${tierHtml}
          </div>
        `;
          })
          .join("")
      : "";

  box.innerHTML = `
    <div class="stat-section">
      <div class="stat-section-title">覺醒總倍率</div>
      <div class="stat-row"><span class="stat-label">強化放大:</span><span class="stat-value green">×${(1 + upgAwk.bonusPct / 100).toFixed(2)}</span></div>
      <div class="stat-row"><span class="stat-label">精煉放大:</span><span class="stat-value green">×${(1 + refAwk.bonusPct / 100).toFixed(2)}</span></div>
      ${wAwk && wAwk.tier > 0 ? `<div class="stat-row"><span class="stat-label">武器覺醒 (${wAwk.label}):</span><span class="stat-value highlight">最終傷加深/減免 +${wAwk.finalDmgAdd}%</span></div>` : ""}
    </div>

    <div class="stat-section">
      <div class="stat-section-title">已計入 6 維與面板之裝備總和</div>
      ${statRows || `<div class="eq-empty-hint">尚未填入裝備數值</div>`}
    </div>

    <div class="stat-section">
      <div class="stat-section-title">全身套裝觸發狀態</div>
      ${setRows || `<div class="eq-empty-hint">尚未湊齊任何套裝</div>`}
    </div>

    ${
      exclRows
        ? `<div class="stat-section">
      <div class="stat-section-title">裝備專屬效果一覽</div>
      ${exclRows}
    </div>`
        : ""
    }
  `;
}

function onEquipAwakenSettingChange() {
  const eq = ensureEquipProfile();
  if (!eq) return;
  eq.upgradeAwakenMode = document.getElementById("upgAwakenModeSelect").value;
  eq.manualUpgradeAwaken = parseInt(document.getElementById("upgAwakenManualSelect").value) || 0;
  eq.refineAwakenMode = document.getElementById("refAwakenModeSelect").value;
  eq.manualRefineAwaken = parseInt(document.getElementById("refAwakenManualSelect").value) || 0;
  eq.weaponAwakenTier = parseInt(document.getElementById("weaponAwakenTierSelect").value) || 0;
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
}

function onEquipRarityChange(slotKey, rarity) {
  const eq = ensureEquipProfile();
  if (!eq) return;
  eq.slots[slotKey].rarity = rarity;
  const list = getFilteredCatalog(slotKey, rarity);
  const firstItem = list.length ? list[0] : null;
  eq.slots[slotKey].itemId = firstItem ? firstItem.id : "";
  eq.slots[slotKey].ascendLv = firstItem && firstItem.minAscend ? firstItem.minAscend : rarity === "gold" || (firstItem && firstItem.baseAtLv6) ? 6 : 0;
  applyCatalogDefaultsToSlot(slotKey, true);
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
}

function onEquipItemChange(slotKey, itemId) {
  const eq = ensureEquipProfile();
  if (!eq) return;
  eq.slots[slotKey].itemId = itemId;
  const item = getCatalogItem(itemId);
  if (item && item.minAscend && (parseInt(eq.slots[slotKey].ascendLv) || 0) < item.minAscend) {
    eq.slots[slotKey].ascendLv = item.minAscend;
  }
  applyCatalogDefaultsToSlot(slotKey, true);
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
}

function onEquipLevelChange(slotKey, field, rawVal) {
  const eq = ensureEquipProfile();
  if (!eq) return;
  const s = eq.slots[slotKey];
  s[field] = Math.max(0, parseInt(rawVal) || 0);

  if (field === "ascendLv") {
    applyCatalogDefaultsToSlot(slotKey, false);
  } else if (field === "refineLv") {
    const item = getCatalogItem(s.itemId);
    if (item && item.refinePerLv) {
      Object.entries(item.refinePerLv).forEach(([k, pctPerLv]) => {
        s.refStats[k] = Number((s.refineLv * pctPerLv).toFixed(2));
      });
    }
  }
  if (typeof saveProfile === "function") saveProfile();
  renderEquipSlotsGrid();
  updateEquipCalculations();
}

function onEquipStatKeyChange(slotKey, section, oldKey, newKey) {
  if (oldKey === newKey) return;
  const s = ensureEquipProfile().slots[slotKey];
  if (Object.prototype.hasOwnProperty.call(s[section], newKey)) {
    if (typeof showToast === "function") {
      showToast("⚠️ 該詞條已存在，請直接修改數值或選擇其他詞條！");
    }
    renderEquipSlotsGrid();
    return;
  }
  const val = s[section][oldKey] || 0;
  delete s[section][oldKey];
  s[section][newKey] = val;
  if (typeof saveProfile === "function") saveProfile();
  renderEquipSlotsGrid();
  updateEquipCalculations();
}

function onEquipStatValChange(slotKey, section, key, rawVal) {
  const s = ensureEquipProfile().slots[slotKey];
  s[section][key] = parseFloat(rawVal) || 0;
  if (typeof saveProfile === "function") saveProfile();
  updateEquipCalculations();
}

function addEquipStatRow(slotKey, section) {
  const s = ensureEquipProfile().slots[slotKey];
  const used = Object.keys(s[section]);
  const nextDef = EQUIP_STAT_DEFS.find((d) => !used.includes(d.key)) || EQUIP_STAT_DEFS[0];
  if (Object.prototype.hasOwnProperty.call(s[section], nextDef.key)) {
    if (typeof showToast === "function") showToast("⚠️ 已無更多可新增詞條！");
    return;
  }
  s[section][nextDef.key] = 0;
  if (typeof saveProfile === "function") saveProfile();
  renderEquipSlotsGrid();
  updateEquipCalculations();
}

function removeEquipStatRow(slotKey, section, key) {
  const s = ensureEquipProfile().slots[slotKey];
  delete s[section][key];
  if (typeof saveProfile === "function") saveProfile();
  renderEquipSlotsGrid();
  updateEquipCalculations();
}

function applyQuickArmorSet(lv) {
  const eq = ensureEquipProfile();
  if (!eq) return;
  const targetSlots = ["armor", "cloak", "shoes"];
  targetSlots.forEach((slotKey) => {
    const match = EQUIP_CATALOG.find((x) => x.rarity === "white" && x.slot === slotKey && x.lv === lv);
    if (match) {
      eq.slots[slotKey].rarity = "white";
      eq.slots[slotKey].itemId = match.id;
      eq.slots[slotKey].ascendLv = match.minAscend || 0;
      applyCatalogDefaultsToSlot(slotKey, true);
    }
  });
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
  if (typeof showToast === "function") {
    showToast(`✅ 已一鍵套用 Lv.${lv} 白裝防具 3 件套！`);
  }
}

function resetAllEquip() {
  if (!confirm("確定要清空並重置所有 8 個部位的裝備鍛造資料嗎？")) return;
  delete playerProfile.equip;
  ensureEquipProfile();
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
  if (typeof showToast === "function") showToast("🔄 已重置裝備鍛造庫！");
}

window.addEventListener("load", function () {
  setTimeout(function () {
    const container = document.getElementById("equipSlotsContainer");
    if (container && container.innerHTML.trim() === "" && typeof playerProfile !== "undefined") {
      renderEquipUI();
    }
  }, 50);
});


// ==========================================
// 裝備鍛造庫：搜尋與選取彈窗 (Equip Picker Modal)
// ==========================================
let equipPickerState = {
  slotKey: null,
  search: "",
  rarity: "all", // "all" | "gold" | "purple" | "blue" | "white"
  suitOnly: false,
  exclOnly: false,
};

const EQUIP_RARITY_BADGE = {
  gold: { label: "金裝", cls: "card-rar-gold" },
  purple: { label: "紫裝", cls: "card-rar-purple" },
  blue: { label: "藍裝", cls: "card-rar-blue" },
  white: { label: "白裝", cls: "card-rar-white" },
};

function getEquipStatLabelByKey(k) {
  if (typeof EQUIP_STAT_DEFS !== "undefined") {
    const d = EQUIP_STAT_DEFS.find((x) => x.key === k);
    if (d) return d.label;
  }
  return k;
}

function getEquipSuitDisplayName(setId) {
  if (!setId) return "";
  if (typeof EQUIP_SET_RULES !== "undefined" && EQUIP_SET_RULES[setId] && EQUIP_SET_RULES[setId].name) {
    return EQUIP_SET_RULES[setId].name;
  }
  if (typeof EQUIP_SUITS_DATA !== "undefined" && EQUIP_SUITS_DATA[setId] && EQUIP_SUITS_DATA[setId].name) {
    return EQUIP_SUITS_DATA[setId].name;
  }
  return "";
}

function openEquipPicker(slotKey) {
  equipPickerState.slotKey = slotKey;
  equipPickerState.search = "";
  equipPickerState.rarity = "all";
  equipPickerState.suitOnly = false;
  equipPickerState.exclOnly = false;

  const modal = document.getElementById("equipPickerModal");
  if (!modal) return;
  const meta = (typeof EQUIP_SLOT_META !== "undefined" ? EQUIP_SLOT_META : []).find((x) => x.key === slotKey);
  const titleEl = document.getElementById("equipPickerTitle");
  if (titleEl) {
    titleEl.textContent = `搜尋裝備 — ${meta ? meta.label : slotKey}`;
  }
  const searchEl = document.getElementById("equipPickerSearch");
  if (searchEl) searchEl.value = "";
  const suitEl = document.getElementById("equipPickerSuitOnly");
  if (suitEl) suitEl.checked = false;
  const exclEl = document.getElementById("equipPickerExclOnly");
  if (exclEl) exclEl.checked = false;

  renderEquipPickerChips();
  renderEquipPickerList();
  modal.style.display = "flex";
  if (document.body) document.body.style.overflow = "hidden";
  if (searchEl && window.innerWidth > 760) {
    setTimeout(() => searchEl.focus(), 30);
  }
}

function closeEquipPicker() {
  equipPickerState.slotKey = null;
  const modal = document.getElementById("equipPickerModal");
  if (modal) modal.style.display = "none";
  if (document.body) document.body.style.overflow = "";
}

function onEquipPickerFilterChange(field, val) {
  equipPickerState[field] = val;
  renderEquipPickerList();
}

function renderEquipPickerChips() {
  const box = document.getElementById("equipPickerRarityChips");
  if (!box) return;
  const rarities = [
    { key: "all", label: "全部品質" },
    { key: "gold", label: "金裝" },
    { key: "purple", label: "紫裝" },
    { key: "blue", label: "藍裝" },
    { key: "white", label: "白裝" },
  ];
  box.innerHTML = rarities
    .map(
      (r) =>
        `<button type="button" class="card-filter-chip ${equipPickerState.rarity === r.key ? "active" : ""}" onclick="onEquipPickerFilterChange('rarity','${r.key}');renderEquipPickerChips();">${r.label}</button>`
    )
    .join("");
}

function renderEquipPickerList() {
  const listEl = document.getElementById("equipPickerList");
  const countEl = document.getElementById("equipPickerCount");
  if (!listEl || !equipPickerState.slotKey) return;

  const eq = ensureEquipProfile();
  const slotKey = equipPickerState.slotKey;
  const curSlot = eq.slots[slotKey] || {};
  const pool = getFilteredCatalog(slotKey, equipPickerState.rarity);
  const kw = (equipPickerState.search || "").trim().toLowerCase();

  const filtered = pool.filter((it) => {
    if (equipPickerState.suitOnly && !it.setId) return false;
    const exclText = getEquipExclusiveText(it, it.minAscend || 8) || "";
    if (equipPickerState.exclOnly && !exclText) return false;
    if (kw) {
      const suitName = getEquipSuitDisplayName(it.setId);
      const baseObj = it.baseByAscend
        ? it.baseByAscend[it.minAscend || 8] || Object.values(it.baseByAscend)[0] || {}
        : it.baseAtLv6 || it.base || {};
      const statKeys = [
        ...Object.keys(baseObj || {}),
        ...Object.keys(it.passiveStats || {}),
        ...(it.ref || []),
      ];
      const statLabels = statKeys.map((k) => getEquipStatLabelByKey(k)).join(" ");
      const lvTag = it.lv ? `lv.${it.lv} ${it.lv}級` : "";
      const ascTag = it.minAscend ? `改${it.minAscend}` : "";
      const hay = `${it.name} ${lvTag} ${ascTag} ${suitName} ${statLabels} ${exclText}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });

  if (countEl) {
    countEl.textContent = `符合 ${filtered.length} / ${pool.length} 件`;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="card-empty-hint">找不到符合條件的裝備</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((it) => {
      const rMeta = EQUIP_RARITY_BADGE[it.rarity] || EQUIP_RARITY_BADGE.white;
      const isSelected = curSlot.itemId === it.id;
      const tagParts = [];
      if (it.lv > 1) tagParts.push(`Lv.${it.lv}`);
      if (it.minAscend) tagParts.push(`改${it.minAscend}起`);
      const subTxt = tagParts.join(" · ");

      const baseObj = it.baseByAscend
        ? it.baseByAscend[it.minAscend || 8] || Object.values(it.baseByAscend)[0] || {}
        : it.baseAtLv6 || it.base || {};
      const previewKeys = [
        ...Object.entries(baseObj || {}).slice(0, 4),
        ...Object.entries(it.passiveStats || {}).slice(0, 2),
      ];
      const pillsHtml = previewKeys
        .map(([k, v]) => `<span class="card-stat-pill">${escapeEquipHtml(getEquipStatLabelByKey(k))} +${v}</span>`)
        .join("");

      const suitName = getEquipSuitDisplayName(it.setId);
      const suitBadge = suitName ? `<span class="card-tag card-tag-suit">套裝：${escapeEquipHtml(suitName)}</span>` : "";
      const exclText = getEquipExclusiveText(it, it.minAscend || 8) || "";
      const exclHtml = exclText
        ? `<div class="card-special-line">✨ ${escapeEquipHtml(exclText.replace(/\n/g, " ").slice(0, 95))}${exclText.length > 95 ? "…" : ""}</div>`
        : "";

      return `
        <div class="card-picker-item ${isSelected ? "selected" : ""}" data-equip-id="${escapeEquipHtml(it.id)}" onclick="selectEquipFromPicker(this.dataset.equipId)">
          <div class="card-picker-item-head">
            <div class="card-picker-item-title">
              <span class="card-badge ${rMeta.cls}">${rMeta.label}</span>
              <strong>${escapeEquipHtml(it.name)}</strong>
            </div>
            <span class="card-picker-sub">${escapeEquipHtml(subTxt)}</span>
          </div>
          <div class="card-stat-pills">${pillsHtml}${suitBadge}</div>
          ${exclHtml}
        </div>
      `;
    })
    .join("");
}

function selectEquipFromPicker(itemId) {
  const slotKey = equipPickerState.slotKey;
  if (!slotKey || !itemId) return;
  const item = getCatalogItem(itemId);
  if (!item) return;

  const eq = ensureEquipProfile();
  const s = eq.slots[slotKey];
  if (!s) return;

  s.rarity = item.rarity;
  s.itemId = item.id;
  applyCatalogDefaultsToSlot(slotKey, true);
  closeEquipPicker();
  if (typeof saveProfile === "function") saveProfile();
  renderEquipUI();
  if (typeof renderStatsUI === "function") renderStatsUI();
}

if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && equipPickerState.slotKey) {
      closeEquipPicker();
    }
  });
}
