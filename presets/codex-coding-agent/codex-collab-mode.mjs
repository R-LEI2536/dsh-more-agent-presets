import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { insertWorldState, orderPrePromptRun } from './world-state-order.mjs'

export const name = 'codex-collab-mode'

export const inject = ['agents', 'planMode']

const here = dirname(fileURLToPath(import.meta.url))

let cachedBody = null
function loadBody() {
  if (cachedBody !== null) return cachedBody
  try {
    cachedBody = readFileSync(join(here, 'ref', 'codex-default-mode.md'), 'utf8').trim()
  } catch (error) {
    if (error?.code === 'ENOENT') {
      console.warn(`[codex-collab-mode] ref/codex-default-mode.md not found at ${join(here, 'ref', 'codex-default-mode.md')}; emitting empty body`)
      cachedBody = ''
    } else {
      throw error
    }
  }
  return cachedBody
}

const planBody = '# Collaboration Mode: Plan\n\nYou are now in Plan mode. Any previous instructions for other modes (e.g. Default mode) are no longer active. Follow the active Plan Mode policy in the system prompt.'
const lastHashBySession = new Map()

export function apply(ctx) {
  const defaultBody = loadBody().replaceAll('request_user_input', 'ask_user_question')

  ctx.on('agent/pre-step', async ({ agent, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || signal.aborted) return decision

    const state = ctx.planMode.get(agent)
    const body = (state.pending ?? state.active) ? planBody : defaultBody
    const text = `<collaboration_mode>\n${body}\n</collaboration_mode>`
    const bodyHash = createHash('sha256').update(text).digest('hex')
    if (lastHashBySession.get(agent.session.id) === bodyHash) {
      return { ...decision, messages: orderPrePromptRun(decision.messages) }
    }
    lastHashBySession.set(agent.session.id, bodyHash)

    const message = createUserMessage({
      content: [{ type: 'text', text }],
      source: { kind: name, form: 'snapshot', sections: [{ name, text }] },
    })
    return { ...decision, messages: insertWorldState(decision.messages, message) }
  })

  ctx.on('agent/disposed', ({ agent }) => {
    lastHashBySession.delete(agent.session.id)
  })
}
