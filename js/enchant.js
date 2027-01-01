/**
 * 附魔計算引擎與互動控制
 */
let currentEditorCategory = "weapon";
let latestEnchantTotals = {};
const ENCHANTS_BACKUP_KEY = "rox_sim_enchants_backup_v1";

function escapeHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function initDefaultEnchants() {
  BASE_SLOTS.forEach((slot) => {
    playerProfile.enchants[slot.id] = [
      { city: "prontera", affix: "str", level: 15 },
      { city: "prontera", affix: "str", level: 15 },
      { city: "prontera", affix: "str", level: 15 },
    ];
  });
}

function getSlotConfig(slotId) {
  const mode = playerProfile.weaponGrip;
  if (slotId === "weapon_main") {
    if (mode === "2H") {
      return {
        enabled: true,
        ratio: 1.0,
        gripKey: "2H",
        title: "主手 (雙手武器)",
        tag: "雙手 100% 基準",
      };
    }
    if (mode === "1H_SHIELD") {
      return {
        enabled: true,
        ratio: 2 / 3,
        gripKey: "1H",
        title: "主手 (單手武器)",
        tag: "單手 66.7% (2/3)",
      };
    }
    if (mode === "DUAL_DAGGER") {
      return {
        enabled: true,
        ratio: 0.5,
        gripKey: "dagger",
        title: "主手 (短劍)",
        tag: "短劍 50% (1/2)",
      };
    }
  }
  if (slotId === "weapon_sub") {
    if (mode === "2H") {
      return {
        enabled: false,
        ratio: 0,
        gripKey: null,
        title: "副手 (已鎖定)",
        tag: "雙手武器無法持盾",
      };
    }
    if (mode === "1H_SHIELD") {
      return {
        enabled: true,
        ratio: 1 / 3,
        gripKey: "shield",
        title: "副手 (盾牌/副手)",
        tag: "盾牌 33.3% (1/3)",
      };
    }
    if (mode === "DUAL_DAGGER") {
      return {
        enabled: true,
        ratio: 0.5,
        gripKey: "dagger",
        title: "副手 (短劍)",
        tag: "短劍 50% (1/2)",
      };
    }
  }
  return {
    enabled: true,
    ratio: 1.0,
    gripKey: null,
    title: BASE_SLOTS.find((s) => s.id === slotId).name,
    tag: "標準 100%",
  };
}

function evaluateAwakening() {
  const gearLevels = [];
  BASE_SLOTS.forEach((slot) => {
    const conf = getSlotConfig(slot.id);
    if (!conf.enabled) return;

    let totalLv = 0;
    if (playerProfile.enchants[slot.id]) {
      playerProfile.enchants[slot.id].forEach((line) => {
        if (line.city && line.city !== "none") {
          totalLv += parseInt(line.level || 0);
        }
      });
    }

    if (slot.id === "weapon_main" && playerProfile.weaponGrip === "2H") {
      gearLevels.push(totalLv);
      gearLevels.push(totalLv);
    } else {
      gearLevels.push(totalLv);
    }
  });

  let activeTier = null;
  for (const t of AWAKEN_TIERS) {
    const metCount = gearLevels.filter((lvl) => lvl >= t.reqLvl).length;
    if (metCount >= t.reqCount) {
      activeTier = t;
      break;
    }
  }

  let progressInfo = "";
  if (activeTier && activeTier.tier === 10) {
    progressInfo = "🎉 已達成大圓滿！全 8 件附魔等級均達 +45";
  } else {
    const nextTier = activeTier ? AWAKEN_TIERS.find((t) => t.tier === activeTier.tier + 1) : AWAKEN_TIERS[AWAKEN_TIERS.length - 1];
    if (nextTier) {
      const qualifiedCount = gearLevels.filter((lvl) => lvl >= nextTier.reqLvl).length;
      progressInfo = `距離【${nextTier.name} (+${Math.round(nextTier.bonus * 100)}%)】需求 ${nextTier.reqCount} 件+${nextTier.reqLvl}：目前進度 ${qualifiedCount} / ${nextTier.reqCount} 件`;
    }
  }

  return {
    tier: activeTier ? activeTier.tier : 0,
    name: activeTier ? activeTier.name : "未開啟",
    bonus: activeTier ? activeTier.bonus : 0,
    progressInfo,
  };
}

