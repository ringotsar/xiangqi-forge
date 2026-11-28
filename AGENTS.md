# XIANGQI FORGE — AGENT GUIDE

Working rules for AI agents (and humans) changing this codebase.
`README.md` is the user-facing overview; this file is the contract for modifying code.

> **Keep this file true.** If your change alters a command, a directory's responsibility, a
> cross-cutting convention, or a security invariant described below, update this file in the
> same commit. Last verified for `W-17` (lot 3 of `ADR-011`: zero-scroll `100dvh`/`100dvh`
> `board` shell across all 5 modes — mobile portrait, mobile landscape `844×390`, and desktop
> `lg:` — with a single-line mobile evaluation strip, fixed ≥44 px action bar, `ModalShell`
> mobile bottom-sheet drawers, height+width calibrated board stage, and `h-dvh overflow-hidden`
> desktop shell, 2026-11-18), after a frozen Bun 1.4.4 install — `bun run typecheck` (root +
> DOM-free `packages/core`), `lint`, `format:check`, `check:jsx-literals`, `test:coverage`
> (1093/1093 across 75 files) and `build` are green. Under `ADR-020`, `G0` stays
> open: `W-18` and Linux visual baselines (`W-13`) remain ahead of the real-device Chrome
> Android retest (`G0-Android`), and real-device Safari iPhone/iPad (`G0-Safari`) is
> `BLOQUÉ` / `NON EXÉCUTÉ` (no physical iPhone). Use §3 to verify changes.

## Sub-agent Delegation

- Systematically delegate every code-exploration task involving more than two files, every error-log
  analysis, and every impact search performed before a modification to an isolated sub-agent
  (`runSubagent` / `task`).
- When several independent modules, directories or files must be inspected, always launch multiple
  sub-agents in parallel rather than reading them sequentially in the main conversation.
- Keep the main conversation limited to planning, synthesising sub-agent findings and writing the
  final code.

## 0. QUESTIONS, REQUESTS, AND UNAUTHORISED CHANGES

A single user message mixes two kinds of items. **Classify every item before touching a file**, and
keep the two apart in the reply. This section exists because an agent mixed them: it answered three
questions by changing four files, and made three decisions the user had not delegated.

**0.1 A question is not an action.** "Why does X happen?", "is it in Y?", "what do you think of
Z?" need an answer in prose. Answering never authorises a code change, not even an obvious one.
An action needs a verb directed at the agent: "put that in a constant", "add the token", "fix the
menu path". When an item could be either, **ask** — one short question beats a wrong commit.

**0.2 Reply shape: answers first, actions second.** Structure every substantial reply as:

1. **Réponses** — numbered like the user's questions, one paragraph each, no file changed.
2. **Actions** — one line per file or behaviour changed, each line naming the user sentence that
   requested it.

If the actions list is empty, write that it is empty. Never let a change appear in the answers
section as if it were a consequence of the question.

**0.3 The goal is delegated, the mechanism is not.** A request fixes *what* must be true, not *how*.
When several mechanisms are viable, present them with their pros, cons, cost and reversibility, and
then **wait**. Do not implement "the best one" and explain afterwards. Concrete precedent to keep in
mind: "the runner image is hardcoded, put it in a single constant" does **not** authorise creating a
GitHub repository variable — that moves a build input out of the repository, which is a decision
belonging to the user.

**0.4 Decisions arrive as a form, implications first.** When the answer requires the user to
*choose* — two or more viable options, each with a cost — never decide it and never bury it in a
paragraph. Two steps, in this order:

1. **Every option with its advantages and its disadvantages.** No option is proposed without both
   columns filled. Write one table row per option, with at least one real advantage and one real
   disadvantage — the cost may be time, risk, a behaviour the user loses, a maintenance burden, or a
   decision deferred. **An option with no written disadvantage is an incomplete proposal**, and an
   option with no written advantage is a straw man: both cases mean the comparison is not finished
   yet. A comparison the user has to reconstruct themselves is not an explanation.

   | Option | Advantages | Disadvantages | Reversible? |
   | :--- | :--- | :--- | :--- |
   | … | what it gives, to whom, and when | what it costs, to whom, and what it forecloses | yes / no, and at what price |

   Two limits worth stating rather than hiding: "no disadvantage found" is allowed only with the
   search that was made to find one ("nothing found in the two call sites"), and an advantage that
   applies to every option belongs to the context, not to the table.
2. **The form.** One question per decision, two to four options, a neutral label plus one line of
   description each, and room for a free answer. Two decisions never share a question. If the
   environment provides a multiple-choice prompt, use it; if not, write the same structure as a
   numbered list of questions with lettered options. The one-line descriptions carry the shortest
   honest version of each option's advantage and disadvantage, so the form alone is not misleading
   for someone who reads only it.

Naming your recommendation is allowed and useful, but it goes **in the text**, next to the
implications — never as a pre-selected option, never as the only one worded positively. A form where
one option is obviously the "good" one is not a question, it is a decision wearing a costume. If the
recommendation survives an honest disadvantages column, say which disadvantage you accept and why;
if none of the options is acceptable, say that instead of proposing the least bad one.

**0.5 Never adjust behaviour the user did not mention.** Retention periods, timeouts, retries,
video capture, thresholds, cache keys, log verbosity, cost, and any third-party configuration are
**findings to report**, not levers to pull. Give the measure, the cause, the options with pros and
cons; the change waits for an explicit "do it". "It seemed obviously better" is not a mandate.

**0.6 Facts about files are quoted, never recalled.** Do not write "it is in `wrangler.json`"
without pasting the lines. If the user says a file does not contain what you claimed, **the user is
right until the file proves otherwise**: re-read it, then state plainly which of your sentences was
wrong and why. Do not re-explain a wrong claim as if the user had misread it.

**0.7 A third-party console path is a claim that can be false.** A procedure describing Cloudflare,
GitHub, Playwright or any external UI is only valid if the path exists in the console the user is
looking at. Keep a "where to click" table, mention the old label when the UI was renamed, and when
unsure ask for a screenshot instead of composing a plausible menu. A screenshot always overrides the
documentation.

**0.8 A correction is not a new task.** "Nobody asked you to do this" requires three things and
nothing else: acknowledge it, revert it, and ask. Reverting the unrequested change is part of the
answer, not new scope.

**0.9 Scope of a request is literal.** "Check whether a helper already exists" is an investigation,
not a refactor. "Explain" is documentation, not a fix. "Explain" + "fix" are two items: do the
explanation first, then the fix, and keep them visibly separate.

