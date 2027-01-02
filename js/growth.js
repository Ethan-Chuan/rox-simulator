/**
 * ROX 養成系統引擎與介面 (Phase 4A: 公會祈福 / 戰鬥成就 / 神格)
 * 輸出 latestGrowthTotals 與 latestGrowthActiveEffects 供 js/stats.js 統一匯總。
 */

let latestGrowthTotals = {};
let latestGrowthActiveEffects = [];
let latestGrowthTotalsInitialized = false;

function escapeGrowthHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getGrowthStatMeta(key) {
  if (typeof STAT_DICT !== "undefined" && Array.isArray(STAT_DICT)) {
    const found = STAT_DICT.find((d) => d.key === key);
    if (found) return { label: found.label, isPct: found.unit === "%" };
  }
  if (typeof EXTRA_STAT_LABEL_MAP !== "undefined" && EXTRA_STAT_LABEL_MAP[key]) {
    return EXTRA_STAT_LABEL_MAP[key];
  }
  if (typeof CARD_EXTRA_STAT_LABELS !== "undefined" && CARD_EXTRA_STAT_LABELS[key]) {
    return CARD_EXTRA_STAT_LABELS[key];
  }
  return { label: key, isPct: false };
}

function formatGrowthStatValue(key, val) {
  const meta = getGrowthStatMeta(key);
  const num = parseFloat(val) || 0;
  const sign = num >= 0 ? "+" : "";
  const formatted = Number.isInteger(num) ? num.toLocaleString() : parseFloat(num.toFixed(2)).toString();
  return meta.isPct ? `${sign}${formatted}%` : `${sign}${formatted}`;
}

function createDefaultGrowthProfile() {
  const prayLevels = {};
  if (typeof GUILD_PRAY_DB !== "undefined" && Array.isArray(GUILD_PRAY_DB.stats)) {
    GUILD_PRAY_DB.stats.forEach((s) => {
      prayLevels[s.key] = 0;
    });
  }
  const achSlots = {};
  if (typeof BATTLE_ACHIEVEMENT_DB !== "undefined" && Array.isArray(BATTLE_ACHIEVEMENT_DB.slots)) {
    BATTLE_ACHIEVEMENT_DB.slots.forEach((s) => {
      achSlots[String(s.id)] = { medalId: "", quality: 2 };
    });
  }
  const divSlots = {};
  if (typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.flashes)) {
    DIVINITY_DB.flashes.forEach((f) => {
      divSlots[f.id] = { equipped: false, enhance: 7, flashActive: false, subStats: ["", "", "", "", "", "", ""] };
    });
  }
  const base = {
    activeSubTab: "pray",
    includePray: true,
    includeAchievement: true,
    includeDivinity: true,
    pray: {
      guildLv: 10,
      levels: prayLevels,
    },
    achievement: {
      slots: achSlots,
    },
    divinity: {
      slots: divSlots,
      affixCounts: {},
    },
  };
  if (typeof createDefaultPetFairyProfile === "function") {
    return Object.assign(base, createDefaultPetFairyProfile());
  }
  return base;
}

function ensureGrowthProfile() {
  const def = createDefaultGrowthProfile();
  if (!playerProfile.growth || typeof playerProfile.growth !== "object" || Array.isArray(playerProfile.growth)) {
    playerProfile.growth = def;
    return;
  }
  const g = playerProfile.growth;
  const validSubTabs = ["pray", "achievement", "divinity", "pet", "fairy"];
  g.activeSubTab = validSubTabs.includes(g.activeSubTab) ? g.activeSubTab : "pray";
  g.includePray = g.includePray !== false;
  g.includeAchievement = g.includeAchievement !== false;
  g.includeDivinity = g.includeDivinity !== false;

  // 1. 公會祈福清理
  if (!g.pray || typeof g.pray !== "object" || Array.isArray(g.pray)) {
    g.pray = def.pray;
  } else {
    const rawGLv = parseInt(g.pray.guildLv, 10);
    g.pray.guildLv = Number.isFinite(rawGLv) ? Math.min(10, Math.max(1, rawGLv)) : 10;
    const cleanLevels = {};
    const maxLv = (typeof GUILD_PRAY_DB !== "undefined" && GUILD_PRAY_DB.maxLevel) || 100;
    const guildCap =
      (typeof GUILD_PRAY_DB !== "undefined" &&
        GUILD_PRAY_DB.maxLevelByGuildLevel &&
        GUILD_PRAY_DB.maxLevelByGuildLevel[String(g.pray.guildLv)]) ||
      maxLv;
    const srcLevels = g.pray.levels && typeof g.pray.levels === "object" ? g.pray.levels : {};
    Object.keys(def.pray.levels).forEach((k) => {
      const lv = parseInt(srcLevels[k], 10);
      cleanLevels[k] = Number.isFinite(lv) ? Math.min(guildCap, Math.max(0, lv)) : 0;
    });
    g.pray.levels = cleanLevels;
  }

  // 2. 戰鬥成就清理
  if (!g.achievement || typeof g.achievement !== "object" || Array.isArray(g.achievement)) {
    g.achievement = def.achievement;
  } else {
    const cleanSlots = {};
    const srcSlots = g.achievement.slots && typeof g.achievement.slots === "object" ? g.achievement.slots : {};
    const medalMap = {};
    if (typeof BATTLE_ACHIEVEMENT_DB !== "undefined" && Array.isArray(BATTLE_ACHIEVEMENT_DB.medals)) {
      BATTLE_ACHIEVEMENT_DB.medals.forEach((m) => {
        medalMap[String(m.id)] = m;
      });
    }
    const usedMedals = new Set();
    if (typeof BATTLE_ACHIEVEMENT_DB !== "undefined" && Array.isArray(BATTLE_ACHIEVEMENT_DB.slots)) {
      BATTLE_ACHIEVEMENT_DB.slots.forEach((slotDef) => {
        const sid = String(slotDef.id);
        const raw = srcSlots[sid] && typeof srcSlots[sid] === "object" ? srcSlots[sid] : {};
        let medalId = typeof raw.medalId === "string" ? raw.medalId : "";
        const mObj = medalMap[medalId];
        if (!mObj || mObj.type !== slotDef.type || usedMedals.has(medalId)) {
          medalId = "";
        } else {
          usedMedals.add(medalId);
        }
        const q = parseInt(raw.quality, 10);
        cleanSlots[sid] = {
          medalId,
          quality: Number.isFinite(q) && q >= 0 && q <= 2 ? q : 2,
        };
      });
    }
    g.achievement.slots = cleanSlots;
  }

  // 3. 神格清理（8 顆金色神格配置 + 6 大詞綴統計）
  if (!g.divinity || typeof g.divinity !== "object" || Array.isArray(g.divinity)) {
    g.divinity = def.divinity;
  } else {
    const validSubIds = new Set(
      typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.subStatPool)
        ? DIVINITY_DB.subStatPool.map((s) => s.id)
        : [],
    );
    const maxEnh = (typeof DIVINITY_DB !== "undefined" && DIVINITY_DB.maxEnhance) || 7;
    const legacyFlashes = new Set(Array.isArray(g.divinity.activeFlashes) ? g.divinity.activeFlashes : []);
    const srcSlots = g.divinity.slots && typeof g.divinity.slots === "object" ? g.divinity.slots : {};
    const cleanDivSlots = {};

    if (typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.flashes)) {
      DIVINITY_DB.flashes.forEach((f) => {
        const raw = srcSlots[f.id] && typeof srcSlots[f.id] === "object" ? srcSlots[f.id] : null;
        if (raw) {
          const enh = parseInt(raw.enhance, 10);
          const cleanEnh = Number.isFinite(enh) ? Math.min(maxEnh, Math.max(0, enh)) : 7;
          const rawSubs = Array.isArray(raw.subStats) ? raw.subStats : [];
          const cleanSubs = Array.from({ length: 7 }, (_, i) =>
            typeof rawSubs[i] === "string" && validSubIds.has(rawSubs[i]) ? rawSubs[i] : "",
          );
          cleanDivSlots[f.id] = {
            equipped: !!raw.equipped,
            enhance: cleanEnh,
            flashActive: !!raw.flashActive && cleanEnh >= maxEnh,
            subStats: cleanSubs,
          };
        } else {
          const wasFlash = legacyFlashes.has(f.id);
          cleanDivSlots[f.id] = {
            equipped: wasFlash,
            enhance: 7,
            flashActive: wasFlash,
            subStats: ["", "", "", "", "", "", ""],
          };
        }
      });
    }
    g.divinity.slots = cleanDivSlots;
    delete g.divinity.activeFlashes;
    delete g.divinity.stats;
    delete g.divinity.customOffsets;

    // 神格詞綴統計清理（6 大詞綴各 0..6，總計最多 16 條）
    const cleanAffixes = {};
    const rawAffixes = g.divinity.affixCounts && typeof g.divinity.affixCounts === "object" ? g.divinity.affixCounts : {};
    const maxTotal = (typeof DIVINITY_DB !== "undefined" && DIVINITY_DB.maxAffixTotal) || 16;
    let runningSum = 0;
    if (typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.affixSets)) {
      DIVINITY_DB.affixSets.forEach((aset) => {
        const rawCnt = parseInt(rawAffixes[aset.id], 10);
        let cnt = Number.isFinite(rawCnt) ? Math.min(6, Math.max(0, rawCnt)) : 0;
        if (runningSum + cnt > maxTotal) cnt = Math.max(0, maxTotal - runningSum);
        runningSum += cnt;
        cleanAffixes[aset.id] = cnt;
      });
    }
    g.divinity.affixCounts = cleanAffixes;
  }

  // 4. 寵物與精靈清理 (Phase 4B)
  if (typeof ensurePetFairyProfile === "function") {
    ensurePetFairyProfile(g);
  }
}

