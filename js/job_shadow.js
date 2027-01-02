/**
 * ROX 職業技能與影裝引擎與介面 (Phase 5)
 * 按當前所選職業懶載入 js/data/jobs/job_<lineId>.js，
 * 輸出 latestJobShadowTotals 與 latestJobShadowActiveEffects 並註冊至 STAT_MODULE_REGISTRY。
 */

window.ROX_JOB_DATA_CACHE = window.ROX_JOB_DATA_CACHE || {};
let latestJobShadowTotals = {};
let latestJobShadowActiveEffects = [];
let latestJobShadowInitialized = false;
const jobScriptLoadingPromises = {};
let jobShadowRenderSeq = 0;

let jobSkillSearchQuery = "";
let jobSkillTypeFilter = "all"; // "all" | "active" | "passive" | "learned"
let shadowSearchQuery = "";

function escapeJsHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getActiveJobLineId() {
  const jobId =
    (typeof playerProfile !== "undefined" && playerProfile.jobClass) ||
    (typeof JOB_DATABASE !== "undefined" && JOB_DATABASE[0] && JOB_DATABASE[0].id) ||
    "rune_knight_4th";
  if (typeof JOBS_INDEX_DB !== "undefined" && JOBS_INDEX_DB.jobIdToLine && JOBS_INDEX_DB.jobIdToLine[jobId]) {
    return JOBS_INDEX_DB.jobIdToLine[jobId];
  }
  return "1113";
}

