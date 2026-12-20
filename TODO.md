# TODO

Future work tracked here. Items are recorded as discovered; revisit and resolve
or remove them once a decision lands.

## Unreleased

Merge of `feat/chat-agent-official-chat` into `main` removed both `chat-subagent` (1.13.0)
and `iflow-cre-agent`. The current bundle therefore publishes five presets — `chat-agent`,
`codex-coding-agent`, `iflow-coding-agent`, `pair-coding-agent`, `qwencode-coding-agent` —
with six patch layers and eight `check-*.mjs` gates. Historical entries below retain their
original counts and references; do not use them as the current bundle inventory.

## 2026-12-20：对齐 DSH 0.3.0-rc.4（1.14.1）

> 本节按证据类别标注：`[实跑]` 是本轮执行的检查、解析与门禁；`[源码]` 是只读 rc.4 快照
> 源码与升级指南的判断；`[未验证]` 需要真实 `0.3.0-rc.4` 宿主运行才能确认。
> 本机 Node 26.15.0、pnpm 11.28.5；本轮没有修改或重启宿主。

- [x] **版本与 peer 声明 `[实跑]`。** 包版本 `1.14.0` → `1.14.1`；两个 DSH peer
  `@deepseek-ai/dsh-agent-preset-registry` 与 `@deepseek-ai/dsh-llm` 从精确 `0.3.0-rc.2`
  改为 `^0.3.0-rc.2`；`engines.dsh` 保持 `^0.3.0-rc.2`；vendor peer 不动。无
  `dependencies` / `devDependencies`，也无构建产物。
- [x] **`chat-agent` 补齐 rc.4 两行 `[实跑]` + `[源码]`。** `presets/chat-agent.patch.yml`
  在 `model-persona` 之后加 `optional-working-directory-context`（
  `@deepseek-ai/dsh-working-directory-context`，`required: false`），在 `latest-reminder`
  之后、`tool-web` 之前加根 `tool-registry-native`（`@deepseek-ai/dsh-tool-registry-native`，
  `allow: [web_search, web_fetch]`）；保留 `model-persona`，不挂旧 `no-tools`。共六项，
  工具面只留可用的网页工具并排除全局注册的 CUA 等工具；这两行在 rc.4 及以上生效。
- [x] **检查脚本同步 `[实跑]`。** `check-dsh-022-contract.mjs` 的 peer 断言改为
  `^0.3.0-rc.2` 并更新范围说明；`check-model-persona.mjs` 新增两个新行的断言
  （`required: false`、`allow: [web_search, web_fetch]`）。
- [x] **文档同步 `[实跑]`。** 双 README 更新 `chat-agent` 的六项能力、peer 范围、rc.4
  对齐和运行期边界；`CONTEXT.md` 更新 Chat preset 与 Working directory context；
  `package.json` 更新 description；`CHANGELOG.md` 新增 1.14.1 条目，历史条目不改写。
- [x] **验证 `[实跑]`。** 8 个 `check-*.mjs` 全部通过（`check-codex-preset-isolation.mjs`
  用 `DSH_CHECKOUT=/home/hive/projects/dsh-plugin_dev/deepseek-harness`；rc.2 快照自带
  构建在 `ctx.systemPrompt.context` 处缺 `systemPrompt` 服务，先于本插件代码失败）；
  6 个 patch 用 `yaml@2.9.1` 解析 0 错误。兼容门用真实
  `@deepseek-ai/dsh-app-boot@0.3.0-rc.4`（装在 worktree 的 `.scratch/gate`，未装进宿主）
  的 `evaluatePluginCompatibility` 在运行时 `0.3.0-rc.4` 实算：本清单 PASS，3 个对照组
  （精确旧 engine、无 engine 的精确旧 peer、精确目标 engine 在旧运行时）全部被拒。
  另用已安装 rc.2 app-boot（其 `plugin-compatibility.ts` 与 rc.4 源码逐字节相同）
  跑 `verify-all.mjs` 也 PASS。`pnpm-lock.yaml` 未跟踪、未改动。
- [ ] **运行期验证（待 `0.3.0-rc.4` 宿主）`[未验证]`。** 冷启动后确认 5 个 preset 仍在
  选择器；`chat-agent` 首轮只出现可用的 `web_search` / `web_fetch`，无常规
  `Current working directory` 提示、无 CUA 工具；调用名单外工具返回 `UNKNOWN_TOOL`；
  编码 preset 在 macOS/Windows 上多出 CUA 工具与 `computer-use` skill 属预期。
  本轮没有启动或重启宿主。

## 2026-12-15：DSH 官方包改由宿主提供（1.14.0）

> 本机 Node 为 24.18.0，低于 DSH 0.3.0 要求的 `^24.22.3 || >=26.13.1`；本轮没有启动
> 真实 DSH 宿主。

