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

### Pair Coding Mode (`pair-coding-agent`)

A coding assistant that works alongside the user as a pair programmer: aligns direction before each move, discusses before non-trivial edits, and waits for confirmation rather than driving the task to completion on its own. 

### Codex Coding Mode (`codex-coding-agent`)

Loads the upstream GPT-6, GPT-6.1 or GPT-6.2 behavior template for the session's selected model. Identical templates share a file; unknown models use the generic fallback. Switching models changes the next request's template. See the [model mapping](presets/codex-coding-agent/model-instructions.json) and [inspection and update guide](docs/codex-template-update.md).

A port of the open-source Codex CLI agent prompt: it states what it is about to do before each tool call, reads the codebase before editing, and drives the task to completion on its own, following Codex's planning, validation, and final-answer formatting rules. Tool names are mapped to this harness's tools (`apply_patch` → `edit`/`write`, `update_plan` → `todo_write`, `request_user_input` → `ask_user_question`), and Codex's plan-mode protocol is preserved through `exit_plan_mode`. The three Codex `input[]` blocks — `<permissions instructions>`, `<collaboration_mode>`, and `<environment_context>` — are injected as user-role messages at the head of every admitted step via three DSH `agent/pre-step` plugins (`codex-permissions.mjs`, `codex-collab-mode.mjs`, `codex-environment.mjs`), with the live sandbox / approval policy and cwd / platform / shell / date resolved from the DSH runtime. Unlike the other presets here, this one keeps Codex's autonomous posture rather than a discussion-first one.

### General Chat Mode (`chat-agent`)

A port of the official DSH 0.3.0-rc.4 `chat` preset: it mounts the same six pieces — a complete persona, the optional working-directory context (`required: false`), `latest-reminder`, a root `tool-registry-native` allowlist (`allow: [web_search, web_fetch]`), `tool-web` (`web_search` + `web_fetch`, `fetch: true`, `searchTimeoutMs: 60000`) and the `compaction-basic` / `command-compact` group — with one deliberate difference: the persona row is our `model-persona` plugin, which picks the system prompt for the current model from `presets/shared/model-personas.json` and uses it as the session's **entire** prompt (complete section, runtime context suppressed). DeepSeek models use the official chat persona verbatim, `该助手为DeepSeek，由深度求索公司创造。`. The root `tool-registry-native` allowlist restricts the session to the two web tools, so globally registered tools such as CUA stay out. There is no old `no-tools` row: the mode can search and fetch the web, and like the official chat preset it mounts no file, command or delegation tools (the shipped Web composition disables the base model-facing rows). Automatic compaction and the human `/compact` command keep long chat sessions working.

### Subagent Model Selection (`qwencode` / `iflow` / `pair` / `codex`)

The four coding presets opt into the Host's subagent model-selection surface with `modelSelection: true` and `modelDiscovery: true` on their delegation row — the same two switches the shipped `standard`/`ptc`/`cordis` presets carry since DSH 0.2.2-rc.1, where the pre-0.2.2 `modelSelectionSettings` flag was renamed and split in two. The top-level Agent then gets two things:

- **`list_subagent_models`** reports the routes this session may use. No arguments list the authorized providers, `provider` lists that provider's advertised models, and `provider` + `model` adds that model's reasoning efforts.
- **`subagent`** gains the optional `provider`, `model`, and `reasoning_effort` parameters. Omit all three and the child still inherits the parent session's model — the official default, and exactly what these presets did before the opt-in.

The authorized list is the Host's `@deepseek-ai/dsh-tool-subagent/model-selection-settings` row, i.e. the "Allow Agent to select a model for subagents" panel in the Web UI. An explicit route outside that list fails with a message naming the route (it does not list the available ones; call `list_subagent_models` for that). Since DSH `0.3.0-rc.2` the list is read from the live `subagentModelSelection` service on every call, so a settings edit applies to the next delegation in every running, restored and child Session; Sessions no longer record an authorization, and older policies are ignored. With the setting off (or its list empty) the behaviour falls back to inheritance without an error.

That row supplies the authorized list. The shipped `dsh-base` + `dsh-web-app` stack mounts it by default, and so do the profiles in this repository. Since DSH 0.2.2-rc.1 it is no longer a mount dependency: without it the opt-in still mounts and explicit selection is limited to the parent route (the lister falls back to it too), so a missing row costs the wider list, not the whole preset. On `0.3.0-rc.2` the read goes through the live `subagentModelSelection` service; a missing or disabled service keeps the omit-to-inherit path.

`chat-agent` mounts no delegation row, so it does not opt in. The four coding presets keep the official omit-to-inherit behaviour: their delegation note asks for a named route, and nothing refuses its absence.