**0.10 Plain language before precision.** The reader is not a CI or Cloudflare engineer, and saying
so once is not enough. State what happens **to them** — time, money, storage, risk — before how it
works. Define every technical term in the sentence where it first appears, and never use a term you
have not defined. A number is either measured (say when and how) or estimated (say "ordre de
grandeur"); never present an estimate as a measurement.

The same fact, written twice — left column is what has actually been sent, right column is what the
reader needed:

| Do not write | Write instead |
| :--- | :--- |
| « la rétention des artefacts est de 7 jours » | « GitHub supprime le rapport de test au bout de 7 jours » |
| « la clé de cache contient l'image du runner » | « les navigateurs enregistrés sont rattachés à la version d'Ubuntu ; si elle change, ils sont retéléchargés » |
| « ça expose le taux de flakiness » | « ça affiche combien de fois un test échoue alors qu'aucune ligne de code n'a changé » |
| « une action composite factorise `runs-on` » | « un fichier commun contient le nom de l'image, et les autres fichiers l'appellent » |
| « `retain-on-failure` supprime les vidéos des tests verts » | « la caméra filme tous les tests, puis la vidéo des tests réussis est jetée ; seuls les échecs en gardent une » |

When two options are compared, the table carries a column that answers « ce que ça change pour
toi ». Menu paths obey §0.7 (a screenshot overrides the documentation).

**0.11 Replies are French, and every Chinese term is glossed.** French is the language of the
**written exchange with the user**: replies to the user, commit messages, pull-request bodies and
issue texts. Most documentation is French too — the exceptions are listed in §0.11 bis. French prose
imports no English word when a French one exists (§0.10): not « cheap », « timeout », « fallback »,
« setup », « cleanup », « pool », « TTL », « LRU », « feature », « naming », « helper », « split »,
and no stacking such as « le fallback du pool en TTL ». Identifiers, command names, file paths, log
messages and code comments stay English (§8): the rule is about prose, not code. A quotation from
the user or from a tool is never translated.

| Do not write | Write instead |
| :--- | :--- |
| cheap à ré-instancier | peu coûteux à ré-instancier |
| un timeout de 10 s | un délai d'attente de 10 s |
| le fallback | le repli |
| le pool de workers | la réserve de workers |
| un TTL | un délai de rétention |
| une éviction LRU | une éviction du moins récemment utilisé |
| le setup | la configuration |
| un cleanup | un nettoyage |
| un helper | une fonction d'aide |
| le naming | le nommage |
| un split | un découpage |

Existence of a French word is not enough: a French word may be used in a meaning it does not have.
Do not invent a verb, do not stretch a technical term into ordinary prose, and do not dress a
banal idea in a scholarly word. Name the thing instead of hunting for a shorter synonym.

| Written | Defect | Write instead |
| :--- | :--- | :--- |
| « sans rien **épargner** au sien » | *épargner* means to avoid a cost, not to save a transfer; the subject is a key, not a person | « sans rien faire gagner à son propre job » |
| « sans **instrumenter** quoi que ce soit » | *instrumenter* means to fit with measuring instruments; the figurative use is developer jargon | « sans ajouter la moindre mesure » |
| « un **leg** de test » | English word imported for a meaning it does not even have in English | « un passage de tests », « un job de tests » |
| « un **run** de CI » | English word although « exécution » exists, and the document must cite `ci.yml` anyway | « une exécution de la CI » |
| « le taux de **touche** » | calque of *hit rate*; the French name is « taux de réussite du cache » | « la part des exécutions où le cache a servi » |

The test is mechanical: if the sentence translates word for word into English and keeps its
meaning, it is a calque; if the verb demands an object the dictionary does not give it, it is a
barbarism.

**Chinese is never left unglossed.** A Chinese term appearing in prose — `长将`, `长捉`, `七星聚会` —
takes its gloss at its first occurrence in the document, in this shape: `长将` (perpetual check /
échec perpétuel), then the Chinese term alone afterwards. Glossary entries live in
[`docs/reference/glossary.md`](./docs/reference/glossary.md), which is trilingual Chinese / English / French and is the
single reference for domain terms; an unglossed term is a defect in the document that introduced it.
Identifying a term is not enough: « the `长将` rule » tells a reader who cannot read Chinese nothing.

**0.11 bis Documentation is French, three exceptions.** The owner of this repository reads French
and works in French; a document is written for its reader, not for a hypothetical audience. The
exceptions are settled, not oversights:

| Document | Language | Why |
| :--- | :--- | :--- |
| `AGENTS.md` | **English** | It is the contract handed to an outside agent and quoted verbatim in tooling contexts. |
| `docs/decisions/**` | **English** | The register did not exist in French; it is cited from code and from documents in both languages, and translating it now would rewrite a record instead of adding one. |
| Root `README.md` | **English** | It is the project's public face, read before anything else by someone who does not work in this repository; the owner reads English and does not want it translated. **Settled, 2026-11-23.** |
| Everything else under `docs/**` | **French** | Procedures, architecture notes, analyses, test plans, glossaries and roadmaps are read by the owner while doing the work. |

**Translating a document is a decision, not a chore.** No translation lot is opened without a real
second reader, and a lot never covers an **analysis**: an analysis is a dated record of what was
measured and is closed at its date (§4). Re-translating it rewrites a record, which is the one thing
a record must not undergo.

**A document keeps the language it was written in.** A roadmap promoted to `docs/reference/`
keeps its French. Mixed languages inside one folder are accepted: the table above is the rule, not an
oversight. A translation replaces content only when it is asked for.

The built-in historical-games catalogue (`game-database/memorable-games-data.ts`) is **editorial
content in French**, not UI copy and not documentation (§5.3). Its future localisation is an open
decision recorded in [`docs/decisions/`](./docs/decisions/README.md), not a documentation task.

**0.12 An explanation is judged on its first reading.** A reply the user has to read twice to
understand is a defect of the author, not a misunderstanding of the reader. Re-explaining with new
words fixes nothing: the first text is what gets rewritten, shorter, with a worked example. The
complaints received — « incompréhensible », « blabla », « tu te contredis » — all came from the same
defect: a correct explanation, badly built.

* **One name per thing.** The same object keeps the same word throughout the reply and from one
  reply to the next; two words for one thing read as two things. No house term — « la note du bot » —
  is used before it has been defined.
* **Define in the sentence that uses it.** Every technical term gets its definition at its first
  appearance: « la note, c'est-à-dire l'avantage en pions que le moteur du bot attribue à la
  position ». No definition three paragraphs down, no reference back to an earlier reading.
* **Citing a TypeScript symbol means situating it.** A bare function name — `getEvaluationUpTo`,
  `drawStanceFromScore` — says nothing to a reader who has not just opened the file. Every citation
  gives, in this order and one sentence each: **the module** (what this set of files is for), **the
  file** (what it contains), **the function** (what it takes, what it returns, to what end). Only
  then the line and the excerpt. A file path is not context: say what the file does in the
  application.
* **Describe a chain once, then locate the defect on it.** When a fact crosses several components,
  write the whole chain (`App.tsx` → `EngineService` → the rule), then name the faulty link. Two
  correct statements about two different links, made without the chain, read as a contradiction —
  even when both are true.
* **The conclusion first.** First sentence = the answer. The mechanism next, line numbers last.
  Never the other way round, never drowned in a recap of the context.
* **Every number carries its unit, its side and its sign.** « 1,50 pion d'avance pour les Rouges »,
  not « −150 » and not « score cp −150 relevé sur la ligne principale ».
* **A worked example beats an abstract definition.** A rule is explained by a resolved case: « le
  bot joue Noir, la note vaut `+2`, son avantage vaut `−2`, `−2 ≤ 1,20` donc il accepte ».
* **No new fact in the last sentence.** A conclusion that brings information forces the reader to
  re-read everything before it; if the fact matters, it belongs in the first sentence.

| Do not write | Write instead |
| :--- | :--- |
| « le bot jugeait avec la note du moteur d'analyse, à travers une fonction pure » | « le bot demandait son avis au moteur d'analyse ; la règle qui traduit cet avis en décision, elle, est en TypeScript pur » |
| « le code faisait déjà la seconde option » | « le code avait déjà la règle pure, mais il lui manquait la bonne source de la note » |
| « `scoreRed` est renseigné sur la ligne principale » | « le moteur du bot annonce son avis en pions, ramené du point de vue des Rouges » |
| « ça attend une courte recherche » | « le bot réfléchit d'abord, puis répond ; sa réponse arrive donc une seconde ou deux plus tard » |
| « `handleOfferDraw` appelle `getEvaluationUpTo(ply)` ligne 279 » | « `useMatchActions.ts` regroupe les actions d'une partie (abandon, annulation, nulle). Sa fonction `handleOfferDraw` traite ta proposition de nulle : elle décide si le bot accepte. Pour cela elle demandait un avis au moteur d'analyse, par `getEvaluationUpTo(ply)` ligne 279 » |

Before sending: can the user restate the reply after **one** reading? Is a term used before its
definition? Is every cited function situated by its module, its file and its role? Do two sentences
need a third one to avoid seeming to contradict each other? If a reply is wrong, rewrite the faulty
sentence and name the error (§0.6) — never re-justify it as though the reader had misread.

**0.13 Plans are split into executable lots.** A plan split into lots must run **1 → 2 → 3 → …**
without reordering. An imposed order other than the numbering is not a split, it is a disguised
list of steps: it forces the reader to rebuild the sequence and makes each lot impossible to take on
its own.

* Number the lots in the order they can be executed, and keep to it.
* State **the only** dependency that justifies a position: « lot 3 cannot run before lot 2 because …
  ». A dependency that is not written does not exist.
* A split that demands the order 1 → 5 → 2 → 3 → 4 is wrong: rewrite it until 1 → 2 → 3 → 4 → 5 is
  executable.
* One lot = one reason to ship it (a behaviour, a risk, a measurement), not a layer of code.
* Every piece of work split this way names, for each of its lots: what changes for the user, the
  files touched, the tests to write and those to rewrite, and the lot that must come first.

Remains true without exception: a lot that touches a behaviour whose decision is **deferred** does
not anticipate it. It is written to work with the current behaviour, or it waits.

**0.13 bis A compacted conversation is announced in the reply.** When the earlier part of the
conversation has been condensed, summarised or compacted, the **first line of the next reply says
so**, in the user's language, in a single sentence:

> *Conversation compactée : je reprends depuis le résumé, pas depuis l'échange d'origine.*

Then, and in the same reply, name **what is no longer verbatim**: the exact plan the user wrote, the
sentence he used, the list of steps agreed earlier. A summary keeps the decisions; it loses the
wording, and the wording is what the user quotes back.

Why this rule exists: a compacted assistant answers *as if* it still had the original exchange. On
this repository it produced exactly the failure the rule prevents — a user asked for "the first
plan", the assistant offered three different plans in a row, each presented as the same one, and the
user had to repeat himself four times before learning that the original text was gone. An assistant
that says "I no longer have it verbatim" costs one sentence; an assistant that guesses costs the
user's whole turn.

Three consequences to apply, not to restate:

* **Never invent a quotation.** If the exact wording is not available, ask for one sentence of it,
  or say which item cannot be quoted. A reconstructed plan presented as the original is the same
  defect as a reconstructed fact (§0.6).
* **Say what survives.** A summary keeps identifiers, file paths, decisions taken and their
  consequences; it drops the user's phrasing, his examples and the order he gave. State which of the
  two you are working from.
* **After announcing it, do not restart the analysis.** The user does not want a fresh diagnosis of
  the same problem: he wants the agreed step executed.

**0.14 End-of-turn check.** Before ending a turn:

- list every modified path; next to each, name the user sentence that requested it — anything
  without one is a defect: revert it and propose it instead;
- re-read the user's message and tick **every** numbered question with an answer in the reply;
- confirm that no metric, threshold, retention or external setting moved without a matching
  request.

**0.15 Never run destructive git commands without asking.** Never run `git reset --hard` or
`git clean` (in any form, including `-f`, `-fd`, `-fdx`) without first asking the user and getting
explicit confirmation. These commands can discard uncommitted work or delete untracked files
irreversibly; if such a cleanup seems needed, explain what would be affected and wait for a clear
"go ahead".

## 1. SCOPE

**Current state (v1):** Xiangqi Forge is a **client-only SPA** for Chinese Chess (Xiangqi): board
state, rules, move generation, FEN/PGN handling, and AI analysis. Everything runs in the browser
— including the WASM Stockfish engine and the optional cloud analysis calls. The shipped app has
no backend, no auth, no database and no SSR, and stores preferences in `localStorage` only
(theme, language, engine/sound settings, sidebar state).

**This scope is a description of v1, not a permanent ban.** The product may later add a
connected mode (possibly required), paid features, user data and problem/game databases. Those
are **open directions**, not forbidden ones — they are simply out of scope until they get their
own decision. See `docs/roadmap/deferred/server-features-and-accounts.md` and `ADR-018` in
the roadmap.

* **Do not pre-wire server capabilities in a feature branch.** Adding a backend, an auth
  provider, a database, payments or SSR requires its own explicit decision (roadmap/ADR entry)
  **and** an update to this file in the same PR. Until that decision exists: do not introduce
  Next.js/SSR, Postgres/Drizzle, an auth SDK, a payment SDK, a state-management library, or a UI
  kit "for future needs".

* **Keep the door open without building the hallway.** Core logic (`xiangqi-core`,
  `pgn-parser`, engine façade) stays pure TypeScript with no React/DOM/storage imports, so it
  can later run behind an API or on a server. Route persistence through the existing storage
  modules instead of scattering new `localStorage` calls. No file, URL, schema or copy may
  present « no account, forever offline » as an architectural guarantee: offline play and local
  analysis remain a **product promise**, but the wording must not paint a future account model
  into a corner.

* **Legal follows the feature.** Any account, payment or personal-data feature updates, in the
  same change: privacy policy, terms of use (and sales terms if paid), cookie/tracker inventory,
  and the pre-publication checklist (`docs/how-to/pre-publication-checklist.md`).

## 2. STACK (WHAT IS ACTUALLY INSTALLED)

| Concern | Choice | 
| ----- | ----- | 
| Build / dev server | Vite 8 + `@vitejs/plugin-react`; SPA (`index.html` → `src/main.tsx`) | 
| UI | React 19, function components + hooks, TypeScript 5 (strict; see §8) | 
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) + `lucide-react` icons | 
| Validation | Zod 4 (settings, languages, sound settings, time controls, PGN shapes) | 
| Unit / integration tests | Vitest 5 (`happy-dom` available, used per-file) | 
| E2E | Playwright 1.65, `chromium-ui` (including axe accessibility scans) + `chromium-engine` + `mobile-chrome` + `mobile-safari`, Page Object in `e2e/pages/` |
| Static checks | ESLint (TypeScript + React Hooks), Prettier, actionlint (workflows) with shellcheck on every `run:` block |

