# AI 驱动的品牌建设工作流

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

五个工作坊从界定 SBU 开始，依次完成目标市场、价值主张、营销组合和策划书。平台把 LLM 合成调研、Delphi 赋权、LDA 主题建模与人工判断串成一条可复核的品牌建设工作流。

<p align="center">
  <a href="docs/pics/readme/01-work1-sbu.png"><img src="docs/pics/readme/01-work1-sbu.png" width="32%" alt="Work1 SBU 界面"></a>
  <a href="docs/pics/readme/02-work3-matrix.png"><img src="docs/pics/readme/02-work3-matrix.png" width="32%" alt="Work3 合意性矩阵界面"></a>
  <a href="docs/pics/readme/03-work5-plan.png"><img src="docs/pics/readme/03-work5-plan.png" width="32%" alt="Work5 策划书界面"></a>
</p>
<p align="center"><sub>豆芽妈妈演示案例：业务输入 → 决策矩阵 → 策划书成稿。点击图片可查看原图。</sub></p>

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

[阅读论文方法与项目映射 →](docs/methodology.md)

## 系统架构

- **Vue 主界面**：`web/` 使用 Vue 3、Vue Router 和 Pinia。W1–W5 步骤、导航、masthead、摘要、弹层、Runner 与 Interaction 均由 Vue 渲染。
- **Legacy 服务层**：`docs/workshop*.js` 与 `docs/lib/` 保留状态默认值、数据迁移、AI 流水线、任务锁、领域计算、导出及少量命令式图表。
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

打开 <http://127.0.0.1:8765/>。开发前端时，在 `web/` 运行 `npm run dev`，Vite 会把 API 和 legacy 资源代理到 8765。

PDF 导出需要 Chromium；首次使用可运行 `python -m playwright install chromium`。完整健康检查地址为 <http://127.0.0.1:8765/api/health>。

## 数据与 AI

- 内容修改后会自动保存；切换步骤、刷新或关闭页面前也会立即同步。
- 顶栏“保存”会持久化当前内容并建立版本；“历史记录”支持恢复、重命名和删除。
- Markdown 导出会嵌入完整数据，重新导入即可恢复；打印/PDF 只输出已完成的内容成果。
- API 设置支持多家 OpenAI 兼容提供商，API Key 只保存在服务端 `server/.env`，不会进入浏览器。
- 演示案例是只读沙箱，不写入当前工作区；退出后恢复进入案例前的内容。

## 测试

```bash
node scripts/run-tests.js
cd web && npm test
cd web && npm run build && npm run verify:build
```

根测试覆盖 Node 与 Python 回归；Vitest 覆盖 W1–W5 组件、store、bridge 和 shell；构建校验确认 `docs/app/` 产物完整。

## 文档

- [方法依据与项目映射](docs/methodology.md)
- [Vue 增量迁移决策](docs/adr/0001-vue-incremental-migration.md)
- [案例数据结构](docs/cases/SCHEMA.md)
- [交互图表目录](docs/charts/)
- [论文全文](<docs/AI-Human Hybrids for Marketing Research Leveraging Large Language Models (LLMs) as Collaborators.pdf>)
