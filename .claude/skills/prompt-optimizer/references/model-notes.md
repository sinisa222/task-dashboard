# Model-specific notes

Consult this only when the user has named a target model/platform. These are refinements on top of the model-agnostic framework in `SKILL.md`, not a replacement for it — a prompt that's clear, well-structured, and has an explicit output format already works well everywhere.

## Claude (Anthropic)

- Responds well to **XML tags** for separating distinct sections of a long prompt (`<context>`, `<instructions>`, `<examples>`, `<output_format>`) — especially useful in system/agent prompts with several moving parts.
- Give reasoning room explicitly when the task needs it ("think through X before answering") rather than assuming it happens implicitly.
- Explaining the **why** behind a constraint tends to produce better adherence than a bare imperative — Claude generalizes better from reasoning than from rigid rules.
- For agentic/tool-using prompts, be explicit about when to stop, ask for clarification, or hand back control.

## GPT (OpenAI)

- Draws a real distinction between the system/developer message and the user message — put stable instructions and persona in the system message, task-specific content in the user message.
- Responds well to markdown structure (headers, numbered steps) and to explicit JSON schemas when structured output is wanted.
- Tends to need more explicit repetition of critical constraints near the end of a long prompt (recency effect is more pronounced).

## Gemini (Google)

- Prefers direct, flat instructions over deeply nested conditional logic — break complex branching prompts into simpler sequential steps where possible.
- Responds well to explicit few-shot examples for format-sensitive tasks.
- Keep system instructions and user content clearly separated, similar to GPT.

## Open-weight / other models (Llama, Mistral, etc.)

- Generally benefit from the most explicit, least implicit prompting of the group — spell out format, length, and constraints rather than relying on the model to infer intent.
- Few-shot examples matter more here than with frontier models — include at least one when the task is anything but trivial.
