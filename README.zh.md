# dsh-more-agent-presets

[English](README.md)

多个可选择的 DeepSeek Harness Agent Presets 集合。

这些 preset 针对 DeepSeek Harness (DSH) 做了适配。

## 使用场景

本插件特别适用于以下场景：

**非 DeepSeek 或老旧模型：**
- 改善未针对 DSH 进行专门适配的模型的性能
- 增强缺乏 DSH 特定适配的旧模型

**个人偏好：**
- 部分用户可能更喜欢交互式、讨论型的编程辅助，而非独立完成任务的方式

**为什么有帮助：**
- DSH 的默认提示针对 DeepSeek 模型进行了优化
- 非 DeepSeek 或老旧模型使用默认提示时可能无法发挥最佳性能
- 这些 preset 提供了适合不同模型的替代交互模式

## 可用 Presets

### Qwen Code 编程模式 (`qwencode-coding-agent`)

注重代码规范与项目约定的专业编程助手，采用迭代式工作流和 CLI 友好的交互风格。

### IFlow 编程模式 (`iflow-coding-agent`)

具备动态环境感知、自动 Git 上下文注入和结构化任务工作流的交互式 CLI 编程助手。特性包括自动检测的平台信息、安全优先的权限处理，以及优化的 CLI 交互风格。

### IFlow 创造模式 (`iflow-cre-agent`)

用于创建自定义 Agent preset 的增强模式。具备标准模式的全部能力，并提供运行时检查、插件实验和 preset 创作指导。

**功能特性：**
- DSH 上下文信息（Web UI URL、源码路径）
- Git 仓库感知
- 自定义提示段落
- `dsh-doc` 技能（Cordis 插件开发与组合编写，DSH 0.2.2-rc.3 起合并为一个技能）

**当前限制：**
⚠️ Cordis Tool (`@deepseek-ai/dsh-tool-cordis`) 因上游问题暂不可用。动态 Cordis 插件创建功能需等待上游修复后可用。

### 协作编程模式 (`pair-coding-agent`)

与用户结对工作的编程助手：每一步先与用户对齐方向，对非平凡的改动先讨论再动手，等待用户确认，而不是独自把任务推到完成。

### Codex 编程模式 (`codex-coding-agent`)

移植开源 Codex CLI 的 agent 提示词：每次工具调用前先说明要做什么、先读代码再动手、自主把任务推进到完成，并沿用 Codex 的规划、验证与最终答复格式规范。工具名已映射到本 harness 的工具（`apply_patch` → `edit`/`write`，`update_plan` → `todo_write`，`request_user_input` → `ask_user_question`），Codex 的计划模式协议通过 `exit_plan_mode` 保留。Codex 的三块 `input[]`——`<permissions instructions>`、`<collaboration_mode>`、`<environment_context>`——通过三个 DSH `agent/pre-step` 插件（`codex-permissions.mjs`、`codex-collab-mode.mjs`、`codex-environment.mjs`）作为 user-role 消息注入到每步准入输入的头部，沙箱/审批策略和 cwd/platform/shell/日期实时从 DSH 运行时解析。与这里其他 preset 不同，它保留的是 Codex 的自主推进姿态，而非先讨论后动手。

### 通用聊天模式 (`chat-agent`)

纯聊天助手：不挂任何工具行，通过 preset 层的 `ctx.tools.restrict({ allow: [] })` 屏蔽**继承得来**的工具，并用 `ctx.tools.guard(...)` 拒绝执行注册在 **agent 自身 scope** 里的工具——因此它不能产生动作：不能读写文件、不能执行命令、不能联网搜索、也不能启动子 agent。两条边界是刻意的，机制与源码指引写在 `presets/chat-agent/no-tools.mjs`：其一，preset 层的 restriction 只覆盖**继承面**（全局层 + 每个祖先 scope），agent 自身 scope 的注册天然豁免。到 DSH 0.2.2-rc.1 为止，这条豁免会让挂了 agent-team 的 profile 把 Team 工具列进**每个** root agent 的工具目录；**DSH 0.2.2-rc.3 起**变了：4 个 `team_task_*`（`spawn_teammate` 与 `/team` 命令均已删除）是 base 组合给出的**继承 + 条件注册**——只有 Session 的 Team 模式开启时才注册，而它默认关闭、由根会话的模型与推理等级菜单里的「启用智能体团队协作」开关开启（`remote.agentTeams.setEnabled`）——所以本 preset 的 mask 同样能把它们藏掉，会话的工具目录里不再出现 Team 工具（这是 rc.3 源码层面的结论；0.3.0-rc.2 宿主上的实际目录检查列在 `TODO.md`）。`ctx.tools.guard(...)` 仍是唯一的强制面，也是「第三方插件把工具注册进 agent own layer」时的兜底；它的名字是惰性的，没注册的名字不产生成本。其二，这个拒绝与「已被过滤的工具」返回的 `unknown tool` 不是同一种。**系统提示词按当前模型自动切换**（Default / Codex GPT-5 · GPT-6 / Qwen / DeepSeek-R1 / Gemini 3.7 · 3.8 文案，表源见 `presets/shared/model-personas.json`），所选文案即该会话的**全部**提示词。自动压缩（上下文压力／溢出触发）与人工 `/compact` 命令保留，因为聊天会话天然很长。当你想要一个聊天对象、而不是一个会动你机器的 agent 时用它。

