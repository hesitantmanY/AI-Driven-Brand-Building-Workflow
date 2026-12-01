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

## 核心方法

合成调研与 Delphi 设计参考 Arora、Chakraborty 与 Nishimura（2025）的 AI-Human Hybrids 研究：AI 可以模拟受访者、补充专家视角并起草分析，但研究设计、判断和最终采纳仍由人负责。

Work1 用客户画像执行合成调研并把结果回填到指标体系；Work2 通过 Delphi 合成专家权重；Work3 使用真实与模拟语料提取主题和痛点；后续工作坊把这些证据收束为定位、4P 和完整策划书。

未配置 API Key 时，AI 功能可切换到“复制提示词 → 粘贴解析”的手动路径。所有 AI 内容都应被视为草案。

完整论文见 [AI-Human Hybrids for Marketing Research](<docs/AI-Human Hybrids for Marketing Research Leveraging Large Language Models (LLMs) as Collaborators.pdf>)。

## 系统架构

- **Vue 主界面**：`web/` 使用 Vue 3、Vue Router 和 Pinia。W1–W5 步骤、导航、masthead、摘要、弹层、Runner 与 Interaction 均由 Vue 渲染。
- **后端**：FastAPI 提供状态与版本快照、LLM 代理、LDA、表格/文档解析，并托管 `/app/` 构建产物。
- **案例库**：`docs/cases/` 内置 5 个完整只读案例，可直接从顶栏“演示案例”加载。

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

最后打开： <http://127.0.0.1:8765/>。完成 API 配置后即可使用