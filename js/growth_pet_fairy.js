/**
 * ROX 養成系統擴充模組 (Phase 4B: 寵物與寵物覺醒 / 精靈布陣、精通與覺醒羈絆)
 * 掛載於 js/growth.js 的子分頁與總匯總計算中。
 */

function createDefaultPetFairyProfile() {
  const petSlots = Array.from({ length: (typeof PET_DB !== "undefined" && PET_DB.slotCount) || 6 }, () => ({
    petId: "",
    star: 5,
  }));
  const rollSkills = Array.from({ length: (typeof PET_DB !== "undefined" && PET_DB.maxRollSkills) || 4 }, () => ({
    skillId: "",
    level: 9,
  }));
  const formationSlots = Array.from(
    { length: (typeof FAIRY_DB !== "undefined" && FAIRY_DB.formationSlotCount) || 4 },
    () => ({ fairyId: "", star: 1 }),
  );
  const awakeningSlots = Array.from(
    { length: (typeof FAIRY_DB !== "undefined" && FAIRY_DB.awakeningSlotCount) || 10 },
    () => ({ fairyId: "", star: 0 }),
  );
  return {
    includePet: true,
    includeFairy: true,
    pet: {
      slots: petSlots,
      rollSkills,
      awakeningMode: "auto", // "auto" | "manual"
      manualStage: 0,
      applyAwakeningToStats: false,
      stats: {},
      customOffsets: {},
    },
    fairy: {
      formationSlots,
      awakeningSlots,
      includeBonds: true,
      includeSeason: true,
      seasonLabel: "本賽季",
      seasonStats: {},
      seasonCustomOffsets: {},
    },
  };
}

function sanitizeWhitelistedNumberMap(src, allowedSet) {
  const out = {};
  if (!src || typeof src !== "object" || Array.isArray(src)) return out;
  Object.keys(src).forEach((k) => {
    if (allowedSet && !allowedSet.has(k)) return;
    const v = parseFloat(src[k]);
    if (Number.isFinite(v) && v !== 0) out[k] = v;
  });
  return out;
}

function ensurePetFairyProfile(g) {
  const def = createDefaultPetFairyProfile();
  g.includePet = g.includePet !== false;
  g.includeFairy = g.includeFairy !== false;

  const dictKeySet = new Set(
    typeof STAT_DICT !== "undefined" && Array.isArray(STAT_DICT) ? STAT_DICT.map((d) => d.key) : [],
  );
  if (typeof EXTRA_STAT_LABEL_MAP !== "undefined") {
    Object.keys(EXTRA_STAT_LABEL_MAP).forEach((k) => dictKeySet.add(k));
  }

  // 1. 寵物清理
  if (!g.pet || typeof g.pet !== "object" || Array.isArray(g.pet)) {
    g.pet = def.pet;
  } else {
    const slotCount = (typeof PET_DB !== "undefined" && PET_DB.slotCount) || 6;
    const maxStar = (typeof PET_DB !== "undefined" && PET_DB.maxStar) || 9;
    const validPetIds = new Set(
      typeof PET_DB !== "undefined" && Array.isArray(PET_DB.pets) ? PET_DB.pets.map((p) => p.id) : [],
    );
    const rawSlots = Array.isArray(g.pet.slots) ? g.pet.slots : [];
    const usedPets = new Set();
    const cleanSlots = [];
    for (let i = 0; i < slotCount; i++) {
      const r = rawSlots[i] && typeof rawSlots[i] === "object" ? rawSlots[i] : {};
      let pid = typeof r.petId === "string" && validPetIds.has(r.petId) ? r.petId : "";
      if (pid && usedPets.has(pid)) pid = "";
      if (pid) usedPets.add(pid);
      const st = parseInt(r.star, 10);
      cleanSlots.push({
        petId: pid,
        star: Number.isFinite(st) ? Math.min(maxStar, Math.max(1, st)) : 5,
      });
    }
    g.pet.slots = cleanSlots;

    // 寵物洗鍊技能（最多 4 格）
    const maxRoll = (typeof PET_DB !== "undefined" && PET_DB.maxRollSkills) || 4;
    const validSkillIds = new Set(
      typeof PET_DB !== "undefined" && Array.isArray(PET_DB.skills) ? PET_DB.skills.map((s) => s.id) : [],
    );
    const rawRoll = Array.isArray(g.pet.rollSkills) ? g.pet.rollSkills : [];
    const usedSkills = new Set();
    const cleanRoll = [];
    for (let i = 0; i < maxRoll; i++) {
      const r = rawRoll[i] && typeof rawRoll[i] === "object" ? rawRoll[i] : {};
      let sid = typeof r.skillId === "string" && validSkillIds.has(r.skillId) ? r.skillId : "";
      if (sid && usedSkills.has(sid)) sid = "";
      if (sid) usedSkills.add(sid);
      const lv = parseInt(r.level, 10);
      cleanRoll.push({
        skillId: sid,
        level: Number.isFinite(lv) ? Math.min(12, Math.max(1, lv)) : 9,
      });
    }
    g.pet.rollSkills = cleanRoll;

    g.pet.awakeningMode = g.pet.awakeningMode === "manual" ? "manual" : "auto";
    const maxStage = (typeof PET_DB !== "undefined" && PET_DB.awakeningStages && PET_DB.awakeningStages.length) || 10;
    const ms = parseInt(g.pet.manualStage, 10);
    g.pet.manualStage = Number.isFinite(ms) ? Math.min(maxStage, Math.max(0, ms)) : 0;
    g.pet.applyAwakeningToStats = !!g.pet.applyAwakeningToStats;

    const petStatKeys = new Set(
      typeof PET_DB !== "undefined" && Array.isArray(PET_DB.statFields) ? PET_DB.statFields.map((f) => f.key) : [],
    );
    g.pet.stats = sanitizeWhitelistedNumberMap(g.pet.stats, petStatKeys);
    g.pet.customOffsets = sanitizeWhitelistedNumberMap(g.pet.customOffsets, dictKeySet);
  }

  // 2. 精靈清理（布陣 4 格含星數 + 覺醒最多 10 格 + 賽季布陣精通）
  if (!g.fairy || typeof g.fairy !== "object" || Array.isArray(g.fairy)) {
    g.fairy = def.fairy;
  } else {
    const formCount = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.formationSlotCount) || 4;
    const awkCount = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.awakeningSlotCount) || 10;
    const maxStar = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.maxStar) || 5;
    const validFairyIds = new Set(
      typeof FAIRY_DB !== "undefined" && Array.isArray(FAIRY_DB.fairies) ? FAIRY_DB.fairies.map((f) => f.id) : [],
    );

    const rawForm = Array.isArray(g.fairy.formationSlots)
      ? g.fairy.formationSlots
      : Array.isArray(g.fairy.slots)
        ? g.fairy.slots
        : [];
    const usedForm = new Set();
    const cleanForm = [];
    for (let i = 0; i < formCount; i++) {
      const r = rawForm[i] && typeof rawForm[i] === "object" ? rawForm[i] : {};
      let fid = typeof r.fairyId === "string" && validFairyIds.has(r.fairyId) ? r.fairyId : "";
      if (fid && usedForm.has(fid)) fid = "";
      if (fid) usedForm.add(fid);
      const st = parseInt(r.star, 10);
      cleanForm.push({
        fairyId: fid,
        star: Number.isFinite(st) ? Math.min(maxStar, Math.max(0, st)) : 1,
      });
    }
    g.fairy.formationSlots = cleanForm;

    const rawAwk = Array.isArray(g.fairy.awakeningSlots)
      ? g.fairy.awakeningSlots
      : Array.isArray(g.fairy.slots)
        ? g.fairy.slots
        : [];
    const usedAwk = new Set();
    const cleanAwk = [];
    for (let i = 0; i < awkCount; i++) {
      const r = rawAwk[i] && typeof rawAwk[i] === "object" ? rawAwk[i] : {};
      let fid = typeof r.fairyId === "string" && validFairyIds.has(r.fairyId) ? r.fairyId : "";
      if (fid && usedAwk.has(fid)) fid = "";
      if (fid) usedAwk.add(fid);
      const st = parseInt(r.star, 10);
      cleanAwk.push({
        fairyId: fid,
        star: Number.isFinite(st) ? Math.min(maxStar, Math.max(0, st)) : 0,
      });
    }
    g.fairy.awakeningSlots = cleanAwk;
    delete g.fairy.slots;
    delete g.fairy.stats;
    delete g.fairy.customOffsets;

    g.fairy.includeBonds = g.fairy.includeBonds !== false;
    g.fairy.includeSeason = g.fairy.includeSeason !== false;
    g.fairy.seasonLabel =
      typeof g.fairy.seasonLabel === "string" && g.fairy.seasonLabel.trim()
        ? g.fairy.seasonLabel.trim().slice(0, 20)
        : "本賽季";

    const seasonStatKeys = new Set(
      typeof FAIRY_DB !== "undefined" && Array.isArray(FAIRY_DB.seasonStatFields)
        ? FAIRY_DB.seasonStatFields.map((f) => f.key)
        : [],
    );
    g.fairy.seasonStats = sanitizeWhitelistedNumberMap(g.fairy.seasonStats, seasonStatKeys);
    g.fairy.seasonCustomOffsets = sanitizeWhitelistedNumberMap(g.fairy.seasonCustomOffsets, dictKeySet);
  }
}

