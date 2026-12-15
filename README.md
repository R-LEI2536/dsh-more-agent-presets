# dsh-more-agent-presets

[中文文档](README.zh.md)

Multiple selectable Agent Presets for DeepSeek Harness.

The presets are adapted for DeepSeek Harness (DSH).

## Benefits

This plugin is particularly useful for:

**Non-DeepSeek or Older Models:**
- Improves performance for models that haven't been specifically adapted for DSH
- Enhances older models that lack DSH-specific adaptations

**Personal Preference:**
- Some users may prefer more interactive, discussion-based coding assistance over independent work

**Why It Helps:**
- DSH's default prompts are optimized for DeepSeek models
- Non-DeepSeek or older models may not perform optimally with default prompts
- These presets provide alternative interaction patterns suitable for different models

## Available Presets

### Qwen Code Coding Mode (`qwencode-coding-agent`)

A professional coding assistant emphasizing code standards and project conventions, using iterative workflows and CLI-friendly interaction style.

### IFlow Coding Mode (`iflow-coding-agent`)

An interactive CLI agent with dynamic environment awareness, automatic Git context injection, and structured task workflows. Features auto-detected platform information, security-first permissions handling, and CLI-optimized communication style.

### IFlow Creation Mode (`iflow-cre-agent`)

An enhanced mode for creating custom Agent presets. Includes all standard capabilities plus runtime inspection, plugin experimentation, and preset authoring guidance.

**Features:**
- DSH context information (Web UI URL, source root)
- Git repository awareness
- Custom prompt sections
- The `dsh-doc` skill (Cordis plugin development and composition authoring, merged into one skill in DSH 0.2.2-rc.3)

**Current Limitation:**
⚠️ Cordis Tool (`@deepseek-ai/dsh-tool-cordis`) is currently unavailable due to upstream issues. Dynamic Cordis plugin creation will be available after upstream fixes.

### Pair Coding Mode (`pair-coding-agent`)

A coding assistant that works alongside the user as a pair programmer: aligns direction before each move, discusses before non-trivial edits, and waits for confirmation rather than driving the task to completion on its own. 

### Codex Coding Mode (`codex-coding-agent`)

A port of the open-source Codex CLI agent prompt: it states what it is about to do before each tool call, reads the codebase before editing, and drives the task to completion on its own, following Codex's planning, validation, and final-answer formatting rules. Tool names are mapped to this harness's tools (`apply_patch` → `edit`/`write`, `update_plan` → `todo_write`, `request_user_input` → `ask_user_question`), and Codex's plan-mode protocol is preserved through `exit_plan_mode`. The three Codex `input[]` blocks — `<permissions instructions>`, `<collaboration_mode>`, and `<environment_context>` — are injected as user-role messages at the head of every admitted step via three DSH `agent/pre-step` plugins (`codex-permissions.mjs`, `codex-collab-mode.mjs`, `codex-environment.mjs`), with the live sandbox / approval policy and cwd / platform / shell / date resolved from the DSH runtime. Unlike the other presets here, this one keeps Codex's autonomous posture rather than a discussion-first one.

### General Chat Mode (`chat-agent`)

A pure-conversation assistant: it mounts no tool row, masks every **inherited** tool through a preset-plane `ctx.tools.restrict({ allow: [] })`, and refuses execution of anything registered in the agent's **own** scope through a `ctx.tools.guard(...)` — so it cannot act: no reading or writing files, no commands, no web search, no starting a subagent. Two boundaries are deliberate and documented (`presets/chat-agent/no-tools.mjs` has the mechanism with source pointers). First, a preset-plane restriction covers only the **inherited** surface — the global layer plus every ancestor scope — while an agent's own registrations are exempt. Through DSH 0.2.2-rc.1 that exemption left a profile's Team tools visible in every root agent's catalog; on **DSH 0.2.2-rc.3** the four `team_task_*` tools (`spawn_teammate` and the `/team` command are deleted) are inherited conditional registrations from the base composition — they mount only while the Session's Team mode is on, which is off by default and switched on from the *Enable agent teamwork* toggle in the root session's model / reasoning-effort menu — so this preset's mask hides them too and the session's catalog lists no Team tool (a source-level conclusion from the rc.3 snapshot; the live 0.3.0-rc.2 catalog check is listed in `TODO.md`). The standing `ctx.tools.guard(...)` remains the only enforcement surface and the fallback for a tool another plugin registers in the agent's own layer; its names are lazy, so an unregistered one costs nothing. Second, that refusal is not the `unknown tool` a filtered tool produces. **The system prompt switches with the current model** (Default / Codex GPT-5 · GPT-6 / Qwen / DeepSeek-R1 / Gemini 3.7 · 3.8 texts; the verbatim table lives in `presets/shared/model-personas.json`), and the picked text is the session's **entire** prompt. Automatic (context pressure / overflow) compaction and the human `/compact` command stay on, because a chat session is long by nature. Use it when you want a conversation partner rather than an agent that acts on your machine.

