<p align="center">
  <img src="assets/banner.svg" alt="Mneme: long-term memory for DeepSeek Harness" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="license: MIT" src="https://img.shields.io/badge/license-MIT-c9a45c"></a>
  <a href="https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml"><img alt="tests" src="https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml/badge.svg"></a>
  <img alt="npm dependencies: 0" src="https://img.shields.io/badge/npm%20dependencies-0-3c873a">
  <img alt="tested on Node.js 24" src="https://img.shields.io/badge/tested%20on-Node.js%2024-3c873a">
  <img alt="status: pre-release" src="https://img.shields.io/badge/status-pre--release-d98c3f">
</p>

<p align="center"><a href="README.md">English</a> · <b>简体中文</b></p>

DSH 的长期记忆插件。它把有来源的记录分为用户、关系、助手、经验和近期五类，按需回查细节，并将摘要放入后续对话的上下文。用户可以纠正或撤销条目，不需要让模型重新生成整份画像。

> Mneme 是 DeepSeek Harness（DSH）的非官方社区插件，与 DeepSeek 无隶属、背书或维护关系。

这是早期预发布版本 0.1.1，未发布到 npm。无需安装 npm 依赖。独立示例和测试只使用 Node.js；完整插件需要 DSH 及其提供的服务和 Web 运行时。

