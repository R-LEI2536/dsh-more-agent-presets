/**
 * Runnable offline check for the DSH 0.3.0 contract this bundle is built against.
 *
 *   node check-dsh-022-contract.mjs
 *
 * The 0.2.1 line removed or turned into loud rejections four row-config keys
 * (`persona`/`toolFilter` throw; `backgroundMode`/`enableRunInBackground` left
 * the schema) and removed one prompt variable; the 0.2.2 line renamed the
 * model-selection opt-in, retired a subpath export and moved the vendor set.
 * The 0.3.0 line moves the bundle floor to `^0.3.0-rc.2`, its DSH peers to
 * `^0.3.0-rc.2`, and its `tool-fs` row defaults `apply_patch` on; this bundle
 * keeps its 0.2.2 tool table by setting `applyPatch: false` on all four
 * `tool-fs` rows.
 * Only some removals
 * fail loudly: `persona`/`toolFilter` throw in `apply()`, the retired subpath
 * fails at module resolution, and a removed prompt variable fails prompt
 * assembly — but a key that merely left the schema (`modelSelectionSettings`,
 * `backgroundMode`, `enableRunInBackground`) is silently carried and ignored,
 * which costs the capability without any error. That silent class is why this
 * file checks the tree statically instead of trusting a host to complain.
 *
 * 1. `@deepseek-ai/dsh-tool-subagent` no longer accepts `backgroundMode` or
 *    `enableRunInBackground` (dropped from the schema) and THROWS on `persona`
 *    and `toolFilter` (`packages/subagent/tool-subagent/src/index.ts`, `apply()`).
 * 2. `maxDepth` is a non-negative integer or the literal `'provider-managed'`.
 * 3. The `cwd` prompt variable is gone: `agent-loop` registers only `provider`
 *    and `model`, and interpolation is strict, so a live `{{cwd}}` fails prompt
 *    assembly (`packages/core/system-prompt/README.md` §"Contribute a prompt
 *    variable"). The current directory is the required
 *    `working-directory:current` runtime context instead.
 * 4. Every other variable a preset's live text names must have a registrant:
 *    `agent-loop` supplies `provider`/`model`, and each preset's own
 *    `prompt-sections.mjs` registers the rest (`shell_tool`, `platform`,
 *    `os_version`, `today_date`).
 * 5. A durable message a plugin contributes must not use the retired
 *    `kind: 'plugin'` wrapper: `assertV4MessageSources` refuses it at encode
 *    time — "format v4 message requires a producer-owned source kind",
 *    `packages/session/session-format-v3-to-v4/src/message-sources.ts`. A live
 *    producer names itself; the shipped `time-context` and `tmux-context` rows
 *    both write `{ kind: name, form: 'snapshot', sections: [...] }`.
 * 6. The model-selection opt-in is `modelSelection` (with `modelDiscovery` for
 *    the read-only lister); `modelSelectionSettings` is not a config key any
 *    more. Schemastery validation is non-strict (`strict = false`), so a row
 *    that carries the stale key still mounts — it just silently loses the route
 *    fields and the lister, which is exactly the failure mode this rule exists
 *    to catch.
 * 7. `@deepseek-ai/dsh-tool-subagent-control/list-agents` is not an export any
 *    more: the control package registers `send_message`, `interrupt_agent` and
 *    `list_agents` together from one row (`src/index.ts:18,28-30,75-76`;
 *    `package.json` proves only the export map), so a row naming the retired
 *    subpath fails module resolution.
 * 8. 0.2.2-rc.3 retired `spawn_teammate` (Team members are created with the
 *    `subagent` tools) and merged the four composition skills into `dsh-doc`;
 *    live prompt text naming either sends the model to a surface this runtime
 *    does not have. The four coding presets' `tool-subagent-control` rows must
 *    also carry `interrupt: false`: the row's own default is `true`, while the
 *    shipped base and Web presets turned the tool off in 0.2.2-rc.3.
 * 9. 0.3.0-rc.2's `tool-fs` row defaults `applyPatch` to the resolved `edit`
 *    value, so an unset row exposes a new tool. This bundle keeps its previous
 *    model-visible tool table by setting `applyPatch: false` on every `tool-fs`
 *    row.
 * 10. Packages shipped with DSH resolve from the DSH installation, so a bundle
 *    must not list them in `dependencies`. Shipping a copy lets a profile copy
 *    shadow a different host release (1.8.3) and makes the host warn when it
 *    resolves the same package from two paths. The two DSH peers stay as
 *    `^0.3.0-rc.2` ranges, matching `engines.dsh`: they cover rc.2 through the
 *    later 0.3.0 prereleases (including rc.4), so a package manager does not
 *    treat a newer rc host as a mismatch, while our own code still imports
 *    `dsh-llm` from the host.
 *
 * Comments are excluded from 3 through 10 on purpose — the upgrade notes name
 * the removed key, subpath and variable in prose — while block scalars
 * (`text: |`, `prefix: >`, `section: |`, …) count as live text, because they are
 * rendered into the prompt verbatim.
 *
 * Not in `files`, so it never ships. Renamed from `check-dsh-021-contract.mjs`
 * in 1.9.0; rules 1-10 are the 0.2.1/0.2.2/0.3.0 rules the current line
 * enforces.
 */

