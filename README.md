# AI 驱动的品牌建设工作流

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

五个工作坊从界定 SBU 开始，依次完成目标市场、价值主张、营销组合和策划书。平台把 LLM 合成调研、Delphi 赋权、LDA 主题建模与人工判断串成一条可复核的品牌建设工作流。

<p align="center">
  <a href="docs/pics/readme/01-work1-sbu.png"><img src="docs/pics/readme/01-work1-sbu.png" width="100%" alt="Work1 SBU 界面"></a>
  <br><sub>Work1 · SBU 与业务边界输入</sub>
</p>

<p align="center">
  <a href="docs/pics/readme/02-work3-matrix.png"><img src="docs/pics/readme/02-work3-matrix.png" width="100%" alt="Work3 合意性矩阵界面"></a>
  <br><sub>Work3 · 合意性 × 可实施性决策矩阵</sub>
</p>

<p align="center">
  <a href="docs/pics/readme/03-work5-plan.png"><img src="docs/pics/readme/03-work5-plan.png" width="100%" alt="Work5 策划书界面"></a>
  <br><sub>Work5 · 从上游证据汇总为策划书</sub>
</p>

## 工作坊

| # | 工作坊 | 主要产出 |
| --- | --- | --- |
| I | 业务价值体系（8 步） | SBU、环境与画像、指标体系、合成调研、数据分析、价值框架与建议 |
| II | 目标市场（3 步） | 4×2 指标、5 位合成专家 Delphi、加权评分、矩阵和三档决策 |
| III | 价值主张（6 步） | 场景、混合语料建模、痛点地图、备选卖点、双维矩阵、定位、人格与 Slogan |
| IV | 营销组合（5 步） | 出海路径、产品/价格/渠道/促销表单、渠道树和媒介预算 |
| V | 策划书（1 步） | 5 章长文档、SWOT/4C、4P 摘要、预算图和 Markdown/PDF 导出 |

五个工作坊不是一条单向流水线：Work1 的指标、画像与洞察直供 Work3 的价值主张；Work2 的三档市场建议、Work1 的环境与建议跳过中间环节直供 Work5；Work3 的卖点、定位与人格进入 Work4 的营销组合，4P 与预算再汇入 Work5 成稿。

<p align="center">
  <a href="docs/pics/readme/04-workshop-flow.png"><img src="docs/pics/readme/04-workshop-flow.png" width="100%" alt="五个工作坊的数据流向：顺序推进，三条跨坊直供（指标画像洞察→Work3，卖点定位人格→Work4，4P 与预算→Work5），另有市场决策与环境建议直供 Work5"></a>
  <br><sub>工作坊流向 · 顺序推进 + 三条跨坊直供</sub>
</p>

## 核心方法

### 实现方法

论文用 GPT-4 复现同一家消费企业 2019 年的定性深访与定量概念测试，比较不同的人机协作方式。

- Study 1：围绕 Friendsgiving 深访，组合“LLM 选样本、LLM 当受访者、LLM 自动追问”形成四种 Hybrid。
- Study 2：用 605 名合成受访者复现狗粮概念测试，比较零样本、few-shot 和 few-shot + RAG。

### 检测方案

- Study 1：使用 NLP 指标、BERT 句向量语义距离、250 名评估者盲评和资深专家摘要盲选。
- Study 2：比较合成数据与人类数据的均值偏差、异质性和内部一致性。
- 自动追问采用四维评分，低于 80 分时继续追问并重新评分。

### 研究结论

- 人机混合优于纯人类或纯 LLM 单边方案；Study 1 中“LLM 选样本 + LLM 受访并自动追问”的综合方案在前两层指标上表现最好。
- LLM 能发现人类遗漏的新主题，但零样本回答的异质性和内部一致性不足；few-shot 与 RAG 能改善相关结构，均值偏差仍难消除。

完整论文见 [AI-Human Hybrids for Marketing Research](https://doi.org/10.1177/00222429241276529)。


## 项目映射

- Work1 把客户画像作为合成受访者，用李克特题生成调研结果并回填指标体系。
- Work2 采用 Hybrid 2 Delphi：先补充专家视角，再生成 persona、独立赋权和收敛。
- Work3 用 LDA/LLM 主题建模整理痛点与证据，后续工作坊收束为定位、4P 和策划书。
- 本项目不复现论文的正式评估实验，也未实现自动追问；Delphi 为单轮赋权，模拟语料不能替代真实研究。

## 快速启动

```bash
# 构建 Vue 前端
cd web
npm install
npm run build

# 启动后端
cd ../server
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

最后打开： <http://127.0.0.1:8765/>。完成API 配置后即可使用 AI 生成按钮，也可以选择人工模式
