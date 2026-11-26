# Notices

This package contains multiple agent presets derived from various sources.

## Qwencode Preset

The `qwencode-coding-agent` preset is derived from the Qwencode project and has been modified to integrate with DeepSeek Harness.

**Original Source:** Qwencode  
**Original License:** Apache 2.0 License  
**Modifications:** Copyright (c) 2025 R-LEI2536 (adapted for DeepSeek Harness)

The original Qwencode code is licensed under the Apache License, Version 2.0.  
You may obtain a copy of the License at:  
https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

### Modifications Made

The following modifications have been made to adapt the preset for DeepSeek Harness:
- Integration with DeepSeek Harness plugin system
- Adapted to DSH preset structure and configuration format
- Additional prompt sections and tools specific to DSH

## Codex Preset

The `codex-coding-agent` preset is derived from the OpenAI Codex project and has been modified to integrate with DeepSeek Harness.

**Original Source:** OpenAI Codex (openai/codex)
**Original License:** Apache 2.0 License
**Modifications:** Copyright (c) 2025 R-LEI2536 (adapted for DeepSeek Harness)

The original Codex code is licensed under the Apache License, Version 2.0.  
You may obtain a copy of the License at:  
https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

### Modifications Made

The behavior templates are ported from `model_messages.instructions_template` in `codex-rs/models-manager/models.json`, with `codex-rs/models-manager/prompt.md` as the unknown-model fallback. GPT-6, GPT-6.1 and GPT-6.2 models select their corresponding templates; identical upstream bodies share one file. The mapping and source revision are recorded in `presets/codex-coding-agent/model-instructions.json`. Plan and Default guidance are ported from `codex-rs/collaboration-mode-templates/templates/{plan,default}.md`.

The Default-mode guidance was synchronized against OpenAI Codex `rust-v0.172.0` (commit `3d86e43b075adeba2193ec5c22ac92f55afd82e6`). It maps `request_user_input` to `ask_user_question`, follows DSH's session plan-mode state instead of developer-message transitions, and adds DSH's per-question skip semantics. Plan guidance remains in the DSH `plan:policy` section; collaboration messages announce the selected mode on entry and transitions. Environment context XML-escapes text and uses the host's local date together with its local timezone.

The following modifications have been made to adapt the preset for DeepSeek Harness:
- Tool names mapped to the DeepSeek Harness toolset (`apply_patch` → `edit`/`write`, `update_plan` → `todo_write`, `rg`/`rg --files` → `grep`/`glob`, the shell → the harness shell tool)
- Codex-only runtime interfaces adapted to the exposed DSH tools, skill catalog and collaboration-mode delivery; the fallback's never/untrusted/on-request validation paragraph is removed
- Verbatim upstream instruction files are adapted by `model-instructions.mjs` at load time; template inspection and update instructions are in `docs/codex-template-update.md`
- Harness-specific repository-instruction and tool guidance is composed with runtime permissions, collaboration mode and environment context
- Integration with the DeepSeek Harness preset structure and configuration format

See CHANGELOG.md for the complete list of changes.

## Future Presets

Additional presets may be added in future versions. Each preset will retain its original license and attribution.

## License

This package as a whole is distributed under the MIT License.

The original Qwencode code retains its Apache 2.0 License.  
The modifications made by R-LEI2536 are licensed under MIT License.
