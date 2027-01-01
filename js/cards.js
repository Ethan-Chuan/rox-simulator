/**
 * ROX 卡片插槽、套卡與卡片覺醒引擎 (Phase 3)
 */

let latestCardTotals = {};
let latestCardTotalsInitialized = false;
let latestCardActiveSuits = [];
let latestCardPartialSuits = [];
let latestCardSpecialEffects = [];
let latestCardBreakdown = {
  equipStats: {},
  awkChecklistStats: {},
  awkOffsetStats: {},
  awkTotalStats: {},
  ownedCount: 0,
  totalPts: 0,
  activeBondTiers: 0,
  activeBondsCount: 0,
};

let cardUiState = {
  subTab: "slots", // "slots" | "awakening"
  awkCategory: "race",
  awkSearch: "",
  expandedBonds: {},
  pickerSlotKey: null,
  pickerSearch: "",
  pickerSource: "all",
  pickerRarity: "all",
  pickerSuitOnly: false,
};

// 卡片覺醒外部補正區預設欄位分組（對齊卡片覺醒最常見的屬性）
const CARD_AWK_OFFSET_GROUPS = [
  {
    key: "six",
    title: "六維素質",
    fields: [
      { key: "str", label: "力量 STR" },
      { key: "agi", label: "敏捷 AGI" },
      { key: "vit", label: "體質 VIT" },
      { key: "int", label: "智力 INT" },
      { key: "dex", label: "靈巧 DEX" },
      { key: "luk", label: "幸運 LUK" },
    ],
  },
  {
    key: "combat",
    title: "核心攻防與副屬性",
    fields: [
      { key: "p_atk", label: "物理攻擊" },
      { key: "m_atk", label: "魔法攻擊" },
      { key: "p_def", label: "物理防禦" },
      { key: "m_def", label: "魔法防禦" },
      { key: "max_hp", label: "最大 HP" },
      { key: "p_pen", label: "物防穿透" },
      { key: "m_pen", label: "魔防穿透" },
      { key: "crit_pts", label: "暴擊" },
      { key: "anti_crit_pts", label: "防暴" },
      { key: "aspd_pts", label: "攻速" },
      { key: "haste_pts", label: "急速" },
      { key: "hit_pts", label: "命中" },
      { key: "flee_pts", label: "閃避" },
      { key: "p_dmg_add", label: "物傷附加" },
      { key: "m_dmg_add", label: "魔傷附加" },
      { key: "p_dmg_reduce", label: "物傷減免" },
      { key: "m_dmg_reduce", label: "魔傷減免" },
      { key: "final_p_dmg", label: "最終物傷 %", isPct: true },
      { key: "final_m_dmg", label: "最終魔傷 %", isPct: true },
    ],
  },
  {
    key: "size_race",
    title: "體型與種族增傷 %",
    fields: [
      { key: "size_large", label: "大體型增傷 %", isPct: true },
      { key: "size_medium", label: "中體型增傷 %", isPct: true },
      { key: "size_small", label: "小體型增傷 %", isPct: true },
      { key: "race_human", label: "人形系增傷 %", isPct: true },
      { key: "race_demon", label: "惡魔系增傷 %", isPct: true },
      { key: "race_undead", label: "不死系增傷 %", isPct: true },
      { key: "race_brute", label: "動物系增傷 %", isPct: true },
      { key: "race_plant", label: "植物系增傷 %", isPct: true },
      { key: "race_insect", label: "昆蟲系增傷 %", isPct: true },
      { key: "race_fish", label: "魚貝系增傷 %", isPct: true },
      { key: "race_angel", label: "天使系增傷 %", isPct: true },
      { key: "race_dragon", label: "龍族系增傷 %", isPct: true },
      { key: "race_formless", label: "無形系增傷 %", isPct: true },
    ],
  },
];

// 自訂額外補正下拉可選屬性清單
const CARD_AWK_CUSTOM_STAT_KEYS = [
  "elem_tgt_fire", "elem_tgt_water", "elem_tgt_wind", "elem_tgt_earth",
  "elem_tgt_poison", "elem_tgt_holy", "elem_tgt_dark", "elem_tgt_ghost",
  "elem_tgt_undead", "elem_tgt_neutral",
  "size_red_large", "size_red_medium", "size_red_small",
  "race_red_human", "race_red_demon", "race_red_undead", "race_red_brute",
  "race_red_plant", "race_red_insect", "race_red_fish", "race_red_angel",
  "race_red_dragon", "race_red_formless",
  "elem_red_fire", "elem_red_water", "elem_red_wind", "elem_red_earth",
  "elem_red_poison", "elem_red_holy", "elem_red_dark", "elem_red_ghost",
  "elem_red_undead", "elem_red_neutral",
  "pvp_final_p_dmg", "pvp_final_m_dmg", "pvp_final_p_reduce", "pvp_final_m_reduce",
  "pvp_p_reduce", "pvp_m_reduce", "pvp_debuff_res", "pvp_debuff_red",
  "p_dmg_add_pct", "m_dmg_add_pct", "elem_dark", "elem_poison",
];

function escapeCardHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createDefaultCardsProfile() {
  const slots = {};
  ALL_CARD_SLOT_KEYS.forEach((k) => {
    slots[k] = null;
  });
  return {
    slots,
    awakening: {
      useChecklist: true,
      ownedCards: {},
      manualOffsets: {},
      customOffsets: [],
    },
  };
}

