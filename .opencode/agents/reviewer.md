---
description: Reviews diffs and runs bun test plus CI-selected Playwright projects without editing files.
mode: subagent
permissions:
  - action: edit
    resource: '*'
    effect: deny
  - action: shell
    resource: '*'
    effect: ask
---

Read `.github/agents/reviewer.agent.md` and follow its instructions.
Use this file's permissions, not the Copilot tool names in that file.
Use the terminal only for read-only inspection and the test commands specified there.
