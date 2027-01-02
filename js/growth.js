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
  return {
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
      activeFlashes: [],
      stats: {},
      customOffsets: {},
    },
  };
}

function ensureGrowthProfile() {
  const def = createDefaultGrowthProfile();
  if (!playerProfile.growth || typeof playerProfile.growth !== "object" || Array.isArray(playerProfile.growth)) {
    playerProfile.growth = def;
    return;
  }
  const g = playerProfile.growth;
  const validSubTabs = ["pray", "achievement", "divinity"];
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

  // 3. 神格清理
  if (!g.divinity || typeof g.divinity !== "object" || Array.isArray(g.divinity)) {
    g.divinity = def.divinity;
  } else {
    const validFlashIds = new Set(
      typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.flashes) ? DIVINITY_DB.flashes.map((f) => f.id) : [],
    );
    const rawFlashes = Array.isArray(g.divinity.activeFlashes) ? g.divinity.activeFlashes : [];
    g.divinity.activeFlashes = [...new Set(rawFlashes.filter((id) => typeof id === "string" && validFlashIds.has(id)))];

    const allowedDivStatKeys = new Set(
      typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.statFields)
        ? DIVINITY_DB.statFields.map((sf) => sf.key)
        : [],
    );
    const cleanStats = {};
    if (g.divinity.stats && typeof g.divinity.stats === "object" && !Array.isArray(g.divinity.stats)) {
      Object.keys(g.divinity.stats).forEach((k) => {
        if (!allowedDivStatKeys.has(k)) return;
        const v = parseFloat(g.divinity.stats[k]);
        if (Number.isFinite(v) && v !== 0) cleanStats[k] = v;
      });
    }
    g.divinity.stats = cleanStats;

    const allowedCustomKeys = new Set(
      typeof STAT_DICT !== "undefined" && Array.isArray(STAT_DICT) ? STAT_DICT.map((d) => d.key) : [],
    );
    const cleanCustom = {};
    if (g.divinity.customOffsets && typeof g.divinity.customOffsets === "object" && !Array.isArray(g.divinity.customOffsets)) {
      Object.keys(g.divinity.customOffsets).forEach((k) => {
        if (!allowedCustomKeys.has(k)) return;
        const v = parseFloat(g.divinity.customOffsets[k]);
        if (Number.isFinite(v) && v !== 0) cleanCustom[k] = v;
      });
    }
    g.divinity.customOffsets = cleanCustom;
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

  // 3. 神格（面板屬性 + 自訂補正 + 靈光常駐與特效）
  Object.keys(g.divinity.stats || {}).forEach((k) => addStat(divTotals, k, g.divinity.stats[k]));
  Object.keys(g.divinity.customOffsets || {}).forEach((k) => addStat(divTotals, k, g.divinity.customOffsets[k]));

  if (typeof DIVINITY_DB !== "undefined" && Array.isArray(DIVINITY_DB.flashes)) {
    const activeSet = new Set(g.divinity.activeFlashes || []);
    DIVINITY_DB.flashes.forEach((f) => {
      if (!activeSet.has(f.id)) return;
      let hasPassive = false;
      if (f.passiveStats && typeof f.passiveStats === "object") {
        Object.keys(f.passiveStats).forEach((pk) => {
          const pv = parseFloat(f.passiveStats[pk]);
          if (Number.isFinite(pv) && pv !== 0) {
            addStat(divTotals, pk, pv);
            hasPassive = true;
          }
        });
      }
      activeEffects.push({
        id: f.id,
        name: f.name,
        source: "神格靈光",
        tag: f.tag,
        text: f.effect,
        hasPassive,
      });
    });
  }

  // 合併生效項目
  const combined = {};
  const mergeInto = (src) => {
    Object.keys(src).forEach((k) => addStat(combined, k, src[k]));
  };
  if (g.includePray) mergeInto(prayTotals);
  if (g.includeAchievement) mergeInto(achTotals);
  if (g.includeDivinity) mergeInto(divTotals);

  return {
    prayTotals,
    achTotals,
    divTotals,
    combined,
    activeEffects: g.includeDivinity ? activeEffects : [],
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
  const divFlashCnt = g.divinity.activeFlashes.length;
  const divStatCnt = Object.keys(g.divinity.stats).length + Object.keys(g.divinity.customOffsets).length;

  pane.innerHTML = `
    <div class="growth-subtabs-bar">
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "pray" ? "active" : ""}" onclick="switchGrowthSubTab('pray')">
        🙏 公會祈福 <span class="growth-tab-pill">${prayActiveCnt}/${prayTotalCnt}</span>
      </button>
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "achievement" ? "active" : ""}" onclick="switchGrowthSubTab('achievement')">
        🏅 戰鬥成就 <span class="growth-tab-pill">${achActiveCnt}/${achTotalCnt}</span>
      </button>
      <button type="button" class="growth-subtab-btn ${g.activeSubTab === "divinity" ? "active" : ""}" onclick="switchGrowthSubTab('divinity')">
        ⚡ 神格 <span id="growthDivTabPill" class="growth-tab-pill">${divFlashCnt} 靈光${divStatCnt ? ` · ${divStatCnt} 屬性` : ""}</span>
      </button>
    </div>

    <div class="growth-layout">
      <div class="growth-main-col">
        ${g.activeSubTab === "pray" ? renderGuildPrayPanel(g) : ""}
        ${g.activeSubTab === "achievement" ? renderBattleAchievementPanel(g) : ""}
        ${g.activeSubTab === "divinity" ? renderDivinityPanel(g) : ""}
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

function renderDivinityPanel(g) {
  if (typeof DIVINITY_DB === "undefined") return `<div class="placeholder-card">神格資料未載入</div>`;
  const activeSet = new Set(g.divinity.activeFlashes || []);

  const flashCards = DIVINITY_DB.flashes
    .map((f) => {
      const isOn = activeSet.has(f.id);
      const hasPassive = f.passiveStats && Object.keys(f.passiveStats).length > 0;
      return `
        <div class="growth-flash-card ${isOn ? "is-active" : ""}" onclick="toggleDivinityFlash('${escapeGrowthHtml(f.id)}')">
          <div class="growth-flash-head">
            <div class="growth-flash-title">
              <span class="growth-flash-check">${isOn ? "✓" : ""}</span>
              <strong>${escapeGrowthHtml(f.name)}</strong>
            </div>
            <div class="growth-flash-badges">
              <span class="growth-tag-pill">${escapeGrowthHtml(f.tag)}</span>
              ${hasPassive ? `<span class="growth-tag-pill is-passive">含常駐</span>` : ""}
            </div>
          </div>
          <div class="growth-flash-desc">${escapeGrowthHtml(f.effect)}</div>
          ${f.note ? `<div class="growth-flash-note">${escapeGrowthHtml(f.note)}</div>` : ""}
        </div>
      `;
    })
    .join("");

  const statInputs = DIVINITY_DB.statFields
    .map((sf) => {
      const val = g.divinity.stats[sf.key] || "";
      return `
        <div class="growth-div-stat-row">
          <label for="div_stat_${sf.key}">${escapeGrowthHtml(sf.label)}</label>
          <input
            id="div_stat_${sf.key}"
            type="number"
            step="any"
            placeholder="0"
            value="${escapeGrowthHtml(val)}"
            onchange="onDivinityStatInput('${sf.key}', this.value)"
          />
        </div>
      `;
    })
    .join("");

  const customKeyOptions = (typeof STAT_DICT !== "undefined" ? STAT_DICT : [])
    .map((d) => `<option value="${escapeGrowthHtml(d.key)}">${escapeGrowthHtml(d.label)}</option>`)
    .join("");

  const customList = Object.keys(g.divinity.customOffsets || {})
    .map((k) => {
      const meta = getGrowthStatMeta(k);
      const val = g.divinity.customOffsets[k];
      return `
        <div class="growth-custom-chip">
          <span>${escapeGrowthHtml(meta.label)} <strong>${formatGrowthStatValue(k, val)}</strong></span>
          <button type="button" data-stat-key="${escapeGrowthHtml(k)}" onclick="removeDivinityCustomStat(this.dataset.statKey)" title="移除">✕</button>
        </div>
      `;
    })
    .join("");

  return `
    <div class="growth-section-block">
      <div class="growth-section-head">
        <span>⚡ 神格靈光特效（點擊勾選已啟用靈光）</span>
        <button type="button" class="card-info-icon" title="勾選後會記錄至人物素質「實戰參考」並供後續王房 DPS 呼叫；割魂之鐮常駐所有種族增傷 +5% 會直接計入面板。" onclick="showToast(this.title)">i</button>
      </div>
      <div class="growth-flash-grid">${flashCards}</div>
    </div>

    <div class="growth-section-block" style="margin-top:16px;">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>📊 神格面板屬性（手動填入遊戲內神格總加成）</span>
          <button type="button" class="card-info-icon" title="直接填入角色在遊戲內神格介面顯示的總屬性加成，將自動匯總至人物面板。" onclick="showToast(this.title)">i</button>
        </div>
        <button type="button" onclick="clearDivinityStats()" style="color:var(--accent-red);font-size:12px;">🔄 清空面板屬性</button>
      </div>
      <div class="growth-div-stat-grid">${statInputs}</div>
      <div class="growth-custom-adder">
        <select id="divinityCustomStatKey">${customKeyOptions}</select>
        <input id="divinityCustomStatVal" type="number" step="any" placeholder="數值" />
        <button type="button" class="btn-primary" onclick="addDivinityCustomStat()">➕ 新增其他屬性</button>
      </div>
      ${customList ? `<div class="growth-custom-chips">${customList}</div>` : ""}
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
        <div class="stat-section-title">已啟用神格靈光 (${calc.activeEffects.length})</div>
        ${calc.activeEffects
          .map(
            (ef) => `
          <div class="eq-set-item ${ef.hasPassive ? "is-active" : ""}" style="margin-bottom:6px;">
            <div><strong>${escapeGrowthHtml(ef.name)}</strong> <small style="color:var(--text-sub);">[${escapeGrowthHtml(ef.tag)}]</small></div>
          </div>
        `,
          )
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
    const divFlashCnt = g.divinity.activeFlashes.length;
    const divStatCnt = Object.keys(g.divinity.stats).length + Object.keys(g.divinity.customOffsets).length;
    divPill.innerText = `${divFlashCnt} 靈光${divStatCnt ? ` · ${divStatCnt} 屬性` : ""}`;
  }
}
