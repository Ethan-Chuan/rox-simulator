/**
 * 玩家資料模型與本地儲存控制 (全站共用)
 */
let ACTIVE_DB = JSON.parse(JSON.stringify(DEFAULT_MASTER_DB));

function createDefaultStatsProfile() {
  return {
    mode: "level", // "level" | "free"
    extraStatPts: 0,
    atkStatOverride: "auto", // "auto" | "str" | "dex" | "int"
    includeEnchants: true,
    includeEquips: true,
    includeCards: true,
    includeGrowth: true,
    includeJobShadow: true,
    alloc: { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 },
    jobBonus: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    otherBonus: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    otherPctBonus: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    baseOffsets: {
      hpGain: 0,
      spGain: 0,
      pAtk: 0,
      mAtk: 0,
      pDefPts: 0,
      mDefPts: 0,
      hitPts: 0,
      fleePts: 0,
      critPts: 0,
      antiCritPts: 0,
      aspdPts: 0,
      hastePts: 0,
      pPenPts: 0,
      mPenPts: 0,
      pDmgAdd: 0,
      mDmgAdd: 0,
      pDmgRed: 0,
      mDmgRed: 0,
    },
    flatAdjust: {
      p_atk: 0,
      m_atk: 0,
      aspd_pts: 0,
      aspd_pct: 0,
      final_aspd: 0,
      crit_pts: 0,
      crit_pct: 0,
      final_crit: 0,
      crit_dmg: 0,
      haste_pts: 0,
      haste_pct: 0,
      final_haste: 0,
      hit_pts: 0,
      hit_pct: 0,
      final_hit: 0,
      flee_pts: 0,
      flee_pct: 0,
      final_flee: 0,
      p_def: 0,
      m_def: 0,
      anti_crit_pts: 0,
      anti_crit_pct: 0,
      final_anti_crit: 0,
      p_pen: 0,
      m_pen: 0,
      final_pen: 0,
      final_m_pen: 0,
      p_dmg_add: 0,
      m_dmg_add: 0,
      final_p_dmg: 0,
      final_m_dmg: 0,
    },
  };
}

function ensureStatsProfile() {
  if (!playerProfile.serverMaxLv) {
    playerProfile.serverMaxLv = 170;
  }
  const def = createDefaultStatsProfile();
  if (!playerProfile.stats) {
    playerProfile.stats = def;
    return;
  }
  playerProfile.stats.mode = playerProfile.stats.mode || "level";
  playerProfile.stats.extraStatPts = parseInt(playerProfile.stats.extraStatPts || 0);
  playerProfile.stats.atkStatOverride = playerProfile.stats.atkStatOverride || "auto";
  if (playerProfile.stats.includeEnchants === undefined) {
    playerProfile.stats.includeEnchants = true;
  }
  if (playerProfile.stats.includeEquips === undefined) {
    playerProfile.stats.includeEquips = true;
  }
  if (playerProfile.stats.includeCards === undefined) {
    playerProfile.stats.includeCards = true;
  }
  if (playerProfile.stats.includeGrowth === undefined) {
    playerProfile.stats.includeGrowth = true;
  }
  if (playerProfile.stats.includeJobShadow === undefined) {
    playerProfile.stats.includeJobShadow = true;
  }
  ["alloc", "jobBonus", "otherBonus", "otherPctBonus"].forEach((group) => {
    playerProfile.stats[group] = Object.assign({}, def[group], playerProfile.stats[group] || {});
  });
  playerProfile.stats.baseOffsets = Object.assign({}, def.baseOffsets, playerProfile.stats.baseOffsets || {});
  playerProfile.stats.flatAdjust = Object.assign({}, def.flatAdjust, playerProfile.stats.flatAdjust || {});
}

function migrateStatMapKeys(obj) {
  if (!obj || typeof obj !== "object" || typeof LEGACY_STAT_KEY_MAP === "undefined") return;
  Object.keys(obj).forEach((k) => {
    const mapped = LEGACY_STAT_KEY_MAP[k];
    if (mapped && mapped !== k) {
      obj[mapped] = (parseFloat(obj[mapped]) || 0) + (parseFloat(obj[k]) || 0);
      delete obj[k];
    }
  });
}

