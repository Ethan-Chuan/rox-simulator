/**
 * 全站總控與初始化入口 (Main Controller)
 */

// 動態產生頂部四轉職業選單 (資料來源：database.js 的 JOB_DATABASE)
function renderJobOptions() {
  const select = document.getElementById("jobClass");
  if (!select || typeof JOB_DATABASE === "undefined") return;

  const grouped = {};
  JOB_DATABASE.forEach((job) => {
    if (!grouped[job.group]) grouped[job.group] = [];
    grouped[job.group].push(job);
  });

  select.innerHTML = Object.keys(grouped)
    .map((groupName) => {
      const optionsHtml = grouped[groupName].map((j) => `<option value="${j.id}">${j.name}</option>`).join("");
      return `<optgroup label="${groupName}">${optionsHtml}</optgroup>`;
    })
    .join("");
}

const GEAR_HUB_TABS = ["tabEquip", "tabEnchants", "tabDbEditor"];
let lastGearSubTab = "tabEquip";

// 導航分頁切換（支援 6 主分頁與「裝備附魔」3 子分頁無縫聯動）
function switchTab(tabId, btnEl) {
  let targetId = tabId;
  if (tabId === "tabGearHub") {
    targetId = lastGearSubTab || "tabEquip";
  }
  const isGearTab = GEAR_HUB_TABS.includes(targetId);
  if (isGearTab) {
    lastGearSubTab = targetId;
  }

  document.querySelectorAll(".tab-pane").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach((el) => el.classList.remove("active"));

  const targetPane = document.getElementById(targetId);
  if (targetPane) targetPane.classList.add("active");

  const topKey = isGearTab ? "tabGearHub" : targetId;
  if (btnEl && btnEl.classList.contains("tab-btn")) {
    btnEl.classList.add("active");
  } else {
    const b =
      document.querySelector(`.tab-btn[data-tab="${topKey}"]`) ||
      Array.from(document.querySelectorAll(".tab-btn")).find((btn) => btn.getAttribute("onclick")?.includes(topKey));
    if (b) b.classList.add("active");
  }

  const gearBar = document.getElementById("gearSubtabsBar");
  if (gearBar) {
    gearBar.style.display = isGearTab ? "flex" : "none";
    if (isGearTab) {
      gearBar.querySelectorAll(".growth-subtab-btn").forEach((sb) => {
        sb.classList.toggle("active", sb.dataset.gearTab === targetId);
      });
    }
  }

  if (targetId === "tabEquip" && typeof renderEquipUI === "function") {
    renderEquipUI();
  }
  if (targetId === "tabCards" && typeof renderCardsUI === "function") {
    renderCardsUI();
  }
  if (targetId === "tabGrowth" && typeof renderGrowthUI === "function") {
    renderGrowthUI();
  }
  if (targetId === "tabJobShadow" && typeof renderJobShadowUI === "function") {
    renderJobShadowUI();
  }
  if (targetId === "tabStats" && typeof renderStatsUI === "function") {
    renderStatsUI();
  }
  requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
}

// 依當前職業規範同步武器握持模式（附魔頁 & 裝備頁下拉選單雙向鎖定）
function syncJobWeaponGrip() {
  if (typeof getJobWeaponRule !== "function" || typeof JOB_DATABASE === "undefined") return;
  const jobId = document.getElementById("jobClass")?.value || playerProfile.jobClass || JOB_DATABASE[0].id;
  const jobInfo = JOB_DATABASE.find((j) => j.id === jobId) || JOB_DATABASE[0];
  const rule = getJobWeaponRule(jobInfo);
  const filterEnabled = !playerProfile.equip || playerProfile.equip.jobFilterEnabled !== false;

  const gripSel = document.getElementById("weaponGripMode");
  if (gripSel) {
    Array.from(gripSel.options).forEach((opt) => {
      opt.disabled = filterEnabled && rule ? !rule.allowedGrips.includes(opt.value) : false;
    });
  }

  if (filterEnabled && rule && !rule.allowedGrips.includes(playerProfile.weaponGrip)) {
    playerProfile.weaponGrip = rule.allowedGrips[0];
    if (playerProfile.equip) playerProfile.equip.handMode = rule.allowedGrips[0];
    if (gripSel) gripSel.value = rule.allowedGrips[0];
  }
}