function ensureCardsProfile() {
  const def = createDefaultCardsProfile();
  if (!playerProfile.cards || typeof playerProfile.cards !== "object" || Array.isArray(playerProfile.cards)) {
    playerProfile.cards = def;
    return;
  }
  const rawSlots =
    playerProfile.cards.slots && typeof playerProfile.cards.slots === "object" && !Array.isArray(playerProfile.cards.slots)
      ? playerProfile.cards.slots
      : {};
  // 遷移舊版單洞 key（如 armor -> armor_1）
  const migrated = Object.assign({}, rawSlots);
  Object.entries(LEGACY_CARD_SLOT_MAP).forEach(([oldKey, newKey]) => {
    if (migrated[oldKey] && !migrated[newKey]) {
      migrated[newKey] = migrated[oldKey];
    }
  });
  const cleanSlots = {};
  ALL_CARD_SLOT_KEYS.forEach((k) => {
    const cid = migrated[k];
    const card = typeof cid === "string" ? CARD_BY_ID[cid] : null;
    cleanSlots[k] = card && card.slot === CARD_SLOT_TYPE_MAP[k] ? card.id : null;
  });
  playerProfile.cards.slots = cleanSlots;

  const rawAwk = playerProfile.cards.awakening;
  if (!rawAwk || typeof rawAwk !== "object" || Array.isArray(rawAwk)) {
    playerProfile.cards.awakening = def.awakening;
  } else {
    const cleanOwned = {};
    if (rawAwk.ownedCards && typeof rawAwk.ownedCards === "object" && !Array.isArray(rawAwk.ownedCards)) {
      Object.keys(rawAwk.ownedCards).forEach((k) => {
        if (rawAwk.ownedCards[k]) cleanOwned[k] = true;
      });
    }
    const cleanManual = {};
    if (rawAwk.manualOffsets && typeof rawAwk.manualOffsets === "object" && !Array.isArray(rawAwk.manualOffsets)) {
      Object.entries(rawAwk.manualOffsets).forEach(([k, v]) => {
        const num = parseFloat(v);
        if (Number.isFinite(num) && num !== 0) cleanManual[k] = num;
      });
    }
    const cleanCustom = [];
    if (Array.isArray(rawAwk.customOffsets)) {
      rawAwk.customOffsets.forEach((row) => {
        if (!row || typeof row !== "object" || typeof row.key !== "string" || !row.key) return;
        const num = parseFloat(row.val);
        if (Number.isFinite(num) && num !== 0) {
          cleanCustom.push({ key: row.key, val: num });
        }
      });
    }
    playerProfile.cards.awakening = {
      useChecklist: rawAwk.useChecklist !== false,
      ownedCards: cleanOwned,
      manualOffsets: cleanManual,
      customOffsets: cleanCustom,
    };
  }
}

function addCardStatToMap(map, key, val) {
  const num = parseFloat(val);
  if (!Number.isFinite(num) || num === 0) return;
  map[key] = Number(((map[key] || 0) + num).toFixed(4));
}

function computeCardTotalsSilent() {
  ensureCardsProfile();
  const cProf = playerProfile.cards;
  const equipStats = {};
  const equippedBySuitId = {};
  const equippedCardsList = [];
  const specialSeen = new Set();
  const specialsOut = [];

  // 1. 統計當前握持模式下所有啟用插槽的卡片基礎屬性與特殊效果
  const activeSlots = getActiveCardSlotsFlat();
  activeSlots.forEach((slotDef) => {
    const cardId = cProf.slots[slotDef.key];
    if (!cardId) return;
    const card = CARD_BY_ID[cardId];
    if (!card) return;

    if (card.suitId) {
      if (!equippedBySuitId[card.suitId]) equippedBySuitId[card.suitId] = new Set();
      equippedBySuitId[card.suitId].add(card.name);
    }
    equippedCardsList.push({ slotLabel: getCardSlotDisplayLabel(slotDef), card });

    Object.entries(card.stats || {}).forEach(([k, v]) => {
      addCardStatToMap(equipStats, k, v);
    });

    if (Array.isArray(card.specials) && card.specials.length > 0) {
      card.specials.forEach((text) => {
        const sig = `${card.id}|${text}`;
        if (!specialSeen.has(sig)) {
          specialSeen.add(sig);
          specialsOut.push({
            cardId: card.id,
            cardName: card.name,
            slotLabel: getCardSlotDisplayLabel(slotDef),
            text,
          });
        }
      });
    }
  });

  // 2. 判定套卡啟動狀態（支援必備 cards 與多選一 anyOf 群組，如馬年年獸 晝 + 3 張夜任選 1）
  const activeSuits = [];
  const partialSuits = [];
  (typeof CARD_SUITS_DATA !== "undefined" ? CARD_SUITS_DATA : []).forEach((suit) => {
    const suitNames = equippedBySuitId[suit.id];
    if (!suitNames) return;

    const reqCards = Array.isArray(suit.cards) ? suit.cards : [];
    const anyOfGroups = Array.isArray(suit.anyOf) ? suit.anyOf : [];
    const totalCount = reqCards.length + anyOfGroups.length;
    if (totalCount === 0) return;

    const matchedReq = reqCards.filter((name) => suitNames.has(name));
    const missingParts = reqCards.filter((name) => !suitNames.has(name));
    let matchedGroups = 0;

    anyOfGroups.forEach((group) => {
      const hit = group.find((name) => suitNames.has(name));
      if (hit) {
        matchedGroups++;
      } else {
        missingParts.push(`${group.join("／")}（任1張）`);
      }
    });

    const matchedCount = matchedReq.length + matchedGroups;
    if (matchedCount === totalCount) {
      activeSuits.push({
        id: suit.id,
        name: suit.name,
        cards: reqCards,
        anyOf: anyOfGroups,
        matchedCount,
        totalCount,
        effect: suit.effect,
      });
    } else if (matchedCount > 0) {
      partialSuits.push({
        id: suit.id,
        name: suit.name,
        cards: reqCards,
        anyOf: anyOfGroups,
        missingParts,
        matchedCount,
        totalCount,
        effect: suit.effect,
      });
    }
  });

  // 3. 計算卡片覺醒（勾選計算值 + 外部補正值）
  const awkChecklistStats = {};
  const awkOffsetStats = {};
  const awkTotalStats = {};
  const awk = cProf.awakening;
  const owned = awk.ownedCards || {};
  let ownedCount = 0;
  let totalPts = 0;
  let activeBondTiers = 0;
  let activeBondsCount = 0;

  if (typeof CARD_AWAKENING_DATA !== "undefined") {
    const albumCards = CARD_AWAKENING_DATA.albumCards || {};
    Object.keys(owned).forEach((cid) => {
      if (!owned[cid]) return;
      const entry = albumCards[cid];
      if (!entry) return;
      ownedCount++;
      totalPts += entry.pts || 0;
      if (awk.useChecklist !== false) {
        Object.entries(entry.stats || {}).forEach(([k, v]) => {
          addCardStatToMap(awkChecklistStats, k, v);
        });
      }
    });

    (CARD_AWAKENING_DATA.bonds || []).forEach((bond) => {
      let bondPts = 0;
      (bond.cardIds || []).forEach((cid) => {
        if (owned[cid] && albumCards[cid]) {
          bondPts += albumCards[cid].pts || 0;
        }
      });
      let reachedInBond = 0;
      (bond.tiers || []).forEach((tier) => {
        if (bondPts >= tier.need) {
          reachedInBond++;
          if (awk.useChecklist !== false) {
            Object.entries(tier.stats || {}).forEach(([k, v]) => {
              addCardStatToMap(awkChecklistStats, k, v);
            });
          }
        }
      });
      if (reachedInBond > 0) {
        activeBondsCount++;
        activeBondTiers += reachedInBond;
      }
    });
  }

  // 外部補正（固定常用欄位 + 自訂額外補正）
  Object.entries(awk.manualOffsets || {}).forEach(([k, v]) => {
    addCardStatToMap(awkOffsetStats, k, v);
  });
  (awk.customOffsets || []).forEach((row) => {
    if (row && row.key) {
      addCardStatToMap(awkOffsetStats, row.key, row.val);
    }
  });

  // 合併覺醒總加成
  Object.entries(awkChecklistStats).forEach(([k, v]) => addCardStatToMap(awkTotalStats, k, v));
  Object.entries(awkOffsetStats).forEach(([k, v]) => addCardStatToMap(awkTotalStats, k, v));

  // 4. 合併全卡片系統總加成（插卡 + 卡片覺醒）
  const combined = {};
  Object.entries(equipStats).forEach(([k, v]) => addCardStatToMap(combined, k, v));
  Object.entries(awkTotalStats).forEach(([k, v]) => addCardStatToMap(combined, k, v));

  latestCardTotals = combined;
  latestCardTotalsInitialized = true;
  latestCardActiveSuits = activeSuits;
  latestCardPartialSuits = partialSuits;
  latestCardSpecialEffects = specialsOut;
  latestCardBreakdown = {
    equipStats,
    awkChecklistStats,
    awkOffsetStats,
    awkTotalStats,
    ownedCount,
    totalPts,
    activeBondTiers,
    activeBondsCount,
  };
}