// ===== 寵物覺醒階段判定 =====
function calcAutoPetAwakeningStage(slots) {
  if (typeof PET_DB === "undefined" || !Array.isArray(PET_DB.awakeningStages)) {
    return { stage: 0, name: "未達成", bonusPct: 0, conditionText: "" };
  }
  const maxStar = PET_DB.maxStar || 9;
  const seenPets = new Set();
  const stars = (slots || [])
    .filter((s) => {
      if (!s || !s.petId || seenPets.has(s.petId)) return false;
      seenPets.add(s.petId);
      return true;
    })
    .map((s) => Math.min(maxStar, Math.max(1, parseInt(s.star, 10) || 1)))
    .sort((a, b) => b - a);

  for (let i = PET_DB.awakeningStages.length - 1; i >= 0; i--) {
    const stg = PET_DB.awakeningStages[i];
    const reqs = [...(stg.condition || [])].sort((a, b) => b.star - a.star);
    const pool = [...stars];
    let ok = true;
    for (const req of reqs) {
      for (let c = 0; c < req.count; c++) {
        let pickIdx = -1;
        for (let p = pool.length - 1; p >= 0; p--) {
          if (pool[p] >= req.star) {
            pickIdx = p;
            break;
          }
        }
        if (pickIdx === -1) {
          ok = false;
          break;
        }
        pool.splice(pickIdx, 1);
      }
      if (!ok) break;
    }
    if (ok) return stg;
  }
  return { stage: 0, name: "未達成", bonusPct: 0, conditionText: "需上陣至少 2 隻 3 星寵物" };
}

function getActivePetAwakeningInfo(petProfile) {
  if (petProfile.awakeningMode === "manual") {
    const stgNum = parseInt(petProfile.manualStage, 10) || 0;
    if (stgNum > 0 && typeof PET_DB !== "undefined") {
      const found = PET_DB.awakeningStages.find((x) => x.stage === stgNum);
      if (found) return found;
    }
    return { stage: 0, name: "手動關閉", bonusPct: 0, conditionText: "" };
  }
  return calcAutoPetAwakeningStage(petProfile.slots);
}

// ===== 精靈羈絆判定（回傳全部 9 個羈絆，含未觸發狀態） =====
function getFairyStarLevel(quality, star) {
  if (typeof FAIRY_DB === "undefined" || !Array.isArray(FAIRY_DB.starLevelTable)) return 1;
  const starNum = Math.min(FAIRY_DB.maxStar || 5, Math.max(0, parseInt(star, 10) || 0));
  const row = FAIRY_DB.starLevelTable.find((r) => r.quality === quality && r.star === starNum);
  return row ? row.level : quality === "金" ? 6 : 1;
}

function computeFairyBonds(slots) {
  if (typeof FAIRY_DB === "undefined" || !Array.isArray(FAIRY_DB.bonds)) return [];
  const fairyMap = {};
  (FAIRY_DB.fairies || []).forEach((f) => {
    fairyMap[f.id] = f;
  });

  const seenFairies = new Set();
  const deployed = (slots || [])
    .filter((s) => {
      if (!s || !s.fairyId || !fairyMap[s.fairyId] || seenFairies.has(s.fairyId)) return false;
      seenFairies.add(s.fairyId);
      return true;
    })
    .map((s) => {
      const f = fairyMap[s.fairyId];
      const starNum = Math.min(FAIRY_DB.maxStar || 5, Math.max(0, parseInt(s.star, 10) || 0));
      return {
        fairy: f,
        star: starNum,
        level: getFairyStarLevel(f.quality, starNum),
      };
    });

  const results = FAIRY_DB.bonds.map((bond) => {
    const matched = deployed.filter((d) =>
      bond.kind === "race" ? d.fairy.race === bond.target : d.fairy.bodyType === bond.target,
    );
    let activeTier = null;
    bond.tiers.forEach((t) => {
      if (matched.length >= t.need) activeTier = t;
    });

    const avgLv =
      matched.length > 0
        ? Math.max(1, Math.min(11, Math.floor(matched.reduce((acc, cur) => acc + cur.level, 0) / matched.length)))
        : 0;
    const val = activeTier && avgLv > 0 ? activeTier.values[avgLv - 1] || 0 : 0;

    return {
      bond,
      count: matched.length,
      minNeed: bond.tiers[0] ? bond.tiers[0].need : 2,
      maxNeed: bond.tiers[bond.tiers.length - 1] ? bond.tiers[bond.tiers.length - 1].need : 4,
      activeTier,
      level: avgLv,
      value: val,
    };
  });

  // 觸發者置頂，其餘依數量降序
  results.sort((a, b) => (b.activeTier ? 1 : 0) - (a.activeTier ? 1 : 0) || b.count - a.count);
  return results;
}

// ===== 組合精靈完整技能 + 已解鎖星級質變文字 =====
function buildFairyFullEffectText(fairy, star) {
  const lines = [];
  if (fairy.skillDesc) lines.push(fairy.skillDesc);
  if (Array.isArray(fairy.stars) && fairy.stars.length > 0) {
    fairy.stars.forEach((st) => {
      if (st.star <= star) {
        lines.push(`【${st.star}★】${st.desc}`);
      }
    });
  }
  return lines.join("\n");
}

