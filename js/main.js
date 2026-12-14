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
      const optionsHtml = grouped[groupName]
        .map((j) => `<option value="${j.id}">${j.name}</option>`)
        .join("");
      return `<optgroup label="${groupName}">${optionsHtml}</optgroup>`;
    })
    .join("");
}

// 導航分頁切換
function switchTab(tabId, btnEl) {
  document
    .querySelectorAll(".tab-pane")
    .forEach((el) => el.classList.remove("active"));
  document
    .querySelectorAll(".tab-btn")
    .forEach((el) => el.classList.remove("active"));

  const targetPane = document.getElementById(tabId);
  if (targetPane) targetPane.classList.add("active");

  if (btnEl) {
    btnEl.classList.add("active");
  } else {
    const b = Array.from(document.querySelectorAll(".tab-btn")).find((btn) =>
      btn.getAttribute("onclick")?.includes(tabId),
    );
    if (b) b.classList.add("active");
  }
}

// 頂部配裝名稱 / 等級 / 版本上限 / 職業變動時同步存檔與重算素質
function onProfileHeaderChange() {
  saveProfile();
  if (typeof renderStatsUI === "function") {
    renderStatsUI();
  }
}

// 將存檔資料套用至全站介面，並觸發各模組渲染與計算
function applyProfileToUI() {
  // 1. 頂部共用資訊列
  renderJobOptions();
  document.getElementById("profileName").value =
    playerProfile.profileName || "預設配裝";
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
  } else {
    ACTIVE_DB = JSON.parse(JSON.stringify(DEFAULT_MASTER_DB));
  }

  // 3. 附魔模組介面與計算
  document.getElementById("weaponGripMode").value =
    playerProfile.weaponGrip || "2H";
  document.getElementById("awakenModeSelect").value =
    playerProfile.awakenMode || "auto";
  document.getElementById("enchantAwakenManualSelect").value =
    playerProfile.awakenManualVal !== undefined
      ? playerProfile.awakenManualVal.toFixed(2)
      : "0.90";
  document.getElementById("enchantAwakenManualSelect").style.display =
    playerProfile.awakenMode === "manual" ? "inline-block" : "none";

  switchDbCategory("weapon", null);
  renderEnchantSlots();
  updateCalculations();

  if (typeof renderStatsUI === "function") {
    renderStatsUI();
  }
}

window.onload = function () {
  loadProfile();
};
