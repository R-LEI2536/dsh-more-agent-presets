# dsh-more-agent-presets

本仓库发布一个 DeepSeek Harness bundle，它的全部产物是可被选中的 Agent preset。

## Language

**Preset declaration**:
名为 `@deepseek-ai/dsh-agent-preset` 的 Loader 行；它的 `config` 命名一个可选 preset 并列出其子插件。
_Avoid_: preset.yml、preset 目录、agent.cordis.yml（已废弃的旧机制）

**Patch layer**:
一个「Loader patch 条目列表」的 YAML 文件，按顺序叠加在 profile 组合之上；本 bundle 通过 `dsh.bundle.patch` 发布八个这样的文件。
_Avoid_: 配置文件、覆盖文件

**Preset plane**:
preset 子行挂载所在的、按 agent 划分的作用域；模型可见的工具行与 agent 的 persona 都归它所有。
_Avoid_: sandbox、namespace

**Host plane**:
profile 级作用域，拥有共享服务（会话、token meter、沙箱策略、模型路由）以及那些「preset 只读取其服务」的行。
_Avoid_: 全局、core

**Chat preset**:
对齐官方 `chat` preset 的聊天模式：完整 persona、`latest-reminder`、`tool-web`（`web_search` / `web_fetch`）与压缩组；不自挂读写文件、命令或派活行。persona 由 **Model persona** 从共享表按当前模型选择，DeepSeek 模型使用官方 `chat` 人设原文。旧的 `no-tools` 小插件仍随包导出，但 `chat-agent` 已不再挂载它。
_Avoid_: zero-tool preset、minimal preset（`minimal` 是随 DSH 发布、保留持久 shell 的 preset）

**Model persona**:
按模型 id 切换 persona 文本的声明；`chat-agent` 用它实现「所选文案即全部系统提示词」。模型 id 取**会话选定**
的那一个（`modelSelection` 投影的 `pending ?? lastUsed`，无投影时回落 `agent.options.model`），不取
agent 创建时的 profile 默认值。表与插件位于 `presets/shared/`（`model-personas.json` +
`model-persona.mjs`），因为**两个聊天 preset 共用**：`chat-agent` 把它当作全部提示词，`chat-subagent`
导入它、再追加自己的派活说明（`presets/chat-subagent/delegation-note.md`，可由 `delegator` 行的
`delegationNote` 覆盖）。DeepSeek 模型（模型 id 以 `deepseek` 开头）解析到官方 `chat` preset 的
人设原文 `该助手为DeepSeek，由深度求索公司创造。`。patch 的 `model-persona` 行不带 `config`，没有副本可同步；
`presets/chat-agent/model-persona.mjs` 只是兼容 re-export（≤1.6.2 发布过那个路径），指向同一模块实例。
_Avoid_: 静态 persona（固定一句文案的 persona 行）

**Tool mask**:
preset 层小插件以 `ctx.tools.restrict({ allow: [] })` 屏蔽 agent 继承的工具面（全局层 + 祖先 scope）；restriction 按 scope 链生效——preset 的 standing scope 是每个选中 agent 的父 scope，因此只影响该 preset。restriction 只管**继承**面：agent **自身层**注册的工具不受任何 restriction 约束（`view()` 跳过 own 层，再把它无条件叠加进可见集），own 层只能由 guard 在调用时拦。0.2.2-rc.3 起 Team 任务工具与 subagent-control 工具都来自 base 组合的**继承**注册（见 **Team task tools**），不再落在这条 own-layer 豁免里；豁免现在只剩「第三方/宿主插件把工具写进 agent own layer」这种情况，由 guard 兜底。chat-agent 不再挂 tool mask；`presets/chat-agent/no-tools.mjs` 仍是一个可显式引用的空 allow-list 插件。`chat-subagent` 的 **Catalog mask** 装在单个 agent scope 上，且必须写成两个名字的 allow-list（见下）。
_Avoid_: `toolFilter`（0.2.1 起 `@deepseek-ai/dsh-tool-subagent` 已删除该配置键：子 agent 的工具集只由它所在的 preset 决定）