// ===== 供 growth.js 呼叫的屬性與特效匯總 =====
function computePetFairySubtotals(g) {
  const petTotals = {};
  const fairyTotals = {};
  const petEffects = [];
  const fairyEffects = [];

  const addStat = (target, key, val) => {
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num === 0) return;
    target[key] = (target[key] || 0) + num;
  };

  // 1. 寵物數值 + 主戰天賦（SP 2 個／其餘 1 個） + 4 格洗鍊技能
  const awkInfo = getActivePetAwakeningInfo(g.pet);
  const mult = g.pet.applyAwakeningToStats ? 1 + (awkInfo.bonusPct || 0) / 100 : 1;
  Object.keys(g.pet.stats || {}).forEach((k) => {
    addStat(petTotals, k, parseFloat(((g.pet.stats[k] || 0) * mult).toFixed(2)));
  });
  Object.keys(g.pet.customOffsets || {}).forEach((k) => {
    addStat(petTotals, k, parseFloat(((g.pet.customOffsets[k] || 0) * mult).toFixed(2)));
  });

  if (typeof PET_DB !== "undefined") {
    if (g.pet.slots[0] && g.pet.slots[0].petId) {
      const mainPet = PET_DB.pets.find((p) => p.id === g.pet.slots[0].petId);
      if (mainPet && Array.isArray(mainPet.talents)) {
        mainPet.talents.forEach((t, tIdx) => {
          petEffects.push({
            id: `pet_talent_${mainPet.id}_${tIdx}`,
            name: `${mainPet.name} · ${t.name}`,
            source: mainPet.isSp ? `主戰 SP 天賦 #${tIdx + 1}` : "主戰寵物天賦",
            tag: `${g.pet.slots[0].star}★`,
            text: t.desc || mainPet.talentSummary,
            hasPassive: false,
          });
        });
      }
    }

    const skillMap = {};
    (PET_DB.skills || []).forEach((s) => {
      skillMap[s.id] = s;
    });
    (g.pet.rollSkills || []).forEach((rs, idx) => {
      if (!rs || !rs.skillId || !skillMap[rs.skillId]) return;
      const sk = skillMap[rs.skillId];
      petEffects.push({
        id: `pet_roll_${idx}_${sk.id}`,
        name: `${sk.name} (Lv.${rs.level})`,
        source: `寵物洗鍊 · ${sk.typeLabel}`,
        tag: `Lv.${rs.level}`,
        text: sk.desc,
        hasPassive: false,
      });
    });
  }

  // 2. 精靈（覺醒 10 格羈絆 + 賽季布陣精通 + 布陣 1 號位主戰精靈技能與星級質變）
  const bondResults = computeFairyBonds(g.fairy.awakeningSlots);
  if (g.fairy.includeBonds) {
    bondResults.forEach((br) => {
      if (br.activeTier && br.value > 0) {
        br.bond.statKeys.forEach((sk) => addStat(fairyTotals, sk, br.value));
        const desc = br.bond.descTemplate.replace("%s", `${br.value}%`);
        fairyEffects.push({
          id: `fairy_bond_${br.bond.id}`,
          name: `${br.bond.name}（${br.count}/${br.activeTier.need}）`,
          source: "精靈覺醒羈絆",
          tag: `Lv.${br.level} · +${br.value}%`,
          text: desc,
          hasPassive: true,
        });
      }
    });
  }
  if (g.fairy.includeSeason) {
    Object.keys(g.fairy.seasonStats || {}).forEach((k) => addStat(fairyTotals, k, g.fairy.seasonStats[k]));
    Object.keys(g.fairy.seasonCustomOffsets || {}).forEach((k) => addStat(fairyTotals, k, g.fairy.seasonCustomOffsets[k]));
  }

  // 僅 1 號位（主戰）精靈的技能為實際出戰生效特效（2~4 號位僅作布陣參考）
  if (typeof FAIRY_DB !== "undefined" && g.fairy.formationSlots[0] && g.fairy.formationSlots[0].fairyId) {
    const mainFy = (FAIRY_DB.fairies || []).find((f) => f.id === g.fairy.formationSlots[0].fairyId);
    if (mainFy) {
      const st = g.fairy.formationSlots[0].star || 0;
      fairyEffects.push({
        id: `fairy_form_0_${mainFy.id}`,
        name: `${mainFy.name} · ${mainFy.skillName}`,
        source: "精靈布陣 1號位(主戰生效)",
        tag: `${mainFy.quality} ${st}★`,
        text: buildFairyFullEffectText(mainFy, st),
        hasPassive: false,
      });
    }
  }

  return { petTotals, fairyTotals, petEffects, fairyEffects, awkInfo, bondResults };
}

// ===== 寵物互動操作 =====
function onPetSlotChange(idx, petId) {
  ensureGrowthProfile();
  const pet = playerProfile.growth.pet;
  const slots = pet.slots;
  if (petId) {
    const dup = slots.findIndex((s, i) => i !== idx && s.petId === petId);
    if (dup >= 0) {
      if (pet.awakeningMode === "manual" && idx === 0 && dup > 0) {
        slots[dup].petId = "";
      } else {
        showToast("⚠️ 該寵物已上陣於其他槽位");
        renderGrowthUI();
        return;
      }
    }
  }
  slots[idx].petId = petId || "";
  notifyGrowthChanged(false);
}

function onPetStarChange(idx, starVal) {
  ensureGrowthProfile();
  const maxStar = (typeof PET_DB !== "undefined" && PET_DB.maxStar) || 9;
  playerProfile.growth.pet.slots[idx].star = Math.min(maxStar, Math.max(1, parseInt(starVal, 10) || 1));
  notifyGrowthChanged(false);
}

function onPetRollSkillChange(idx, skillId) {
  ensureGrowthProfile();
  const list = playerProfile.growth.pet.rollSkills;
  if (skillId) {
    const dup = list.findIndex((s, i) => i !== idx && s.skillId === skillId);
    if (dup >= 0) {
      showToast("⚠️ 該技能已裝備於其他技能槽");
      renderGrowthUI();
      return;
    }
  }
  list[idx].skillId = skillId || "";
  notifyGrowthChanged(false);
}

function onPetRollSkillLevelChange(idx, lvVal) {
  ensureGrowthProfile();
  playerProfile.growth.pet.rollSkills[idx].level = Math.min(12, Math.max(1, parseInt(lvVal, 10) || 1));
  notifyGrowthChanged(false);
}

function onPetAwakeningSettingChange(field, val) {
  ensureGrowthProfile();
  if (field === "mode") playerProfile.growth.pet.awakeningMode = val === "manual" ? "manual" : "auto";
  else if (field === "manualStage") playerProfile.growth.pet.manualStage = parseInt(val, 10) || 0;
  else if (field === "apply") playerProfile.growth.pet.applyAwakeningToStats = !!val;
  notifyGrowthChanged(false);
}

function onPetStatInput(statKey, rawVal) {
  ensureGrowthProfile();
  const v = parseFloat(rawVal);
  if (!Number.isFinite(v) || v === 0) delete playerProfile.growth.pet.stats[statKey];
  else playerProfile.growth.pet.stats[statKey] = v;
  notifyGrowthChanged(true);
}

function addPetCustomStat() {
  ensureGrowthProfile();
  const keySel = document.getElementById("petCustomStatKey");
  const valInp = document.getElementById("petCustomStatVal");
  if (!keySel || !valInp) return;
  const key = keySel.value;
  const val = parseFloat(valInp.value);
  if (!key || !Number.isFinite(val) || val === 0) {
    showToast("⚠️ 請選擇屬性並輸入非 0 數值");
    return;
  }
  playerProfile.growth.pet.customOffsets[key] = (playerProfile.growth.pet.customOffsets[key] || 0) + val;
  valInp.value = "";
  notifyGrowthChanged(false);
}

function removePetCustomStat(key) {
  ensureGrowthProfile();
  delete playerProfile.growth.pet.customOffsets[key];
  notifyGrowthChanged(false);
}