function getGuildPrayCap() {
  if (typeof GUILD_PRAY_DB === "undefined") return 100;
  const gLv = (playerProfile.growth && playerProfile.growth.pray && playerProfile.growth.pray.guildLv) || 10;
  return GUILD_PRAY_DB.maxLevelByGuildLevel[String(gLv)] || GUILD_PRAY_DB.maxLevel || 100;
}

function computeGrowthSubtotals() {
  ensureGrowthProfile();
  const g = playerProfile.growth;
  const prayTotals = {};
  const achTotals = {};
  const divTotals = {};
  const activeEffects = [];

  const addStat = (target, key, val) => {
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num === 0) return;
    target[key] = (target[key] || 0) + num;
  };

  // 1. 公會祈福
  if (typeof GUILD_PRAY_DB !== "undefined" && Array.isArray(GUILD_PRAY_DB.stats)) {
    GUILD_PRAY_DB.stats.forEach((st) => {
      const lv = parseInt(g.pray.levels[st.key], 10) || 0;
      if (lv > 0 && lv <= st.values.length) {
        addStat(prayTotals, st.key, st.values[lv - 1]);
      }
    });
  }

  // 2. 戰鬥成就
  if (typeof BATTLE_ACHIEVEMENT_DB !== "undefined" && Array.isArray(BATTLE_ACHIEVEMENT_DB.medals)) {
    const medalMap = {};
    BATTLE_ACHIEVEMENT_DB.medals.forEach((m) => {
      medalMap[String(m.id)] = m;
    });
    Object.values(g.achievement.slots).forEach((slotObj) => {
      if (!slotObj || !slotObj.medalId) return;
      const m = medalMap[slotObj.medalId];
      if (!m || !Array.isArray(m.props)) return;
      const qIdx = Math.min(2, Math.max(0, parseInt(slotObj.quality, 10) || 0));
      m.props.forEach((p) => {
        const val = p.values[qIdx];
        addStat(achTotals, p.key, val);
      });
    });
  }

  // 3. 金色神格（8 顆主屬性 + 3~7 條固定副詞條 + 滿級靈光 + 6 大詞綴套裝）
  if (typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.flashes)) {
    const subMap = {};
    (DIVINITY_DB.subStatPool || []).forEach((s) => {
      subMap[s.id] = s;
    });
    const subCounts = DIVINITY_DB.subSlotCountByEnhance || [3, 3, 4, 4, 5, 5, 6, 7];
    const slots = g.divinity.slots || {};

    DIVINITY_DB.flashes.forEach((f) => {
      const slot = slots[f.id];
      if (!slot || !slot.equipped) return;
      const enh = Math.min(7, Math.max(0, parseInt(slot.enhance, 10) || 0));

      // 主屬性（隨 +0~+7 成長）
      (f.baseStats || []).forEach((bs) => {
        const val = bs.base + bs.step * enh;
        addStat(divTotals, bs.key, val);
      });

      // 已解鎖副詞條（+0/+1=3, +2/+3=4, +4/+5=5, +6=6, +7=7）
      const unlocked = subCounts[enh] || 3;
      for (let i = 0; i < unlocked; i++) {
        const sid = slot.subStats && slot.subStats[i];
        const subObj = sid ? subMap[sid] : null;
        if (subObj && subObj.stats) {
          Object.keys(subObj.stats).forEach((sk) => addStat(divTotals, sk, subObj.stats[sk]));
        }
      }

      // 靈光特效（滿級 +7 且勾選啟動）
      if (enh >= 7 && slot.flashActive) {
        let hasPassive = false;
        const passiveMap = {};
        if (f.passiveStats && typeof f.passiveStats === "object") {
          Object.keys(f.passiveStats).forEach((pk) => {
            const pv = parseFloat(f.passiveStats[pk]);
            if (Number.isFinite(pv) && pv !== 0) {
              addStat(divTotals, pk, pv);
              passiveMap[pk] = pv;
              hasPassive = true;
            }
          });
        }
        activeEffects.push({
          id: f.id,
          name: `${f.name} +${enh}`,
          source: "金色神格靈光",
          tag: f.tag,
          text: f.effect,
          hasPassive,
          hasTrigger: true,
          passiveStats: hasPassive ? passiveMap : null,
        });
      }
    });
  }

  // 神格詞綴套裝（達 3 件 / 6 件才加入已啟用養成特效）
  if (typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.affixSets)) {
    const counts = g.divinity.affixCounts || {};
    DIVINITY_DB.affixSets.forEach((aset) => {
      const cnt = parseInt(counts[aset.id], 10) || 0;
      if (cnt >= 3) {
        const lines = [`3件：${aset.tier3}`];
        if (cnt >= 6) lines.push(`6件：${aset.tier6}`);
        activeEffects.push({
          id: `div_affix_${aset.id}`,
          name: `${aset.name}神格套裝`,
          source: "神格詞綴套裝",
          tag: cnt >= 6 ? "6件激活" : "3件激活",
          text: lines.join("\n"),
          hasPassive: false,
        });
      }
    });
  }

  // 4. 寵物與精靈 (Phase 4B)
  const pfRes =
    typeof computePetFairySubtotals === "function"
      ? computePetFairySubtotals(g)
      : { petTotals: {}, fairyTotals: {}, petEffects: [], fairyEffects: [] };

  // 合併生效項目
  const combined = {};
  const mergeInto = (src) => {
    Object.keys(src).forEach((k) => addStat(combined, k, src[k]));
  };
  if (g.includePray) mergeInto(prayTotals);
  if (g.includeAchievement) mergeInto(achTotals);
  if (g.includeDivinity) mergeInto(divTotals);
  if (g.includePet) mergeInto(pfRes.petTotals);
  if (g.includeFairy) mergeInto(pfRes.fairyTotals);

  const allEffects = [];
  if (g.includeDivinity) allEffects.push(...activeEffects);
  if (g.includePet) allEffects.push(...pfRes.petEffects);
  if (g.includeFairy) allEffects.push(...pfRes.fairyEffects);

  return {
    prayTotals,
    achTotals,
    divTotals,
    petTotals: pfRes.petTotals,
    fairyTotals: pfRes.fairyTotals,
    combined,
    activeEffects: allEffects,
  };
}