function onAwakenModeChange(val) {
  playerProfile.awakenMode = val;
  document.getElementById("enchantAwakenManualSelect").style.display = val === "manual" ? "inline-block" : "none";
  updateCalculations();
  saveProfile();
}

function onManualAwakenChange(val) {
  playerProfile.awakenManualVal = parseFloat(val);
  updateCalculations();
  saveProfile();
}

function onWeaponModeChange(newMode) {
  playerProfile.weaponGrip = newMode;

  renderEnchantSlots();
  updateCalculations();
  if (typeof renderEquipUI === "function") renderEquipUI();
  if (typeof renderCardsUI === "function") renderCardsUI();
  if (typeof renderStatsUI === "function") renderStatsUI();
  saveProfile();
}

function updateRestoreEnchantsButton() {
  const btn = document.getElementById("btnRestoreEnchants");
  if (!btn) return;
  const hasBackup = !!localStorage.getItem(ENCHANTS_BACKUP_KEY);
  btn.style.display = hasBackup ? "inline-block" : "none";
}

function renderEnchantSlots() {
  const container = document.getElementById("enchantEquipGrid");
  if (!container) return;
  container.innerHTML = "";

  BASE_SLOTS.forEach((slot) => {
    const conf = getSlotConfig(slot.id);
    const card = document.createElement("div");
    card.className = `equip-card ${conf.enabled ? "" : "disabled"}`;
    card.id = `card_${slot.id}`;

    let rowsHtml = "";
    let slotTotalLvl = 0;

    for (let i = 0; i < 3; i++) {
      const ench = playerProfile.enchants[slot.id] && playerProfile.enchants[slot.id][i] ? playerProfile.enchants[slot.id][i] : { city: "none", affix: "", level: 15 };

      const isNone = !ench.city || ench.city === "none";
      const rowDisabled = !conf.enabled || isNone;
      if (conf.enabled && !isNone) slotTotalLvl += parseInt(ench.level || 0);

      const rawInit = !conf.enabled || isNone ? "-" : "+0";
      const finalInit = !conf.enabled ? "禁用" : isNone ? "未附魔" : "+0";

      rowsHtml += `
        <div class="enchant-row" id="row_${slot.id}_${i}">
          <select onchange="onCityChange('${slot.id}', ${i}, this.value)" ${!conf.enabled ? "disabled" : ""}>
            ${generateCityOptions(slot.category, ench.city)}
          </select>
          <select id="affix_${slot.id}_${i}" onchange="onAffixChange('${slot.id}', ${i}, this.value)" ${rowDisabled ? "disabled" : ""}>
            ${isNone ? `<option value="">— 無詞條 —</option>` : generateAffixOptions(slot.category, ench.city, ench.affix)}
          </select>
          <select onchange="onLevelChange('${slot.id}', ${i}, this.value)" ${rowDisabled ? "disabled" : ""}>
            ${generateLevelOptions(ench.level)}
          </select>
          <div class="val-raw" id="val_raw_${slot.id}_${i}">${rawInit}</div>
          <div class="val-final" id="val_final_${slot.id}_${i}">${finalInit}</div>
        </div>
      `;
    }

    const sumLvlText = conf.enabled ? `附魔等級: +${slotTotalLvl} / 45` : `(已鎖定)`;

    card.innerHTML = `
      <div class="disabled-notice">🚫 雙手模式已禁用副手</div>
      <div class="equip-header">
        <span class="equip-title">🛡️ ${conf.title}</span>
        <span class="equip-sum-level" id="sumlvl_${slot.id}">${sumLvlText}</span>
      </div>
      <div class="enchant-table-header">
        <span>主城 (低➔高階)</span>
        <span>詞條細部全名</span>
        <span>等級</span>
        <span style="text-align:right;">未覺醒</span>
        <span style="text-align:right;">覺醒後</span>
      </div>
      ${rowsHtml}
    `;
    container.appendChild(card);
  });

  const modeNames = {
    "2H": "雙手模式 (巨劍/弓/杖)",
    "1H_SHIELD": "單手+盾牌模式",
    DUAL_DAGGER: "雙持短劍模式",
  };
  document.getElementById("weaponModeTag").innerText = modeNames[playerProfile.weaponGrip] || modeNames["2H"];

  updateRestoreEnchantsButton();
}

