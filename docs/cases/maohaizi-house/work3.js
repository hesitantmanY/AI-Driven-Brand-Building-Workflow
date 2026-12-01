/* ============================================================
 maohaizi-house / work3 — 价值主张与定位 (T09 filled)
 v2 schema：与 Work3.defaultData() 严格对齐。
 2026-08-28: 升级 work3 数据到 v2（identity 独立、scenarios 数组、painMap/candidates 加 scenarioId、
 scoring 落到 6 维、matrix 选 2 个），切换 case 时不再触发迁移 toast。
 ============================================================ */
(function(){
  const data = {
  "context": {
    "sbuName": "毛孩子之家",
    "sbuOneLine": "西南区域宠物服务，CKU/NGKC 全员认证洗护师",
    "targetMarket": "成都核心 90/95 后",
    "targetMarketReason": "客单价高、抖音同城生态成熟、毛孩子之家 2 年本地口碑可复用，12 个月内可贡献 50% 营收增长",
    "tier1": {
      "marketId": "m1",
      "name": "成都核心（2-3 家新店）",
      "rationale": "客单价高、抖音同城生态成熟、毛孩子之家 2 年本地口碑可复用，12 个月内可贡献 50% 营收增长"
    },
    "tier2": [
      {
        "marketId": "m2",
        "name": "重庆（1 家新店）"
      }
    ],
    "personas": [
      {
        "id": "p1",
        "name": "",
        "painPoints": "猫应激反应、洗护师不专业"
      },
      {
        "id": "p2",
        "name": "",
        "painPoints": "寄养不放心、价格不透明"
      },
      {
        "id": "p3",
        "name": "",
        "painPoints": "出差寄养、找不到靠谱店"
      }
    ],
    "valueFramework": [
      "CKU/NGKC 认证",
      "无应激环境",
      "24h 直播",
      "联名摄影"
    ],
    "hasSurvey": true
  },
  "scenarios": [
    {
      "id": "s1",
      "name": "90/95 后日常洗护",
      "description": "90/95 后铲屎官找 CKU 认证洗护师+无应激环境",
      "personaIds": [
        "p1",
        "p2"
      ],
      "needStrength": {
        "pain": "中",
        "willingness": "高",
        "frequency": "月度"
      },
      "selected": true
    },
    {
      "id": "s2",
      "name": "出差寄养+接送",
      "description": "出差/旅行寄养要 24h 直播+接送",
      "personaIds": [
        "p2",
        "p3"
      ],
      "needStrength": {
        "pain": "高",
        "willingness": "高",
        "frequency": "季度"
      },
      "selected": true
    },
    {
      "id": "s3",
      "name": "家庭客跨店月卡",
      "description": "二线家庭客要洗护+跨店月卡+联名",
      "personaIds": [
        "p2"
      ],
      "needStrength": {
        "pain": "低",
        "willingness": "中",
        "frequency": "月度"
      },
      "selected": false
    }
  ],
  "mining": {
    "documents": [
      "毛孩子之家的洗护师很温柔，我家猫不害怕。",
      "实时直播看着放心，铲屎官出门心里踏实。",
      "希望洗护师都持证上岗，CKU 认证的更专业。",
      "无应激环境做到了，猫主子不再炸毛。",
      "联名宠物摄影不错，可以和洗护打包。",
      "会员月卡能不能跨店通用？",
      "出差寄养能不能接送？",
      "美团/大众点评的 5 折券用着划算。",
      "希望有\"科学养宠\"内容更新，公众号不错。",
      "洗护师穿统一服装，专业感强。"
    ],
    "includeWork1Open": true,
    "includeWork1Themes": true,
    "ldaParams": {
      "k": 3,
      "passes": 15,
      "iterations": 100,
      "no_below": 1,
      "no_above": 1.0
    },
    "ldaResult": null,
    "ldaError": null,
    "topics": [
      {
        "id": 0,
        "label": "团购信任与实时可视",
        "share": 20.3,
        "keywords": [
          {
            "word": "折券",
            "weight": 0.0548
          },
          {
            "word": "美团",
            "weight": 0.0548
          },
          {
            "word": "大众",
            "weight": 0.0548
          },
          {
            "word": "护师",
            "weight": 0.0137
          }
        ],
        "representative_docs": [
          "实时直播看着放心，铲屎官出门心里踏实。",
          "美团/大众点评的 5 折券用着划算。",
          "会员月卡能不能跨店通用？"
        ]
      },
      {
        "id": 1,
        "label": "洗护师认证与专业度",
        "share": 39.4,
        "keywords": [
          {
            "word": "护师",
            "weight": 0.0769
          },
          {
            "word": "专业",
            "weight": 0.044
          },
          {
            "word": "上岗",
            "weight": 0.044
          },
          {
            "word": "毛孩子",
            "weight": 0.044
          },
          {
            "word": "跨店",
            "weight": 0.044
          }
        ],
        "representative_docs": [
          "希望洗护师都持证上岗，CKU 认证的更专业。",
          "毛孩子之家的洗护师很温柔，我家猫不害怕。",
          "会员月卡能不能跨店通用？"
        ]
      },
      {
        "id": 2,
        "label": "宠物摄影与内容会员",
        "share": 40.3,
        "keywords": [
          {
            "word": "科学",
            "weight": 0.0367
          },
          {
            "word": "摄影",
            "weight": 0.0367
          },
          {
            "word": "专业",
            "weight": 0.0367
          },
          {
            "word": "内容",
            "weight": 0.0367
          },
          {
            "word": "公众",
            "weight": 0.0367
          },
          {
            "word": "主子",
            "weight": 0.0367
          },
          {
            "word": "养宠",
            "weight": 0.0367
          }
        ],
        "representative_docs": [
          "联名宠物摄影不错，可以和洗护打包。",
          "希望有\"科学养宠\"内容更新，公众号不错。",
          "无应激环境做到了，猫主子不再炸毛。"
        ]
      }
    ],
    "wordFreqTop": [
      {
        "word": "护师",
        "count": 3
      },
      {
        "word": "专业",
        "count": 2
      },
      {
        "word": "毛孩子",
        "count": 1
      },
      {
        "word": "上岗",
        "count": 1
      },
      {
        "word": "环境",
        "count": 1
      },
      {
        "word": "主子",
        "count": 1
      },
      {
        "word": "炸毛",
        "count": 1
      },
      {
        "word": "宠物",
        "count": 1
      },
      {
        "word": "摄影",
        "count": 1
      },
      {
        "word": "会员",
        "count": 1
      },
      {
        "word": "跨店",
        "count": 1
      },
      {
        "word": "美团",
        "count": 1
      },
      {
        "word": "大众",
        "count": 1
      },
      {
        "word": "折券",
        "count": 1
      },
      {
        "word": "科学",
        "count": 1
      },
      {
        "word": "养宠",
        "count": 1
      },
      {
        "word": "内容",
        "count": 1
      },
      {
        "word": "公众",
        "count": 1
      }
    ],
    "stats": {
      "raw_count": 10,
      "valid_count": 10,
      "total_words": 48,
      "unique_words": 43,
      "vocab_size": 43,
      "coherence": 0.5449,
      "k": 3,
      "passes": 15,
      "iterations": 100
    },
    "painMap": [
      {
        "id": "pa1",
        "pain": "洗护师专业度参差不齐，缺统一认证",
        "evidence": "希望洗护师都持证上岗",
        "frequency": "高",
        "linkedNeeds": [
          "CKU 认证",
          "统一培训"
        ],
        "linkedTopicId": 1,
        "type": "痛点",
        "scenarioId": "s1"
      },
      {
        "id": "pa2",
        "pain": "寄养透明度不足，缺实时直播",
        "evidence": "实时直播看着放心",
        "frequency": "高",
        "linkedNeeds": [
          "24h 直播",
          "每日反馈"
        ],
        "linkedTopicId": 0,
        "type": "痛点",
        "scenarioId": "s2"
      },
      {
        "id": "pa3",
        "pain": "出差寄养缺接送服务",
        "evidence": "出差寄养能不能接送",
        "frequency": "中",
        "linkedNeeds": [
          "接送服务",
          "一站式"
        ],
        "linkedTopicId": 0,
        "type": "痛点",
        "scenarioId": "s2"
      },
      {
        "id": "pa4",
        "pain": "会员月卡不能跨店通用",
        "evidence": "会员月卡能不能跨店通用",
        "frequency": "中",
        "linkedNeeds": [
          "跨店通用",
          "会员体系"
        ],
        "linkedTopicId": 1,
        "type": "痛点",
        "scenarioId": "s3"
      },
      {
        "id": "pa5",
        "pain": "洗护+摄影不能组合，缺粘性",
        "evidence": "联名宠物摄影可以打包",
        "frequency": "中",
        "linkedNeeds": [
          "洗护+摄影组合",
          "联名 IP"
        ],
        "linkedTopicId": 2,
        "type": "痒点",
        "scenarioId": "s3"
      }
    ],
    "corpusComposition": {
      "real": 10,
      "simulated": 0,
      "total": 10
    },
    "_simulated": false,
    "ldaEngine": "pos-v1",
    "ldaStale": false
  },
  "candidates": [
    {
      "id": "c1",
      "name": "洗护师 CKU 认证",
      "pain": "专业度参差",
      "description": "全员 CKU/NGKC 认证+统一培训+着装规范",
      "evidence": "10 篇评论中 4 篇提及洗护师",
      "source": "user",
      "scenarioId": "s1",
      "selected": true,
      "importance": 9,
      "uniqueness": 9,
      "credibility": 9,
      "feasibility": 7,
      "communicability": 8,
      "sustainability": 8,
      "extraDims": {}
    },
    {
      "id": "c2",
      "name": "无应激低噪环境",
      "pain": "猫应激",
      "description": "独立单宠用具+低噪设备+渐进式洗护+专业安抚",
      "evidence": "3 篇评论提及无应激",
      "source": "user",
      "scenarioId": "s1",
      "selected": false,
      "importance": 8,
      "uniqueness": 9,
      "credibility": 7,
      "feasibility": 8,
      "communicability": 8,
      "sustainability": 8,
      "extraDims": {}
    },
    {
      "id": "c3",
      "name": "实时寄养直播+24h 监控",
      "pain": "寄养不放心",
      "description": "24h 实时直播+每日视频反馈+健康检查",
      "evidence": "4 篇评论提及直播",
      "source": "user",
      "scenarioId": "s2",
      "selected": true,
      "importance": 9,
      "uniqueness": 9,
      "credibility": 9,
      "feasibility": 8,
      "communicability": 9,
      "sustainability": 8,
      "extraDims": {}
    },
    {
      "id": "c4",
      "name": "联名宠物摄影",
      "pain": "缺粘性",
      "description": "与本地摄影机构联名，洗护+摄影组合套餐",
      "evidence": "2 篇评论提及联名",
      "source": "user",
      "scenarioId": "s3",
      "selected": false,
      "importance": 6,
      "uniqueness": 8,
      "credibility": 6,
      "feasibility": 6,
      "communicability": 8,
      "sustainability": 6,
      "extraDims": {}
    },
    {
      "id": "c5",
      "name": "人食用级原料标准",
      "pain": "怕原料差、吃了拉肚子",
      "scenarioId": "s1",
      "importance": 9,
      "uniqueness": 7,
      "credibility": 8,
      "feasibility": 6,
      "communicability": 9,
      "sustainability": 6,
      "selected": false,
      "evidence": "原料供应商资质"
    },
    {
      "id": "c6",
      "name": "兽医团队配方研发",
      "pain": "怕配方不科学、营养不均衡",
      "scenarioId": "s2",
      "importance": 8,
      "uniqueness": 7,
      "credibility": 9,
      "feasibility": 5,
      "communicability": 8,
      "sustainability": 7,
      "selected": false,
      "evidence": "合作兽医团队背景"
    }
  ],
  "dimensions": {
    "desirability": [
      {
        "key": "importance",
        "label": "重要性",
        "definition": "这个卖点对客户有多重要"
      },
      {
        "key": "uniqueness",
        "label": "独特性",
        "definition": "竞品是否也在说/做"
      },
      {
        "key": "credibility",
        "label": "可信性",
        "definition": "客户凭什么相信你能做到"
      }
    ],
    "implementability": [
      {
        "key": "feasibility",
        "label": "可行性",
        "definition": "技术/供应链/成本能否实现"
      },
      {
        "key": "communicability",
        "label": "可传播性",
        "definition": "能否用一句话让客户听懂"
      },
      {
        "key": "sustainability",
        "label": "可持续性",
        "definition": "能否长期维持、不被轻易复制"
      }
    ]
  },
  "matrix": {
    "showSector": true,
    "sectorWidth": 1.5,
    "xCut": 7,
    "yCut": 7,
    "manualSelected": [
      "c1",
      "c3"
    ]
  },
  "migration": {
    "prompt": "",
    "analyses": [
      {
        "from": "新瑞鹏客户",
        "to": "c1",
        "reason": "新瑞鹏重医疗, 毛孩子之家重洗护师认证",
        "cost": 5
      },
      {
        "from": "宠物家客户",
        "to": "c3",
        "reason": "24h 直播差异化, 毛孩子之家更有温度",
        "cost": 6
      },
      {
        "from": "圣宠客户",
        "to": "c1",
        "reason": "CKU 认证体系比区域品牌更标准",
        "cost": 4
      }
    ]
  },
  "proposition": {
    "coreValueIds": [
      "c1",
      "c2",
      "c3",
      "c4"
    ],
    "alternatives": [
      {
        "id": "a1",
        "text": "毛孩子放心，毛孩子之家。"
      },
      {
        "id": "a2",
        "text": "专业洗护，实时直播。"
      },
      {
        "id": "a3",
        "text": "科学养宠，从洗护开始。"
      }
    ],
    "chosenValueText": "毛孩子放心，毛孩子之家。",
    "positioning": {
      "brand": "毛孩子之家",
      "audience": "90/95 后新手铲屎官+二线家庭客+出差/旅行寄养客",
      "coreValue": "洗护师认证+无应激环境+实时直播+联名摄影",
      "category": "西南区域宠物服务专业品牌"
    },
    "positioningStatement": "对于 90/95 后新手铲屎官与二线家庭客与出差/旅行寄养客, 毛孩子之家是唯一一个用 CKU/NGKC 全员认证 + 无应激低噪环境 + 24h 实时寄养直播 + 联名宠物摄影, 让\"毛孩子放心, 毛孩子之家\"从洗护到寄养一站落地的西南区域宠物服务专业品牌。"
  },
  "identity": {
    "mbti": "ISFJ (守护者型 — 偏温暖、专业、家人感)",
    "personalityTraits": [
      "温暖",
      "专业",
      "家人感",
      "科学",
      "安心"
    ],
    "sloganOptions": [
      {
        "text": "毛孩子放心，毛孩子之家",
        "source": "agent"
      },
      {
        "text": "专业洗护，实时直播",
        "source": "user"
      },
      {
        "text": "科学养宠，从洗护开始",
        "source": "user"
      }
    ],
    "chosenSlogan": "毛孩子放心，毛孩子之家"
  },
  "_scoreDone": [
    "c1",
    "c2",
    "c3",
    "c4"
  ],
  "_pipeProp": [
    "coreValueIds",
    "chosenValueText",
    "positioning"
  ],
  "_pipeIdentity": [
    "mbti",
    "sloganOptions",
    "chosenSlogan"
  ]
};
  if(typeof window!== 'undefined') window.__case_maohaizi_house_work3 = data;
})();