function computeGrowthTotalsSilent() {
  const res = computeGrowthSubtotals();
  latestGrowthTotals = res.combined;
  latestGrowthActiveEffects = res.activeEffects;
  latestGrowthTotalsInitialized = true;
  return res;
}

function notifyGrowthChanged(skipFullRender) {
  saveProfile();
  computeGrowthTotalsSilent();
  if (!skipFullRender) {
    renderGrowthUI();
  } else {
    renderGrowthSummarySidebar();
  }
  if (typeof updateStatsCalculations === "function") {
    updateStatsCalculations();
  }
}

// ===== 子分頁切換與互動 =====
function switchGrowthSubTab(subTab) {
  ensureGrowthProfile();
  playerProfile.growth.activeSubTab = subTab;
  saveProfile();
  renderGrowthUI();
  requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
}

function toggleGrowthSubsystem(key, checked) {
  ensureGrowthProfile();
  playerProfile.growth[key] = !!checked;
  notifyGrowthChanged(false);
}

// --- 公會祈福操作 ---
function onGuildLvChange(val) {
  ensureGrowthProfile();
  const lv = Math.min(10, Math.max(1, parseInt(val, 10) || 10));
  playerProfile.growth.pray.guildLv = lv;
  const cap = getGuildPrayCap();
  Object.keys(playerProfile.growth.pray.levels).forEach((k) => {
    if (playerProfile.growth.pray.levels[k] > cap) {
      playerProfile.growth.pray.levels[k] = cap;
    }
  });
  notifyGrowthChanged(false);
}

function setGuildPrayLevel(statKey, rawVal) {
  ensureGrowthProfile();
  const cap = getGuildPrayCap();
  const lv = Math.min(cap, Math.max(0, parseInt(rawVal, 10) || 0));
  playerProfile.growth.pray.levels[statKey] = lv;
  notifyGrowthChanged(false);
}

function stepGuildPrayLevel(statKey, delta) {
  ensureGrowthProfile();
  const cur = parseInt(playerProfile.growth.pray.levels[statKey], 10) || 0;
  setGuildPrayLevel(statKey, cur + delta);
}

function batchSetGuildPray(mode) {
  ensureGrowthProfile();
  const target = mode === "max" ? getGuildPrayCap() : 0;
  Object.keys(playerProfile.growth.pray.levels).forEach((k) => {
    playerProfile.growth.pray.levels[k] = target;
  });
  notifyGrowthChanged(false);
  showToast(mode === "max" ? `✅ 已將全部祈福設為 Lv.${target}` : "🔄 已歸零全部公會祈福");
}

// --- 戰鬥成就操作 ---
function onAchievementMedalChange(slotId, medalId) {
  ensureGrowthProfile();
  const slots = playerProfile.growth.achievement.slots;
  const sid = String(slotId);
  if (!slots[sid]) slots[sid] = { medalId: "", quality: 2 };
  if (medalId) {
    // 防止同勳章重複裝備於其他槽位
    const dupSlot = Object.keys(slots).find((otherId) => otherId !== sid && slots[otherId].medalId === medalId);
    if (dupSlot) {
      showToast("⚠️ 該勳章已裝備於其他槽位，無法重複裝備");
      renderGrowthUI();
      return;
    }
  }
  slots[sid].medalId = medalId || "";
  notifyGrowthChanged(false);
}

function setAchievementQuality(slotId, qIdx) {
  ensureGrowthProfile();
  const sid = String(slotId);
  if (!playerProfile.growth.achievement.slots[sid]) return;
  playerProfile.growth.achievement.slots[sid].quality = Math.min(2, Math.max(0, parseInt(qIdx, 10) || 0));
  notifyGrowthChanged(false);
}

function clearAllAchievements() {
  if (!confirm("確定要清空所有戰鬥成就勳章嗎？")) return;
  ensureGrowthProfile();
  Object.keys(playerProfile.growth.achievement.slots).forEach((sid) => {
    playerProfile.growth.achievement.slots[sid].medalId = "";
  });
  notifyGrowthChanged(false);
  showToast("🔄 已清空所有勳章槽位");
}

// --- 神格操作 ---
let divinitySearchQuery = "";

function onDivinitySearchInput(val) {
  divinitySearchQuery = String(val || "").trim().toLowerCase();
  applyDivinitySearchFilter();
}

function applyDivinitySearchFilter() {
  const q = divinitySearchQuery;
  document.querySelectorAll("#tabGrowth .growth-div-slot-card").forEach((el) => {
    const text = (el.dataset.searchText || "").toLowerCase();
    el.style.display = !q || text.includes(q) ? "" : "none";
  });
  document.querySelectorAll("#tabGrowth .growth-div-affix-card").forEach((el) => {
    const text = (el.dataset.searchText || "").toLowerCase();
    el.style.display = !q || text.includes(q) ? "" : "none";
  });
  document.querySelectorAll("#tabGrowth .growth-div-overview-item").forEach((el) => {
    const text = (el.dataset.searchText || "").toLowerCase();
    el.style.display = !q || text.includes(q) ? "" : "none";
  });
}