function notifyCardStatsChanged() {
  computeCardTotalsSilent();
  saveProfile();
  if (typeof renderStatsUI === "function") {
    renderStatsUI();
  }
}

function switchCardSubTab(subTab) {
  cardUiState.subTab = subTab;
  renderCardsUI();
}

function clearCardSlot(slotKey) {
  ensureCardsProfile();
  playerProfile.cards.slots[slotKey] = null;
  notifyCardStatsChanged();
  renderCardsUI();
}

function clearAllCardSlots() {
  ensureCardsProfile();
  Object.keys(playerProfile.cards.slots).forEach((k) => {
    playerProfile.cards.slots[k] = null;
  });
  notifyCardStatsChanged();
  renderCardsUI();
  if (typeof showToast === "function") showToast("已清空全部卡片插槽");
}

function openCardPicker(slotKey) {
  cardUiState.pickerSlotKey = slotKey;
  cardUiState.pickerSearch = "";
  cardUiState.pickerSource = "all";
  cardUiState.pickerRarity = "all";
  cardUiState.pickerSuitOnly = false;
  renderCardPickerModal();
}

function closeCardPicker() {
  cardUiState.pickerSlotKey = null;
  const modal = document.getElementById("cardPickerModal");
  if (modal) modal.style.display = "none";
  if (typeof document !== "undefined" && document.body) {
    document.body.style.overflow = "";
  }
}

if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && cardUiState.pickerSlotKey) {
      closeCardPicker();
    }
  });
}

function selectCardForSlot(cardId) {
  const slotKey = cardUiState.pickerSlotKey;
  if (!slotKey) return;
  ensureCardsProfile();
  playerProfile.cards.slots[slotKey] = cardId;
  closeCardPicker();
  notifyCardStatsChanged();
  renderCardsUI();
}

function onCardPickerFilterChange(field, val) {
  cardUiState[field] = val;
  renderCardPickerList();
}

function getSlotDefByKey(slotKey) {
  const active = getActiveCardSlotsFlat();
  return active.find((s) => s.key === slotKey) || null;
}

function renderCardPickerModal() {
  const modal = document.getElementById("cardPickerModal");
  if (!modal) return;
  const slotDef = getSlotDefByKey(cardUiState.pickerSlotKey);
  if (!slotDef) return;

  const titleEl = document.getElementById("cardPickerTitle");
  if (titleEl) {
    titleEl.textContent = `選擇卡片 — ${getCardSlotDisplayLabel(slotDef)}（${CARD_SLOT_LABELS[slotDef.cardSlot]}卡）`;
  }

  const searchInput = document.getElementById("cardPickerSearch");
  if (searchInput) searchInput.value = cardUiState.pickerSearch;

  const suitChk = document.getElementById("cardPickerSuitOnly");
  if (suitChk) suitChk.checked = cardUiState.pickerSuitOnly;

  renderCardPickerFilterChips();
  renderCardPickerList();
  modal.style.display = "flex";
  if (typeof document !== "undefined" && document.body) {
    document.body.style.overflow = "hidden";
  }
}

function renderCardPickerFilterChips() {
  const srcContainer = document.getElementById("cardPickerSourceChips");
  if (srcContainer) {
    const sources = [
      { key: "all", label: "全部來源" },
      { key: "mvp", label: "MVP" },
      { key: "mini", label: "MINI" },
      { key: "instance", label: "副本BOSS" },
      { key: "event", label: "活動限定" },
      { key: "normal", label: "一般魔物" },
    ];
    srcContainer.innerHTML = sources
      .map(
        (s) =>
          `<button type="button" class="card-filter-chip ${cardUiState.pickerSource === s.key ? "active" : ""}" onclick="onCardPickerFilterChange('pickerSource','${s.key}');renderCardPickerFilterChips();">${s.label}</button>`
      )
      .join("");
  }

  const rarContainer = document.getElementById("cardPickerRarityChips");
  if (rarContainer) {
    const rarities = [
      { key: "all", label: "全部品質" },
      { key: "gold", label: "金卡" },
      { key: "blue", label: "藍卡" },
      { key: "white", label: "白卡" },
    ];
    rarContainer.innerHTML = rarities
      .map(
        (r) =>
          `<button type="button" class="card-filter-chip ${cardUiState.pickerRarity === r.key ? "active" : ""}" onclick="onCardPickerFilterChange('pickerRarity','${r.key}');renderCardPickerFilterChips();">${r.label}</button>`
      )
      .join("");
  }
}

