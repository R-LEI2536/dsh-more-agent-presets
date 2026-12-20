# dsh-more-agent-presets

本仓库发布一个 DeepSeek Harness bundle，它的全部产物是可被选中的 Agent preset。

## Language

**Preset declaration**:
名为 `@deepseek-ai/dsh-agent-preset` 的 Loader 行；它的 `config` 命名一个可选 preset 并列出其子插件。
_Avoid_: preset.yml、preset 目录、agent.cordis.yml（已废弃的旧机制）

**Patch layer**:
一个「Loader patch 条目列表」的 YAML 文件，按顺序叠加在 profile 组合之上；本 bundle 通过 `dsh.bundle.patch` 发布六个这样的文件。
_Avoid_: 配置文件、覆盖文件

**Preset plane**:
preset 子行挂载所在的、按 agent 划分的作用域；模型可见的工具行与 agent 的 persona 都归它所有。
_Avoid_: sandbox、namespace

**Host plane**:
profile 级作用域，拥有共享服务（会话、token meter、沙箱策略、模型路由）以及那些「preset 只读取其服务」的行。
_Avoid_: 全局、core

**Chat preset**:
对齐官方 `chat` preset 的聊天模式：完整 persona、可选工作目录上下文（`optional-working-directory-context`，`required: false`）、`latest-reminder`、根 `tool-registry-native` 名单（只提供 `web_search` / `web_fetch`）、`tool-web` 与压缩组；不自挂读写文件、命令或派活行。根名单把其他全局注册工具（如 CUA）排除在会话外。persona 由 **Model persona** 从共享表按当前模型选择，DeepSeek 模型使用官方 `chat` 人设原文。旧的 `no-tools` 小插件仍随包导出，但 `chat-agent` 已不再挂载它。
_Avoid_: zero-tool preset、minimal preset（`minimal` 是随 DSH 发布、保留持久 shell 的 preset）

**Model persona**:
按模型 id 切换 persona 文本的声明；`chat-agent` 用它实现「所选文案即全部系统提示词」。模型 id 取**会话选定**
的那一个（`modelSelection` 投影的 `pending ?? lastUsed`，无投影时回落 `agent.options.model`），不取
agent 创建时的 profile 默认值。表与插件位于 `presets/shared/`（`model-personas.json` +
`model-persona.mjs`），供 `chat-agent` 使用：把它当作全部提示词。DeepSeek 模型（模型 id 以 `deepseek` 开头）解析到官方 `chat` preset 的
人设原文 `该助手为DeepSeek，由深度求索公司创造。`。patch 的 `model-persona` 行不带 `config`，没有副本可同步；
`presets/chat-agent/model-persona.mjs` 只是兼容 re-export（≤1.6.2 发布过那个路径），指向同一模块实例。
_Avoid_: 静态 persona（固定一句文案的 persona 行）

**Tool mask**:
preset 层小插件以 `ctx.tools.restrict({ allow: [] })` 屏蔽 agent 继承的工具面（全局层 + 祖先 scope）；restriction 按 scope 链生效——preset 的 standing scope 是每个选中 agent 的父 scope，因此只影响该 preset。restriction 只管**继承**面：agent **自身层**注册的工具不受任何 restriction 约束（`view()` 跳过 own 层，再把它无条件叠加进可见集），own 层只能由 guard 在调用时拦。0.2.2-rc.3 起 Team 任务工具与 subagent-control 工具都来自 base 组合的**继承**注册（见 **Team task tools**），不再落在这条 own-layer 豁免里；豁免现在只剩「第三方/宿主插件把工具写进 agent own layer」这种情况，由 guard 兜底。chat-agent 不再挂 tool mask；`presets/chat-agent/no-tools.mjs` 仍是一个可显式引用的空 allow-list 插件。
_Avoid_: `toolFilter`（0.2.1 起 `@deepseek-ai/dsh-tool-subagent` 已删除该配置键：子 agent 的工具集只由它所在的 preset 决定）