function toggleDivinityEquipped(divId, checked) {
  ensureGrowthProfile();
  const slot = playerProfile.growth.divinity.slots[divId];
  if (!slot) return;
  slot.equipped = !!checked;
  notifyGrowthChanged(false);
}

function onDivinityEnhanceChange(divId, rawEnh) {
  ensureGrowthProfile();
  const slot = playerProfile.growth.divinity.slots[divId];
  if (!slot) return;
  const enh = Math.min(7, Math.max(0, parseInt(rawEnh, 10) || 0));
  slot.enhance = enh;
  if (enh < 7) slot.flashActive = false;
  notifyGrowthChanged(false);
}

function toggleDivinityFlashActive(divId, checked) {
  ensureGrowthProfile();
  const slot = playerProfile.growth.divinity.slots[divId];
  if (!slot) return;
  if (checked && slot.enhance < 7) {
    showToast("⚠️ 需強化至 +7 才可啟動神格靈光");
    renderGrowthUI();
    return;
  }
  slot.flashActive = !!checked;
  notifyGrowthChanged(false);
}

function onDivinitySubStatChange(divId, subIdx, subId) {
  ensureGrowthProfile();
  const slot = playerProfile.growth.divinity.slots[divId];
  if (!slot || !Array.isArray(slot.subStats)) return;
  slot.subStats[subIdx] = subId || "";
  notifyGrowthChanged(false);
}

function batchSetDivinitySlots(mode) {
  ensureGrowthProfile();
  const slots = playerProfile.growth.divinity.slots || {};
  Object.keys(slots).forEach((id) => {
    if (mode === "equip7") {
      slots[id].equipped = true;
      slots[id].enhance = 7;
    } else if (mode === "clear") {
      slots[id].equipped = false;
      slots[id].enhance = 7;
      slots[id].flashActive = false;
      slots[id].subStats = ["", "", "", "", "", "", ""];
    }
  });
  notifyGrowthChanged(false);
  showToast(mode === "equip7" ? "✅ 已啟用全部 8 顆金色神格 (+7)" : "🔄 已清空全部金色神格配置");
}

function stepDivinityAffixCount(affixId, delta) {
  ensureGrowthProfile();
  const counts = playerProfile.growth.divinity.affixCounts || {};
  const maxTotal = (typeof DIVINITY_DB !== "undefined" && DIVINITY_DB.maxAffixTotal) || 16;
  const cur = parseInt(counts[affixId], 10) || 0;
  const totalOther = Object.keys(counts).reduce((acc, k) => acc + (k === affixId ? 0 : parseInt(counts[k], 10) || 0), 0);
  const next = Math.min(6, Math.max(0, cur + delta));
  if (totalOther + next > maxTotal) {
    showToast(`⚠️ 金色神格詞綴總計上限為 ${maxTotal} 條（8 顆 × 2 條）`);
    return;
  }
  counts[affixId] = next;
  notifyGrowthChanged(false);
}

function resetDivinityAffixes() {
  ensureGrowthProfile();
  Object.keys(playerProfile.growth.divinity.affixCounts || {}).forEach((k) => {
    playerProfile.growth.divinity.affixCounts[k] = 0;
  });
  notifyGrowthChanged(false);
  showToast("🔄 已歸零神格詞綴統計");
}

function toggleDivinityFlash(flashId) {
  ensureGrowthProfile();
  const arr = playerProfile.growth.divinity.activeFlashes;
  const idx = arr.indexOf(flashId);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(flashId);
  notifyGrowthChanged(false);
}

function onDivinityStatInput(statKey, rawVal) {
  ensureGrowthProfile();
  const v = parseFloat(rawVal);
  if (!Number.isFinite(v) || v === 0) {
    delete playerProfile.growth.divinity.stats[statKey];
  } else {
    playerProfile.growth.divinity.stats[statKey] = v;
  }
  notifyGrowthChanged(true);
}

function addDivinityCustomStat() {
  ensureGrowthProfile();
  const keySel = document.getElementById("divinityCustomStatKey");
  const valInp = document.getElementById("divinityCustomStatVal");
  if (!keySel || !valInp) return;
  const key = keySel.value;
  const val = parseFloat(valInp.value);
  if (!key || !Number.isFinite(val) || val === 0) {
    showToast("⚠️ 請選擇屬性並輸入非 0 數值");
    return;
  }
  playerProfile.growth.divinity.customOffsets[key] = (playerProfile.growth.divinity.customOffsets[key] || 0) + val;
  valInp.value = "";
  notifyGrowthChanged(false);
}

function removeDivinityCustomStat(key) {
  ensureGrowthProfile();
  delete playerProfile.growth.divinity.customOffsets[key];
  notifyGrowthChanged(false);
}

function clearDivinityStats() {
  if (!confirm("確定要清空神格面板屬性與自訂補正嗎？")) return;
  ensureGrowthProfile();
  playerProfile.growth.divinity.stats = {};
  playerProfile.growth.divinity.customOffsets = {};
  notifyGrowthChanged(false);
  showToast("🔄 已清空神格面板屬性");
}

