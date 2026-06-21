# SKILL: Modern Architecture for SIENNA-CHAT-AI Backend

This SKILL defines the rules and guidelines that any AI assistant or developer must follow when working on this backend (**Express.js + TypeScript + ESM**), adding new features, or integrating third-party services.

---

## 1. Current Tech Stack

- **Runtime:** Node.js 18+ with native ESM (`"type": "module"`).
- **Framework:** Express.js.
- **Language:** TypeScript 5.7+ with `strict: true`.
- **Dev transpilation:** `tsx` (recommended) or `nodemon` + `tsx`.
- **Production build:** `tsc -p tsconfig.build.json` → `dist/`.
- **Validation:** Zod.
- **Logging:** Pino.
- **AI Provider:** Provider-agnostic factory (`src/modules/ai/factory.ts`) supporting Groq (`groq-sdk`) and OpenAI (`openai`). Selected via `AI_PROVIDER` env var.
- **Sessions:** In-memory Map or Redis.
- **Data source:** REST API with in-memory cache.
- **Testing:** Vitest + Supertest.
- **Security:** Helmet, CORS, compression, express-rate-limit.

---

## 2. Core Structure Rules

All logic must be encapsulated and modularized. Mixing logic from different domains is not allowed.

```
src/
├── app.ts                  # createApp() factory — assembles Express
├── server.ts               # Entry point: loads env and listens on port
├── config/                 # Strict application configuration
│   ├── env.ts
│   ├── logger.ts
│   ├── security.ts
│   └── repositories.ts
├── modules/                # Self-contained business features
│   ├── chat/
│   ├── admin/
│   ├── ai/
│   ├── sessions/
│   ├── data/
│   └── intents/
├── types/                  # Shared TypeScript contracts
├── shared/                 # Cross-cutting code (not business logic)
│   ├── errors/
│   └── middlewares/
└── utils/                  # Utilities (getArrayJSON, etc.)
```

- **`config/`:** Environment variables, logger, security, repository factories.
- **`modules/<feature>/`:** Each feature contains its own routes, controller, service, schema, and repositories.
- **`shared/`:** Reusable errors, generic middlewares, and utilities.
- **`types/`:** Domain interfaces and repository contracts.

---

## 3. Layered Pattern per Feature

Each business module follows this strict flow:

```
Routes → Controller → Service → Repository
```

### Responsibilities

| Layer | Responsibility | What it must NOT do |
|------|-----------------|---------------------|
| **Routes** | Define endpoints, HTTP verbs, specific middlewares. | No business logic. |
| **Controller** | Receive request/response, extract data, call service, send response. | No business logic or repository access. |
| **Service** | Contain all business logic, rules, and domain validations. | No direct SDK or third-party library calls. |
| **Repository** | Abstract persistence (Redis, memory, REST API, AI provider). | No business logic. |

---

## 4. Repositories and Dependency Injection

### Rules

1. **Never use SDKs directly in controllers or services.** Always go through a provider/repository.
2. **Define contracts in `src/types/index.ts`** as interfaces (e.g., `SessionRepository`, `AIProvider`).
3. **Define factories in `src/config/repositories.ts`.**
4. **Implement at least two versions when possible:**
   - Real implementation (Groq, Redis, REST API).
   - In-memory/fake implementation for tests.
5. **`createApp(options?)`** accepts injected providers/repositories to facilitate testing.

```ts
// src/config/repositories.ts
export const createSessionRepository = (): SessionRepository => {
  return env.SESSION_BACKEND === "redis"
    ? createRedisSessionRepository(env.REDIS_URL, env.SESSION_TTL_MINUTES)
    : createMemorySessionRepository(env.SESSION_TTL_MINUTES);
};
```

---

## 5. Validation with Zod

### Rules

1. **All user input must be validated** (`body`, `params`, `query`).
2. **Create schemas in `modules/<feature>/<feature>.schema.ts`** using Zod.
3. **Use the `validate` middleware** (`shared/middlewares/validate.ts`) in routes.

```ts
// modules/chat/chat.routes.ts
router.post(
  "/searchPropertiesIAPowered",
  validate({ body: chatRequestSchema }),
  chatController.searchPropertiesIAPowered
);
```

---

## 6. Error Handling

### Rules

1. **Use `AppError`** for predictable operational errors.
2. **Never throw generic errors (`throw new Error(...)`)** from business logic.
3. **Async controllers must be wrapped with `asyncHandler`** so Express can call `next(err)`.
4. **The `errorHandler` middleware** centralizes all error responses.

```ts
// shared/errors/AppError.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}
```

---

## 7. Logging

- **Default logger:** Pino (`config/logger.ts`).
- **Configurable level** via `LOG_LEVEL`.
- **Request logging:** `requestLogger` middleware logs method, URL, status, duration, and IP.
- **Do not use `console.log` in production code.** Use `logger.info`, `logger.warn`, `logger.error`.

---

## 8. Security

- **Helmet**, **compression**, **express-rate-limit** applied globally in `config/security.ts`.
- **CORS** configurable via `CORS_ORIGIN`.
- **Admin panel** disabled in production by default unless `ADMIN_ENABLED=true`.
- **Never expose API keys in code.** Use environment variables.

---

## 9. Environment Variables

- Validated with `envalid` in `config/env.ts`.
- Never access `process.env` directly from business modules. Use `env.*`.

---

## 10. Testing

- Framework: **Vitest**.
- Integration tests: use `supertest` + `createApp()` with injected fakes.
- Unit tests: test services/repositories with fake dependencies.
- Run with `pnpm test`.

---

## 11. ESM and Imports

- The project uses native ESM (`"type": "module"`).
- TypeScript `moduleResolution` is set to `"Bundler"` to allow extensionless imports.
- Imports of local modules do not require file extensions.
- For dynamic requires (e.g., loading DTO files), use `createRequire(import.meta.url)`.

---

## 12. Rules for Integrating Third-Party Libraries or Services

When integrating an external service (OpenAI, SendGrid, Firebase, etc.), follow these rules:

1. **Never couple:** Do not make direct SDK calls inside business services.
2. **Create a Wrapper (Adapter Pattern):**
   - If the service is global, create a module in `src/modules/<name>/` (e.g., `src/modules/ai/`).
   - If it is domain-specific, integrate it into a sub-service within `modules/<feature>/`.
3. **Injection via repositories/options:** The wrapper must be injectable through `createApp()`.
4. **Error Handling:** Every external service must wrap errors in `AppError` so `errorHandler` responds correctly.

---

## Instruction for the AI Model

> "When starting any task in this repository, you must read and apply these guidelines. If the task involves adding a new endpoint, you must create its Zod schema, service, repository, and controller, respecting the Routes → Controller → Service → Repository flow. If it involves integrating a new service, you must create its wrapper and not pollute the core business logic."