**External runtime dependencies are exactly:** `react`, `react-dom`, `zod`, `lucide-react` (plus the
internal workspace package `@xiangqi-forge/core`, whose sole dependency is `zod`).
There is **no** `clsx`, `tailwind-merge`, `shadcn/ui`, router, or state library — do not import
or assume them. Class names are composed with template strings. Add a dependency only when the
task truly needs it, and explain why in the PR.

**Toolchain:** Bun 1.4.4 is preferred for dependencies (`bun.lock` is committed) and CI uses
Node.js 22 LTS (22.13 or later) for tooling. `npm run` scripts also work on supported Node versions.
GitHub Actions builds static assets with Bun 1.4.4 and publishes them to Cloudflare Workers.
Scripts are the source of truth (`package.json`).

> ⚠️ **`bun test` is wrong here.** That runs Bun's built-in runner, not Vitest. Use `bun run test`
> (or `npm test`).

## 3. COMMANDS & DEFINITION OF DONE

| Task | Command | 
| ----- | ----- | 
| Dev server | `bun run dev` / `npm run dev` (Vite, port 5173) | 
| Automatic Linux dev server | `bun run dev:service:install` installs a per-checkout systemd user service; the VS Code folder-open task starts it. `bun run dev:service:remove` stops and removes it. See the [README](./README.md#development-server). |
| Type-check + build | `bun run build` (runs root `tsc`, DOM-free `packages/core` `tsc`, then `vite build`); `bun run typecheck` / `bun run typecheck:core` for type-checking only | 
| Lint and format | `bun run lint`, `bun run format:check`; `bun run format` applies fixes locally |
| Workflow lint | `bun run lint:workflows` with actionlint 1.7.12 and shellcheck on `PATH` (CI fails when shellcheck is missing) |
| Unit / integration tests | `bun run test` (single run), `bun run test:watch`, `bun run test:coverage` (LCOV) | 
| E2E | `bun run test:e2e` (starts its own server on `127.0.0.1:5173`: `vite preview` in CI after a build, `vite dev` locally), `test:e2e:chromium-ui` / `test:e2e:chromium-engine` (single project; CI runs one per runner), `test:e2e:mobile` (Pixel 7 + iPhone 14 layout), `test:e2e:visual` / `test:e2e:visual:update` (Pixel 7 + iPhone 14 visual snapshots), `test:e2e:ui` (watch UI mode), `test:e2e:headed` |
| Screenshots | `bun run screenshots:generate` (`scripts/screenshots/generate-screenshots.mjs` — Playwright screenshots of the running application into `docs/screenshots/{desktop,mobile-chrome,mobile-safari}`, not versioned) |
| CI / CD (automated) | `.github/workflows/ci.yml` (7 required checks: checks, build, unit-tests, `E2E Tests (ui)`, `E2E Tests (engine)`, `E2E Mobile Tests (mobile-chrome)`, `E2E Mobile Tests (mobile-safari)`; then Alpha deploy and a post-deployment verification on pushes to `main`). A draft pull request pays `checks` and `build` only: the five heavy jobs run once, when the pull request becomes ready for review, and again on `main` only when `.github/ci/tree-guard.ts` cannot prove the merge already carries the tree the pull request had. The production bundle is compiled once in `build` and shared through an artifact, so the tests and the deployment use the same bytes. `promote.yml` manually promotes that archived build to Beta or Production, after verifying its checksum. SonarCloud runs as Automatic Analysis outside Actions, with no `SONAR_TOKEN` and no coverage import. `visual-validation.yml` is a separate, read-only manual propose/compare workflow with no deployment. See `docs/reference/ci-cd-architecture.md`. |

A change is **done** only when:

1. `bun run typecheck` is clean — the root `tsc` and the DOM-free `packages/core` `tsc`
   (no `any`-casting your way out; see §8).

2. `bun run test` is green — no pre-existing test may be deleted or weakened to make a new one pass.

3. Behaviour added or changed in the UI has a Vitest test, and a critical user flow has an E2E
   assertion. Rules/board/engine changes without tests are not accepted.

4. New user-facing text exists in **all 8** language dictionaries (§5.3).

5. No stray `console.log` debugging remains. Production builds drop `console`/`debugger`
   (`vite.config.ts`), so logging is useless in prod and misleading in dev — surface problems
   through component state/error UI instead.

6. **A roadmap chantier whose last item lands is closed in the same change.** Delivering the final
   lot means: move the plan from `docs/roadmap/current/` to `docs/roadmap/archive/`, give it its row
   in `docs/roadmap/archive/README.md`, update the tree and the three roadmap tables of
   `docs/README.md`, and make the plan's own header state the closure with the delivery commits.
   Closing is the last step of the last item, not a follow-up task someone has to remember later: a
   finished plan left in `current/` keeps claiming work that no longer exists. `docs-integrity.test.ts`
   guards the tree; nothing guards the status, which is exactly why this is written here.

### 3.1 The pre-PR gate runs once, before the pull request

**Never open a pull request without the user's explicit approval.** Everything up to it — branch,
gate, a drafted body — is part of the work; the `gh pr create` step itself waits for a clear
go-ahead in the conversation. An agent never opens one on its own initiative, however small the
change.

Not after every turn. A turn that touches a file and ends is not a release point; the moment the
branch becomes reviewable is the pull request. Run the whole gate **once, immediately before opening
or updating a pull request**:

```bash
bun run typecheck && bunx prettier --check . && bun run lint && bun run test
```

**Bun first, npm as a fallback.** The repository installs and locks its dependencies with Bun
(`bun.lock`), so `bun run` and `bunx` are the preferred way to reach every tool. Use `npm run`,
`npx` or `node_modules/.bin` **only when Bun is not installed where the work is done** — an
environment without Bun is not a reason to skip a step of the gate:

| Preferred | Same result without Bun | Note |
| :--- | :--- | :--- |
| `bun run typecheck` | `npx tsc --noEmit && npx tsc -p packages/core/tsconfig.json --noEmit` | both projects, as the script does |
| `bunx prettier --check .` | `npx prettier --check .` | |
| `bun run lint` | `npx eslint . --max-warnings=0` | |
| `bun run test` | `npx vitest run` | never `npx bun test`, and never Bun's own runner |
| `bunx vitest run <file>` | `npx vitest run <file>` | targeted run between two gate passes |

Say in the reply which column was used: a gate run through npm is still a gate, and the reader must
be able to tell how it was checked.

**`package-lock.json` is never committed.** Installing with npm writes a `package-lock.json` at the
checkout root; the repository locks its dependencies with `bun.lock` alone, and a second lock file
would drift from it. `.gitignore` keeps the file out of Git so `git add -A` cannot sweep it into a
commit: never remove that entry to commit the file, and revert any commit that contains it before
pushing.

Why each one is in the gate, and none of them is optional:

| Command | What it catches that the other three miss |
| :--- | :--- |
| `bun run typecheck` | a type error in `packages/core`, whose separate `tsconfig.json` the root `tsc` never reads |
| `bunx prettier --check .` | a line left over the width limit — CI fails on it before any test runs, and nothing else sees it |
| `bun run lint` | a React Hook dependency mistake, which compiles and whose tests may still pass |
| `bun run test` | a behaviour change with no test, and the 1 300 tests that guard the rest |

Three defects reached CI green-locally-but-red-remotely because this gate was run piecemeal with
`npx` and without Prettier. The gate costs about a minute; a red pull request costs a review round.

Between two runs of the gate, verify only what the change can break: `bunx vitest run <file>` (or
`npx vitest run <file>` without Bun) for the files touched, and nothing else. Do not re-run the four
commands after every edit.

Run `bun run lint` and `bun run format:check` before pushing. GitHub Actions runs both and
`bun run lint:workflows` in `checks`, without modifying files. Anything under `.github/**` must
stay shellcheck-clean: actionlint hands every `run:` block to shellcheck, and a missing
shellcheck fails the job instead of skipping the lint. To avoid that CI failure, run
`bun run format` (or enable format-on-save in your editor through `.vscode/settings.json`) before
pushing your commits.

On pull requests to `main`, CI skips Playwright only when the full diff edits ordinary comments in
existing application `.ts` files and the production bundle is unchanged. Static checks and Vitest
still run. Pushes to `main` that trigger CI retain the full pipeline.

## 4. REPO MAP

```
packages/
└── core/                         # @xiangqi-forge/core — pure TS domain package (no DOM/React/Node/Worker/storage)
    ├── tsconfig.json             # Strict non-DOM typecheck (lib: ["ES2022"])
    ├── env.d.ts                  # Minimal portable WHATWG ambient contracts (fetch, URL, AbortController)
    └── src/
        ├── xiangqi-core/         # Pure rules/board/game/FEN/termination + canonical piece material values
        ├── pgn-parser/           # PGN tokenizer → move tree → notation
        ├── pgn-export/           # Pure PGN serializer (exportXiangqiPgn)
        ├── time-control/         # Pure clock state, presets & Zod schemas
        ├── i18n/                 # default dictionary + on-demand loaders, formatters, lookupTranslation
        ├── engine/               # Pure UCI parser/evaluation, safe URLs, settings schemas, fallback, Elo, opponent-level, cloud providers
        ├── solo-game/            # Bot difficulties & personas
        ├── game-mode/            # Five modes, declarative ANALYSIS_AID_DEFINITIONS, pure player/clock display
        ├── game-review/          # Move classification, accuracy scoring & structured ReviewExplanationCode
        ├── game-database/        # Pure GameCatalog & sample-game adapter (no unverified editorial data)
        └── utils/                # Only the pure helpers shared across packages *and* CI scripts
                                 #   (trimTrailingSlashes: linear-time, used by engine/safe-url.ts
                                 #   and scripts/ci/verify-deployment.ts). Subpath: @xiangqi-forge/core/utils

src/
├── App.tsx                       # Web layout + state coordinator (keep it thin; extract hooks)
├── tests/                        # ALL Vitest suites (covering both packages/core and src/)
└── modules/
    ├── xiangqi-core/             # Web hook (useXiangqiGameSession) + re-exports from @xiangqi-forge/core/xiangqi-core
    ├── engine/                   # Web Worker provider, EngineService, OpponentEngine, localStorage settings, useEngineAnalysis
    ├── pgn-export/               # Browser Blob download & usePgnExport hook + core serializer re-export
    ├── app-shell/                # Composition root: screens (HomeScreen, SetupScreen, Sidebar, SetupRoute), board workspace, shared modals & PGN windows
    ├── board-ui/                 # Board SVG, stateless drawing, pointer-gesture hook, pieces, controls, themes (never imports a game module)
    ├── game-mode/                # Mode controllers/hooks, modals & Lab UI + core re-exports
    ├── solo-game/                # Solo game panel & game-over modal + core re-exports
    ├── time-control/             # useGameClock hook + core clock re-exports
    ├── game-review/              # GameReviewPanel UI + core review re-exports
    ├── game-database/            # Web-only memorable-games-data (quarantined per provenance.md §4), GameDatabase & modals
    ├── audio/                    # Procedural Web Audio SFX (no audio assets)
    ├── preferences/              # The single preference inventory (registry, contract, storage) — see §5.5
    ├── keyboard/                 # Shared guards for global keyboard shortcuts (text entry, open dialog)
    ├── i18n/                     # LanguageContext, dictionary loader (prefetch-then-swap), flag SVGs
    ├── theme/                    # Light/dark & board/piece theme context
    └── ui-primitives/            # Dialog shell (ModalShell) + player colour tokens: the leaf module

assets-src/                       # Source images and their provenance record — never served, never built
└── home-backdrop/                # 7 PNG sources of the home backgrounds + PROVENANCE.md (SHA-256 per asset)

```

| Path | Rule | 
| ----- | ----- | 
| `packages/core/*` | **Pure portable TypeScript (Vite + Metro).** Import via `@xiangqi-forge/core/<subpath>`, never cross-package relative paths. Zero React/RN, DOM (`window`, `document`, `localStorage`, `Worker`, `Blob`), Node builtins, or bundler-specific APIs (`import.meta.glob`, `require.context`); guarded by `packages/core/tsconfig.json` and `src/tests/module-boundaries.test.ts`. |
| `assets-src/*` | **Sources, not shipped.** Images kept for their provenance record (the `PROVENANCE.md` next to them is the evidence, SHA-256 included); nothing here reaches `dist/`. The served versions live in `public/images/`. Moving a source here, or adding one, means updating its fiche in the same change — `docs/reference/provenance.md` §2. |
| `public/*` (outside `engine/`) | **Served verbatim.** Vite copies this folder into `dist/` as is: a 3 MB PNG left here is 3 MB in every deploy, asked for or not. Keep only what the application requests; sources go to `assets-src/`. |
| `public/engine/*` | **Third-party, do not edit.** Minified Emscripten glue, prebuilt `.wasm`, plain-JS worker. Excluded from Sonar and from `tsc`. | 
| `scripts/*` | Four isolated subdirectories, listed in `scripts/README.md`: `scripts/dev/` for the optional Linux development-server user service; `scripts/fairy-stockfish/` for the offline WSL/Linux Fairy-Stockfish WASM + GPLv3 source toolchain (never in `dev`/`build`/CI); `scripts/ci/` for repository checks and CI helpers (`check-jsx-literals.mjs` via `bun run check:jsx-literals`, `generate-coverage-summary.mjs` via `bun run coverage:summary`, `generate-design-system-rules.mjs` for the local design reference's browser copy of move rules, and `verify-deployment.ts`, the post-deploy verifier run under Bun with **no install** via `packages/core/src/utils/`); and `scripts/screenshots/` (`generate-screenshots.mjs` via `bun run screenshots:generate`, capturing Playwright screenshots of the running application into `docs/screenshots/{desktop,mobile-chrome,mobile-safari}`, which are not versioned). |
| `e2e/pages/XiangqiPage.ts` | Page Object; the single place to update when selectors change. | 
| `e2e/*.spec.ts` | Playwright feature specs; `accessibility.spec.ts` uses axe for the analysis board and engine settings dialog; `license.spec.ts` preserves the GPL source offer alongside the proprietary application notice (`chromium-ui`). |
| `e2e/support/engine-traffic.ts` | Records the messages exchanged with the engine workers, analysis and opponent apart, so that `engine-analysis.spec.ts` can compare the display with what the real analysis engine reported. |
| `docs/` | Organised on **Diátaxis** (adapted): `docs/reference/` (what the system is), `docs/how-to/` (how to do X), `docs/explanation/` (why it is so), `docs/tutorials/` (learning by doing; one lesson, `premiere-analyse.md`). Two folders sit outside the grid on purpose: `docs/decisions/` (immutable, so not revisable like explanation) and `docs/roadmap/` (planning, which documents nothing — a plan never owns a fact). `docs/screenshots/` holds generated screenshots of the real UI, not documentation and not design mockups; the PNGs are gitignored and only its `README.md` is tracked. `docs/README.md` is the charter and the index; every folder under `docs/` must appear in its tree, and `src/tests/docs-integrity.test.ts` fails when one does not. |
| `.github/ISSUE_TEMPLATE/` | Two issue templates — a bug and a friction or idea — plus `config.yml`, which disables blank issues. An issue records a **symptom**: a reproduction, an observation, options considered. It never records a plan: identifiers (`W-`, `C-`, `P-`, `N-`, `R-`), acceptance criteria and measured statuses belong to `docs/roadmap/`, and `src/tests/issue-templates.test.ts` fails when a template title looks like one. When an issue is understood and accepted, it becomes a roadmap line and closes with a link to the commit. |
| `docs/decisions/` | The **single decision register** (`README.md`): every `ADR-<nnn>` with its status, date and reasoning state, the template of a decision file, the repository's identifier prefixes (`C-`, `W-`, `N-`, `P-`, `R-`, `M-`, `G`, `F`, `WA-UX-`, the checklist prefixes) and the migration map from the former `D<n>` identifiers. A decision never lives in a roadmap: the roadmap is rewritten, a decision is not. |
| `docs/reference/engine-boundary.md`, `game-course.md`, `game-modes.md`, `board-commands.md`, `session-wiring.md` | How five subsystems actually work today (engine instances, course of a game, modes, board surfaces, `App.tsx` sessions). Each one **used to be the §5.x section here**: the section keeps the instructions, these files keep the description. When a §5.x summary and its reference file disagree, the file is wrong only if the code changed — check the code first. |
| `docs/reference/settings-taxonomy.md` | The **nature** of each setting: `portable` preference, `device` preference, parameter frozen when a game starts, or session state, plus the decision table for classifying a new one. Values, keys and defaults stay in the code files it names (§5.5): never copy a default into it. |
| `docs/reference/glossary.md` | Trilingual Chinese / English / French domain glossary (rules, pieces, geometry, ECCO openings, classical studies), the reference for every Chinese term used in prose (§0.11). A new Chinese term adds its row in the same change. |
| `docs/how-to/` | `mobile-test-plan.md` is the shared protocol; `web-android-test-plan.md` and `web-safari-test-plan.md` own platform-specific manual procedures and per-build execution logs (§6). Their `D1`–`D7` are **test devices**, never decisions. |

Each module exposes a barrel `index.ts` (`export * from './…'`); import from the module root,
not from deep file paths, when crossing module boundaries. Two modules have none, and for a
reason: `board-ui` is a drawing library whose files are its interface, and `app-shell` is the
composition root that assembles the others.

Five rules keep that graph sound, and `src/tests/module-boundaries.test.ts` fails when one
breaks. `ui-primitives` imports no application module: it holds the dialog shell and the
player colour tokens, so that a dialog can be drawn without knowing the board. `board-ui`
imports no game module at runtime — it draws, it does not decide. `game-mode`,
`game-review`, `solo-game` and `pgn-export` import nothing from `board-ui`, not even a type.
`preferences` imports only `zod`, `@xiangqi-forge/core/*` and its own files: it is the
inventory every other module reads, so it must stay a leaf (the sound and theme-mode
contracts it describes live there, in `sound-settings.ts` and `theme-mode.ts`, and the audio
and theme modules re-export them). No runtime import cycle exists at all — neither between
two module folders nor inside one; type-only imports are ignored here, since they vanish at
compilation and cannot deadlock initialisation.

Within `board-ui`, `board-drawing.tsx` owns the stateless hand-drawn path helper, river
lettering/fish, and margin doodles. `BoardGrid.tsx` composes the background, board lines,
river, palaces and markers; `BoardHighlights.tsx` owns check/move/selection/legal-target
highlights and the PV arrow; `BoardCoordinates.tsx` owns the row/column labels.
`useBoardDrag.ts` owns pointer gesture state, mouse/touch thresholds, SVG pointer capture,
delayed-click suppression, magnetic snapping and the preview model. `XiangqiBoard.tsx`
owns perspective-aware coordinate conversions, shared SVG definitions, the stable piece
registry (including horse animation), interactive hit targets, pieces, drag *rendering*
and all public re-exports. It passes geometry to the three drawing layers and the hook;
keep their order below targets/pieces (except coordinates above pieces) and retain every
E2E `data-testid`. Do not put move-rule validation in the hook: it only filters against
the provided legal destinations. Keep decoration free of game state.

`PieceView.tsx` owns the animated, interactive wrapper; `PieceArtwork.tsx` owns the static
SVG disc, rim, lettering and icons shared with `MiniPieceToken`. Do not reimplement captured
piece artwork or infer icon mode from the optional `iconSet` (the default chess icons have
no explicit set). `CapturedPiecesCompartment.tsx` must wrap identity, clocks and captured
pieces within the available board width, including multiplier badges. Never hide page
overflow to disguise clipped captures; `mobile-layout.spec.ts` checks the contents as well
as document width after captures, with long names and both board orientations.

The board-side player identities and clock badges are derived in the pure
`game-mode/player-display.ts` from session data and already-localized labels;
`game-mode/usePlayerDisplay.ts` is its small React/i18n adapter. Keep that
presentation logic out of `App.tsx` and do not import `board-ui` into the pure
projection. The app shell wires the hook after the game session and mode controller.

## 5. CROSS-CUTTING RULES

### 5.0 UI/UX design reference

[`docs/reference/design-system.html`](./docs/reference/design-system.html) is the reference for
the application's design. Consult it and follow its applicable rules whenever a task concerns the
user interface or user experience, including design proposals and implementation.

### 5.1 Core purity

`xiangqi-core` (board, coordinates, rules, game, termination, FEN) must stay **framework-agnostic**:
no React, no DOM, no `window`/`localStorage`, no network. Return values, not side effects. The one
hook in the module (`useXiangqiGameSession`) is the only place allowed to touch React state, timers
(`setInterval` for the play-out loop) and the clock — keep everything it calls pure. This is what
makes the rules testable in the Node Vitest environment.

Invariants that must keep working (each has tests — extend them, don't bypass them): palace
bounds, horse leg, elephant eye, cannon screen, soldier river promotion, flying general, and
self-check illegality.


### 5.2 Engine boundary

**Two engine instances, one job each, one rule between them: nothing crosses.** `engineService`
analyses (display, game review, the bot's draw decisions); `opponentEngine` picks the bot's moves in
`humanVsBot`, `lab` and `botVsBot`. Each owns its workers, options and search queue. Never route a
bot's move through `EngineService`, nor an analysis through `OpponentEngine`; nothing the opponent's
instance reports may reach the display. Do not move the URL allowlists out of `safe-url.ts`; do not
port `public/engine/engine-worker.js` to TypeScript.

**A failure degrades, it never crashes.** Retire a failed worker, release its queue, ignore its late
messages, and never disable a healthy worker because an older search failed. **An evaluation belongs
to the position named by its `fen` field**, never to what is on screen when it arrives. **A completed
analysis is never searched twice**; an interrupted one, a fallback result and a local stand-in for a
cloud provider are never remembered. Any new way of ending or redirecting a search keeps those two
distinctions (the cache in `engine-service.ts`, the display rules in `analysis-display.ts`).

**A bot's strength is its search settings**, one set per bot in `BOT_DIFFICULTY_PRESETS`; a bot's
pace is `minMoveDelayMs`. To change a bot, change its values there — never add a strength rule to the
façade or the controller, and never make a difficulty depend on an option only one engine has.

The modules, the degradation paths, the four analysis modes, the mobile limits, the display rules,
`ANALYSIS_AIDS` and the reasoning behind each of these invariants are described once, in
[`docs/reference/engine-boundary.md`](./docs/reference/engine-boundary.md) — read it before touching
the engine, and update it in the same change.


### 5.3 i18n — mandatory

* `SUPPORTED_LANGUAGES` = `fr, en, de, es, ru, zh-CN, zh-TW, vi`. The language of a visit is
  the visitor's saved choice, otherwise the first supported language the browser declares,
  otherwise `DEFAULT_LANGUAGE` = **`en`** (`packages/core/src/i18n/language-detection.ts`).
  Detection never runs over a stored choice, and a detected language is **not** saved, so a
  changed browser language is followed on the next visit. `loadStoredLanguage()` returns `null`
  rather than a default, so "never chose" stays distinguishable from "chose the fallback".

* `TRANSLATIONS` is typed `Record<SupportedLanguage, TranslationDictionary>`, so `tsc` fails if a
  dictionary is missing a key — but it **cannot** detect a wrong/machine-garbled translation.
  Add a real translation to all 8 entries, not an English fallback.

* **Only one dictionary ships with the application.** The entry chunk carries
  `DEFAULT_DICTIONARY` (English) and the seven others are chunks downloaded on demand
  (`packages/core/src/i18n/dictionary-loaders.ts`, `src/modules/i18n/dictionary-loader.ts`).
  Therefore: the aggregate `TRANSLATIONS` is reachable only through
  `@xiangqi-forge/core/i18n/dictionaries` and is **banned from `src/`** outside tests — a test in
  `module-boundaries.test.ts` fails otherwise. Never resolve a language to a dictionary inside
  `packages/core`: a function that reads `TRANSLATIONS[language]` drags all eight back in. Take the
  dictionary as a parameter, the way `formatReviewExplanation` and `generateGameReview` do.
  A language switch keeps the current language on screen until the new dictionary has arrived,
  ignores a stale answer, and persists the choice only once it can be honoured. The crash screen
  (`board-ui/ErrorBoundary.tsx`) reads the cache synchronously: stored language if loaded, English
  otherwise — never a promise.

* Every user-visible string goes through the translation hook; no literals in JSX, `aria-label`,
  `title`, or `placeholder`. Keys live in `i18n/types.ts` (interface) + `i18n/translations.ts`.

* New UI text after a change is the most commonly missed step in this repo — check it explicitly.

* A missing key never falls back to another language. In development `t()` returns `⚠<path>` (and
  warns in the console); in production it returns the raw path. Assert both via the provider-free
  `useI18n()` fallback (see `i18n.test.ts`).

* Editorial French content is allowed only in `game-database/memorable-games-data.ts` (the built-in
  historical-games catalog), which is documented in the module header and is not UI copy; it is
  not localized and is not covered by `TranslationDictionary`. Annotating it per language is a
  separate chantier. Everything else user-visible goes through `t()`.

### 5.4 E2E selector contract

\~100 `data-testid` attributes are consumed by `e2e/pages/XiangqiPage.ts`. Renaming/removing a
testid is a breaking change: update the Page Object in the same commit. Specs also use
`getByRole`/`getByLabel`, so keep accessible roles/labels intact.

`board-area`, `evaluation-bar`, `evaluation-graph`, `engine-best-move-arrow` and
`engine-status-bar` also carry `data-*` attributes (`data-fen`, `data-ply`, `data-score-red`,
`data-evaluated-fen`, `data-evaluations`, `data-uci`, `data-searching`) read by
`XiangqiPage.captureAnalysis()`; treat them as part of the same contract. `evaluation-bar`,
`evaluation-graph` and `engine-best-move-arrow` are absent from the DOM in `humanVsBot` and `humanVsHumanLocal`
(§5.2), `engine-status-bar` is absent there and in `botVsBot`, and in `lab` each of the four
is present exactly when its switch `lab-aid-<aid>` (`role="switch"`, `aria-checked`) is on.

### 5.5 Persistence

Read stored values defensively (try/catch + schema check + default) — corrupted or absent
`localStorage` must never throw at startup; see `i18n-context.tsx`, `audio-service.ts`, and the
theme pre-loader in `index.html`. Reuse existing keys (`xiangqi-forge_*`, `xiangqi_*`); the app
currently uses both namespaces, so don't invent a third.

Every stored preference is declared in `src/modules/preferences/registry.ts` with its `id`,
`scope` (`portable` = what a future profile could carry: language, theme, board appearance,
coordinates, the mute flag; `device` = what describes this installation only: output volume,
engine threads/hash and custom URLs, desktop layout, analysis banner), `storageKey`, `version` and `default`. Feature modules keep
their own `load*`/`save*` helpers but delegate to `loadPreference`/`savePreference`, so the
storage plumbing and the fallbacks live in one place (`contract.ts` +
`preference-storage.ts`). Do not add a `localStorage.getItem('<literal>')` in a feature module:
export the key from the registry entry instead, and keep the historical key readable through
`legacyKeys` when a family is renamed. The pre-paint theme script in `index.html` is the one
hand-written reader; a test keeps it aligned with `THEME_MODE_PREFERENCE`.

**A setting is not always a preference.** Before adding one, decide which of the four natures it
has — see `docs/reference/settings-taxonomy.md`: a preference (portable or device), a parameter
frozen when a game starts (side, bot difficulty, cadence, simulation pace), or session state (board
orientation, open panels, lab aid switches). Getting this wrong is a visible defect, not a naming
quibble: a start-of-game parameter treated as a preference changes the running match under the
player, and a preference treated as session state vanishes on reload. Three rules follow, and each
has already been broken once: a draft on the setup screen is not an effective match configuration;
the board never offers a "next game" form; a frozen value is not unfrozen by a global setting —
changed engine threads/hash apply to the *next* match, never to the running search (§5.7).

### 5.6 Vite / build invariants (do not remove)

* `server.headers` sets `Cross-Origin-Opener-Policy: same-origin` and
  `Cross-Origin-Embedder-Policy: require-corp` — required for the threaded WASM engine
  (SharedArrayBuffer). Removing them silently breaks analysis.

* `worker.format: 'es'`; the engine worker is served from `public/`, not bundled.

* Prod build sets `sourcemap: false`, `minify: 'esbuild'`, and drops `console`/`debugger`.

* Vite keeps the loopback hosts accepted by default. Optional proxy/LAN hostnames are
  opt-in through `DEV_ALLOWED_HOSTS` and `PREVIEW_ALLOWED_HOSTS` (comma-separated);
  bind with `0.0.0.0` when needed, but do not commit a sandbox-specific wildcard.


### 5.7 Course of a game

**A move's meaning is a pure function of `game-mode/`, never an inline branch in a hook**: add an
ending, a result or a header to `game-flow.ts` / `game-records.ts` / `bot-move.ts`, and never build a
`GameResult` by hand. A result carries a machine `terminationCode` and optional `terminationParams`,
never a pre-rendered sentence. **Undo restores the clock before changing the PGN**; **a new bot game
leaves through `useMatchSetup`**; **a bot move found early is held by a timer owned by
`useBotRequestGate`**, never by a `setTimeout` left in the scheduler, so a pause, a restart, a flag, a
mode change or an unmount settles it at once. **Resignation is asked before it is applied**, and the
question is a UI state, never a pause: the clock keeps running under it.

The hook order (which is a dependency constraint, not a preference), what survives a same-tick
action, the clock rules of an untimed session and the `TerminationCode` list live in
[`docs/reference/game-course.md`](./docs/reference/game-course.md).


### 5.8 Game modes

`GameMode` (`game-mode/types.ts`) has five values: `analysis`, `humanVsBot`, `humanVsHumanLocal`, `botVsBot` and
`lab` (the laboratory). Adding one means a `GAME_MODES` entry, the two turn `switch`es, the
sidebar entry, `GameModeSelector`, `InterruptGameModal` and the `ui.sidebar.mode*` strings.

* **A solo game is two modes, one game.** `humanVsBot` and `lab` unfold the same
  way (one colour each, the bot answers every move, results told as `human` / `bot`, undo
  by pairs of moves, lobby before the game). Anything about the course of such a game tests
  `isSoloMode(mode)`, never `mode === 'humanVsBot'`. `startSoloGame` and `setupSoloLobby` stay
  in whichever of the two is on screen; called from another mode, they open the one of the last
  such game.
* **They differ by the opponent.** `opponentDifficultyInMode` (`game-mode/opponent-choice.ts`, pure)
  is the single place that says which bot a mode plays: the custom bot in `lab`, the difficulty the
  player picked among the bots everywhere else (`botVsBot` included). The controller keeps the
  picked difficulty while the laboratory is on screen. `SoloGamePanel` is the panel of both:
  `opponentChoice="difficulties"` offers the bots, `"settings"` shows the custom bot with its search
  settings and the button that opens `CustomDifficultyModal`.
* **The custom bot plays in the laboratory only.** The difficulties a player picks from are the four
  of `BOT_PRESET_DIFFICULTIES` (type `BotPresetDifficulty`); `custom` is a difficulty (`BotDifficulty`) but
  cannot be picked, so the types refuse `setBotDifficulty('custom')`. `humanVsBot` shows no search
  setting of the opponent: do not add one there, add it to the laboratory. Its one
  opponent-related choice is the minimum response delay (`ResponsePaceSelect`,
  `setSoloResponsePaceMs`), which only paces a move the bot already found and is stored with
  the solo snapshot; the simulated preparation shares one such delay between both sides.

* **A running match keeps the opponent it started with.** The engine build, thread count and hash
  size of a solo bot are read once, when the match starts or when a saved match is resumed
  (`soloResourcesRef`, `opponentResourcesFrom`), then reused for every search of that match. Applying
  new engine settings — or switching to a remote provider — therefore changes the *next* match, never
  the bot already playing: reconfiguring threads or a hash table under a live search would invalidate
  it. A restored match keeps the engine build saved with its snapshot but re-freezes the resources from
  the settings in force at resume time. A simulation freezes the same way, per side (`simulationRef`).

* **The laboratory has an analysis side.** `LabAnalysisPanel` names the analysis engine, opens
  its settings (the same `EngineSettingsModal` as everywhere) and holds the four switches. It
  stays on screen before, during and after the game.
* **The engine settings dialog asks for the engine, nothing else.** `EngineSettingsModal` pins
  the choice of the engine (`engine-choice`, `engine-mode-<mode>`). Every other setting
  (`engine-setting-multipv|depth|search-time|threads|hash`) and the strength estimate
  (`engine-elo-*`) sit in the `<details data-testid="engine-advanced-settings">` below, folded
  each time the dialog opens; they stay in the DOM while folded, so assert visibility, not
  presence. A new search setting goes inside that fold. The licence and engine source distribution
  have their own modal (`LicenseModal`), opened from the sidebar (`btn-open-license`).

Covered by `lab-mode.test.tsx`, `analysis-aids.test.tsx`, `engine-settings-modal.test.tsx`,
`game-mode.test.ts` and `e2e/laboratory.spec.ts`.

### 5.9 Vocabulary — one word per thing

Names in code, test ids, translation keys, file names, comments and test titles follow this
table. Texts shown to the user are not concerned (they say « ordinateur », "computer", "AI").

| Thing | Word | Examples |
| --- | --- | --- |
| The machine that plays a side | **bot** | `BotDifficulty`, `botColor`, `isBotThinking`, `resolveBotMove`, winner `'bot'` |
| A person who plays a side | **human** | `humanColor`, winner `'human'` |
| Mode: one human against one of the four built-in bots | **`humanVsBot`** | `isHumanVsBotMode`, `ui.sidebar.modeHumanVsBot*` |
| Mode: one human against the custom bot, aids on request | **`lab`** | `isLabMode`, `lab-*` test ids |
| Mode: two humans on the same screen | **`humanVsHumanLocal`** | `HumanVsHumanLocalPanel`, `human-vs-human-local-*` test ids |
| Mode: the bots play alone | **`botVsBot`** | `startBotVsBotGame` |
| What `humanVsBot` and `lab` share: one human at the board | **solo** | `isSoloMode`, `SoloGamePanel`, `startSoloGame`, `solo-*` test ids, `solo-game/` |
| Which bot is played: `easy`, `medium`, `hard`, `expert` or `custom` | **difficulty** | `BotDifficulty`, `botDifficulty`, `BOT_DIFFICULTY_PRESETS`, `opponentDifficultyInMode`, `solo-difficulty-<difficulty>` test ids, `CustomDifficultyModal` |
| The 0–20 scale saying how often a bot departs from the engine's best move | **skill level** | `skillLevel`, `pickMoveForLevel`, `FULL_STRENGTH_LEVEL` |
| The result of a game, in any mode | **`GameResult`** | `gameResult` |
| The box that tells what the analysis engine reports (name, state, depth, lines) | **engine banner** | `EngineBanner`, aid `engineBanner`, translations `engineBanner.*` |
| The bar of one player above or below the board (name, captures, clock, turn) | **player row** | translations `playerRow.*` |
| The line above the board that names the event, site, round and date | **game context** | `GameContextBar`, translations `gameContext.*` |

* Do not write `ai`, `AI`, `computer`, `pve`, `pvp`, `PlayVsAi` or `HumanVsComputer` for any of
  these. `humanVsBot` never means the pair of solo modes; `solo` never means one of them.
* Do not write `level` for a difficulty. `level` is reserved for the skill level, the 0–20
  input of the application's own choice rule (§5.2) and one of the settings a difficulty is
  made of. The `skillLevel` field/key stays compatible; user-facing labels must not describe
  it as a UCI option. No engine option or engine-derived formula is involved.
* `Local` in `humanVsHumanLocal` leaves room for a mode played over a network: do not shorten
  it.
* Two words are kept on purpose: `opponentEngine` is the engine instance that computes a bot's
  moves (as opposed to `engineService`, the analysis engine), and `supercomputer` is a strength
  category of the Elo estimate.


### 5.10 Session wiring — `App.tsx`

**Declare sessions in dependency order** (`gameSession` → `gameModeController` → `engineAnalysis` →
`gameReviewSession` → `usePgnExport`); no hook may capture a `const` declared later in the file. One
link points backwards — the controller's "reset the auxiliary state" action has to reach the engine
and the review — and it goes through **one holder, `auxiliaryResetRef`, filled in a `useEffect`
whose dependency list names both callbacks**, invoked only on user action. Every other cross-session
call is a plain argument, so the compiler sees the order. Covered by `app-wiring.test.tsx`. The
pattern to copy: [`docs/reference/session-wiring.md`](./docs/reference/session-wiring.md).

**Never write a ref during render.** A render that React throws away must leave no trace: fill the
mirror in a `useLayoutEffect` (so callbacks and timers always see the committed value, before the
paint), or — when a handler must set the value *and* read it before the next render — in the setter
that also updates the state (`useMirroredState`, `setTimeControl`).
The single documented exception is the "previous value" mirror in `useEngineAnalysis`, which by
definition cannot wait for an effect. `module-boundaries.test.ts` scans every component and hook body
and lists that exception by name.


### 5.11 Provenance of code and embedded data

**Original first-party code is proprietary** (root `LICENSE`, `package.json` uses `UNLICENSED`;
`ADR-019`). Do not apply those terms to third-party code or data, remove their notices, or infer that
UCI isolation establishes GPL compliance — qualified review of GPL distributions remains a release
requirement (roadmap §7.2).

**Every asset copied in carries a provenance record before merge** — source, opening book, endgame
table, study collection, NNUE network, historical-game catalogue, binary, generated dataset or
generated image: a `PROVENANCE.md` next to the asset, or a header comment for a single file.
**Nothing GPL-derived in first-party code**, and no unlicensed or opaque binary: a reimplementation is
acceptable only when its design is documented independently and its tests are written from the
specification. The reference case is `C-00`: `packages/core/src/engine/opponent-level.ts` samples a
first-party Boltzmann distribution over `MultiPV` scores, and no engine-internal value, handicap
option or `Skill::pick_best` rule remains. **Third-party engines stay isolated** (`public/engine/*` is web-only and never edited;
zero GPLv3 artefacts in iOS builds); the MIT notice of `packages/rust-engine` travels with every
platform.

The template of a record, the licence inventory, the legacy gaps that are *not* audited away, the
`C-00` rewrite specification and the review checklist are in
[`docs/reference/provenance.md`](./docs/reference/provenance.md) — the file a reviewer opens before
merging an asset.



### 5.12 Board surfaces and keyboard shortcuts

**A surface never re-derives a condition**: every command a board surface offers comes from
`boardCommandsFor(state)` in `board-ui/board-commands.ts`, read through `hasBoardCommand` and
`isBoardCommandEnabled`. Adding a command, or changing when it is offered, happens there and nowhere
else — `board-commands.test.tsx` asserts each surface against the list, mode by mode. **Every global
key listener uses the shared guards** in `keyboard/shortcuts.ts` (`isTextEntryTarget`, `hasOpenDialog`,
`isShortcutUnavailable`, `isPlainKey`): a shortcut that fires while the user types, or behind a
dialog, is a bug. Current bindings: `M` mute, `F` flip, `Space` replay.

Why the desktop strip has no play/pause during a live human match, and the full reasoning:
[`docs/reference/board-commands.md`](./docs/reference/board-commands.md).


## 6. TESTING CONVENTIONS

* Location: `src/tests/<area>.test.ts(x)`. One suite per module concern; name it after behaviour
  (`xiangqi-legality`, `engine-settings`, `game-clock-integration`), not after files.

* Environment: default is **node**. Component tests mostly use
  `ReactDOMServer.renderToString` (see `sidebar.test.tsx`). Only add
  `// @vitest-environment happy-dom` as the first line when you need real DOM APIs
  (`game-clock-integration.test.tsx` is the reference).

* Test pure core functions directly — do not mock `xiangqi-core`, `pgn-parser`, or
  `fallback-evaluator`. Mock only the browser/network boundary (`Worker`, `fetch`, `localStorage`).

* Prefer behavioural assertions over snapshots, and assert the *rules* (e.g. "red may not leave
  its own general in check") over implementation details.

* Documentation consistency: `src/tests/docs-integrity.test.ts` reads Markdown, HTML and TypeScript as
  text (it never imports the modules it checks) and fails when the README badge versions contradict
  `package.json`, when the README announces or enumerates a theme count, when a document cites a
  `localStorage` key the preference registry does not declare or a wrong key total, when a relative
  doc link does not resolve, or when a file under `docs/` is missing from the index in
  `docs/README.md`, or when a folder under `docs/` is missing from the charter's tree. HTML links,
  image sources and local CSS URLs are checked as well as Markdown links. Links are
  checked in `docs/` **and** in the root `README.md` and this file, so a move cannot silently break
  them. A failing assertion names the file and line: fix the prose, or remove the copy and link to
  the owner — the charter (`docs/README.md` §2) prefers the link.

* Architecture boundaries: `src/tests/module-boundaries.test.ts` scans `xiangqi-core`, `engine`,
  and `pgn-parser` to ensure pure modules never import UI or higher-level modules (`board-ui`,
  `game-mode`, `solo-game`, etc.).

* E2E: drive the app through `XiangqiPage` locators; never add CSS-path selectors. Keep specs
  independent so `fullyParallel` stays safe (they already avoid shared mutable state).
  `goto()` waits for DOM content plus the rendered board, not optional third-party fonts.
  **Never probe `isVisible()` across a screen change**: the screens and the sidebar are lazy, so
  between the click and the mounted chunk all three roots are absent and the probe answers
  "neither" — that is how `selectGameMode` once clicked a sidebar mode on a screen that was not
  there yet. Wait for a root to mount (`waitForTopLevelScreen`), then branch.
  Visual tests separately wait for `document.fonts.ready`. Use `tapIntersection()` for touch
  hit-testing on the painted board: it taps real coordinates rather than forcing an event
  through a covering piece/overlay. Legacy forced clicks are not proof of touch usability.

* Snapshot comparisons are strict (`updateSnapshots: 'none'` locally and in CI).
  `test:e2e:visual:update` explicitly uses `--update-snapshots=all`; never let a comparison
  create missing references or auto-accept new images. The read-only manual workflow
  `.github/workflows/visual-validation.yml` records Linux/browser metadata, uploads proposed
  candidates for review, then compares the revision containing approved baselines. It neither
  commits nor deploys and is not a fifth automatic CI gate. No baseline may be approved from
  a local substituted browser. Guarded by `visual-validation-config.test.ts`.

* Real-device Web validation has separate plans in `docs/how-to/`: Chrome Android
  (`web-android-test-plan.md`) and Safari iPhone/iPad (`web-safari-test-plan.md`). The shared
  `mobile-test-plan.md` owns prerequisites, diagnostics and evidence conventions. Keep plan
  revision, application version/SHA and execution campaign distinct. Preserve historical
  `M-*` case identifiers; key results by platform, campaign and device. No device pass or
  roadmap gate may be inferred from a documentation edit, unit test or browser emulation;
  record evidence in the target plan's journal. These are test procedures, not a second
  development backlog.

* `engine-analysis.spec.ts` runs the real WASM engine, whose scores vary between machines:
  never hard-code a score or a move there. Assert that what is displayed matches what the
  engine reported for that position (`attributionErrors`, `reconstructSearches`). It reads the
  display thresholds from `src/modules/engine/analysis-display.ts`, the only application file
  an E2E spec imports: keep that file free of imports that need a browser. A position has an
  evaluation on screen later than the engine's first report (see §5.2): wait on what is
  displayed (`showsDisplayedPosition`), not on the traffic, before leaving a position.
  `recordDisplayChanges` timestamps what the bar shows on the same clock as the traffic.

## 7. SECURITY INVARIANTS (URLS, FETCH, REGEX)

Single source of truth: **`src/modules/engine/safe-url.ts`**, verified by
**`src/tests/safe-url.test.ts`**. Don't re-implement validation inline and don't paste new
regexes into this doc — the code and its tests are the contract.

1. **No raw URL into a network sink.** Both `fetch()` calls in `engine-service.ts` are fed by
   `buildSafeChessDbUrl()` / `buildSafeRemoteEvaluateUrl()`. Validate in the local scope right
   before the sink; don't rely on taint tracking across helper wrappers.

2. **Scheme + host allowlist, not blocklist.** `http:`/`https:` only, reject embedded
   credentials, reject `..` in paths. ChessDB is pinned to `chessdb.cn`/`www.chessdb.cn`
   (`localhost`/`127.0.0.1` are allowed for tests only).

3. **Metadata / link-local targets must be refused** for user-supplied endpoints. Today the guard
   rejects `169.254.*`; if you touch it, extend coverage to `[::ffff:169.254.169.254]`, `0.0.0.0`,
   and RFC1918 ranges — with tests.

4. **Structural validation before encoding.** Dynamic values (FEN) are checked against a strict
   allowlist regex and length cap, then encoded via `URLSearchParams`. Never concatenate raw
   user input into a query string.

5. **Zod at every trust boundary** (settings, language, sound, time control). User-provided
   endpoint URLs are validated in the schema *and* again before use.

6. **Regex (ReDoS / SonarQube S5852):** prefer native string methods (`endsWith`, `startsWith`,
   `includes`, `slice`, `trim`) over regex, especially for trimming/trailing-slash logic. Any
   regex that must exist stays linear: mutually exclusive character classes, anchored `^…$`, no
   nested or optional-overlapping quantifiers.

7. **Why the odd-looking rules (SonarQube S8476):** SAST does not treat negated classes `[^…]` as
   sanitizers, so allowlist sanitizers use positive classes only. That is a scanner requirement,
   not a general style law — apply it to untrusted input at network sinks, not to every regex in
   the codebase.

8. Sonar config lives only in the SonarCloud UI (Automatic Analysis ignores property files);
   `docs/reference/sonarcloud-automatic-analysis.md` records the values to mirror. Keep new
   source inside `src/` or `packages/core/src/` so it is analysed.

## 8. CODE STYLE

* **TypeScript strictness:** `strict`, `exactOptionalPropertyTypes`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch`. Optional props must be omitted, not set to
  `undefined`; unused parameters are errors (prefix with `_` only when genuinely required).

* Prefer `interface`s and discriminated unions for state/events, `type` imports for types
  (`import { type Foo }` / `import type`), `as const` for literal tables.

* Use `z.infer` for anything crossing a boundary; derive types from schemas rather than
  duplicating them.

* Formatting: use Prettier (2-space indent, single quotes, semicolons, trailing commas in multiline
  literals). `.prettierignore` excludes vendored engines, generated files and out-of-scope paths.
  Named exports and per-module barrels throughout; `App.tsx` is the only default export.

* Imports use **relative paths** (`../modules/...`). No path alias is configured (a former
  `@/*` alias was removed) — don't introduce one.

* Comments and JSDoc are in **English** (some legacy French comments remain — leave or translate,
  don't copy the habit). Identifiers, keys, and API/type names are English. French is an
  **interface** language, not the source language of code; all UI copy goes through i18n (§5.3).
  Code is English (`docs/**` is not): per §0.11 bis, the documentation under `docs/**` is French,
  root `README.md` is English, and this guide is English. French also remains the language of the
  written exchange with the user — replies, commit messages, pull-request bodies — which obeys
  §0.11 and carries no anglicisms.

* React: function components, hooks at the top, `useCallback`/`useMemo` only where identity
  matters (worker message handlers, effects).

* `any` and non-null `!` exist in a handful of legacy spots (UCI/worker bridges, tests). Don't add
  new ones: narrow unknown input with Zod or a type guard instead of asserting.

* **File size guardrail:** Production source files (`src/`, `packages/core/src/`, excluding
  `src/tests/**`, locale dictionaries, and declared data files) are capped by ESLint `max-lines`
  (500 code lines, skipping blanks/comments). Legacy files above the cap are ratcheted at their
  current raw line count in `eslint.config.mjs`; do not raise a ceiling — split the file and
  remove it from the ratchet. A second, non-blocking pass (`bun run lint:size`,
  `eslint.size-warnings.config.mjs`) warns at 300 code lines with the same accounting and
  exclusions, to flag files drifting toward the cap early; its warnings never fail anything.

### 8.1 Documentation Conventions (TSDoc)

* **Language & Standard:** All TSDoc blocks and inline comments must be written in **English** using valid **TSDoc** tags (`@packageDocumentation`, `@remarks`, `@param`, `@returns`, `@throws`, `@example`, `@defaultValue`, `@deprecated`, `@see`, `@public`, `@internal`, `@beta`). Avoid legacy non-TSDoc JSDoc tags (`@type`, `@typedef`, `@augments`, singular `@return`, `@fileoverview`) and never repeat TypeScript types in `@param` or `@returns`.

* **File-Level Architectural Documentation (`@packageDocumentation`):**

  * Every module barrel (`src/modules/*/index.ts`) and non-trivial source file must begin (before any `import` statements) with a top-level TSDoc block ending with `@packageDocumentation`.

  * Explain **why** the file exists as a separate unit: state its single architectural responsibility in one sentence, and use `@remarks` to document the boundary it enforces (e.g., pure logic vs. React/DOM side effects, Web Worker isolation, or security sanitization perimeter) and any invariants forbidden inside the file.

* **Granularity by Module Visibility:**

  * **Core Rules, Engine & Parsers (`xiangqi-core`, `engine`, `pgn-parser`, `pgn-export`, `game-review`):** Exhaustive TSDoc required on all exported functions, classes, types, and interfaces. Include a behavioural summary, all non-trivial `@param` constraints, `@returns`, `@throws`, and at least one runnable `@example` for complex or critical APIs.

  * **UI & Stateful Modules (`board-ui`, `game-mode`, `solo-game`, `time-control`, `game-database`, `audio`, `i18n`, `theme`):** Targeted TSDoc. Provide a one-sentence summary of the component, hook, or service's role, and document only non-obvious props/options, format constraints, or `@defaultValue`.

  * **Internal Helpers & Tests (`src/tests/`, unexported helpers):** Minimal. No TSDoc blocks required; use concise inline comments (`//`) only to explain non-trivial algorithms, Xiangqi edge cases, or workarounds.

* **Domain-Specific Semantics:**

  * **Parsing & Validation Failures:** Explicitly document whether a function throws a typed error (`@throws`) or returns a discriminated result / `null` on invalid FEN, PGN, or UCI inputs.

  * **Performance & Memory:** For functions interacting with WASM workers, `SharedArrayBuffer`, search trees, or large game databases, document time/space complexity or memory lifecycle constraints inside `@remarks`.

## 9. CHANGE CHECKLIST

* \[ \] Every changed file traces back to an explicit user request (§0.14); unrequested
  improvements were **proposed with pros and cons**, not applied.

* \[ \] A plan split into lots runs 1 → 2 → 3 → … with no reordering; every dependency that
  justifies a position is written down (§0.13).

* \[ \] Behaviour lives in the right module (pure logic → `xiangqi-core`, not in a component).

* \[ \] The pre-PR gate of §3.1 ran once, green, before the pull request; new tests cover
  the change.

* \[ \] If this change delivered the **last item of a roadmap chantier**, the plan is archived in the
  same change — `docs/roadmap/archive/` + its correspondence row + the charter's tree and tables (§3,
  item 6).

* \[ \] UI strings translated in all 8 languages; tests updated where they assert copy.

* \[ \] testids/roles unchanged, or `e2e/pages/XiangqiPage.ts` updated.

* \[ \] Engine work still falls back gracefully; settings still Zod-validated.

* \[ \] No edits under `public/engine/` or the offline engine toolchain in `scripts/fairy-stockfish/`; no new runtime dependency without a reason. (`scripts/ci/*` and `scripts/screenshots/*` are CI and developer tooling, not engine compilation scripts.)

* \[ \] Every new or updated embedded dataset or binary carries a provenance record (§5.11);
  no GPL-derived first-party code/data in `src/`, shared packages or `apps/mobile`.

* \[ \] COOP/COEP headers, worker wiring, and build config intact unless the task is about them.

* \[ \] TypeScript splits or responsibility changes are reflected in
  `docs/reference/module-responsibilities.md`, and in the relevant `docs/reference/*` document when
  the subsystem already has one.

* \[ \] This file updated if any of the above changed.
