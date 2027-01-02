/**
 * ROX 20 職業技能與影裝索引表（實際資料按所選職業於 js/data/jobs/job_<lineId>.js 懶載入）
 */
const JOBS_INDEX_DB = {
  "jobIdToLine": {
    "rune_knight_4th": "1113",
    "royal_guard_4th": "1123",
    "archbishop_4th": "1213",
    "sura_4th": "1223",
    "warlock_4th": "1313",
    "sorcerer_4th": "1323",
    "guillotine_4th": "1413",
    "shadow_chaser_4th": "1423",
    "ranger_4th": "1513",
    "minstrel_4th": "1523",
    "wanderer_4th": "1533",
    "mechanic_4th": "1613",
    "genetic_4th": "1623",
    "rebellion_4th": "1713",
    "ninja_male_4th": "1813",
    "ninja_female_4th": "1823",
    "star_emperor_4th": "1913",
    "soul_linker_4th": "1923",
    "summoner_4th": "2013",
    "super_novice_4th": "1014"
  },
  "lines": [
    {
      "lineId": "1113",
      "name": "盧恩龍爵",
      "baseClass": "劍士",
      "weaponsText": "單手劍、雙手劍、雙手矛",
      "skillCount": 60,
      "shadowWeapons": [
        {
          "id": "110001",
          "name": "影裝·呈劍",
          "weaponText": "雙手 雙手劍"
        },
        {
          "id": "110002",
          "name": "影裝·征矛",
          "weaponText": "雙手 雙手矛"
        },
        {
          "id": "110003",
          "name": "影裝·侍劍義盾",
          "weaponText": "主手 單手劍＋副手 盾"
        }
      ]
    },
    {
      "lineId": "1123",
      "name": "帝國聖衛軍",
      "baseClass": "劍士",
      "weaponsText": "單手劍、雙手劍、雙手矛",
      "skillCount": 61,
      "shadowWeapons": [
        {
          "id": "112001",
          "name": "影裝·霧影闊劍",
          "weaponText": "雙手 雙手劍"
        },
        {
          "id": "112102",
          "name": "影裝·暮之槍",
          "weaponText": "雙手 雙手矛"
        },
        {
          "id": "112203",
          "name": "影裝·罪者劍盾",
          "weaponText": "主手 單手劍＋副手 盾"
        }
      ]
    },
    {
      "lineId": "1213",
      "name": "樞機主教",
      "baseClass": "服事",
      "weaponsText": "單手杖、鈍器、書",
      "skillCount": 66,
      "shadowWeapons": [
        {
          "id": "120001",
          "name": "影裝·堅錘羽盾",
          "weaponText": "主手 鈍器＋副手 盾"
        },
        {
          "id": "120002",
          "name": "影裝·祭杖羽盾",
          "weaponText": "主手 單手杖＋副手 盾"
        },
        {
          "id": "120003",
          "name": "影裝·術典",
          "weaponText": "主手 書籍＋副手 書籍"
        }
      ]
    },
    {
      "lineId": "1223",
      "name": "聖裁者",
      "baseClass": "服事",
      "weaponsText": "輕型拳套、重型拳套",
      "skillCount": 63,
      "shadowWeapons": [
        {
          "id": "122001",
          "name": "影裝·幽魂拳套",
          "weaponText": "雙手 重型拳套"
        },
        {
          "id": "122101",
          "name": "影裝·暗星拳套",
          "weaponText": "雙手 輕型拳套"
        }
      ]
    },
    {
      "lineId": "1313",
      "name": "禁咒魔導士",
      "baseClass": "魔法師",
      "weaponsText": "單手杖、雙手杖",
      "skillCount": 62,
      "shadowWeapons": [
        {
          "id": "130001",
          "name": "影裝·祭杖羽盾",
          "weaponText": "主手 單手杖＋副手 盾"
        },
        {
          "id": "130002",
          "name": "影裝·序杖",
          "weaponText": "雙手 雙手杖"
        }
      ]
    },
    {
      "lineId": "1323",
      "name": "元素支配者",
      "baseClass": "魔法師",
      "weaponsText": "單手杖、書",
      "skillCount": 66,
      "shadowWeapons": [
        {
          "id": "132001",
          "name": "影裝·亡語法典",
          "weaponText": "主手 書籍＋副手 書籍"
        },
        {
          "id": "132002",
          "name": "影裝·遊羽權杖",
          "weaponText": "雙手 雙手杖"
        }
      ]
    },
    {
      "lineId": "1413",
      "name": "十字影武",
      "baseClass": "盜賊",
      "weaponsText": "短劍、拳刃",
      "skillCount": 57,
      "shadowWeapons": [
        {
          "id": "140001",
          "name": "影裝·幻匕",
          "weaponText": "主手 短劍＋副手 短劍"
        },
        {
          "id": "140002",
          "name": "影裝·逆刃",
          "weaponText": "雙手 拳刃"
        }
      ]
    },
    {
      "lineId": "1423",
      "name": "深淵追跡者",
      "baseClass": "盜賊",
      "weaponsText": "短劍、長弓",
      "skillCount": 60,
      "shadowWeapons": [
        {
          "id": "142001",
          "name": "影裝·嘆息之刃",
          "weaponText": "主手 短劍＋副手 短劍"
        },
        {
          "id": "142002",
          "name": "影裝·伏魔長弓",
          "weaponText": "雙手 長弓"
        }
      ]
    },
    {
      "lineId": "1513",
      "name": "風鷹狩獵者",
      "baseClass": "弓箭手",
      "weaponsText": "短弓、長弓",
      "skillCount": 57,
      "shadowWeapons": [
        {
          "id": "150001",
          "name": "影裝·界弓",
          "weaponText": "雙手 短弓"
        },
        {
          "id": "150002",
          "name": "影裝·銀弓",
          "weaponText": "雙手 長弓"
        }
      ]
    },
    {
      "lineId": "1523",
      "name": "天籟頌者",
      "baseClass": "弓箭手",
      "weaponsText": "樂器",
      "skillCount": 60,
      "shadowWeapons": [
        {
          "id": "152001",
          "name": "影裝·虛像之琴",
          "weaponText": "雙手 樂器"
        }
      ]
    },
    {
      "lineId": "1533",
      "name": "樂之舞靈",
      "baseClass": "弓箭手",
      "weaponsText": "鞭子",
      "skillCount": 60,
      "shadowWeapons": [
        {
          "id": "153001",
          "name": "影裝·月蝕長鞭",
          "weaponText": "雙手 鞭子"
        }
      ]
    },
    {
      "lineId": "1613",
      "name": "機甲神匠",
      "baseClass": "商人",
      "weaponsText": "鈍器、單手斧、雙手斧",
      "skillCount": 61,
      "shadowWeapons": [
        {
          "id": "160001",
          "name": "影裝·堅錘羽盾",
          "weaponText": "主手 鈍器＋副手 盾"
        },
        {
          "id": "160002",
          "name": "影裝·源斧義盾",
          "weaponText": "主手 單手斧＋副手 盾"
        },
        {
          "id": "160003",
          "name": "影裝·漠斧",
          "weaponText": "雙手 雙手斧"
        }
      ]
    },
    {
      "lineId": "1623",
      "name": "生命締造者",
      "baseClass": "商人",
      "weaponsText": "鈍器、單手斧、雙手斧",
      "skillCount": 62,
      "shadowWeapons": [
        {
          "id": "162001",
          "name": "影裝·孤夜之斧",
          "weaponText": "雙手 雙手斧"
        },
        {
          "id": "162002",
          "name": "影裝·煉獄錘盾",
          "weaponText": "主手 鈍器＋副手 盾"
        },
        {
          "id": "162003",
          "name": "影裝·破滅斧盾",
          "weaponText": "主手 單手斧＋副手 盾"
        }
      ]
    },
    {
      "lineId": "1713",
      "name": "夜行使",
      "baseClass": "神槍手",
      "weaponsText": "自動來福槍、狙擊來福槍、霰彈槍、手槍",
      "skillCount": 58,
      "shadowWeapons": [
        {
          "id": "170001",
          "name": "影裝·悼亡輓歌",
          "weaponText": "主手 自動來福槍＋副手 手槍"
        },
        {
          "id": "170002",
          "name": "影裝·晦暗長夜",
          "weaponText": "主手 狙擊來福槍＋副手 霰彈槍"
        }
      ]
    },
    {
      "lineId": "1813",
      "name": "蜃氣樓",
      "baseClass": "忍者",
      "weaponsText": "風魔飛鏢、忍刀",
      "skillCount": 62,
      "shadowWeapons": [
        {
          "id": "180001",
          "name": "影裝·朧月",
          "weaponText": "雙手 忍刀"
        },
        {
          "id": "180002",
          "name": "影裝·建御雷",
          "weaponText": "雙手 風魔飛鏢"
        }
      ]
    },
    {
      "lineId": "1823",
      "name": "不知火",
      "baseClass": "忍者",
      "weaponsText": "風魔飛鏢、忍刀",
      "skillCount": 62,
      "shadowWeapons": [
        {
          "id": "180001",
          "name": "影裝·朧月",
          "weaponText": "雙手 忍刀"
        },
        {
          "id": "180002",
          "name": "影裝·建御雷",
          "weaponText": "雙手 風魔飛鏢"
        }
      ]
    },
    {
      "lineId": "1913",
      "name": "天帝",
      "baseClass": "跆拳",
      "weaponsText": "祕笈",
      "skillCount": 64,
      "shadowWeapons": [
        {
          "id": "190001",
          "name": "影裝·地跆品勢",
          "weaponText": "雙手 祕笈"
        }
      ]
    },
    {
      "lineId": "1923",
      "name": "契靈士",
      "baseClass": "跆拳",
      "weaponsText": "單手杖、雙手杖",
      "skillCount": 61,
      "shadowWeapons": [
        {
          "id": "192001",
          "name": "影裝·寒鋒杖盾",
          "weaponText": "主手 單手杖＋副手 盾"
        },
        {
          "id": "192002",
          "name": "影裝·噩炎之杖",
          "weaponText": "雙手 雙手杖"
        }
      ]
    },
    {
      "lineId": "2013",
      "name": "魂靈師",
      "baseClass": "術士",
      "weaponsText": "短劍、單手杖",
      "skillCount": 49,
      "shadowWeapons": [
        {
          "id": "200001",
          "name": "影裝·罰罪短劍",
          "weaponText": "主手 短劍＋副手 短劍"
        },
        {
          "id": "200002",
          "name": "影裝澈影杖盾",
          "weaponText": "主手 單手杖＋副手 盾"
        }
      ]
    },
    {
      "lineId": "1014",
      "name": "終極初心者",
      "baseClass": "一轉初心者",
      "weaponsText": "單手杖、單手劍、單手斧、短劍、鈍器",
      "skillCount": 81,
      "shadowWeapons": [
        {
          "id": "101001",
          "name": "影裝·食靈",
          "weaponText": "主手 短劍＋副手 盾"
        },
        {
          "id": "101002",
          "name": "影裝·終焉",
          "weaponText": "主手 鈍器＋副手 盾"
        },
        {
          "id": "101003",
          "name": "影裝·征服者",
          "weaponText": "主手 單手劍或單手斧＋副手 盾"
        },
        {
          "id": "101004",
          "name": "影裝·奔流",
          "weaponText": "主手 單手杖＋副手 盾"
        }
      ]
    }
  ]
};