// ===== 渲染函式 =====
function renderGrowthUI() {
  const pane = document.getElementById("tabGrowth");
  if (!pane) return;
  ensureGrowthProfile();
  const g = playerProfile.growth;
  const calc = computeGrowthTotalsSilent();

  const prayTotalCnt = (typeof GUILD_PRAY_DB !== "undefined" && Array.isArray(GUILD_PRAY_DB.stats) && GUILD_PRAY_DB.stats.length) || 16;
  const achTotalCnt = (typeof BATTLE_ACHIEVEMENT_DB !== "undefined" && Array.isArray(BATTLE_ACHIEVEMENT_DB.slots) && BATTLE_ACHIEVEMENT_DB.slots.length) || 8;
  const prayActiveCnt = Object.values(g.pray.levels).filter((v) => v > 0).length;
  const achActiveCnt = Object.values(g.achievement.slots).filter((s) => s && s.medalId).length;
  const divSlotsObj = g.divinity.slots || {};
  const divEqCnt = Object.values(divSlotsObj).filter((s) => s && s.equipped).length;
  const divFlashCnt = Object.values(divSlotsObj).filter((s) => s && s.equipped && s.enhance >= 7 && s.flashActive).length;
  const petSlotCnt = g.pet && Array.isArray(g.pet.slots) ? g.pet.slots.filter((s) => s && s.petId).length : 0;
  const petMaxSlots = (typeof PET_DB !== "undefined" && PET_DB.slotCount) || 6;
  const fairyFormCnt = g.fairy && Array.isArray(g.fairy.formationSlots) ? g.fairy.formationSlots.filter((s) => s && s.fairyId).length : 0;
  const fairyFormMax = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.formationSlotCount) || 4;
  const fairyAwkCnt = g.fairy && Array.isArray(g.fairy.awakeningSlots) ? g.fairy.awakeningSlots.filter((s) => s && s.fairyId).length : 0;
  const fairyAwkMax = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.awakeningSlotCount) || 10;

  pane.innerHTML = `
    <div class="growth-subtabs-bar">
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "pray" ? "active" : ""}" onclick="switchGrowthSubTab('pray')">
        🙏 公會祈福 <span class="growth-tab-pill">${prayActiveCnt}/${prayTotalCnt}</span>
      </button>
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "achievement" ? "active" : ""}" onclick="switchGrowthSubTab('achievement')">
        🏅 戰鬥成就 <span class="growth-tab-pill">${achActiveCnt}/${achTotalCnt}</span>
      </button>
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "divinity" ? "active" : ""}" onclick="switchGrowthSubTab('divinity')">
        ⚡ 神格 <span id="growthDivTabPill" class="growth-tab-pill">${divEqCnt}/8${divFlashCnt ? ` · ${divFlashCnt}靈光` : ""}</span>
      </button>
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "pet" ? "active" : ""}" onclick="switchGrowthSubTab('pet')">
        🐾 寵物與覺醒 <span id="growthPetTabPill" class="growth-tab-pill">${petSlotCnt}/${petMaxSlots}</span>
      </button>
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "fairy" ? "active" : ""}" onclick="switchGrowthSubTab('fairy')">
        🧚 精靈與賽季布陣 <span id="growthFairyTabPill" class="growth-tab-pill">${fairyFormCnt}/${fairyFormMax} · 覺醒${fairyAwkCnt}/${fairyAwkMax}</span>
      </button>
    </div>

    <div class="growth-layout">
      <div class="growth-main-col">
        ${g.activeSubTab === "pray" ? renderGuildPrayPanel(g) : ""}
        ${g.activeSubTab === "achievement" ? renderBattleAchievementPanel(g) : ""}
        ${g.activeSubTab === "divinity" ? renderDivinityPanel(g, calc) : ""}
        ${g.activeSubTab === "pet" && typeof renderPetPanel === "function" ? renderPetPanel(g) : ""}
        ${g.activeSubTab === "fairy" && typeof renderFairyPanel === "function" ? renderFairyPanel(g) : ""}
      </div>
      <aside class="sidebar-panel">
        <div class="sidebar-title">
          <span>✨ 養成系統總匯總</span>
          <button type="button" class="card-info-icon" title="已勾選的子系統數值會自動計入「人物基礎素質」總面板。" onclick="showToast(this.title)">i</button>
        </div>
        <div id="growthSummaryContent">${buildGrowthSummaryHtml(g, calc)}</div>
      </aside>
    </div>
  `;
  if (g.activeSubTab === "divinity" && typeof applyDivinitySearchFilter === "function") {
    applyDivinitySearchFilter();
  }
}

