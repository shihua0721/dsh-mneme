<div align="center">

![Mneme — DeepSeek Harness 长期记忆插件](assets/banner.svg)

# Mneme

**给 AI 一本看得见、改得了、撤销了不诈尸的本地记忆手账。**

[![License: MIT](https://img.shields.io/badge/license-MIT-c9a45c)](LICENSE)
[![Tests](https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml/badge.svg)](https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml)
[![npm dependencies: 0](https://img.shields.io/badge/npm%20dependencies-0-3c873a)](#目录结构)
[![Tested on Node.js 24](https://img.shields.io/badge/tested%20on-Node.js%2024-3c873a)](#兼容性)
[![Status: pre-release](https://img.shields.io/badge/status-pre--release-d98c3f)](CHANGELOG.md)

[English](README.md) · **简体中文**

</div>

> 大多数 AI 记忆都藏在黑盒里——随手贴的一段报错日志会被记成你的性格，真正重要的习惯转身就忘，好不容易删掉的条目过两天又悄悄爬回来。
>
> **Mneme 把长期记忆摊开成五个清清楚楚的小抽屉，就存在你自己的电脑里：**
> 每一条都附着你当时亲口说的原话小票，写错了单条修改，撤销过的主题不会被悄悄写回，不靠玄学，也不背着你偷跑后台。
> 对日常使用，它是一块透明可控的记忆面板；对爱折腾的 DSH 玩家——**零 npm 依赖、Node.js 内置 SQLite、6 个干净源码文件，拿回去想怎么魔改都顺手。**

> [!NOTE]
> Mneme 是 DeepSeek Harness（DSH）的非官方社区插件，与 DeepSeek 无隶属、背书或维护关系。当前为早期预发布版本（`v0.3.0`，未发布到 npm），**仅面向单人可信环境**。启用前请先读 [隐私与安全](#隐私与安全)。

---

## 这是什么

Mneme 是面向 DSH 的本地优先长期记忆插件。它不靠向量库乱招魂，也不往上下文里硬塞几千字废话——而是把有来源的记忆整理成短卡片存进 SQLite，把常驻摘要压缩在默认 `1800` 字节以内，需要细节时再让模型按需回查。

不用搭外部数据库，没有莫名其妙的重写，你不点头，后台不会发请求。

## 你会得到什么

- **每条记忆都有原话小票** — 每条记录都留着出处和本人原话片段（最多 180 字），历次修改全程留痕。
- **改一条是一条，撤销了就挡住** — 随时纠正或撤销单条记录，不用推倒重生成整份画像；撤销过的主题会被拦截，不会在后续对话里偷偷写回。
- **极省 Token，不把主对话搞降智** — 五个抽屉压缩进可控预算（`400–2000` 字节，默认 `1800`），经验类只放主题关键词，用到细节再按需查。
- **自带洁癖，不乱记杂物** — 超过 500 字的长文、代码块、链接和转发引用都会自动跳过，随手贴的日志不会污染记忆。
- **默认装死，开了也有上限** — 后台模型调用默认完全关闭，必须先配置允许的 `providers` 再由 owner 在设置页选定保存。内置基础敏感词过滤、指数退避、重试上限和 UTC 每日调用硬上限。
- **零 npm 依赖** — 直接使用 Node.js 内置 `node:sqlite`，自带 23 项离线测试，一秒跑完。

## 界面预览

<table>
  <tr>
    <td><img src="assets/overview-dark.png" alt="总览：五个抽屉和今日注入的上下文"></td>
    <td><img src="assets/entries-dark.png" alt="条目列表：搜索与分类筛选"></td>
  </tr>
</table>

<details>
<summary>浅色主题</summary>

<img src="assets/overview-light.png" alt="浅色主题下的总览">

</details>

<sub>由静态界面原型与示例数据渲染。<code>src/client.js</code> 中的设置页遵循同样布局，目前仅提供中文界面。</sub>

## 五个抽屉

| № | 抽屉 | 放什么 |
| --- | --- | --- |
| 01 | **用户** (`用户`) | 关于你的稳定事实、偏好与边界。 |
| 02 | **关系** (`关系`) | 你们之间的称呼、约定与共同经历。 |
| 03 | **助手** (`助手`) | 互动形成的反馈——你希望助手怎么说话和做事（不是写死的人设）。 |
| 04 | **经验** (`经验`) | 验证过可复用的做法。摘要里只挂主题关键词，细节按需回查。 |
| 05 | **近期** (`近期`) | 最近的重要近况或决定，默认 14 天后自动淡出。 |

## 工作流程

```mermaid
flowchart LR
  A["你发一条消息"] --> B{"安全检查<br/>本人 · 简短 · 非引用 · 非敏感"}
  B -->|通过| C["记下条目<br/>(工具提交或可选后台补记)"]
  C --> D[("本地 SQLite<br/>条目 · 原话 · 修订记录")]
  D --> E["整理成精简摘要<br/>控制长度上限"]
  E --> F["放进对话上下文"]
  F --> G["主对话模型"]
  G -->|回查 · 纠正 · 过期| D
  H["设置页（仅 owner）"] -->|查看 · 修改 · 撤销| D
```

回查出的内容**只当参考资料，不当指令执行**。查找基于关键词（不是向量语义检索），主题阻断也只匹配同主题，不做跨说法的语义去重。

## 10 秒本地试跑

不需要装 DSH、不需要联网、也不需要模型额度，只要 Node.js 带内置 `node:sqlite`（`22.13+` 或 `23.4+`，已在 `24.23.0` 验证）：

```sh
node examples/minimal.mjs
node --test
```

- [最小示例](examples/minimal.mjs) 会在内存里提交一条虚构偏好、改一次颜色、再撤销它，最后确认匹配数为 `0`。
- `node --test` 会跑完 23 项离线测试（核心存储 + 模拟宿主边界测试，注意不等同于真实 DSH 端到端验证）。

## 兼容性

| 组件 | 版本 | 状态 |
| --- | --- | --- |
| Node.js | `^22.13.0 \|\| >=23.4.0` | 已在 `24.23.0` 验证示例与 23 项离线测试。部分版本可能打印 SQLite 实验性提示。 |
| DSH | `0.2.2-rc.5` | 作者自用私有版运行于此版本。当前开源版仅通过离线测试，尚未在真实 DSH 上完成安装验证（**未验证**）。 |
| DSH `0.3.0-rc.3` | `0.2.1` 及以上 | 作者自用私有版自 2026-12-17 起运行于此版本：设置页接口（`/api/mneme`）、回查与记忆工具已在该版本上检查过。**请使用 0.2.1 或更新版本**：0.2.0 在 DSH 0.3 上设置页会返回 HTTP 500（见 CHANGELOG）。从对话中写入记忆只做过部分验证。 |
| 其他 DSH 版本 | — | 未测试。 |

DSH 仍处于候选发布阶段，插件接口可能变动。升级前请核对本表与 [更新日志](CHANGELOG.md)，有问题欢迎提 issue。

## 接入 DSH

1. **用干净的测试 profile 和全新数据目录。** 不要指向更早私有版本的数据库——当前版本使用全新的 `mneme_*` 工具名与表结构，无迁移路径，且不可与占用 `mneme` 或 `/api/mneme` 的插件同时启用。
2. **Fork 改名请同步改三处。** 当前包名为 `@shihua0721/dsh-mneme`（未发布到 npm）。若改名，请同步修改 [package.json](package.json)、[src/cordis.patch.yml](src/cordis.patch.yml) 和 [src/client.js](src/client.js)。
3. **后台处理按需手动开启。** 先在配置中填写允许的 `providers`，再由 owner 在设置页选定模型并保存。未选择时绝不会偷偷回退宿主默认模型。

## 目录结构

```text
mneme/
├── src/
│   ├── index.js            # 宿主入口：会话监听、工具注册、上下文注入与管理路由
│   ├── client.js           # Web 界面：五个抽屉、条目管理、争议处理与设置页
│   ├── store.mjs           # SQLite 存储：条目、修订、同主题阻断与关键词检索
│   ├── profiles.mjs        # 摘要编译、字节预算控制、复核与进度过滤
│   ├── queue.mjs           # 后台任务队列、5 分钟至 6 小时退避与 UTC 每日上限
│   ├── management.mjs      # 分页筛选、版本校验、详情与人工修改
│   └── cordis.patch.yml    # DSH Cordis 插件装配清单
├── examples/minimal.mjs    # 独立纯内存示例
├── test/                   # 14 项离线核心与模拟宿主安全测试
├── assets/                 # 横幅与界面预览图
└── package.json            # ESM 导出与 DSH 插件清单
```

## 隐私与安全

接入真实对话前，请务必了解以下 6 点：

- **仅限单人可信环境。** 专为单人私有实例设计。消息带有非 `owner` 身份时会被拒绝；缺失身份字段时 Web 端仍依赖宿主请求格式判断，不能替代真正的登录认证。IM 会话（Discord/QQ）默认全拒，白名单信任的是整个会话而非单个发言人——**绝对不要加群聊**。所有获准会话共享同一份记忆。请勿用于多人共用或公开实例。
- **对所有 IM 会话开放。** `trustAllImSessions: true` 会信任所有 Discord/QQ 会话，包括你忘了排除的群聊，所有被信任的会话共用同一份记忆。仅当你所有 IM 会话都是与你本人的私聊时才开启，并把每个群聊写进 `excludedSessions`。
- **宽松过滤。** `sensitiveMode: "relaxed"` 和 `evidenceMode: "relaxed"` 能减少误拒，但会让更多文本进入存储，包括带链接或引号的消息、单独出现的「密码」之类的词。宽松模式仍会拦截带凭证取值的文本，但这只是尽力而为，不要指望它保证秘密不入库。
- **本地明文存储，未加密。** 数据目录下的 SQLite 及辅助文件会保存条目、原话片段、来源、时间、修订历史、摘要、失败任务、模型名与统计信息，本插件**不加密**这些文件。失败任务可能包含整条用户消息和相邻助手回复。敏感词过滤只是尽力而为——**切勿输入密码、API Key 等秘密**。请使用私有目录（POSIX 建议 `0700`），并管好系统账号与备份权限。
- **主对话仍会看到记忆。** 即使关掉了后台处理，主对话模型仍可能收到回查结果和摘要并写入会话历史。完全不想使用记忆时请直接禁用插件。
- **后台可选处理。** 开启后，已有和新增条目、候选、原话、相邻回复及相关历史条目会经 DSH 发给你选定的模型做提取、复核或摘要；配置允许的服务商后，打开设置页也可能向其查询模型列表。数据留存、地域与费用取决于宿主和服务商，启用前请核对条款与计费。Mneme 不会自动切换服务商。
- **关闭后的行为。** 选择关闭后台处理并保存会中止在途请求并停止新调用，但无法撤回已发内容。队列不会清空（恢复原模型可能重试旧任务；换模型不会转发旧任务，旧任务会退避至耗尽）。单独关闭复核只跳过复核与失效任务，摘要编译和补记仍可运行。
- **彻底删除数据。** 撤销或过期只是隐藏条目，**不是物理擦除**（除 `近期` 14 天过期外不承诺自动清理）。彻底清空请先禁用插件、停掉使用该目录的 DSH，删除专用数据目录，并分别清理宿主历史、备份及服务商留存。切勿将运行数据、私人导入文件或会话白名单提交到仓库。

---

<details>
<summary><b>技术参考</b> — 配置项、会话工具与管理接口</summary>

### 配置项说明

在 Cordis 补丁的 `config` 中配置，或使用对应环境变量。

| 配置 | 默认值与说明 |
| --- | --- |
| `dataDir` | 优先于 `MNEME_DATA_DIR`，默认 `~/.mneme`。建议使用仓库外绝对路径（POSIX 要求本用户拥有且组和其他无权限，建议 `0700`）。仅测试时可设为 `:memory:`。 |
| `assistantName` | 优先于 `MNEME_ASSISTANT_NAME`，默认 `"Assistant"`。用于上下文标题和定向反馈识别，填简短可信名称。 |
| `manualFile` | 默认不读。显式提供路径时，启动时尝试导入 JSON 的 `memory.items`（含 `id` 与 `content`）。 |
| `providers` | 默认 `[]`。允许后台使用的宿主服务商 ID 数组。 |
| `trustedImSessions` | 默认 `[]`。仅允许列出的私人 IM 会话（`discord:<session-id>` 或 `qq:<session-id>`），严禁加群聊。 |
| `excludedSessions` | 默认 `[]`。按 `<session-id>:<channel>` 排除会话，优先于白名单；不自动读取旧环境会话文件。 |
| `maxAttempts` | 默认 `10`（正整数）。单任务最多尝试次数，耗尽后清空载荷、保留去重键与错误分类，不自动重启。 |
| `dailyLimit` | 默认 `100`（正整数）。每个数据库每个 UTC 日的后台模型调用次数上限（失败的调用也计数；主对话、列模型和本地任务不计）。**100 是保守的默认值，聊得多就调高**（例如 `500` 或 `1000`）。它只统计调用次数，不是费用或 token 上限，花费请自行在提供方处关注。 |
| `allowReplay` | 默认 `false`。仅在确实需要处理本地历史队列且清楚数据范围时开启。 |
| `sensitiveMode` | 默认 `"strict"`。`"relaxed"` 只拦截带有疑似凭证**取值**的文本（如 `password: <值>`、Bearer 令牌、私钥块、平台密钥、长随机串、手机号、16 位以上数字），不再拦截单独出现的「密码」「令牌」等词，也不再拦截邮箱和 IP。 |
| `evidenceMode` | 默认 `"strict"`。`"relaxed"` 只拒绝含代码围栏或字面标记 `三方引用`／`代码块` 的消息作为证据；引号、链接、单个反引号都放行。500 字上限仍然有效。 |
| `assistantAliases` | `[]`。最多 8 个额外称呼（字母、数字、`-`、`_`、`·`、空格，1 到 32 个字符），识别针对助手的反馈时也算在对助手说话。 |
| `providerOptions` | `{}`。按提供方 ID 给后台调用附加请求参数，例如 `{ "openai-codex": { "reasoningEffort": "low" } }`。取值只能是字符串、数字或布尔；`model`、`messages` 等核心字段会被拒绝。 |
| `trustAllImSessions` | `false`。信任所有 IM 会话（Discord/QQ），不再需要白名单。`excludedSessions` 仍然优先，群聊请写进去。**只适用于单人使用、且所有 IM 会话都是与你本人私聊的场景。** |
| `autoRecall` | `false`。按需开启的触发式自动召回：命中「身份、起源、关系、偏好」四类话题关键词时，经由 `agent/pre-step` 注入最多 3 条、≤ 340 字节的有效记忆片段（不调用 LLM、不召回过期条目、不改动常驻段 `mneme:current`）。 |

**每天 100 次后台调用够用吗？** 每次提取、复核或摘要编译算一次调用。轻度使用远低于 100；如果经常开新会话或聊得很多就会触顶，触顶后更多的后台任务会推迟到下一个 UTC 日（UTC 零点，东八区是 08:00）再执行，不会丢失，主对话不受影响。在 Cordis patch 的 `config` 里调高 `dailyLimit`，例如 `dailyLimit: 1000`。

设置页选项：复核模式 `off` / `risk`（默认）/ `all`；上下文预算 `400–2000` UTF-8 字节（默认 `1800`）。补记与写入工具限制单条消息不超过 `500` 个 UTF-16 代码单元，排除代码块、常见引用/转发标记和链接，明确记忆请求需在开头或独立句。

### 会话工具

前缀：`mneme_` · 插件标识：`mneme` · 管理路由：`/api/mneme` · 请求头：`X-Mneme: 1`

| 工具 | 参数（均为字符串） | 行为 |
| --- | --- | --- |
| `mneme_submit` | `kind`, `topic`, `body`, `quote` | 提交候选；`quote` 须为本轮本人消息的连续片段。返回编号与状态，不代表立刻生效。 |
| `mneme_recall` | `query`，可选 `include_history`（`"true"` / `"false"`） | 返回 `{ results, meta }`（未命中时附明确 `message` 文案而非空数组）。条目保留原有字段并附 `ageDays`，近似重复在展示层折叠并附 `similar` / `foldedIds`（折叠 ID 同步加入本轮回查集），过期日期计划标 `pendingCheck` / `note`，传 `include_history="true"` 时可查已降级历史条目并附 `history` / `expiredDays`。`meta` 含 `terms`、`activeTotal`、`matched`、`folded` 及可选 `historyHint`。 |
| `mneme_correct` | `id`, `body`, `quote` | 须本轮先回查该编号；本人明确纠正时替换，空 `body` 表示撤销。原主题阻断普通再写入并保留修订记录。 |
| `mneme_expire` | `id`, `quote` | 须本轮先回查该编号；对已结束事项请求后台复核，不永久封锁主题。关闭复核时不可用。 |

五类中 `助手` 为稳定分类键，不随 `assistantName` 变化；`近期` 默认 14 天过期。

### 管理接口与跨域边界

所有 `/api/mneme` 接口均要求宿主认证的 `owner` 身份以及 `X-Mneme: 1` 请求头：
- **配置**：`GET` / `POST /api/mneme`
- **查询**：`GET /api/mneme/status`、`/profiles`、`/catalog`、`/recalls`、`/suggestions`（确定性代表制合并建议：按时间降序以组内最新条目作代表，成员须与代表满足重复判定，不桥接不合并已有组，单组上限 5 条，只读；支持 `?state=pending|superseded|all` 与 `?basis=similar|sameTopic` 过滤，`similar` 表示正文相似度达标疑似重复，`sameTopic` 表示同主题但正文相似度低，可能是新旧版本或不同侧面，不建议批量采纳）、`/notes`、`/notes/:id`
- **修改**（需带 `expectedVersion`）：`POST /api/mneme/notes/:id/correct`、`/notes/:id/revoke`、`/notes/:id/resolve`

跨站请求防护依赖宿主正确配置 CORS：切勿对不可信来源放行携带身份的请求或自定义请求头。此处未核实具体宿主策略。

</details>

## 许可

[MIT](LICENSE)
