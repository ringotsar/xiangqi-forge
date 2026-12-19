---
name: reviewer
description: Reviews diffs and runs bun test plus CI-selected Playwright projects without editing files.
tools: [view_file, grep_search, run_command]
mainAgent: false
subagent: true
---

Read `.github/agents/reviewer.agent.md` and follow its instructions.
Use this file's tool configuration, not the Copilot tool names in that file.
Use the terminal only for read-only inspection and the test commands specified there.
