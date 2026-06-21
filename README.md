# 🤖 Sienna Chat AI Framework

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](./package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-%3E%3D9-f69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)](./tests)

> **🚀 v1.0 — Backend Foundation.** A production-ready, config-driven conversational chatbot framework built with **Express.js + TypeScript + ESM**. Switch between **Groq** and **OpenAI** providers with a single environment variable, and define intents via JSON without writing new code.

> **This is the first release.** It focuses on a solid backend core. Frontend, plugins, and multi-tenant features are planned for upcoming versions.

---

## ✨ Key Features

| Feature | Description |
| --- | --- |
| 🧠 **AI Provider Agnostic** | Swap between Groq (`groq-sdk`) and OpenAI (`openai`) using `AI_PROVIDER`. |
| 📦 **Config-Driven Intents** | Add chat intents by editing `intents.json` and dropping in a `.txt` prompt. |
| 💬 **Stateful Conversations** | Memory or Redis session backends with automatic TTL cleanup. |
| 🔌 **REST Data Integration** | Fetch and cache external data via configurable REST repositories. |
| 🛡️ **Built-in Security** | Helmet, CORS, compression, rate-limiting, and Zod validation. |
| 🎛️ **Admin Panel** | Web UI + protected API to edit intents, prompts, and test messages live. |
| 🏗️ **CLI Scaffolding** | Generate new bot projects with `pnpm create`. |
| ✅ **Tested** | Vitest + Supertest integration and unit tests. |

---

## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/Jsequeirag/sienna-chatAI-framwwork.git
cd sienna-chatAI-framwwork

# 2. Install dependencies
pnpm install

# 3. Configure environment
cp .env.example .env
# Edit .env and add your GROQ_API_KEY or OPENAI_API_KEY

# 4. Run in development mode
pnpm dev
```

The server starts at `http://localhost:3000`.

---

## 📋 System Requirements

- **Node.js** `>= 18`
- **pnpm** `>= 9`
- **Redis** (only if `SESSION_BACKEND=redis`)

---

## ⚙️ Configuration

Copy `.env.example` to `.env` and set the minimum required variables:

```env
AI_PROVIDER=groq                 # groq | openai
GROQ_API_KEY=your_groq_key       # required when AI_PROVIDER=groq
OPENAI_API_KEY=your_openai_key   # required when AI_PROVIDER=openai
```

See the full variable list in [`.env.example`](./.env.example).

---

## 💬 Usage Example

Send a message to the chat endpoint:

```bash
curl -X POST http://localhost:3000/searchPropertiesIAPowered \
  -H "Content-Type: application/json" \
  -d '{"message": "Show me apartments in Madrid"}'
```

Response:

```json
{
  "success": true,
  "data": {
    "sessionId": "550e8400-e29b-41d4-a716-446655440000",
    "data": [
      { "title": "Modern apartment in Madrid", "price": 1200 }
    ]
  }
}
```

---

## 📁 Project Structure

```
.
├── src/
│   ├── app.ts             # createApp() factory with dependency injection
│   ├── server.ts          # Entry point
│   ├── modules/
│   │   ├── ai/            # AI provider factory (Groq / OpenAI)
│   │   ├── chat/          # Chat routes, controller, service, schema
│   │   ├── admin/         # Admin panel API
│   │   ├── intents/       # Config-driven intent engine
│   │   ├── sessions/      # Memory / Redis session repositories
│   │   └── data/          # REST data repository with cache
│   ├── config/            # Env validation, security, repository factories
│   ├── prompts/           # System prompt templates
│   └── types/             # Shared TypeScript contracts
├── tests/                 # Vitest + Supertest suites
├── scripts/               # CLI scaffolding + build helpers
├── .env.example
├── package.json
├── LICENSE
└── README.md
```

---

## 🧪 Testing

```bash
pnpm test           # Run all tests once
pnpm test:watch     # Run tests in watch mode
pnpm test:coverage  # Run tests with coverage
```

---

## 🗺️ Roadmap

This is **v1.0 — Backend Foundation**. Upcoming versions will add:

| Version | Focus |
| --- | --- |
| **v1.1** | Improved intent matching, prompt versioning, and observability hooks. |
| **v1.2** | Plugin system for custom handlers and third-party integrations. |
| **v1.3+** | Official frontend SDK, multi-tenant support, and hosted deployment templates. |

---

## 📜 License

This project is licensed under the **[MIT License](./LICENSE)**.

**Why MIT?** MIT is permissive, short, and widely recognized in the open-source community. It allows commercial use, modification, and private use with minimal friction, making it ideal for a framework that other developers may embed in their own products.

---

## 🤝 Commit Strategy

We follow [Conventional Commits](https://www.conventionalcommits.org/) to keep history readable and changelogs easy to generate.

Suggested scopes:

- `ai` – provider or model changes
- `chat` – chat service, routes, or prompts
- `admin` – admin panel or API
- `sessions` – session storage backends
- `data` – REST data repositories
- `config` – env, security, or tooling
- `tests` – test additions or fixes
- `cli` – scaffolding scripts

**Suggested cadence:** commit at least once per meaningful change or at the end of each focused work session (e.g., 1–3 commits per day). This keeps the project activity visible without creating noise.

Example:

```bash
git commit -m "feat(ai): add OpenAI provider support via AI_PROVIDER env var"
```

---

## 📝 Keywords

`chatbot-framework`, `conversational-ai`, `express-typescript`, `groq-api`, `openai-api`, `config-driven-intents`, `ai-agent`, `redis-sessions`, `vitest`