### 通用聊天模式 · 可派活 (`chat-subagent`)

能力就是**一个能启动工作的工具**的聊天助手：`subagent`——外加模型选择开关注册的只读 `list_subagent_models`，它只报告本会话可以点名的路由。顶层会话的工具**目录里只有这两个派活名字**（部署的 Team 组合可能带来的 4 个 `team_task_*` 是继承的条件注册，会被这条 mask 藏掉，见本节末尾）：一条 depth-0 目录 mask（`ctx.tools.restrict({ allow: ['subagent', 'list_subagent_models'] })`，装在 Agent 自身 scope 上，由 `presets/chat-subagent/delegator.mjs` 安装）把 preset 继承来的行收窄到这两个名字。DSH 0.2.2-rc.1 起派活工具注册在 preset 的 standing 层（per-Agent 安装路径已删除），所以 mask 改为 allow-list，不再依赖旧的「自身层豁免」。藏起来不等于强制：同插件在 preset 的 standing scope 上装**一条 guard**（`ctx.tools.guard(...)`），除下面两个名字之外的所有调用一律拒绝：`subagent` 与 `list_subagent_models`。mask 在 Agent scope 上，所以被派出去的子 agent 不会继承它（子 agent 的 scope 父节点是 preset 的 standing scope）；guard 则按**调用方** agent 的 scope 链取，所以同一条 standing 安装同时覆盖顶层会话和每个子 agent，由 delegation depth 决定放行哪些名字。mask 刻意晚一个 macrotask 安装（`agent/created` 之后、切换之后），离场时同样延后解除：`restrict()` 会发 `tools/change`，`guard()` 不会，而 0.2.1 线的官方派活插件正是在这个事件上安装到活着的 agent 上——从 `agent/created` 同步装 agent-scope restriction 让同一个 scope 装了两次，第二次抛 `tool "list_subagent_models" is already registered in this scope`，它的 `install()` 在 `mount()` 之前中止，会话**一个派活工具都不剩**（1.7.3 实测）。DSH 0.2.2-rc.1 已删除那条 per-Agent 安装路径，按源码判断撞名不会重现（0.3.0-rc.2 宿主上的活切换尚未实测）；mask 仍然不进创建/切换 dispatch，并且要等两个名字注册好之后才安装。因此该会话自己不能产生动作；它派只读子 agent 收集证据，再依据运行时以完成通知送达的报告自行判断并回答，而不是原样转述。（Team 工具见本节末尾：rc.3 下它们是继承的条件注册，这条 mask 同样能把它们藏掉。）DSH 0.2.1 直接删除了那两个背景键，所以**每次**派活都是异步的受管激活：调用立刻返回 `{ kind: 'activation', name }`，子 agent 的终答随后以完成通知送达；它走 `spawn` provider，并用 `maxDepth: 1` 把递归预算写死。

