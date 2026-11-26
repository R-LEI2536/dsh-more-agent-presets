# Codex 正文同步与检查

Codex 编程 preset 按当前会话实际选择的模型装配正文。映射和来源版本记录在 [model-instructions.json](../presets/codex-coding-agent/model-instructions.json)，上游原文保存在 [ref/instructions](../presets/codex-coding-agent/ref/instructions/)。相同正文共用一份文件。未知型号使用上游通用 fallback。

[model-instructions.mjs](../presets/codex-coding-agent/model-instructions.mjs) 在加载时应用 DSH 适配，每次组装请求时重新选择模型正文。它注册普通 section，继续组合宿主工具说明、权限、环境、AGENTS.md 和 Plan 策略。

## 检查工具

从仓库根目录运行，无需安装依赖。默认读取本地浅克隆 `ref/codex`，用 `--root <checkout>` 可以选择另一份源码。

```bash
node scripts/codex-templates.mjs summary
node scripts/codex-templates.mjs summary gpt-6.1
node scripts/codex-templates.mjs show gpt-6.2-sol --headings
node scripts/codex-templates.mjs show gpt-6.2-sol
node scripts/codex-templates.mjs show fallback
node scripts/codex-templates.mjs render gpt-6.2-sol
node scripts/codex-templates.mjs diff gpt-6-sol gpt-6-luna
node scripts/codex-templates.mjs verify
```

- `summary` 按完整原文 SHA-256 分组，列出型号、字符数和哈希。fallback 单独参与比较。
- `show` 提取指定型号的完整 `instructions_template`，或只列标题。
- `render` 查看本仓库当前实际选择并完成 DSH 适配的正文，不需要上游 checkout。
- `diff` 列出两份正文各自独有的段落，便于语义审查。它不是逐行 diff，无法显示相同段落的重排或重复次数变化；完整哈希仍可检测这些变化。
- `verify` 对照本地上游检查每个已映射型号及 fallback，失败时不修改文件。

工具只读，不执行网络请求或覆盖同步。需要提取正文时用 `show` 获取原文，再按仓库允许的文件编辑方式更新对应文件。

## 更新流程

1. 确认要跟踪的 stable release，在 `ref/codex` 浅拉取并检出明确 tag。运行 `git -C ref/codex describe --tags --exact-match` 和 `git -C ref/codex rev-parse HEAD` 记录来源。
2. 运行 `summary`，检查模型名单与完整原文分组。来源是模型目录的 `model_messages.instructions_template`；通用 `prompt.md` 仅作 fallback，不能代替型号正文。
3. 用 `show` 阅读各组正文，用 `diff` 比较相关型号。将更新原文完整写入对应 Markdown 文件，只有完整原文相同的型号才共用文件。
4. 更新映射清单中的 tag、commit 和型号。仅接受明确型号，供应商前缀允许以 `.` 或 `/` 分隔。未知未来型号不会按前缀自动继承旧型号。
5. 审查 DSH 适配函数。核对工具名称、异步问题接口、提示词插值、技能/连接器发现机制，以及上游权限模式。正文出现新运行时能力时，先确认 DSH 是否提供对应服务，再添加适配。
6. 运行下列检查，最后审阅 diff。核对打包文件包含映射和所有引用的正文，旧静态正文不再同时挂载。

```bash
node scripts/codex-templates.mjs verify
node check-codex-model-instructions.mjs
node check-codex-world-state-order.mjs
node check-dsh-022-contract.mjs
git diff --check
```

如有本地 DSH 0.2.2-rc.3 源码及其已构建依赖，可运行真实注册器的隔离检查：

```bash
node check-codex-preset-isolation.mjs /path/to/deepseek-harness
```

它覆盖宿主、Codex、pair 和 chat 并存时的提示词隔离、运行时上下文隐藏、pre-step 事件路由，以及插件/作用域卸载后的恢复。pair 使用代表性的身份 section，chat 使用实际模型身份插件；不会启动真实 LLM 会话或完整加载全部工具。

## DSH 适配边界

- 身份首句、人格描述、模型声明和来源归属保留上游原文，fallback 也保留 Codex CLI 身份。运行平台不构成改写这些内容的理由。
- 保留每份上游正文的任务、表达与测试策略差异，包括 GPT-6 Luna 的测试限制。插件使用决策、消息发送授权和审批拒绝说明也保留原文。
- 将编辑接口 `apply_patch` 映射为 `edit`/`write`，`update_plan` 映射为 `todo_write`。末尾以 `Available tools` 补充实际工具约定。
- 将上游专用异步提问段落转成当前 collaboration mode 下的同步 `ask_user_question` 规则。这会改变并行等待方式，属于运行时语义适配，不是原文直用。
- 将 `functions.exec` 批量调用建议转换为可用工具的独立调用/并行建议；搜索与读取使用 DSH 原生工具。AGENTS.md 的注入位置说明按宿主上下文处理，ImageGen 建议以实际可用工具为条件。
- 技能和应用发现按当前 DSH catalog 与可用工具处理，替换 Codex 专用 cloud/orchestrator、`ALL_TOOLS` 和插件链接发现协议，保留其余 Plugins and Apps 正文。这样也不会把插件链接中的双花括号误当成 DSH 提示词变量。
- fallback 移除 Codex 专属 approval mode 验证规则，继续使用宿主权限信息。这会改变该条件分支的验证时机，属于运行时语义适配。Plan/Default、环境与权限插件独立组合。

这些是适配规则；新增同步时应逐项重新核对，不能将新工具名称机械替换成语义不同的 DSH 工具。