**Catalog mask**:
`chat-subagent` 顶层会话的目录收窄：装在该 agent **自身 scope** 上的一条 `ctx.tools.restrict({ allow: ['subagent', 'list_subagent_models'] })`，由 **Delegator preset** 的 `delegator.mjs` 只对 depth-0 的 agent 安装。restriction 只过滤 scope **继承**来的面；0.2.2-rc.1 起 `subagent` 与 `list_subagent_models` 注册在 preset 的 standing 层（`@deepseek-ai/dsh-tool-subagent` 的 per-Agent 安装路径已删除），因此它们是**继承**来的，必须由 allow-list 点名保留，其余 preset 行才从目录里消失。0.2.2-rc.3 起 base 组合继承来的 4 个 `team_task_*`（Team 模式开启时才注册，见 **Team task tools**）与 subagent-control 名同样不在 allow-list 里，因此一并被这条 mask 藏掉——顶层目录里不再出现 Team 工具。它只管目录、不是强制面（拒绝调用的是 **Delegation guard**），并且必须**延后一个 macrotask** 安装与解除（多次请求合并成一次 `setTimeout(…, 0)`）：`restrict()` 会发 `tools/change`，不该落在创建/切换 dispatch 里；带名字的 allow-list 还要求两个工具已注册（未知名会抛错，靠下一次 `tools/change` 重试）。子 agent 的 scope 父节点是 preset 的 standing scope、不是父 Agent scope，所以它永远继承不到这条 mask。
_Avoid_: 把它当强制面、把 `restrict({ allow: [] })` 写回 preset 层（那才是 **Tool mask**，子 agent 会一起被封）、在 0.2.2 上继续用空 allow-list（会把继承来的两个派活名字一起藏掉）

**Delegator preset**:
顶层会话**只被允许调用一个能启动工作的工具**（`subagent`）的 preset；开了 **Subagent model selection** 之后另有只读的 `list_subagent_models`，所以不变量读作「只有一个能**启动工作**的工具」。不变量说的是**能调用**，不是**目录里只有它**：本 preset 的 `config.plugins` 必须挂真实的工具行（被派出去的子 agent 要用这些行），这些行留在 preset 平面供子 agent 继承，顶层会话的目录则由 **Catalog mask** 收窄到那两个名字；**Delegation guard** 在调用时兜底拒绝其余一切。Team 工具在 rc.3 下是 base 组合的**继承 + 条件注册**（见 **Team task tools**）：`agent-team` + `tool-agent-team` 只在 Session 的 Team 模式开启时注册 4 个 `team_task_*`（默认关闭、由根会话的模型与推理等级菜单里的「启用智能体团队协作」开关开启，`/team` 命令已删除），所以顶层目录的 allow-list mask 能把它们藏掉；**Delegation guard** 仍不放行任何 Team 名字，并继续作为第三方/宿主插件把工具注册进 agent own layer 时的兜底（对未注册名字惰性）。
_Avoid_: one-tool preset（易与 **Chat preset** 混淆）、subagent preset

**Delegation contract**:
`chat-subagent` 两段提示词共同定义的派活分工：被派出的子 agent **只采集证据**（观察、路径与行号、原文片段、无法确定的项与相互矛盾的证据），不替用户回答、不替派活方做决定；顶层会话**自己判断并负责最终回答**——不原样转发用户问题、不把子 agent 的结论当作自己的答案，证据不足或报告冲突时派一个**更窄的定向探针**（禁止重放同一任务）。两半分别住在 `presets/chat-subagent/delegation-note.md`（顶层）与 `presets/chat-subagent.patch.yml` 的 `subagent-persona` 行（子 agent）。**Delegation guard** 与 **Catalog mask** 只决定「能不能调用」，判断这一步没有机制可强制，所以这段文本本身就是行为约束，`check-delegator.mjs` 钉住它的锚点句。
_Avoid_: 把子 agent 当「会思考的执行器」、把完成通知里的结论直接当最终答案