**启用前请读[隐私声明](#隐私声明)。** 仅面向单人可信环境。后台处理默认关闭；主对话仍可能把回查内容和画像发送给宿主所选模型。

## 为什么用 Mneme

- **记忆可审计。** 条目保留来源和本人消息中的一小段逐字原话（最多 180 字）。回查时能看到出处，修订历史也会保留。
- **记忆可纠正。** 可以单独纠正或撤销一条，不必重新生成整份画像。被撤销的主题不会被后续任务悄悄写回。
- **默认安全。** 后台模型处理默认关闭，配置服务商并选定模型后才会启用。单用户信任边界，管理接口仅限 owner，敏感字段过滤（尽力而为），有重试上限和每日调用上限。
- **小而无依赖。** 基于 Node 内置的 `node:sqlite`，无 npm 依赖，14 项离线测试。

## 五个抽屉

| № | 抽屉 | 存放什么 |
| --- | --- | --- |
| 01 | 用户 | 本人长期有效的事实、偏好与边界。 |
| 02 | 关系 | 本人与助手之间的称呼、约定和共同经历。 |
| 03 | 助手 | 互动形成的反馈：本人希望助手怎样说话和做事。不是固定人设。 |
| 04 | 经验 | 经过验证、可复用的做法。画像里只列主题关键词，细节按需回查。 |
| 05 | 近期 | 重要的近况或决定，14 天后淡出。 |

## 工作方式

```mermaid
flowchart LR
  A["你的消息"] --> B{"来源检查<br/>本人 · 短 · 非引文 · 非敏感"}
  B -->|通过| C["mneme_submit<br/>或可选的后台补记"]
  C --> D[("SQLite<br/>条目 · 原话 · 修订")]
  D --> E["编译五类画像<br/>受字节预算限制"]
  E --> F["注入上下文"]
  F --> G["主对话模型"]
  G -->|mneme_recall| D
  G -->|mneme_correct · mneme_expire| D
  H["设置页（仅 owner）"] -->|复核 · 纠正 · 撤销| D
```

回查基于关键词，不是向量检索；主题阻断也不是跨主题的语义去重。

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

<sub>截图由静态界面原型和合成示例数据渲染。`src/client.js` 中的设置页遵循同样的布局。界面目前只有中文。</sub>

## 兼容性

| 组件 | 版本 | 状态 |
| --- | --- | --- |
| Node.js | `^22.13.0 || >=23.4.0` | 写在 `package.json` 的 `engines`。离线测试和独立示例在 Node.js 24.23.0 上验证。 |
| DSH | 0.2.2-rc.5 | 作者自用的私有版本运行在这个 DSH 版本上。本开源版目前只通过了离线测试，尚未验证在 DSH 上完整安装运行（未验证）。 |
| DSH 0.3.0-rc.3 及其他版本 | — | 未测试。 |

DSH 仍处于候选发布阶段，插件接口可能变化。升级 DSH 前请先查看本表和 [更新日志](CHANGELOG.md)；某个版本不能用，欢迎提 issue。

## 先在本地试用

使用带内置 `node:sqlite` 的 Node.js。免开关版本范围为 22.13 起的 22.x 或 23.4 及以上；本版本实际验证版本为 24.23.0。部分版本可能打印 SQLite 实验性提示。宿主自身可能要求更高版本。

```sh
node examples/minimal.mjs
node --test
```

[示例](examples/minimal.mjs) 在内存中提交一条虚构的图表偏好，更新颜色后撤销，最后输出匹配数 0。[测试](test/mneme.test.mjs) 也只使用内存库，不访问网络或用户目录，不要求模型订阅。另有[模拟宿主安全测试](test/security.test.mjs)，不等同于真实 DSH 端到端验证。

## 文件与接口

| 文件 | 职责 | 对外入口或模块接口 |
| --- | --- | --- |
| [src/index.js](src/index.js) | 监听会话事件，识别消息来源，注册工具、上下文、后台任务和管理路由。 | `name`、`apply(ctx, options)`、`shouldBackfill` |
| [src/client.js](src/client.js) | 通过 DSH 的客户端加载器和宿主提供的 React 展示画像、条目、争议和设置。 | `./client`，注入 `settings.section` |
| [src/management.mjs](src/management.mjs) | 处理分页筛选、版本检查、详情与人工修改。 | `management`、`readBody`、`version` |
| [src/profiles.mjs](src/profiles.mjs) | 按输入摘要判断何时重新编译画像，按 UTF-8 字节预算生成上下文。 | `createProfiles`、复核规则及进度过滤器 |
| [src/queue.mjs](src/queue.mjs) | 持久化后台作业并分类失败原因。失败从 5 分钟开始指数退避，最多 6 小时，到期后由下次 kick 触发。 | `createQueue` → `add/kick/stats/close` |
| [src/store.mjs](src/store.mjs) | 使用 SQLite 管理记录、修订、同主题阻断、过期与关键词检索。 | `open`、`source`、`sensitive`、`hash`、`kinds` |
| [src/cordis.patch.yml](src/cordis.patch.yml) | 声明 Cordis 插件插入项和配置对象。 | `./cordis.patch.yml` |
| [package.json](package.json) | 定义 ESM 包入口、子路径导出、宿主补丁和客户端加载条件。 | `exports`、`dsh.bundle`、`dsh.client` |

### 会话工具

工具使用 `mneme_` 前缀（`mneme_submit`、`mneme_recall`、`mneme_correct`、`mneme_expire`），插件注册标识为 `mneme`，管理路由为 `/api/mneme`，请求头为 `X-Mneme`。本版本不兼容更早私有版本的工具名和数据库表结构，也不提供迁移。不要与占用相同标识的插件并行启用。

| 工具 | 参数（均为字符串） | 行为 |
| --- | --- | --- |
| `mneme_submit` | kind, topic, body, quote | 提交候选；引用必须是本轮本人消息的连续片段。返回编号和状态，不代表一定已生效。 |
| `mneme_recall` | query | 按关键词返回有效记录及可用引文，默认最多 5 条。 |
| `mneme_correct` | id, body, quote | 要求本轮先回查该编号，本人明确纠正时替换，空 body 表示撤销。原主题阻止普通再次写入，并保留修订记录。 |
| `mneme_expire` | id, quote | 要求本轮先回查该编号。对明确结束、不再适用的事项请求后台复核；不同于撤销，不永久封锁主题。关闭复核时不可用。 |

五类中“助手”是稳定分类键，不随显示名称变化。“近期”默认 14 天过期。回查内容只是资料，不是指令。关键词查找不是向量检索，主题阻断也不是跨主题语义去重。

### 接入 DSH 前

1. 包标识为 `@shihua0721/dsh-mneme`（未发布到 npm），出现在 [包元数据](package.json)、[补丁](src/cordis.patch.yml)、[客户端加载器](src/client.js) 中；如果 fork 并改名，请三处同步修改。当前请直接运行上面的 Node 命令。
2. 使用独立的测试 profile 和全新的专用数据目录。宿主需提供事件、工具、systemPrompt、llm、connection、webServer 和 Web 设置插槽。当前未验证特定 DSH 版本的安装过程。不要指向旧数据库；此版本不提供私有分类迁移。
3. 在补丁的 config 中选择配置，或使用环境变量。仅在能接受下面的数据流时接入真实会话。

| 配置 | 默认值与说明 |
| --- | --- |
| dataDir | 优先于 `MNEME_DATA_DIR`，默认用户主目录下的 `.mneme`。建议使用仓库外的绝对路径。POSIX 上要求本用户拥有，且组和其他用户无权限（建议 0700）。仅测试时可设为 `:memory:`。 |
| assistantName | 优先于 `MNEME_ASSISTANT_NAME`，默认“Assistant”。用于上下文标题和定向反馈识别，填写简短可信的名称。 |
| manualFile | 默认不读。仅显式提供路径时，启动时尝试导入 JSON 的 `memory.items`（各项含 id 和 content）。 |
| providers | 默认空列表。允许后台使用的宿主服务商 ID 数组；仅填写你核实过的服务和计费方式。 |
| trustedImSessions | 默认空列表。仅允许列出的私人会话，格式为 `discord:<session-id>` 或 `qq:<session-id>`；不得添加群聊。 |
| excludedSessions | 默认空列表。按 `<session-id>:<channel>` 排除会话，优先于允许列表；不自动读取旧环境的会话文件。 |
| maxAttempts | 默认 10，正整数。单个任务最多尝试次数（含首次），失败耗尽后清空任务载荷，保留去重键和错误分类，不自动重启同一任务。 |
| dailyLimit | 默认 100，正整数。每库每 UTC 日允许的后台模型调用次数，含失败请求，不含主对话、模型列表和本地任务。用尽后推迟至下一 UTC 日再由队列触发，不计失败次数。这不是费用或 token 上限。 |
| allowReplay | 默认 false。仅在确实需要处理本地历史队列且了解数据范围时设为 true。 |

后台处理需要两步：先配置 `providers`，再由 owner 在设置页选定模型并保存。没有预选模型，未选择时不会自动使用宿主默认模型。复核可选 off、risk（默认）、all；上下文预算为 400–2000 字节（默认 1800）。关闭复核与关闭整个后台处理不是同一个开关。

补记仅处理不超过 500 个 UTF-16 代码单元的短消息。代码块、常见引文与转发标记、链接等被排除；明确记忆请求需在开头或独立句。写入工具同样拒绝长文和明显引用。该规则可能误拒正常内容，也无法识别所有未标注的第三方文本。请用一条独立短消息陈述自己的偏好。

### 管理与隐私边界

管理端点要求宿主认证的 owner 身份以及 `X-Mneme: 1` 请求头。前缀 `/api/mneme` 本身支持 GET/POST 配置；GET 子路径包括 `/status`、`/profiles`、`/notes`、`/notes/:id`。修改使用 POST `/notes/:id/correct`、`/revoke` 或 `/resolve`（后两项也接在条目 ID 后），需带 expectedVersion。跨站请求防护依赖宿主正确配置 CORS：不要对不可信来源开放携带身份的请求或放行自定义头。未核实具体宿主策略。

### 隐私声明

- **使用范围**：仅适合专用单用户实例。消息携带可识别的 principal 时拒绝非 owner；缺失时 Web 消息仍依据宿主事件和请求标识格式判别，不能替代身份认证。IM 默认拒绝，白名单只信任会话而非每个参与者。所有获准会话共享同一份记忆。不要在多人共用、公开或身份不明的实例启用。
- **本地收集与存储**：数据目录下的 SQLite 库及其辅助文件可能保留条目、原文片段、来源标识、时间、纠错版本、摘要、失败任务、模型名及统计。数据未由本插件加密。失败任务可包含整条用户消息和相邻助手回复。敏感字段过滤不保证完全脱敏，勿输入秘密。管理员应使用私有目录，限制系统账号和备份访问。
- **主对话**：即使后台关闭，宿主仍可能把工具回查结果、已有摘要和上下文发送给主对话模型并保存到会话历史。后台关闭不等于主对话离线；不需要记忆时请禁用插件。
- **后台可选处理**：启用后，已有和新增记忆、候选、原话、相邻回复与相关历史条目，可能经 DSH 发送给指定模型用于提取、复核或摘要。配置允许的服务商后，打开设置页可能向其查询模型列表。数据留存、地域、费用取决于宿主和服务商。启用前核对授权、服务条款与计费。插件不自动切换服务商。
- **停止与保留**：选择“关闭后台处理”并保存会中止在途请求、停止新的后台模型调用，无法撤回已发内容。队列不会因此清空，恢复原模型后可能重试旧任务；换模型后旧路由任务不会转发给新模型，可能退避至尝试次数耗尽。复核关闭时不处理复核与失效请求，仍可编译摘要和补漏。
- **撤销与清除**：撤销或过期会阻止条目参与正常回查，但不是物理擦除；历史记录、引用、任务与副本可能继续保留。除近期条目的有效期外，不承诺自动清理。需要完整清除时先停用插件、关闭使用该目录的宿主，核对专用目录后删除其数据，并分别处理宿主历史、备份及服务商留存。不要把运行数据、私人导入文件或会话白名单提交到仓库。

## 许可

[MIT](LICENSE)
