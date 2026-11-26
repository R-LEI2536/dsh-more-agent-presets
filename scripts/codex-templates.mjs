import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

export function loadTemplates(root = 'ref/codex') {
  const catalog = JSON.parse(readFileSync(resolve(root, 'codex-rs/models-manager/models.json'), 'utf8'))
  const templates = new Map(catalog.models
    .filter(model => typeof model.model_messages?.instructions_template === 'string')
    .map(model => [model.slug, model.model_messages.instructions_template]))
  templates.set('fallback', readFileSync(resolve(root, 'codex-rs/models-manager/prompt.md'), 'utf8'))
  return templates
}

function digest(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function templateGroups(templates) {
  const groups = new Map()
  for (const [model, text] of templates) {
    const hash = digest(text)
    const group = groups.get(hash) ?? { models: [], characters: text.length, sha256: hash }
    group.models.push(model)
    groups.set(hash, group)
  }
  return [...groups.values()]
}

export function paragraphDiff(before, after) {
  const oldParts = before.split(/\n\n+/)
  const newParts = after.split(/\n\n+/)
  return {
    removed: oldParts.filter(part => !newParts.includes(part)),
    added: newParts.filter(part => !oldParts.includes(part)),
  }
}

function requireTemplate(templates, model) {
  if (!templates.has(model)) throw new Error(`Unknown template: ${model}`)
  return templates.get(model)
}

async function main() {
  const [command = 'summary', ...args] = process.argv.slice(2)
  const rootIndex = args.indexOf('--root')
  const root = rootIndex === -1 ? 'ref/codex' : args.splice(rootIndex, 2)[1]
  if (!root) throw new Error('--root requires a checkout path')
  if (command === 'render') {
    const { selectInstructions } = await import('../presets/codex-coding-agent/model-instructions.mjs')
    console.log(selectInstructions(args[0]))
    return
  }
  const templates = loadTemplates(root)
  if (command === 'summary') {
    const selected = new Map([...templates].filter(([model]) => model === 'fallback' || model.startsWith(args[0] ?? 'gpt-6')))
    console.log(JSON.stringify(templateGroups(selected), null, 2))
  } else if (command === 'show') {
    const body = requireTemplate(templates, args[0])
    const headings = body.split('\n').filter(line => /^#{1,3} /.test(line))
    console.log(args.includes('--headings') ? headings.join('\n') : body)
  } else if (command === 'verify') {
    const base = new URL('../presets/codex-coding-agent/', import.meta.url)
    const manifest = JSON.parse(readFileSync(new URL('model-instructions.json', base), 'utf8'))
    for (const row of [{ models: ['fallback'], file: manifest.fallback }, ...manifest.templates]) {
      const shipped = readFileSync(new URL(row.file, base), 'utf8')
      for (const model of row.models) {
        if (shipped !== requireTemplate(templates, model)) {
          throw new Error(`Upstream template differs: ${model} → ${row.file}; inspect with show or diff before updating`)
        }
        console.log(`${model}: matches upstream`)
      }
    }
  } else if (command === 'diff') {
    const result = paragraphDiff(requireTemplate(templates, args[0]), requireTemplate(templates, args[1]))
    for (const [label, paragraphs] of Object.entries(result)) {
      console.log(`${label.toUpperCase()}\n${paragraphs.join('\n\n')}\n`)
    }
  } else {
    throw new Error('Usage: node scripts/codex-templates.mjs summary [model-prefix] | show <model|fallback> [--headings] | render <model> | diff <before> <after> | verify [--root <checkout>]')
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