// 頂部配裝名稱 / 等級 / 版本上限 / 職業變動時同步存檔與重算所有分頁
function onProfileHeaderChange() {
  saveProfile();
  syncJobWeaponGrip();
  if (typeof renderEnchantSlots === "function") renderEnchantSlots();
  if (typeof updateCalculations === "function") updateCalculations();
  if (typeof renderEquipUI === "function") renderEquipUI();
  if (typeof renderCardsUI === "function") renderCardsUI();
  if (typeof renderJobShadowUI === "function") renderJobShadowUI();
  if (typeof renderStatsUI === "function") renderStatsUI();
  saveProfile();
}

// 將存檔資料套用至全站介面，並觸發各模組渲染與計算
function applyProfileToUI() {
  // 1. 頂部共用資訊列
  renderJobOptions();
  document.getElementById("profileName").value = playerProfile.profileName || "預設配裝";
  document.getElementById("baseLv").value = playerProfile.baseLv || 170;

  const maxLvEl = document.getElementById("serverMaxLv");
  if (maxLvEl) {
    maxLvEl.value = playerProfile.serverMaxLv || 170;
  }

  const jobSelect = document.getElementById("jobClass");
  jobSelect.value = playerProfile.jobClass || JOB_DATABASE[0].id;
  if (!jobSelect.value) {
    jobSelect.value = JOB_DATABASE[0].id;
  }

  // 2. 載入自訂或預設資料庫
  if (playerProfile.customDb) {
    ACTIVE_DB = playerProfile.customDb;
    // 舊存檔回填武器官方特例（僅在未曾設定 grip 且基準值未自訂修改時回填）
    const defWeapon = DEFAULT_MASTER_DB.weapon || {};
    const curWeapon = ACTIVE_DB.weapon || {};
    Object.keys(defWeapon).forEach((cityKey) => {
      const defAffixes = (defWeapon[cityKey] && defWeapon[cityKey].affixes) || {};
      const curAffixes = curWeapon[cityKey] && curWeapon[cityKey].affixes;
      if (!curAffixes) return;
      Object.keys(defAffixes).forEach((affixKey) => {
        const defAffix = defAffixes[affixKey];
        const curAffix = curAffixes[affixKey];
        if (defAffix.grip && curAffix && curAffix.grip === undefined && curAffix.base === defAffix.base) {
          curAffix.grip = JSON.parse(JSON.stringify(defAffix.grip));
        }
      });
    });
  } else {
    ACTIVE_DB = JSON.parse(JSON.stringify(DEFAULT_MASTER_DB));
  }

  // 3. 附魔模組介面與計算
  document.getElementById("weaponGripMode").value = playerProfile.weaponGrip || "2H";
  syncJobWeaponGrip();
  document.getElementById("awakenModeSelect").value = playerProfile.awakenMode || "auto";
  document.getElementById("enchantAwakenManualSelect").value = playerProfile.awakenManualVal !== undefined ? playerProfile.awakenManualVal.toFixed(2) : "0.90";
  document.getElementById("enchantAwakenManualSelect").style.display = playerProfile.awakenMode === "manual" ? "inline-block" : "none";

  switchDbCategory("weapon", null);
  renderEnchantSlots();
  updateCalculations();

  // 4. 裝備鍛造庫、卡片系統、養成系統與六維素質頁（先算各養成來源，再算六維）
  if (typeof renderEquipUI === "function") {
    renderEquipUI();
  }
  if (typeof renderCardsUI === "function") {
    renderCardsUI();
  }
  if (typeof renderGrowthUI === "function") {
    renderGrowthUI();
  }
  if (typeof renderJobShadowUI === "function") {
    renderJobShadowUI();
  }
  if (typeof renderStatsUI === "function") {
    renderStatsUI();
  }
}

window.onload = function () {
  loadProfile();
};