function migrateLegacyProfileKeys() {
  if (playerProfile.equip && playerProfile.equip.slots) {
    Object.values(playerProfile.equip.slots).forEach((slot) => {
      migrateStatMapKeys(slot.baseStats);
      migrateStatMapKeys(slot.upgStats);
      migrateStatMapKeys(slot.refStats);
    });
  }
}

let playerProfile = {
  profileName: "預設配裝",
  baseLv: 170,
  serverMaxLv: 170,
  jobClass: JOB_DATABASE[0].id,
  weaponGrip: "2H",
  awakenMode: "auto",
  awakenManualVal: 0.9,
  customDb: null,
  enchants: {},
  stats: createDefaultStatsProfile(),
};

function saveProfile() {
  playerProfile.profileName = document.getElementById("profileName").value;
  playerProfile.baseLv = parseInt(document.getElementById("baseLv").value) || 170;
  const maxLvEl = document.getElementById("serverMaxLv");
  if (maxLvEl) {
    playerProfile.serverMaxLv = Math.max(1, parseInt(maxLvEl.value) || 170);
  }
  playerProfile.jobClass = document.getElementById("jobClass").value;
  playerProfile.weaponGrip = document.getElementById("weaponGripMode").value;
  playerProfile.awakenMode = document.getElementById("awakenModeSelect").value;
  playerProfile.awakenManualVal = parseFloat(document.getElementById("enchantAwakenManualSelect").value);
  playerProfile.customDb = ACTIVE_DB;
  localStorage.setItem("rox_sim_save_modular_v2", JSON.stringify(playerProfile));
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
  ensureStatsProfile();
  if (typeof ensureEquipProfile === "function") {
    ensureEquipProfile();
    migrateLegacyProfileKeys();
  }
  if (typeof ensureCardsProfile === "function") {
    ensureCardsProfile();
  }
  if (typeof ensureGrowthProfile === "function") {
    ensureGrowthProfile();
  }
  if (typeof ensureJobShadowProfile === "function") {
    ensureJobShadowProfile();
  }
  applyProfileToUI();
}

function exportJsonFile() {
  saveProfile();
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(playerProfile, null, 2));
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `${playerProfile.profileName || "rox_build"}.json`);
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
      ensureStatsProfile();
      if (typeof ensureEquipProfile === "function") {
        ensureEquipProfile();
        migrateLegacyProfileKeys();
      }
      if (typeof ensureCardsProfile === "function") {
        ensureCardsProfile();
      }
      if (typeof ensureGrowthProfile === "function") {
        ensureGrowthProfile();
      }
      if (typeof ensureJobShadowProfile === "function") {
        ensureJobShadowProfile();
      }
      applyProfileToUI();
      saveProfile();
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
    playerProfile.serverMaxLv = 170;
    playerProfile.jobClass = JOB_DATABASE[0].id;
    playerProfile.weaponGrip = "2H";
    playerProfile.awakenMode = "auto";
    playerProfile.awakenManualVal = 0.9;
    playerProfile.customDb = null;
    playerProfile.stats = createDefaultStatsProfile();
    delete playerProfile.equip;
    if (typeof ensureEquipProfile === "function") {
      ensureEquipProfile();
    }
    delete playerProfile.cards;
    if (typeof ensureCardsProfile === "function") {
      ensureCardsProfile();
    }
    delete playerProfile.growth;
    if (typeof ensureGrowthProfile === "function") {
      ensureGrowthProfile();
    }
    delete playerProfile.jobShadow;
    if (typeof ensureJobShadowProfile === "function") {
      ensureJobShadowProfile();
    }
    initDefaultEnchants();
    applyProfileToUI();
    showToast("🔄 已重置為預設配裝！");
  }
}

function triggerFlashEffect() {
  const cards = document.querySelectorAll(".equip-card, .equip-slot-card, .sidebar-panel, .awakening-status-box");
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