**真正干活的是被派出去的子 agent，它只读。** delegated child 会**加入父会话的同一个 preset**，因此继承同一批行，也继承同一条 guard；约束它的是 guard 的 depth 分支：子 agent 只能调用声明里 `subagentTools` 名单——默认 `read`、`glob`、`grep`、`read_image`、`list_directory`、`todo_write`、`job_list`——其余一律拒绝。名单里没有 `bash`、`write`、`edit`：子 agent 只做调查与汇报，不能跑命令、不能跑测试、不能改文件（可写版本记在 `TODO.md`）。其中两个名字取决于部署——`read_image` 只在挂了附件存储时存在，`list_directory` 来自 profile 里的第三方插件——现在已经不做探测：guard 按声明名单判定，没有任何行注册的名字只是不在目录里。mask 只装在父 Agent 的 scope、绝不装在 preset 层，原因正是这一点：preset 层的 restriction 同样在子 agent 的 scope 链上（它加入的就是同一个 preset），而 restriction 只能收窄，子 agent 解不开。

**系统提示词按当前模型自动切换**：文案来自**两个聊天 preset 共用**的那张表（`presets/shared/model-personas.json`，由 `presets/shared/model-persona.mjs` 读取，`chat-agent` 也把它当作自己的全部提示词），再拼上一段派活说明（`presets/chat-subagent/delegation-note.md`，挂载时逐字读入），两者合起来就是该会话的**全部**提示词。自动压缩（上下文压力／溢出）、人工 `/compact` 命令与工具结果剪枝都保留：子 agent 会 grep 仓库，它的工具结果需要剪枝，尽管顶层会话根本不产生工具结果。

这段说明定义的是**派活契约**：子 agent 只采集证据——观察、路径与行号、原文片段、无法确定的项与相互矛盾的证据，不替用户回答；顶层会话自己做判断，不原样转发用户问题，也不把子 agent 的结论当作自己的答案，证据不足时再派一个更窄的定向探针。两半文本分别住在 `presets/chat-subagent/delegation-note.md`（顶层）与 `presets/chat-subagent.patch.yml` 的 `subagent-persona` 行（子 agent）。guard 与 mask 只能决定"能不能调用"，判断这一步只能由提示词约束。

**要改子 agent 的工具名单**，就在 profile patch 里按 Loader 行 id 覆盖这条声明。`config` 是整体替换，每一行都要重述；这份名单就是 guard 给子 agent 的白名单，所以没有任何行注册的名字只是不在目录里：

```yaml
# ~/.dsh/profiles/<profile>/cordis.patch.yml（节选：其余行必须原样重述）
- id: preset-chat-subagent
  name: '@deepseek-ai/dsh-agent-preset'
  config:
    id: chat-subagent
    order: 16
    name: "通用聊天模式 · 可派活"
    description: "顶层只放行 subagent 与 list_subagent_models（可为子 agent 指定模型）：把任务交给只读子 agent 去查、去读，自己专注对话。"
    plugins:
      - id: delegator
        name: 'dsh-more-agent-presets/presets/chat-subagent/delegator.mjs'
        config:
          presetId: chat-subagent
          subagentTools: [read, glob, grep, todo_write]
      # ……以及原声明里其余每一行，原样照抄……
```

放开名单不会自动改写那段派活说明：说明就是文件 `presets/chat-subagent/delegation-note.md`，挂载时逐字读入，描述的是随包发布的只读默认值——子 agent 能力变了就改这个文件，或在某个 profile 里用 `delegator` 行的 `delegationNote` 覆盖它。没有任何东西从说明里反推工具名单：它只用人话说了子 agent 能做什么、不能做什么。

有一条边界是刻意保留的：Team 工具在这个 preset 里永远不可调用，而且在 DSH 0.2.2-rc.3 上按源码不再列出（0.3.0-rc.2 宿主实测待做，列在 `TODO.md`）。4 个 `team_task_*`（仅剩的 Team 任务工具——`spawn_teammate` 与 `/team` 命令均已删除）是 base 组合给出的**继承 + 条件注册**：`dsh-base` 挂 `agent-team` + `tool-agent-team`，只有在 Session 的 Team 模式开启时才注册（默认关闭；由根会话的模型与推理等级菜单里的「启用智能体团队协作」开关开启），这种注册落在本 preset depth-0 mask 所过滤的继承面上，所以会被 mask 藏掉。Web 组合还把宿主平面的 `tool-subagent-control` 行置为 `disabled: true`，而本 preset 自不挂该行，所以 Web 部署下 `send_message` / `list_agents` / `wait_agent` / `interrupt_agent` 在这里根本没有注册——只有 5 个编程 preset 自挂这一行；若某个部署反过来启用 base 的那一行，它们就是继承来的，同样被这条 mask 藏掉。到 rc.1 为止的说法不同——Team 工具是 own layer 的注册，任何 restriction 都过滤不到，guard 是唯一防线；这条 own-layer 豁免现在只对「第三方/宿主插件把工具注册进 agent own layer」有效，仍由 standing guard 拒绝（未注册的名字惰性）。**无论哪种情况，这些 Team 名字在这里都不可调用。** 它们是 Team 语义，面向 Team 成员，而 `subagent` 派出的子 agent 不是 Team 成员：`list_agents` 只会列出本会话自己，`send_message` 发往这些名字一律被拒，子 agent 仍以完成通知交件。1.8.1 曾放行 `list_agents`/`send_message`，实测反而制造自旋：刚派完活儿的模型连续 8 次 `wait_agent`、反复列出自己、给自己发消息，并在第一个子 agent 还在跑时又派了两次同样的任务。本 preset 自己的 `read`/`write`/`todo_*`/`job_*` 等行则相反，已被 mask 从目录里藏掉，强行调用时由 guard 拒绝。另外 `job_list` 对子 agent 目前是空转（它起不了后台任务），保留在默认名单里是为了以后放开"可写"时不必再改第二处。