function loadJobDataScript(lineId) {
  if (!lineId) return Promise.resolve(null);
  if (window.ROX_JOB_DATA_CACHE[lineId]) return Promise.resolve(window.ROX_JOB_DATA_CACHE[lineId]);
  if (jobScriptLoadingPromises[lineId]) return jobScriptLoadingPromises[lineId];

  jobScriptLoadingPromises[lineId] = new Promise((resolve) => {
    if (typeof document === "undefined" || !document.createElement || !document.head) {
      resolve(null);
      return;
    }
    const script = document.createElement("script");
    script.src = `js/data/jobs/job_${encodeURIComponent(lineId)}.js?v=1`;
    script.async = true;
    script.onload = () => {
      const data = window.ROX_JOB_DATA_CACHE[lineId] || null;
      if (!data) {
        delete jobScriptLoadingPromises[lineId];
        script.remove();
      }
      resolve(data);
    };
    script.onerror = () => {
      delete jobScriptLoadingPromises[lineId];
      script.remove();
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return jobScriptLoadingPromises[lineId];
}

function createDefaultJobShadowProfile() {
  return {
    activeSubTab: "skills", // "skills" | "shadow"
    includeShadowAttr: true,
    includePassiveManual: true,
    byLine: {},
  };
}

function ensureLineState(lineId, jobData) {
  ensureJobShadowProfile();
  const byLine = playerProfile.jobShadow.byLine;
  if (!byLine[lineId] || typeof byLine[lineId] !== "object" || Array.isArray(byLine[lineId])) {
    byLine[lineId] = {
      skillLevels: {},
      shadowWeaponId: "",
      shadowLevel: 7,
      shadowNodes: {},
      passiveOffsets: {},
    };
  }
  const st = byLine[lineId];
  if (!st.skillLevels || typeof st.skillLevels !== "object" || Array.isArray(st.skillLevels)) st.skillLevels = {};
  if (!st.shadowNodes || typeof st.shadowNodes !== "object" || Array.isArray(st.shadowNodes)) st.shadowNodes = {};
  if (!st.passiveOffsets || typeof st.passiveOffsets !== "object" || Array.isArray(st.passiveOffsets)) st.passiveOffsets = {};

  const maxShadowLv = (jobData && jobData.shadow && jobData.shadow.maxLevel) || 12;
  const rawSLv = parseInt(st.shadowLevel, 10);
  st.shadowLevel = Number.isFinite(rawSLv) ? Math.min(maxShadowLv, Math.max(0, rawSLv)) : 7;

  // 清理 passiveOffsets 白名單
  const allowedKeys = new Set(
    typeof STAT_DICT !== "undefined" && Array.isArray(STAT_DICT) ? STAT_DICT.map((d) => d.key) : [],
  );
  if (typeof EXTRA_STAT_LABEL_MAP !== "undefined") {
    Object.keys(EXTRA_STAT_LABEL_MAP).forEach((k) => allowedKeys.add(k));
  }
  const cleanOff = {};
  Object.keys(st.passiveOffsets).forEach((k) => {
    if (!allowedKeys.has(k)) return;
    const v = parseFloat(st.passiveOffsets[k]);
    if (Number.isFinite(v) && v !== 0) cleanOff[k] = v;
  });
  st.passiveOffsets = cleanOff;

  if (jobData && jobData.shadow && Array.isArray(jobData.shadow.weapons) && jobData.shadow.weapons.length > 0) {
    const validWep = jobData.shadow.weapons.find((w) => w.id === st.shadowWeaponId);
    if (!validWep) st.shadowWeaponId = jobData.shadow.weapons[0].id;
  }

  // 若有載入 jobData，清理 skillLevels 與 shadowNodes 範圍
  if (jobData && Array.isArray(jobData.tiers)) {
    const skillMaxMap = {};
    jobData.tiers.forEach((t) => {
      (t.skills || []).forEach((s) => {
        skillMaxMap[s.id] = s.maxLevel || 10;
      });
    });
    const cleanSkills = {};
    Object.keys(st.skillLevels).forEach((sid) => {
      if (skillMaxMap[sid] === undefined) return;
      const lv = parseInt(st.skillLevels[sid], 10);
      if (Number.isFinite(lv) && lv > 0) {
        cleanSkills[sid] = Math.min(skillMaxMap[sid], lv);
      }
    });
    st.skillLevels = cleanSkills;
  }

  // 清理 shadowNodes 白名單與等級範圍
  if (jobData && jobData.shadow && Array.isArray(jobData.shadow.weapons)) {
    const nodeMaxMap = {};
    jobData.shadow.weapons.forEach((w) => {
      (w.groups || []).forEach((grp) => {
        (grp.entries || []).forEach((en) => {
          nodeMaxMap[en.id] = en.maxLevel || 50;
        });
      });
    });
    const cleanNodes = {};
    Object.keys(st.shadowNodes).forEach((nid) => {
      if (nodeMaxMap[nid] === undefined) return;
      const lv = parseInt(st.shadowNodes[nid], 10);
      if (Number.isFinite(lv) && lv > 0) {
        cleanNodes[nid] = Math.min(nodeMaxMap[nid], lv);
      }
    });
    st.shadowNodes = cleanNodes;
  }

  return st;
}

function ensureJobShadowProfile() {
  const def = createDefaultJobShadowProfile();
  if (!playerProfile.jobShadow || typeof playerProfile.jobShadow !== "object" || Array.isArray(playerProfile.jobShadow)) {
    playerProfile.jobShadow = def;
    return;
  }
  const js = playerProfile.jobShadow;
  js.activeSubTab = js.activeSubTab === "shadow" ? "shadow" : "skills";
  js.includeShadowAttr = js.includeShadowAttr !== false;
  js.includePassiveManual = js.includePassiveManual !== false;
  if (!js.byLine || typeof js.byLine !== "object" || Array.isArray(js.byLine)) {
    js.byLine = {};
  } else if (typeof JOBS_INDEX_DB !== "undefined" && Array.isArray(JOBS_INDEX_DB.lines)) {
    const validLines = new Set(JOBS_INDEX_DB.lines.map((l) => String(l.lineId)));
    const cleanByLine = {};
    Object.keys(js.byLine).forEach((lid) => {
      if (validLines.has(lid) && js.byLine[lid] && typeof js.byLine[lid] === "object" && !Array.isArray(js.byLine[lid])) {
        cleanByLine[lid] = js.byLine[lid];
      }
    });
    js.byLine = cleanByLine;
  }
}

// 計算某個影裝節點在當前影裝等級下的上限等級
function getShadowEntryCap(entry, shadowLv) {
  const sLv = parseInt(shadowLv, 10) || 0;
  if (sLv < (entry.openLevel || 1)) return 0;
  let cap = entry.maxLevel || 50;
  const limits = Array.isArray(entry.limits) ? entry.limits : [];
  for (let i = 0; i < limits.length; i++) {
    const [nodeLvReq, reqShadowLv] = limits[i];
    if (sLv < reqShadowLv) {
      cap = Math.min(cap, nodeLvReq - 1);
      break;
    }
  }
  return Math.max(0, cap);
}

// 計算職業技能點數統計
function computeSkillPointsUsage(jobData, skillLevels) {
  const perTier = (jobData && jobData.skillPoints) || { novice: 0, "1": 50, "2": 50, "2a": 70, "3": 60, "4": 30 };
  const totalAvailable = Object.values(perTier).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);
  let totalSpent = 0;
  const byTier = {};
  (jobData.tiers || []).forEach((t) => {
    let spent = 0;
    (t.skills || []).forEach((s) => {
      const lv = parseInt(skillLevels[s.id], 10) || 0;
      if (lv <= 0) return;
      if (Array.isArray(s.pointCost) && s.pointCost.length > 0) {
        for (let i = 0; i < lv && i < s.pointCost.length; i++) {
          spent += parseInt(s.pointCost[i], 10) || 0;
        }
      } else {
        spent += t.tier === "novice" ? 0 : lv;
      }
    });
    byTier[t.tier] = spent;
    totalSpent += spent;
  });
  return { totalAvailable, totalSpent, remaining: totalAvailable - totalSpent, byTier };
}

// 核心計算：彙整影裝屬性盤（銘章/拓文）+ 影裝技能盤強化 + 手動被動補正
function computeJobShadowTotalsSilent() {
  ensureJobShadowProfile();
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  const totals = {};
  const activeEffects = [];
  const shadowSkillByTarget = {}; // jobSkillId -> [{ name, lv, desc, groupName }]

  const addStat = (key, val) => {
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num === 0) return;
    totals[key] = (totals[key] || 0) + num;
  };

  if (jobData) {
    const st = ensureLineState(lineId, jobData);
    const js = playerProfile.jobShadow;

    // 1. 影裝屬性盤 & 技能盤
    const wep = (jobData.shadow.weapons || []).find((w) => w.id === st.shadowWeaponId) || jobData.shadow.weapons[0];
    if (wep) {
      const sLv = st.shadowLevel;
      const propsDict = jobData.shadow.props || {};
      const skillsDict = jobData.shadow.skills || {};

      // 建立職業技能名稱對照
      const jobSkillNameMap = {};
      (jobData.tiers || []).forEach((t) => {
        (t.skills || []).forEach((s) => {
          jobSkillNameMap[s.id] = s.name;
        });
      });

      (wep.groups || []).forEach((grp) => {
        (grp.entries || []).forEach((en) => {
          const cap = getShadowEntryCap(en, sLv);
          const curLv = Math.min(cap, Math.max(0, parseInt(st.shadowNodes[en.id], 10) || 0));
          if (curLv <= 0) return;

          if (grp.kind === "attribute" && en.prop && propsDict[en.prop]) {
            if (js.includeShadowAttr) {
              const pObj = propsDict[en.prop];
              const rowVals = pObj.values[curLv] || [];
              (pObj.defs || []).forEach((def, idx) => {
                const v = parseFloat(rowVals[idx]);
                if (Number.isFinite(v) && v !== 0) addStat(def.key, v);
              });
            }
          } else if (grp.kind === "skill" && en.skill && skillsDict[en.skill]) {
            const skObj = skillsDict[en.skill];
            const lvInfo = (skObj.levels || []).find((x) => x.lv === curLv) || (skObj.levels && skObj.levels[curLv - 1]);
            const desc = lvInfo ? lvInfo.desc : "";
            const targetNames = (skObj.targets || []).map((tid) => jobSkillNameMap[tid]).filter(Boolean);
            activeEffects.push({
              id: `shadow_sk_${en.id}`,
              name: `${skObj.name} (Lv.${curLv})`,
              source: `影裝·${grp.name}${targetNames.length ? ` ➔ ${targetNames.join("/")}` : ""}`,
              tag: `Lv.${curLv}`,
              text: desc,
              hasPassive: false,
            });
            (skObj.targets || []).forEach((tid) => {
              if (!shadowSkillByTarget[tid]) shadowSkillByTarget[tid] = [];
              shadowSkillByTarget[tid].push({
                name: skObj.name,
                lv: curLv,
                desc,
                groupName: grp.name,
              });
            });
          }
        });
      });
    }

    // 2. 職業被動手動補正
    if (js.includePassiveManual) {
      Object.keys(st.passiveOffsets || {}).forEach((k) => addStat(k, st.passiveOffsets[k]));
    }
  }

  latestJobShadowTotals = totals;
  latestJobShadowActiveEffects = activeEffects;
  latestJobShadowInitialized = true;
  return { totals, activeEffects, shadowSkillByTarget };
}

// 註冊至 stats.js 統一模組匯總框架
if (typeof registerStatModule === "function") {
  registerStatModule({
    id: "jobShadow",
    label: "職業技能與影裝",
    toggleKey: "includeJobShadow",
    getStats() {
      if (!latestJobShadowInitialized) computeJobShadowTotalsSilent();
      return latestJobShadowTotals || {};
    },
    getEffects() {
      if (!latestJobShadowInitialized) computeJobShadowTotalsSilent();
      return latestJobShadowActiveEffects || [];
    },
  });
}

function notifyJobShadowChanged(skipFullRender) {
  saveProfile();
  computeJobShadowTotalsSilent();
  if (!skipFullRender) {
    renderJobShadowUI();
  }
  if (typeof updateStatsCalculations === "function") {
    updateStatsCalculations();
  }
}

// ===== 互動操作 =====
function switchJobShadowSubTab(subTab) {
  ensureJobShadowProfile();
  playerProfile.jobShadow.activeSubTab = subTab === "shadow" ? "shadow" : "skills";
  saveProfile();
  renderJobShadowUI();
  requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
}

function toggleJobShadowInclude(field, checked) {
  ensureJobShadowProfile();
  playerProfile.jobShadow[field] = !!checked;
  notifyJobShadowChanged(false);
}

function onJobSkillSearchInput(val) {
  jobSkillSearchQuery = String(val || "").trim().toLowerCase();
  applyJobSkillSearchFilter();
}

function setJobSkillTypeFilter(type) {
  jobSkillTypeFilter = type;
  renderJobShadowUI();
}

function applyJobSkillSearchFilter() {
  const q = jobSkillSearchQuery;
  document.querySelectorAll("#tabJobShadow .js-skill-card").forEach((el) => {
    const text = (el.dataset.searchText || "").toLowerCase();
    el.style.display = !q || text.includes(q) ? "" : "none";
  });
}

function stepJobSkillLevel(skillId, delta) {
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  if (!jobData) return;
  const st = ensureLineState(lineId, jobData);
  let maxLv = 10;
  for (const t of jobData.tiers || []) {
    const sk = (t.skills || []).find((s) => s.id === skillId);
    if (sk) {
      maxLv = sk.maxLevel || 10;
      break;
    }
  }
  const cur = parseInt(st.skillLevels[skillId], 10) || 0;
  const next = Math.min(maxLv, Math.max(0, cur + delta));
  if (next <= 0) delete st.skillLevels[skillId];
  else st.skillLevels[skillId] = next;
  notifyJobShadowChanged(false);
}

function setJobSkillLevel(skillId, targetLv) {
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  if (!jobData) return;
  const st = ensureLineState(lineId, jobData);
  let maxLv = 10;
  for (const t of jobData.tiers || []) {
    const sk = (t.skills || []).find((s) => s.id === skillId);
    if (sk) {
      maxLv = sk.maxLevel || 10;
      break;
    }
  }
  const next = Math.min(maxLv, Math.max(0, parseInt(targetLv, 10) || 0));
  if (next <= 0) delete st.skillLevels[skillId];
  else st.skillLevels[skillId] = next;
  notifyJobShadowChanged(false);
}

function resetJobSkills() {
  if (!confirm("確定要重置目前職業的所有技能配點嗎？")) return;
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  const st = ensureLineState(lineId, jobData);
  st.skillLevels = {};
  notifyJobShadowChanged(false);
  showToast("🔄 已重置目前職業技能配點");
}

function addJobPassiveOffset() {
  const keySel = document.getElementById("jobPassiveOffsetKey");
  const valInp = document.getElementById("jobPassiveOffsetVal");
  if (!keySel || !valInp) return;
  const key = keySel.value;
  const val = parseFloat(valInp.value);
  if (!key || !Number.isFinite(val) || val === 0) {
    showToast("⚠️ 請選擇屬性並輸入非 0 數值");
    return;
  }
  const lineId = getActiveJobLineId();
  const st = ensureLineState(lineId, window.ROX_JOB_DATA_CACHE[lineId]);
  st.passiveOffsets[key] = (st.passiveOffsets[key] || 0) + val;
  valInp.value = "";
  notifyJobShadowChanged(false);
}

function removeJobPassiveOffset(key) {
  const lineId = getActiveJobLineId();
  const st = ensureLineState(lineId, window.ROX_JOB_DATA_CACHE[lineId]);
  delete st.passiveOffsets[key];
  notifyJobShadowChanged(false);
}

// --- 影裝操作 ---
function onShadowWeaponChange(wepId) {
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  const st = ensureLineState(lineId, jobData);
  st.shadowWeaponId = wepId;
  notifyJobShadowChanged(false);
}

function onShadowLevelChange(rawLv) {
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  const st = ensureLineState(lineId, jobData);
  const maxLv = (jobData && jobData.shadow && jobData.shadow.maxLevel) || 12;
  st.shadowLevel = Math.min(maxLv, Math.max(0, parseInt(rawLv, 10) || 0));
  notifyJobShadowChanged(false);
}

function setShadowNodeLevel(entryId, cap, rawVal) {
  const lineId = getActiveJobLineId();
  const st = ensureLineState(lineId, window.ROX_JOB_DATA_CACHE[lineId]);
  const next = Math.min(cap, Math.max(0, parseInt(rawVal, 10) || 0));
  if (next <= 0) delete st.shadowNodes[entryId];
  else st.shadowNodes[entryId] = next;
  notifyJobShadowChanged(false);
}

function stepShadowNodeLevel(entryId, cap, delta) {
  const lineId = getActiveJobLineId();
  const st = ensureLineState(lineId, window.ROX_JOB_DATA_CACHE[lineId]);
  const cur = Math.min(cap, Math.max(0, parseInt(st.shadowNodes[entryId], 10) || 0));
  setShadowNodeLevel(entryId, cap, cur + delta);
}

function batchSetShadowAttrNodes(mode) {
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  if (!jobData) return;
  const st = ensureLineState(lineId, jobData);
  const wep = (jobData.shadow.weapons || []).find((w) => w.id === st.shadowWeaponId) || jobData.shadow.weapons[0];
  if (!wep) return;
  (wep.groups || []).forEach((grp) => {
    if (grp.kind !== "attribute") return;
    (grp.entries || []).forEach((en) => {
      if (mode === "max") {
        const cap = getShadowEntryCap(en, st.shadowLevel);
        if (cap > 0) st.shadowNodes[en.id] = cap;
      } else {
        delete st.shadowNodes[en.id];
      }
    });
  });
  notifyJobShadowChanged(false);
  showToast(mode === "max" ? "✅ 已將銘章與拓文屬性設為當前影裝等級上限" : "🔄 已歸零銘章與拓文屬性");
}

function resetAllShadowNodes() {
  if (!confirm("確定要歸零此職業所有影裝節點（含屬性與技能強化）嗎？")) return;
  const lineId = getActiveJobLineId();
  const st = ensureLineState(lineId, window.ROX_JOB_DATA_CACHE[lineId]);
  st.shadowNodes = {};
  notifyJobShadowChanged(false);
  showToast("🔄 已重置影裝節點");
}

function onShadowSearchInput(val) {
  shadowSearchQuery = String(val || "").trim().toLowerCase();
  applyShadowSearchFilter();
}

function applyShadowSearchFilter() {
  const q = shadowSearchQuery;
  document.querySelectorAll("#tabJobShadow .js-shadow-node-card").forEach((el) => {
    const text = (el.dataset.searchText || "").toLowerCase();
    el.style.display = !q || text.includes(q) ? "" : "none";
  });
}

// ===== 渲染函式 =====
function renderJobShadowUI() {
  const pane = document.getElementById("tabJobShadow");
  ensureJobShadowProfile();
  const lineId = getActiveJobLineId();
  const jobData = window.ROX_JOB_DATA_CACHE[lineId];
  const reqSeq = ++jobShadowRenderSeq;

  if (!jobData) {
    // 立即清空舊職業殘留的影裝屬性與特效，避免切換至未快取職業時汙染人物面板
    computeJobShadowTotalsSilent();
    if (pane) {
      pane.innerHTML = `<div class="placeholder-card">⏳ 正在載入當前職業技能與影裝資料庫...</div>`;
    }
    loadJobDataScript(lineId).then((loaded) => {
      if (reqSeq !== jobShadowRenderSeq || getActiveJobLineId() !== lineId) return;
      if (loaded) {
        computeJobShadowTotalsSilent();
        if (document.getElementById("tabJobShadow")) renderJobShadowUI();
        if (typeof updateStatsCalculations === "function") updateStatsCalculations();
      } else if (pane) {
        pane.innerHTML = `<div class="placeholder-card">❌ 無法載入職業資料（lineId: ${escapeJsHtml(lineId)}）</div>`;
      }
    });
    return;
  }

  const calc = computeJobShadowTotalsSilent();
  if (!pane) return;

  const js = playerProfile.jobShadow;
  const st = ensureLineState(lineId, jobData);
  const pts = computeSkillPointsUsage(jobData, st.skillLevels);

  const wep = (jobData.shadow.weapons || []).find((w) => w.id === st.shadowWeaponId) || jobData.shadow.weapons[0];
  let activeAttrNodes = 0;
  let activeSkillNodes = 0;
  if (wep) {
    (wep.groups || []).forEach((grp) => {
      (grp.entries || []).forEach((en) => {
        const cap = getShadowEntryCap(en, st.shadowLevel);
        const lv = Math.min(cap, Math.max(0, parseInt(st.shadowNodes[en.id], 10) || 0));
        if (lv > 0) {
          if (grp.kind === "attribute") activeAttrNodes++;
          else activeSkillNodes++;
        }
      });
    });
  }

  pane.innerHTML = `
    <div class="growth-subtabs-bar">
      <button type="button" class="growth-subtab-btn ${js.activeSubTab === "skills" ? "active" : ""}" onclick="switchJobShadowSubTab('skills')">
        📖 職業技能（${escapeJsHtml(jobData.name)}） <span class="growth-tab-pill">${pts.totalSpent}/${pts.totalAvailable} 點</span>
      </button>
      <button type="button" class="growth-subtab-btn ${js.activeSubTab === "shadow" ? "active" : ""}" onclick="switchJobShadowSubTab('shadow')">
        🌑 影裝養成（Lv.${st.shadowLevel}） <span class="growth-tab-pill">${activeAttrNodes} 屬性 · ${activeSkillNodes} 技能</span>
      </button>
    </div>

    <div class="growth-layout">
      <div class="growth-main-col">
        ${js.activeSubTab === "skills" ? renderJobSkillsPanel(jobData, st, pts, calc.shadowSkillByTarget) : ""}
        ${js.activeSubTab === "shadow" ? renderShadowEquipPanel(jobData, st, wep) : ""}
      </div>
      <aside class="sidebar-panel">
        <div class="sidebar-title">
          <span>⚔️ 職業與影裝總匯總</span>
          <button type="button" class="card-info-icon" title="影裝銘章／拓文屬性與職業被動手動補正會自動計入「人物基礎素質」；影裝技能強化會同步顯示於實戰特效與對應技能卡。" onclick="showToast(this.title)">i</button>
        </div>
        <div id="jobShadowSummaryContent">${buildJobShadowSummaryHtml(js, jobData, st, calc)}</div>
      </aside>
    </div>
  `;

  if (js.activeSubTab === "skills") applyJobSkillSearchFilter();
  if (js.activeSubTab === "shadow") applyShadowSearchFilter();
}

function renderJobSkillsPanel(jobData, st, pts, shadowSkillByTarget) {
  const filterChips = [
    { id: "all", label: "全部技能" },
    { id: "active", label: "主動技能" },
    { id: "passive", label: "被動技能" },
    { id: "learned", label: "已配點" },
  ]
    .map(
      (c) =>
        `<button type="button" class="card-filter-chip ${jobSkillTypeFilter === c.id ? "active" : ""}" onclick="setJobSkillTypeFilter('${c.id}')">${c.label}</button>`,
    )
    .join("");

  const tiersHtml = (jobData.tiers || [])
    .map((tier) => {
      const filteredSkills = (tier.skills || []).filter((sk) => {
        const curLv = parseInt(st.skillLevels[sk.id], 10) || 0;
        if (jobSkillTypeFilter === "active" && sk.type !== "active") return false;
        if (jobSkillTypeFilter === "passive" && sk.type !== "passive") return false;
        if (jobSkillTypeFilter === "learned" && curLv <= 0) return false;
        return true;
      });
      if (filteredSkills.length === 0) return "";

      const cardsHtml = filteredSkills
        .map((sk) => {
          const curLv = parseInt(st.skillLevels[sk.id], 10) || 0;
          const displayLv = curLv > 0 ? curLv : 1;
          const lvObj = (sk.levels || []).find((x) => x.lv === displayLv) || (sk.levels && sk.levels[0]) || { desc: "" };
          const shadowMods = shadowSkillByTarget[sk.id] || [];

          const metaBadges = [];
          if (lvObj.sp > 0) metaBadges.push(`SP ${lvObj.sp}`);
          if (lvObj.fCd > 0) metaBadges.push(`固冷 ${(lvObj.fCd / 1000).toFixed(1)}s`);
          if (lvObj.vCd > 0) metaBadges.push(`變冷 ${(lvObj.vCd / 1000).toFixed(1)}s`);
          if (lvObj.fCt > 0) metaBadges.push(`固詠 ${(lvObj.fCt / 1000).toFixed(1)}s`);
          if (lvObj.vCt > 0) metaBadges.push(`變詠 ${(lvObj.vCt / 1000).toFixed(1)}s`);

          const shadowBoostHtml =
            shadowMods.length > 0
              ? `<div class="js-shadow-link-list">${shadowMods
                  .map(
                    (sm) => `
                  <div class="js-shadow-link-box">
                    <strong>✨ 影裝強化（${escapeJsHtml(sm.groupName)} · ${escapeJsHtml(sm.name)} Lv.${sm.lv}）</strong>
                    <div>${escapeJsHtml(sm.desc)}</div>
                  </div>
                `,
                  )
                  .join("")}</div>`
              : "";

          const searchText = `${sk.name} ${tier.jobName} ${lvObj.desc} ${shadowMods.map((x) => x.name).join(" ")}`;

          return `
            <div class="js-skill-card ${curLv > 0 ? "is-learned" : ""}" data-search-text="${escapeJsHtml(searchText)}">
              <div class="js-skill-head">
                <div class="js-skill-title-wrap">
                  <strong>${escapeJsHtml(sk.name)}</strong>
                  <span class="growth-tag-pill ${sk.type === "passive" ? "is-passive" : ""}">${sk.type === "passive" ? "被動" : "主動"}</span>
                </div>
                <div class="js-skill-stepper">
                  <button type="button" class="growth-step-btn" onclick="stepJobSkillLevel('${escapeJsHtml(sk.id)}', -1)" ${curLv <= 0 ? "disabled" : ""}>-</button>
                  <span class="js-skill-lv-text">${curLv}/${sk.maxLevel}</span>
                  <button type="button" class="growth-step-btn" onclick="stepJobSkillLevel('${escapeJsHtml(sk.id)}', 1)" ${curLv >= sk.maxLevel ? "disabled" : ""}>+</button>
                  <button type="button" class="growth-step-btn is-max" onclick="setJobSkillLevel('${escapeJsHtml(sk.id)}', ${sk.maxLevel})" ${curLv >= sk.maxLevel ? "disabled" : ""}>滿</button>
                </div>
              </div>
              ${metaBadges.length ? `<div class="js-skill-meta">${metaBadges.join(" ｜ ")}</div>` : ""}
              <div class="js-skill-desc">${curLv === 0 ? `<span class="js-preview-tag">[Lv.1 預覽] </span>` : ""}${escapeJsHtml(lvObj.desc).replace(/\n/g, "<br>")}</div>
              ${shadowBoostHtml}
            </div>
          `;
        })
        .join("");

      const tierSpent = (pts.byTier && pts.byTier[tier.tier]) || 0;
      return `
        <div class="growth-section-block">
          <div class="growth-section-head">
            <span>${escapeJsHtml(tier.label)} · ${escapeJsHtml(tier.jobName)}</span>
            <span class="growth-tab-pill">已配 ${tierSpent} 點</span>
          </div>
          <div class="js-skill-grid">${cardsHtml}</div>
        </div>
      `;
    })
    .join("");

  const customKeyOptions = (typeof STAT_DICT !== "undefined" ? STAT_DICT : [])
    .map((d) => `<option value="${escapeJsHtml(d.key)}">${escapeJsHtml(d.label)}</option>`)
    .join("");
  const offsetChips = Object.keys(st.passiveOffsets || {})
    .map((k) => {
      const meta = typeof getGrowthStatMeta === "function" ? getGrowthStatMeta(k) : { label: k, isPct: false };
      const valStr = typeof formatGrowthStatValue === "function" ? formatGrowthStatValue(k, st.passiveOffsets[k]) : `+${st.passiveOffsets[k]}`;
      return `
        <div class="growth-custom-chip">
          <span>${escapeJsHtml(meta.label)} <strong>${valStr}</strong></span>
          <button type="button" data-stat-key="${escapeJsHtml(k)}" onclick="removeJobPassiveOffset(this.dataset.statKey)" title="移除">✕</button>
        </div>
      `;
    })
    .join("");

  return `
    <div class="control-bar" style="padding:10px 14px; margin-bottom:14px;">
      <div class="control-bar-top">
        <div class="control-group" style="flex-wrap:wrap;">
          <strong>📖 ${escapeJsHtml(jobData.name)}</strong>
          <span class="growth-awk-badge ${pts.remaining < 0 ? "" : "is-on"}" style="${pts.remaining < 0 ? "color:var(--accent-red);border-color:var(--accent-red);" : ""}">剩餘點數 ${pts.remaining} / ${pts.totalAvailable}</span>
          <button type="button" class="card-info-icon" title="頂部切換職業時會自動切換對應技能樹並保留各職業獨立配點。適用武器：${escapeJsHtml(jobData.weaponsText)}" onclick="showToast(this.title)">i</button>
          <button type="button" onclick="resetJobSkills()" style="color:var(--accent-red);font-size:12px;">🔄 重置配點</button>
        </div>
        <div class="growth-inline-search">
          <input
            type="text"
            class="growth-search-input"
            placeholder="🔍 搜尋技能名稱或效果關鍵字"
            value="${escapeJsHtml(jobSkillSearchQuery)}"
            oninput="onJobSkillSearchInput(this.value)"
          />
        </div>
      </div>
      <div class="card-chip-group" style="margin-top:8px;">${filterChips}</div>
    </div>

    ${tiersHtml || `<div class="placeholder-card">沒有符合篩選條件的技能</div>`}

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>⚙️ 職業被動與常駐 Buff 面板補正</span>
          <button type="button" class="card-info-icon" title="部分職業被動含武器／姿態條件觸發，可在此手動填入想計入面板的被動數值。" onclick="showToast(this.title)">i</button>
        </div>
      </div>
      <div class="growth-custom-adder">
        <select id="jobPassiveOffsetKey">${customKeyOptions}</select>
        <input id="jobPassiveOffsetVal" type="number" step="any" placeholder="數值" />
        <button type="button" class="btn-primary" onclick="addJobPassiveOffset()">➕ 新增補正</button>
      </div>
      ${offsetChips ? `<div class="growth-custom-chips">${offsetChips}</div>` : ""}
    </div>
  `;
}

function renderShadowEquipPanel(jobData, st, wep) {
  if (!wep) return `<div class="placeholder-card">此職業暫無影裝資料</div>`;
  const maxLv = jobData.shadow.maxLevel || 12;
  const sLv = st.shadowLevel;
  const propsDict = jobData.shadow.props || {};
  const skillsDict = jobData.shadow.skills || {};

  const jobSkillNameMap = {};
  (jobData.tiers || []).forEach((t) => {
    (t.skills || []).forEach((s) => {
      jobSkillNameMap[s.id] = s.name;
    });
  });

  const wepOpts = (jobData.shadow.weapons || [])
    .map((w) => {
      const displayName = sLv >= (w.artifactLevel || 7) && w.artifactName ? `${w.artifactName}（${w.name}）` : w.name;
      return `<option value="${escapeJsHtml(w.id)}" ${w.id === wep.id ? "selected" : ""}>${escapeJsHtml(displayName)} — ${escapeJsHtml(w.weaponText)}</option>`;
    })
    .join("");

  const lvOpts = Array.from({ length: maxLv + 1 }, (_, lv) => {
    const tag = lv >= (wep.artifactLevel || 7) ? " ★神器" : "";
    return `<option value="${lv}" ${sLv === lv ? "selected" : ""}>影裝 Lv.${lv}${tag}</option>`;
  }).join("");

  const groupsHtml = (wep.groups || [])
    .map((grp) => {
      const isAttr = grp.kind === "attribute";
      const cardsHtml = (grp.entries || [])
        .map((en) => {
          const cap = getShadowEntryCap(en, sLv);
          const curLv = Math.min(cap, Math.max(0, parseInt(st.shadowNodes[en.id], 10) || 0));
          const locked = cap <= 0;

          if (isAttr) {
            const pObj = en.prop ? propsDict[en.prop] : null;
            if (!pObj) return "";
            const rowVals = pObj.values[curLv] || [];
            const maxRowVals = pObj.values[cap] || [];
            const curText = (pObj.defs || [])
              .map((d, i) => `${d.name} +${rowVals[i] || 0}${d.isPct ? "%" : ""}`)
              .join(" / ");
            const maxText = (pObj.defs || [])
              .map((d, i) => `+${maxRowVals[i] || 0}${d.isPct ? "%" : ""}`)
              .join(" / ");
            const searchText = `${grp.name} ${pObj.name} ${(pObj.defs || []).map((d) => d.name).join(" ")}`;

            return `
              <div class="js-shadow-node-card ${curLv > 0 ? "is-active" : ""} ${locked ? "is-locked" : ""}" data-search-text="${escapeJsHtml(searchText)}">
                <div class="growth-pray-head">
                  <span class="growth-pray-name">${escapeJsHtml(pObj.name)}</span>
                  <span class="growth-pray-val ${curLv > 0 ? "is-on" : ""}">${locked ? `需影裝 Lv.${en.openLevel}` : curLv > 0 ? escapeJsHtml(curText) : "+0"}</span>
                </div>
                <div class="growth-pray-controls">
                  <button type="button" class="growth-step-btn" onclick="stepShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, -5)" ${locked || curLv <= 0 ? "disabled" : ""}>-5</button>
                  <button type="button" class="growth-step-btn" onclick="stepShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, -1)" ${locked || curLv <= 0 ? "disabled" : ""}>-1</button>
                  <input type="number" class="growth-lv-input" min="0" max="${cap}" value="${curLv}" ${locked ? "disabled" : ""} onchange="setShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, this.value)" />
                  <button type="button" class="growth-step-btn" onclick="stepShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, 1)" ${locked || curLv >= cap ? "disabled" : ""}>+1</button>
                  <button type="button" class="growth-step-btn" onclick="stepShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, 5)" ${locked || curLv >= cap ? "disabled" : ""}>+5</button>
                  <button type="button" class="growth-step-btn is-max" onclick="setShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, ${cap})" ${locked || curLv >= cap ? "disabled" : ""}>滿</button>
                </div>
                <div class="growth-pray-foot">Lv.${curLv} / ${cap}${!locked ? `（目前上限 ${escapeJsHtml(maxText)}）` : ""}</div>
              </div>
            `;
          } else {
            const skObj = en.skill ? skillsDict[en.skill] : null;
            if (!skObj) return "";
            const targetNames = (skObj.targets || []).map((tid) => jobSkillNameMap[tid]).filter(Boolean);
            const displayLv = curLv > 0 ? curLv : 1;
            const lvInfo = (skObj.levels || []).find((x) => x.lv === displayLv) || (skObj.levels && skObj.levels[0]) || { desc: "" };
            const searchText = `${grp.name} ${skObj.name} ${targetNames.join(" ")} ${lvInfo.desc}`;

            return `
              <div class="js-shadow-node-card ${curLv > 0 ? "is-active-gold" : ""} ${locked ? "is-locked" : ""}" data-search-text="${escapeJsHtml(searchText)}">
                <div class="js-skill-head">
                  <div class="js-skill-title-wrap">
                    <strong>${escapeJsHtml(skObj.name)}</strong>
                    ${targetNames.length ? `<span class="growth-tag-pill">強化：${escapeJsHtml(targetNames.join("/"))}</span>` : ""}
                  </div>
                  <div class="js-skill-stepper">
                    <button type="button" class="growth-step-btn" onclick="stepShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, -1)" ${locked || curLv <= 0 ? "disabled" : ""}>-</button>
                    <span class="js-skill-lv-text">${curLv}/${cap}</span>
                    <button type="button" class="growth-step-btn" onclick="stepShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, 1)" ${locked || curLv >= cap ? "disabled" : ""}>+</button>
                    <button type="button" class="growth-step-btn is-max" onclick="setShadowNodeLevel('${escapeJsHtml(en.id)}', ${cap}, ${cap})" ${locked || curLv >= cap ? "disabled" : ""}>滿</button>
                  </div>
                </div>
                <div class="js-skill-desc">${locked ? `<span style="color:var(--accent-red);">需影裝 Lv.${en.openLevel} 解鎖</span>` : `${curLv === 0 ? `<span class="js-preview-tag">[Lv.1 預覽] </span>` : ""}${escapeJsHtml(lvInfo.desc)}`}</div>
              </div>
            `;
          }
        })
        .join("");

      return `
        <div class="growth-section-block">
          <div class="growth-section-head">
            <span>${isAttr ? "📊" : "✨"} ${escapeJsHtml(grp.name)}（${isAttr ? "屬性盤 · 計入面板" : "技能強化盤 · 聯動職業技能"}）</span>
          </div>
          <div class="${isAttr ? "growth-pray-grid" : "js-skill-grid"}">${cardsHtml}</div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="control-bar" style="padding:10px 14px; margin-bottom:14px;">
      <div class="control-bar-top">
        <div class="control-group" style="flex-wrap:wrap;">
          <strong>🌑 影裝武器：</strong>
          <select onchange="onShadowWeaponChange(this.value)">${wepOpts}</select>
          <select onchange="onShadowLevelChange(this.value)">${lvOpts}</select>
          <button type="button" class="card-info-icon" title="影裝等級決定各銘章／拓文／技能節點的解鎖條件與上限等級（Lv.7 起進階為神器）。" onclick="showToast(this.title)">i</button>
        </div>
        <div class="btn-group">
          <button type="button" class="btn-primary" onclick="batchSetShadowAttrNodes('max')">⬆️ 屬性盤設滿</button>
          <button type="button" onclick="resetAllShadowNodes()" style="color:var(--accent-red);">🔄 重置影裝</button>
        </div>
      </div>
      <div style="margin-top:8px;">
        <input
          type="text"
          class="growth-search-input"
          placeholder="🔍 搜尋影裝屬性或技能強化（如：穿透、體型、狂擊）"
          value="${escapeJsHtml(shadowSearchQuery)}"
          oninput="onShadowSearchInput(this.value)"
        />
      </div>
    </div>
    ${groupsHtml}
  `;
}

function buildJobShadowSummaryHtml(js, jobData, st, calc) {
  const keys = Object.keys(calc.totals);
  const togglesHtml = `
    <div class="growth-toggle-box">
      <label class="card-inline-toggle">
        <input type="checkbox" ${js.includeShadowAttr ? "checked" : ""} onchange="toggleJobShadowInclude('includeShadowAttr', this.checked)" />
        計入影裝屬性（銘章／拓文）
      </label>
      <label class="card-inline-toggle">
        <input type="checkbox" ${js.includePassiveManual ? "checked" : ""} onchange="toggleJobShadowInclude('includePassiveManual', this.checked)" />
        計入職業被動手動補正
      </label>
    </div>
  `;

  let statsHtml = `<div style="font-size:12px;color:var(--text-sub);padding:8px 0;">尚無影裝／職業面板加成</div>`;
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
        const meta = typeof getGrowthStatMeta === "function" ? getGrowthStatMeta(k) : { label: k, isPct: false };
        const cleanLabel = meta.label.replace(/\s*%$/, "");
        const valStr = typeof formatGrowthStatValue === "function" ? formatGrowthStatValue(k, calc.totals[k]) : `+${calc.totals[k]}`;
        return `
          <div class="stat-row">
            <span class="stat-label">${escapeJsHtml(cleanLabel)}</span>
            <span class="stat-value green">${valStr}</span>
          </div>
        `;
      })
      .join("");
  }

  let effectsHtml = "";
  if (calc.activeEffects.length > 0) {
    effectsHtml = `
      <div class="stat-section" style="margin-top:12px;">
        <div class="stat-section-title">✦ 已激活影裝技能強化 (${calc.activeEffects.length})</div>
        ${calc.activeEffects
          .map(
            (ef) => `
          <div class="growth-active-effect-card is-trigger">
            <div class="growth-active-effect-head">
              <strong>✦ ${escapeJsHtml(ef.name)}</strong>
              <span class="growth-active-pill">⚡ 已激活</span>
            </div>
            <div class="growth-active-effect-meta">${escapeJsHtml(ef.source)}</div>
            ${ef.text ? `<div class="growth-active-effect-desc">${escapeJsHtml(ef.text)}</div>` : ""}
          </div>
        `,
          )
          .join("")}
      </div>
    `;
  }

  return `${togglesHtml}<div class="stat-section"><div class="stat-section-title">生效屬性合計 (${keys.length} 項)</div>${statsHtml}</div>${effectsHtml}`;
}
