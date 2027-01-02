/**
 * ROX 神格獨立資料庫 (金色神格專用：8 顆金色神格主屬性+靈光 / 48 條固定副詞條池 / 6 大詞綴套裝)
 * 可直接手動編輯 flashes / subStatPool / affixSets 進行版本維護。
 */
const DIVINITY_DB = {
  "goldOnlyNote": "僅提供金色神格配置（藍／紫神格不開放配置）。每顆金色神格可強化 +0～+7（初始 3 條副詞條，+2/+4/+6/+7 各解鎖 1 條，共 7 條）並攜帶 2 條神格詞綴。",
  "maxGoldSlots": 8,
  "maxEnhance": 7,
  "subSlotCountByEnhance": [
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    7
  ],
  "maxAffixTotal": 16,
  "flashes": [
    {
      "id": "div_104",
      "name": "永恆之槍",
      "tag": "PVE增傷",
      "note": "強化滿有1%機率啟動",
      "summary": "普攻/技能觸發對魔物(小怪/MVP/Mini/BOSS)增傷 +84%（6秒/CD12秒）",
      "effect": "【靈光】造成普攻或技能傷害時有10%|20%機率獲得增益效果，對所有普通小怪，MVP、Mini、BOSS的傷害增加84%，持續6秒，冷卻12秒。",
      "baseStats": [
        {
          "key": "max_hp",
          "label": "最大 HP",
          "base": 9600,
          "step": 4800,
          "isPct": false
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_204",
      "name": "雷霆之錘",
      "tag": "受治療爆發",
      "note": "強化滿有1%機率啟動",
      "summary": "受治療觸發物/魔吸血 +84%、物/魔攻% +84%（6秒/CD12秒）",
      "effect": "【靈光】自身被治療時，有25%機率獲得增益效果，物理/魔法吸血提升84%，物理/魔法攻擊百分比提升84%，持續6秒，冷卻12秒。",
      "baseStats": [
        {
          "key": "max_sp",
          "label": "最大 SP",
          "base": 300,
          "step": 150,
          "isPct": false
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_304",
      "name": "弑神之劍",
      "tag": "高傷減免爆發",
      "note": "強化滿有1%機率啟動",
      "summary": "單次受傷>20%MaxHP時80%機率減傷60%，觸發物/魔攻% +120%（6秒/CD12秒）",
      "effect": "【靈光】當每次受到超過自身MaxHp20%的單次傷害時，有80%機率減免其中60%的傷害（可減免真實傷害）。觸發後物理和魔法攻擊力百分比提升120%。持續6秒，冷卻12秒。",
      "baseStats": [
        {
          "key": "p_atk",
          "label": "物理攻擊",
          "base": 60,
          "step": 30,
          "isPct": false
        },
        {
          "key": "m_atk",
          "label": "魔法攻擊",
          "base": 60,
          "step": 30,
          "isPct": false
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_404",
      "name": "縛狼之鏈",
      "tag": "召喚物斬殺",
      "note": "強化滿有1%機率啟動",
      "summary": "攻擊詞綴召喚物可直接斬殺（CD24秒）",
      "effect": "【靈光】對詞綴召喚出的召喚物造成普攻或技能傷害時，可直接將其斬殺，冷卻時間24秒。",
      "baseStats": [
        {
          "key": "p_def",
          "label": "物理防禦",
          "base": 60,
          "step": 30,
          "isPct": false
        },
        {
          "key": "m_def",
          "label": "魔法防禦",
          "base": 60,
          "step": 30,
          "isPct": false
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_504",
      "name": "風暴之戟",
      "tag": "受擊反傷",
      "note": "強化滿有1%機率啟動",
      "summary": "受擊20%機率4米範圍1680%無視防禦自適應傷害（CD24秒，高暴擊可暴擊）",
      "effect": "【靈光】受到傷害時有20%機率對傷害來源及其4米範圍內的敵方單位造成1680%無視防禦的武器屬性自適應傷害，冷卻24秒。當自身最終暴擊大於最終物理穿透或最終魔法穿透時，該傷害可以暴擊。",
      "baseStats": [
        {
          "key": "p_atk_pct",
          "label": "物理攻擊 %",
          "base": 2,
          "step": 1,
          "isPct": true
        },
        {
          "key": "m_atk_pct",
          "label": "魔法攻擊 %",
          "base": 2,
          "step": 1,
          "isPct": true
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_604",
      "name": "歡唱之琴",
      "tag": "自動念咒",
      "note": "強化滿有1%機率啟動",
      "summary": "攻擊35%|70%機率觸發神之憤怒2段共3231%自適應傷害（CD16秒）",
      "effect": "【靈光】造成普攻或技能傷害時有35%|70%機率對目標自動念咒【神之憤怒】，在範圍半徑5米內造成2次傷害共3231%武器屬性自適應傷害，冷卻16秒。當自身最終暴擊大於最終物理穿透或最終魔法穿透時，該傷害可以暴擊。",
      "baseStats": [
        {
          "key": "max_hp_pct",
          "label": "最大 HP %",
          "base": 2,
          "step": 1,
          "isPct": true
        },
        {
          "key": "max_sp_pct",
          "label": "最大 SP %",
          "base": 2,
          "step": 1,
          "isPct": true
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_704",
      "name": "凜冬之弓",
      "tag": "負面免疫",
      "note": "強化滿有1%機率啟動",
      "summary": "受MVP/Mini負面時20%機率免疫並持續6秒（CD18秒），無視40負面抵抗/減免",
      "effect": "【靈光】受到來自於MVP、Mini施加的負面狀態時，有20%機率直接免疫該負面狀態，並在6秒內免疫所有負面狀態，每18秒最多觸發一次。免疫效果可對MVP和Mini詞綴施加的病毒、限制視野、灼燒、寒氣、腐蝕效果生效，但MVP和Mini擁有的部分特定的負面效果無法被該效果免疫。自身對MVP、Mini施加負面狀態時無視其40點負面狀態抵抗和負面狀態減免。",
      "baseStats": [
        {
          "key": "p_def_pct",
          "label": "物理防禦 %",
          "base": 4,
          "step": 2,
          "isPct": true
        },
        {
          "key": "m_def_pct",
          "label": "魔法防禦 %",
          "base": 4,
          "step": 2,
          "isPct": true
        }
      ],
      "passiveStats": {}
    },
    {
      "id": "div_804",
      "name": "割魂之鐮",
      "tag": "最終增傷",
      "note": "強化滿有1%機率啟動",
      "summary": "常駐所有種族增傷 +5%；攻擊同/異最高元素屬性魔物觸發最終傷害加深 +84%/+28%（10秒/CD20秒）",
      "effect": "【靈光】當攻擊與自身最高元素屬性增強的屬性相同的魔物時，提高自身84%的最終傷害加深；當攻擊與自身最高元素屬性增強的屬性不相同的魔物時，提高自身28%的最終傷害加深。持續10秒，每20秒最多觸發一次。自身對所有種族魔物增傷增加5%，並在擊敗魔物後額外獲得5%Job經驗（不計算奧丁加成經驗以及活動經驗）。",
      "baseStats": [
        {
          "key": "final_p_reduce",
          "label": "最終物傷減免 %",
          "base": 2,
          "step": 1,
          "isPct": true
        },
        {
          "key": "final_m_reduce",
          "label": "最終魔傷減免 %",
          "base": 2,
          "step": 1,
          "isPct": true
        }
      ],
      "passiveStats": {
        "all_race_dmg": 5
      }
    }
  ],
  "subStatPool": [
    {
      "id": "sub_str",
      "label": "力量 +105",
      "group": "六維主屬性",
      "stats": {
        "str": 105
      }
    },
    {
      "id": "sub_agi",
      "label": "敏捷 +105",
      "group": "六維主屬性",
      "stats": {
        "agi": 105
      }
    },
    {
      "id": "sub_vit",
      "label": "體質 +105",
      "group": "六維主屬性",
      "stats": {
        "vit": 105
      }
    },
    {
      "id": "sub_int",
      "label": "智力 +105",
      "group": "六維主屬性",
      "stats": {
        "int": 105
      }
    },
    {
      "id": "sub_dex",
      "label": "靈巧 +105",
      "group": "六維主屬性",
      "stats": {
        "dex": 105
      }
    },
    {
      "id": "sub_luk",
      "label": "幸運 +105",
      "group": "六維主屬性",
      "stats": {
        "luk": 105
      }
    },
    {
      "id": "sub_str_pct",
      "label": "力量提升 +8%",
      "group": "六維百分比",
      "stats": {
        "str_pct": 8
      }
    },
    {
      "id": "sub_agi_pct",
      "label": "敏捷提升 +8%",
      "group": "六維百分比",
      "stats": {
        "agi_pct": 8
      }
    },
    {
      "id": "sub_vit_pct",
      "label": "體質提升 +8%",
      "group": "六維百分比",
      "stats": {
        "vit_pct": 8
      }
    },
    {
      "id": "sub_int_pct",
      "label": "智力提升 +8%",
      "group": "六維百分比",
      "stats": {
        "int_pct": 8
      }
    },
    {
      "id": "sub_dex_pct",
      "label": "靈巧提升 +8%",
      "group": "六維百分比",
      "stats": {
        "dex_pct": 8
      }
    },
    {
      "id": "sub_luk_pct",
      "label": "幸運提升 +8%",
      "group": "六維百分比",
      "stats": {
        "luk_pct": 8
      }
    },
    {
      "id": "sub_p_atk_pct",
      "label": "物理攻擊 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "p_atk_pct": 21
      }
    },
    {
      "id": "sub_m_atk_pct",
      "label": "魔法攻擊 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "m_atk_pct": 21
      }
    },
    {
      "id": "sub_final_pen",
      "label": "最終物防穿透 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "final_pen": 21
      }
    },
    {
      "id": "sub_final_m_pen",
      "label": "最終魔防穿透 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "final_m_pen": 21
      }
    },
    {
      "id": "sub_p_dmg_add",
      "label": "物傷附加 +6300",
      "group": "攻擊與輸出",
      "stats": {
        "p_dmg_add": 6300
      }
    },
    {
      "id": "sub_m_dmg_add",
      "label": "魔傷附加 +6300",
      "group": "攻擊與輸出",
      "stats": {
        "m_dmg_add": 6300
      }
    },
    {
      "id": "sub_p_dmg_add_pct",
      "label": "物傷附加百分比 +42%",
      "group": "攻擊與輸出",
      "stats": {
        "p_dmg_add_pct": 42
      }
    },
    {
      "id": "sub_m_dmg_add_pct",
      "label": "魔傷附加百分比 +42%",
      "group": "攻擊與輸出",
      "stats": {
        "m_dmg_add_pct": 42
      }
    },
    {
      "id": "sub_final_p_dmg",
      "label": "最終物傷附加 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "final_p_dmg": 21
      }
    },
    {
      "id": "sub_final_m_dmg",
      "label": "最終魔傷附加 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "final_m_dmg": 21
      }
    },
    {
      "id": "sub_final_crit",
      "label": "最終暴擊 +21%",
      "group": "攻擊與輸出",
      "stats": {
        "final_crit": 21
      }
    },
    {
      "id": "sub_crit_dmg",
      "label": "暴傷附加 +42%",
      "group": "攻擊與輸出",
      "stats": {
        "crit_dmg": 42
      }
    },
    {
      "id": "sub_final_aspd",
      "label": "最終攻速 +105%",
      "group": "攻擊與輸出",
      "stats": {
        "final_aspd": 105
      }
    },
    {
      "id": "sub_final_haste",
      "label": "最終急速 +11%",
      "group": "攻擊與輸出",
      "stats": {
        "final_haste": 11
      }
    },
    {
      "id": "sub_size_large",
      "label": "對大體型魔物增傷 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "size_large": 26
      }
    },
    {
      "id": "sub_size_medium",
      "label": "對中體型魔物增傷 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "size_medium": 26
      }
    },
    {
      "id": "sub_size_small",
      "label": "對小體型魔物增傷 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "size_small": 26
      }
    },
    {
      "id": "sub_elem_holy_neutral",
      "label": "聖無屬性增強 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "elem_holy": 26,
        "elem_neutral": 26
      }
    },
    {
      "id": "sub_elem_earth_fire",
      "label": "地火屬性增強 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "elem_earth": 26,
        "elem_fire": 26
      }
    },
    {
      "id": "sub_elem_water_wind",
      "label": "水風屬性增強 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "elem_water": 26,
        "elem_wind": 26
      }
    },
    {
      "id": "sub_elem_ghost_poison",
      "label": "念毒屬性增強 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "elem_ghost": 26,
        "elem_poison": 26
      }
    },
    {
      "id": "sub_elem_dark_undead",
      "label": "暗不死屬性增強 +26%",
      "group": "體型與元素增傷",
      "stats": {
        "elem_dark": 26,
        "elem_undead": 26
      }
    },
    {
      "id": "sub_max_hp_pct",
      "label": "最大HP +21%",
      "group": "生存與防禦",
      "stats": {
        "max_hp_pct": 21
      }
    },
    {
      "id": "sub_max_sp_pct",
      "label": "最大SP +42%",
      "group": "生存與防禦",
      "stats": {
        "max_sp_pct": 42
      }
    },
    {
      "id": "sub_hp_regen_pct",
      "label": "每5秒恢復HP +11%",
      "group": "生存與防禦",
      "stats": {
        "hp_regen_pct": 11
      }
    },
    {
      "id": "sub_sp_regen_pct",
      "label": "每5秒恢復SP +11%",
      "group": "生存與防禦",
      "stats": {
        "sp_regen_pct": 11
      }
    },
    {
      "id": "sub_final_p_reduce",
      "label": "最終物傷減免 +21%",
      "group": "生存與防禦",
      "stats": {
        "final_p_reduce": 21
      }
    },
    {
      "id": "sub_final_m_reduce",
      "label": "最終魔傷減免 +21%",
      "group": "生存與防禦",
      "stats": {
        "final_m_reduce": 21
      }
    },
    {
      "id": "sub_final_p_def",
      "label": "最終物防效果 +21%",
      "group": "生存與防禦",
      "stats": {
        "final_p_def": 21
      }
    },
    {
      "id": "sub_final_m_def",
      "label": "最終魔防效果 +21%",
      "group": "生存與防禦",
      "stats": {
        "final_m_def": 21
      }
    },
    {
      "id": "sub_final_flee",
      "label": "最終閃避 +21%",
      "group": "生存與防禦",
      "stats": {
        "final_flee": 21
      }
    },
    {
      "id": "sub_final_anti_crit",
      "label": "最終防暴 +21%",
      "group": "生存與防禦",
      "stats": {
        "final_anti_crit": 21
      }
    },
    {
      "id": "sub_p_lifesteal",
      "label": "物理吸血 +21%",
      "group": "生存與防禦",
      "stats": {
        "p_lifesteal": 21
      }
    },
    {
      "id": "sub_m_lifesteal",
      "label": "魔法吸血 +21%",
      "group": "生存與防禦",
      "stats": {
        "m_lifesteal": 21
      }
    },
    {
      "id": "sub_p_reflect",
      "label": "物理反彈 +21%",
      "group": "生存與防禦",
      "stats": {
        "p_reflect": 21
      }
    },
    {
      "id": "sub_m_reflect",
      "label": "魔法反彈 +21%",
      "group": "生存與防禦",
      "stats": {
        "m_reflect": 21
      }
    }
  ],
  "affixSets": [
    {
      "id": "shengcai",
      "name": "聖裁",
      "tier3": "被攜帶【聖裁】詞綴的怪物攻擊時，受到的傷害額外降低 30%",
      "tier6": "攻擊攜帶【聖裁】詞綴的怪物時，造成的普攻／技能最終傷害增加 15%"
    },
    {
      "id": "jiepo",
      "name": "揭破",
      "tier3": "被攜帶【揭破】詞綴的怪物攻擊時，受到的傷害額外降低 30%",
      "tier6": "攻擊攜帶【揭破】詞綴的怪物時，造成的普攻／技能最終傷害增加 15%"
    },
    {
      "id": "fangzhou",
      "name": "方舟",
      "tier3": "被攜帶【方舟】詞綴的怪物攻擊時，受到的傷害額外降低 30%",
      "tier6": "攻擊攜帶【方舟】詞綴的怪物時，造成的普攻／技能最終傷害增加 15%"
    },
    {
      "id": "jianmie",
      "name": "殲滅",
      "tier3": "被攜帶【殲滅】詞綴的怪物攻擊時，受到的傷害額外降低 30%",
      "tier6": "攻擊攜帶【殲滅】詞綴的怪物時，造成的普攻／技能最終傷害增加 15%"
    },
    {
      "id": "jiezhou",
      "name": "解咒",
      "tier3": "被攜帶【解咒】詞綴的怪物攻擊時，受到的傷害額外降低 30%",
      "tier6": "攻擊攜帶【解咒】詞綴的怪物時，造成的普攻／技能最終傷害增加 15%"
    },
    {
      "id": "xianzhi",
      "name": "先知",
      "tier3": "被攜帶【先知】詞綴的怪物攻擊時，受到的傷害額外降低 30%",
      "tier6": "攻擊攜帶【先知】詞綴的怪物時，造成的普攻／技能最終傷害增加 15%"
    }
  ],
  "statPairs": [
    [
      {
        "key": "str",
        "label": "力量 (STR)",
        "unit": ""
      },
      {
        "key": "str_pct",
        "label": "力量提升 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "agi",
        "label": "敏捷 (AGI)",
        "unit": ""
      },
      {
        "key": "agi_pct",
        "label": "敏捷提升 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "vit",
        "label": "體質 (VIT)",
        "unit": ""
      },
      {
        "key": "vit_pct",
        "label": "體質提升 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "int",
        "label": "智力 (INT)",
        "unit": ""
      },
      {
        "key": "int_pct",
        "label": "智力提升 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "dex",
        "label": "靈巧 (DEX)",
        "unit": ""
      },
      {
        "key": "dex_pct",
        "label": "靈巧提升 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "luk",
        "label": "幸運 (LUK)",
        "unit": ""
      },
      {
        "key": "luk_pct",
        "label": "幸運提升 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "p_atk",
        "label": "物理攻擊",
        "unit": ""
      },
      {
        "key": "p_atk_pct",
        "label": "物理攻擊 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "m_atk",
        "label": "魔法攻擊",
        "unit": ""
      },
      {
        "key": "m_atk_pct",
        "label": "魔法攻擊 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "p_def",
        "label": "物理防禦",
        "unit": ""
      },
      {
        "key": "p_def_pct",
        "label": "物理防禦 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "m_def",
        "label": "魔法防禦",
        "unit": ""
      },
      {
        "key": "m_def_pct",
        "label": "魔法防禦 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "max_hp",
        "label": "最大 HP",
        "unit": ""
      },
      {
        "key": "max_hp_pct",
        "label": "最大 HP %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "max_sp",
        "label": "最大 SP",
        "unit": ""
      },
      {
        "key": "max_sp_pct",
        "label": "最大 SP %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "p_dmg_add",
        "label": "物傷附加",
        "unit": ""
      },
      {
        "key": "p_dmg_add_pct",
        "label": "物傷附加 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "m_dmg_add",
        "label": "魔傷附加",
        "unit": ""
      },
      {
        "key": "m_dmg_add_pct",
        "label": "魔傷附加 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "final_p_dmg",
        "label": "最終物傷附加 %",
        "unit": "%"
      },
      {
        "key": "final_m_dmg",
        "label": "最終魔傷附加 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "final_pen",
        "label": "最終物防穿透 %",
        "unit": "%"
      },
      {
        "key": "final_m_pen",
        "label": "最終魔防穿透 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "final_p_reduce",
        "label": "最終物傷減免 %",
        "unit": "%"
      },
      {
        "key": "final_m_reduce",
        "label": "最終魔傷減免 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "final_crit",
        "label": "最終暴擊 %",
        "unit": "%"
      },
      {
        "key": "crit_dmg",
        "label": "暴傷附加 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "final_aspd",
        "label": "最終攻速 %",
        "unit": "%"
      },
      {
        "key": "final_flee",
        "label": "最終閃避 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "p_lifesteal",
        "label": "物理吸血 %",
        "unit": "%"
      },
      {
        "key": "m_lifesteal",
        "label": "魔法吸血 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "p_reflect",
        "label": "物理反彈 %",
        "unit": "%"
      },
      {
        "key": "m_reflect",
        "label": "魔法反彈 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "hp_regen_pct",
        "label": "每5秒恢復HP %",
        "unit": "%"
      },
      {
        "key": "sp_regen_pct",
        "label": "每5秒恢復SP %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "size_large",
        "label": "對大體型魔物增傷 %",
        "unit": "%"
      },
      {
        "key": "size_medium",
        "label": "對中體型魔物增傷 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "size_small",
        "label": "對小體型魔物增傷 %",
        "unit": "%"
      },
      {
        "key": "elem_neutral",
        "label": "無屬性增強 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "elem_fire",
        "label": "火屬性增強 %",
        "unit": "%"
      },
      {
        "key": "elem_water",
        "label": "水屬性增強 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "elem_wind",
        "label": "風屬性增強 %",
        "unit": "%"
      },
      {
        "key": "elem_earth",
        "label": "地屬性增強 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "elem_poison",
        "label": "毒屬性增強 %",
        "unit": "%"
      },
      {
        "key": "elem_dark",
        "label": "暗屬性增強 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "elem_ghost",
        "label": "念屬性增強 %",
        "unit": "%"
      },
      {
        "key": "elem_undead",
        "label": "不死屬性增強 %",
        "unit": "%"
      }
    ],
    [
      {
        "key": "elem_holy",
        "label": "聖屬性增強 %",
        "unit": "%"
      },
      {
        "key": "final_dmg_deepen",
        "label": "最終傷害加深 %",
        "unit": "%"
      }
    ]
  ],
  "statFields": [
    {
      "key": "str",
      "label": "力量 (STR)",
      "unit": ""
    },
    {
      "key": "str_pct",
      "label": "力量提升 %",
      "unit": "%"
    },
    {
      "key": "agi",
      "label": "敏捷 (AGI)",
      "unit": ""
    },
    {
      "key": "agi_pct",
      "label": "敏捷提升 %",
      "unit": "%"
    },
    {
      "key": "vit",
      "label": "體質 (VIT)",
      "unit": ""
    },
    {
      "key": "vit_pct",
      "label": "體質提升 %",
      "unit": "%"
    },
    {
      "key": "int",
      "label": "智力 (INT)",
      "unit": ""
    },
    {
      "key": "int_pct",
      "label": "智力提升 %",
      "unit": "%"
    },
    {
      "key": "dex",
      "label": "靈巧 (DEX)",
      "unit": ""
    },
    {
      "key": "dex_pct",
      "label": "靈巧提升 %",
      "unit": "%"
    },
    {
      "key": "luk",
      "label": "幸運 (LUK)",
      "unit": ""
    },
    {
      "key": "luk_pct",
      "label": "幸運提升 %",
      "unit": "%"
    },
    {
      "key": "p_atk",
      "label": "物理攻擊",
      "unit": ""
    },
    {
      "key": "p_atk_pct",
      "label": "物理攻擊 %",
      "unit": "%"
    },
    {
      "key": "m_atk",
      "label": "魔法攻擊",
      "unit": ""
    },
    {
      "key": "m_atk_pct",
      "label": "魔法攻擊 %",
      "unit": "%"
    },
    {
      "key": "p_def",
      "label": "物理防禦",
      "unit": ""
    },
    {
      "key": "p_def_pct",
      "label": "物理防禦 %",
      "unit": "%"
    },
    {
      "key": "m_def",
      "label": "魔法防禦",
      "unit": ""
    },
    {
      "key": "m_def_pct",
      "label": "魔法防禦 %",
      "unit": "%"
    },
    {
      "key": "max_hp",
      "label": "最大 HP",
      "unit": ""
    },
    {
      "key": "max_hp_pct",
      "label": "最大 HP %",
      "unit": "%"
    },
    {
      "key": "max_sp",
      "label": "最大 SP",
      "unit": ""
    },
    {
      "key": "max_sp_pct",
      "label": "最大 SP %",
      "unit": "%"
    },
    {
      "key": "p_dmg_add",
      "label": "物傷附加",
      "unit": ""
    },
    {
      "key": "p_dmg_add_pct",
      "label": "物傷附加 %",
      "unit": "%"
    },
    {
      "key": "m_dmg_add",
      "label": "魔傷附加",
      "unit": ""
    },
    {
      "key": "m_dmg_add_pct",
      "label": "魔傷附加 %",
      "unit": "%"
    },
    {
      "key": "final_p_dmg",
      "label": "最終物傷附加 %",
      "unit": "%"
    },
    {
      "key": "final_m_dmg",
      "label": "最終魔傷附加 %",
      "unit": "%"
    },
    {
      "key": "final_pen",
      "label": "最終物防穿透 %",
      "unit": "%"
    },
    {
      "key": "final_m_pen",
      "label": "最終魔防穿透 %",
      "unit": "%"
    },
    {
      "key": "final_p_reduce",
      "label": "最終物傷減免 %",
      "unit": "%"
    },
    {
      "key": "final_m_reduce",
      "label": "最終魔傷減免 %",
      "unit": "%"
    },
    {
      "key": "final_crit",
      "label": "最終暴擊 %",
      "unit": "%"
    },
    {
      "key": "crit_dmg",
      "label": "暴傷附加 %",
      "unit": "%"
    },
    {
      "key": "final_aspd",
      "label": "最終攻速 %",
      "unit": "%"
    },
    {
      "key": "final_flee",
      "label": "最終閃避 %",
      "unit": "%"
    },
    {
      "key": "p_lifesteal",
      "label": "物理吸血 %",
      "unit": "%"
    },
    {
      "key": "m_lifesteal",
      "label": "魔法吸血 %",
      "unit": "%"
    },
    {
      "key": "p_reflect",
      "label": "物理反彈 %",
      "unit": "%"
    },
    {
      "key": "m_reflect",
      "label": "魔法反彈 %",
      "unit": "%"
    },
    {
      "key": "hp_regen_pct",
      "label": "每5秒恢復HP %",
      "unit": "%"
    },
    {
      "key": "sp_regen_pct",
      "label": "每5秒恢復SP %",
      "unit": "%"
    },
    {
      "key": "size_large",
      "label": "對大體型魔物增傷 %",
      "unit": "%"
    },
    {
      "key": "size_medium",
      "label": "對中體型魔物增傷 %",
      "unit": "%"
    },
    {
      "key": "size_small",
      "label": "對小體型魔物增傷 %",
      "unit": "%"
    },
    {
      "key": "elem_neutral",
      "label": "無屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_fire",
      "label": "火屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_water",
      "label": "水屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_wind",
      "label": "風屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_earth",
      "label": "地屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_poison",
      "label": "毒屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_dark",
      "label": "暗屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_ghost",
      "label": "念屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_undead",
      "label": "不死屬性增強 %",
      "unit": "%"
    },
    {
      "key": "elem_holy",
      "label": "聖屬性增強 %",
      "unit": "%"
    },
    {
      "key": "final_dmg_deepen",
      "label": "最終傷害加深 %",
      "unit": "%"
    }
  ]
};