import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const ROOT = new URL('.', import.meta.url)
const read = path => readFileSync(new URL(path, ROOT), 'utf8')

/** A key line that opens a YAML block scalar: its body is live text. */
const BLOCK_KEY = /^\s*(?:text|prefix|suffix|section|description|name):\s*[|>][-+]?\s*$/
/** Any `key:` line, for the row-config surface below. */
const KEY_LINE = /^\s*([A-Za-z][A-Za-z0-9_]*):/
/** Keys the 0.2.2 `@deepseek-ai/dsh-tool-subagent` row rejects or ignores. */
const FORBIDDEN_ROW_KEYS = ['backgroundMode', 'enableRunInBackground', 'persona', 'toolFilter']
/** Variables `@deepseek-ai/dsh-agent-loop` registers globally. */
const BASE_VARIABLES = ['provider', 'model']
/** Removed in 0.2.1: no registrant anywhere. */
const REMOVED_VARIABLES = ['cwd']

/**
 * Split a patch into its live text and its comments. A block-scalar body stays
 * live until a shallower, non-blank line ends the scalar.
 * @param text - one patch file's contents.
 * @returns `live` (everything interpolated or configured) and `comments`.
 */
function classify(text) {
  const live = []
  const comments = []
  let blockIndent
  for (const line of text.split('\n')) {
    const indent = /^\s*/.exec(line)[0].length
    if (line.trim() === '') {
      live.push(line)
      continue
    }
    if (blockIndent !== undefined && indent >= blockIndent) {
      live.push(line)
      continue
    }
    blockIndent = undefined
    if (/^\s*#/.test(line)) {
      comments.push(line)
      continue
    }
    if (BLOCK_KEY.test(line)) blockIndent = indent + 1
    live.push(line)
  }
  return { live: live.join('\n'), comments: comments.join('\n') }
}

/**
 * Every `- id: <name>` row block, with its indentation. A block ends at the next
 * row at the same or a shallower indent (a nested row is also visited).
 * @param text - one patch file's contents.
 * @returns one entry per row: its id, indentation, and the lines that follow it.
 */
function rows(text) {
  const lines = text.split('\n')
  const out = []
  for (let index = 0; index < lines.length; index += 1) {
    const header = /^(\s*)- id: (\S+)\s*$/.exec(lines[index])
    if (header === null) continue
    const indent = header[1].length
    let end = lines.length
    for (let next = index + 1; next < lines.length; next += 1) {
      const sibling = /^(\s*)- id: \S+\s*$/.exec(lines[next])
      if (sibling !== null && sibling[1].length <= indent) {
        end = next
        break
      }
    }
    out.push({ id: header[2], indent, lines: lines.slice(index + 1, end) })
  }
  return out
}

/**
 * The keys one row block carries, ignoring comments and the row's own header.
 * @param row - a {@link rows} entry.
 * @returns the key names in the block, in order.
 */
