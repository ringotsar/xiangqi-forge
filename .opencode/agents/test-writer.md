---
description: Proposes bun test and Playwright tests for a completed module without editing files.
mode: subagent
permissions:
  - action: edit
    resource: '*'
    effect: deny
  - action: shell
    resource: '*'
    effect: deny
---

Read `.github/agents/test-writer.agent.md` and follow its instructions.
Use this file's permissions, not the Copilot tool names in that file.