function clearPetStats() {
  if (!confirm("確定要清空寵物面板屬性與自訂補正嗎？")) return;
  ensureGrowthProfile();
  playerProfile.growth.pet.stats = {};
  playerProfile.growth.pet.customOffsets = {};
  notifyGrowthChanged(false);
  showToast("🔄 已清空寵物面板屬性");
}

// ===== 精靈互動操作 =====
function onFairyFormationChange(idx, fairyId) {
  ensureGrowthProfile();
  const slots = playerProfile.growth.fairy.formationSlots;
  if (fairyId) {
    const dup = slots.findIndex((s, i) => i !== idx && s.fairyId === fairyId);
    if (dup >= 0) {
      showToast("⚠️ 該精靈已布陣於其他位置");
      renderGrowthUI();
      return;
    }
  }
  slots[idx].fairyId = fairyId || "";
  notifyGrowthChanged(false);
}

function onFairyFormationStarChange(idx, starVal) {
  ensureGrowthProfile();
  const maxStar = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.maxStar) || 5;
  playerProfile.growth.fairy.formationSlots[idx].star = Math.min(maxStar, Math.max(0, parseInt(starVal, 10) || 0));
  notifyGrowthChanged(false);
}

function onFairyAwakeningSlotChange(idx, fairyId) {
  ensureGrowthProfile();
  const slots = playerProfile.growth.fairy.awakeningSlots;
  if (fairyId) {
    const dup = slots.findIndex((s, i) => i !== idx && s.fairyId === fairyId);
    if (dup >= 0) {
      showToast("⚠️ 該精靈已啟動於其他覺醒槽位");
      renderGrowthUI();
      return;
    }
  }
  slots[idx].fairyId = fairyId || "";
  notifyGrowthChanged(false);
}

function onFairyAwakeningStarChange(idx, starVal) {
  ensureGrowthProfile();
  const maxStar = (typeof FAIRY_DB !== "undefined" && FAIRY_DB.maxStar) || 5;
  playerProfile.growth.fairy.awakeningSlots[idx].star = Math.min(maxStar, Math.max(0, parseInt(starVal, 10) || 0));
  notifyGrowthChanged(false);
}

function onFairyToggle(field, checked) {
  ensureGrowthProfile();
  playerProfile.growth.fairy[field] = !!checked;
  notifyGrowthChanged(false);
}

function onFairySeasonLabelChange(elOrVal) {
  ensureGrowthProfile();
  const raw = elOrVal && typeof elOrVal === "object" ? elOrVal.value : elOrVal;
  const normalized = String(raw || "").trim().slice(0, 20) || "本賽季";
  playerProfile.growth.fairy.seasonLabel = normalized;
  if (elOrVal && typeof elOrVal === "object") {
    elOrVal.value = normalized;
  }
  saveProfile();
}

function onFairyStatInput(statKey, rawVal) {
  ensureGrowthProfile();
  const target = playerProfile.growth.fairy.seasonStats;
  const v = parseFloat(rawVal);
  if (!Number.isFinite(v) || v === 0) delete target[statKey];
  else target[statKey] = v;
  notifyGrowthChanged(true);
}

function addFairyCustomStat() {
  ensureGrowthProfile();
  const keySel = document.getElementById("fairySeasonCustomKey");
  const valInp = document.getElementById("fairySeasonCustomVal");
  if (!keySel || !valInp) return;
  const key = keySel.value;
  const val = parseFloat(valInp.value);
  if (!key || !Number.isFinite(val) || val === 0) {
    showToast("⚠️ 請選擇屬性並輸入非 0 數值");
    return;
  }
  const target = playerProfile.growth.fairy.seasonCustomOffsets;
  target[key] = (target[key] || 0) + val;
  valInp.value = "";
  notifyGrowthChanged(false);
}

function removeFairyCustomStat(key) {
  ensureGrowthProfile();
  delete playerProfile.growth.fairy.seasonCustomOffsets[key];
  notifyGrowthChanged(false);
}

function resetFairySeasonStats() {
  if (!confirm("確定要執行「賽季重置」，清空所有布陣精靈精通屬性嗎？（精靈布陣與覺醒羈絆將保留）")) return;
  ensureGrowthProfile();
  playerProfile.growth.fairy.seasonStats = {};
  playerProfile.growth.fairy.seasonCustomOffsets = {};
  notifyGrowthChanged(false);
  showToast("🔄 已完成精靈賽季布陣屬性重置");
}

// 共用：成對屬性輸入網格渲染（左：固定值/主屬，右：對應百分比/次項）
function renderPairedStatRows(pairs, dataMap, idPrefix, onChangeFnName) {
  return pairs
    .map((pair) => {
      const cells = pair
        .map((sf) => {
          if (!sf) return `<div class="growth-pair-empty"></div>`;
          const val = dataMap[sf.key] || "";
          return `
            <div class="growth-div-stat-row">
              <label for="${idPrefix}_${sf.key}">${escapeGrowthHtml(sf.label)}</label>
              <input
                id="${idPrefix}_${sf.key}"
                type="number"
                step="any"
                placeholder="0"
                value="${escapeGrowthHtml(val)}"
                onchange="${onChangeFnName}('${sf.key}', this.value)"
              />
            </div>
          `;
        })
        .join("");
      return `<div class="growth-pair-row">${cells}</div>`;
    })
    .join("");
}

