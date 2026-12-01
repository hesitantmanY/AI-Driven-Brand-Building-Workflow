/* ============================================================
 douya-mama / work3 — 价值主张与定位 (T09 filled)
 v2 schema：与 Work3.defaultData() 严格对齐。
 2026-08-28: 升级 work3 数据到 v2（identity 独立、scenarios 数组、painMap/candidates 加 scenarioId、
 scoring 落到 6 维、matrix 选 c1/c3），切换 case 时不再触发迁移 toast。
 ============================================================ */
(function(){
  const data = {
  "context": {
    "sbuName": "豆芽妈妈",
    "sbuOneLine": "婴幼儿洗护专业品牌，5 年配方稳定",
    "targetMarket": "一线精致妈妈",
    "targetMarketReason": "客单价高、成分党、抖音渗透高，6 个月内可贡献 30% 营收",
    "tier1": {
      "marketId": "m1",
      "name": "一线精致妈妈",
      "rationale": "客单价高、成分党、抖音渗透高"
    },
    "tier2": [
      {
        "marketId": "m2",
        "name": "二线价格敏感妈妈"
      }
    ],
    "personas": [
      {
        "id": "p1",
        "name": "",
        "painPoints": "宝宝红 PP 反复、担心成分刺激"
      },
      {
        "id": "p2",
        "name": "",
        "painPoints": "价格敏感、囤货焦虑"
      },
      {
        "id": "p3",
        "name": "",
        "painPoints": "信任门槛高、需要医生背书"
      }
    ],
    "valueFramework": [
      "看得见成分",
      "安心呵护",
      "红 PP 急救",
      "专业背书"
    ],
    "hasSurvey": true
  },
  "scenarios": [
    {
      "id": "s1",
      "name": "一线妈妈红 PP 应急",
      "description": "宝宝突发红 PP 急需低刺激护臀膏+医生解读",
      "personaIds": [
        "p1",
        "p3"
      ],
      "needStrength": {
        "pain": "高",
        "willingness": "高",
        "frequency": "季节性高发"
      },
      "selected": true
    },
    {
      "id": "s2",
      "name": "成分党日常囤货",
      "description": "一线成分党妈妈日常对比配料表、品牌可信度",
      "personaIds": [
        "p1",
        "p3"
      ],
      "needStrength": {
        "pain": "中",
        "willingness": "高",
        "frequency": "月度"
      },
      "selected": true
    },
    {
      "id": "s3",
      "name": "价格敏感跨品牌决策",
      "description": "二线妈妈在豆芽与其他国货之间反复比价",
      "personaIds": [
        "p2"
      ],
      "needStrength": {
        "pain": "中",
        "willingness": "中",
        "frequency": "低频"
      },
      "selected": false
    }
  ],
  "mining": {
    "documents": [
      "豆芽的成分表我截图发过群，便宜又安心。",
      "宝宝红 PP 试了松达没用，换豆芽护臀膏就好。",
      "配料表没看懂，有没有医生能解读一下？",
      "闺蜜推荐买的，5 年了，配方一直没变。",
      "抖音上看到成分党妈妈推这个，但价格比袋鼠妈妈贵。",
      "想要试用装，红 PP 严重不敢直接买。",
      "儿科医生推荐才买的，比贝亲便宜。",
      "我买豆芽是看老客评论多，新牌子不敢试。",
      "护臀膏味道很重，宝宝不喜欢，能改进吗？",
      "能否出个亲子装系列，全家都能用？"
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
        "label": "成分透明与老客口碑",
        "share": 30.3,
        "keywords": [
          {
            "word": "豆芽",
            "weight": 0.0854
          },
          {
            "word": "成分表",
            "weight": 0.0488
          },
          {
            "word": "老客",
            "weight": 0.0488
          },
          {
            "word": "配料表",
            "weight": 0.0488
          },
          {
            "word": "评论",
            "weight": 0.0488
          }
        ],
        "representative_docs": [
          "豆芽的成分表我截图发过群，便宜又安心。",
          "配料表没看懂，有没有医生能解读一下？",
          "我买豆芽是看老客评论多，新牌子不敢试。"
        ]
      },
      {
        "id": 1,
        "label": "护臀膏体验与价格对比",
        "share": 40.0,
        "keywords": [
          {
            "word": "臀膏",
            "weight": 0.0769
          },
          {
            "word": "宝宝",
            "weight": 0.0769
          },
          {
            "word": "妈妈",
            "weight": 0.0769
          },
          {
            "word": "豆芽",
            "weight": 0.044
          },
          {
            "word": "价格比",
            "weight": 0.044
          },
          {
            "word": "袋鼠",
            "weight": 0.044
          },
          {
            "word": "味道",
            "weight": 0.044
          },
          {
            "word": "成分",
            "weight": 0.044
          }
        ],
        "representative_docs": [
          "抖音上看到成分党妈妈推这个，但价格比袋鼠妈妈贵。",
          "护臀膏味道很重，宝宝不喜欢，能改进吗？",
          "宝宝红 PP 试了松达没用，换豆芽护臀膏就好。"
        ]
      },
      {
        "id": 2,
        "label": "医生背书与试用装",
        "share": 29.7,
        "keywords": [
          {
            "word": "儿科医生",
            "weight": 0.0571
          },
          {
            "word": "试用装",
            "weight": 0.0571
          },
          {
            "word": "贝亲",
            "weight": 0.0571
          },
          {
            "word": "配方",
            "weight": 0.0571
          },
          {
            "word": "闺蜜",
            "weight": 0.0571
          },
          {
            "word": "豆芽",
            "weight": 0.0143
          },
          {
            "word": "妈妈",
            "weight": 0.0143
          }
        ],
        "representative_docs": [
          "想要试用装，红 PP 严重不敢直接买。",
          "儿科医生推荐才买的，比贝亲便宜。",
          "闺蜜推荐买的，5 年了，配方一直没变。"
        ]
      }
    ],
    "wordFreqTop": [
      {
        "word": "豆芽",
        "count": 3
      },
      {
        "word": "宝宝",
        "count": 2
      },
      {
        "word": "臀膏",
        "count": 2
      },
      {
        "word": "妈妈",
        "count": 2
      },
      {
        "word": "成分表",
        "count": 1
      },
      {
        "word": "配料表",
        "count": 1
      },
      {
        "word": "医生",
        "count": 1
      },
      {
        "word": "闺蜜",
        "count": 1
      },
      {
        "word": "配方",
        "count": 1
      },
      {
        "word": "成分",
        "count": 1
      },
      {
        "word": "价格比",
        "count": 1
      },
      {
        "word": "袋鼠",
        "count": 1
      },
      {
        "word": "试用装",
        "count": 1
      },
      {
        "word": "儿科医生",
        "count": 1
      },
      {
        "word": "贝亲",
        "count": 1
      },
      {
        "word": "老客",
        "count": 1
      },
      {
        "word": "评论",
        "count": 1
      },
      {
        "word": "牌子",
        "count": 1
      },
      {
        "word": "味道",
        "count": 1
      },
      {
        "word": "亲子装",
        "count": 1
      },
      {
        "word": "全家",
        "count": 1
      }
    ],
    "stats": {
      "raw_count": 10,
      "valid_count": 10,
      "total_words": 44,
      "unique_words": 37,
      "vocab_size": 37,
      "coherence": 0.6095,
      "k": 3,
      "passes": 15,
      "iterations": 100
    },
    "painMap": [
      {
        "id": "pa1",
        "pain": "成分表看不懂，担心不安全",
        "evidence": "配料表没看懂，有没有医生能解读",
        "frequency": "高",
        "linkedNeeds": [
          "成分透明",
          "医生背书"
        ],
        "linkedTopicId": 0,
        "type": "痛点",
        "scenarioId": "s2"
      },
      {
        "id": "pa2",
        "pain": "红 PP 反复，试错成本高",
        "evidence": "试了松达没用，换豆芽就好",
        "frequency": "高",
        "linkedNeeds": [
          "红 PP 急救",
          "医生推荐"
        ],
        "linkedTopicId": 1,
        "type": "痛点",
        "scenarioId": "s1"
      },
      {
        "id": "pa3",
        "pain": "新牌子不敢试，需要信任锚点",
        "evidence": "我买豆芽是看老客评论多，新牌子不敢试",
        "frequency": "中",
        "linkedNeeds": [
          "老客背书",
          "品牌历史"
        ],
        "linkedTopicId": 0,
        "type": "痛点",
        "scenarioId": "s2"
      },
      {
        "id": "pa4",
        "pain": "价格相对竞品偏高",
        "evidence": "抖音上看到但价格比袋鼠妈妈贵",
        "frequency": "中",
        "linkedNeeds": [
          "价值证明"
        ],
        "linkedTopicId": 1,
        "type": "痒点",
        "scenarioId": "s3"
      },
      {
        "id": "pa5",
        "pain": "想要试用装降低首次决策成本",
        "evidence": "红 PP 严重不敢直接买，想要试用装",
        "frequency": "中",
        "linkedNeeds": [
          "试用装"
        ],
        "linkedTopicId": 2,
        "type": "痒点",
        "scenarioId": "s1"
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
      "name": "成分透明配方",
      "pain": "成分焦虑",
      "description": "每件产品展示完整成分表+检测报告+配方白名单",
      "evidence": "10 篇评论中 5 篇提及成分",
      "source": "user",
      "scenarioId": "s2",
      "selected": true,
      "importance": 9,
      "uniqueness": 9,
      "credibility": 8,
      "feasibility": 9,
      "communicability": 9,
      "sustainability": 8,
      "extraDims": {}
    },
    {
      "id": "c2",
      "name": "儿科医生背书",
      "pain": "信任门槛",
      "description": "三甲医院儿科医生推荐+在线问诊+医生解读成分",
      "evidence": "3 篇评论提及医生推荐",
      "source": "user",
      "scenarioId": "s2",
      "selected": false,
      "importance": 8,
      "uniqueness": 9,
      "credibility": 9,
      "feasibility": 7,
      "communicability": 9,
      "sustainability": 7,
      "extraDims": {}
    },
    {
      "id": "c3",
      "name": "红 PP 急救包",
      "pain": "红 PP 反复",
      "description": "护臀膏试用装+皮肤咨询+无效退款",
      "evidence": "4 篇评论提及红 PP",
      "source": "user",
      "scenarioId": "s1",
      "selected": true,
      "importance": 9,
      "uniqueness": 8,
      "credibility": 7,
      "feasibility": 8,
      "communicability": 8,
      "sustainability": 7,
      "extraDims": {}
    },
    {
      "id": "c4",
      "name": "抖音成分实验室",
      "pain": "新客难触达",
      "description": "抖音\"成分实验室\"系列内容（30 秒短剧+配方表动画）",
      "evidence": "内部策略，无评论",
      "source": "user",
      "scenarioId": "s2",
      "selected": false,
      "importance": 7,
      "uniqueness": 7,
      "credibility": 6,
      "feasibility": 6,
      "communicability": 8,
      "sustainability": 6,
      "extraDims": {}
    },
    {
      "id": "c5",
      "name": "0 添加无泪配方",
      "pain": "担心刺激眼睛",
      "scenarioId": "s1",
      "importance": 8,
      "uniqueness": 6,
      "credibility": 7,
      "feasibility": 7,
      "communicability": 8,
      "sustainability": 6,
      "selected": false,
      "evidence": "内部研发资料"
    },
    {
      "id": "c6",
      "name": "儿科医生联合研发背书",
      "pain": "担心成分不安全",
      "scenarioId": "s2",
      "importance": 9,
      "uniqueness": 7,
      "credibility": 9,
      "feasibility": 5,
      "communicability": 9,
      "sustainability": 7,
      "selected": false,
      "evidence": "合作意向书"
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
        "from": "贝亲客户",
        "to": "c1",
        "reason": "同价格带, 豆芽补足成分透明",
        "cost": 5
      },
      {
        "from": "松达客户",
        "to": "c1",
        "reason": "山茶油成分党迁移到豆芽配方",
        "cost": 6
      },
      {
        "from": "戴可思客户",
        "to": "c3",
        "reason": "金盏花成分派迁移到红 PP 急救",
        "cost": 7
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
        "text": "看得见的成分，安心的呵护。"
      },
      {
        "id": "a2",
        "text": "成分党妈妈，选豆芽。"
      },
      {
        "id": "a3",
        "text": "5 年妈妈，5 年放心。"
      }
    ],
    "chosenValueText": "看得见的成分，安心的呵护。",
    "positioning": {
      "brand": "豆芽妈妈",
      "audience": "25-35 岁精致妈妈/成分党",
      "coreValue": "成分透明+医生背书+红 PP 急救",
      "category": "国货婴幼儿洗护专业品牌"
    },
    "positioningStatement": "对于 25-35 岁精致妈妈/成分党, 豆芽妈妈是唯一一个用 5 年配方稳定 + 完整成分表 + 儿科医生背书 + 红 PP 急救包, 让\"看得见的成分, 安心的呵护\"落到实处的国货婴幼儿洗护专业品牌。"
  },
  "identity": {
    "mbti": "ISFJ (守护者型 — 偏温暖、专业、稳定)",
    "personalityTraits": [
      "安心",
      "专业",
      "透明",
      "温暖",
      "信任"
    ],
    "sloganOptions": [
      {
        "text": "看得见的成分，安心的呵护",
        "source": "agent"
      },
      {
        "text": "成分党妈妈，选豆芽",
        "source": "user"
      },
      {
        "text": "5 年妈妈，5 年放心",
        "source": "user"
      }
    ],
    "chosenSlogan": "看得见的成分，安心的呵护"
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

  if(typeof window!== 'undefined') window.__case_douya_mama_work3 = data;
})();