**Working directory context**:
`@deepseek-ai/dsh-working-directory-context`（0.3.0 起从 `@deepseek-ai/dsh-working-directory` 拆出）以 `required: true` 的 `working-directory:current` runtime context 提供会话的当前目录；0.3.0-rc.4 起新增可选的 `config.required`（默认 `true`），scoped `required: false` 会注册非必需上下文并跳过该实例的工作目录校验（校验仍由 Host 的必需实例负责），官方 `chat` 与 `chat-agent` 都显式写 `required: false`。`ctx.workingDirectory` 服务（含 `ensure()` / `get(session)`）仍由 `@deepseek-ai/dsh-working-directory` 提供。0.2.1 起 `{{cwd}}` prompt 变量已不存在，preset 的 persona / section 文本里出现它会让 prompt 组装在请求前抛错；`session.header.cwd` 只是创建时的项目身份与权限根，会被 `working_directory({ cd })` 弄得过期——要读实时目录用 `ctx.get('workingDirectory').get(session)`。
_Avoid_: `{{cwd}}`、把 `session.header.cwd` 当当前目录

**Subagent model selection**:
委派行 `@deepseek-ai/dsh-tool-subagent` 的模型选择开关，0.2.2-rc.1 起拆成两个键：`modelSelection`（顶层 Agent 可在派活时点名
`provider`/`model`/`reasoning_effort`；默认 `false`）与 `modelDiscovery`（注册只读的 `list_subagent_models`；默认 `false`，同一
tool scope 只允许一个 owner）。两者都省略就继承父会话模型。授权名单由 Host 的 `subagentModelSelection` 服务提供，声明
`@deepseek-ai/dsh-tool-subagent/model-selection-settings` 是它的设置行；0.2.2-rc.1 起缺这一行**不再**让 preset 挂载失败，只是显式路由被
限制在父会话那条（`list_subagent_models` 也回落到父路由）。0.3.0 起授权名单改为每次调用从实时服务读
`allowedRoutes()`，不再有 `subagent/model-selection-policy` 投影或 Session 内的授权记录（旧 Session 记录的策略被忽略）；
一次设置修改对运行中、已恢复和子 Session 的下一次派活都生效。0.2.2-rc.1 还删除了开关的 per-Agent 安装：派活工具与 lister 注册在
**preset 的 standing 层**，每个 Agent 继承它们。本 bundle 的 4 个编程 preset 开启这两项；`chat-agent` 没有委派行，不开启。
落脚点由终端那一行报出：`<presetId>/subagent-route-log: subagent <id> route <provider>/<model>`（4 个编程 preset 挂
`presets/shared/subagent-route-log.mjs`）。
_Avoid_: 子模型、子 agent 默认模型（都不指这组开关与它的授权名单）、把 `modelSelectionSettings` 当现行键名（0.2.2 已改名）、`subagentModelSelectionPolicy`（0.3.0 起已无此投影）

**Preset switch**:
Web 新会话先按默认 preset 建好，再通过 `agentPresets.select` → `recompose` 换到用户选的 preset：只重挂 agent 的 scope 父链，并**只发一次** `tools/change`。0.2.1 时代各 preset 的派活实例按**挂载顺序**处理这条事件，“装新 / 拆旧”的异步竞态会让 `list_subagent_models` 在旧注册还在时重名，导致会话两个派活工具全丢（1.7.5 实测）；0.2.2-rc.1 删除了 per-Agent 安装、改为每个 preset scope 只注册一次，按源码判断该竞态已不成立；本机宿主已是 0.3.0-rc.2，实测一次切换仍待做。
_Avoid_: “换模式”（preset 不是 permission mode）、把它当成配置问题（它是挂载顺序）

**Team task tools**:
0.2.2-rc.3 的 Team 任务工具只剩 4 个：`team_task_create` / `team_task_get` / `team_task_list` / `team_task_update`。它们由 `dsh-base` 挂载的 `agent-team` + `tool-agent-team` 注册（base 组合新增的一对行），且是 plugin scope 的**条件注册**（`when → agentTeams.isEnabled(agent)`）：只有 Session 的 Team 模式开启时才出现——Team 模式是 Session 状态、默认关闭、由根会话的模型与推理等级菜单里的「启用智能体团队协作」开关切换（`remote.agentTeams.setEnabled`），`/team` 命令已删除。Team 成员不再用 `spawn_teammate` 创建（该工具已删除），改用 `subagent` / `subagent_fork`（可带可选 `name`，回执 `started subagent <name>`）；任务结果用 `owner`（名称）取代 `ownerId`，无主过滤用 `unowned: true`。这些注册是**继承**来的；本 bundle 的 preset 都没有 mask，Team 模式开启时会列出这 4 个工具。以上是 rc.3 源码层面的结论；本机宿主已是 0.3.0-rc.2，目录是否真的列出待运行期实测（`TODO.md` 有对应条目）。
_Avoid_: nine Team tools、把 Team 工具当 own-layer 注册（rc.3 前的旧结论，已不成立）、`spawn_teammate`