### General Chat Mode with Delegation (`chat-subagent`)

A chat assistant whose whole capability is **one tool that STARTS work**: `subagent` — plus the read-only `list_subagent_models` the model-selection opt-in registers, which only reports the routes the session may name. The top-level session's tool **catalog holds exactly those two delegation names from this preset**: a depth-0 catalog mask — `ctx.tools.restrict({ allow: ['subagent', 'list_subagent_models'] })` on the Agent's own scope, installed by `presets/chat-subagent/delegator.mjs` — narrows the preset's inherited rows to those two names. Since DSH 0.2.2-rc.1 the delegation tools are registered on the preset's standing layer (the per-Agent install is gone), so the mask allow-lists them instead of relying on the old own-layer exemption. Hiding is not enforcement: one standing guard — `ctx.tools.guard(...)`, installed once on the preset's standing plane by the same plugin — refuses every call outside those names (the two delegation tools; any Team or subagent-control name a deployment's rows register is refused too). The mask sits on the Agent scope, so a delegated child never inherits it (the child's scope parent is the preset's standing scope); the guard is read from the **calling** agent's chain, so the same one install covers the root session and every delegated child, and the delegation depth decides which names pass. The mask deliberately installs one macrotask after `agent/created` (and after a switch), and lifts the same way on leave: `restrict()` notifies `tools/change` where `guard()` does not, and on the 0.2.1 line the official delegation plugin installed into a live Agent on exactly that event (measured 1.7.3: two installs into one scope, the second threw `tool "list_subagent_models" is already registered in this scope`, its `install()` aborted before `mount()`, and the session was left with **no delegation tool at all**). DSH 0.2.2-rc.1 removed that per-Agent install path, so the collision cannot recur (per the 0.2.2-rc.3 sources; a live switch on a 0.3.0-rc.2 host is not yet measured); the mask still stays out of the creation/switch dispatch and only runs once the named tools are registered. The session therefore cannot act directly; it delegates evidence collection, and answers the user from the report the runtime delivers as a completion notice — judging that report itself instead of relaying it. (The Team tools are covered below: on rc.3 they are inherited conditional registrations, so this mask hides them as well.) The single call is foreground on the `spawn` provider, with `maxDepth: 1` stating the recursion budget. DSH 0.2.1 deleted the background keys outright, so **every** delegation is an asynchronous managed activation: the call returns `{ kind: 'activation', name }` at once, and the child's final answer arrives as a settlement notice.

**The delegated subagent is what actually works, and it works read-only.** A delegated child **joins its parent's preset**, so it inherits the same rows — and the same guard, whose depth branch is what bounds it: the child may call the declaration's `subagentTools` list — by default `read`, `glob`, `grep`, `read_image`, `list_directory`, `todo_write`, `job_list` — and nothing else. There is no `bash`, `write`, or `edit` in that list: the subagent investigates and reports, and cannot run commands, run tests, or change files (`TODO.md` tracks the writable follow-up). Two of those names are deployment-dependent — `read_image` exists only while an attachment store is mounted, and `list_directory` comes from a third-party profile plugin — and nothing probes for them any more: the guard judges by the declared list, so a name no row registered is simply absent from the catalog. The mask is on the parent Agent's scope, never on the preset plane, for exactly this reason: a preset-plane restriction would be on the child's chain too (it joins the same preset) and a restriction can only narrow, so the child could not undo it.

**The system prompt switches with the current model.** It is the shared table (`presets/shared/model-personas.json`, read through `presets/shared/model-persona.mjs`, which `chat-agent` mounts as its own prompt) plus a delegation note (`presets/chat-subagent/delegation-note.md`, read verbatim when the row mounts), and together they are the session's **entire** prompt. Automatic (pressure / overflow) compaction, the human `/compact` command, and tool-result pruning stay on: the child greps repositories, so its tool results need pruning even though the top-level session produces none.

The note defines the **delegation contract**: the child only collects evidence — observations, paths and line numbers, exact snippets, what it could not determine, and any conflicting evidence — and does not answer for the user; the top-level session makes the judgment, never forwards the user's request verbatim, never presents the child's conclusion as its own answer, and starts a narrower probe when the evidence is thin. The two halves live in `presets/chat-subagent/delegation-note.md` (top level) and the `subagent-persona` row of `presets/chat-subagent.patch.yml` (child). The guard and mask can only decide what is callable, so this step is constrained by prompt text alone.

