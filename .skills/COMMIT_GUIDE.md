# 📝 Commit Convention Guide

Rules for language, format, body structure, and commit frequency across this repository.

---

## 🌐 Language Rule — English Always

**Every commit in this repository must be written in English.**

| Applies to | Example |
|---|---|
| Subject line | `feat: add authentication module` |
| Body bullet points | `- Add JWT tokens for admin panel` |
| Branch names | `feat/chat-module`, `fix/admin-401` |
| PR titles and descriptions | `Add data repository cache with TTL` |

---

## 📐 Format — Conventional Commits

```
<type>(<optional scope>): <short description in lowercase> — <optional context>

<optional body: one paragraph or bullet list>
```

### Types

| Type | When to use |
|---|---|
| `feat` | New feature, endpoint, or module |
| `fix` | Bug fix |
| `refactor` | Code restructure with no behavior change |
| `test` | Adding or fixing tests |
| `docs` | README, guides, comments |
| `chore` | Config, deps, CI, tooling |
| `style` | Formatting only (no logic change) |
| `perf` | Performance improvement |

### Scopes (optional but recommended)

| Scope | Use for |
|---|---|
| `chat` | Chat module |
| `admin` | Admin panel/module |
| `ai` | AI provider integration |
| `sessions` | Session repository |
| `data` | Data repository |
| `config` | Environment, security, logger |
| `tests` | Tests |
| `cli` | create-bot.js or templates |

---

## ✍️ Subject Line Rules

- Lowercase after the colon
- No period at the end
- Max 72 characters
- Imperative mood: "add" not "added", "fix" not "fixed"

---

## 📋 Body Rules (when needed)

Use a body when the subject alone does not explain *what changed or why*.

**Structure:**
1. One-line summary sentence (optional).
2. Bullet list with specific changes.

---

## 💡 Real Examples for This Project

### Refactoring to layered architecture

```
refactor(chat): split chat logic into routes, controller, service and repositories

- Add chat.routes.js, chat.controller.js and chat.service.js
- Move session handling to sessions repository
- Move AI calls to groqProvider wrapper
- Add Zod validation for chat request
```

### Adding cache to data repository

```
feat(data): add in-memory cache with TTL for REST data source

- Cache API responses in createRestDataRepository
- Add DATA_CACHE_TTL_SECONDS env variable
- Expose invalidate() method for admin refreshes
```

### Bug fix

```
fix(admin): invalidate intent engine cache after prompt update

Previously edits from the admin panel required a server restart
because handlers were built once at startup. Now admin.service
invalidates the cache on every prompt/intent change.
```

### Adding tests

```
test(chat): add integration tests for chat endpoint

- Test greeting intent with fake AI provider
- Test validation errors
- Test session reuse and deletion
```

---

## 📅 Commit Frequency

| Goal | Cadence |
|---|---|
| Ideal for framework evolution | 1 commit per logical change |
| Avoid | Large "mega commits" that bundle unrelated changes |

Each commit should leave the project in a working state.

---

## Instruction for the AI Model

> "All commit messages generated for this repository must be in English, follow Conventional Commits format, and include a descriptive body when the change involves more than one file or a non-obvious decision. Never write commit messages in Spanish or any language other than English."