**Subagent control tools**:
`@deepseek-ai/dsh-tool-subagent-control` 注册的 `send_message` / `list_agents` / `wait_agent`（以及可选的 `interrupt_agent`）。0.2.2-rc.3 起 `send_message` 与 `interrupt_agent` 的参数从 `agent_id` 改为 `agent`（名称或 Session id），`list_agents` 每行是 `<name> [status] — description`，`wait_agent` 只等收件箱（`noProgress` 语义删除，且不会唤醒成员）。本 bundle 的 4 个编程 preset 与官方 `dsh-base` / Web `standard`·`cordis`·`ptc` 一样在 control 行写 `config: { interrupt: false }`，所以模型看不到 `interrupt_agent`（中断服务 API 仍在）。Web 组合还把宿主平面的 `tool-subagent-control` 置 `disabled: true`（`web-app/cordis.patch.yml:589-590`），而 `chat-agent` 自身不挂该行——所以它在 Web 部署下根本没有 control 工具；只有 4 个编程 preset 自挂这一行。
_Avoid_: `agent_id`、把 `interrupt_agent` 当默认可见工具、以为 chat preset 能看到 control 工具

**Skill `dsh-doc`**:
0.2.2-rc.3 官方 `@deepseek-ai/dsh-agent-preset` 的 `skills/` 只剩 `dsh-doc`：`cordis-plugin-development`、`editing-cordis-compositions`、`cordis-composition-reference`、`agent-experience` 已合并进它并删除。`customSkillDirs` 机制不变，只是可加载的名字变了。IFlow Creation Mode (`iflow-cre-agent`) 已停止随本 bundle 发布。
_Avoid_: 旧四个 skill 名（rc.3 下模型加载会失败）

## Flagged ambiguities

- “preset id” 在本仓库指 `config.id`（如 `chat-agent`），**不是** Loader 行 id（`preset-chat-agent`）。会话日志记录的是前者，因此只有前者被冻结。
- “minimal” 容易被读成「零工具」：`minimal` 是随 DSH 发布的 preset、挂了持久 shell；本仓库的 `chat-agent` 也不再是零工具（它对齐官方 `chat`，只带 web 工具）。
- “model-persona” 不是 persona 行的别名：前者是按模型切换文案的插件行（`model-persona.mjs`），后者是 `@deepseek-ai/dsh-persona` 的静态 `prefix` 行（chat-agent 已不用后者）。

## Example dialogue

> **Dev:** `chat-agent` 现在是官方聊天模式那种吗？
> **Maintainer:** 能力集对齐官方 `chat`：`latest-reminder`、`tool-web`、压缩组都在；唯一刻意的差异是 persona 行用 `model-persona`，按当前模型从共享表选文案，DeepSeek 模型用官方原文。
> **Dev:** 那旧 `no-tools` 插件还挂在 `chat-agent` 上吗？
> **Maintainer:** 不挂了；它仍在包导出里，供显式需要零工具组合的 profile 使用。
> **Dev:** 那 `chat-agent` 的 preset id 是 `preset-chat-agent` 吧？
> **Maintainer:** preset id 是 `chat-agent`；`preset-chat-agent` 只是 patch 层里的行 id，用来定位这一行 patch。
> **Dev:** chat-agent 的 persona 文案要改，改哪里？
> **Maintainer:** 改 `presets/shared/model-personas.json` 一处即可——插件（`presets/shared/model-persona.mjs`）
> 运行时直接读它，patch 里没有副本；`model-personas.md` 只讲怎么选行。
> **Dev:** 那 `chat-subagent` 呢？
> **Maintainer:** 这个版本已经删除；`chat-agent` 只做聊天与联网，不再负责派活，需要子 agent 就用 4 个编程 preset。