**Which model a child actually ran on is a terminal line.** Every delegation prints one, from `presets/shared/subagent-route-log.mjs` — mounted by these four presets:

```
[I] pair-coding-agent/subagent-route-log: subagent 3f1c… route opencode-chat/deepseek-v4.1-flash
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

- DeepSeek Harness **`0.3.0-rc.2` or any later `0.3.0` prerelease runtime** — the `engines.dsh` floor is `^0.3.0-rc.2`, so rc.2, rc.3, rc.4 and the later 0.3.0 prereleases pass. This release is a declarative preset bundle (the pre-0.1.7 `.agent-presets` directory installer no longer exists); it ships no dependencies and resolves the DSH packages shipped with the host from the DSH installation. The two DSH peers are `^0.3.0-rc.2` ranges matching `engines.dsh`, the real compatibility gate passes at runtime `0.3.0-rc.4`, and all eight checks are green. A cold start on a `0.3.0-rc.4` host — the five presets in the picker and their per-preset tool tables — is still to be measured (`TODO.md`). On an older host — including every 0.2.1-rc and 0.2.2-rc host — the compatibility gate skips the whole bundle; update the host to `0.3.0-rc.2` first. This release is verified against **`0.3.0-rc.4`** by the static checks and the compatibility gate; a live host run is still pending (`TODO.md`). The two new `chat-agent` rows take effect on rc.4 and later; rc.2 and rc.3 still admit the bundle but receive the rows as extra config without effect.
- The subagent model-selection opt-in reads the Host's live `subagentModelSelection` service, backed by the `@deepseek-ai/dsh-tool-subagent/model-selection-settings` row when it is mounted (the shipped `dsh-base` + `dsh-web-app` stack mounts it by default); without that row selection is limited to the parent route instead of failing the mount.

## Install

```bash
dsh plugin --profile web add github:R-LEI2536/dsh-more-agent-presets
```

Restart the Web profile, then select the preset when creating a session.

The plugin is a **declarative preset bundle**: installing it adds five `@deepseek-ai/dsh-agent-preset` declaration rows to the profile through `dsh.bundle.patch` (one per preset, in `presets/<id>.patch.yml`). The declaration rows are registered with `@deepseek-ai/dsh-agent-preset-registry` and appear in the preset picker automatically. The plugin writes nothing to the user directory — no files are copied anywhere.

## Behavior Notes

**Declarative presets (DSH 0.1.7+):**
- Each preset is a `@deepseek-ai/dsh-agent-preset` row declared in a bundle patch; `config.plugins` holds the child plugin rows (tools, prompt sections, groups with `isolate` realms, and the plugin's inline `.mjs` plugins referenced as package subpath exports under `dsh-more-agent-presets/presets/<id>/`, with assets shared by more than one preset under `dsh-more-agent-presets/presets/shared/`).
- Preset `id` values (`chat-agent`, `codex-coding-agent`, `iflow-coding-agent`, `pair-coding-agent`, `qwencode-coding-agent`) are unchanged from previous releases, so existing session selections for those presets keep working. `chat-subagent` and `iflow-cre-agent` are removed in this release.
- The registry retains each declaration's composition for live sessions; editing a declaration affects subsequently created Agents.

**Multi-file patch, the bundle's own row, and the root entry artifact:**
- `dsh.bundle.patch` is an **ordered list** (`cordis.patch.yml` plus one `presets/<id>.patch.yml` per preset) — the array form DSH core supports. A host composes all six layers and, because this is a bundle, activation happens on the next start, not on hot mount.
- `cordis.patch.yml` declares the bundle's **own** loader row (`id`/`name`: `dsh-more-agent-presets`), and `index.mjs` is the no-op plugin behind it. That row is what makes the bundle visible in the running composition, and it is the shape every bundle uses for itself (`dshmarket` inserts `dsh-market` / `dshmarket`; `@deepseek-ai/dsh-web-app` inserts `web-runtime` / `@deepseek-ai/dsh-web-app`). Without it, `dshmarket`'s liveness check (`liveIncludes`) has nothing to match — the five preset rows are named `@deepseek-ai/dsh-agent-preset` — and the plugin manager reports *"已安装，重启后生效"* on every page load, restart or not, while the presets keep working.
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

Removing the bundle removes its patch layer, so the five preset declarations disappear from the profile. The preset `plugins` assets installed under the profile's node_modules are removed with the package. No `~/.dsh/.agent-presets` cleanup is needed on 0.1.7+ (see Behavior Notes if you are migrating from ≤1.4.x).

## License

MIT. Some preset compositions are derived from other open source projects (see NOTICE.md).

## Contributing

Contributions are welcome! Feel free to submit issues and pull requests.