function generateCityOptions(category, selectedCity) {
  const noneOpt = `<option value="none" ${!selectedCity || selectedCity === "none" ? "selected" : ""}>— 未附魔 —</option>`;
  const catCities = ACTIVE_DB[category];
  if (!catCities) return noneOpt;
  const cityOpts = CITY_ORDER.filter((item) => catCities[item.key] !== undefined)
    .map((item) => `<option value="${item.key}" ${item.key === selectedCity ? "selected" : ""}>${item.name}</option>`)
    .join("");
  return noneOpt + cityOpts;
}

function generateAffixOptions(category, cityKey, selectedAffix) {
  const city = ACTIVE_DB[category] ? ACTIVE_DB[category][cityKey] : null;
  if (!city || !city.affixes) return "";
  let html = "";
  Object.keys(city.affixes).forEach((affixKey) => {
    const item = city.affixes[affixKey];
    html += `<option value="${affixKey}" ${affixKey === selectedAffix ? "selected" : ""}>${item.name}</option>`;
  });
  if (html === "") {
    const firstKey = Object.keys(city.affixes)[0];
    html = `<option value="${firstKey}">${city.affixes[firstKey].name}</option>`;
  }
  return html;
}

function generateLevelOptions(selectedLv) {
  let html = "";
  for (let lv = 1; lv <= 15; lv++) {
    html += `<option value="${lv}" ${lv == selectedLv ? "selected" : ""}>Lv.${lv}</option>`;
  }
  return html;
}

function onCityChange(slotId, lineIdx, newCity) {
  playerProfile.enchants[slotId][lineIdx].city = newCity;
  if (newCity === "none") {
    playerProfile.enchants[slotId][lineIdx].affix = "";
  } else {
    const slot = BASE_SLOTS.find((s) => s.id === slotId);
    const cityObj = ACTIVE_DB[slot.category]?.[newCity];
    const firstKey = cityObj ? Object.keys(cityObj.affixes)[0] : "";
    playerProfile.enchants[slotId][lineIdx].affix = firstKey;
  }
  renderEnchantSlots();
  updateCalculations();
  saveProfile();
}

function onAffixChange(slotId, lineIdx, newAffix) {
  playerProfile.enchants[slotId][lineIdx].affix = newAffix;
  updateCalculations();
  saveProfile();
}

function onLevelChange(slotId, lineIdx, newLv) {
  playerProfile.enchants[slotId][lineIdx].level = parseInt(newLv);
  updateCalculations();
  saveProfile();
}

function clearAllEnchants() {
  if (!confirm("確定要清空全身 8 件裝備的所有附魔詞條嗎？（清空前會自動備份，可隨時復原）")) {
    return;
  }

  const hasAnyEnchant = BASE_SLOTS.some((slot) => (playerProfile.enchants[slot.id] || []).some((line) => line.city && line.city !== "none"));
  if (hasAnyEnchant) {
    localStorage.setItem(ENCHANTS_BACKUP_KEY, JSON.stringify(playerProfile.enchants));
  }

  BASE_SLOTS.forEach((slot) => {
    playerProfile.enchants[slot.id] = [
      { city: "none", affix: "", level: 15 },
      { city: "none", affix: "", level: 15 },
      { city: "none", affix: "", level: 15 },
    ];
  });
  renderEnchantSlots();
  updateCalculations();
  saveProfile();
  showToast("🧹 已清空全身附魔！（可點擊「↩️ 復原附魔」恢復）");
}

