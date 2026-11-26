import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { registerHooks } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import * as instructions from './presets/codex-coding-agent/model-instructions.mjs'
import * as suppress from './presets/codex-coding-agent/suppress-harness-info.mjs'
import * as chat from './presets/shared/model-persona.mjs'

const checkout = process.env.DSH_CHECKOUT ?? process.argv[2]
if (!checkout) throw new Error('Set DSH_CHECKOUT or pass the DSH 0.2.2-rc.3 checkout path')
const load = file => import(pathToFileURL(resolve(checkout, file)).href)
const { Context } = await load('vendor/cordis/lib/index.js')
const { createScope, scopeOf, scopeTarget } = await load('packages/core/scope/lib/index.js')
const { default: SystemPrompt, renderPrompt, renderContextSnapshot } = await load('packages/core/system-prompt/lib/index.js')

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@deepseek-ai/dsh-llm') {
      return { url: pathToFileURL(resolve(checkout, 'packages/llm/llm/lib/index.js')).href, shortCircuit: true }
    }
    return next(specifier, context)
  },
})
const permissions = await import('./presets/codex-coding-agent/codex-permissions.mjs')
const environment = await import('./presets/codex-coding-agent/codex-environment.mjs')
const collaboration = await import('./presets/codex-coding-agent/codex-collab-mode.mjs')

const ctx = new Context()
try {
  await ctx.plugin(SystemPrompt, { personaPrefix: 'Deployment default.', personaSuffix: 'Deployment suffix.' })
  ctx.systemPrompt.context({ name: 'optional', order: 1, text: 'Runtime fact.' })
  const scopes = []
  await ctx.plugin(Object.assign(inner => {
    for (const name of ['codex', 'pair', 'chat', 'moving']) scopes.push(createScope(inner, { name }))
  }, { inject: ['systemPrompt'] }))
  const [codex, pair, chatScope, moving] = scopes
  const agent = { session: {}, options: { model: 'gpt-6.2-sol' } }
  const assemble = scope => ctx.systemPrompt.assemble({ scope: scope && scopeOf(scope.ctx), agent })
  const baseline = renderPrompt(await assemble())
  pair.ctx.systemPrompt.section({ name: 'deployment:persona-prefix', order: 0, text: 'Pair identity.' })
  const pairBaseline = renderPrompt(await assemble(pair))
  chat.apply(chatScope.ctx)
  const chatBaseline = renderPrompt(await assemble(chatScope))
  await codex.ctx.plugin(instructions)
  await codex.ctx.plugin(suppress)
  assert.match(renderPrompt(await assemble(codex)), /You are Codex, an agent based on GPT-6\./)
  assert.doesNotMatch(renderPrompt(await assemble(codex)), /DeepSeek Harness/)
  assert.doesNotMatch(renderPrompt(await assemble(codex)), /Deployment default\.|Deployment suffix\.|You are an AI agent powered by/)
  assert.equal(renderPrompt(await assemble()), baseline)
  assert.equal(renderPrompt(await assemble(pair)), pairBaseline)
  assert.equal(renderPrompt(await assemble(chatScope)), chatBaseline)
  assert.match(renderContextSnapshot(await assemble(pair)), /Runtime fact/)
  permissions.apply(codex.ctx.extend({
    sandboxPolicy: { resolve: () => ({ mode: 'workspace-write' }) },
    approval: { overrideOf: () => undefined, config: { policy: 'ask' } },
  }))
  environment.apply(codex.ctx)
  collaboration.apply(codex.ctx.extend({ planMode: { get: () => ({ active: false }) } }))
  assert.doesNotMatch(renderContextSnapshot(await assemble(codex)), /Runtime fact/)
  assert.match(renderContextSnapshot(await assemble(pair)), /Runtime fact/)
  const step = scope => ctx.waterfall(scopeTarget({}, scopeOf(scope.ctx)), 'agent/pre-step', {
    agent: { session: { id: `isolation-${scope === codex ? 'codex' : 'other'}`, header: { cwd: '/workspace/check' } } },
    signal: new AbortController().signal,
  }, async () => ({ kind: 'enter', messages: [] }))
  assert.equal((await step(codex)).messages.length, 3)
  assert.deepEqual((await step(pair)).messages, [])
  assert.deepEqual((await step(chatScope)).messages, [])
  assert.equal(renderPrompt(await assemble()), baseline)

  const fiber = moving.ctx.plugin(instructions)
  await fiber
  assert.match(renderPrompt(await assemble(moving)), /You are Codex/)
  await fiber.dispose()
  assert.equal(renderPrompt(await assemble(moving)), baseline)
  moving.ctx.systemPrompt.section({ name: 'deployment:persona-prefix', order: 0, text: 'Switched to pair.' })
  assert.match(renderPrompt(await assemble(moving)), /Switched to pair\./)
  assert.doesNotMatch(renderPrompt(await assemble(moving)), /You are Codex/)
  await codex.dispose()
  assert.equal(renderPrompt(await assemble(codex)), baseline)
  assert.match(renderContextSnapshot(await assemble(codex)), /Runtime fact/)
  assert.deepEqual((await step(codex)).messages, [])
  assert.equal(renderPrompt(await assemble(pair)), pairBaseline)
  assert.equal(renderPrompt(await assemble(chatScope)), chatBaseline)

  for (const file of readdirSync(new URL('./presets/', import.meta.url)).filter(file => file.endsWith('.patch.yml') && file !== 'codex-coding-agent.patch.yml')) {
    assert.doesNotMatch(readFileSync(new URL(`./presets/${file}`, import.meta.url), 'utf8'), /presets\/codex-coding-agent\//, `${file} must not mount Codex plugins`)
  }
  console.log('check-codex-preset-isolation: ok (real DSH scope and system-prompt services)')
} finally {
  await ctx.fiber.dispose()
}