**Changing the subagent's tool list** means overriding the declaration by its Loader row id in a profile patch. `config` is replaced wholesale, so every row must be restated; the list is the guard's allow-list for the child, so a name no row registers is simply not in the catalog:

```yaml
# ~/.dsh/profiles/<profile>/cordis.patch.yml (abridged: restate every row)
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
      # …every remaining row of the shipped declaration, unchanged…
```

Widening that list does not rewrite the delegation note: the note is the file `presets/chat-subagent/delegation-note.md`, read verbatim when the row mounts, and it describes the shipped read-only default — revise the file when the child's abilities change, or override it for one profile with the `delegator` row's `delegationNote`. Nothing reads the tool list out of the note: it says in prose what the subagent can and cannot do.

One boundary is deliberate and stays: the Team tools are never callable from this preset, and on DSH 0.2.2-rc.3 they are, per the rc.3 sources, no longer even listed (the live 0.3.0-rc.2 run is listed in `TODO.md`). The four `team_task_*` tools (the only Team task tools left — `spawn_teammate` and the `/team` command are deleted) are inherited conditional registrations from the base composition: `dsh-base` mounts `agent-team` + `tool-agent-team`, which register only while the Session's Team mode is on (off by default; switched on from the *Enable agent teamwork* toggle in the root session's model / reasoning-effort menu), and a registration like that lands on the inherited surface this preset's depth-0 mask filters, so the mask hides them. The Web composition additionally disables the host-plane `tool-subagent-control` row, and this preset mounts none, so on the Web stack `send_message` / `list_agents` / `wait_agent` / `interrupt_agent` are not even registered here — only the five coding presets mount that row themselves; a deployment that enables the base row instead gets them inherited, where the same mask hides them. Through rc.1 the Team claim was different — those tools were own-layer registrations no restriction could filter, and the guard was the only defence; that own-layer exemption now only matters for tools other plugins register into the agent's own layer, which the standing guard still refuses (an unregistered name is inert). **None of the Team names is callable here either way.** They address Team members, and the child this preset starts is not one: `list_agents` reports only the session itself, `send_message` to any of those names is refused, and the child still answers with a completion notice. Admitting `list_agents` / `send_message` (1.8.1) was measured to loop: a model that had just started a child polled `wait_agent` eight times, listed itself, messaged itself, and started the same task twice more while the first child was still running. The preset's own `read`/`write`/`todo_*`/`job_*` rows, by contrast, are hidden from that catalog by the mask and refused by the guard if a call is attempted anyway. And `job_list` is inert for the subagent — it cannot start a job — but it is part of the default list so that the writable follow-up needs no second edit.

### Subagent Model Selection (`qwencode` / `iflow` / `iflow-cre` / `pair` / `codex`)

The five coding presets and `chat-subagent` opt into the Host's subagent model-selection surface with `modelSelection: true` and `modelDiscovery: true` on their delegation row — the same two switches the shipped `standard`/`ptc`/`cordis` presets carry since DSH 0.2.2-rc.1, where the pre-0.2.2 `modelSelectionSettings` flag was renamed and split in two. The top-level Agent then gets two things:

- **`list_subagent_models`** reports the routes this session may use. No arguments list the authorized providers, `provider` lists that provider's advertised models, and `provider` + `model` adds that model's reasoning efforts.
- **`subagent`** gains the optional `provider`, `model`, and `reasoning_effort` parameters. Omit all three and the child still inherits the parent session's model — the official default, and exactly what these presets did before the opt-in.

The authorized list is the Host's `@deepseek-ai/dsh-tool-subagent/model-selection-settings` row, i.e. the "Allow Agent to select a model for subagents" panel in the Web UI. An explicit route outside that list fails with a message naming the route (it does not list the available ones; call `list_subagent_models` for that). Since DSH `0.3.0-rc.2` the list is read from the live `subagentModelSelection` service on every call, so a settings edit applies to the next delegation in every running, restored and child Session; Sessions no longer record an authorization, and older policies are ignored. With the setting off (or its list empty) the behaviour falls back to inheritance without an error.

That row supplies the authorized list. The shipped `dsh-base` + `dsh-web-app` stack mounts it by default, and so do the profiles in this repository. Since DSH 0.2.2-rc.1 it is no longer a mount dependency: without it the opt-in still mounts and explicit selection is limited to the parent route (the lister falls back to it too), so a missing row costs the wider list, not the whole preset. On `0.3.0-rc.2` the read goes through the live `subagentModelSelection` service; a missing or disabled service keeps the omit-to-inherit path.