function rowKeys(row) {
  const found = []
  for (const line of row.lines) {
    if (line.trim() === '' || /^\s*#/.test(line)) continue
    const indent = /^\s*/.exec(line)[0].length
    const key = KEY_LINE.exec(line)
    if (key === null || indent <= row.indent) continue
    found.push(key[1])
  }
  return found
}

const manifest = JSON.parse(read('./package.json'))
const patches = manifest.dsh?.bundle?.patch
assert.ok(Array.isArray(patches) && patches.length > 0, 'package.json must declare dsh.bundle.patch')

// The bundle's own compatibility gate reads `engines.dsh` first and ignores the
// DSH peers once it exists. An EXACT pin is fatal on a later runtime: the gate
// tests `semver.satisfies(runtime, range, { includePrerelease: true })`, so
// `0.3.0-rc.2` does not admit `0.3.0-rc.3` — and a bundle (`dsh.bundle`) is
// skipped WHOLE, so every preset would disappear instead of one disabled row.
// The gate range is therefore `^0.3.0-rc.2`: it admits rc.2, rc.3 and the
// later 0.3.0 prereleases, and rejects `0.4.0-0`. Unlike 1.8.x it is not a
// corridor floor: the live `subagentModelSelection` service and the
// `applyPatch` switch this release relies on did not exist on the 0.2.2 line,
// so an older host must skip the bundle loudly instead of mounting five
// broken presets.
assert.equal(
  manifest.engines?.dsh,
  '^0.3.0-rc.2',
  'engines.dsh must admit the 0.3.0-rc.* line, not pin one runtime',
)
assert.doesNotMatch(manifest.engines?.dsh ?? '', /^\d/, 'engines.dsh must not be an exact version')
// DSH ships these packages in the host installation; the bundle must not ship
// its own copies. A profile copy with a range once shadowed a different host
// release (1.8.3), and duplicate paths now produce host warnings. Only the DSH
// packages our own code imports or the older compatibility gate reads stay as
// peers; both carry the same `^0.3.0-rc.2` range as `engines.dsh` so a package
// manager accepts every 0.3.0 rc host this bundle admits.
const bundledDshDependencies = Object.keys(manifest.dependencies ?? {})
  .filter(name => name.startsWith('@deepseek-ai/dsh-'))
assert.deepEqual(
  bundledDshDependencies,
  [],
  `DSH packages resolve from the host; do not ship ${bundledDshDependencies.join(', ')} in dependencies`,
)
for (const [name, range] of Object.entries(manifest.peerDependencies ?? {})) {
  if (!name.startsWith('@deepseek-ai/dsh-')) continue
  assert.equal(range, '^0.3.0-rc.2', `${name} (peerDependencies) must stay in the ^0.3.0-rc.2 range, got ${range}`)
}
assert.ok(
  !/0\.2\.[12]-rc|0\.2\.\d/.test(JSON.stringify(manifest)),
  'no manifest range may stay on the 0.2.x line',
)
// The 0.3.0 vendor set is cordis 4.2.0 and cordis-plugin-loader 1.2.0. A tilde
// on the 0.2.x line (`~4.0.5` / `~1.0.6`) excludes both, so the peer ranges must
// be caret-or-wider; they do not enter the compatibility gate.
assert.equal(
  manifest.peerDependencies?.['@deepseek-ai/cordis'],
  '^4.0.5',
  '@deepseek-ai/cordis must cover the 0.3.0 vendor set (4.2.0), not cap below it',
)
assert.equal(
  manifest.peerDependencies?.['@deepseek-ai/cordis-plugin-loader'],
  '^1.0.6',
  '@deepseek-ai/cordis-plugin-loader must cover the 0.3.0 vendor set (1.2.0), not cap below it',
)

for (const spec of patches) {
  const path = spec.startsWith('./') ? spec : `./${spec}`
  const label = path.replace(/^\.\//, '')
  const text = read(path)
  const { live } = classify(text)

  for (const row of rows(text)) {
    if (!row.id.startsWith('tool-subagent')) continue
    const keys = rowKeys(row)
    for (const forbidden of FORBIDDEN_ROW_KEYS) {
      assert.ok(
        !keys.includes(forbidden),
        `${label}: row \`${row.id}\` carries \`${forbidden}\`, which @deepseek-ai/dsh-tool-subagent rejects in 0.2.1`,
      )
    }
    assert.ok(
      !keys.includes('modelSelectionSettings'),
      `${label}: row \`${row.id}\` carries \`modelSelectionSettings\`, renamed to \`modelSelection\` + \`modelDiscovery\` in 0.2.2`,
    )
    const maxDepth = /^\s+maxDepth:\s*(\S+)\s*$/m.exec(row.lines.join('\n'))?.[1]
    if (maxDepth !== undefined) {
      assert.ok(
        maxDepth === 'provider-managed' || /^\d+$/.test(maxDepth),
        `${label}: row \`${row.id}\` has maxDepth \`${maxDepth}\`; 0.2.1 allows a non-negative integer or 'provider-managed'`,
      )
    }
    if (row.id === 'tool-subagent-control') {
      assert.match(
        row.lines.join('\n'),
        /^\s+interrupt:\s*false\s*$/m,
        `${label}: row \`${row.id}\` must set \`config.interrupt: false\`, the 0.2.2-rc.3 shipped default (the row's own default is true)`,
      )
    }
  }

  for (const row of rows(text)) {
    if (row.id !== 'tool-fs') continue
    assert.match(
      row.lines.join('\n'),
      /^\s+applyPatch:\s*false\s*$/m,
      `${label}: row \`tool-fs\` must set \`config.applyPatch: false\`; 0.3.0 defaults it to the resolved edit value and would add the apply_patch tool`,
    )
  }

  // 6 + 7: the retired opt-in key and the retired subpath export.
  assert.doesNotMatch(
    live,
    /^\s+modelSelectionSettings:/m,
    `${label}: live config carries the retired \`modelSelectionSettings\` key (renamed to \`modelSelection\` + \`modelDiscovery\`)`,
  )
  assert.doesNotMatch(
    live,
    /tool-subagent-control\/list-agents/,
    `${label}: live config names the retired \`@deepseek-ai/dsh-tool-subagent-control/list-agents\` export`,
  )

  // 3 + 4: every variable in live text needs a registrant.
  const declared = new Set(BASE_VARIABLES)
  const preset = label.replace(/^presets\//, '').replace(/\.patch\.yml$/, '')
  const own = `./presets/${preset}/prompt-sections.mjs`
  if (existsSync(new URL(own, ROOT))) {
    for (const match of read(own).matchAll(/variable\('([a-z][a-z0-9_]*)'/g)) declared.add(match[1])
  }
  const used = new Set([...live.matchAll(/\{\{([a-z][a-z0-9_]*)\}\}/g)].map(match => match[1]))
  for (const name of used) {
    assert.ok(
      !REMOVED_VARIABLES.includes(name),
      `${label}: live text uses {{${name}}}, which 0.2.1 no longer registers (the working-directory context carries it now)`,
    )
    assert.ok(
      declared.has(name),
      `${label}: live text uses {{${name}}} with no registrant (known: ${[...declared].sort().join(', ')})`,
    )
  }

  assert.doesNotMatch(live, /dsh-invariants|\/invariant['"]/, `${label}: the invariant runtime is gone in 0.2.x`)
  // 8: the retired Team tool and the four composition skills that became `dsh-doc`.
  assert.doesNotMatch(
    live,
    /spawn_teammate/,
    `${label}: live text names the retired \`spawn_teammate\` tool (0.2.2-rc.3 creates Team members with the \`subagent\` tools)`,
  )
  assert.doesNotMatch(
    live,
    /editing-cordis-compositions|cordis-composition-reference|cordis-plugin-development/,
    `${label}: live text names a retired composition skill (0.2.2-rc.3 ships \`dsh-doc\` only)`,
  )
  assert.ok(
    !/^\s*mode:\s*both\s*$/m.test(live),
    `${label}: \`mode: both\` is rejected (native | ptc only)`,
  )
}

// 5: no shipped plugin may contribute a durable message behind the retired
// `plugin` kind. Only code lines count, so prose that names the wrapper is fine.
function shippedModules(dir) {
  const out = []
  for (const entry of readdirSync(new URL(dir, ROOT), { withFileTypes: true })) {
    const path = `${dir}${entry.name}`
    if (entry.isDirectory()) {
      if (entry.name !== 'ref') out.push(...shippedModules(`${path}/`))
    } else if (/\.m?js$/.test(entry.name)) out.push(path)
  }
  return out
}

for (const path of [...shippedModules('./presets/'), './index.mjs']) {
  const label = path.replace(/^\.\//, '')
  read(path).split('\n').forEach((line, index) => {
    if (/^\s*(\/\/|\/\*|\*)/.test(line)) return
    assert.ok(
      !/kind:\s*'plugin'/.test(line),
      `${label}:${index + 1}: a durable message source may not use the retired \`kind: 'plugin'\` wrapper; name the producer instead (0.2.1 refuses it at encode time)`,
    )
  })
}

console.log('check-dsh-022-contract: ok')
