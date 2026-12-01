/* ============================================================
 wenqu-shuyuan / work3 — 价值主张与定位 (T09 filled)
 v2 schema：与 Work3.defaultData() 严格对齐。
 2026-08-28: 升级 work3 数据到 v2（identity 独立、scenarios 数组、painMap/candidates 加 scenarioId、
 scoring 落到 6 维、matrix 选 2 个），切换 case 时不再触发迁移 toast。
 ============================================================ */
(function(){
  const data = {
  "context": {
    "sbuName": "问渠书院",
    "sbuOneLine": "浙江素质+职业培训，5 年老师稳定",
    "targetMarket": "大学生/职场新人",
    "targetMarketReason": "客单价高、就业刚需强、老学员推荐可借力，6 个月内可贡献 30% 营收",
    "tier1": {
      "marketId": "m1",
      "name": "大学生/职场新人",
      "rationale": "客单价高、就业刚需强、老学员推荐可借力，6 个月内可贡献 30% 营收"
    },
    "tier2": [
      {
        "marketId": "m2",
        "name": "K12 老客（鸡娃续费）"
      }
    ],
    "personas": [
      {
        "id": "p1",
        "name": "",
        "painPoints": "孩子学习兴趣低、效果难量化"
      },
      {
        "id": "p2",
        "name": "",
        "painPoints": "简历没亮点、面试总被拒"
      },
      {
        "id": "p3",
        "name": "",
        "painPoints": "30+ 转行难、培训机构套路多"
      }
    ],
    "valueFramework": [
      "老师稳定",
      "作品集可视化",
      "就业推荐",
      "学习报告"
    ],
    "hasSurvey": true
  },
  "scenarios": [
    {
      "id": "s1",
      "name": "职业课作品集需求",
      "description": "大学生/职场新人要作品集+面试能用",
      "personaIds": [
        "p2"
      ],
      "needStrength": {
        "pain": "高",
        "willingness": "高",
        "frequency": "课程期间"
      },
      "selected": true
    },
    {
      "id": "s2",
      "name": "家长续费 K12",
      "description": "K12 家长看孩子进步+老师稳定",
      "personaIds": [
        "p1"
      ],
      "needStrength": {
        "pain": "中",
        "willingness": "高",
        "frequency": "学期续费"
      },
      "selected": true
    },
    {
      "id": "s3",
      "name": "30+ 转行试听",
      "description": "30+ 转行者要试听课+职业规划",
      "personaIds": [
        "p3"
      ],
      "needStrength": {
        "pain": "高",
        "willingness": "中",
        "frequency": "低频"
      },
      "selected": false
    }
  ],
  "mining": {
    "documents": [
      "问渠书院的老师很负责，孩子学了一年进步很大。",
      "我家娃学了编程后，学校选拔被选上了。",
      "职业课能不能给个作品集，面试用得上？",
      "我同学在开课吧学完没找到工作，不敢去。",
      "30+ 转行很难，培训机构都收割焦虑。",
      "希望有试听课，先看看老师讲得怎么样。",
      "线上学不会，能去线下校区吗？",
      "老学员推荐有优惠吗？",
      "问渠的美术课不错，孩子喜欢。",
      "口才课老师换了三次，娃都不想学了。"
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
        "label": "老师稳定与教学口碑",
        "share": 40.4,
        "keywords": [
          {
            "word": "老师",
            "weight": 0.0707
          },
          {
            "word": "问渠",
            "weight": 0.0707
          },
          {
            "word": "孩子",
            "weight": 0.0707
          },
          {
            "word": "书院",
            "weight": 0.0404
          }
        ],
        "representative_docs": [
          "问渠书院的老师很负责，孩子学了一年进步很大。",
          "问渠的美术课不错，孩子喜欢。",
          "希望有试听课，先看看老师讲得怎么样。"
        ]
      },
      {
        "id": 1,
        "label": "编程课程与校区体验",
        "share": 29.7,
        "keywords": [
          {
            "word": "娃学",
            "weight": 0.0556
          },
          {
            "word": "学校",
            "weight": 0.0556
          },
          {
            "word": "编程",
            "weight": 0.0556
          },
          {
            "word": "学员",
            "weight": 0.0556
          },
          {
            "word": "线下",
            "weight": 0.0556
          },
          {
            "word": "上学",
            "weight": 0.0555
          },
          {
            "word": "校区",
            "weight": 0.0555
          },
          {
            "word": "老师",
            "weight": 0.0139
          }
        ],
        "representative_docs": [
          "我家娃学了编程后，学校选拔被选上了。",
          "线上学不会，能去线下校区吗？",
          "老学员推荐有优惠吗？"
        ]
      },
      {
        "id": 2,
        "label": "机构信任与口才课程",
        "share": 29.9,
        "keywords": [
          {
            "word": "机构",
            "weight": 0.0533
          },
          {
            "word": "同学",
            "weight": 0.0533
          },
          {
            "word": "口才",
            "weight": 0.0533
          },
          {
            "word": "老师",
            "weight": 0.0533
          }
        ],
        "representative_docs": [
          "30+ 转行很难，培训机构都收割焦虑。",
          "我同学在开课吧学完没找到工作，不敢去。",
          "口才课老师换了三次，娃都不想学了。"
        ]
      }
    ],
    "wordFreqTop": [
      {
        "word": "老师",
        "count": 3
      },
      {
        "word": "问渠",
        "count": 2
      },
      {
        "word": "孩子",
        "count": 2
      },
      {
        "word": "书院",
        "count": 1
      },
      {
        "word": "娃学",
        "count": 1
      },
      {
        "word": "编程",
        "count": 1
      },
      {
        "word": "学校",
        "count": 1
      },
      {
        "word": "职业",
        "count": 1
      },
      {
        "word": "课能",
        "count": 1
      },
      {
        "word": "作品集",
        "count": 1
      },
      {
        "word": "同学",
        "count": 1
      },
      {
        "word": "机构",
        "count": 1
      },
      {
        "word": "上学",
        "count": 1
      },
      {
        "word": "线下",
        "count": 1
      },
      {
        "word": "校区",
        "count": 1
      },
      {
        "word": "学员",
        "count": 1
      },
      {
        "word": "美术课",
        "count": 1
      },
      {
        "word": "口才",
        "count": 1
      }
    ],
    "stats": {
      "raw_count": 10,
      "valid_count": 10,
      "total_words": 43,
      "unique_words": 39,
      "vocab_size": 39,
      "coherence": 0.5884,
      "k": 3,
      "passes": 15,
      "iterations": 100
    },
    "painMap": [
      {
        "id": "pa1",
        "pain": "老师频繁更换，学员粘性下降",
        "evidence": "口才课老师换了三次",
        "frequency": "高",
        "linkedNeeds": [
          "老师稳定",
          "师徒制"
        ],
        "linkedTopicId": 0,
        "type": "痛点",
        "scenarioId": "s2"
      },
      {
        "id": "pa2",
        "pain": "职业课缺作品集，面试无亮点",
        "evidence": "职业课能不能给个作品集",
        "frequency": "高",
        "linkedNeeds": [
          "实战项目",
          "作品墙"
        ],
        "linkedTopicId": 1,
        "type": "痛点",
        "scenarioId": "s1"
      },
      {
        "id": "pa3",
        "pain": "培训机构套路多，就业兑现差",
        "evidence": "我同学学完没找到工作",
        "frequency": "中",
        "linkedNeeds": [
          "就业案例",
          "合作企业"
        ],
        "linkedTopicId": 2,
        "type": "痛点",
        "scenarioId": "s1"
      },
      {
        "id": "pa4",
        "pain": "30+ 转行难，无试听难决策",
        "evidence": "30+ 转行很难，希望有试听课",
        "frequency": "中",
        "linkedNeeds": [
          "试听课",
          "职业规划"
        ],
        "linkedTopicId": 2,
        "type": "痛点",
        "scenarioId": "s3"
      },
      {
        "id": "pa5",
        "pain": "效果难量化，家长无感知",
        "evidence": "效果难量化，孩子进步看不见",
        "frequency": "中",
        "linkedNeeds": [
          "学习报告",
          "学员成长档案"
        ],
        "linkedTopicId": 0,
        "type": "痒点",
        "scenarioId": "s2"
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
      "name": "老师稳定承诺",
      "pain": "老师流失",
      "description": "5 年老师平均司龄+师徒制+教务关怀，承诺 1 年内不换老师",
      "evidence": "10 篇评论中 5 篇提及老师",
      "source": "user",
      "scenarioId": "s2",
      "selected": true,
      "importance": 9,
      "uniqueness": 9,
      "credibility": 8,
      "feasibility": 8,
      "communicability": 9,
      "sustainability": 7,
      "extraDims": {}
    },
    {
      "id": "c2",
      "name": "学员作品集+作品墙",
      "pain": "面试无亮点",
      "description": "每期课产出 3-5 个实战作品，作品墙上墙+小程序可看",
      "evidence": "3 篇评论提及作品集",
      "source": "user",
      "scenarioId": "s1",
      "selected": true,
      "importance": 9,
      "uniqueness": 9,
      "credibility": 8,
      "feasibility": 9,
      "communicability": 8,
      "sustainability": 9,
      "extraDims": {}
    },
    {
      "id": "c3",
      "name": "就业推荐+合作企业",
      "pain": "兑现差",
      "description": "与本地 3-5 家企业签就业协议，学员毕业内推+就业社群",
      "evidence": "2 篇评论提及就业",
      "source": "user",
      "scenarioId": "s1",
      "selected": false,
      "importance": 8,
      "uniqueness": 8,
      "credibility": 9,
      "feasibility": 6,
      "communicability": 9,
      "sustainability": 6,
      "extraDims": {}
    },
    {
      "id": "c4",
      "name": "小程序学习报告",
      "pain": "效果难量化",
      "description": "每节课后生成学习报告，阶段评估+老师点评+成长档案",
      "evidence": "内部策略，无评论",
      "source": "user",
      "scenarioId": "s2",
      "selected": false,
      "importance": 8,
      "uniqueness": 7,
      "credibility": 7,
      "feasibility": 8,
      "communicability": 6,
      "sustainability": 8,
      "extraDims": {}
    },
    {
      "id": "c5",
      "name": "名师 1v1 简历诊断",
      "pain": "简历没人看、不知道问题在哪",
      "scenarioId": "s1",
      "importance": 8,
      "uniqueness": 6,
      "credibility": 8,
      "feasibility": 7,
      "communicability": 8,
      "sustainability": 5,
      "selected": false,
      "evidence": "师资团队背景"
    },
    {
      "id": "c6",
      "name": "名企内推合作通道",
      "pain": "投了没回应、简历石沉大海",
      "scenarioId": "s2",
      "importance": 9,
      "uniqueness": 8,
      "credibility": 6,
      "feasibility": 4,
      "communicability": 9,
      "sustainability": 5,
      "selected": false,
      "evidence": "意向合作 HR 名单"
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
      "c2"
    ]
  },
  "migration": {
    "prompt": "",
    "analyses": [
      {
        "from": "编程猫客户",
        "to": "c1",
        "reason": "同价更高, 问渠老师更稳定",
        "cost": 5
      },
      {
        "from": "开课吧客户",
        "to": "c3",
        "reason": "开课吧暴雷, 问渠就业推荐更可信",
        "cost": 7
      },
      {
        "from": "三节课客户",
        "to": "c2",
        "reason": "作品集可视化弥补线上弱体验",
        "cost": 6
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
        "text": "老师稳定，成长可见。"
      },
      {
        "id": "a2",
        "text": "学得会，找得到。"
      },
      {
        "id": "a3",
        "text": "问渠书院，成长陪伴。"
      }
    ],
    "chosenValueText": "问渠书院，看得见的成长陪伴。",
    "positioning": {
      "brand": "问渠书院",
      "audience": "4-18 岁 K12 学员+18+ 大学生/职场新人/转行者",
      "coreValue": "老师稳定+作品集+就业推荐+学习报告",
      "category": "浙江素质+职业培训专业品牌"
    },
    "positioningStatement": "对于 4-18 岁 K12 学员与 18+ 大学生/职场新人/转行者, 问渠书院是唯一一个用 5 年老师稳定承诺 + 学员作品集 + 本地企业就业推荐 + 小程序学习报告, 让\"成长陪伴\"从少儿延续到成人的浙江素质+职业培训专业品牌。"
  },
  "identity": {
    "mbti": "ISFJ (守护者型 — 偏陪伴、稳定、长期主义)",
    "personalityTraits": [
      "陪伴",
      "稳定",
      "专业",
      "温暖",
      "成长"
    ],
    "sloganOptions": [
      {
        "text": "老师稳定，成长可见",
        "source": "agent"
      },
      {
        "text": "学得会，找得到",
        "source": "user"
      },
      {
        "text": "问渠书院，成长陪伴",
        "source": "user"
      }
    ],
    "chosenSlogan": "问渠书院，成长陪伴"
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
  if(typeof window!== 'undefined') window.__case_wenqu_shuyuan_work3 = data;
})();