### 子 agent 模型选择（`qwencode` / `iflow` / `iflow-cre` / `pair` / `codex`）

这 5 个编程 preset 与 `chat-subagent` 的委派行都开了 Host 的子模型选择开关（`modelSelection: true` + `modelDiscovery: true`），与 0.2.2-rc.1 起随产品发布的 `standard`/`ptc`/`cordis` preset 是同一组开关——它们取代了 0.2.1 时代的 `modelSelectionSettings` 单键。顶层 Agent 因此多两样东西：

- **`list_subagent_models`**：查这个会话能用的路由。不带参数列授权范围内的提供方，带 `provider` 列该提供方的模型，再带 `model` 看它的推理强度。
- **`subagent`** 多了三个可选参数：`provider`、`model`、`reasoning_effort`。三个都省略时，子 agent 仍然继承父会话模型——这是官方默认，也正是没开这个开关前的行为。

授权名单来自 Host 的 `@deepseek-ai/dsh-tool-subagent/model-selection-settings` 行，就是 Web UI 里那一栏「允许 Agent 为子智能体选择模型」。名单外的显式路由会报错，报错只点名该路由、不列出可用路由（要列可用路由请调 `list_subagent_models`）。DSH `0.3.0-rc.2` 起名单来自实时的 Host `subagentModelSelection` 服务，每次调用都重新读取，所以设置修改对下一个派活生效（运行中、已恢复和子会话都一样）；Session 不再记录授权，旧策略会被忽略。开关关掉（或名单为空）时行为回到「一律继承」，不报错。

那一行提供授权名单。随产品发布的 `dsh-base` + `dsh-web-app` 默认挂，本仓库用的 profile 也都有。DSH 0.2.2-rc.1 起它不再是挂载依赖：缺了它开关照样挂上，只是显式路由被限制在父会话那条（`list_subagent_models` 也回落到父路由），所以少一行只损失更宽的名单，不会拖垮整个 preset。在 `0.3.0-rc.2` 上这次读取走实时 `subagentModelSelection` 服务；服务缺失或被禁用时仍走「省略即继承」。

`chat-subagent` 也开了这个开关，所以聊天会话同样能给子 agent 指定模型。它的顶层目录里恰好只有两个派活名字——base 挂的 Team 组合可能带来的 4 个 `team_task_*` 是继承的条件注册，会被 depth-0 allow-list 藏掉（按 rc.3 源码；0.3.0-rc.2 宿主实测待做）——只有一个能**启动工作**，所以它的不变量读作「只有一个能启动工作的工具」。DSH 0.2.2-rc.1 起派活工具留在 preset 的 standing 平面（开关不再按 Agent 安装），每个 Agent 都是继承它；因此 depth-0 mask 必须先 allow-list 这两个名字（见上一节），旧的「自身层豁免」不再成立。`chat-agent` 没有任何工具行，不涉及。

`chat-subagent` 有一处不同：当实时 Host 设置授权了非空名单时，它的 standing guard 会拒绝 depth-0 上不带 `provider` 和 `model` 的 `subagent` 调用，所以没调过 `list_subagent_models` 的会话不能静默用继承来的路由派活。设置关闭、名单为空、或 Host 服务缺失/读不到时，「省略即继承」仍然成立。5 个编程 preset 保持官方的省略即继承：它们的派活说明只是要求点名，不点名不会被拒。