function restoreClearedEnchants() {
  const backupStr = localStorage.getItem(ENCHANTS_BACKUP_KEY);
  if (!backupStr) {
    alert("找不到清空前的附魔備份資料！");
    return;
  }
  try {
    playerProfile.enchants = JSON.parse(backupStr);
    renderEnchantSlots();
    updateCalculations();
    saveProfile();
    triggerFlashEffect();
    showToast("↩️ 已復原清空前的全身附魔資料！");
  } catch (e) {
    alert("備份資料讀取失敗！");
  }
}

function formatSummaryAffixName(rawName) {
  return rawName
    .replace(/^\d+\.\s*/, "")
    .replace(/\s*\(高額固定值\)/g, " (固定值)")
    .replace(/\s*\((頂規|頂級|極限)\)/g, "")
    .trim();
}

function classifySummaryAffix(key) {
  if (key.startsWith("pvp_")) return "pvp";
  if (key.startsWith("elem_")) return "element";
  if (key.startsWith("size_") || key.startsWith("race_")) return "raceSize";
  if (/^(str|agi|luk|vit|dex|int)(_pct)?$/.test(key)) return "baseStat";
  if (
    /^(p_def|m_def|p_def_pct|m_def_pct|final_p_def|final_m_def|max_hp|max_sp|max_hp_pct|max_sp_pct|p_dmg_reduce|m_dmg_reduce|p_reduce_pct|m_reduce_pct|final_p_reduce|final_m_reduce|crit_dmg_reduce|flee_pts|flee_pct|final_flee|anti_crit_pts|anti_crit_pct|final_anti_crit|debuff_reduce|debuff_resist|heal_receive_bonus|p_reflect|m_reflect)$/.test(
      key,
    )
  ) {
    return "defense";
  }
  if (key.startsWith("custom_")) return "custom";
  return "offense";
}