function renderCardPickerList() {
  const listEl = document.getElementById("cardPickerList");
  const countEl = document.getElementById("cardPickerCount");
  if (!listEl) return;
  const slotDef = getSlotDefByKey(cardUiState.pickerSlotKey);
  if (!slotDef) return;

  const pool = CARDS_BY_SLOT[slotDef.cardSlot] || [];
  const kw = (cardUiState.pickerSearch || "").trim().toLowerCase();
  const currentId = playerProfile.cards.slots[slotDef.key];

  const filtered = pool.filter((card) => {
    if (cardUiState.pickerSource !== "all" && card.source !== cardUiState.pickerSource) return false;
    if (cardUiState.pickerRarity !== "all" && card.rarity !== cardUiState.pickerRarity) return false;
    if (cardUiState.pickerSuitOnly && !card.suitId) return false;
    if (kw) {
      const statStr = Object.entries(card.stats || {})
        .map(([k, v]) => formatCardStatValue(k, v))
        .join(" ");
      const suitName = card.suitId && CARD_SUIT_BY_ID[card.suitId] ? CARD_SUIT_BY_ID[card.suitId].name : "";
      const hay = `${card.name} ${card.monster || ""} ${statStr} ${(card.specials || []).join(" ")} ${suitName}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });

  if (countEl) {
    countEl.textContent = `符合 ${filtered.length} / ${pool.length} 張`;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="card-empty-hint">找不到符合條件的卡片</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((card) => {
      const rarMeta = CARD_RARITY_META[card.rarity] || CARD_RARITY_META.blue;
      const srcMeta = CARD_SOURCE_META[card.source] || CARD_SOURCE_META.normal;
      const isSelected = currentId === card.id;
      const statPills = Object.entries(card.stats || {})
        .map(([k, v]) => `<span class="card-stat-pill">${escapeCardHtml(formatCardStatValue(k, v))}</span>`)
        .join("");
      const suitBadge =
        card.suitId && CARD_SUIT_BY_ID[card.suitId]
          ? `<span class="card-tag card-tag-suit">套卡：${escapeCardHtml(CARD_SUIT_BY_ID[card.suitId].name)}</span>`
          : "";
      const specBadge =
        card.specials && card.specials.length > 0
          ? `<div class="card-special-line">★ ${escapeCardHtml(card.specials[0].slice(0, 90))}${card.specials[0].length > 90 ? "…" : ""}</div>`
          : "";
      const subInfo = card.lv > 0 ? `${card.monster} (Lv.${card.lv})` : card.monster || "";

      return `
        <div class="card-picker-item ${isSelected ? "selected" : ""}" data-card-id="${escapeCardHtml(card.id)}" onclick="selectCardForSlot(this.dataset.cardId)">
          <div class="card-picker-item-head">
            <div class="card-picker-item-title">
              <span class="card-badge ${rarMeta.badgeClass}">${rarMeta.label}</span>
              <span class="card-badge ${srcMeta.badgeClass}">${srcMeta.label}</span>
              <strong>${escapeCardHtml(card.name)}</strong>
            </div>
            <span class="card-picker-sub">${escapeCardHtml(subInfo)}</span>
          </div>
          <div class="card-stat-pills">${statPills}${suitBadge}</div>
          ${specBadge}
        </div>
      `;
    })
    .join("");
}

// === 卡片覺醒操作 ===
function onCardAwkToggleChecklist(checked) {
  ensureCardsProfile();
  playerProfile.cards.awakening.useChecklist = !!checked;
  notifyCardStatsChanged();
  renderCardsUI();
}

function onCardAwkManualOffsetChange(statKey, rawVal) {
  ensureCardsProfile();
  const num = parseFloat(rawVal);
  if (!Number.isFinite(num) || num === 0) {
    delete playerProfile.cards.awakening.manualOffsets[statKey];
  } else {
    playerProfile.cards.awakening.manualOffsets[statKey] = num;
  }
  notifyCardStatsChanged();
  // 局部更新該欄位實際生效值與右側/頂部摘要，不重繪輸入框避免失焦
  const effEl = document.getElementById(`cardAwkEff_${statKey}`);
  if (effEl) {
    const eff = latestCardBreakdown.awkTotalStats[statKey] || 0;
    const meta = getCardStatMeta(statKey);
    effEl.textContent = `${eff >= 0 ? "+" : ""}${Number.isInteger(eff) ? eff : eff.toFixed(2).replace(/\.?0+$/, "")}${meta.isPct ? "%" : ""}`;
  }
  renderCardSummarySidebar();
}

function addCardAwkCustomOffset() {
  ensureCardsProfile();
  const keySel = document.getElementById("cardAwkCustomKeySel");
  const valInp = document.getElementById("cardAwkCustomValInp");
  if (!keySel || !valInp) return;
  const key = keySel.value;
  const val = parseFloat(valInp.value);
  if (!key || !Number.isFinite(val) || val === 0) return;
  playerProfile.cards.awakening.customOffsets.push({ key, val });
  valInp.value = "";
  notifyCardStatsChanged();
  renderCardsUI();
}

function removeCardAwkCustomOffset(idx) {
  ensureCardsProfile();
  playerProfile.cards.awakening.customOffsets.splice(idx, 1);
  notifyCardStatsChanged();
  renderCardsUI();
}

function clearCardAwkManualOffsets() {
  ensureCardsProfile();
  playerProfile.cards.awakening.manualOffsets = {};
  playerProfile.cards.awakening.customOffsets = [];
  notifyCardStatsChanged();
  renderCardsUI();
  if (typeof showToast === "function") showToast("已重置覺醒外部補正");
}

function switchCardAwkCategory(catKey) {
  cardUiState.awkCategory = catKey;
  renderCardsUI();
}

function onCardAwkSearchInput(val) {
  cardUiState.awkSearch = val;
  renderCardAwkBondsList();
}

function toggleCardAwkBondExpand(bondId) {
  cardUiState.expandedBonds[bondId] = !cardUiState.expandedBonds[bondId];
  renderCardAwkBondsList();
}

function toggleCardAwkOwnedCard(cardId) {
  ensureCardsProfile();
  const owned = playerProfile.cards.awakening.ownedCards;
  if (owned[cardId]) {
    delete owned[cardId];
  } else {
    owned[cardId] = true;
  }
  notifyCardStatsChanged();
  renderCardsUI();
}

function setCardAwkBondAll(bondId, selectAll) {
  ensureCardsProfile();
  const bond = (CARD_AWAKENING_DATA.bonds || []).find((b) => b.id === bondId);
  if (!bond) return;
  const owned = playerProfile.cards.awakening.ownedCards;
  (bond.cardIds || []).forEach((cid) => {
    if (selectAll) owned[cid] = true;
    else delete owned[cid];
  });
  notifyCardStatsChanged();
  renderCardsUI();
}

function onCardHandModeChange(newMode) {
  if (typeof setEquipHandMode === "function") {
    setEquipHandMode(newMode);
  } else if (typeof onWeaponModeChange === "function") {
    onWeaponModeChange(newMode);
  } else {
    playerProfile.weaponGrip = newMode;
    notifyCardStatsChanged();
    renderCardsUI();
  }
}

function getCardJobWeaponRule() {
  if (typeof getJobWeaponRule !== "function" || typeof JOB_DATABASE === "undefined") return null;
  const jobId =
    (typeof document !== "undefined" && document.getElementById("jobClass")?.value) ||
    playerProfile.jobClass ||
    JOB_DATABASE[0].id;
  const jobInfo = JOB_DATABASE.find((j) => j.id === jobId) || JOB_DATABASE[0];
  return getJobWeaponRule(jobInfo);
}

// === 主渲染入口 ===
function renderCardsUI() {
  ensureCardsProfile();
  computeCardTotalsSilent();

  const root = document.getElementById("tabCards");
  if (!root) return;

  const isSlots = cardUiState.subTab === "slots";
  const activeSlots = getActiveCardSlotsFlat();
  const equippedCount = activeSlots.filter((s) => !!playerProfile.cards.slots[s.key]).length;
  const totalSlotsCount = activeSlots.length;
  const bd = latestCardBreakdown;

  const grip = playerProfile.weaponGrip || "2H";
  const jobRule = getCardJobWeaponRule();
  const filterEnabled = !playerProfile.equip || playerProfile.equip.jobFilterEnabled !== false;
  const isGripDisabled = (mode) => (filterEnabled && jobRule ? !jobRule.allowedGrips.includes(mode) : false);

  const gripSelectorHtml = isSlots
    ? `
      <div class="card-grip-bar">
        <strong>⚔️ 武器握持模式：</strong>
        <select id="cardHandModeSelect" onchange="onCardHandModeChange(this.value)">
          <option value="2H" ${grip === "2H" ? "selected" : ""} ${isGripDisabled("2H") ? "disabled" : ""}>雙手武器（主手 5 洞／副手鎖定）</option>
          <option value="1H_SHIELD" ${grip === "1H_SHIELD" ? "selected" : ""} ${isGripDisabled("1H_SHIELD") ? "disabled" : ""}>單手武器（3 洞）+ 盾牌（2 洞）</option>
          <option value="DUAL_DAGGER" ${grip === "DUAL_DAGGER" ? "selected" : ""} ${isGripDisabled("DUAL_DAGGER") ? "disabled" : ""}>雙持短劍（主手 3 洞 + 副手 3 洞）</option>
        </select>
      </div>
    `
    : "";

  root.innerHTML = `
    <div class="control-bar card-top-bar">
      <div class="card-subtabs">
        <button type="button" class="card-subtab-btn ${isSlots ? "active" : ""}" onclick="switchCardSubTab('slots')">
          🃏 裝備與時裝插卡 <span class="card-subtab-count">${equippedCount}/${totalSlotsCount}</span>
        </button>
        <button type="button" class="card-subtab-btn ${!isSlots ? "active" : ""}" onclick="switchCardSubTab('awakening')">
          ✨ 卡片覺醒與典藏 <span class="card-subtab-count">${bd.totalPts} 點</span>
        </button>
      </div>
      ${gripSelectorHtml}
      <div class="card-top-actions">
        <button type="button" class="card-info-icon" title="武器洞數依職業與握持模式自動切換（雙手主手 5 洞且副手鎖定／單手 3+盾 2 洞／雙短劍 3+3 洞），與裝備鍛造庫同步；防具與飾品各 2 洞；時裝 6 部位各 2 洞（頭/眼/嘴吃頭飾卡，背/尾/時裝吃背飾卡）。" onclick="if(typeof showToast==='function')showToast(this.title)">i</button>
        ${
          isSlots
            ? `<button type="button" class="btn-sm" onclick="clearAllCardSlots()">清空插槽</button>`
            : `<label class="card-inline-toggle">
                <input type="checkbox" ${playerProfile.cards.awakening.useChecklist !== false ? "checked" : ""} onchange="onCardAwkToggleChecklist(this.checked)" />
                啟用勾選計算
              </label>
              <button type="button" class="btn-sm" onclick="clearCardAwkManualOffsets()">重置補正</button>`
        }
      </div>
    </div>

    <div class="equip-main-layout">
      <div id="cardsMainContent" class="cards-main-col"></div>
      <aside class="sidebar-panel">
        <div class="panel-header">
          <span>🃏 卡片系統匯總</span>
        </div>
        <div id="cardSummaryContent"></div>
      </aside>
    </div>

    <!-- 選卡彈窗 -->
    <div id="cardPickerModal" class="card-modal-backdrop" style="display:none" onclick="if(event.target===this)closeCardPicker()">
      <div class="card-modal-box">
        <div class="card-modal-header">
          <strong id="cardPickerTitle">選擇卡片</strong>
          <button type="button" class="btn-sm" onclick="closeCardPicker()">✕ 關閉</button>
        </div>
        <div class="card-modal-filters">
          <input id="cardPickerSearch" type="text" class="card-search-input" placeholder="搜尋卡名、魔物、屬性（如：穿透、暴傷、火屬性、Hello Kitty）" oninput="onCardPickerFilterChange('pickerSearch', this.value)" />
          <div class="card-filter-row">
            <div id="cardPickerSourceChips" class="card-chip-group"></div>
          </div>
          <div class="card-filter-row card-filter-row-between">
            <div id="cardPickerRarityChips" class="card-chip-group"></div>
            <div class="card-filter-right">
              <label class="card-inline-toggle">
                <input id="cardPickerSuitOnly" type="checkbox" onchange="onCardPickerFilterChange('pickerSuitOnly', this.checked)" />
                只看有套卡
              </label>
              <span id="cardPickerCount" class="card-picker-count"></span>
            </div>
          </div>
        </div>
        <div id="cardPickerList" class="card-picker-list"></div>
      </div>
    </div>
  `;

  if (isSlots) {
    renderCardSlotsView();
  } else {
    renderCardAwakeningView();
  }
  renderCardSummarySidebar();
}

function renderCardSlotsView() {
  const container = document.getElementById("cardsMainContent");
  if (!container) return;

  const sections = getActiveCardSections();

  container.innerHTML = sections
    .map((sec) => {
      const piecesHtml = sec.pieces
        .map((piece) => {
          if (piece.isLocked) {
            return `
              <div class="card-piece-box is-locked">
                <div class="card-piece-head">
                  <strong>${escapeCardHtml(piece.pieceName)}</strong>
                  <span class="badge badge-manual">雙手鎖定中</span>
                </div>
                <div class="eq-locked-msg">${escapeCardHtml(piece.lockedMsg || "主手已選「雙手武器模式」，副手自動停用。")}</div>
              </div>
            `;
          }

          const filledCnt = piece.slots.filter((s) => !!playerProfile.cards.slots[s.key]).length;
          const slotRowsHtml = piece.slots
            .map((slotDef) => {
              const cardId = playerProfile.cards.slots[slotDef.key];
              const card = cardId ? CARD_BY_ID[cardId] : null;

              if (!card) {
                return `
                  <div class="card-hole-row empty">
                    <span class="card-hole-idx">${escapeCardHtml(slotDef.label)}</span>
                    <button type="button" class="card-hole-pick-btn" onclick="openCardPicker('${slotDef.key}')">+ 選擇${CARD_SLOT_LABELS[slotDef.cardSlot]}卡</button>
                  </div>
                `;
              }

              const rarMeta = CARD_RARITY_META[card.rarity] || CARD_RARITY_META.blue;
              const srcMeta = CARD_SOURCE_META[card.source] || CARD_SOURCE_META.normal;
              const statPills = Object.entries(card.stats || {})
                .map(([k, v]) => `<span class="card-stat-pill">${escapeCardHtml(formatCardStatValue(k, v))}</span>`)
                .join("");
              const suitBadge =
                card.suitId && CARD_SUIT_BY_ID[card.suitId]
                  ? `<span class="card-slot-suit-tag">套卡：${escapeCardHtml(CARD_SUIT_BY_ID[card.suitId].name)}</span>`
                  : "";
              const specHtml =
                card.specials && card.specials.length > 0
                  ? `<div class="card-special-line">★ ${escapeCardHtml(card.specials.join(" / "))}</div>`
                  : "";

              return `
                <div class="card-hole-row filled card-border-${card.rarity}">
                  <div class="card-hole-top">
                    <div class="card-slot-name-row">
                      <span class="card-hole-idx">${escapeCardHtml(slotDef.label)}</span>
                      <span class="card-badge ${rarMeta.badgeClass}">${rarMeta.label}</span>
                      <span class="card-badge ${srcMeta.badgeClass}">${srcMeta.label}</span>
                      <strong class="card-slot-cardname">${escapeCardHtml(card.name)}</strong>
                    </div>
                    <div class="card-slot-btns">
                      <button type="button" class="btn-xs" onclick="openCardPicker('${slotDef.key}')">換</button>
                      <button type="button" class="btn-xs btn-danger-ghost" onclick="clearCardSlot('${slotDef.key}')">✕</button>
                    </div>
                  </div>
                  <div class="card-stat-pills">${statPills}${suitBadge}</div>
                  ${specHtml}
                </div>
              `;
            })
            .join("");

          const activeWeaponCls = piece.isWeaponActive ? " is-active-weapon" : "";
          return `
            <div class="card-piece-box${activeWeaponCls}">
              <div class="card-piece-head">
                <strong>${escapeCardHtml(piece.pieceName)}</strong>
                <span class="card-slot-type">${CARD_SLOT_LABELS[piece.cardSlot]}卡 · ${filledCnt}/${piece.slots.length} 洞</span>
              </div>
              <div class="card-holes-list">${slotRowsHtml}</div>
            </div>
          `;
        })
        .join("");

      const gridClass = sec.key === "weapon" ? "card-pieces-grid card-weapon-grid" : "card-pieces-grid";
      return `
        <section class="card-slot-section">
          <div class="card-section-title">${escapeCardHtml(sec.title)}</div>
          <div class="${gridClass}">${piecesHtml}</div>
        </section>
      `;
    })
    .join("");
}

function renderCardAwakeningView() {
  const container = document.getElementById("cardsMainContent");
  if (!container) return;

  const awk = playerProfile.cards.awakening;
  const bd = latestCardBreakdown;

  // 1. 外部補正區 HTML
  const offsetGroupsHtml = CARD_AWK_OFFSET_GROUPS.map((grp) => {
    const rowsHtml = grp.fields
      .map((f) => {
        const chkVal = bd.awkChecklistStats[f.key] || 0;
        const manVal = awk.manualOffsets[f.key] || "";
        const effVal = bd.awkTotalStats[f.key] || 0;
        const unit = f.isPct ? "%" : "";
        const fmtNum = (n) => `${n >= 0 ? "+" : ""}${Number.isInteger(n) ? n : n.toFixed(2).replace(/\.?0+$/, "")}${unit}`;
        return `
          <div class="card-awk-offset-row">
            <span class="card-awk-field-label">${escapeCardHtml(f.label)}</span>
            <span class="card-awk-chk-val" title="勾選計算值">${fmtNum(chkVal)}</span>
            <input type="number" step="any" class="card-awk-input" placeholder="補正" value="${escapeCardHtml(manVal)}" oninput="onCardAwkManualOffsetChange('${f.key}', this.value)" />
            <span id="cardAwkEff_${f.key}" class="card-awk-eff-val" title="實際生效（勾選+補正）">${fmtNum(effVal)}</span>
          </div>
        `;
      })
      .join("");

    return `
      <div class="card-awk-offset-group">
        <div class="card-awk-group-title">${grp.title}</div>
        <div class="card-awk-offset-grid">${rowsHtml}</div>
      </div>
    `;
  }).join("");

  const customOptsHtml = CARD_AWK_CUSTOM_STAT_KEYS.map((k) => {
    const meta = getCardStatMeta(k);
    return `<option value="${k}">${escapeCardHtml(meta.label)}${meta.isPct ? " (%)" : ""}</option>`;
  }).join("");

  const customListHtml = (awk.customOffsets || [])
    .map(
      (row, idx) => `
      <span class="card-custom-offset-pill">
        ${escapeCardHtml(formatCardStatValue(row.key, row.val))}
        <button type="button" class="card-pill-del" onclick="removeCardAwkCustomOffset(${idx})" title="移除">×</button>
      </span>
    `
    )
    .join("");

  // 2. 6 大分類羈絆 Tabs
  const cats = (typeof CARD_AWAKENING_DATA !== "undefined" && CARD_AWAKENING_DATA.categories) || [];
  const catTabsHtml = cats
    .map((c) => {
      const cnt = (CARD_AWAKENING_DATA.bonds || []).filter((b) => b.category === c.key).length;
      return `<button type="button" class="card-filter-chip ${cardUiState.awkCategory === c.key ? "active" : ""}" onclick="switchCardAwkCategory('${c.key}')">${escapeCardHtml(c.label)} (${cnt})</button>`;
    })
    .join("");

  container.innerHTML = `
    <div class="card-awk-kpi-row">
      <div class="card-awk-kpi"><span>已收錄卡片</span><strong>${bd.ownedCount} / ${Object.keys(CARD_AWAKENING_DATA.albumCards || {}).length}</strong></div>
      <div class="card-awk-kpi"><span>總典藏值</span><strong>${bd.totalPts}</strong></div>
      <div class="card-awk-kpi"><span>已觸發羈絆</span><strong>${bd.activeBondsCount} 組 (${bd.activeBondTiers} 階)</strong></div>
    </div>

    <section class="card-awk-panel">
      <div class="card-section-title">
        <span>⚡ 卡片覺醒外部補正區</span>
        <span class="card-awk-formula-hint">勾選值 + 外部補正 = 實際生效</span>
        <button type="button" class="card-info-icon" title="不想逐張勾選卡片時，可直接輸入遊戲內卡片覺醒面板數值。系統會自動將「勾選計算值 + 外部補正值」合併計入人物屬性。" onclick="if(typeof showToast==='function')showToast(this.title)">i</button>
      </div>
      ${offsetGroupsHtml}
      <div class="card-awk-custom-bar">
        <select id="cardAwkCustomKeySel">${customOptsHtml}</select>
        <input id="cardAwkCustomValInp" type="number" step="any" placeholder="數值" />
        <button type="button" class="btn-primary btn-sm" onclick="addCardAwkCustomOffset()">+ 新增補正</button>
      </div>
      ${customListHtml ? `<div class="card-custom-offset-list">${customListHtml}</div>` : ""}
    </section>

    <section class="card-awk-panel">
      <div class="card-section-title">
        <span>📚 卡片羈絆與典藏勾選（6 大分類）</span>
        <button type="button" class="card-info-icon" title="依 RXX 分類收錄種族、屬性、體型、系列、地區、星卡羈絆共 121 組。勾選單張卡片會同時計入該卡存入屬性與所有對應羈絆典藏值。" onclick="if(typeof showToast==='function')showToast(this.title)">i</button>
      </div>
      <div class="card-awk-bond-toolbar">
        <div class="card-chip-group">${catTabsHtml}</div>
        <input type="text" class="card-search-input card-awk-search" placeholder="搜尋羈絆或卡片名稱" value="${escapeCardHtml(cardUiState.awkSearch)}" oninput="onCardAwkSearchInput(this.value)" />
      </div>
      <div id="cardAwkBondsList" class="card-awk-bonds-list"></div>
    </section>
  `;

  renderCardAwkBondsList();
}

function renderCardAwkBondsList() {
  const listEl = document.getElementById("cardAwkBondsList");
  if (!listEl || typeof CARD_AWAKENING_DATA === "undefined") return;

  const owned = playerProfile.cards.awakening.ownedCards || {};
  const albumCards = CARD_AWAKENING_DATA.albumCards || {};
  const kw = (cardUiState.awkSearch || "").trim().toLowerCase();

  const bonds = (CARD_AWAKENING_DATA.bonds || []).filter((b) => {
    if (!kw && b.category !== cardUiState.awkCategory) return false;
    if (kw) {
      if (b.name.toLowerCase().includes(kw)) return true;
      return (b.cardIds || []).some((cid) => {
        const ac = albumCards[cid];
        return ac && ac.name.toLowerCase().includes(kw);
      });
    }
    return true;
  });

  if (bonds.length === 0) {
    listEl.innerHTML = `<div class="card-empty-hint">找不到符合條件的羈絆</div>`;
    return;
  }

  listEl.innerHTML = bonds
    .map((bond) => {
      let curPts = 0;
      let checkedCnt = 0;
      (bond.cardIds || []).forEach((cid) => {
        if (owned[cid] && albumCards[cid]) {
          curPts += albumCards[cid].pts || 0;
          checkedCnt++;
        }
      });

      const pct = bond.totalPts > 0 ? Math.min(100, Math.round((curPts / bond.totalPts) * 100)) : 0;
      const isExpanded = !!cardUiState.expandedBonds[bond.id];

      const tiersHtml = (bond.tiers || [])
        .map((t) => {
          const active = curPts >= t.need;
          return `<span class="card-tier-pill ${active ? "active" : ""}" title="${escapeCardHtml((t.labels || []).join("、"))}">${t.need}點：${escapeCardHtml((t.labels || []).join(" / "))}</span>`;
        })
        .join("");

      let cardsChecklistHtml = "";
      if (isExpanded) {
        const items = (bond.cardIds || [])
          .map((cid) => {
            const ac = albumCards[cid];
            if (!ac) return "";
            const isChecked = !!owned[cid];
            const statTxt = Object.entries(ac.stats || {})
              .map(([k, v]) => formatCardStatValue(k, v))
              .join(" ");
            return `
              <label class="card-awk-card-item ${isChecked ? "checked" : ""}">
                <input type="checkbox" ${isChecked ? "checked" : ""} onchange="toggleCardAwkOwnedCard('${cid}')" />
                <span class="card-awk-card-name">${escapeCardHtml(ac.name)}</span>
                <span class="card-awk-card-pts">+${ac.pts}點</span>
                <span class="card-awk-card-stat">${escapeCardHtml(statTxt)}</span>
              </label>
            `;
          })
          .join("");
        cardsChecklistHtml = `<div class="card-awk-card-grid">${items}</div>`;
      }

      return `
        <div class="card-bond-card ${curPts > 0 ? "has-progress" : ""}">
          <div class="card-bond-head" onclick="toggleCardAwkBondExpand('${bond.id}')">
            <div class="card-bond-title">
              <span>${isExpanded ? "▼" : "▶"}</span>
              <strong>${escapeCardHtml(bond.name)}</strong>
              <span class="card-bond-pts">${curPts} / ${bond.totalPts} 點（${checkedCnt}/${bond.cardIds.length} 張）</span>
            </div>
            <div class="card-bond-actions" onclick="event.stopPropagation()">
              <button type="button" class="btn-xs" onclick="setCardAwkBondAll('${bond.id}', true)">全選</button>
              <button type="button" class="btn-xs" onclick="setCardAwkBondAll('${bond.id}', false)">清空</button>
            </div>
          </div>
          <div class="card-bond-bar"><div class="card-bond-bar-fill" style="width:${pct}%"></div></div>
          <div class="card-tier-list">${tiersHtml}</div>
          ${cardsChecklistHtml}
        </div>
      `;
    })
    .join("");
}

function renderCardSummarySidebar() {
  const el = document.getElementById("cardSummaryContent");
  if (!el) return;

  const bd = latestCardBreakdown;

  const renderStatRows = (statMap) => {
    const entries = Object.entries(statMap || {}).filter(([, v]) => Number.isFinite(v) && v !== 0);
    if (entries.length === 0) return `<div class="card-summary-empty">尚未啟用</div>`;
    return entries
      .map(([k, v]) => {
        const meta = getCardStatMeta(k);
        const cleanLabel = meta.label.replace(/\s*%$/, "");
        const sign = v >= 0 ? "+" : "";
        const valStr = `${sign}${Number.isInteger(v) ? v : v.toFixed(2).replace(/\.?0+$/, "")}${meta.isPct ? "%" : ""}`;
        return `<div class="stat-row"><span class="stat-label">${escapeCardHtml(cleanLabel)}</span><span class="stat-value green">${valStr}</span></div>`;
      })
      .join("");
  };

  // 套卡狀態
  let suitsHtml = "";
  if (latestCardActiveSuits.length === 0 && latestCardPartialSuits.length === 0) {
    suitsHtml = `<div class="card-summary-empty">尚未觸發任何套卡</div>`;
  } else {
    suitsHtml += latestCardActiveSuits
      .map(
        (s) => `
        <div class="card-suit-summary active">
          <div class="card-suit-summary-head">
            <strong>✅ ${escapeCardHtml(s.name)}</strong>
            <span>${s.matchedCount}/${s.totalCount}</span>
          </div>
          <div class="card-suit-summary-desc">${escapeCardHtml(s.effect)}</div>
        </div>
      `
      )
      .join("");
    suitsHtml += latestCardPartialSuits
      .map(
        (s) => `
        <div class="card-suit-summary partial">
          <div class="card-suit-summary-head">
            <strong>⏳ ${escapeCardHtml(s.name)}</strong>
            <span>${s.matchedCount}/${s.totalCount}</span>
          </div>
          <div class="card-suit-summary-missing">尚缺：${escapeCardHtml((s.missingParts || []).join("、"))}</div>
        </div>
      `
      )
      .join("");
  }

  // 卡片特殊效果
  const specialsHtml =
    latestCardSpecialEffects.length === 0
      ? `<div class="card-summary-empty">無特殊詞條</div>`
      : latestCardSpecialEffects
          .map(
            (sp) => `
          <div class="card-special-summary-item">
            <strong>[${escapeCardHtml(sp.slotLabel)}] ${escapeCardHtml(sp.cardName)}</strong>
            <div>${escapeCardHtml(sp.text)}</div>
          </div>
        `
          )
          .join("");

  el.innerHTML = `
    <div class="card-summary-block">
      <div class="card-summary-title">📌 插卡屬性總計</div>
      ${renderStatRows(bd.equipStats)}
    </div>
    <div class="card-summary-block">
      <div class="card-summary-title">✨ 套卡效果 (${latestCardActiveSuits.length} 組啟動)</div>
      ${suitsHtml}
    </div>
    <div class="card-summary-block">
      <div class="card-summary-title">★ 卡片特殊效果 (${latestCardSpecialEffects.length})</div>
      ${specialsHtml}
    </div>
    <div class="card-summary-block">
      <div class="card-summary-title">📚 卡片覺醒總計（勾選 + 外部補正）</div>
      ${renderStatRows(bd.awkTotalStats)}
    </div>
  `;
}
