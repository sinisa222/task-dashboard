# Archivierte Claude Skills

Diese Skills wurden aus dem kuratierten Repo
[ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills)
ausgewählt und lokal archiviert, weil sie zum Stack und den Workflows von
`task-dashboard` (React 19 + Vite + Tailwind SPA, Vitest/RTL-Tests, GitHub-Actions-CI,
GitHub-Pages-Deploy, Hermes-Agent-Feature mit Claude-API) passen. Jeder Skill-Ordner
enthält eine `SKILL.md` mit einem Quellenhinweis auf das jeweilige Original-Repo.

Claude Code lädt Skills aus diesem Verzeichnis automatisch für Sessions in diesem Repo.

## Übernommene Skills

| Skill | Quelle | Warum relevant |
|---|---|---|
| [`test-driven-development`](test-driven-development/SKILL.md) | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/test-driven-development) | Test-first-Workflow, passt zur bestehenden Vitest/RTL-Infrastruktur |
| [`test-fixing`](test-fixing/SKILL.md) | [mhattingpete/claude-skills-marketplace](https://github.com/mhattingpete/claude-skills-marketplace/tree/main/engineering-workflow-plugin/skills/test-fixing) | CI führt `npm test` aus — hilft, fehlschlagende Tests systematisch zu diagnostizieren und zu fixen |
| [`review-implementing`](review-implementing/SKILL.md) | [mhattingpete/claude-skills-marketplace](https://github.com/mhattingpete/claude-skills-marketplace/tree/main/engineering-workflow-plugin/skills/review-implementing) | Setzt Code-Review-/PR-Feedback systematisch um |
| [`systematic-debugging`](systematic-debugging/SKILL.md) | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/systematic-debugging) | Ursachenanalyse bei Bugs/Testfehlern statt Symptom-Fixes (im awesome-Repo als "root-cause-tracing" verlinkt, upstream inzwischen unter diesem Namen) |
| [`using-git-worktrees`](using-git-worktrees/SKILL.md) | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/using-git-worktrees) | Isolierte Worktrees für parallele Feature-Arbeit |
| [`webapp-testing`](webapp-testing/SKILL.md) | [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills/tree/master/webapp-testing) | Playwright-basierte Browser-/E2E-Verifikation der SPA (Vitest allein deckt keine echten Browser-Interaktionen ab) |
| [`changelog-generator`](changelog-generator/SKILL.md) | [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills/tree/master/changelog-generator) | Erzeugt nutzerfreundliche Release Notes aus Commits — passt zum GitHub-Pages-Deploy-Workflow |
| [`prompt-engineering`](prompt-engineering/SKILL.md) | [NeoLabHQ/context-engineering-kit](https://github.com/NeoLabHQ/context-engineering-kit/tree/master/plugins/customaize-agent/skills/prompt-engineering) | Direkt relevant für das Hermes-Agent-Feature (`src/features/hermes/`), das Prompts/Szenarien an die Claude API sendet |

## Weitere Optionen (nicht übernommen)

Funktional überschneiden sich diese mit `webapp-testing` und wurden deshalb nicht
zusätzlich archiviert — bei Bedarf einzeln nachziehen:

- **Full-Page Screenshot** — https://github.com/LewisLiu007/full-page-screenshot
- **Playwright Browser Automation** — https://github.com/lackeyjb/playwright-skill

Für den Moment nicht relevant, da `task-dashboard` keine eigene Backend-/DB-Schicht,
keine Datenanalyse-Pipelines und keine SaaS-Integrationen jenseits der Claude-API hat:
alle Skills aus den Kategorien "Data & Analysis" (z. B. `postgres`, `CSV Data
Summarizer`), "Business & Marketing" und die 1000+ Composio-App-Automation-Skills.

Dokument-Skills (`docx`, `pdf`, `pptx`, `xlsx`, `MCP Builder`, `Skill Creator`,
`Canvas Design`, `artifacts-builder`) sind in dieser Claude-Code-Umgebung bereits global
verfügbar und mussten daher nicht separat archiviert werden.