**Delegation guard**:
`chat-subagent` 强制面的全名：装在 preset **standing scope** 上的一条 `ctx.tools.guard(...)`，按**调用方** agent 的 delegation depth 分流——depth 0 只放行 `subagent`、`list_subagent_models`（外加 PTC 表现层的 `run_code`），Team 名字（4 个 `team_task_*` 与 subagent-control 名，见 **Team task tools**）一个都不放行；更深的 agent 只放行 **Subagent tool list** 与那个 lister。guard 的名单是惰性的：未注册的名字不产生成本，所以它同时兜住第三方/宿主插件写进 agent own layer 的工具——0.2.2-rc.3 更正后这是它唯一的兜底职责（Team 工具已能被 mask 藏掉，见 **Catalog mask**），但它仍是唯一强制面。guard 与 restriction 有两条关键差别：guard 从**调用方**的 scope 链读取（`guardReason()` 走 `chainLayers(exec.agent)`），所以一条 standing 安装同时覆盖顶层会话与所有子 agent；而且 `guard()` 以 `notify: false` 安装，**不发 `tools/change`**，`restrict()` 则会发。后者不是风格问题：官方派活插件正是在 `tools/change` 上安装到活着的 agent 上，从 `agent/created` 同步装 restriction 会让同一个 scope 装两次，第二次重名抛错、`mount()` 不执行，会话一个派活工具都不剩（1.7.3 实测）——**Catalog mask** 靠延后一个 macrotask 绕开它。只要底层表不变，guard 不需要 reconcile；只有 persona（`deployment:persona-prefix` 段 + `suppressRuntimeContext()`）与 **Catalog mask** 仍按 agent 安装，因为只有顶层会话该拿到它们；agent 自身的注册比组合活得久，所以 persona 必须由 `tools/change` reconcile **双向**维护（装与拆），并在行卸载、agent 销毁时显式解除——guard 不需要，它随 standing scope 一起消失。
_Avoid_: 把 **Catalog mask** 当强制面、`restrict({ allow: [] })` 写在 preset 层、`toolFilter`（0.2.1 已删除）

**Subagent tool list**:
声明里 `subagentTools` 给出的、被派出去的子 agent 可调用的工具名白名单；**Delegation guard** 的 depth 分支照它放行。名字不再逐个探测：guard 只在调用时比对名单，没有任何行注册的名字只是不在目录里，缺失一项不会影响派活。
_Avoid_: 工具池、`toolFilter`

**Working directory context**:
`@deepseek-ai/dsh-working-directory-context`（0.3.0 起从 `@deepseek-ai/dsh-working-directory` 拆出）以 `required: true` 的 `working-directory:current` runtime context 提供会话的当前目录；`ctx.workingDirectory` 服务（含 `ensure()` / `get(session)`）仍由 `@deepseek-ai/dsh-working-directory` 提供。0.2.1 起 `{{cwd}}` prompt 变量已不存在，preset 的 persona / section 文本里出现它会让 prompt 组装在请求前抛错；`session.header.cwd` 只是创建时的项目身份与权限根，会被 `working_directory({ cd })` 弄得过期——要读实时目录用 `ctx.get('workingDirectory').get(session)`。
_Avoid_: `{{cwd}}`、把 `session.header.cwd` 当当前目录

**Delegated child**:
被 `subagent` 工具创建、执行任务的子 agent：它带着自己的 delegation depth 加入父会话的同一个 preset，因此继承 preset 的工具行，并落在 **Delegation guard** 的子分支上（只放行 **Subagent tool list**）；顶层会话的 persona、runtime-context suppression 与 **Catalog mask** 都不会装到它身上（它的 scope 父节点是 preset 的 standing scope）。在 `chat-subagent` 里它是 **Delegation contract** 的证据采集方：只读、只汇报观察与未知，不下结论。0.2.1 起子 agent 的 persona **只能**来自它所在的 preset（委派行的 `persona`/`toolFilter` 配置会被直接拒绝），所以 `chat-subagent` 用一条 preset 平面的 `@deepseek-ai/dsh-persona` 行提供它，并且**不设** `agentPreset`——不设才会走 `composeFrom` 加入父 preset，从而同时保住只读工具行与那条 guard。
_Avoid_: worker（内部叫法，不是产品术语）

