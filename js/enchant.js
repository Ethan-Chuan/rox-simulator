/**
 * 附魔計算引擎與互動控制
 */

function initDefaultEnchants() {
  BASE_SLOTS.forEach(slot => {
    playerProfile.enchants[slot.id] = [
      { city: 'prontera', affix: 'str', level: 15 },
      { city: 'prontera', affix: 'str', level: 15 },
      { city: 'prontera', affix: 'str', level: 15 }
    ];
  });
}

function getSlotConfig(slotId) {
  const mode = playerProfile.weaponGrip;
  if (slotId === "weapon_main") {
    if (mode === "2H") return { enabled: true, ratio: 1.0, title: "主手 (雙手武器)", tag: "雙手 100% 基準" };
    if (mode === "1H_SHIELD") return { enabled: true, ratio: 2/3, title: "主手 (單手武器)", tag: "單手 66.7% (2/3)" };
    if (mode === "DUAL_DAGGER") return { enabled: true, ratio: 0.5, title: "主手 (短劍)", tag: "短劍 50% (1/2)" };
  }
  if (slotId === "weapon_sub") {
    if (mode === "2H") return { enabled: false, ratio: 0, title: "副手 (已鎖定)", tag: "雙手武器無法持盾" };
    if (mode === "1H_SHIELD") return { enabled: true, ratio: 1/3, title: "副手 (盾牌/副手)", tag: "盾牌 33.3% (1/3)" };
    if (mode === "DUAL_DAGGER") return { enabled: true, ratio: 0.5, title: "副手 (短劍)", tag: "短劍 50% (1/2)" };
  }
  return { enabled: true, ratio: 1.0, title: BASE_SLOTS.find(s => s.id === slotId).name, tag: "標準 100%" };
}

