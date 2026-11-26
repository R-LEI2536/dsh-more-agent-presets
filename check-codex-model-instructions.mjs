import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { apply, instructionTable, selectInstructions } from './presets/codex-coding-agent/model-instructions.mjs'

const table = instructionTable()
assert.equal(table.templates.length, 5)
for (const row of table.templates) {
  for (const model of row.models) {
    assert.equal(selectInstructions(model), row.text)
    assert.equal(selectInstructions(`provider.${model}`), row.text)
    assert.equal(selectInstructions(`provider/${model}`), row.text)
    assert.equal(selectInstructions(` PROVIDER.${model.toUpperCase()} `), row.text)
  }
}
for (const model of [undefined, '', 'deepseek-v4.1-flash', 'gpt-6.3-sol', 'gpt-6.2-sol-extra', 'unrelated-gpt-6-sol']) {
  assert.equal(selectInstructions(model), table.fallback)
}
assert.equal(selectInstructions('gpt-6-astra'), selectInstructions('gpt-6.1-terra'))
assert.equal(selectInstructions('gpt-6.2-sol'), selectInstructions('gpt-6.2-astra'))
assert.notEqual(selectInstructions('gpt-6-sol'), selectInstructions('gpt-6-luna'))
assert.notEqual(selectInstructions('gpt-6.1-sol'), selectInstructions('gpt-6.1-terra'))
assert.match(selectInstructions('gpt-6-luna'), /Do not add or run tests unless the user asks/)
assert.match(selectInstructions('gpt-6.2-sol'), /full range of supported inputs/)
for (const body of [table.fallback, ...table.templates.map(row => row.text)]) {
  assert.match(body, /^You are Codex, a coding agent running in DeepSeek Harness\./)
  assert.doesNotMatch(body, /functions\.exec|request_user_input_async|send_user_message_async|send_message_to_user_async|`apply_patch`|`update_plan`|skills\.list|skills\.read|ALL_TOOLS|exec_command|CODEX_HOME|auto-review|\{\{/)
  assert.match(body, /Use `edit` for literal replacements/)
}
let selection
const sections = []
const ctx = {
  get: service => service === 'sessionProjections' ? { stateOf: () => selection } : undefined,
  systemPrompt: {
    section: value => { sections.push(value) },
    getSectionOrder: name => name === 'DEPLOYMENT_PERSONA_PREFIX' ? 100 : 1000,
  },
}
apply(ctx)
const section = sections.find(entry => entry.name === 'deployment:persona-prefix')
assert.ok(section)
assert.equal(sections.find(entry => entry.name === 'deployment:persona-suffix').text, '')
assert.equal(section.complete, undefined)
const agent = { session: {}, options: { model: 'gpt-6-luna' } }
assert.equal(section.text({ agent }), selectInstructions('gpt-6-luna'))
selection = { pending: { model: 'gpt-6.2-sol' }, lastUsed: { model: 'gpt-6.1-sol' } }
assert.equal(section.text({ agent }), selectInstructions('gpt-6.2-sol'))
selection = { pending: null, lastUsed: { model: 'gpt-6.1-sol' } }
assert.equal(section.text({ agent }), selectInstructions('gpt-6.1-sol'))
assert.equal(section.text({}), table.fallback)
const patch = readFileSync(new URL('./presets/codex-coding-agent.patch.yml', import.meta.url), 'utf8')
assert.match(patch, /id: model-instructions\n/)
assert.doesNotMatch(patch, /id: persona\n|name: codex-identity|name: codex-validating-work/)
console.log('check-codex-model-instructions: ok')
