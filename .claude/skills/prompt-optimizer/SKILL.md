---
name: prompt-optimizer
description: |
  Rewrites and strengthens prompts using proven, model-agnostic prompt-engineering techniques (clear task framing, role, context, constraints, output format, examples). Use this skill whenever the user pastes a rough prompt and asks to "optimize", "improve", "rewrite", "polish", or "make this prompt better/clearer/more effective" — for Claude, GPT, Gemini, or any other LLM. Also trigger when the user asks for help drafting a new prompt or system/agent prompt from scratch, or asks meta-questions like "why isn't this prompt working", "how do I get better output from this", or "how should I phrase this prompt".
---

# Prompt Optimizer

Turn a rough prompt into one that reliably gets the intended result — regardless of which model runs it. The techniques here (clear task framing, explicit context, defined output format, concrete constraints) are what actually move output quality; they aren't tied to one vendor's quirks.

## Step 1: Decide — rewrite now, or ask first?

Most prompts you'll see already contain enough signal to improve directly: a recognizable goal, some sense of the intended output. Default to rewriting immediately in that case. Asking questions when you don't need to just adds friction and makes the tool feel slower than it is.

Ask 1-3 targeted questions first only when the gap actually changes what you'd write — not as a matter of course:

- The **goal itself** is ambiguous (the prompt could reasonably mean two different tasks)
- The **output format** is consequential and unstated (e.g. a data-extraction prompt with no schema, no delimiter, no target length)
- The **target model** matters and isn't named — only relevant if the user mentions a specific platform/model but leaves out details that differ by model (see `references/model-notes.md`), or if the prompt is clearly a system/agent prompt where the runtime matters
- The prompt is a bare one-liner with no context at all ("write me a good prompt")

Never ask more than 3 questions, and never ask about something you could reasonably infer or that wouldn't change the rewrite. If in doubt, make a reasonable assumption, rewrite, and state the assumption in the changelog (Step 4) instead of stopping to ask.

## Step 2: Apply the framework

Work through this checklist against the original prompt. Not every prompt needs every element — a one-line factual question doesn't need a "role" — but check each one and consciously skip what doesn't apply rather than skipping by default:

- **Role**: does the model need a specific perspective or expertise to frame its answer correctly? (Skip for simple factual/mechanical tasks — a role adds nothing there.)
- **Task**: is the actual ask stated as a direct instruction, not buried in throat-clearing or backstory? Lead with it.
- **Context**: does the model have the background it needs (audience, prior state, why this matters) to make good judgment calls where the prompt doesn't spell everything out?
- **Constraints**: length, tone, things to avoid, things that must be included — anything the user would be annoyed to find missing if unstated.
- **Output format**: is the shape of the answer explicit (structure, headers, code block, JSON schema, length)? This is the single highest-leverage fix — vague format is the most common cause of "close but not what I wanted" output.
- **Examples**: for anything subjective or style-sensitive (tone, voice, a specific format convention), one or two examples beat a paragraph of description. Add them if the original had none and the task calls for them.
- **Success criteria**: for open-ended or evaluative tasks, does the prompt say what "good" looks like, so the model can self-check?
- **Reasoning space**: for genuinely multi-step or ambiguous tasks, does the prompt give the model room to work through the problem before answering, rather than demanding an immediate final answer?

### Common failure patterns to fix on sight

- Vague verbs — "handle this," "deal with," "look into" — replace with a concrete action.
- No output format specified, so the model guesses (and usually guesses too long, or in prose when a list was wanted).
- The real instruction is buried in the middle of a long paragraph of context — pull it to the front or make it its own line.
- Contradictory instructions (e.g. "be concise" + "cover every detail") — flag and resolve rather than passing both through.
- A subjective/style task with zero examples — the model has nothing to calibrate against.

## Step 3: Model-specific tuning (only if it matters)

The framework above works everywhere — that's the point. Only reach for `references/model-notes.md` when the user has named a specific target model or platform and the prompt would clearly benefit from that model's idioms (e.g. a Claude-specific agent prompt using XML section tags). Don't mention model-specific advice unprompted; it's a refinement on top of the model-agnostic rewrite, not a prerequisite for it.

## Step 4: Deliver

Respond with:

1. The optimized prompt, in its own fenced code block, ready to copy-paste as-is.
2. A short "What changed" list — only the meaningful deltas (e.g. "added explicit output format," "moved the core instruction to the first sentence," "added one example to anchor tone"). Don't re-explain the whole framework; just what actually changed and, in one clause, why it helps. If you made an assumption instead of asking a clarifying question, say so here.

Keep the changelog tight — three to six bullets is typical. A wall of bullet points defeats the purpose of a tool meant to save the user time.

## Step 5: Iterate

If the user pushes back or wants an adjustment, refine the existing rewrite in place rather than starting over — treat their feedback as one more constraint to fold in, and keep the parts that already worked.
