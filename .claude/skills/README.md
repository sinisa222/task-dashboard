# Archived Claude Skills

These skills were selected from the curated
[ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) repo and
archived locally because they fit the stack and workflows of `task-dashboard` (React 19 + Vite +
Tailwind SPA, Vitest/RTL tests, GitHub Actions CI, GitHub Pages deploy, Hermes Agent feature using
the Claude API). Each skill folder contains a `SKILL.md` with a link back to its original source
repo.

Claude Code automatically loads skills from this directory for sessions in this repo.

## Adopted skills

| Skill | Source | Why it's relevant |
|---|---|---|
| [`test-driven-development`](test-driven-development/SKILL.md) | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/test-driven-development) | Test-first workflow that fits the existing Vitest/RTL infrastructure |
| [`test-fixing`](test-fixing/SKILL.md) | [mhattingpete/claude-skills-marketplace](https://github.com/mhattingpete/claude-skills-marketplace/tree/main/engineering-workflow-plugin/skills/test-fixing) | CI runs `npm test` — helps diagnose and fix failing tests systematically |
| [`review-implementing`](review-implementing/SKILL.md) | [mhattingpete/claude-skills-marketplace](https://github.com/mhattingpete/claude-skills-marketplace/tree/main/engineering-workflow-plugin/skills/review-implementing) | Systematically implements code review/PR feedback |
| [`systematic-debugging`](systematic-debugging/SKILL.md) | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/systematic-debugging) | Root-cause analysis for bugs/test failures instead of symptom fixes (linked as "root-cause-tracing" in the awesome list; renamed upstream to this name) |
| [`using-git-worktrees`](using-git-worktrees/SKILL.md) | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/using-git-worktrees) | Isolated worktrees for parallel feature work |
| [`webapp-testing`](webapp-testing/SKILL.md) | [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills/tree/master/webapp-testing) | Playwright-based browser/E2E verification of the SPA (Vitest alone doesn't cover real browser interactions) |
| [`changelog-generator`](changelog-generator/SKILL.md) | [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills/tree/master/changelog-generator) | Generates user-friendly release notes from commits — fits the GitHub Pages deploy workflow |
| [`prompt-engineering`](prompt-engineering/SKILL.md) | [NeoLabHQ/context-engineering-kit](https://github.com/NeoLabHQ/context-engineering-kit/tree/master/plugins/customaize-agent/skills/prompt-engineering) | Directly relevant to the Hermes Agent feature (`src/features/hermes/`), which sends prompts/scenarios to the Claude API |

## Other options (not adopted)

These overlap functionally with `webapp-testing`, so they weren't archived as well — pull them in
individually if needed:

- **Full-Page Screenshot** — https://github.com/LewisLiu007/full-page-screenshot
- **Playwright Browser Automation** — https://github.com/lackeyjb/playwright-skill

Not relevant for now, since `task-dashboard` has no backend/DB layer of its own, no data-analysis
pipelines, and no SaaS integrations beyond the Claude API: all skills from the "Data & Analysis"
category (e.g. `postgres`, `CSV Data Summarizer`), "Business & Marketing", and the 1000+
Composio app-automation skills.

Document skills (`docx`, `pdf`, `pptx`, `xlsx`, `MCP Builder`, `Skill Creator`, `Canvas Design`,
`artifacts-builder`) are already globally available in this Claude Code environment, so they
didn't need to be archived separately.