`chat-subagent` opts in too, so a chat session can name the child's model like the coding presets do. Its top-level catalog holds exactly the two delegation names — the four `team_task_*` tools a base-mounted Team composition can add are inherited conditional registrations, so the depth-0 allow-list hides them (per the rc.3 sources; a live 0.3.0-rc.2 run is still to be measured) — and only one of them can be called to start work, which is why its invariant reads "exactly one tool that STARTS work". Since DSH 0.2.2-rc.1 the delegation tools stay on the preset's standing plane (the opt-in no longer installs into each Agent's own layer), so every Agent inherits them; that is why the depth-0 mask allow-lists the two names (see the preset section above) instead of relying on an own-layer exemption. `chat-agent` mounts no tool row at all, so it has nothing to opt in.

`chat-subagent` differs on one point: its standing guard refuses a depth-0 `subagent` call that names neither `provider` nor `model` whenever the live Host setting authorizes at least one route, so a session that never called `list_subagent_models` cannot delegate silently on the inherited route. With no list to name — the setting off, an empty list, or a Host service this build cannot read — omission stays legal and the child inherits the parent route. The five coding presets keep the official omit-to-inherit behaviour: their delegation note asks for a named route, and nothing refuses its absence.

**Which model a child actually ran on is a terminal line.** Every delegation prints one, from `presets/shared/subagent-route-log.mjs` — mounted by these five presets — or from `chat-subagent`'s own `delegator`:

```
[I] pair-coding-agent/subagent-route-log: subagent 3f1c… route opencode-chat/deepseek-v4.1-flash
[I] chat-subagent/delegator: subagent 3f1c… route opencode-go/deepseek-v4-flash
```

The line names the route the child was created with, which is the route the call asked for or the one it inherited from the parent session; `unknown` appears only when the harness stated neither half. Top-level sessions print nothing.

**Two upstream warnings can appear around a short-lived child** and are cosmetic: `agent-registry … agent/disposed listener threw: TypeError: Cannot read properties of undefined (reading 'catch')` (the tool chains `.catch` onto a `dispose()` that may return `undefined` — the per-Agent install path the opt-in activates) and `session-projection-cache … write for "…" failed (cache stays stale)` (a fail-soft race when a fast child's handle closes before a throttled checkpoint). `TODO.md` records the sources; the child's cached session record is in fact complete.

## Design Philosophy

These presets differ from the default DSH prompt in their approach to user interaction and planning:

**Interaction Style:**

- Default DSH: Works independently with minimal user interaction
- Qwen/IFlow/Pair: Actively discusses with users, maintaining communication throughout

**Plan Mode:**

- Default DSH: Static approval process — AI produces a complete plan document, then waits for user approval
- Qwen/IFlow/Pair: Dynamic collaboration — AI iterates with the user through multiple rounds, refining the plan step by step

## Known Limitations

**Preset display text does not follow the Web UI locale.** The `name` and `description` for every preset shipped by this plugin are read from each preset's declaration and rendered verbatim by the Web UI, regardless of which UI language is selected. Only the presets shipped with DeepSeek Harness itself (`standard`, `ptc`, `minimal`, `cordis`) are localized through the harness's i18n system; community-shipped presets, including every preset in this plugin, are not. Switching the Web UI from Chinese to English will leave these presets' display text in Chinese.

This is a limitation of how the harness consumes preset metadata, not of this plugin. As of this writing the harness exposes no mechanism for plugins to register localized strings for their own presets.

## Requirements

- DeepSeek Harness **`0.3.0-rc.2` or any later `0.3.0` prerelease runtime** — the `engines.dsh` floor is `^0.3.0-rc.2`, so rc.2, rc.3 and the later 0.3.0 prereleases pass. This release is a declarative preset bundle (the pre-0.1.7 `.agent-presets` directory installer no longer exists); its 23 dependencies and two dsh peers resolve at **`0.3.0-rc.2`**, the real compatibility gate passes at runtime `0.3.0-rc.2`, and all eight checks are green. A cold start on a `0.3.0-rc.2` host — the seven presets in the picker and their per-preset tool tables — is still to be measured (`TODO.md`). On an older host — including every 0.2.1-rc and 0.2.2-rc host — the compatibility gate skips the whole bundle; update the host to `0.3.0-rc.2` first. This release is verified only against **`0.3.0-rc.2`**: on an older host a profile installs these exact rc.2 dependency copies beside the older host core, and nothing in this release was run on that mix — target rc.2.
- The subagent model-selection opt-in reads the Host's live `subagentModelSelection` service, backed by the `@deepseek-ai/dsh-tool-subagent/model-selection-settings` row when it is mounted (the shipped `dsh-base` + `dsh-web-app` stack mounts it by default); without that row selection is limited to the parent route instead of failing the mount.

## Install

```bash
dsh plugin --profile web add github:R-LEI2536/dsh-more-agent-presets
```

Restart the Web profile, then select the preset when creating a session.

The plugin is a **declarative preset bundle**: installing it adds seven `@deepseek-ai/dsh-agent-preset` declaration rows to the profile through `dsh.bundle.patch` (one per preset, in `presets/<id>.patch.yml`). The declaration rows are registered with `@deepseek-ai/dsh-agent-preset-registry` and appear in the preset picker automatically. The plugin writes nothing to the user directory — no files are copied anywhere.

## Behavior Notes

**Declarative presets (DSH 0.1.7+):**
- Each preset is a `@deepseek-ai/dsh-agent-preset` row declared in a bundle patch; `config.plugins` holds the child plugin rows (tools, prompt sections, groups with `isolate` realms, and the plugin's inline `.mjs` plugins referenced as package subpath exports under `dsh-more-agent-presets/presets/<id>/`, with assets shared by more than one preset under `dsh-more-agent-presets/presets/shared/`).
- Preset `id` values (`chat-agent`, `chat-subagent`, `codex-coding-agent`, `iflow-coding-agent`, `iflow-cre-agent`, `pair-coding-agent`, `qwencode-coding-agent`) are unchanged from previous releases, so existing session selections keep working. `chat-subagent` is the one row this bundle adds, and it is a new preset rather than a change to `chat-agent`.
- The registry retains each declaration's composition for live sessions; editing a declaration affects subsequently created Agents.

**Multi-file patch, the bundle's own row, and the root entry artifact:**
- `dsh.bundle.patch` is an **ordered list** (`cordis.patch.yml` plus one `presets/<id>.patch.yml` per preset) — the array form DSH core supports. A host composes all eight layers and, because this is a bundle, activation happens on the next start, not on hot mount.
- `cordis.patch.yml` declares the bundle's **own** loader row (`id`/`name`: `dsh-more-agent-presets`), and `index.mjs` is the no-op plugin behind it. That row is what makes the bundle visible in the running composition, and it is the shape every bundle uses for itself (`dshmarket` inserts `dsh-market` / `dshmarket`; `@deepseek-ai/dsh-web-app` inserts `web-runtime` / `@deepseek-ai/dsh-web-app`). Without it, `dshmarket`'s liveness check (`liveIncludes`) has nothing to match — the seven preset rows are named `@deepseek-ai/dsh-agent-preset` — and the plugin manager reports *"已安装，重启后生效"* on every page load, restart or not, while the presets keep working.
- Some third-party tooling only understands the string form of `dsh.bundle.patch`, and judges an installed build by its declared root entry artifact. `index.mjs` — declared through `main` and `exports["."]` and shipped via `files` — exists so that check sees a real artifact and so the row above has a plugin behind it.
- **Do not remove the self row, `index.mjs`, `main`, or `exports["."]`.** Without them the plugin manager reports the plugin as broken (*"已安装，校验未通过 / the declared entry artifact is missing"*), refuses to install or update it (*"updated build has no loadable entry"*), or shows it as permanently pending a restart — even though DSH itself loads the bundle correctly.

**Migration from ≤1.4.x:**
- Versions ≤1.4.4 copied preset directories into `$DSH_HOME/.agent-presets` (normally `~/.dsh/.agent-presets`) with a `.dsh-preset-owner.json` marker. DSH 0.1.7 no longer reads that directory, and this plugin no longer writes it.
- After upgrading, the old copied directories are inert leftovers. Remove them manually if you want a clean slate:
  ```bash
  rm -rf ~/.dsh/.agent-presets
  ```
  (Only your own `~/.dsh/.agent-presets`; nothing from another plugin or hand-authored presets should live there in the new mechanism, since presets are profile patches now.)

## Remove

```bash
dsh plugin --profile web remove dsh-more-agent-presets
```

Removing the bundle removes its patch layer, so the seven preset declarations disappear from the profile. The preset `plugins` assets installed under the profile's node_modules are removed with the package. No `~/.dsh/.agent-presets` cleanup is needed on 0.1.7+ (see Behavior Notes if you are migrating from ≤1.4.x).

## License

MIT. Some preset compositions are derived from other open source projects (see NOTICE.md).

## Contributing

Contributions are welcome! Feel free to submit issues and pull requests.