function formatStatNum(val, isPct) {
  if (isPct) return `${val.toFixed(1)}%`;
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded.toFixed(1)}`;
}

function updateCalculations() {
  const autoResult = evaluateAwakening();
  let activeBonus = 0;
  let activeName = "";

  if (playerProfile.awakenMode === "auto") {
    activeBonus = autoResult.bonus;
    activeName = `${autoResult.name} (+${Math.round(activeBonus * 100)}%)`;
    document.getElementById("awakenModeBadge").className = "badge badge-auto";
    document.getElementById("awakenModeBadge").innerText = "自動判定";
    document.getElementById("awakenCurrentText").innerText = activeName;
    document.getElementById("awakenConditionProgress").innerText = autoResult.progressInfo;
  } else {
    activeBonus = playerProfile.awakenManualVal;
    activeName = `強制指定 (+${Math.round(activeBonus * 100)}%)`;
    document.getElementById("awakenModeBadge").className = "badge badge-manual";
    document.getElementById("awakenModeBadge").innerText = "手動覆蓋";
    document.getElementById("awakenCurrentText").innerText = activeName;
    document.getElementById("awakenConditionProgress").innerText = `⚠️ 已手動強制指定倍率（原自動判定應為：${autoResult.name}）`;
  }

  const awakenMul = 1 + activeBonus;
  const totalsByKey = {};

  BASE_SLOTS.forEach((slot) => {
    const conf = getSlotConfig(slot.id);
    let currentSlotTotalLvl = 0;

    for (let i = 0; i < 3; i++) {
      const ench = playerProfile.enchants[slot.id] && playerProfile.enchants[slot.id][i] ? playerProfile.enchants[slot.id][i] : null;
      const rawEl = document.getElementById(`val_raw_${slot.id}_${i}`);
      const finalEl = document.getElementById(`val_final_${slot.id}_${i}`);

      if (!conf.enabled) {
        if (rawEl) rawEl.innerText = "-";
        if (finalEl) finalEl.innerText = "禁用";
        continue;
      }
      if (!ench || !ench.city || ench.city === "none") {
        if (rawEl) rawEl.innerText = "-";
        if (finalEl) finalEl.innerText = "未附魔";
        continue;
      }

      currentSlotTotalLvl += parseInt(ench.level || 0);

      const catCities = ACTIVE_DB[slot.category];
      if (!catCities || !catCities[ench.city]) continue;
      const affixData = catCities[ench.city].affixes[ench.affix];
      if (!affixData) continue;

      let baseVal = affixData.base;
      if (slot.category === "weapon") {
        const rawGrip = affixData.grip && affixData.grip[conf.gripKey];
        const gripNum = rawGrip !== "" && rawGrip != null ? Number(rawGrip) : NaN;
        if (conf.gripKey && conf.gripKey !== "2H" && Number.isFinite(gripNum)) {
          baseVal = gripNum;
        } else {
          baseVal = affixData.base * conf.ratio;
        }
      }

      const rawVal = baseVal * ench.level;
      const finalVal = rawVal * awakenMul;

      if (rawEl) {
        rawEl.innerText = `+${formatStatNum(rawVal, affixData.isPct)}`;
      }
      if (finalEl) {
        finalEl.innerText = `+${formatStatNum(finalVal, affixData.isPct)}`;
      }

      if (!totalsByKey[ench.affix]) {
        totalsByKey[ench.affix] = {
          key: ench.affix,
          name: formatSummaryAffixName(affixData.name),
          isPct: affixData.isPct,
          raw: 0,
          final: 0,
        };
      }
      totalsByKey[ench.affix].raw += rawVal;
      totalsByKey[ench.affix].final += finalVal;
    }

    const sumlvlEl = document.getElementById(`sumlvl_${slot.id}`);
    if (sumlvlEl && conf.enabled) {
      sumlvlEl.innerText = `附魔等級: +${currentSlotTotalLvl} / 45`;
    }
  });

  renderSummaryPanel(totalsByKey);

  latestEnchantTotals = totalsByKey;
  if (typeof renderStatsUI === "function") {
    renderStatsUI();
  }
}

function renderSummaryPanel(totalsByKey) {
  const container = document.getElementById("dynamicSummaryContent");
  if (!container) return;

  const groups = {
    offense: { title: "戰鬥輸出 / 暴擊與攻速 (最終 / 原始)", items: [] },
    pvp: { title: "PVP 對戰特化 (最終 / 原始)", items: [] },
    defense: { title: "防禦與生存減傷 (最終 / 原始)", items: [] },
    element: { title: "元素屬性增強與抵抗 (最終 / 原始)", items: [] },
    raceSize: { title: "體型與種族特化 (最終 / 原始)", items: [] },
    baseStat: { title: "六維主屬性 (最終 / 原始)", items: [] },
    custom: { title: "其他 / 自訂詞條 (最終 / 原始)", items: [] },
  };

  Object.values(totalsByKey).forEach((item) => {
    const groupKey = classifySummaryAffix(item.key);
    groups[groupKey].items.push(item);
  });

  function getValueClass(key) {
    if (/^(crit_dmg|final_crit|final_aspd|final_haste|final_dmg_deepen)$/.test(key) || key.startsWith("pvp_final_")) {
      return "highlight";
    }
    if (/^(final_p_dmg|final_m_dmg|p_dmg_add_pct|m_dmg_add_pct|p_atk_pct|m_atk_pct)$/.test(key) || (key.startsWith("elem_") && !key.startsWith("elem_res_") && !key.startsWith("elem_red_"))) {
      return "green";
    }
    return "";
  }

  let html = "";
  Object.values(groups).forEach((group) => {
    if (group.items.length === 0) return;

    const rowsHtml = group.items
      .map((item) => {
        const valClass = getValueClass(item.key);
        const finalStr = `+${formatStatNum(item.final, item.isPct)}`;
        const rawStr = `(原 +${formatStatNum(item.raw, item.isPct)})`;
        return `
        <div class="stat-row">
          <span class="stat-label">${item.name}:</span>
          <span class="stat-value ${valClass}">${finalStr} <span class="stat-raw-sub">${rawStr}</span></span>
        </div>
      `;
      })
      .join("");

    html += `
      <div class="stat-section">
        <div class="stat-section-title">${group.title}</div>
        ${rowsHtml}
      </div>
    `;
  });

  if (!html) {
    html = `<div style="color:var(--text-sub); font-size:12px;">(尚未選取任何有效附魔詞條)</div>`;
  }

  container.innerHTML = html;
}

function switchDbCategory(cat, btnEl) {
  currentEditorCategory = cat;
  document.querySelectorAll(".db-subtab-btn").forEach((b) => b.classList.remove("active"));

  if (btnEl) {
    btnEl.classList.add("active");
  } else {
    const targetBtn = Array.from(document.querySelectorAll(".db-subtab-btn")).find((b) => b.getAttribute("onclick")?.includes(cat));
    if (targetBtn) targetBtn.classList.add("active");
  }

  const tableEl = document.getElementById("dbEditorTable");
  if (tableEl) {
    tableEl.classList.toggle("is-weapon", cat === "weapon");
  }

  const headerRow = document.getElementById("dbTableHeaderRow");
  if (cat === "weapon") {
    headerRow.innerHTML = `
      <th style="width: 120px;">詞條代號 (ID)</th>
      <th style="width: 160px;">詞條細部全名</th>
      <th style="width: 90px;">類型</th>
      <th style="width: 110px; background:#1a365d; color:#63b3ed;">雙手基準 (3/3)</th>
      <th style="width: 105px; background:#234e52; color:#4fd1c5;">單手 (2/3)</th>
      <th style="width: 105px; background:#44337a; color:#b794f4;">盾‧副手 (1/3)</th>
      <th style="width: 105px; background:#4a3728; color:#f6ad55;">短劍 (1/2)</th>
      <th style="width: 56px;">操作</th>
    `;
  } else {
    const titleName = cat === "armor" ? "防具基準值 (Lv.1)" : "飾品基準值 (Lv.1)";
    headerRow.innerHTML = `
      <th style="width: 150px;">詞條代號 (ID)</th>
      <th style="width: 200px;">詞條細部全名</th>
      <th style="width: 100px;">類型</th>
      <th style="width: 150px;">${titleName}</th>
      <th style="width: 60px;">操作</th>
    `;
  }

  initCityEditorDropdown();
}

function initCityEditorDropdown() {
  const select = document.getElementById("editorCitySelect");
  if (!select) return;

  const previousCity = select.value;
  const cities = ACTIVE_DB[currentEditorCategory];

  let targetCity = previousCity && cities[previousCity] ? previousCity : null;
  if (!targetCity) {
    targetCity = CITY_ORDER.find((item) => cities[item.key] !== undefined)?.key || "prontera";
  }

  select.innerHTML = CITY_ORDER.filter((item) => cities[item.key] !== undefined)
    .map((item) => `<option value="${item.key}" ${item.key === targetCity ? "selected" : ""}>${item.name}</option>`)
    .join("");

  select.value = targetCity;
  renderCityEditorTable();
}

function formatNumDisplay(n, isPct) {
  if (Number.isInteger(n)) return isPct ? `${n}.0%` : `${n}`;
  return isPct ? `${n.toFixed(1)}%` : `${n.toFixed(1)}`;
}

function renderCityEditorTable() {
  const cityKey = document.getElementById("editorCitySelect").value;
  const city = ACTIVE_DB[currentEditorCategory][cityKey];
  const tbody = document.getElementById("cityEditorTableBody");
  tbody.innerHTML = "";

  if (!city || !city.affixes) return;

  const affixKeys = Object.keys(city.affixes);
  const noticeEl = document.getElementById("dbEditorNotice");
  if (noticeEl) {
    const partName = currentEditorCategory === "weapon" ? "⚔️ 武器" : currentEditorCategory === "armor" ? "🛡️ 防具" : "💍 飾品";
    const extraHint = currentEditorCategory === "weapon" ? " 修改雙手數值時其他欄位會自動換算；填入數值即可覆寫官方特例。" : "";
    noticeEl.innerHTML = `💡 【${escapeHtml(city.name)}】${partName} 共 <strong>${affixKeys.length} 種</strong>詞條。${extraHint}`;
  }

  affixKeys.forEach((affixKey) => {
    const item = city.affixes[affixKey];
    const tr = document.createElement("tr");
    const safeKey = escapeHtml(affixKey);
    const safeName = escapeHtml(item.name);

    if (currentEditorCategory === "weapon") {
      const oneHandVal = (item.base * 2) / 3;
      const shieldVal = item.base / 3;
      const daggerVal = item.base / 2;
      const g = item.grip || {};
      const readGrip = (v) => (v !== "" && v != null && Number.isFinite(Number(v)) ? String(Number(v)) : "");
      const g1h = readGrip(g["1H"]);
      const gShield = readGrip(g.shield);
      const gDagger = readGrip(g.dagger);

      tr.innerHTML = `
        <td><input type="text" value="${safeKey}" id="edit_id_${safeKey}" readonly style="opacity:0.7;"></td>
        <td><input type="text" value="${safeName}" id="edit_name_${safeKey}"></td>
        <td>
          <select id="edit_pct_${safeKey}" onchange="updateDerivedWeaponCols('${safeKey}')">
            <option value="true" ${item.isPct ? "selected" : ""}>百分比 (%)</option>
            <option value="false" ${!item.isPct ? "selected" : ""}>固定值</option>
          </select>
        </td>
        <td>
          <input type="number" step="0.01" value="${Number.isFinite(Number(item.base)) ? item.base : 0}" id="edit_base_${safeKey}"
                 style="border-color:#3182ce; font-weight:bold;"
                 oninput="updateDerivedWeaponCols('${safeKey}')">
        </td>
        <td>
          <input type="number" step="0.01" id="edit_g1h_${safeKey}" value="${g1h}"
                 placeholder="${formatNumDisplay(oneHandVal, item.isPct)}"
                 class="${g1h !== "" ? "is-override" : ""}"
                 oninput="this.classList.toggle('is-override', this.value.trim() !== '')">
        </td>
        <td>
          <input type="number" step="0.01" id="edit_gshield_${safeKey}" value="${gShield}"
                 placeholder="${formatNumDisplay(shieldVal, item.isPct)}"
                 class="${gShield !== "" ? "is-override" : ""}"
                 oninput="this.classList.toggle('is-override', this.value.trim() !== '')">
        </td>
        <td>
          <input type="number" step="0.01" id="edit_gdagger_${safeKey}" value="${gDagger}"
                 placeholder="${formatNumDisplay(daggerVal, item.isPct)}"
                 class="${gDagger !== "" ? "is-override" : ""}"
                 oninput="this.classList.toggle('is-override', this.value.trim() !== '')">
        </td>
        <td><button onclick="removeAffixRow('${safeKey}')" style="color:var(--accent-red); padding:2px 8px;">刪除</button></td>
      `;
    } else {
      tr.innerHTML = `
        <td><input type="text" value="${safeKey}" id="edit_id_${safeKey}" readonly style="opacity:0.7;"></td>
        <td><input type="text" value="${safeName}" id="edit_name_${safeKey}"></td>
        <td>
          <select id="edit_pct_${safeKey}">
            <option value="true" ${item.isPct ? "selected" : ""}>百分比 (%)</option>
            <option value="false" ${!item.isPct ? "selected" : ""}>固定值</option>
          </select>
        </td>
        <td><input type="number" step="0.01" value="${Number.isFinite(Number(item.base)) ? item.base : 0}" id="edit_base_${safeKey}"></td>
        <td><button onclick="removeAffixRow('${safeKey}')" style="color:var(--accent-red); padding:2px 8px;">刪除</button></td>
      `;
    }

    tbody.appendChild(tr);
  });
}

function updateDerivedWeaponCols(affixKey) {
  const baseVal = parseFloat(document.getElementById(`edit_base_${affixKey}`).value || 0);
  const isPct = document.getElementById(`edit_pct_${affixKey}`).value === "true";

  const oneHandVal = (baseVal * 2) / 3;
  const shieldVal = baseVal / 3;
  const daggerVal = baseVal / 2;

  const col1H = document.getElementById(`edit_g1h_${affixKey}`);
  const colShield = document.getElementById(`edit_gshield_${affixKey}`);
  const colDagger = document.getElementById(`edit_gdagger_${affixKey}`);

  if (col1H) col1H.placeholder = formatNumDisplay(oneHandVal, isPct);
  if (colShield) colShield.placeholder = formatNumDisplay(shieldVal, isPct);
  if (colDagger) colDagger.placeholder = formatNumDisplay(daggerVal, isPct);
}

function addNewAffixRow() {
  const cityKey = document.getElementById("editorCitySelect").value;
  const newKey = "custom_" + Date.now().toString().slice(-4);
  ACTIVE_DB[currentEditorCategory][cityKey].affixes[newKey] = {
    name: "自訂新屬性",
    base: currentEditorCategory === "weapon" ? 3.0 : 1.0,
    isPct: true,
  };
  renderCityEditorTable();
  showToast("已新增空白詞條，請輸入數值後點擊儲存！");
}

function removeAffixRow(affixKey) {
  const cityKey = document.getElementById("editorCitySelect").value;
  if (confirm(`確定要刪除詞條 [${ACTIVE_DB[currentEditorCategory][cityKey].affixes[affixKey].name}] 嗎？`)) {
    delete ACTIVE_DB[currentEditorCategory][cityKey].affixes[affixKey];
    renderCityEditorTable();
  }
}

function saveCityDatabase() {
  const cityKey = document.getElementById("editorCitySelect").value;
  const city = ACTIVE_DB[currentEditorCategory][cityKey];

  Object.keys(city.affixes).forEach((affixKey) => {
    const nameEl = document.getElementById(`edit_name_${affixKey}`);
    const pctEl = document.getElementById(`edit_pct_${affixKey}`);
    const baseEl = document.getElementById(`edit_base_${affixKey}`);

    if (nameEl) {
      city.affixes[affixKey].name = nameEl.value;
      city.affixes[affixKey].isPct = pctEl.value === "true";
      const baseRaw = baseEl.value.trim();
      const baseNum = baseRaw !== "" ? Number(baseRaw) : NaN;
      city.affixes[affixKey].base = Number.isFinite(baseNum) ? baseNum : 0;

      if (currentEditorCategory === "weapon") {
        const fields = [
          ["1H", document.getElementById(`edit_g1h_${affixKey}`)],
          ["shield", document.getElementById(`edit_gshield_${affixKey}`)],
          ["dagger", document.getElementById(`edit_gdagger_${affixKey}`)],
        ];
        const nextGrip = { ...(city.affixes[affixKey].grip || {}) };
        fields.forEach(([gk, el]) => {
          if (!el) return;
          const raw = el.value.trim();
          const num = raw !== "" ? Number(raw) : NaN;
          if (raw !== "" && Number.isFinite(num)) {
            nextGrip[gk] = num;
          } else {
            delete nextGrip[gk];
          }
        });
        // 保留空物件 grip: {} 以區分「使用者主動清空」與「未回填的舊存檔」
        city.affixes[affixKey].grip = nextGrip;
      }
    }
  });

  playerProfile.customDb = ACTIVE_DB;
  saveProfile();
  renderEnchantSlots();
  updateCalculations();
  showToast(`💾 [${city.name}] 詞條庫已儲存並生效！`);
}

function resetCityDatabase() {
  if (confirm("確定要將全資料庫恢復為官方預設值嗎？")) {
    ACTIVE_DB = JSON.parse(JSON.stringify(DEFAULT_MASTER_DB));
    playerProfile.customDb = null;
    saveProfile();
    initCityEditorDropdown();
    renderEnchantSlots();
    updateCalculations();
    showToast("🔄 已恢復官方預設資料庫！");
  }
}

function toggleEnchantSidebar() {
  const layout = document.getElementById("enchantLayout");
  const sidebar = document.getElementById("sidebarPanel");
  const toggleBtn = document.getElementById("btnToggleSidebar");

  if (sidebar.classList.contains("hidden")) {
    sidebar.classList.remove("hidden");
    layout.classList.remove("full-width");
    if (toggleBtn) toggleBtn.innerText = "◨ 隱藏面板";
  } else {
    sidebar.classList.add("hidden");
    layout.classList.add("full-width");
    if (toggleBtn) toggleBtn.innerText = "◨ 展開面板";
  }
}
