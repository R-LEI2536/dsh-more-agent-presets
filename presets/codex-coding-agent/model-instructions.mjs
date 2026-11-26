import { readFileSync } from 'node:fs'
import { sessionModel } from '../shared/model-persona.mjs'

export const name = 'codex-model-instructions'
export const inject = ['systemPrompt']

const directory = new URL('./', import.meta.url)
let cachedTable

const questionGuidance = 'Use `ask_user_question` for user questions according to the active collaboration mode. Bundle related questions and prefer meaningful choices. Complete independent work before asking when possible; the question tool waits for a response. A skipped question is not permission. Follow the rules of the active collaboration mode for required input, and wait before dependent work.'
const skillLoadGuidance = 'Load a skill from the current available-skills catalog with the `skill` tool before applying it. Use only catalog names. Avoid re-reading skills already loaded in the conversation.'
const skillReferenceGuidance = "Resolve relative file references against the directory containing the loaded skill. Use the indicated tools to read referenced resources. The current skill catalog and loaded instructions define the supported access mechanisms."
const integrationGuidance = 'Use only tools and integrations exposed in the current session. When a requested integration is unavailable, explain the concrete limitation and continue with available capabilities when they can satisfy the request.'
const harnessGuidance = `# DeepSeek Harness tools

Use \`read\` to inspect text, \`list_directory\` to browse directories, \`glob\` to discover paths, and \`grep\` to search contents. Use \`edit\` for literal replacements and \`write\` to create or replace files. Read existing files before changing them. Use the available shell tool for commands and the job tools to collect background results.

Use \`todo_write\` to track substantial multi-step work. Keep exactly one item in progress while work remains. The active collaboration-mode instructions govern planning and questions; \`todo_write\` does not enter or exit Plan mode.

Follow applicable AGENTS.md instructions. Inspect instructions in nested directories before changing files there. The harness supplies repository instructions and runtime context separately from this behavior template.`

function readBody(file) {
  const url = new URL(file, directory)
  if (!url.href.startsWith(directory.href)) throw new Error(`Codex instructions file escapes preset directory: ${file}`)
  return readFileSync(url, 'utf8').trim()
}

export function adaptInstructions(raw) {
  let text = raw.replace(/^You are [^\n]+/, "You are Codex, a coding agent running in DeepSeek Harness. You and the user share a workspace, and your job is to collaborate until their intended goal is completely handled.")
  text = text.replace(/\n# Plugins and Apps\n[\s\S]*$/, `\n${integrationGuidance}`)
  text = text.replace(/^Open and read the skill according to its location:[^\n]*/m, skillLoadGuidance)
  text = text.replace(/^When a `SKILL\.md` file references another file or resource,[^\n]*/m, skillReferenceGuidance)
  text = text.replace(/Be mindful of whether to run validation commands proactively\.[\s\S]*?(?=\n## Ambition vs\. precision)/, '')
  text = text.replace(/^- Use the `apply_patch` tool to edit files[^\n]*/m, '- Use the `edit` tool for literal replacements and the `write` tool to create or replace files.')
  text = text.replace(/[^\n]*included with the developer message[^\n]*/g, '- The harness supplies repository instructions in context. Check nested directories for additional applicable AGENTS.md files.')
  text = text.replace(/[^\n]*functions\.(?:request_user_input_async|send_user_message_async|send_message_to_user_async)[^\n]*/g, questionGuidance)
  text = text.replace(/^- Batch independent searches and reads in one functions\.exec[^\n]*/gm, '- Batch independent searches and reads when the available tools support it. Keep dependent operations, edits, approvals and waits sequential.')
  text = text.replace(/^- When calling `functions\.exec`[^\n]*/gm, '- Run independent tool calls in parallel when supported; keep dependent operations sequential.')
  text = text.replace(/^- When you search for text or files[^\n]*/gm, '- Use `grep` to search file contents and `glob` to discover files by path.')
  text = text.replace(/^- When searching for text or files[^\n]*/gm, '- Use `grep` to search file contents and `glob` to discover files by path.')
  text = text.replace(/- When choosing visuals, generally prefer realistic images from ImageGen or image search that suit the project's style and purpose\./g, '- When choosing visuals, prefer suitable realistic images when image generation or search tools are available.')
  text = text.replaceAll('`update_plan`', '`todo_write`')
    .replaceAll('after calling `apply_patch` on them', 'after editing them')
    .replaceAll('using `apply_patch`', 'using `edit` or `write`')
    .replaceAll('terminal commands and apply patches', 'terminal commands and edit files')
    .replaceAll('the Codex CLI', 'DeepSeek Harness')
    .replaceAll('Codex CLI is an open source project led by OpenAI.', 'The Codex behavior in this preset is adapted from OpenAI Codex.')
    .replaceAll('e.g., `cat` a single file', 'e.g., reading a single file')
    .replaceAll('exec_command calls', 'shell tool calls')
    .replaceAll('the `cmd` argument', 'the `command` argument')
    .replaceAll(', or `$CODEX_HOME`', '')
    .replaceAll('skill or plugin', 'skill')
    .replaceAll('an auto-review rejection', 'an approval or tool rejection')
    .replaceAll('automatic approval review rejected the action', 'the approval or tool layer rejected the action')
    .replaceAll('approval auto-review block', 'approval rejection')
  return `${text.trim()}\n\n${harnessGuidance}`
}

export function instructionTable() {
  if (cachedTable !== undefined) return cachedTable
  const manifest = JSON.parse(readFileSync(new URL('model-instructions.json', directory), 'utf8'))
  cachedTable = {
    fallback: adaptInstructions(readBody(manifest.fallback)),
    templates: manifest.templates.map(row => ({
      models: row.models,
      text: adaptInstructions(readBody(row.file)),
    })),
  }
  return cachedTable
}

export function selectInstructions(modelId, table = instructionTable()) {
  const normalized = String(modelId ?? '').trim().toLowerCase()
  const candidates = normalized.split(/[/.]/).map((_, index, parts) => parts.slice(index).join('.'))
  for (const row of table.templates) {
    if (row.models.some(model => normalized === model || candidates.includes(model))) return row.text
  }
  return table.fallback
}

export function apply(ctx) {
  const table = instructionTable()
  ctx.systemPrompt.section({
    name: 'deployment:persona-prefix',
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
    text: context => selectInstructions(sessionModel(ctx, context?.agent), table),
  })
  ctx.systemPrompt.section({
    name: 'deployment:persona-suffix',
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX'),
    text: '',
  })
}
