/**
 * ROX 戰鬥成就勳章獨立資料庫 (8 槽位 / 38 枚勳章 / 銅銀金三階)
 * 可直接手動編輯或新增 medals 陣列項目進行版本維護。
 */
const BATTLE_ACHIEVEMENT_DB = {
  "qualities": [
    "銅",
    "銀",
    "金"
  ],
  "types": [
    "主屬性",
    "攻擊",
    "防禦"
  ],
  "slots": [
    {
      "id": 1,
      "type": "主屬性",
      "unlockText": "預設開放"
    },
    {
      "id": 5,
      "type": "主屬性",
      "unlockText": "預設開放"
    },
    {
      "id": 6,
      "type": "攻擊",
      "unlockText": "預設開放"
    },
    {
      "id": 7,
      "type": "攻擊",
      "unlockText": "需擁有 6 枚銀色任意勳章"
    },
    {
      "id": 8,
      "type": "攻擊",
      "unlockText": "需擁有 12 枚金色任意勳章"
    },
    {
      "id": 2,
      "type": "防禦",
      "unlockText": "預設開放"
    },
    {
      "id": 3,
      "type": "防禦",
      "unlockText": "需擁有 3 枚銀色防禦勳章"
    },
    {
      "id": 4,
      "type": "防禦",
      "unlockText": "需擁有 6 枚金色防禦勳章"
    }
  ],
  "medals": [
    {
      "id": "1001",
      "name": "移山之章",
      "type": "主屬性",
      "group": "副本",
      "location": "下水道金庫",
      "props": [
        {
          "key": "str",
          "name": "力量",
          "isPct": false,
          "values": [
            48,
            72,
            120
          ]
        }
      ]
    },
    {
      "id": "1002",
      "name": "魔力刻印",
      "type": "攻擊",
      "group": "副本",
      "location": "海盜船長室",
      "props": [
        {
          "key": "m_atk",
          "name": "魔法攻擊",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "1003",
      "name": "猛火刻印",
      "type": "攻擊",
      "group": "副本",
      "location": "古代金字塔",
      "props": [
        {
          "key": "elem_fire",
          "name": "火屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "1004",
      "name": "波紋刻印",
      "type": "攻擊",
      "group": "副本",
      "location": "失落神殿",
      "props": [
        {
          "key": "final_m_pen",
          "name": "最終魔防穿透",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "1005",
      "name": "玄土刻印",
      "type": "攻擊",
      "group": "副本",
      "location": "月光洞穴",
      "props": [
        {
          "key": "elem_earth",
          "name": "地屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "1006",
      "name": "中和徽記",
      "type": "防禦",
      "group": "副本",
      "location": "惡魔古堡",
      "props": [
        {
          "key": "final_m_def",
          "name": "最終魔防效果",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "1007",
      "name": "堅守徽記",
      "type": "防禦",
      "group": "副本",
      "location": "封印之島",
      "props": [
        {
          "key": "anti_crit_pts",
          "name": "防暴",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "1008",
      "name": "防禦徽記",
      "type": "防禦",
      "group": "副本",
      "location": "機械工廠",
      "props": [
        {
          "key": "p_dmg_reduce",
          "name": "物傷減免",
          "isPct": false,
          "values": [
            1680,
            2520,
            4200
          ]
        }
      ]
    },
    {
      "id": "2001",
      "name": "強魄之章",
      "type": "主屬性",
      "group": "協作",
      "location": "恩德勒斯塔",
      "props": [
        {
          "key": "vit",
          "name": "體質",
          "isPct": false,
          "values": [
            48,
            72,
            120
          ]
        }
      ]
    },
    {
      "id": "2002",
      "name": "護甲徽記",
      "type": "防禦",
      "group": "協作",
      "location": "異界之門",
      "props": [
        {
          "key": "p_def",
          "name": "物理防禦",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "2003",
      "name": "聖光刻印",
      "type": "攻擊",
      "group": "協作",
      "location": "試煉幻境",
      "props": [
        {
          "key": "elem_holy",
          "name": "聖屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "3001",
      "name": "咒毒刻印",
      "type": "攻擊",
      "group": "競技",
      "location": "GVG",
      "props": [
        {
          "key": "elem_poison",
          "name": "毒屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "3002",
      "name": "精巧之章",
      "type": "主屬性",
      "group": "競技",
      "location": "王牌爭霸賽",
      "props": [
        {
          "key": "dex",
          "name": "靈巧",
          "isPct": false,
          "values": [
            48,
            72,
            120
          ]
        }
      ]
    },
    {
      "id": "3003",
      "name": "陣地徽記",
      "type": "防禦",
      "group": "競技",
      "location": "公會KVM",
      "props": [
        {
          "key": "final_p_def",
          "name": "最終物防效果",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4001",
      "name": "餘震刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "皮里恩",
      "props": [
        {
          "key": "final_pen",
          "name": "最終物防穿透",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4002",
      "name": "疾行之章",
      "type": "主屬性",
      "group": "MVP",
      "location": "蜂后",
      "props": [
        {
          "key": "agi",
          "name": "敏捷",
          "isPct": false,
          "values": [
            48,
            72,
            120
          ]
        }
      ]
    },
    {
      "id": "4003",
      "name": "強能刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "虎王",
      "props": [
        {
          "key": "m_dmg_add",
          "name": "魔傷附加",
          "isPct": false,
          "values": [
            1680,
            2520,
            4200
          ]
        }
      ]
    },
    {
      "id": "4004",
      "name": "閃爍徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "魔鬼大烏賊",
      "props": [
        {
          "key": "final_flee",
          "name": "最終閃避",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4005",
      "name": "鎮念刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "獸人英雄",
      "props": [
        {
          "key": "elem_ghost",
          "name": "念屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "4006",
      "name": "冷靜刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "蟻后",
      "props": [
        {
          "key": "haste_pts",
          "name": "急速",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4007",
      "name": "生命徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "法老王",
      "props": [
        {
          "key": "max_hp_pct",
          "name": "最大HP",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4008",
      "name": "魔抗徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "獸人酋長",
      "props": [
        {
          "key": "m_def",
          "name": "魔法防禦",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4009",
      "name": "堅盾徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "死靈",
      "props": [
        {
          "key": "final_p_reduce",
          "name": "最終物傷減免",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4010",
      "name": "巧運之章",
      "type": "主屬性",
      "group": "MVP",
      "location": "古埃及王",
      "props": [
        {
          "key": "luk",
          "name": "幸運",
          "isPct": false,
          "values": [
            48,
            72,
            120
          ]
        }
      ]
    },
    {
      "id": "4011",
      "name": "輔魔刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "時間管理人",
      "props": [
        {
          "key": "final_m_dmg",
          "name": "最終魔傷附加",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4012",
      "name": "法穿刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "夢羅克",
      "props": [
        {
          "key": "m_pen",
          "name": "魔防穿透",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4101",
      "name": "狂暴刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "藍瘋兔",
      "props": [
        {
          "key": "crit_pts",
          "name": "暴擊",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4102",
      "name": "征服刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "龍蠅",
      "props": [
        {
          "key": "p_atk",
          "name": "物理攻擊",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4103",
      "name": "消散徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "波利之王",
      "props": [
        {
          "key": "m_dmg_reduce",
          "name": "魔傷減免",
          "isPct": false,
          "values": [
            1680,
            2520,
            4200
          ]
        }
      ]
    },
    {
      "id": "4104",
      "name": "奮迅刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "幽靈波利",
      "props": [
        {
          "key": "aspd_pts",
          "name": "攻速",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4105",
      "name": "穿甲刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "大腳龍蝦",
      "props": [
        {
          "key": "p_pen",
          "name": "物防穿透",
          "isPct": false,
          "values": [
            480,
            720,
            1200
          ]
        }
      ]
    },
    {
      "id": "4106",
      "name": "睿智之章",
      "type": "主屬性",
      "group": "MVP",
      "location": "蛙王",
      "props": [
        {
          "key": "int",
          "name": "智力",
          "isPct": false,
          "values": [
            48,
            72,
            120
          ]
        }
      ]
    },
    {
      "id": "4107",
      "name": "祈水刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "惡魔波利",
      "props": [
        {
          "key": "elem_water",
          "name": "水屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "4108",
      "name": "飲魔徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "天使波利",
      "props": [
        {
          "key": "final_m_reduce",
          "name": "最終魔傷減免",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4109",
      "name": "強兵刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "流浪之狼",
      "props": [
        {
          "key": "p_dmg_add",
          "name": "物傷附加",
          "isPct": false,
          "values": [
            1680,
            2520,
            4200
          ]
        }
      ]
    },
    {
      "id": "4110",
      "name": "助攻刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "暗黑祭司",
      "props": [
        {
          "key": "final_p_dmg",
          "name": "最終物傷附加",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    },
    {
      "id": "4111",
      "name": "疾風刻印",
      "type": "攻擊",
      "group": "MVP",
      "location": "凱美拉",
      "props": [
        {
          "key": "elem_wind",
          "name": "風屬性增強",
          "isPct": true,
          "values": [
            20,
            30,
            50
          ]
        }
      ]
    },
    {
      "id": "4112",
      "name": "固守徽記",
      "type": "防禦",
      "group": "MVP",
      "location": "弑神者",
      "props": [
        {
          "key": "final_anti_crit",
          "name": "最終防暴",
          "isPct": true,
          "values": [
            16,
            24,
            40
          ]
        }
      ]
    }
  ]
};