**Subagent model selection**:
委派行 `@deepseek-ai/dsh-tool-subagent` 的模型选择开关，0.2.2-rc.1 起拆成两个键：`modelSelection`（顶层 Agent 可在派活时点名
`provider`/`model`/`reasoning_effort`；默认 `false`）与 `modelDiscovery`（注册只读的 `list_subagent_models`；默认 `false`，同一
tool scope 只允许一个 owner）。两者都省略就继承父会话模型。授权名单由 Host 的 `subagentModelSelection` 服务提供，声明
`@deepseek-ai/dsh-tool-subagent/model-selection-settings` 是它的设置行；0.2.2-rc.1 起缺这一行**不再**让 preset 挂载失败，只是显式路由被
限制在父会话那条（`list_subagent_models` 也回落到父路由）。0.3.0 起授权名单改为每次调用从实时服务读
`allowedRoutes()`，不再有 `subagent/model-selection-policy` 投影或 Session 内的授权记录（旧 Session 记录的策略被忽略）；
一次设置修改对运行中、已恢复和子 Session 的下一次派活都生效。0.2.2-rc.1 还删除了开关的 per-Agent 安装：派活工具与 lister 注册在
**preset 的 standing 层**，每个 Agent 继承它们——所以 **Catalog mask** 必须用两个名字的 allow-list，强制面仍然只能是
**Delegation guard**。本 bundle 的 5 个编程 preset 与
`chat-subagent` 都开启；后者因此多一个只读的 `list_subagent_models`，**Delegator preset** 的不变量随之读作「只有一个能
动手的工具」。`chat-subagent` 的 **Delegation guard** 另加一条保险：实时服务授权了非空名单时，depth-0 的 `subagent` 调用必须点名
`provider`+`model`，不点名会被拒；服务缺失、设置关闭、名单为空或读不到时仍走「省略即继承」（fail open）。
落脚点由终端那一行报出：`<presetId>/subagent-route-log: subagent <id> route <provider>/<model>`（5 个编程 preset 挂
`presets/shared/subagent-route-log.mjs`；`chat-subagent` 由自己的 `delegator` 打同一行）。
_Avoid_: 子模型、子 agent 默认模型（都不指这组开关与它的授权名单）、把 `modelSelectionSettings` 当现行键名（0.2.2 已改名）、`subagentModelSelectionPolicy`（0.3.0 起已无此投影）

**Preset switch**:
Web 新会话先按默认 preset 建好，再通过 `agentPresets.select` → `recompose` 换到用户选的 preset：只重挂 agent 的 scope 父链，并**只发一次** `tools/change`。0.2.1 时代各 preset 的派活实例按**挂载顺序**处理这条事件，“装新 / 拆旧”的异步竞态会让 `list_subagent_models` 在旧注册还在时重名，导致会话两个派活工具全丢（1.7.5 实测）；0.2.2-rc.1 删除了 per-Agent 安装、改为每个 preset scope 只注册一次，按源码判断该竞态已不成立。因此 `chat-subagent` 的 `tool-subagent` 行仍留在 `cordis:group` 内（与 5 个编程 preset 同形，且 `check-subagent-model-selection.mjs` 钉死），但行位置已不再是缺陷绕法；宿主升级到 0.2.2-rc.3 后仍需实测一次切换。
_Avoid_: “换模式”（preset 不是 permission mode）、把它当成配置问题（它是挂载顺序）

**Team task tools**:
0.2.2-rc.3 的 Team 任务工具只剩 4 个：`team_task_create` / `team_task_get` / `team_task_list` / `team_task_update`。它们由 `dsh-base` 挂载的 `agent-team` + `tool-agent-team` 注册（base 组合新增的一对行），且是 plugin scope 的**条件注册**（`when → agentTeams.isEnabled(agent)`）：只有 Session 的 Team 模式开启时才出现——Team 模式是 Session 状态、默认关闭、由根会话的模型与推理等级菜单里的「启用智能体团队协作」开关切换（`remote.agentTeams.setEnabled`），`/team` 命令已删除。Team 成员不再用 `spawn_teammate` 创建（该工具已删除），改用 `subagent` / `subagent_fork`（可带可选 `name`，回执 `started subagent <name>`）；任务结果用 `owner`（名称）取代 `ownerId`，无主过滤用 `unowned: true`。因为这些注册是**继承**来的，`chat-subagent` 的 **Catalog mask** 可以把它们藏掉；5 个编程 preset 与 `chat-agent` 没有 mask，Team 模式开启时会列出这 4 个工具。以上是 rc.3 源码层面的结论；本机宿主尚未切到 rc.3，目录是否真的不再列出待运行期实测（`TODO.md` 有对应条目）。
_Avoid_: nine Team tools、把 Team 工具当 own-layer 注册（rc.3 前的旧结论，已不成立）、`spawn_teammate`

**Subagent control tools**:
`@deepseek-ai/dsh-tool-subagent-control` 注册的 `send_message` / `list_agents` / `wait_agent`（以及可选的 `interrupt_agent`）。0.2.2-rc.3 起 `send_message` 与 `interrupt_agent` 的参数从 `agent_id` 改为 `agent`（名称或 Session id），`list_agents` 每行是 `<name> [status] — description`，`wait_agent` 只等收件箱（`noProgress` 语义删除，且不会唤醒成员）。本 bundle 的 5 个编程 preset 与官方 `dsh-base` / Web `standard`·`cordis`·`ptc` 一样在 control 行写 `config: { interrupt: false }`，所以模型看不到 `interrupt_agent`（中断服务 API 仍在）。Web 组合还把宿主平面的 `tool-subagent-control` 置 `disabled: true`（`web-app/cordis.patch.yml:589-590`），而 `chat-agent` / `chat-subagent` 自身不挂该行——所以这两个 preset 在 Web 部署下根本没有 control 工具，不是被 mask 藏掉；只有 5 个编程 preset 自挂这一行。
_Avoid_: `agent_id`、把 `interrupt_agent` 当默认可见工具、以为两个 chat preset 能看到 control 工具

