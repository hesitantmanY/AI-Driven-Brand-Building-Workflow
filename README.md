# AI 驱动的品牌建设工作流

<sub>AI-DRIVEN BRAND BUILDING WORKFLOW</sub>

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Node](https://img.shields.io/badge/Node-20.19%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![LDA](https://img.shields.io/badge/LDA-gensim%20%2B%20jieba-5c6bc0)](https://radimrehurek.com/gensim/)

五个工作坊从界定 SBU 开始，依次完成目标市场、价值主张、营销组合和策划书。平台把 LLM 合成调研、Delphi 赋权、LDA 主题建模与人工判断串成一条可复核的品牌建设工作流。内置五个只读演示案例，无需配置 API Key 即可浏览完整案例。

<p align="center">
  <a href="docs/pics/readme/02-work3-matrix.png"><img src="docs/pics/readme/02-work3-matrix.png" width="100%" alt="Work3 合意性矩阵界面"></a>
  <br><sub>Work3 · 合意性 × 可实施性决策矩阵</sub>
</p>

<table>
  <tr>
    <td width="50%">
      <a href="docs/pics/readme/01-work1-sbu.png"><img src="docs/pics/readme/01-work1-sbu.png" width="100%" alt="Work1 SBU 界面"></a>
      <br><sub>Work1 · SBU 与业务边界输入</sub>
    </td>
    <td width="50%">
      <a href="docs/pics/readme/03-work5-plan.png"><img src="docs/pics/readme/03-work5-plan.png" width="100%" alt="Work5 策划书界面"></a>
      <br><sub>Work5 · 从上游证据汇总为策划书</sub>
    </td>
  </tr>
</table>

> **目录**　[工作坊](#工作坊) · [演示案例](#演示案例) · [核心方法](#核心方法) · [项目映射](#项目映射) · [技术栈](#技术栈) · [快速启动](#快速启动) · [开发与测试](#开发与测试)

## 工作坊

|  | 工作坊 | 主要产出 |
| --- | --- | --- |
| I | 业务价值体系（8 步） | SBU、环境与画像、指标体系、合成调研、数据分析、价值框架与建议 |
| II | 目标市场（3 步） | 4×2 指标、Delphi 赋权（默认 5 个视角，可 1–7）、加权评分、矩阵和三档决策 |
| III | 价值主张（6 步） | 场景、混合语料建模、痛点地图、备选卖点、双维矩阵、定位、人格与 Slogan |
| IV | 营销组合（5 步） | 市场范围与进入模式、产品/价格/渠道/促销表单、渠道树和媒介预算 |
| V | 策划书（1 步） | 5 章长文档、SWOT/4C、4P |

流程大体按 I 到 V 的顺序推进，但依赖关系并不止于相邻两步。Work I 先定下 SBU 与 4×2 指标体系，Work II 的评估体系和候选市场评分都建立在这套指标上；Work I 的指标、画像和调研洞察又会直接支撑 Work III 的价值主张，而 Work III 在细分场景、打磨卖点时，还要参考 Work II 选出的主战场（TIER1）与观察期市场。走完价值主张，入选的卖点、定位与品牌人格进入 Work IV，成为 4P 的输入。最后的 Work V 是各坊产出汇合的地方。

<p align="center">
  <a href="docs/pics/readme/04-workshop-flow.png"><img src="docs/pics/readme/04-workshop-flow.png" width="100%" alt="五个工作坊的数据流向：顺序推进，跨坊箭头标注实际传入内容——指标画像洞察、主战场与观察期→Work3，卖点定位人格→Work4，4P 渠道与预算→Work5，另有业务价值体系与环境建议、三档市场建议、卖点与主题汇入 Work5"></a>
  <br><sub>工作坊流程</sub>
</p>

## 演示案例

仓库内置五个只读演示案例，覆盖母婴洗护、精密制造、宠物服务、K12 与职业培训、餐饮五类业务。顶栏「演示案例 ▼」可直接选择，或用 `?case=<id>` 深链打开；案例内容可查看、复制文本，编辑与 AI 按钮保持锁定。

| 案例 | 业务 | 看点 | 深链 |
| --- | --- | --- | --- |
| 豆芽妈妈 Douya Mama | 母婴洗护 | 淘系 5 年老店转向抖音 / 小红书内容种草 | `?case=douya-mama` |
| 恒锐造 Hengrui Precision | 精密件 OEM | 从代工走向自有品牌 | `?case=hengrui-zao` |
| 毛孩子之家 Maohaizi House | 宠物洗护与寄养 | 2 家门店向川渝区域连锁扩张 | `?case=maohaizi-house` |
| 问渠书院 Wenqu Academy | K12 与职业培训 | 从少儿素质课延伸到职业课 | `?case=wenqu-shuyuan` |
| 小镬记 Xiao Huo Ji | 粤菜餐饮 | 30 年家族餐厅的连锁化扩张 | `?case=xiaohuo-ji` |

## 核心方法

### 论文实验

[AI-Human Hybrids for Marketing Research](https://doi.org/10.1177/00222429241276529) 用 GPT-4 复现同一家消费企业 2019 年的定性深访与定量概念测试，比较不同的人机协作方式。

- Study 1：围绕 Friendsgiving 深访，组合“LLM 选样本、LLM 当受访者、LLM 自动追问”形成四种 Hybrid。
- Study 2：用 605 名合成受访者复现狗粮概念测试，比较零样本、few-shot 和 few-shot + RAG。

#### 定性研究路线

定性研究从研究问题出发，由 LLM 辅助选择深访或焦点小组等方法，并参与研究设计、问题打磨和受访者识别。数据收集阶段分别形成合成受访者与真人受访者两条路径；两类深访随后借助 LLM 提取关键句、归纳主题并去除重复内容，再合并为关键洞察、评估人机混合方案的价值，最终沉淀为学习库和后续研究的指导原则。图中的灰色节点表示 LLM 参与或合成数据环节。

<p align="center">
  <a href="docs/pics/qual-roadmap.png"><img src="docs/pics/qual-roadmap.png" width="100%" alt="定性研究人机混合路线：研究设计、合成与真人受访者、LLM 辅助分析、洞察合并和指导原则"></a>
  <br><sub>定性研究的人机混合实施路线</sub>
</p>

#### 定量研究路线

定量研究先由 LLM 起草问卷，再由人类专家迭代、修订、把关并签核。LLM 结合 few-shot 与 RAG 生成合成受访者；团队先分析合成数据，根据发现修改问卷，再将修订版问卷用于真人受访者。合成调查的问卷与发现最终进入内部合成数据仓库，并用于形成后续研究的指导原则。

<p align="center">
  <a href="docs/pics/quant-roadmap.png"><img src="docs/pics/quant-roadmap.png" width="100%" alt="定量研究人机混合路线：LLM 起草问卷、专家签核、few-shot 与 RAG 生成受访者、合成数据预测试、真人调查和内部数据仓库"></a>
  <br><sub>定量研究的人机混合实施路线</sub>
</p>

### 检测方案

- Study 1：使用 NLP 指标、BERT 句向量语义距离、250 名评估者盲评和资深专家摘要盲选。
- Study 2：比较合成数据与人类数据的均值偏差、异质性和内部一致性。
- 自动追问采用四维评分，低于 80 分时继续追问并重新评分。

### 研究结论

- 人机混合优于纯人类或纯 LLM 单边方案；Study 1 中“LLM 选样本 + LLM 受访并自动追问”的综合方案在前两层指标上表现最好。
- LLM 能发现人类遗漏的新主题，但零样本回答的异质性和内部一致性不足；few-shot 与 RAG 能改善相关结构，均值偏差仍难消除。

## 项目映射

- Work1 把客户画像作为合成受访者，用李克特题生成调研结果并回填指标体系。
- Work2 采用 Hybrid 2 Delphi：先补充专家视角，再生成 persona、独立赋权和收敛。
- Work3 用 LDA 主题建模整理痛点与证据（本地服务在线时跑 gensim 模型，离线时降级为 LLM 模拟主题且不显示词频），后续工作坊收束为定位、4P 和策划书。

## 技术栈

| 层 | 选型 | 职责 |
| --- | --- | --- |
| 前端 | Vue 3 · Vite · Pinia · Vue Router | `web/` 下的单页外壳与五坊组件，构建产物输出到 `docs/app/` |
| 后端 | FastAPI · Uvicorn | `server/` 下的 LLM 代理、LDA 建模、PDF/Excel 解析与本地档案存储 |
| 建模 | jieba · gensim | 词性过滤后跑 LDA；本地服务离线时降级为 LLM 模拟主题 |
| 导出 | Playwright · Chromium | 服务端渲染 PDF；Markdown 由前端直接导出 |
| AI | 多厂商 LLM 代理 | 配置在 `server/config.yaml` 与 `.env` |

```
web/        Vue 3 前端源码
server/     FastAPI 服务、建模与档案存储
docs/       运行时脚本、演示案例与图片资源
tests/      回归测试（Store / Runner / 工作坊 / 审计）
scripts/    构建与测试脚本
```

## 快速启动

```bash
# 1. 构建 Vue 前端（产物写入 docs/app/）
cd web
npm install
npm run build

# 2. 准备后端环境
cd ../server
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 3. PDF 导出需要 Chromium（只用界面可跳过）
playwright install chromium

# 4. 启动服务
python app.py
```

打开 <http://127.0.0.1:8765/>（`/` 会进入 Vue 外壳）。完成 API 配置后即可使用 AI 生成按钮，未配置 Key 时会自动回到人工模式；Markdown 与 PDF 导出都在顶栏「导出 ▼」菜单里。

## 开发与测试

```bash
# 开发服务器：Vite 5173，把 /api 与运行时资源代理到 8765（需先启动后端）
cd web && npm run dev

# 前端单元测试
cd web && npm test

# 仓库全量回归（Node 测试 + 后端 Python 测试，经 server/.venv 执行）
node scripts/run-tests.js

# 构建并校验产物
cd web && npm run build && npm run verify:build
```

## 许可

MIT，见 [LICENSE](./LICENSE)。