- [x] **移除随插件安装的 24 个 DSH 官方包。** 删除 `package.json` 的 `dependencies`；这些包改由 DSH
  宿主提供。保留 4 个 peer 不变（`@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、
  `@deepseek-ai/dsh-agent-preset-registry`、`@deepseek-ai/dsh-llm`）。
- [x] **契约检查。** `check-dsh-022-contract.mjs` 规则 10 要求 `dependencies` 中不得出现
  `@deepseek-ai/dsh-*`；dsh peer 仍精确钉 `0.3.0-rc.2`，7 个 check 全部通过。
- [x] **文档。** 双 README 的依赖说明改为“不随包安装 DSH 官方包，从宿主安装目录解析”；
  历史 `CHANGELOG.md` 与旧 TODO 记录不改写。
- [ ] **真实宿主验证（待做）。** 在 `0.3.0-rc.2` 的 profile 里重新安装 GitHub 分支并重启，确认：
  启动日志不再出现同名 DSH 包的两条解析路径 warning；preset 选择器仍是 5 个；
  5 个 preset 引用的官方插件行都能正常打开。

## 2026-12-15：删除 `chat-subagent` preset（1.13.0）

> 本节按证据类别标注：`[实跑]` 是本轮执行的删除、check 与 patch 解析；`[未验证]` 需要真实
> `0.3.0-rc.2` 宿主运行才能确认。本机 Node 为 24.18.0，低于目标 DSH 的
> `^24.22.3 || >=26.13.1` 下限；本轮没有启动 DSH 宿主。

- [x] **删除 preset 与专属资产 `[实跑]`。** 删除 `presets/chat-subagent.patch.yml`、`presets/chat-subagent/`
  （`delegator.mjs` + `delegation-note.md`）和专属的 `check-delegator.mjs`；`package.json` 的
  `dsh.bundle.patch` 去掉该声明。需要派活的用户改用 5 个编程 preset。
- [x] **保留并收缩共享代码 `[实跑]`。** `presets/shared/subagent-route-log.mjs` 仍被 5 个编程 preset 使用，
  `check-subagent-route-log.mjs` 只保留共享 route-log 的断言；`check-subagent-model-selection.mjs` 只校验
  5 个编程 preset 的模型选择开关，仍断言 `chat-agent` 不带派活行。`check-dsh-022-contract.mjs` 的
  `tool-fs` 行数说明从 6 行改为 5 行，preset 数量说明从 7 个改为 6 个。
- [x] **文档清理 `[实跑]`。** 两份 README 删除 `chat-subagent` 小节，声明/工具层/检查数字从 8 改为 7、
  preset 数量从 7 改为 6；`CONTEXT.md` 删除 **Catalog mask** / **Delegator preset** /
  **Delegation contract** / **Delegation guard** / **Subagent tool list** / **Delegated child** 词条并收缩
  **Subagent model selection**；`presets/shared/model-personas.md` 与相关模块注释只说 `chat-agent`。
  `TODO.md` 删除已失效的 `chat-subagent` 后续规划；历史 `CHANGELOG.md` 与旧 TODO 记录不改写。
- [x] **依赖与检查 `[实跑]`。** 依赖审计确认 24 个 `dependencies` 仍全部被剩余 preset/插件引用，无依赖删除；
  7 个 `check-*.mjs` 全部通过；`chat-agent.patch.yml` 仍解析为四行 plugin 列表
  `model-persona` / `latest-reminder` / `tool-web` / `compaction`。
- [ ] **运行期验证（待宿主升级到 `0.3.0-rc.2`）`[未验证]`。** 冷启动后 preset 选择器只剩 5 个 preset，
  不再出现 `chat-subagent` / `iflow-cre-agent` 或它们的 disabled/missing row；4 个编程 preset 的 `subagent` /
  `list_subagent_models` 与 route-log 行仍正常；`chat-agent` 仍只有 web 工具。当前 Node 24.18.0 不满足
  DSH 0.3.0 运行时下限，需换 Node 后验证。

## 2026-12-15：`chat-agent` 对齐官方聊天模式（1.12.0）

> 本节按证据类别标注：`[实跑]` 是本轮执行的安装、check 与 patch 解析；`[源码]` 是只读目标标签
> `dsh-v0.3.0-rc.2` 的源码判断；`[未验证]` 需要真实 `0.3.0-rc.2` 宿主运行才能确认。
> 本机 Node 为 24.18.0，低于目标 DSH 的 `^24.22.3 || >=26.13.1` 下限；本轮没有启动 DSH 宿主。

- [x] **能力集对齐 `[源码]` + `[实跑]`。** `presets/chat-agent.patch.yml` 去掉 `no-tools` 行，挂上官方
  `chat` preset 的 `latest-reminder`、`tool-web`（`fetch: true`、`searchTimeoutMs: 60000`）与既有的
  `compaction-basic` / `command-compact` 组；唯一结构差异是 `model-persona.mjs` 取代
  `@deepseek-ai/dsh-persona`，仍用 `complete: true` + `suppressRuntimeContext()` 让所选文案成为全部系统提示词。
  用本地 `yaml@2.9.1` 解析出四行 plugin 列表 `model-persona` / `latest-reminder` /
  `tool-web` / `compaction`。
- [x] **DeepSeek 人设对齐 `[源码]` + `[实跑]`。** 目标标签
  `packages/bundle/web-app/presets/chat.patch.yml` 的官方 persona 文本是
  `该助手为DeepSeek，由深度求索公司创造。`。`presets/shared/model-personas.json` 把旧的
  `deepseek-r1` / `deepseek-reasoner` 行替换为 `deepseek` 前缀行，文案逐字等于该官方文本；
  `check-model-persona.mjs` 断言 `deepseek-v4.1-flash`、带 provider 前缀的 id、`deepseek-r1`、
  `deepseek-r1-0528`、`deepseek-reasoner` 全部解析到同一文案，并断言未知模型仍落 `default`。
- [x] **`no-tools` 退出默认组合 `[实跑]`。** `presets/chat-agent/no-tools.mjs` 与 `check-no-tools.mjs` 保留在
  仓库和 `./presets/*` 导出里（供显式 opt-in 的 profile 使用），但 `chat-agent.patch.yml` 不再引用它；
  `check-model-persona.mjs` 断言 patch 中不存在 `- id: no-tools`。旧的 zero-tool guard 因此不会拒绝
  `web_search` / `web_fetch`。
- [x] **新依赖与安装 `[实跑]`。** `package.json` 的 `dependencies` 从 23 个增加到 24 个，新增
  `@deepseek-ai/dsh-latest-reminder: 0.3.0-rc.2`；`engines.dsh` 与两个 dsh peer 范围不变。
  `pnpm install --store-dir=.pnpm-cache/v11 --config.minimumReleaseAge=0` 退出码 0，
  `pnpm install --frozen-lockfile --store-dir=.pnpm-cache/v11 --config.minimumReleaseAge=0` 报 lockfile
  已是最新；lockfile 在 `.gitignore` 中，不入 diff。
- [x] **检查 `[实跑]`。** 8 个 `check-*.mjs` 全部通过；版本号 `1.11.0` → `1.12.0`，README/README.zh/CONTEXT
  与 model-personas.md 同步到「官方聊天模式 + 按模型提示词」语义。
- [ ] **运行期验证（待宿主升级到 `0.3.0-rc.2`）`[未验证]`。** 冷启动后确认 `chat-agent` 工具目录含
  `web_search` / `web_fetch`（受 `ctx.web` provider ready 状态控制，不保证始终可见），每次用户输入后带日期/平台/
  语言的 `latest-reminder` 出现，DeepSeek 模型请求的系统提示词逐字等于官方 persona 文本，`/compact` 与自动压缩
  仍可用，且没有 `no-tools` 导致 web 调用被拒。当前 Node 24.18.0 不满足 DSH 0.3.0 运行时下限，需换 Node 后验证。

## 2026-12-15：升级到 DSH 0.3.0-rc.2（1.11.0）

> 本节按证据类别标注：`[实跑]` 是本轮真实执行的安装、lockfile、check、patch 解析和兼容门实算；
> `[源码]` 是只读目标标签 `dsh-v0.3.0-rc.2` 的源码判断；`[未验证]` 需要真实 `0.3.0-rc.2` 宿主运行才能确认。
> 本机 Node 为 24.18.0，低于目标 DSH 的 `^24.22.3 || >=26.13.1` 下限；本轮没有启动 DSH 宿主。

- [x] **版本声明 `[实跑]`。** 23 个 `dependencies` 与 2 个 dsh `peerDependencies` 从精确 `0.2.2-rc.3` 抬到精确
  `0.3.0-rc.2`；`engines.dsh` 从 `^0.2.2-rc.1` 抬到 `^0.3.0-rc.2`；包版本 `1.10.0` → `1.11.0`。
  vendor peer `@deepseek-ai/cordis ^4.0.5` / `cordis-plugin-loader ^1.0.6` 不变（目标 vendor 是 4.2.0 / 1.2.0，仍在范围内）。
- [x] **bundle 依赖形态决策：继续用 `dependencies` 精确钉。** 没有改成 `peerDependencies` + `devDependencies`：
  本仓库自 1.8.3 起把 23 个条目当作 bundle 随包发到 profile 的副本，精确钉防止 profile 副本遮蔽宿主（见 1.10.0 条目）；
  本次只换版本号，不改变装载形态。
- [x] **`chat-subagent` 路由保险改读实时服务 `[源码]` + `[实跑]`。** 对照目标标签
  `packages/subagent/tool-subagent/src/model-selection-settings.ts`（`subagentModelSelection` 服务，`allowedRoutes()`
  每次调用采样实时设置，禁用时返回 `undefined`，启用但空/畸形时抛错）与
  `packages/subagent/tool-subagent/README.md`（0.3.0 的 Session 不再记录授权，旧的
  `subagent/model-selection-policy` 事件被忽略）。`presets/chat-subagent/delegator.mjs` 删除 `ROUTE_POLICY_KEY` 与
  `sessionProjections.stateOf` 读取，改为 `ctx.get('subagentModelSelection')?.allowedRoutes()`；服务缺失、设置关闭、
  名单为空、读取抛错时 fail-open，非空名单仍要求 depth-0 的 `subagent` 调用点名 `provider` + `model`。
  `check-delegator.mjs` 夹具从 `sessionProjections` 改为 `subagentModelSelection`，覆盖缺失服务、`null`、`[]`、
  `undefined` 与抛错。[实跑] `node check-delegator.mjs` 通过。
- [x] **`apply_patch` 决策：6 个 preset 的 `tool-fs` 行加 `config: { applyPatch: false }` `[实跑]`。**
  目标标签 `packages/fs/tool-fs/src/index.ts` 的 `resolveConfig` 默认 `applyPatch = edit`；不加开关会在
  `codex-coding-agent` / `iflow-coding-agent` / `iflow-cre-agent` / `pair-coding-agent` / `qwencode-coding-agent` /
  `chat-subagent` 多出一个模型可见工具。本版保持原工具表与提示词不变；`check-dsh-022-contract.mjs` 规则 9 钉住这一行。
- [x] **PTC 默认模式决策：不覆盖宿主默认。** `workflow-ptc` 没有 `executionMode` 键；该键属于 base 组合的
  `ptc-runtime-node` 行（`packages/bundle/base/cordis.patch.yml:428`、`packages/ptc-runtime/ptc-runtime-node/src/config.ts`），
  本 bundle 不拥有该行，因此没有在各 preset 里硬写 `executionMode: per-call`。0.2.2-rc.5 起默认的
  `persistent-in-memory` + scoped REPL 与显式 `inspect()` 是宿主的模型可见行为变化；本仓库的 preset 提示词与 guard
  不读取 PTC 完成值，`[未验证]` 待在 `0.3.0-rc.2` 宿主上跑一遍 workflow / ralph 冒烟。
- [x] **§3 废弃/改名 API 核对 `[实跑]`。** 对 `presets/`、`index.mjs` 与根 check 脚本做词表 grep：
  `subagentModelSelectionPolicy`、`subagentModelSelectionProjectionDefinition`、`SubagentModelSelectionSettings`、
  `ROUTE_POLICY_KEY`、`tool-executor-native`、`tool-executor-ptc`、`setExecutor`、`createRunCodeTool`、
  `modelSelectionSettings`（live 配置）、`client-ui-primitives` / `client-ui-slots`（本仓库无 client 代码面）
  在可发布的 live 配置与代码里 0 命中；仅 2 处注释提到旧词（`presets/chat-subagent.patch.yml` 的旧键沿革、
  `presets/chat-subagent/delegator.mjs` 明确写「旧投影不读取），不计为命中。
- [x] **安装与 lockfile `[实跑]`。** 在 worktree 里用
  `pnpm install --store-dir=.pnpm-cache/v11 --config.minimumReleaseAge=0` 退出码 0；23 个 `dependencies` 与 2 个 dsh peer
  全部解析到 `0.3.0-rc.2`，重生成的 lockfile 里 870 行提到 `0.3.0-rc.2`、0 行提到 `0.2.2-rc.3`。
  `pnpm-lock.yaml` 与 `pnpm-workspace.yaml` 在 `.gitignore` 里、从未入库（`git ls-files` 两者均为空），只做本地验证、不入 diff。
- [x] **兼容门实算 `[实跑]`。** 用目标标签的 `@deepseek-ai/dsh-app-boot@0.3.0-rc.2`（装在 worktree 的 `.scratch/gate`，
  未装进宿主）借真实 `evaluatePluginCompatibility`，运行时 `0.3.0-rc.2`：本清单 PASS；3 个对照组全部被拒——
  ① `engines.dsh` 精确 `0.2.2-rc.3` ② 无 engines、peer 精确 `0.2.2-rc.3` ③ `engines.dsh` 精确 `0.3.0-rc.2` 在
  `0.2.2-rc.3` 运行时。输出 `compat-gate: ok`。
- [x] **检查与 patch 解析 `[实跑]`。** 8 个 `check-*.mjs` 全部通过；8 个 patch 用宿主自带 `yaml` 解析（`!!js` 作为自定义 tag）
  0 error；`verify-all.mjs` 输出 `verify-all: ok`。
- [x] **文档证据台账。** 本节的 `[实跑]`/`[源码]`/`[未验证]` 与 CHANGELOG 1.11.0 对齐；README / README.zh / CONTEXT
  记录新的 `^0.3.0-rc.2` 下限、实时 `subagentModelSelection` 读取与工作目录上下文换包；没有把「依赖解析成功 / 用目标 rc
  字符串算过门禁」写成「已在目标 rc 运行通过」。
- [ ] **运行期验证（待宿主升级到 `0.3.0-rc.2`）`[未验证]`。** 冷启动后确认 5 个 preset 出现在选择器且无
  `disabling profile plugin row …`；4 个 preset 的
  `tool-fs` 行不出现 `apply_patch`；设置页修改子模型授权名单后，下一次 depth-0 派活立即按新名单校验（旧 Session 也一样）；
  工作目录上下文行 `Current working directory:` 仍在模型请求里；system prompt 的空 shadow 章节和 `complete: true`
  仍按新语义生效；PTC 的 scoped REPL / 显式 `inspect()` 行为在 workflow 与 ralph 上实测一次。
- [ ] **宿主升级前提（部署顺序）。** 在 dsh 会话外执行 `npm install -g @deepseek-ai/dsh@0.3.0-rc.2`（Node 需
  `^24.22.3 || >=26.13.1`）并重启 profile；所有 0.2.x 宿主会被 `^0.3.0-rc.2` 兼容门整包跳过。0.3.0 把 SQLite 存储拆成
  `session-persistence-sqlite` / `session-query-sqlite`，切换前备份会话库。
- **教训（本仓库没有 `LESSONS.md`，记在这里）：** pnpm 11 默认 `minimumReleaseAge` 会隔离刚发布的 rc，安装要带
  `--config.minimumReleaseAge=0` 并显式给可写 store；兼容门可以直接把目标版本的 `app-boot` 装到 `.scratch` 再借真实
  `evaluatePluginCompatibility`，不必借已安装宿主的旧副本。

## 2026-11-14：升级到 DSH 0.2.2-rc.3（1.10.0）

> 本节分两类：**实跑项**（安装/lockfile、兼容门实算、8 个 check、8 个 patch 解析）是本轮真实执行的结果；
> **源码核对项**（skill 目录、Team 工具面、own-layer 结论更正等）来自 `deepseek-harness-dsh-v0.2.2-rc.3`
> 源码快照的静态阅读，不是运行结果——快照也不是完整 git 历史。本轮宿主尚未切到 `0.2.2-rc.3`，
> 运行期验证（冷启动、picker、工具表、Team 开关、skill 加载）待宿主升级后另案执行。

- [x] **版本声明。** 23 个 `dependencies` + 2 个 dsh `peerDependencies` 从精确 `0.2.2-rc.1` 抬到精确
  `0.2.2-rc.3`；`engines.dsh` 仍为 `^0.2.2-rc.1`（下限不变，admit rc.1–rc.3 全线；低于下限的 0.2.1-rc 宿主由兼容门整包跳过）；
  vendor peer `@deepseek-ai/cordis ^4.0.5` / `cordis-plugin-loader ^1.0.6` 不变（两树 vendor 都是 4.1.0 / 1.1.0）。
- [x] **安装与 lockfile。** 本地 `pnpm install --store-dir=.pnpm-cache/v11 --config.minimumReleaseAge=0` 退出码 0；
  23 个 `dependencies` 与 2 个 dsh peer 全部解析到 `0.2.2-rc.3`，重生成的 lockfile 里 814 行提到 `0.2.2-rc.3`、
  0 行提到 `0.2.2-rc.1`。`pnpm-lock.yaml` 与 `pnpm-workspace.yaml` 在 `.gitignore` 里、从未入库（仓库惯例：bundle
  不提交 lockfile，`git ls-files` 两者均为空）。
- [x] **skill 目录。** 官方 `@deepseek-ai/dsh-agent-preset` 的 `skills/` 只剩 `dsh-doc`，旧四个
  （`cordis-plugin-development` / `editing-cordis-compositions` / `cordis-composition-reference` /
  `agent-experience`）已合并删除。`presets/iflow-cre-agent.patch.yml` 的 prompt 从加载 `editing-cordis-compositions`
  改为加载 `dsh-doc`，其上方注释同步；`customSkillDirs` 机制不变。
- [x] **Team / 子代理工具面文案与夹具。** `spawn_teammate` 已删除，Team 成员改用 `subagent` / `subagent_fork`
  创建（可带可选 `name`，回执 `started subagent <name>`）；Team 任务工具只剩 `team_task_create/get/list/update`，
  由 rc.3 `dsh-base` 挂载 `agent-team` + `tool-agent-team`，且以插件 scope 条件注册（`when → agentTeams.isEnabled(agent)`）。
  Team 模式是 Session 状态、默认关闭、由根会话的模型与推理等级菜单里的「启用智能体团队协作」开关开启
  （`remote.agentTeams.setEnabled`），`/team` 命令已删除。control 工具面：`send_message` /
  `interrupt_agent` 的参数 `agent_id` → `agent`（名称或 Session id），`list_agents` 行格式改为
  `<name> [status] — description`，`wait_agent` 只等收件箱（`noProgress` 删除），Team 任务结果用 `owner`（名称）
  取代 `ownerId`。仓库内注释与 `check-delegator.mjs` 夹具按 rc.3 重校（九名 → 4 个 `team_task_*` + 4 个
  subagent-control 名，`spawn_teammate` 从夹具删除，断言不变）。
- [x] **own-layer 结论更正。** 旧文档说「挂 agent-team bundle 的 profile 仍会列出 nine Team tools、restriction
  遮不住、只能靠 guard 拒绝」。rc.3 不再成立：4 个 `team_task_*` 是继承来的条件注册，`chat-agent` 的 preset 层
  `restrict({ allow: [] })` 与 `chat-subagent` 的 depth-0 allow-list mask 都能把它们藏掉，两个顶层目录都不再列出
  Team 工具。guard 保留为「第三方/宿主插件把工具注册进 agent own layer」的兜底（对未注册名字惰性），且仍是唯一
  强制面。5 个编程 preset 没有 mask，Team 模式开启时会列出这 4 个 `team_task_*`（默认不开启就不出现）。
- [x] **官方 interrupt 默认值决策。** 官方 `dsh-base` 与 Web `standard` / `cordis` / `ptc` 给 `tool-subagent-control`
  行加了 `config: { interrupt: false }`；本仓复刻：5 个编程 preset 的 control 行补 `interrupt: false`，模型不再获得
  `interrupt_agent`，中断服务 API 仍可用。`chat-subagent` / `chat-agent` 的 guard/mask 机制不变。另：Web 组合把
  宿主平面的 `tool-subagent-control` 置 `disabled: true`（`web-app/cordis.patch.yml:589-590`），两个 chat preset
  自不挂该行，所以它们在 Web 部署下没有 control 工具；只有 5 个编程 preset 自挂。
- [x] **检查夹具重校。** `check-dsh-022-contract.mjs` 的版本断言改 rc.3（`engines.dsh` 仍钉 `^0.2.2-rc.1` 且不得是精确钉）；
  `check-delegator.mjs` 的 Team 工具夹具按 rc.3 重校，未新增或放宽断言。
- [x] **检查实跑。** 8 个 `check-*.mjs` 全部实跑全绿（独立重跑一致）。
- [x] **兼容门实算。** 用真实 `evaluatePluginCompatibility`（宿主 rc.1 的 app-boot，其 `plugin-compatibility.ts`
  与 rc.3 源码逐字节相同）、运行时 `0.2.2-rc.3`：本清单 PASS；3 个对照组全部被拒——① `engines.dsh` 精确钉
  `0.2.2-rc.1` ② 无 engines + peer 精确 `0.2.2-rc.1` ③ `engines.dsh` 精确钉 `0.2.2-rc.3` 在 rc.2 运行时。
  另：本 manifest 在 rc.1 运行时也 PASS（`^0.2.2-rc.1` 下限按设计 admit rc.1–rc.3）。
- [x] **patch 解析。** 8 个 patch 文件用宿主自带 `yaml` 解析（`!!js` 作为自定义 tag）全部通过，0 error。
- [ ] **运行期验证（待宿主升级到 0.2.2-rc.3）。** 冷启动后确认 7 个 preset 全部出现、无
  `disabling profile plugin row …`；`chat-subagent` 顶层目录恰为 `subagent` + `list_subagent_models` 且不列 Team 工具；
  5 个编程 preset 的工具表含 `subagent` / `subagent_fork` / `list_agents`，Team 模式关闭时不出现 `team_task_*`；
  `iflow-cre-agent` 能加载 `dsh-doc` skill；`list_agents` 行格式为 `<name> [status] — description`。
- [ ] **部署顺序（待宿主升级）。** 先在 dsh 会话外升级宿主（`npm install -g @deepseek-ai/dsh@0.2.2-rc.3`）并重启
  profile。兼容门只跳过**低于** `^0.2.2-rc.1` 下限的宿主（所有 0.2.1-rc 线）；rc.1 / rc.2 能过门但不在本版验证范围，
  不要把它们当作受支持的目标。升级本身有持久化代价：rc.3 写 v3 `subagent/catalog` 载荷，旧宿主拒绝打开这些 Session；
  rc.3 还会按 `RETIRED_BUNDLES` 自动移除 `@deepseek-ai/dsh-experimental-agent-team-profile`——升级前备份或另开分支保留会话。

## 2026-11-05：升级到 DSH 0.2.2-rc.1（1.9.0）

> 本节是静态核对结果。本机宿主（`dsh --version`）仍是 `0.2.1-rc.5`，运行期验证待宿主升级后另案执行；
> 所有结论以 `deepseek-harness-dsh-v0.2.2-rc.1` 源码快照为准，快照不是 git 仓库。

- [x] **版本声明。** 23 个 `dependencies` + 2 个 `peerDependencies` 精确钉 `0.2.2-rc.1`；`engines.dsh` 从
  `^0.2.1-rc.1` 抬到 `^0.2.2-rc.1`（两个新键在 0.2.1 线上不存在，旧宿主应被兼容门整包跳过而不是挂出 7 个坏 preset）；
  `@deepseek-ai/cordis` / `cordis-plugin-loader` 的 peer 从 `~4.0.5` / `~1.0.6` 放宽到 `^4.0.5` / `^1.0.6`，
  因为 0.2.2 vendor 是 cordis 4.1.0 + loader 1.1.0。
- [x] **`list-agents` 子入口。** 5 个编程 preset 各删掉一行 `- id: tool-subagent-list-agents` +
  `name: '@deepseek-ai/dsh-tool-subagent-control/list-agents'`。0.2.2 的 `tool-subagent-control` 已无该导出，
  主入口同时注册 `send_message` / `interrupt_agent` / `list_agents`，所以删行等价、不丢工具；preset 提示词里
  `list_agents` 的引用仍然成立。
- [x] **配置键改名。** 6 处 `modelSelectionSettings: true` → `modelSelection: true` + `modelDiscovery: true`。
  `modelDiscovery` 是保留旧行为（注册只读 `list_subagent_models`）的开关；同一 tool scope 只允许一个 owner。
- [x] **`chat-subagent` 的 depth-0 目录 mask。** `restrict({ allow: [] })` → `restrict({ allow: ['subagent',
  'list_subagent_models'] })`。依据：0.2.2-rc.1 删除了 `@deepseek-ai/dsh-tool-subagent` 的 per-Agent 安装
  （`scopedInstalls` 整体消失），派活工具与 lister 改为注册在 preset 的 standing 层、被每个 Agent **继承**；
  `tools.restrict()` 的 allow/deny 只对继承名生效，空 allow-list 会把两个派活名字一起藏掉。
  这条是本轮指南没写、但代码 diff 必须改的一项。
- [x] **Host 设置行不再是挂载依赖。** 旧版 `modelSelectionSettings: true` 在缺
  `@deepseek-ai/dsh-tool-subagent/model-selection-settings` 时让整块 preset 挂载失败（旧源码有硬抛错）；0.2.2 不再抛错，
  缺行时显式路由被限制在父会话路由、lister 回落到父路由。README / preset 头注释已按新语义改写。
- [x] **§3 废弃 API grep。** `tool-subagent-control/list-agents`、`modelSelectionSettings`（live 配置）、
  `maxParallelSubCalls`、`CodeRunFailedError`、`jsonSchemaToTs`、`assembly.tools`、`MenuTarget`/`ctx.menus`、
  `dsh-invariants`、`dsh-deepseek-model-label-1017`：本仓库是纯声明式 preset bundle（无 host/client 代码面），
  live 配置 0 命中；唯一命中是检查脚本与文档里对旧键的说明性引用。
- [x] **门禁与检查。** 8 个 `check-*.mjs` 全绿（`check-dsh-021-contract.mjs` 改名并升级为
  `check-dsh-022-contract.mjs`）；8 个 patch 用宿主自带的 `yaml` 解析通过；用宿主 rc.5 的
  `evaluatePluginCompatibility` 以运行时 `0.2.2-rc.1` 实算：本清单 PASS，对照组（peer 精确 `0.2.1-rc.5`）被拒。
- [ ] **后续（非本轮阻塞）：`sessionProjections.stateOf(session, key)` 在 0.2.2 已弃用。**
  注册表仍提供它、但每个 key 会打一次弃用警告；本仓库有两处使用——`presets/shared/model-persona.mjs`
  读会话模型选择状态、`presets/chat-subagent/delegator.mjs` 读授权路由策略。0.2.2 的新投影 API
  （`register()` 返回 handle + `snapshot(session, keys)`）是迁移目标；本轮行为不变，另开一轮改。
- [ ] **运行期验证（待宿主升级）。** 冷启动后确认 7 个 preset 全部出现、无 `disabling profile plugin row …`；
  `chat-subagent` 顶层目录恰为 `subagent` + `list_subagent_models`；5 个编程 preset 的工具表含
  `subagent` / `subagent_fork` / `list_agents` / `list_subagent_models`；各 preset 的提示词与自定义 `.mjs` 行正常挂载。
- [ ] **旧缺陷记录复测后关闭。** 下面「已知的上游告警」「子 agent 模型选择」两节的 1.7.3–1.7.6 竞态与两行告警，
  按 0.2.2 源码（无 per-Agent 安装、无 `scopedInstalls`、`list_subagent_models` 每个 scope 只注册一次）判断不会重现；
  宿主升级后复测一次即可删除那些历史条目。

## 已知的上游告警（不是本插件缺陷）

> **2026-11-05 更新（1.9.0，目标 0.2.2-rc.1）：** 0.2.2-rc.1 删除了 `@deepseek-ai/dsh-tool-subagent` 的
> per-Agent 安装路径（旧树 `src/index.ts:454-481` 的 `scopedInstalls` / `installScoped` 在快照中已不存在），
> 下面两行告警所依赖的注册路径与「切换丢工具」竞态按源码判断都不会再出现。保留本节作历史记录，
> 宿主升级后复测确认即可删除。

> **2026-10-19（1.8.0，目标 DSH 0.2.1-rc.2）：本节所有实测都发生在 0.2.0-rc.2 上，结论需在新宿主上复测后才可作废。**
> 0.2.1 改动了与本节直接相关的两处代码：`@deepseek-ai/dsh-tool-subagent` 的 per-Agent 安装路径
> （`scopedInstalls` / `installScoped` / `removeScoped` **仍在**，`tool-subagent/src/index.ts:454-486`；新增
> `installing` 重入保护，但失败安装仍会被 `scopedInstalls.set()` 记住、`removeScoped` 里也仍是
> `void fiber.dispose().catch(...)`，见 `:483`），以及派活的生命周期（改为受管激活）；另外 `apply()`
> 新增拒绝 `persona`/`toolFilter`，所以子 persona 移到了 preset 层。下面记录的 `fiber.dispose().catch(...)`
> 告警、`scopedInstalls` 缓存失败安装、以及「切换 preset 丢工具」的绕法都以当前实现为据——**绕法本身保留**
> （行位置由 `check-subagent-model-selection.mjs` 钉死），但需在 0.2.1 上重测；上游修好后可把该行还原为顶层行。

开了模型选择开关（5 个编程 preset + `chat-subagent`）之后，子 agent 被销毁时终端会出现下面两行。
2026-10-17 在 dev_web 上核实：**没有功能影响**，不要把它们当成本插件的 bug。

- `agent-registry agent "<child>": agent/disposed listener threw: TypeError: Cannot read
  properties of undefined (reading 'catch')`
  —— `@deepseek-ai/dsh-tool-subagent` 的 per-Agent 安装路径把 `fiber.dispose().catch(...)`
  链在一起（装好的 `lib/index.js:644`，源码 `src/index.ts:689-691`），而 cordis 的 `dispose()`
  在某些状态下返回 `undefined`（cordis 自己处处写成 `Promise.resolve(this.dispose()).catch(...)`，
  见 `vendor/cordis/src/fiber.ts:306`）。抛错发生在 `scopedInstalls.delete()` **之后**，而注册都落在
  agent 自己的 ctx 上、随它一起销毁，所以没有残留。一个子 agent 可能连打一到两遍（该行有不止一处注册）。
  上报上游时的最小修法：外面套一层 `Promise.resolve(...)`。
- `session-projection-cache … "turn/end write for "<child>" failed (cache stays stale):
  SessionHandleClosedError: session "<child>": flush on a closed handle"`
  —— 短命子会话的句柄先关、节流检查点后写，是该插件自述的 fail-soft 竞态（晚到的 flush 就走这条警告，
  见 `packages/session/session-projection-cache/src/index.ts:345-375`）。实测该子会话的投影缓存文件
  （`~/.dsh/storages/session_projcache/sessions/<child>.json`）仍然完整：title、turnOutline、
  sessionStats、modelSelection 都在，只丢了一次中间写。

## `codex-coding-agent` preset

- **Plan-mode prompt location is still wrong and needs adjustment.**
  - Current state: `presets/codex-coding-agent/codex-collab-mode.mjs`
    always emits the default-mode body via the `<collaboration_mode>` block,
    because `ctx.planMode` is unreachable from outside the `planning`
    group's isolate realm (see CHANGELOG 1.4.1 "planMode isolate-realm
    conflict"). The plan-mode body lives in `ref/codex-plan-mode.md` but is
    not currently served through this plugin.
  - Today, plan-mode content reaches the model only via `dsh-plan-mode`'s
    system-prompt section (under the `planning` group), which is a
    structural deviation from upstream Codex where `<collaboration_mode>`
    is a developer-role world-state block that swaps its full body per
    step via `WorldStateSection::render_diff`.
  - Open decision: implement the v1.4.4 plan proposed in
    `daily/2026-09-16/codex-permissions-plugin-architecture.md` —
    read plan state via
    `ctx.sessionProjections.stateOf(agent.session, 'plan')` from the
    host-level service (sidesteps isolate-realm), and swap the
    `<collaboration_mode>` body per admitted step (default ↔ plan).
    Diff-driven hash tracking already in place.
  - Side effects to revisit when this lands: DSH `dsh-plan-mode`'s
    `plan:policy` system-prompt section will coexist with the
    `<collaboration_mode>` user-role block in plan mode; the two will
    overlap in content, so confirm no functional conflict and decide
    whether `plan:policy` should be suppressed when plan mode is active.
  - Reference: `daily/2026-09-15/codex-preset-dsh.md` (Compatibility Blocks
    Reconsidered — DSH Has a `context()` API for input[] User-Role),
    `daily/2026-09-16/codex-permissions-plugin-architecture.md`
    (`<collaboration_mode>` Body Fix — Proposed (v1.4.4) section).

- **World-state withdrawal is a separate decision, not part of the ordering work.**
  - Current behaviour is pinned by `check-codex-world-state-order.mjs` layer 3:
    on A→B→A the hash short-circuit re-sends the changed block each time and
    never retracts the old one, so every copy stays in history and the model
    keeps seeing stale fragments between changes.
  - Open decision: implement a `replace` (surface replacement of the previous
    block by `seq`) instead of an append. Needs its own risk assessment —
    surface/compaction semantics, diff-only rendering, behaviour on user-role
    messages — and must not be mixed into the ordering fix.
  - Ordering contract the preset does own (a withdrawal change must not regress
    it): permissions → collaboration_mode → environment → required
    working-directory snapshot, then the user message. AGENTS.md, skill catalog
    and time context are owned by other plugins; see
    `docs/codex-architecture.html` "单步消息顺序与角色".