// ===== 渲染：寵物與覺醒 =====
function renderPetPanel(g) {
  if (typeof PET_DB === "undefined") return `<div class="placeholder-card">寵物資料未載入</div>`;
  const pet = g.pet;
  const awk = getActivePetAwakeningInfo(pet);
  const visibleSlots = pet.awakeningMode === "auto" ? pet.slots : pet.slots.slice(0, 1);
  const usedIds = new Set(visibleSlots.map((s) => s.petId).filter(Boolean));
  const rarLabel = { gold_sp: "金SP", gold: "金寵", purple: "紫寵", white: "白寵" };

  const slotsHtml = visibleSlots
    .map((slotObj, idx) => {
      const selPet = PET_DB.pets.find((p) => p.id === slotObj.petId);
      const opts =
        `<option value="">— 未上陣 —</option>` +
        PET_DB.pets
          .map((p) => {
            const usedElsewhere = usedIds.has(p.id) && slotObj.petId !== p.id;
            return `<option value="${escapeGrowthHtml(p.id)}" ${slotObj.petId === p.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>[${rarLabel[p.rarity] || p.rarity}] ${escapeGrowthHtml(p.name)}${usedElsewhere ? " [已上陣]" : ""}</option>`;
          })
          .join("");
      const starOpts = Array.from({ length: PET_DB.maxStar }, (_, i) => {
        const st = i + 1;
        return `<option value="${st}" ${slotObj.star === st ? "selected" : ""}>${st} ★</option>`;
      }).join("");

      // 主戰寵物直接於下方顯示天賦技能（SP 顯示 2 個，其餘 1 個，比照裝備專屬樣式）
      let talentHtml = "";
      if (idx === 0 && selPet && Array.isArray(selPet.talents) && selPet.talents.length > 0) {
        talentHtml = `
          <div class="growth-skill-preview-list">
            ${selPet.talents
              .map(
                (t, tIdx) => `
              <div class="eq-exclusive-box" style="margin-top:6px;">
                <div class="eq-exclusive-title">✨ ${selPet.isSp ? `SP 天賦 #${tIdx + 1}` : "天賦技能"}：${escapeGrowthHtml(t.name)}</div>
                <div class="eq-exclusive-text">${escapeGrowthHtml(t.desc).replace(/\n/g, "<br>")}</div>
              </div>`,
              )
              .join("")}
          </div>
        `;
      }

      return `
        <div class="growth-ach-card ${selPet ? "is-active" : ""} ${idx === 0 ? "is-main-span" : ""}">
          <div class="growth-ach-head">
            <strong>${idx === 0 ? "⭐ 出戰寵物（主戰）" : `協戰寵物 #${idx}`}</strong>
            ${selPet ? `<span class="growth-tag-pill">${escapeGrowthHtml(selPet.elements.join("/"))}</span>` : ""}
          </div>
          <div class="growth-slot-inline">
            <select class="growth-ach-select" onchange="onPetSlotChange(${idx}, this.value)">${opts}</select>
            <button type="button" class="eq-search-btn" onclick="openGrowthPicker('pet', ${idx})" title="搜尋寵物">🔍</button>
            <select class="growth-star-select" onchange="onPetStarChange(${idx}, this.value)" ${!selPet ? "disabled" : ""}>${starOpts}</select>
          </div>
          ${selPet ? `<div class="growth-ach-source">資質屬性：${escapeGrowthHtml(selPet.properties.join(" / "))}</div>` : ""}
          ${talentHtml}
        </div>
      `;
    })
    .join("");

  // 洗鍊技能（最多 4 個）
  const usedRollIds = new Set((pet.rollSkills || []).map((s) => s && s.skillId).filter(Boolean));
  const skillGroups = [
    { type: 3, label: "🔥 奧義技能" },
    { type: 2, label: "⚡ 絕技技能" },
    { type: 1, label: "🔮 秘術技能" },
  ];
  const rollSkillsHtml = (pet.rollSkills || [])
    .map((rs, idx) => {
      const selSk = (PET_DB.skills || []).find((s) => s.id === rs.skillId);
      const optGroups = skillGroups
        .map((grp) => {
          const items = (PET_DB.skills || []).filter((s) => s.type === grp.type);
          const opts = items
            .map((sk) => {
              const usedElsewhere = usedRollIds.has(sk.id) && rs.skillId !== sk.id;
              return `<option value="${escapeGrowthHtml(sk.id)}" ${rs.skillId === sk.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>${escapeGrowthHtml(sk.name)}${usedElsewhere ? " [已選]" : ""}</option>`;
            })
            .join("");
          return `<optgroup label="${grp.label}">${opts}</optgroup>`;
        })
        .join("");
      const lvOpts = Array.from({ length: 12 }, (_, i) => {
        const lv = i + 1;
        return `<option value="${lv}" ${rs.level === lv ? "selected" : ""}>Lv.${lv}</option>`;
      }).join("");

      return `
        <div class="growth-ach-card ${selSk ? "is-active" : ""}">
          <div class="growth-ach-head">
            <strong>洗鍊技能 #${idx + 1}</strong>
            ${selSk ? `<span class="growth-tag-pill">${escapeGrowthHtml(selSk.typeLabel)}</span>` : ""}
          </div>
          <div class="growth-slot-inline">
            <select class="growth-ach-select" onchange="onPetRollSkillChange(${idx}, this.value)">
              <option value="">— 未選擇技能 —</option>
              ${optGroups}
            </select>
            <button type="button" class="eq-search-btn" onclick="openGrowthPicker('petSkill', ${idx})" title="搜尋寵物洗鍊技能">🔍</button>
            <select class="growth-star-select" onchange="onPetRollSkillLevelChange(${idx}, this.value)" ${!selSk ? "disabled" : ""}>${lvOpts}</select>
          </div>
          ${
            selSk
              ? `<div class="eq-exclusive-box" style="margin-top:4px;"><div class="eq-exclusive-text">${escapeGrowthHtml(selSk.desc)}</div></div>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  const stageOpts =
    `<option value="0" ${pet.manualStage === 0 ? "selected" : ""}>無覺醒 (0%)</option>` +
    PET_DB.awakeningStages
      .map(
        (s) =>
          `<option value="${s.stage}" ${pet.manualStage === s.stage ? "selected" : ""}>${escapeGrowthHtml(s.name)} (+${s.bonusPct}%)</option>`,
      )
      .join("");

  const pairedStatsHtml = renderPairedStatRows(PET_DB.statPairs || [], pet.stats || {}, "pet_stat", "onPetStatInput");

  const customKeyOptions = (typeof STAT_DICT !== "undefined" ? STAT_DICT : [])
    .map((d) => `<option value="${escapeGrowthHtml(d.key)}">${escapeGrowthHtml(d.label)}</option>`)
    .join("");

  const customChips = Object.keys(pet.customOffsets || {})
    .map((k) => {
      const meta = getGrowthStatMeta(k);
      return `
        <div class="growth-custom-chip">
          <span>${escapeGrowthHtml(meta.label)} <strong>${formatGrowthStatValue(k, pet.customOffsets[k])}</strong></span>
          <button type="button" data-stat-key="${escapeGrowthHtml(k)}" onclick="removePetCustomStat(this.dataset.statKey)" title="移除">✕</button>
        </div>
      `;
    })
    .join("");

  return `
    <div class="control-bar" style="padding:10px 14px; margin-bottom:14px;">
      <div class="control-bar-top">
        <div class="control-group">
          <strong>🌟 寵物覺醒：</strong>
          <span class="growth-awk-badge ${awk.bonusPct > 0 ? "is-on" : ""}">${escapeGrowthHtml(awk.name)}（+${awk.bonusPct}%）</span>
          <select onchange="onPetAwakeningSettingChange('mode', this.value)">
            <option value="auto" ${pet.awakeningMode === "auto" ? "selected" : ""}>依上陣星數自動判定</option>
            <option value="manual" ${pet.awakeningMode === "manual" ? "selected" : ""}>手動指定階段</option>
          </select>
          ${pet.awakeningMode === "manual" ? `<select onchange="onPetAwakeningSettingChange('manualStage', this.value)">${stageOpts}</select>` : ""}
          <button type="button" class="card-info-icon" title="上陣寵物星數決定覺醒階段 I~X（基礎屬性 +5% 至 +80%）。若下方直接填入遊戲最終總加成，請勿勾選「自動乘以覺醒倍率」。" onclick="showToast(this.title)">i</button>
        </div>
        <label class="card-inline-toggle">
          <input type="checkbox" ${pet.applyAwakeningToStats ? "checked" : ""} onchange="onPetAwakeningSettingChange('apply', this.checked)" />
          自動乘以覺醒倍率 (+${awk.bonusPct}%)
        </label>
      </div>
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>🐾 寵物上陣配置（${pet.awakeningMode === "auto" ? "1 出戰 + 5 協戰" : "1 出戰寵物"}）</span>
          <button type="button" class="card-info-icon" title="SP 寵物擁有 2 個天賦技能、其餘為 1 個，選擇後於下方呈現完整效果；協戰 5 格用於依星數自動判定覺醒階段。" onclick="showToast(this.title)">i</button>
        </div>
      </div>
      <div class="growth-ach-grid">${slotsHtml}</div>
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>📜 寵物洗鍊技能（最多 4 個）</span>
          <button type="button" class="card-info-icon" title="可自由選取奧義／絕技／秘術洗鍊技能（Lv.1~12），已選技能將同步呈現於右側匯總與人物素質頁。" onclick="showToast(this.title)">i</button>
        </div>
      </div>
      <div class="growth-ach-grid">${rollSkillsHtml}</div>
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>📊 寵物面板總加成（左：白值 ／ 右：百分比）</span>
          <button type="button" class="card-info-icon" title="白值與對應百分比成對並列，直接填入遊戲內寵物總加成。" onclick="showToast(this.title)">i</button>
        </div>
        <button type="button" onclick="clearPetStats()" style="color:var(--accent-red);font-size:12px;">🔄 清空面板屬性</button>
      </div>
      <div class="growth-pair-grid">${pairedStatsHtml}</div>
      <div class="growth-custom-adder" style="margin-top:10px;">
        <select id="petCustomStatKey">${customKeyOptions}</select>
        <input id="petCustomStatVal" type="number" step="any" placeholder="數值" />
        <button type="button" class="btn-primary" onclick="addPetCustomStat()">➕ 新增其他屬性</button>
      </div>
      ${customChips ? `<div class="growth-custom-chips">${customChips}</div>` : ""}
    </div>
  `;
}

// ===== 渲染：精靈布陣、全精通屬性與覺醒羈絆 =====
function renderFairyPanel(g) {
  if (typeof FAIRY_DB === "undefined") return `<div class="placeholder-card">精靈資料未載入</div>`;
  const fy = g.fairy;
  const usedFormIds = new Set(fy.formationSlots.map((s) => s.fairyId).filter(Boolean));
  const usedAwkIds = new Set(fy.awakeningSlots.map((s) => s.fairyId).filter(Boolean));
  const bonds = computeFairyBonds(fy.awakeningSlots);

  // 1. 精靈布陣 4 格（1號位~4號位，含星數 0~5★ 與技能/星級質變完整呈現）
  const formationHtml = fy.formationSlots
    .map((slotObj, idx) => {
      const sel = FAIRY_DB.fairies.find((f) => f.id === slotObj.fairyId);
      const opts =
        `<option value="">— 未布陣 —</option>` +
        FAIRY_DB.fairies
          .map((f) => {
            const usedElsewhere = usedFormIds.has(f.id) && slotObj.fairyId !== f.id;
            return `<option value="${escapeGrowthHtml(f.id)}" ${slotObj.fairyId === f.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>[${f.quality}] ${escapeGrowthHtml(f.name)}（${escapeGrowthHtml(f.race)}/${escapeGrowthHtml(f.bodyType)}）${usedElsewhere ? " [已布陣]" : ""}</option>`;
          })
          .join("");
      const starOpts = Array.from({ length: FAIRY_DB.maxStar + 1 }, (_, i) => {
        return `<option value="${i}" ${slotObj.star === i ? "selected" : ""}>${i} ★</option>`;
      }).join("");

      let skillPreviewHtml = "";
      if (sel) {
        const starLines = (sel.stars || [])
          .map((st) => {
            const unlocked = (slotObj.star || 0) >= st.star;
            const isKeyStar = st.star === 1 || st.star === 3 || st.star === 5;
            return `
              <div class="growth-star-line ${unlocked ? "is-unlocked" : "is-locked"}">
                <span class="growth-star-tag ${unlocked ? "is-unlocked" : ""} ${isKeyStar ? "is-key" : ""}">${st.star}★${unlocked ? " ✓" : ""}</span>
                <span>${escapeGrowthHtml(st.desc)}</span>
              </div>
            `;
          })
          .join("");

        skillPreviewHtml = `
          <div class="eq-exclusive-box" style="margin-top:6px;">
            <div class="eq-exclusive-title">✨ 精靈技能：${escapeGrowthHtml(sel.skillName)}</div>
            <div class="eq-exclusive-text">${escapeGrowthHtml(sel.skillDesc).replace(/\n/g, "<br>")}</div>
            ${starLines ? `<div class="growth-star-effects">${starLines}</div>` : ""}
          </div>
        `;
      }

      return `
        <div class="growth-ach-card ${sel ? "is-active" : ""}">
          <div class="growth-ach-head">
            <strong>${idx === 0 ? "⭐ 1號位（主戰）" : `${idx + 1}號位`}</strong>
            ${sel ? `<span class="growth-tag-pill">${escapeGrowthHtml(sel.quality)} · ${escapeGrowthHtml(sel.race)}/${escapeGrowthHtml(sel.bodyType)}</span>` : ""}
          </div>
          <div class="growth-slot-inline">
            <select class="growth-ach-select" onchange="onFairyFormationChange(${idx}, this.value)">${opts}</select>
            <button type="button" class="eq-search-btn" onclick="openGrowthPicker('fairyForm', ${idx})" title="搜尋精靈">🔍</button>
            <select class="growth-star-select" onchange="onFairyFormationStarChange(${idx}, this.value)" ${!sel ? "disabled" : ""}>${starOpts}</select>
          </div>
          ${skillPreviewHtml}
        </div>
      `;
    })
    .join("");

  // 2. 精靈覺醒 10 格（計算種族/體型羈絆）
  const awakeningHtml = fy.awakeningSlots
    .map((slotObj, idx) => {
      const sel = FAIRY_DB.fairies.find((f) => f.id === slotObj.fairyId);
      const opts =
        `<option value="">— 未啟動 —</option>` +
        FAIRY_DB.fairies
          .map((f) => {
            const usedElsewhere = usedAwkIds.has(f.id) && slotObj.fairyId !== f.id;
            return `<option value="${escapeGrowthHtml(f.id)}" ${slotObj.fairyId === f.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>[${f.quality}] ${escapeGrowthHtml(f.name)}（${escapeGrowthHtml(f.race)}/${escapeGrowthHtml(f.bodyType)}）${usedElsewhere ? " [已啟動]" : ""}</option>`;
          })
          .join("");
      const starOpts = Array.from({ length: FAIRY_DB.maxStar + 1 }, (_, i) => {
        return `<option value="${i}" ${slotObj.star === i ? "selected" : ""}>${i} ★</option>`;
      }).join("");
      const lv = sel ? getFairyStarLevel(sel.quality, slotObj.star) : 0;

      return `
        <div class="growth-ach-card ${sel ? "is-active" : ""}">
          <div class="growth-ach-head">
            <strong>覺醒位 #${idx + 1}</strong>
            ${sel ? `<span class="growth-tag-pill">羈絆 Lv.${lv}</span>` : ""}
          </div>
          <div class="growth-slot-inline">
            <select class="growth-ach-select" onchange="onFairyAwakeningSlotChange(${idx}, this.value)">${opts}</select>
            <button type="button" class="eq-search-btn" onclick="openGrowthPicker('fairyAwk', ${idx})" title="搜尋精靈">🔍</button>
            <select class="growth-star-select" onchange="onFairyAwakeningStarChange(${idx}, this.value)" ${!sel ? "disabled" : ""}>${starOpts}</select>
          </div>
          ${sel ? `<div class="growth-ach-source">${escapeGrowthHtml(sel.race)} · ${escapeGrowthHtml(sel.bodyType)}</div>` : ""}
        </div>
      `;
    })
    .join("");

  // 全部 9 個羈絆：未觸發淺灰色呈現效果，觸發後金色呈現
  const bondsHtml = bonds
    .map((br) => {
      const isOn = !!br.activeTier;
      const tierSummary = br.bond.tiers
        .map((t) => `${t.need}隻: +${t.values[0]}%~${t.values[t.values.length - 1]}%`)
        .join(" ｜ ");
      const desc = isOn
        ? br.bond.descTemplate.replace("%s", `${br.value}%`)
        : `${br.bond.descTemplate.replace("%s", "—")}（${tierSummary}）`;
      return `
        <div class="growth-bond-pill ${isOn ? "is-active-gold" : "is-inactive"}">
          <div class="growth-bond-top">
            <strong>${isOn ? "✦ " : ""}${escapeGrowthHtml(br.bond.name)}</strong>
            <span>${br.count}/${br.activeTier ? br.activeTier.need : br.minNeed}${isOn ? ` · Lv.${br.level}` : ""}</span>
          </div>
          <div class="growth-bond-desc">${escapeGrowthHtml(desc)}</div>
        </div>
      `;
    })
    .join("");

  const customKeyOptions = (typeof STAT_DICT !== "undefined" ? STAT_DICT : [])
    .map((d) => `<option value="${escapeGrowthHtml(d.key)}">${escapeGrowthHtml(d.label)}</option>`)
    .join("");

  const atkMasteryHtml = renderPairedStatRows(
    FAIRY_DB.attackMasteryPairs || [],
    fy.seasonStats || {},
    "fairy_atk",
    "onFairyStatInput",
  );
  const defMasteryHtml = renderPairedStatRows(
    FAIRY_DB.defenseMasteryPairs || [],
    fy.seasonStats || {},
    "fairy_def",
    "onFairyStatInput",
  );

  const seasonChips = Object.keys(fy.seasonCustomOffsets || {})
    .map((k) => {
      const meta = getGrowthStatMeta(k);
      return `
        <div class="growth-custom-chip">
          <span>${escapeGrowthHtml(meta.label)} <strong>${formatGrowthStatValue(k, fy.seasonCustomOffsets[k])}</strong></span>
          <button type="button" data-stat-key="${escapeGrowthHtml(k)}" onclick="removeFairyCustomStat(this.dataset.statKey)" title="移除">✕</button>
        </div>
      `;
    })
    .join("");

  const awkActiveCnt = fy.awakeningSlots.filter((s) => s && s.fairyId).length;
  const formActiveCnt = fy.formationSlots.filter((s) => s && s.fairyId).length;

  return `
    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>🧚 精靈布陣（${formActiveCnt}/4 格：1號位～4號位）</span>
          <button type="button" class="card-info-icon" title="選擇布陣精靈與星數（0~5★），下方即時顯示技能與 1★/3★/5★ 質變效果；僅 1 號位主戰技能同步至總匯總（2~4 號位供布陣參考）。" onclick="showToast(this.title)">i</button>
        </div>
      </div>
      <div class="growth-ach-grid">${formationHtml}</div>
    </div>

    <div class="growth-section-block growth-season-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>🌊 布陣精靈屬性（全攻擊／防禦精通）</span>
          <span class="growth-season-badge">賽季重置 · 浮動</span>
          <input type="text" class="growth-season-input" maxlength="20" value="${escapeGrowthHtml(fy.seasonLabel)}" placeholder="賽季標記" onchange="onFairySeasonLabelChange(this)" />
          <button type="button" class="card-info-icon" title="收錄全部攻擊與防禦精通（白值與百分比成對排列）；新賽季點擊「一鍵賽季重置」只清空此區。" onclick="showToast(this.title)">i</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <label class="card-inline-toggle">
            <input type="checkbox" ${fy.includeSeason ? "checked" : ""} onchange="onFairyToggle('includeSeason', this.checked)" />
            計入布陣精通
          </label>
          <button type="button" onclick="resetFairySeasonStats()" style="color:var(--accent-red);font-size:12px;">🔄 一鍵賽季重置</button>
        </div>
      </div>

      <div class="growth-mastery-subhead">⚔️ 精靈攻擊精通庫</div>
      <div class="growth-pair-grid">${atkMasteryHtml}</div>

      <div class="growth-mastery-subhead" style="margin-top:14px;">🛡️ 精靈防禦精通庫</div>
      <div class="growth-pair-grid">${defMasteryHtml}</div>

      <div class="growth-custom-adder" style="margin-top:12px;">
        <select id="fairySeasonCustomKey">${customKeyOptions}</select>
        <input id="fairySeasonCustomVal" type="number" step="any" placeholder="數值" />
        <button type="button" class="btn-primary" onclick="addFairyCustomStat()">➕ 新增其他屬性</button>
      </div>
      ${seasonChips ? `<div class="growth-custom-chips">${seasonChips}</div>` : ""}
    </div>

    <div class="growth-section-block">
      <div class="growth-section-head">
        <div style="display:flex;align-items:center;gap:6px;">
          <span>✨ 精靈覺醒與羈絆（${awkActiveCnt}/10 隻）</span>
          <button type="button" class="card-info-icon" title="最多啟動 10 隻精靈；所有 9 種羈絆皆會顯示（未觸發為淺灰色，觸發後亮金色並計入面板）。" onclick="showToast(this.title)">i</button>
        </div>
        <label class="card-inline-toggle">
          <input type="checkbox" ${fy.includeBonds ? "checked" : ""} onchange="onFairyToggle('includeBonds', this.checked)" />
          計入精靈羈絆
        </label>
      </div>
      <div class="growth-ach-grid">${awakeningHtml}</div>
      <div class="growth-bond-grid">${bondsHtml}</div>
    </div>
  `;
}

// ===== 共用搜尋選取彈窗（寵物 / 寵物洗鍊技能 / 精靈布陣 / 精靈覺醒） =====
let growthPickerState = {
  open: false,
  kind: "", // "pet" | "petSkill" | "fairyForm" | "fairyAwk"
  slotIdx: 0,
  search: "",
  chip: "all",
};

function ensureGrowthPickerModalDom() {
  let modal = document.getElementById("growthPickerModal");
  if (modal) return modal;
  modal = document.createElement("div");
  modal.id = "growthPickerModal";
  modal.className = "card-modal-backdrop";
  modal.style.display = "none";
  modal.onclick = function (e) {
    if (e.target === modal) closeGrowthPicker();
  };
  modal.innerHTML = `
    <div class="card-modal-box">
      <div class="card-modal-header">
        <strong id="growthPickerTitle">🔍 搜尋選取</strong>
        <button type="button" class="btn-sm" onclick="closeGrowthPicker()">✕ 關閉</button>
      </div>
      <div class="card-modal-filters">
        <input
          id="growthPickerSearch"
          type="text"
          class="card-search-input"
          placeholder="輸入名稱、屬性或效果關鍵字搜尋..."
          oninput="onGrowthPickerFilterChange('search', this.value)"
        />
        <div class="card-filter-row card-filter-row-between">
          <div id="growthPickerChips" class="card-chip-group"></div>
          <span id="growthPickerCount" class="card-picker-count"></span>
        </div>
      </div>
      <div id="growthPickerList" class="card-picker-list"></div>
    </div>
  `;
  document.body.appendChild(modal);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && growthPickerState.open) closeGrowthPicker();
  });
  return modal;
}

function openGrowthPicker(kind, slotIdx) {
  const modal = ensureGrowthPickerModalDom();
  growthPickerState = { open: true, kind, slotIdx, search: "", chip: "all" };
  const titleMap = {
    pet: `🔍 搜尋寵物（${slotIdx === 0 ? "出戰主戰" : `協戰 #${slotIdx}`}）`,
    petSkill: `🔍 搜尋寵物洗鍊技能（技能 #${slotIdx + 1}）`,
    fairyForm: `🔍 搜尋布陣精靈（${slotIdx + 1}號位）`,
    fairyAwk: `🔍 搜尋覺醒精靈（覺醒位 #${slotIdx + 1}）`,
  };
  const titleEl = document.getElementById("growthPickerTitle");
  if (titleEl) titleEl.innerText = titleMap[kind] || "🔍 搜尋選取";
  const inp = document.getElementById("growthPickerSearch");
  if (inp) inp.value = "";
  modal.style.display = "flex";
  document.body.style.overflow = "hidden";
  renderGrowthPickerContent();
  if (inp) setTimeout(() => inp.focus(), 30);
}

function closeGrowthPicker() {
  const modal = document.getElementById("growthPickerModal");
  if (modal) modal.style.display = "none";
  growthPickerState.open = false;
  document.body.style.overflow = "";
}

function onGrowthPickerFilterChange(field, val) {
  growthPickerState[field] = val;
  renderGrowthPickerContent();
}

function selectGrowthPickerItem(itemId) {
  const { kind, slotIdx } = growthPickerState;
  closeGrowthPicker();
  if (kind === "pet") onPetSlotChange(slotIdx, itemId);
  else if (kind === "petSkill") onPetRollSkillChange(slotIdx, itemId);
  else if (kind === "fairyForm") onFairyFormationChange(slotIdx, itemId);
  else if (kind === "fairyAwk") onFairyAwakeningSlotChange(slotIdx, itemId);
}

function renderGrowthPickerContent() {
  const chipsEl = document.getElementById("growthPickerChips");
  const listEl = document.getElementById("growthPickerList");
  const countEl = document.getElementById("growthPickerCount");
  if (!chipsEl || !listEl) return;

  ensureGrowthProfile();
  const { kind, slotIdx, chip } = growthPickerState;
  const q = String(growthPickerState.search || "").trim().toLowerCase();

  let chips = [{ id: "all", label: "全部" }];
  let items = [];
  let usedSet = new Set();
  let curId = "";

  if (kind === "pet" && typeof PET_DB !== "undefined") {
    chips = [
      { id: "all", label: "全部" },
      { id: "gold_sp", label: "金SP" },
      { id: "gold", label: "金寵" },
      { id: "purple", label: "紫寵" },
      { id: "white", label: "白寵" },
    ];
    curId = playerProfile.growth.pet.slots[slotIdx]?.petId || "";
    const activePetSlots =
      playerProfile.growth.pet.awakeningMode === "auto"
        ? playerProfile.growth.pet.slots
        : playerProfile.growth.pet.slots.slice(0, 1);
    activePetSlots.forEach((s, i) => {
      if (i !== slotIdx && s.petId) usedSet.add(s.petId);
    });
    const rarLabel = { gold_sp: "金SP", gold: "金寵", purple: "紫寵", white: "白寵" };
    items = PET_DB.pets
      .filter((p) => {
        if (chip !== "all" && p.rarity !== chip) return false;
        if (!q) return true;
        const hay = `${p.name} ${rarLabel[p.rarity] || ""} ${(p.elements || []).join(" ")} ${(p.properties || []).join(" ")} ${(p.talents || []).map((t) => `${t.name} ${t.desc}`).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .map((p) => ({
        id: p.id,
        name: p.name,
        badge: rarLabel[p.rarity] || p.rarity,
        badgeCls: p.rarity.startsWith("gold") ? "card-rar-gold" : p.rarity === "purple" ? "card-rar-purple" : "card-rar-white",
        sub: `${(p.elements || []).join("/")} · ${(p.properties || []).slice(0, 4).join(" / ")}`,
        desc: (p.talents || []).map((t) => `【${t.name}】${t.desc}`).join(" "),
      }));
  } else if (kind === "petSkill" && typeof PET_DB !== "undefined") {
    chips = [
      { id: "all", label: "全部" },
      { id: "3", label: "奧義技能" },
      { id: "2", label: "絕技技能" },
      { id: "1", label: "秘術技能" },
    ];
    curId = playerProfile.growth.pet.rollSkills[slotIdx]?.skillId || "";
    playerProfile.growth.pet.rollSkills.forEach((s, i) => {
      if (i !== slotIdx && s.skillId) usedSet.add(s.skillId);
    });
    items = (PET_DB.skills || [])
      .filter((s) => {
        if (chip !== "all" && String(s.type) !== chip) return false;
        if (!q) return true;
        return `${s.name} ${s.typeLabel} ${s.desc}`.toLowerCase().includes(q);
      })
      .map((s) => ({
        id: s.id,
        name: s.name,
        badge: s.typeLabel,
        badgeCls: s.type === 3 ? "card-rar-gold" : s.type === 2 ? "card-rar-purple" : "card-rar-blue",
        sub: `最高 Lv.${s.maxLevel}`,
        desc: s.desc,
      }));
  } else if ((kind === "fairyForm" || kind === "fairyAwk") && typeof FAIRY_DB !== "undefined") {
    chips = [
      { id: "all", label: "全部" },
      { id: "金", label: "金色" },
      { id: "紫", label: "紫色" },
    ];
    const targetSlots = kind === "fairyForm" ? playerProfile.growth.fairy.formationSlots : playerProfile.growth.fairy.awakeningSlots;
    curId = targetSlots[slotIdx]?.fairyId || "";
    targetSlots.forEach((s, i) => {
      if (i !== slotIdx && s.fairyId) usedSet.add(s.fairyId);
    });
    items = (FAIRY_DB.fairies || [])
      .filter((f) => {
        if (chip !== "all" && f.quality !== chip) return false;
        if (!q) return true;
        const hay = `${f.name} ${f.quality} ${f.race} ${f.bodyType} ${f.skillName} ${f.skillDesc} ${(f.stars || []).map((st) => st.desc).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .map((f) => ({
        id: f.id,
        name: f.name,
        badge: f.quality,
        badgeCls: f.quality === "金" ? "card-rar-gold" : "card-rar-purple",
        sub: `${f.race} · ${f.bodyType} · ${f.skillName}`,
        desc: f.skillDesc,
      }));
  }

  chipsEl.innerHTML = chips
    .map(
      (c) =>
        `<button type="button" class="card-filter-chip ${chip === c.id ? "active" : ""}" onclick="onGrowthPickerFilterChange('chip', '${c.id}')">${c.label}</button>`,
    )
    .join("");

  if (countEl) countEl.innerText = `共 ${items.length} 筆`;

  if (items.length === 0) {
    listEl.innerHTML = `<div style="padding:24px;text-align:center;color:var(--text-sub);font-size:13px;">找不到符合條件的項目</div>`;
    return;
  }

  listEl.innerHTML = items
    .map((it) => {
      const isUsed = usedSet.has(it.id);
      const isCur = curId === it.id;
      return `
        <div class="card-picker-item ${isCur ? "selected" : ""} ${isUsed ? "is-disabled" : ""}">
          <div class="card-picker-item-main">
            <div class="card-picker-item-title">
              <span class="card-badge ${it.badgeCls}">${escapeGrowthHtml(it.badge)}</span>
              <strong>${escapeGrowthHtml(it.name)}</strong>
              ${isCur ? `<span class="growth-tag-pill is-passive">目前使用</span>` : ""}
              ${isUsed ? `<span class="growth-tag-pill">其他槽位已用</span>` : ""}
            </div>
            <div style="font-size:11px;color:var(--text-sub);margin-top:2px;">${escapeGrowthHtml(it.sub)}</div>
            ${it.desc ? `<div style="font-size:12px;color:var(--text-main);margin-top:4px;line-height:1.4;">${escapeGrowthHtml(it.desc.slice(0, 180))}${it.desc.length > 180 ? "…" : ""}</div>` : ""}
          </div>
          <button
            type="button"
            class="btn-primary"
            data-pick-id="${escapeGrowthHtml(it.id)}"
            onclick="selectGrowthPickerItem(this.dataset.pickId)"
            ${isUsed ? "disabled" : ""}
          >選擇</button>
        </div>
      `;
    })
    .join("");
}