function renderGuildPrayPanel(g) {
  if (typeof GUILD_PRAY_DB === "undefined") return `<div class="placeholder-card">公會祈福資料未載入</div>`;
  const cap = getGuildPrayCap();
  const gLvOptions = Array.from({ length: 10 }, (_, idx) => {
    const lv = idx + 1;
    const maxL = GUILD_PRAY_DB.maxLevelByGuildLevel[String(lv)] || lv * 10;
    return `<option value="${lv}" ${g.pray.guildLv === lv ? "selected" : ""}>Lv.${lv} (祈福上限 ${maxL})</option>`;
  }).join("");

  const cardsHtml = GUILD_PRAY_DB.stats
    .map((st) => {
      const curLv = parseInt(g.pray.levels[st.key], 10) || 0;
      const curVal = curLv > 0 ? st.values[curLv - 1] : 0;
      const maxVal = st.values[cap - 1] || 0;
      return `
        <div class="growth-pray-card ${curLv > 0 ? "is-active" : ""}">
          <div class="growth-pray-head">
            <span class="growth-pray-name">${escapeGrowthHtml(st.name)}</span>
            <span class="growth-pray-val ${curLv > 0 ? "is-on" : ""}">${curVal > 0 ? formatGrowthStatValue(st.key, curVal) : "+0"}</span>
          </div>
          <div class="growth-pray-controls">
            <button type="button" class="growth-step-btn" onclick="stepGuildPrayLevel('${st.key}', -10)" ${curLv <= 0 ? "disabled" : ""}>-10</button>
            <button type="button" class="growth-step-btn" onclick="stepGuildPrayLevel('${st.key}', -1)" ${curLv <= 0 ? "disabled" : ""}>-1</button>
            <input
              type="number"
              class="growth-lv-input"
              min="0"
              max="${cap}"
              value="${curLv}"
              onchange="setGuildPrayLevel('${st.key}', this.value)"
            />
            <button type="button" class="growth-step-btn" onclick="stepGuildPrayLevel('${st.key}', 1)" ${curLv >= cap ? "disabled" : ""}>+1</button>
            <button type="button" class="growth-step-btn" onclick="stepGuildPrayLevel('${st.key}', 10)" ${curLv >= cap ? "disabled" : ""}>+10</button>
            <button type="button" class="growth-step-btn is-max" onclick="setGuildPrayLevel('${st.key}', ${cap})" ${curLv >= cap ? "disabled" : ""}>滿</button>
          </div>
          <div class="growth-pray-foot">Lv.${curLv} / ${cap}（滿級 ${formatGrowthStatValue(st.key, maxVal)}）</div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="control-bar" style="padding:10px 14px; margin-bottom:14px;">
      <div class="control-bar-top">
        <div class="control-group">
          <strong>🏛️ 公會等級：</strong>
          <select onchange="onGuildLvChange(this.value)">${gLvOptions}</select>
          <button type="button" class="card-info-icon" title="依 ROX 規則，公會每升 1 級開放 10 級祈福上限（Lv.10 公會上限 100 級）。" onclick="showToast(this.title)">i</button>
        </div>
        <div class="btn-group">
          <button type="button" class="btn-primary" onclick="batchSetGuildPray('max')">⬆️ 全部設為上限 (${cap})</button>
          <button type="button" onclick="batchSetGuildPray('zero')" style="color:var(--accent-red);">🔄 全部歸零</button>
        </div>
      </div>
    </div>
    <div class="growth-pray-grid">${cardsHtml}</div>
  `;
}

function renderBattleAchievementPanel(g) {
  if (typeof BATTLE_ACHIEVEMENT_DB === "undefined") return `<div class="placeholder-card">戰鬥成就資料未載入</div>`;
  const qualities = BATTLE_ACHIEVEMENT_DB.qualities || ["銅", "銀", "金"];
  const equippedIds = new Set(
    Object.values(g.achievement.slots)
      .map((s) => s && s.medalId)
      .filter(Boolean),
  );

  const groups = [
    { type: "主屬性", icon: "💎", title: "主屬性勳章槽（2 格）" },
    { type: "攻擊", icon: "⚔️", title: "攻擊勳章槽（3 格）" },
    { type: "防禦", icon: "🛡️", title: "防禦勳章槽（3 格）" },
  ];

  const sectionsHtml = groups
    .map((grp) => {
      const typeSlots = BATTLE_ACHIEVEMENT_DB.slots.filter((s) => s.type === grp.type);
      const typeMedals = BATTLE_ACHIEVEMENT_DB.medals.filter((m) => m.type === grp.type);

      const slotsHtml = typeSlots
        .map((slotDef, idx) => {
          const sid = String(slotDef.id);
          const cur = g.achievement.slots[sid] || { medalId: "", quality: 2 };
          const selectedMedal = typeMedals.find((m) => m.id === cur.medalId);

          const optionsHtml =
            `<option value="">— 未裝備勳章 —</option>` +
            typeMedals
              .map((m) => {
                const p0 = m.props[0];
                const goldVal = p0 ? `${p0.name} +${p0.values[2]}${p0.isPct ? "%" : ""}` : "";
                const usedElsewhere = equippedIds.has(m.id) && cur.medalId !== m.id;
                return `<option value="${escapeGrowthHtml(m.id)}" ${cur.medalId === m.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>${escapeGrowthHtml(m.name)}（${escapeGrowthHtml(goldVal)}）${usedElsewhere ? " [已裝備]" : ""}</option>`;
              })
              .join("");

          const qPills = qualities
            .map((qLabel, qIdx) => {
              const cls = qIdx === 0 ? "q-bronze" : qIdx === 1 ? "q-silver" : "q-gold";
              return `<button type="button" class="growth-q-btn ${cls} ${cur.quality === qIdx ? "active" : ""}" onclick="setAchievementQuality('${sid}', ${qIdx})" ${!selectedMedal ? "disabled" : ""}>${qLabel}</button>`;
            })
            .join("");

          let statPreview = `<span class="growth-ach-empty">尚未裝備</span>`;
          if (selectedMedal) {
            statPreview = selectedMedal.props
              .map((p) => {
                const v = p.values[cur.quality] || 0;
                return `<span class="growth-ach-stat-pill">${escapeGrowthHtml(p.name)} +${v}${p.isPct ? "%" : ""}</span>`;
              })
              .join(" ");
          }

          return `
            <div class="growth-ach-card ${selectedMedal ? "is-active" : ""}">
              <div class="growth-ach-head">
                <strong>${grp.type}槽 #${idx + 1}</strong>
                <button type="button" class="card-info-icon" title="${escapeGrowthHtml(slotDef.unlockText)}" onclick="showToast(this.title)">i</button>
              </div>
              <select class="growth-ach-select" onchange="onAchievementMedalChange('${sid}', this.value)">
                ${optionsHtml}
              </select>
              <div class="growth-ach-row">
                <div class="growth-q-group">${qPills}</div>
                <div class="growth-ach-preview">${statPreview}</div>
              </div>
              ${selectedMedal ? `<div class="growth-ach-source">${escapeGrowthHtml(selectedMedal.group)} · ${escapeGrowthHtml(selectedMedal.location)}</div>` : ""}
            </div>
          `;
        })
        .join("");

      return `
        <div class="growth-section-block">
          <div class="growth-section-head">
            <span>${grp.icon} ${grp.title}</span>
          </div>
          <div class="growth-ach-grid">${slotsHtml}</div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="control-bar" style="padding:10px 14px; margin-bottom:14px;">
      <div class="control-bar-top">
        <div class="control-group">
          <strong>🏅 戰鬥成就勳章槽（共 8 格）</strong>
          <button type="button" class="card-info-icon" title="主屬性 2 格、攻擊 3 格、防禦 3 格；同名稱勳章不可重複裝備，可切換銅／銀／金階數。" onclick="showToast(this.title)">i</button>
        </div>
        <div class="btn-group">
          <button type="button" onclick="clearAllAchievements()" style="color:var(--accent-red);">🔄 清空所有勳章</button>
        </div>
      </div>
    </div>
    ${sectionsHtml}
  `;
}

function renderDivinityPanel(g, calc) {
  if (typeof DIVINITY_DB === "undefined") return `<div class="placeholder-card">神格資料未載入</div>`;
  const counts = g.divinity.affixCounts || {};
  const totalAffixes = Object.values(counts).reduce((acc, v) => acc + (parseInt(v, 10) || 0), 0);
  const maxAffixTotal = DIVINITY_DB.maxAffixTotal || 16;
  const subCounts = DIVINITY_DB.subSlotCountByEnhance || [3, 3, 4, 4, 5, 5, 6, 7];

  // 分組建構副詞條選項 HTML
  const subGroups = [];
  const subByGroup = {};
  (DIVINITY_DB.subStatPool || []).forEach((s) => {
    if (!subByGroup[s.group]) {
      subByGroup[s.group] = [];
      subGroups.push(s.group);
    }
    subByGroup[s.group].push(s);
  });
  const buildSubOptions = (selectedId) => {
    return (
      `<option value="">— 未選擇副詞條 —</option>` +
      subGroups
        .map((grp) => {
          const opts = subByGroup[grp]
            .map(
              (s) =>
                `<option value="${escapeGrowthHtml(s.id)}" ${selectedId === s.id ? "selected" : ""}>${escapeGrowthHtml(s.label)}</option>`,
            )
            .join("");
          return `<optgroup label="${escapeGrowthHtml(grp)}">${opts}</optgroup>`;
        })
        .join("")
    );
  };

  // 1. 8 張金色神格配置卡（整合：啟用 / +0~+7主屬性 / 靈光激活 / 3~7條固定副詞條）
  const divCardsHtml = DIVINITY_DB.flashes
    .map((f) => {
      const slot = (g.divinity.slots && g.divinity.slots[f.id]) || {
        equipped: false,
        enhance: 7,
        flashActive: false,
        subStats: ["", "", "", "", "", "", ""],
      };
      const enh = Math.min(7, Math.max(0, parseInt(slot.enhance, 10) || 0));
      const unlocked = subCounts[enh] || 3;
      const baseSummary = (f.baseStats || [])
        .map((bs) => {
          const v = bs.base + bs.step * enh;
          return `${bs.label.replace(/\s*%$/, "")} +${v.toLocaleString()}${bs.isPct ? "%" : ""}`;
        })
        .join(" ｜ ");
      const enhOpts = Array.from({ length: 8 }, (_, lv) => {
        return `<option value="${lv}" ${enh === lv ? "selected" : ""}>+${lv} (${subCounts[lv]}條)</option>`;
      }).join("");
      const subSelectsHtml = slot.equipped
        ? Array.from({ length: unlocked }, (_, sIdx) => {
            const curSub = (slot.subStats && slot.subStats[sIdx]) || "";
            const unlockTag = sIdx < 3 ? "初始" : sIdx === 3 ? "+2" : sIdx === 4 ? "+4" : sIdx === 5 ? "+6" : "+7";
            return `
              <div class="growth-div-sub-row">
                <span class="growth-div-sub-tag">${unlockTag}</span>
                <select class="growth-ach-select" onchange="onDivinitySubStatChange('${f.id}', ${sIdx}, this.value)">
                  ${buildSubOptions(curSub)}
                </select>
              </div>
            `;
          }).join("")
        : "";
      const hasPassive = f.passiveStats && Object.keys(f.passiveStats).length > 0;
      const searchText = `${f.name} ${f.tag} ${f.effect} ${baseSummary}`;

      return `
        <div class="growth-div-slot-card ${slot.equipped ? "is-equipped" : ""} ${slot.equipped && slot.flashActive ? "is-flash-on" : ""}" data-search-text="${escapeGrowthHtml(searchText)}">
          <div class="growth-div-slot-head">
            <label class="growth-div-equip-toggle">
              <input type="checkbox" ${slot.equipped ? "checked" : ""} onchange="toggleDivinityEquipped('${f.id}', this.checked)" />
              <strong>${escapeGrowthHtml(f.name)}</strong>
            </label>
            <div class="growth-div-slot-controls">
              <select class="growth-star-select" style="width:94px;" onchange="onDivinityEnhanceChange('${f.id}', this.value)" ${!slot.equipped ? "disabled" : ""}>${enhOpts}</select>
              <span class="growth-tag-pill">${escapeGrowthHtml(f.tag)}</span>
              ${hasPassive ? `<span class="growth-tag-pill is-passive">含常駐</span>` : ""}
            </div>
          </div>

          <div class="growth-div-base-line">
            <span class="growth-div-base-label">主屬性 (+${enh})：</span>
            <span class="growth-div-base-val">${escapeGrowthHtml(baseSummary)}</span>
          </div>

          <div class="growth-div-flash-box ${slot.equipped && slot.flashActive ? "is-on" : ""}">
            <label class="card-inline-toggle" style="font-weight:700;">
              <input
                type="checkbox"
                ${slot.flashActive ? "checked" : ""}
                ${!slot.equipped || enh < 7 ? "disabled" : ""}
                onchange="toggleDivinityFlashActive('${f.id}', this.checked)"
              />
              ⚡ 靈光已啟動${enh < 7 ? "（需強化 +7）" : ""}
            </label>
            <div class="growth-flash-desc" style="margin-top:4px;">${escapeGrowthHtml(f.effect)}</div>
          </div>

          ${
            slot.equipped
              ? `<div class="growth-div-subs-wrap">
                  <div class="growth-div-subs-title">副詞條選取（已解鎖 ${unlocked}/7 條，每條固定數值）</div>
                  <div class="growth-div-subs-list">${subSelectsHtml}</div>
                </div>`
              : `<div class="growth-div-unequipped-hint">勾選左上角以啟用此金色神格並配置副詞條</div>`
          }
        </div>
      `;
    })
    .join("");

  // 2. 神格詞綴統計與套裝效果激活（6 大系列）
  const affixCards = (DIVINITY_DB.affixSets || [])
    .map((aset) => {
      const cnt = parseInt(counts[aset.id], 10) || 0;
      const active3 = cnt >= 3;
      const active6 = cnt >= 6;
      const diamonds = Array.from({ length: 6 }, (_, idx) => {
        const lit = idx < cnt;
        const sep = idx === 3 ? `<span class="growth-diamond-sep"></span>` : "";
        return `${sep}<span class="growth-diamond ${lit ? "is-lit" : ""}">${lit ? "◆" : "◇"}</span>`;
      }).join("");
      const searchText = `${aset.name} ${aset.tier3} ${aset.tier6}`;

      return `
        <div class="growth-div-affix-card ${active3 ? "is-active-gold" : "is-inactive"}" data-search-text="${escapeGrowthHtml(searchText)}">
          <div class="growth-affix-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>${active3 ? "✦ " : ""}${escapeGrowthHtml(aset.name)}</strong>
              <div class="growth-diamond-bar">${diamonds}</div>
            </div>
            <div class="growth-affix-stepper">
              <button type="button" class="growth-step-btn" onclick="stepDivinityAffixCount('${aset.id}', -1)" ${cnt <= 0 ? "disabled" : ""}>-</button>
              <span class="growth-affix-cnt">${cnt}/6</span>
              <button type="button" class="growth-step-btn" onclick="stepDivinityAffixCount('${aset.id}', 1)" ${cnt >= 6 || totalAffixes >= maxAffixTotal ? "disabled" : ""}>+</button>
            </div>
          </div>
          <div class="growth-affix-tiers">
            <div class="growth-affix-tier ${active3 ? "is-on" : ""}">
              <span class="growth-tier-badge ${active3 ? "is-on" : ""}">3件${active3 ? " ✓" : ""}</span>
              <span>${escapeGrowthHtml(aset.tier3)}</span>
            </div>
            <div class="growth-affix-tier ${active6 ? "is-on" : ""}">
              <span class="growth-tier-badge ${active6 ? "is-on" : ""}">6件${active6 ? " ✓" : ""}</span>
              <span>${escapeGrowthHtml(aset.tier6)}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  // 3. 神格屬性總覽（純唯讀自動統計，不提供手動輸入）
  const divTotals = (calc && calc.divTotals) || {};
  const divKeys = Object.keys(divTotals);
  const dictOrder = {};
  if (typeof STAT_DICT !== "undefined") {
    STAT_DICT.forEach((d, idx) => {
      dictOrder[d.key] = idx;
    });
  }
  divKeys.sort((a, b) => (dictOrder[a] ?? 9999) - (dictOrder[b] ?? 9999) || a.localeCompare(b));

  const overviewHtml =
    divKeys.length > 0
      ? `<div class="growth-div-overview-grid">${divKeys
          .map((k) => {
            const meta = getGrowthStatMeta(k);
            const cleanLabel = meta.label.replace(/\s*%$/, "");
            return `
              <div class="growth-div-overview-item" data-search-text="${escapeGrowthHtml(cleanLabel)} ${escapeGrowthHtml(k)}">
                <span class="growth-div-ov-label">${escapeGrowthHtml(cleanLabel)}</span>
                <span class="growth-div-ov-val">${formatGrowthStatValue(k, divTotals[k])}</span>
              </div>
            `;
          })
          .join("")}</div>`
      : `<div style="font-size:12px;color:var(--text-sub);padding:6px 0;">尚無已啟用的金色神格，請於上方勾選啟用神格與副詞條。</div>`;

  return `
    <div class="control-bar" style="padding:10px 14px; margin-bottom:14px;">
      <div class="control-bar-top">
        <div class="control-group" style="flex-wrap:wrap;">
          <span class="growth-gold-only-badge">🏆 僅提供金色神格配置</span>
          <button type="button" class="card-info-icon" title="${escapeGrowthHtml(DIVINITY_DB.goldOnlyNote || "僅提供金色神格配置，藍／紫神格不開放配置。")}" onclick="showToast(this.title)">i</button>
          <button type="button" class="btn-primary" onclick="batchSetDivinitySlots('equip7')" style="font-size:12px;">⬆️ 全部啟用 (+7)</button>
          <button type="button" onclick="batchSetDivinitySlots('clear')" style="color:var(--accent-red);font-size:12px;">🔄 全部清空</button>
        </div>
        <div class="growth-inline-search">
          <input
            type="text"
            id="divinitySearchInput"
            class="growth-search-input"
            placeholder="🔍 搜尋神格名稱、靈光、詞綴或總覽屬性（如：割魂、聖裁、體型）"
            value="${escapeGrowthHtml(divinitySearchQuery)}"
            oninput="onDivinitySearchInput(this.value)"
          />
        </div>
      </div>
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>💎 神格詞綴統計與套裝激活（已配置 ${totalAffixes}/${maxAffixTotal} 條）</span>
          <button type="button" class="card-info-icon" title="每顆金色神格攜帶 2 條詞綴（最多 8 顆共 16 條）；達 3 件減傷 30%，達 6 件最終傷害 +15%，激活後同步至已啟用養成特效。" onclick="showToast(this.title)">i</button>
        </div>
        <button type="button" onclick="resetDivinityAffixes()" style="color:var(--accent-red);font-size:12px;">🔄 歸零詞綴</button>
      </div>
      <div class="growth-affix-grid">${affixCards}</div>
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <span>⚡ 8 顆金色神格配置（強化 +0~+7 主屬性 ／ 滿級靈光 ／ 3~7 條固定副詞條）</span>
        <button type="button" class="card-info-icon" title="每顆金色神格主屬性隨強化 +0~+7 成長；初始 3 條副詞條，+2/+4/+6/+7 各解鎖 1 條（共 7 條），皆為固定數值自動統計。" onclick="showToast(this.title)">i</button>
      </div>
      <div class="growth-div-slots-grid">${divCardsHtml}</div>
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>📊 神格屬性總覽（自動統計 · 唯讀，共 ${divKeys.length} 項）</span>
          <button type="button" class="card-info-icon" title="依上方 8 顆已啟用金色神格的主屬性、副詞條與常駐靈光自動加總統計，不需手動輸入。" onclick="showToast(this.title)">i</button>
        </div>
      </div>
      ${overviewHtml}
    </div>
  `;
}

function buildGrowthSummaryHtml(g, calc) {
  const keys = Object.keys(calc.combined);
  const togglesHtml = `
    <div class="growth-toggle-box">
      <label class="card-inline-toggle">
        <input type="checkbox" ${g.includePray ? "checked" : ""} onchange="toggleGrowthSubsystem('includePray', this.checked)" />
        計入公會祈福
      </label>
      <label class="card-inline-toggle">
        <input type="checkbox" ${g.includeAchievement ? "checked" : ""} onchange="toggleGrowthSubsystem('includeAchievement', this.checked)" />
        計入戰鬥成就
      </label>
      <label class="card-inline-toggle">
        <input type="checkbox" ${g.includeDivinity ? "checked" : ""} onchange="toggleGrowthSubsystem('includeDivinity', this.checked)" />
        計入神格
      </label>
      <label class="card-inline-toggle">
        <input type="checkbox" ${g.includePet !== false ? "checked" : ""} onchange="toggleGrowthSubsystem('includePet', this.checked)" />
        計入寵物與覺醒
      </label>
      <label class="card-inline-toggle">
        <input type="checkbox" ${g.includeFairy !== false ? "checked" : ""} onchange="toggleGrowthSubsystem('includeFairy', this.checked)" />
        計入精靈與布陣
      </label>
    </div>
  `;

  let statsHtml = `<div style="font-size:12px;color:var(--text-sub);padding:8px 0;">尚無養成屬性加成</div>`;
  if (keys.length > 0) {
    const dictOrder = {};
    if (typeof STAT_DICT !== "undefined") {
      STAT_DICT.forEach((d, idx) => {
        dictOrder[d.key] = idx;
      });
    }
    keys.sort((a, b) => (dictOrder[a] ?? 9999) - (dictOrder[b] ?? 9999) || a.localeCompare(b));
    statsHtml = keys
      .map((k) => {
        const meta = getGrowthStatMeta(k);
        const cleanLabel = meta.label.replace(/\s*%$/, "");
        return `
          <div class="stat-row">
            <span class="stat-label">${escapeGrowthHtml(cleanLabel)}</span>
            <span class="stat-value green">${formatGrowthStatValue(k, calc.combined[k])}</span>
          </div>
        `;
      })
      .join("");
  }

  let effectsHtml = "";
  if (calc.activeEffects.length > 0) {
    effectsHtml = `
      <div class="stat-section" style="margin-top:12px;">
        <div class="stat-section-title">✦ 已啟用養成特效 (${calc.activeEffects.length})</div>
        ${calc.activeEffects
          .map((ef) => {
            const isHybrid = !!ef.hasPassive && !!ef.hasTrigger;
            const cardCls = isHybrid ? "is-hybrid" : ef.hasPassive ? "is-passive" : "is-trigger";
            const pillsHtml = isHybrid
              ? `<div class="growth-active-pill-group"><span class="growth-active-pill is-passive">✓ 含常駐</span><span class="growth-active-pill">⚡ 實戰觸發</span></div>`
              : ef.hasPassive
                ? `<span class="growth-active-pill is-passive">✓ 常駐已計入</span>`
                : `<span class="growth-active-pill">⚡ 實戰觸發</span>`;
            let passiveNoteHtml = "";
            if (isHybrid && ef.passiveStats && typeof ef.passiveStats === "object") {
              const parts = Object.entries(ef.passiveStats)
                .filter(([, v]) => Number.isFinite(parseFloat(v)) && parseFloat(v) !== 0)
                .map(([k, v]) => {
                  const meta = getGrowthStatMeta(k);
                  const cleanLabel = meta.label.replace(/\s*%$/, "");
                  return `${cleanLabel} ${formatGrowthStatValue(k, v)}`;
                });
              if (parts.length > 0) {
                passiveNoteHtml = `<div class="growth-active-passive-note">已計入面板：${escapeGrowthHtml(parts.join("、"))}</div>`;
              }
            }
            return `
          <div class="growth-active-effect-card ${cardCls}">
            <div class="growth-active-effect-head">
              <strong>✦ ${escapeGrowthHtml(ef.name)}</strong>
              ${pillsHtml}
            </div>
            <div class="growth-active-effect-meta">${escapeGrowthHtml(ef.source || "")}${ef.tag ? ` · ${escapeGrowthHtml(ef.tag)}` : ""}</div>
            ${passiveNoteHtml}
            ${ef.text ? `<div class="growth-active-effect-desc">${escapeGrowthHtml(ef.text).replace(/\n/g, "<br>")}</div>` : ""}
          </div>
        `;
          })
          .join("")}
      </div>
    `;
  }

  return `${togglesHtml}<div class="stat-section"><div class="stat-section-title">生效屬性合計 (${keys.length} 項)</div>${statsHtml}</div>${effectsHtml}`;
}

function renderGrowthSummarySidebar() {
  const el = document.getElementById("growthSummaryContent");
  if (!el) return;
  ensureGrowthProfile();
  const g = playerProfile.growth;
  const calc = computeGrowthTotalsSilent();
  el.innerHTML = buildGrowthSummaryHtml(g, calc);
  const divPill = document.getElementById("growthDivTabPill");
  if (divPill) {
    const slots = (g.divinity && g.divinity.slots) || {};
    const divEqCnt = Object.values(slots).filter((s) => s && s.equipped).length;
    const divFlashCnt = Object.values(slots).filter((s) => s && s.equipped && s.enhance >= 7 && s.flashActive).length;
    divPill.innerText = `${divEqCnt}/8${divFlashCnt ? ` · ${divFlashCnt}靈光` : ""}`;
  }
}