function evaluateAwakening() {
  const gearLevels = [];
  BASE_SLOTS.forEach(slot => {
    const conf = getSlotConfig(slot.id);
    if (!conf.enabled) return;

    let totalLv = 0;
    if (playerProfile.enchants[slot.id]) {
      playerProfile.enchants[slot.id].forEach(line => {
        totalLv += parseInt(line.level || 0);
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
    const metCount = gearLevels.filter(lvl => lvl >= t.reqLvl).length;
    if (metCount >= t.reqCount) {
      activeTier = t;
      break;
    }
  }

  let progressInfo = "";
  if (activeTier && activeTier.tier === 10) {
    progressInfo = "🎉 已達成大圓滿！全 8 件附魔等級均達 +45";
  } else {
    const nextTier = activeTier ? AWAKEN_TIERS.find(t => t.tier === activeTier.tier + 1) : AWAKEN_TIERS[AWAKEN_TIERS.length - 1];
    if (nextTier) {
      const qualifiedCount = gearLevels.filter(lvl => lvl >= nextTier.reqLvl).length;
      progressInfo = `距離【${nextTier.name} (+${Math.round(nextTier.bonus*100)}%)】需求 ${nextTier.reqCount} 件+${nextTier.reqLvl}：目前進度 ${qualifiedCount} / ${nextTier.reqCount} 件`;
    }
  }

  return {
    tier: activeTier ? activeTier.tier : 0,
    name: activeTier ? activeTier.name : "未開啟",
    bonus: activeTier ? activeTier.bonus : 0,
    progressInfo: progressInfo
  };
}

function onAwakenModeChange(val) {
  playerProfile.awakenMode = val;
  document.getElementById("enchantAwakenManualSelect").style.display = (val === "manual") ? "inline-block" : "none";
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
  saveProfile();
}

function renderEnchantSlots() {
  const container = document.getElementById("enchantEquipGrid");
  if (!container) return;
  container.innerHTML = "";

  BASE_SLOTS.forEach(slot => {
    const conf = getSlotConfig(slot.id);
    const card = document.createElement("div");
    card.className = `equip-card ${conf.enabled ? '' : 'disabled'}`;
    card.id = `card_${slot.id}`;

    let rowsHtml = "";
    let slotTotalLvl = 0;

    for (let i = 0; i < 3; i++) {
      const ench = (playerProfile.enchants[slot.id] && playerProfile.enchants[slot.id][i])
             ? playerProfile.enchants[slot.id][i]
             : { city: 'prontera', affix: 'str', level: 15 };

      if (conf.enabled) slotTotalLvl += parseInt(ench.level || 0);

      rowsHtml += `
        <div class="enchant-row" id="row_${slot.id}_${i}">
          <select onchange="onCityChange('${slot.id}', ${i}, this.value)" ${!conf.enabled ? 'disabled' : ''}>
            ${generateCityOptions(slot.category, ench.city)}
          </select>
          <select id="affix_${slot.id}_${i}" onchange="onAffixChange('${slot.id}', ${i}, this.value)" ${!conf.enabled ? 'disabled' : ''}>
            ${generateAffixOptions(slot.category, ench.city, ench.affix)}
          </select>
          <select onchange="onLevelChange('${slot.id}', ${i}, this.value)" ${!conf.enabled ? 'disabled' : ''}>
            ${generateLevelOptions(ench.level)}
          </select>
          <div class="val-raw" id="val_raw_${slot.id}_${i}">+0</div>
          <div class="val-final" id="val_final_${slot.id}_${i}">+0</div>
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

  const modeNames = { "2H": "雙手模式 (巨劍/弓/杖)", "1H_SHIELD": "單手+盾牌模式", "DUAL_DAGGER": "雙持短劍模式" };
  document.getElementById("weaponModeTag").innerText = modeNames[playerProfile.weaponGrip];
}

function generateCityOptions(category, selectedCity) {
  const catCities = ACTIVE_DB[category];
  if (!catCities) return "";
  return CITY_ORDER.filter(item => catCities[item.key] !== undefined).map(item =>
    `<option value="${item.key}" ${item.key === selectedCity ? 'selected' : ''}>${item.name}</option>`
  ).join('');
}

function generateAffixOptions(category, cityKey, selectedAffix) {
  const city = ACTIVE_DB[category] ? ACTIVE_DB[category][cityKey] : null;
  if (!city || !city.affixes) return "";
  let html = "";
  Object.keys(city.affixes).forEach(affixKey => {
    const item = city.affixes[affixKey];
    html += `<option value="${affixKey}" ${affixKey === selectedAffix ? 'selected' : ''}>${item.name}</option>`;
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
    html += `<option value="${lv}" ${lv == selectedLv ? 'selected' : ''}>Lv.${lv}</option>`;
  }
  return html;
}

function onCityChange(slotId, lineIdx, newCity) {
  playerProfile.enchants[slotId][lineIdx].city = newCity;
  const slot = BASE_SLOTS.find(s => s.id === slotId);
  const affixSelect = document.getElementById(`affix_${slotId}_${lineIdx}`);
  affixSelect.innerHTML = generateAffixOptions(slot.category, newCity, "");
  playerProfile.enchants[slotId][lineIdx].affix = affixSelect.value;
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

  const summary = {
    crit_dmg: 0, final_crit: 0, crit_pts: 0,
    final_aspd: 0, aspd_pct: 0, aspd_pts: 0,
    final_p_dmg: 0, p_dmg_add_pct: 0, p_dmg_add: 0,
    p_atk_pct: 0, p_atk: 0, final_pen: 0,
    str: 0, agi: 0, luk: 0, vit: 0,
    elements: {},
    races: {},
    sizes: {}
  };
  const rawSummary = {
    crit_dmg: 0, final_crit: 0, crit_pts: 0,
    final_aspd: 0, aspd_pct: 0, aspd_pts: 0,
    final_p_dmg: 0, p_dmg_add_pct: 0, p_dmg_add: 0,
    p_atk_pct: 0, p_atk: 0, final_pen: 0,
    str: 0, agi: 0, luk: 0, vit: 0,
    elements: {},
    races: {},
    sizes: {}
  };

  BASE_SLOTS.forEach(slot => {
    const conf = getSlotConfig(slot.id);
    let currentSlotTotalLvl = 0;

    for (let i = 0; i < 3; i++) {
      const ench = (playerProfile.enchants[slot.id] && playerProfile.enchants[slot.id][i])
                   ? playerProfile.enchants[slot.id][i] : null;
      const rawEl = document.getElementById(`val_raw_${slot.id}_${i}`);
      const finalEl = document.getElementById(`val_final_${slot.id}_${i}`);

      if (!conf.enabled) {
        if (rawEl) rawEl.innerText = "-";
        if (finalEl) finalEl.innerText = "禁用";
        continue;
      }
      if (!ench) continue;

      currentSlotTotalLvl += parseInt(ench.level || 0);

      const catCities = ACTIVE_DB[slot.category];
      if (!catCities || !catCities[ench.city]) continue;
      const affixData = catCities[ench.city].affixes[ench.affix];
      if (!affixData) continue;

      let baseVal = affixData.base;
      if (slot.category === 'weapon') {
        baseVal = affixData.base * conf.ratio;
      }

      const rawVal = baseVal * ench.level;
      const finalVal = rawVal * awakenMul;

      if (rawEl) {
        rawEl.innerText = affixData.isPct ? `+${rawVal.toFixed(1)}%` : `+${Math.round(rawVal)}`;
      }
      if (finalEl) {
        finalEl.innerText = affixData.isPct ? `+${finalVal.toFixed(1)}%` : `+${Math.round(finalVal)}`;
      }

      if (ench.affix.startsWith("elem_")) {
        summary.elements[affixData.name] = (summary.elements[affixData.name] || 0) + finalVal;
        rawSummary.elements[affixData.name] = (rawSummary.elements[affixData.name] || 0) + rawVal;
      } else if (ench.affix.startsWith("race_")) {
        summary.races[affixData.name] = (summary.races[affixData.name] || 0) + finalVal;
        rawSummary.races[affixData.name] = (rawSummary.races[affixData.name] || 0) + rawVal;
      } else if (ench.affix.startsWith("size_")) {
        summary.sizes[affixData.name] = (summary.sizes[affixData.name] || 0) + finalVal;
        rawSummary.sizes[affixData.name] = (rawSummary.sizes[affixData.name] || 0) + rawVal;
      } else if (summary.hasOwnProperty(ench.affix)) {
        summary[ench.affix] += finalVal;
        rawSummary[ench.affix] += rawVal;
      }
    }

    const sumlvlEl = document.getElementById(`sumlvl_${slot.id}`);
    if (sumlvlEl && conf.enabled) {
      sumlvlEl.innerText = `附魔等級: +${currentSlotTotalLvl} / 45`;
    }
  });

  renderSummaryPanel(summary, rawSummary);
}

function renderSummaryPanel(s, r) {
  function formatRow(finalVal, rawVal, isPct) {
    const f = finalVal || 0;
    const rw = rawVal || 0;
    if (isPct) {
      return `+${f.toFixed(1)}% <span class="stat-raw-sub">(原 +${rw.toFixed(1)}%)</span>`;
    }
    return `+${Math.round(f)} <span class="stat-raw-sub">(原 +${Math.round(rw)})</span>`;
  }

  document.getElementById("sum_crit_dmg").innerHTML = formatRow(s.crit_dmg, r.crit_dmg, true);
  document.getElementById("sum_final_crit").innerHTML = formatRow(s.final_crit, r.final_crit, true);
  document.getElementById("sum_crit_pts").innerHTML = formatRow(s.crit_pts, r.crit_pts, false);
  document.getElementById("sum_final_aspd").innerHTML = formatRow(s.final_aspd, r.final_aspd, true);
  document.getElementById("sum_aspd_pct").innerHTML = formatRow(s.aspd_pct, r.aspd_pct, true);
  document.getElementById("sum_aspd_pts").innerHTML = formatRow(s.aspd_pts, r.aspd_pts, false);

  document.getElementById("sum_final_p_dmg").innerHTML = formatRow(s.final_p_dmg, r.final_p_dmg, true);
  document.getElementById("sum_p_dmg_add_pct").innerHTML = formatRow(s.p_dmg_add_pct, r.p_dmg_add_pct, true);
  document.getElementById("sum_p_dmg_add").innerHTML = formatRow(s.p_dmg_add, r.p_dmg_add, false);
  document.getElementById("sum_p_atk_pct").innerHTML = formatRow(s.p_atk_pct, r.p_atk_pct, true);
  document.getElementById("sum_p_atk").innerHTML = formatRow(s.p_atk, r.p_atk, false);
  document.getElementById("sum_final_pen").innerHTML = formatRow(s.final_pen, r.final_pen, true);

  document.getElementById("sum_str").innerHTML = formatRow(s.str, r.str, false);
  document.getElementById("sum_agi").innerHTML = formatRow(s.agi, r.agi, false);
  document.getElementById("sum_luk").innerHTML = formatRow(s.luk, r.luk, false);
  document.getElementById("sum_vit").innerHTML = formatRow(s.vit, r.vit, false);

  const elemBox = document.getElementById("elementsBreakdownList");
  elemBox.innerHTML = "";
  const elemKeys = Object.keys(s.elements);
  if (elemKeys.length === 0) {
    elemBox.innerHTML = `<div style="color:var(--text-sub); font-size:12px;">(尚未選取元素增強詞條)</div>`;
  } else {
    elemKeys.forEach(k => {
      elemBox.innerHTML += `
        <div class="stat-row">
          <span class="stat-label">${k}:</span>
          <span class="stat-value green">${formatRow(s.elements[k], r.elements[k], true)}</span>
        </div>
      `;
    });
  }

  const rsBox = document.getElementById("raceSizeBreakdownList");
  rsBox.innerHTML = "";
  const rsKeys = [...Object.keys(s.sizes), ...Object.keys(s.races)];
  if (rsKeys.length === 0) {
    rsBox.innerHTML = `<div style="color:var(--text-sub); font-size:12px;">(尚未選取體型/種族特化詞條)</div>`;
  } else {
    rsKeys.forEach(k => {
      const fv = s.sizes[k] || s.races[k];
      const rv = r.sizes[k] || r.races[k];
      rsBox.innerHTML += `
        <div class="stat-row">
          <span class="stat-label">${k}:</span>
          <span class="stat-value">${formatRow(fv, rv, true)}</span>
        </div>
      `;
    });
  }
}

function switchDbCategory(cat, btnEl) {
  currentEditorCategory = cat;
  document.querySelectorAll(".db-subtab-btn").forEach(b => b.classList.remove("active"));

  if (btnEl) {
    btnEl.classList.add("active");
  } else {
    const targetBtn = Array.from(document.querySelectorAll(".db-subtab-btn")).find(b => b.getAttribute("onclick")?.includes(cat));
    if (targetBtn) targetBtn.classList.add("active");
  }

  const headerRow = document.getElementById("dbTableHeaderRow");
  if (cat === 'weapon') {
    headerRow.innerHTML = `
      <th style="width: 140px;">詞條代號 (ID)</th>
      <th style="width: 180px;">詞條細部全名</th>
      <th style="width: 90px;">類型</th>
      <th style="width: 120px; background:#1a365d; color:#63b3ed;">雙手基準 (3/3)</th>
      <th style="width: 120px; background:#234e52; color:#4fd1c5;">單手換算 (2/3)</th>
      <th style="width: 120px; background:#44337a; color:#b794f4;">盾/副手換算 (1/3)</th>
      <th style="width: 60px;">操作</th>
    `;
    document.getElementById("dbEditorNotice").innerText = "💡 武器庫【雙手】、【單手】、【盾牌/副手】直接並列顯示。修改【雙手】數值時，單手與盾牌會即時自動換算！";
  } else {
    const titleName = (cat === 'armor') ? '防具基準值 (Lv.1)' : '飾品基準值 (Lv.1)';
    headerRow.innerHTML = `
      <th style="width: 150px;">詞條代號 (ID)</th>
      <th style="width: 200px;">詞條細部全名</th>
      <th style="width: 100px;">類型</th>
      <th style="width: 150px;">${titleName}</th>
      <th style="width: 60px;">操作</th>
    `;
    document.getElementById("dbEditorNotice").innerText = (cat === 'armor')
      ? "💡 防具庫數值適用於盔甲、披風、鞋子，數值皆為 Lv.1 防具標準值。"
      : "💡 飾品庫數值適用於飾品1、飾品2、護符，數值皆為 Lv.1 飾品標準值。";
  }

  initCityEditorDropdown();
}

function initCityEditorDropdown() {
  const select = document.getElementById("editorCitySelect");
  if (!select) return;

  const previousCity = select.value;
  const cities = ACTIVE_DB[currentEditorCategory];

  let targetCity = (previousCity && cities[previousCity]) ? previousCity : null;
  if (!targetCity) {
    targetCity = CITY_ORDER.find(item => cities[item.key] !== undefined)?.key || "prontera";
  }

  select.innerHTML = CITY_ORDER.filter(item => cities[item.key] !== undefined).map(item =>
    `<option value="${item.key}" ${item.key === targetCity ? 'selected' : ''}>${item.name}</option>`
  ).join('');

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
    const partName = currentEditorCategory === 'weapon' ? '⚔️ 武器' : (currentEditorCategory === 'armor' ? '🛡️ 防具' : '💍 飾品');
    noticeEl.innerHTML = `💡 【${city.name}】${partName} 目前共有 <strong>${affixKeys.length} 種</strong> 官方標準附魔詞條。修改雙手數值時單手與盾牌會即時自動換算！`;
  }

  affixKeys.forEach(affixKey => {
    const item = city.affixes[affixKey];
    const tr = document.createElement("tr");

    if (currentEditorCategory === 'weapon') {
      const oneHandVal = (item.base * 2) / 3;
      const shieldVal = item.base / 3;

      tr.innerHTML = `
        <td><input type="text" value="${affixKey}" id="edit_id_${affixKey}" readonly style="opacity:0.7;"></td>
        <td><input type="text" value="${item.name}" id="edit_name_${affixKey}"></td>
        <td>
          <select id="edit_pct_${affixKey}" onchange="updateDerivedWeaponCols('${affixKey}')">
            <option value="true" ${item.isPct ? 'selected' : ''}>百分比 (%)</option>
            <option value="false" ${!item.isPct ? 'selected' : ''}>固定值</option>
          </select>
        </td>
        <td>
          <input type="number" step="0.1" value="${item.base}" id="edit_base_${affixKey}"
                 style="border-color:#3182ce; font-weight:bold;"
                 oninput="updateDerivedWeaponCols('${affixKey}')">
        </td>
        <td class="derived-val" id="col_1h_${affixKey}">${formatNumDisplay(oneHandVal, item.isPct)}</td>
        <td class="derived-val" id="col_shield_${affixKey}">${formatNumDisplay(shieldVal, item.isPct)}</td>
        <td><button onclick="removeAffixRow('${affixKey}')" style="color:var(--accent-red); padding:2px 8px;">刪除</button></td>
      `;
    } else {
      tr.innerHTML = `
        <td><input type="text" value="${affixKey}" id="edit_id_${affixKey}" readonly style="opacity:0.7;"></td>
        <td><input type="text" value="${item.name}" id="edit_name_${affixKey}"></td>
        <td>
          <select id="edit_pct_${affixKey}">
            <option value="true" ${item.isPct ? 'selected' : ''}>百分比 (%)</option>
            <option value="false" ${!item.isPct ? 'selected' : ''}>固定值</option>
          </select>
        </td>
        <td><input type="number" step="0.1" value="${item.base}" id="edit_base_${affixKey}"></td>
        <td><button onclick="removeAffixRow('${affixKey}')" style="color:var(--accent-red); padding:2px 8px;">刪除</button></td>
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

  const col1H = document.getElementById(`col_1h_${affixKey}`);
  const colShield = document.getElementById(`col_shield_${affixKey}`);

  if (col1H) col1H.innerText = formatNumDisplay(oneHandVal, isPct);
  if (colShield) colShield.innerText = formatNumDisplay(shieldVal, isPct);
}

function addNewAffixRow() {
  const cityKey = document.getElementById("editorCitySelect").value;
  const newKey = "custom_" + Date.now().toString().slice(-4);
  ACTIVE_DB[currentEditorCategory][cityKey].affixes[newKey] = {
    name: "自訂新屬性", base: (currentEditorCategory === 'weapon' ? 3.0 : 1.0), isPct: true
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

  Object.keys(city.affixes).forEach(affixKey => {
    const nameEl = document.getElementById(`edit_name_${affixKey}`);
    const pctEl = document.getElementById(`edit_pct_${affixKey}`);
    const baseEl = document.getElementById(`edit_base_${affixKey}`);

    if (nameEl) {
      city.affixes[affixKey].name = nameEl.value;
      city.affixes[affixKey].isPct = (pctEl.value === "true");
      city.affixes[affixKey].base = parseFloat(baseEl.value || 0);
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

function switchTab(tabId, btnEl) {
  document.querySelectorAll(".tab-pane").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));

  const targetPane = document.getElementById(tabId);
  if (targetPane) targetPane.classList.add("active");

  if (btnEl) {
    btnEl.classList.add("active");
  } else {
    const b = Array.from(document.querySelectorAll(".tab-btn")).find(btn => btn.getAttribute("onclick")?.includes(tabId));
    if (b) b.classList.add("active");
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

function applyProfileToUI() {
  document.getElementById("profileName").value = playerProfile.profileName || "預設配裝";
  document.getElementById("baseLv").value = playerProfile.baseLv || 164;
  document.getElementById("jobClass").value = playerProfile.jobClass || "knight_lord";
  document.getElementById("weaponGripMode").value = playerProfile.weaponGrip || "2H";
  document.getElementById("awakenModeSelect").value = playerProfile.awakenMode || "auto";
  document.getElementById("enchantAwakenManualSelect").value = (playerProfile.awakenManualVal !== undefined) ? playerProfile.awakenManualVal.toFixed(2) : "0.90";
  document.getElementById("enchantAwakenManualSelect").style.display = (playerProfile.awakenMode === "manual") ? "inline-block" : "none";

  if (playerProfile.customDb) {
    ACTIVE_DB = playerProfile.customDb;
  } else {
    ACTIVE_DB = JSON.parse(JSON.stringify(DEFAULT_MASTER_DB));
  }

  switchDbCategory('weapon', null);
  renderEnchantSlots();
  updateCalculations();
}

window.onload = function() {
  loadProfile();
};