**子 agent 究竟跑在哪个模型上，看终端那一行。** 每次派活都打一行：这 5 个 preset 由 `presets/shared/subagent-route-log.mjs` 打，`chat-subagent` 由它自己的 `delegator` 打：

```
[I] pair-coding-agent/subagent-route-log: subagent 3f1c… route opencode-chat/deepseek-v4.1-flash
[I] chat-subagent/delegator: subagent 3f1c… route opencode-go/deepseek-v4-flash
```

这一行报的是子 agent 创建时那条路由：要么是调用点名的，要么是从父会话继承的；只有当真身两半都没给出时才显示 `unknown`。顶层会话不打这一行。

**短命子 agent 收尾时可能带出两条上游告警，都是噪音**：`agent-registry … agent/disposed listener threw: TypeError: Cannot read properties of undefined (reading 'catch')`（工具把 `.catch` 链在可能返回 `undefined` 的 `dispose()` 上——正是这个开关启用的 per-Agent 安装路径），以及 `session-projection-cache … write for "…" failed (cache stays stale)`（子会话句柄先关、节流检查点后写的 fail-soft 竞态）。来源记在 `TODO.md`；实测该子会话的缓存记录是完整的。

## 设计理念

这些 preset 在用户交互和规划方式上与 DSH 默认 prompt 有所不同：

**交互风格：**

- DSH 默认：倾向于独立完成任务，减少与用户交互
- Qwen/IFlow/Pair：倾向与用户讨论，保持沟通

**Plan Mode：**

- DSH 默认：静态审批流程——AI 输出完整计划文档，等待用户审批
- Qwen/IFlow/Pair：动态结对流程——AI 与用户多轮交互，逐步完善计划

## 已知限制

**Preset 显示名称不跟随 Web UI 语言切换。** 本插件提供的每个 preset，其 `name` 与 `description` 都从声明行（declaration）读取，并由 Web UI 原样渲染，与界面语言无关。只有 DeepSeek Harness 自带的四个内置 preset（`standard`、`ptc`、`minimal`、`cordis`）走 Harness 的 i18n 系统；社区插件提供的 preset（包括本插件内的所有 preset）都做不到。因此在 Web UI 把语言从中文切到英文时，这些 preset 的显示文案仍是中文。

这是 Harness 读取 preset metadata 的方式带来的限制，不是本插件的问题。截至目前，DSH 没有给插件暴露注册本地化字符串的入口。

## 环境要求

- DeepSeek Harness **`0.3.0-rc.2` 或更晚的 `0.3.0` 预发布运行时**——`engines.dsh` 下限是 `^0.3.0-rc.2`，rc.2 / rc.3 以及后续 0.3.0 预发布都能通过。本版本是声明式 preset bundle（0.1.7 之前的 `.agent-presets` 目录安装器已不存在）；它的 23 个依赖与 2 个 dsh peer 解析到 **`0.3.0-rc.2`**，真实兼容门在运行时 `0.3.0-rc.2` 下通过，8 个检查全绿。`0.3.0-rc.2` 宿主上的冷启动——7 个 preset 是否都出现在选择器里、各自工具表——仍待实测（`TODO.md`）。更旧的宿主——包括所有 0.2.1-rc 与 0.2.2-rc 宿主——会被兼容门整包跳过，请先把宿主升级到 `0.3.0-rc.2`。本版本只针对 **`0.3.0-rc.2`** 验证：旧宿主上 profile 会把这些精确 rc.2 依赖副本与旧宿主 core 混装，而本轮没有任何实跑覆盖这种组合——请以 rc.2 为目标。
- 子 agent 模型选择这一项读取 Host 的实时 `subagentModelSelection` 服务，它由 `@deepseek-ai/dsh-tool-subagent/model-selection-settings` 行提供（随产品发布的 `dsh-base` + `dsh-web-app` 默认挂这一行）；缺它时显式选择被限制在父会话路由，而不是挂载失败。

## 安装

```bash
dsh plugin --profile web add github:R-LEI2536/dsh-more-agent-presets
```

重启 Web profile，然后在创建会话时选择 preset。

