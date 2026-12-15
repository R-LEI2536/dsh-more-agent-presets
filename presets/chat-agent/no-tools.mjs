/**
 * NOTE (1.12.0): `chat-agent` no longer mounts this plugin. It now mirrors the
 * official `chat` preset and exposes `web_search` / `web_fetch` through
 * `tool-web`; this module stays available under the bundle's `./presets/*`
 * export for profiles that explicitly opt into a no-tool composition.
 *
 * chat-agent — hide every tool this preset's agents can reach.
 *
 * TWO calls, because the tool registry has two planes and only one of them is
 * filterable from a preset.
 *
 * (1) `ctx.tools.restrict({ allow: [] })` — the INHERITED surface. A row inside
 * a preset's `config.plugins` mounts in the STANDING SCOPE the preset registry
 * creates for the revision (`@deepseek-ai/dsh-agent-preset-registry`, `activate`
 * → `createScope` + `mountPreset`), and every Agent selecting the preset is
 * parented to that same scope (`bindScopeParent(agentKey, standingKey)`). A
 * restriction registered here sits on each selecting Agent's OWN scope chain,
 * and `ToolRuntime.view()` intersects the restrictions of every layer on the
 * chain (`packages/core/tools/src/index.ts:211-218`) — an ancestor's
 * restriction reaches every scope nested inside it (`tests/scoped.spec.ts`
 * "lets an ancestor's restriction reach every scope nested inside it"). Other
 * presets keep the full host surface.
 *
 * `allow: []` rather than a `deny` list, deliberately:
 *
 *  - it needs no knowledge of which tools another bundle happens to mount
 *    (the host-plane rows on a profile — a directory lister, a memory search,
 *    `cordis_inspect_*`, `plugin_manager` — are not owned by this bundle);
 *  - an allow-list also excludes tools registered AFTER this call, where a
 *    deny-list admits every later unlisted inherited tool
 *    (`docs/subsystems/tools.md`: "A deny-only filter admits later unlisted
 *    inherited tools, while an allow-list excludes them").
 *
 * (2) `ctx.tools.guard(...)` — the Agent's OWN registrations, which no
 * restriction can reach, from any scope. `view()` builds the inherited map by
 * SKIPPING the own layer (`packages/core/tools/src/index.ts:199-227`) and
 * then overlays that layer's registrations without filtering them
 * (`:219-225`); its doc comment states the rule plainly — "A restriction
 * filters what a scope inherits … and never what its OWN layer registers"
 * (`:191-196`). The exemption exists so a delegated child keeps the
 * structured-output tool it answers through. The shipped case used to be Team:
 * in 0.2.2-rc.1 `tool-agent-team` registered its Team tools into `agent.ctx`
 * for every ordinary root agent (`roster.tryMembership()` fabricated a lead
 * membership), so plane 1 could not filter them and only this guard refused
 * them. 0.2.2-rc.3 changed that: `tool-agent-team` keeps the four `team_task_*`
 * tools and registers them as CONDITIONAL plugin-scope rows, only while the
 * caller's root Session has Team mode on (off by default, enabled from the root
 * session's model and reasoning-effort menu — `packages/team/tool-agent-team/src/index.ts:117,141`,
 * `packages/team/agent-team/src/index.ts:71,94-97`), so they are INHERITED and
 * plane 1 hides them too. The guard now stands as the backstop for a
 * third-party or host plugin that registers a tool into an agent's own layer;
 * against a name nothing registered it is inert, because the tool is simply
 * absent from the catalog.
 *
 * The guard closes that plane at EXECUTION: a monotonic denial is evaluated for
 * the calling agent's whole scope chain after `tools/pre-execute`
 * (`docs/subsystems/tools.md` "guard"; installed build
 * `@deepseek-ai/dsh-tools@0.2.0-rc.2` `lib/index.js:2915-2936`, global then
 * `chainLayers(exec.agent)`), so a name the model produces anyway is refused
 * instead of run.
 *
 * RESIDUAL, deliberate and documented in README / CONTEXT.md / CHANGELOG 1.6.1:
 * the guard hides nothing. A tool a third-party plugin registers into an
 * agent's own layer still appears in the request's tool catalog and in the
 * Tools tab, and its call returns this refusal rather than the `unknown tool`
 * an actually-filtered tool produces. Hiding the catalog too needs an
 * own-sealing restriction in DSH — `ToolRestriction` is `allow`/`deny` over
 * inherited global names only (`docs/subsystems/tools.md:163-178`) — which this
 * bundle cannot ship on its own.
 *
 * Plane 1 alone keeps the original invariant: a filtered-away tool is absent
 * from the prompt AND refuses execution, indistinguishably from a nonexistent
 * one, because one registry view feeds presentation, lookup, and execution.
 * `restrict({ allow: [] })` is legal in DSH 0.2.0 (only `{}` is rejected as a
 * no-op); if upstream later rejects an empty allow-list, switch to an explicit
 * `deny` list.
 */

export const name = 'chat-agent/no-tools'

export const inject = ['tools']

/** Reason the model reads when it names a tool the agent scope still registers. */
const NO_TOOLS_REASON = 'This session is a conversation-only preset: no tool is available. Answer in text.'

export function apply(ctx) {
  // Plane 1 — the inherited surface (global layer plus every ancestor scope).
  // The disposer is owned by the preset's standing scope: disposing the
  // revision lifts the mask with it.
  ctx.tools.restrict({ allow: [] })

  // Plane 2 — the agent's own registrations, which the restriction above cannot
  // reach (see the header). Optional API: the declared floor is
  // `^0.3.0-rc.2`, so a build without `guard()` must degrade loudly rather than
  // fail the preset composition.
  if (typeof ctx.tools.guard !== 'function') {
    // `ctx.logger`, not `ctx.get('logger')`: cordis assigns the logger in the
    // Context constructor, so it is a property rather than a provided service
    // and `get()` returns undefined for it — a warning sent that way never
    // reaches the terminal.
    ctx.logger.warn(
      'chat-agent/no-tools: this DSH build has no tools.guard(); a tool registered in the agent scope stays callable (see CHANGELOG 1.6.1)',
    )
    return
  }
  ctx.tools.guard(() => NO_TOOLS_REASON)
}