**Skill `dsh-doc`**:
0.2.2-rc.3 官方 `@deepseek-ai/dsh-agent-preset` 的 `skills/` 只剩 `dsh-doc`：`cordis-plugin-development`、`editing-cordis-compositions`、`cordis-composition-reference`、`agent-experience` 已合并进它并删除。`iflow-cre-agent` 的 prompt 因此让模型加载 `dsh-doc`；`customSkillDirs` 机制不变，只是可加载的名字变了。
_Avoid_: 旧四个 skill 名（rc.3 下模型加载会失败）

## Flagged ambiguities

- “preset id” 在本仓库指 `config.id`（如 `chat-agent`），**不是** Loader 行 id（`preset-chat-agent`）。会话日志记录的是前者，因此只有前者被冻结。
- “minimal” 容易被读成「零工具」：`minimal` 是随 DSH 发布的 preset、挂了持久 shell；本仓库的 `chat-agent` 也不再是零工具（它对齐官方 `chat`，只带 web 工具）。
- “model-persona” 不是 persona 行的别名：前者是按模型切换文案的插件行（`model-persona.mjs`），后者是 `@deepseek-ai/dsh-persona` 的静态 `prefix` 行（chat-agent 已不用后者）。
- “只有一个工具”说的永远是**顶层会话能调用**的工具（`chat-subagent`：`subagent` + 只读的 `list_subagent_models`；rc.3 下 Team 任务工具是继承的条件注册，4 个 `team_task_*` 已被 mask 藏掉、也都不可调用），**不是它目录里列出的工具**——顶层目录已被 **Catalog mask** 收窄到两个派活名字，preset 挂载的其余行由 **Delegation guard** 在调用时拒绝；delegated child 看到的是 preset 挂载的全部行，放行的是 **Subagent tool list**。

## Example dialogue

> **Dev:** `chat-agent` 现在是官方聊天模式那种吗？
> **Maintainer:** 能力集对齐官方 `chat`：`latest-reminder`、`tool-web`、压缩组都在；唯一刻意的差异是 persona 行用 `model-persona`，按当前模型从共享表选文案，DeepSeek 模型用官方原文。
> **Dev:** 那旧 `no-tools` 插件还挂在 `chat-agent` 上吗？
> **Maintainer:** 不挂了；它仍在包导出里，供显式需要零工具组合的 profile 使用。
> **Dev:** 那 `chat-agent` 的 preset id 是 `preset-chat-agent` 吧？
> **Maintainer:** preset id 是 `chat-agent`；`preset-chat-agent` 只是 patch 层里的行 id，用来定位这一行 patch。
> **Dev:** chat-agent 的 persona 文案要改，改哪里？
> **Maintainer:** 改 `presets/shared/model-personas.json` 一处即可——插件（`presets/shared/model-persona.mjs`）
> 运行时直接读它，patch 里没有副本；`model-personas.md` 只讲怎么选行。注意它会**同时**改到
> `chat-subagent`，因为两个聊天 preset 共用这份表。
> **Dev:** 那“可派活”的 `chat-subagent` 呢？
> **Maintainer:** 它是 **Delegator preset**：顶层会话只**能调用**一个能启动工作的工具（另有只读的 `list_subagent_models`；rc.3 下 Team 任务工具是继承的条件注册，4 个 `team_task_*` 已被 mask 藏掉、一个都不可调用），目录由 **Catalog mask** 收窄到这两个派活名字，
> 调用时再由 **Delegation guard** 在 preset 的 standing scope 上按调用方 agent 的 depth 分流。mask 不能装在 preset 层：
> 那会把 delegated child 一起封住，派活就没有意义了；它装在 Agent 自身 scope 上，子 agent 继承不到。子 agent 能用什么，看 **Subagent tool list**。
> **Dev:** 那给子 agent 加 `bash` 是改名单就行吗？
> **Maintainer:** 还要在声明里挂上 `tool-bash` 那一行——名单只能写本 preset 真正注册过的名字。
