# 📘 Project Quick Guide

Resumen ejecutivo del stack, estructura y flujo de trabajo de SIENNA-CHAT-AI.

---

## 🧱 General Stack

| Layer | Technology |
|------|------------|
| Backend | Express.js + TypeScript + ESM |
| AI Provider | Groq (`groq-sdk`) |
| Validation | Zod |
| Logging | Pino |
| Sessions | In-memory Map or Redis (`ioredis`) |
| Data source | REST API via Axios with in-memory cache |
| Testing | Vitest + Supertest |
| Security | Helmet, compression, express-rate-limit, CORS |
| Admin panel | Vanilla JS SPA served by Express |
| Scaffolding | `tsx scripts/create-bot.ts` |

---

## 📁 Repository Structure

```
sienna-chatAI-framwwork/
├── src/
│   ├── app.ts                    # createApp() factory
│   ├── server.ts                 # Entry point
│   ├── config/                   # Env, logger, security, repositories
│   ├── modules/                  # Business features (chat, admin, ai, sessions, data, intents)
│   ├── prompts/                  # System prompts as .txt files
│   ├── public/admin/             # Admin panel SPA
│   ├── DTOs/                     # Data transformers for external APIs
│   ├── shared/                   # Errors and generic middlewares
│   ├── types/                    # Shared TypeScript contracts
│   └── utils/                    # Utilities (getArrayJSON, etc.)
├── scripts/
│   ├── create-bot.ts             # CLI to scaffold new bots
│   └── templates/domains/        # Domain templates
├── tests/
│   ├── integration/              # Supertest + createApp()
│   ├── unit/                     # Services and repositories
│   └── helpers/                  # Fake providers and repositories
├── .skills/                      # Development guides
│   ├── PROJECT_GUIDE.md
│   ├── BACKEND_SKILL_GUIDE.md
│   └── COMMIT_GUIDE.md
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── vitest.config.ts
├── .env.example
└── REQUIREMENTS.md
```

---

## 🚀 Most Used Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Development with `tsx watch` |
| `pnpm dev:nodemon` | Development with nodemon + tsx |
| `pnpm build` | Compile TypeScript to `dist/` |
| `pnpm start` | Run compiled `dist/server.js` |
| `pnpm test` | Run tests with Vitest |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm test:coverage` | Run tests with coverage |
| `pnpm create` | Scaffold a new bot |

---

## 🛤️ Typical Development Flow

### Adding a new intent

1. Edit `src/config/intents.json` and add the intent configuration.
2. Create the corresponding `.txt` prompt in `src/prompts/`.
3. If the intent is `dataSearch`, ensure the DTO in `src/DTOs/` handles the data shape.
4. Test via `POST /admin/test` or `POST /searchPropertiesIAPowered`.

### Adding a new data source

1. Create or update the DTO in `src/DTOs/`.
2. Update `src/config/datasource.json` with `url` and `dtoFile`.
3. The `dataRepository` will cache the response with TTL from `DATA_CACHE_TTL_SECONDS`.

---

## 🔐 Admin Panel

- Available at `http://localhost:3000/admin` when `ADMIN_ENABLED=true`.
- API routes require `Authorization: Bearer <ADMIN_TOKEN>`.
- Prompt/intent edits invalidate the intent engine cache automatically.

---

## 🧪 Testing

- **Integration:** `supertest` + `createApp()` with injected fake providers.
- **Unit:** Test repositories and small utilities in isolation.
- Run with `pnpm test`.

---

## ⚠️ Key Architectural Decisions

| Decision | Reason |
|----------|--------|
| Express instead of NestJS | Simplicity and control for a chatbot framework. |
| Config-driven intents | Adding an intent requires only `intents.json` + a prompt file. |
| TypeScript + ESM | Type safety and parity with `express-react-starter`. |
| Dependency injection via `createApp()` | Allows testing without real Groq/Redis/REST APIs. |
| Pino instead of `console.log` | Structured, configurable, and test-friendly logging. |
| Zod validation | Type-safe input validation with clear error messages. |