本插件是一个**声明式 preset bundle**：安装后通过 `dsh.bundle.patch` 向 profile 注入 7 行 `@deepseek-ai/dsh-agent-preset` 声明（每个 preset 一个声明，位于 `presets/<id>.patch.yml`）。声明行由 `@deepseek-ai/dsh-agent-preset-registry` 注册，自动出现在 preset 选择器里。插件不向用户目录写入任何内容——不做任何文件拷贝。

## 行为说明

**声明式 preset（DSH 0.1.7+）：**
- 每个 preset 是一行声明在 bundle patch 中的 `@deepseek-ai/dsh-agent-preset`；`config.plugins` 持有子插件行（工具、提示段、带 `isolate` realm 的组，以及以包子路径 `dsh-more-agent-presets/presets/<id>/` 引用的本插件内嵌 `.mjs` 插件；多个 preset 共用的资源放在 `dsh-more-agent-presets/presets/shared/`）。
- preset `id`（`chat-agent`、`chat-subagent`、`codex-coding-agent`、`iflow-coding-agent`、`iflow-cre-agent`、`pair-coding-agent`、`qwencode-coding-agent`）与旧版本一致，已有会话的选择不会失效；`chat-subagent` 是本 bundle 这次新增的一行，它是新 preset，而不是对 `chat-agent` 的修改。
- registry 为在线会话保留声明对应的组合；修改声明只影响之后创建的 Agent。

**多文件 patch、bundle 自身那一行，与根入口产物：**
- `dsh.bundle.patch` 是一个**有序列表**（`cordis.patch.yml` 外加每个 preset 一个 `presets/<id>.patch.yml`）——这正是 DSH 核心支持的数组形式。宿主会按序组合这 8 个 patch 层；因为这是 bundle，生效时机是下一次启动，而不是热挂载。
- `cordis.patch.yml` 声明的是这个 bundle **自身**的 loader 行（`id`/`name` 都是 `dsh-more-agent-presets`），`index.mjs` 是它背后的空插件。这一行才是让 bundle 出现在运行中组合里的东西，也是每个 bundle 给自身声明行的固定做法（`dshmarket` 插的是 `dsh-market` / `dshmarket`；`@deepseek-ai/dsh-web-app` 插的是 `web-runtime` / `@deepseek-ai/dsh-web-app`）。缺了它，`dshmarket` 的存活判定（`liveIncludes`）无从匹配——7 个 preset 行的 `name` 是 `@deepseek-ai/dsh-agent-preset`——插件管理器于是每次打开页面都显示*「已安装，重启后生效」*，重启也不例外，而 7 个 preset 其实一直是好的。
- 部分第三方工具只识别字符串形式，并按「声明的根入口产物」判断已安装的构建是否可加载。`index.mjs`（通过 `main`、`exports["."]` 声明，并由 `files` 打进产物）既是为了让这项检查看到一个真实产物，也是为了让上面那一行有个真正的插件可挂。
- **不要删除那一行自身行，也不要删除 `index.mjs`、`main` 或 `exports["."]`。** 缺了它们，插件管理器会把本插件标成损坏（*「已安装，校验未通过／声明的入口产物缺失」*）、拒绝安装或更新（*「updated build has no loadable entry」*），或者永远显示「重启后生效」——尽管 DSH 本身能正常加载这个 bundle。

**从 ≤1.4.x 迁移：**
- ≤1.4.4 版本会把 preset 目录拷贝到 `$DSH_HOME/.agent-presets`（通常是 `~/.dsh/.agent-presets`）并写入 `.dsh-preset-owner.json` 标记。DSH 0.1.7 不再读取该目录，本插件也不再写入。
- 升级后，旧拷贝目录是无用残留。如需清净可直接手动删除：
  ```bash
  rm -rf ~/.dsh/.agent-presets
  ```
  （只针对你自己的 `~/.dsh/.agent-presets`；在新机制下不存在其他插件或用户手写 preset 放在那里的情况——preset 现在都是 profile patch 声明。）

## 卸载

```bash
dsh plugin --profile web remove dsh-more-agent-presets
```

卸载 bundle 会移除它的 patch 层，7 行 preset 声明随之从 profile 消失；安装在 profile node_modules 下的 preset `plugins` 资源随包移除。0.1.7+ 无需清理 `~/.dsh/.agent-presets`（若从 ≤1.4.x 迁移，参见上方「行为说明」）。

## 许可证

MIT。部分 preset 组合源自其他开源项目。

## 贡献

欢迎贡献！欢迎提交 issue 和 pull request。
