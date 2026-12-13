/**
 * 玩家資料模型與本地儲存控制 (全站共用)
 */
let ACTIVE_DB = JSON.parse(JSON.stringify(DEFAULT_MASTER_DB));

let playerProfile = {
  profileName: "預設配裝",
  baseLv: 170,
  jobClass: JOB_DATABASE[0].id,
  weaponGrip: "2H",
  awakenMode: "auto",
  awakenManualVal: 0.9,
  customDb: null,
  enchants: {},
};

function saveProfile() {
  playerProfile.profileName = document.getElementById("profileName").value;
  playerProfile.baseLv =
    parseInt(document.getElementById("baseLv").value) || 170;
  playerProfile.jobClass = document.getElementById("jobClass").value;
  playerProfile.weaponGrip = document.getElementById("weaponGripMode").value;
  playerProfile.awakenMode = document.getElementById("awakenModeSelect").value;
  playerProfile.awakenManualVal = parseFloat(
    document.getElementById("enchantAwakenManualSelect").value,
  );
  playerProfile.customDb = ACTIVE_DB;
  localStorage.setItem(
    "rox_sim_save_modular_v2",
    JSON.stringify(playerProfile),
  );
}

function loadProfile() {
  const saved = localStorage.getItem("rox_sim_save_modular_v2");
  if (saved) {
    try {
      playerProfile = JSON.parse(saved);
      if (LEGACY_JOB_MAP[playerProfile.jobClass]) {
        playerProfile.jobClass = LEGACY_JOB_MAP[playerProfile.jobClass];
      }
    } catch (e) {
      initDefaultEnchants();
    }
  } else {
    initDefaultEnchants();
  }
  applyProfileToUI();
}

function exportJsonFile() {
  saveProfile();
  const dataStr =
    "data:text/json;charset=utf-8," +
    encodeURIComponent(JSON.stringify(playerProfile, null, 2));
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute(
    "download",
    `${playerProfile.profileName || "rox_build"}.json`,
  );
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast(`💾 已下載存檔：${playerProfile.profileName}.json`);
}

function triggerImport() {
  document.getElementById("importFileInput").value = "";
  document.getElementById("importFileInput").click();
}

function importJsonFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const importedData = JSON.parse(evt.target.result);
      if (!importedData.enchants) {
        alert("錯誤：存檔內未發現附魔資料！");
        return;
      }
      if (LEGACY_JOB_MAP[importedData.jobClass]) {
        importedData.jobClass = LEGACY_JOB_MAP[importedData.jobClass];
      }
      playerProfile = importedData;
      saveProfile();
      applyProfileToUI();
      triggerFlashEffect();
      showToast(`✅ 成功讀入存檔：${playerProfile.profileName}！`);
    } catch (err) {
      alert("存檔格式解析錯誤，請確認檔案內容！");
    }
  };
  reader.readAsText(file);
}

function resetDefaults() {
  if (confirm("確定要重設為系統預設配裝嗎？")) {
    localStorage.removeItem("rox_sim_save_modular_v2");
    playerProfile.profileName = "預設配裝";
    playerProfile.baseLv = 170;
    playerProfile.jobClass = JOB_DATABASE[0].id;
    playerProfile.weaponGrip = "2H";
    playerProfile.awakenMode = "auto";
    playerProfile.awakenManualVal = 0.9;
    playerProfile.customDb = null;
    initDefaultEnchants();
    applyProfileToUI();
    showToast("🔄 已重置為預設配裝！");
  }
}

function triggerFlashEffect() {
  const cards = document.querySelectorAll(
    ".equip-card, .sidebar-panel, .awakening-status-box",
  );
  cards.forEach((c) => c.classList.add("highlight-flash"));
  setTimeout(() => {
    cards.forEach((c) => c.classList.remove("highlight-flash"));
  }, 700);
}

function showToast(msg) {
  const toast = document.getElementById("toastNotice");
  toast.innerText = msg;
  toast.style.display = "block";
  setTimeout(() => {
    toast.style.display = "none";
  }, 3500);
}
