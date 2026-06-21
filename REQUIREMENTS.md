# SIENNA-CHAT-AI — Documento de Requerimientos

## Contexto General

**SIENNA-CHAT-AI** es un framework de backend para chatbots conversacionales potenciados por IA. Su patron central es:

```
Mensaje del usuario
  → [LLM Clasificador de intenciones]
  → Intent detectado
  → HandlerFactory crea el handler segun handlerType
  → Handler ejecuta (puede consultar una API externa)
  → Respuesta formateada al cliente
```

El framework soporta multiples providers de IA: **Groq** via `groq-sdk` y **OpenAI** via `openai`. La capa de IA es provider-agnostic: el mismo codigo de chat funciona con cualquiera de los dos. El provider se selecciona via la variable de entorno `AI_PROVIDER`. El servidor es **Express.js** (Node.js) con **TypeScript** y **ESM nativo**. Las intenciones se configuran en `src/config/intents.json` — no requieren codigo `.js` por intencion.

El proyecto nacio como el chatbot de **AlienRealty** (plataforma inmobiliaria de Costa Rica). Fue completamente rebrandeado a **SIENNA-CHAT-AI** y reestructurado para convertirse en un framework reutilizable para cualquier dominio.

---

## Estado Actual del Proyecto

### Estructura de carpetas (post-v2)

```
sienna-chatAI-framwwork/
├── package.json
├── .env.example
├── REQUIREMENTS.md
├── tsconfig.json
├── tsconfig.build.json
├── vitest.config.ts
└── src/
    ├── app.ts                           # Factory createApp() — ensambla Express con dependencias inyectables
    ├── server.ts                        # Punto de entrada: carga env, crea dependencias y escucha
    ├── config/
    │   ├── env.ts                       # Variables de entorno validadas con envalid
    │   ├── logger.ts                    # Logger estructurado con Pino
    │   ├── security.ts                  # Helmet, compression, rate-limit, CORS
    │   ├── repositories.ts              # Factories de repositorios (AI, sesiones, datos)
    │   ├── intents.json                 # Definicion de intenciones (config-driven)
    │   └── datasource.json              # Configuracion de la fuente de datos REST
    ├── modules/
    │   ├── chat/                        # Routes → Controller → Service del chat
    │   ├── admin/                       # API del panel de administracion
    │   ├── intents/                     # Motor de intenciones (simple | dataSearch | static)
    │   ├── ai/                          # Factory y providers de IA (Groq, OpenAI)
    │   ├── sessions/                    # Repositorios de sesiones (memory | redis)
    │   └── data/                        # Repositorio de datos REST con cache
    ├── prompts/
    │   ├── decisions.txt                # Clasificador: define las 5 categorias de intenciones
    │   ├── greetings.txt
    │   ├── searchProperties.txt         # Formato de respuesta JSON para busqueda
    │   ├── indirectPropertyInquiry.txt
    │   ├── siennaInfo.txt               # Info sobre Sienna como asistente
    │   └── outOfContext.txt
    ├── public/
    │   └── admin/
    │       └── index.html               # Panel de administración (SPA vanilla JS)
    ├── DTOs/
    │   └── property.dto.ts              # Transforma el payload de la API al formato interno
    ├── types/
    │   └── index.ts                     # Contratos compartidos (interfaces de repositorios/providers)
    ├── shared/
    │   ├── errors/AppError.ts           # Error operacional estandarizado
    │   └── middlewares/                 # asyncHandler, validate (Zod), errorHandler, requestLogger
    └── utils/
        └── getArrayJSON.ts              # Extrae un array JSON del texto libre de la IA
```

### Variables de entorno requeridas (.env)

```
AI_PROVIDER=groq       # groq | openai

# Groq
GROQ_API_KEY=          # API Key de Groq (crear desde console.groq.com)
GROQ_MODEL=qwen/qwen3-32b
GROQ_REASONING_EFFORT=default   # none | default | (vacío = no enviar)

# OpenAI
OPENAI_API_KEY=        # API Key de OpenAI (crear desde platform.openai.com)
OPENAI_MODEL=gpt-4o-mini
OPENAI_API_BASE_URL=   # Opcional: URL base para proxies/Azure

PROPERTIES_API_URL=    # URL de la API que provee los datos (REST, MockAPI, Supabase, etc.)
DATA_CACHE_TTL_SECONDS=300
PORT=3000
NODE_ENV=development
CORS_ORIGIN=*
LOG_LEVEL=info
SESSION_BACKEND=memory # memory | redis
SESSION_TTL_MINUTES=30
MAX_HISTORY_MESSAGES=20
REDIS_URL=             # Solo si SESSION_BACKEND=redis (ej: redis://localhost:6379)
ADMIN_TOKEN=           # Token para el panel admin
ADMIN_ENABLED=true     # true por defecto en desarrollo; requiere true en produccion
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

### Endpoint disponible

| Metodo | Ruta | Body | Descripcion |
|--------|------|------|-------------|
| GET | `/health` | — | Health check del servidor |
| POST | `/searchPropertiesIAPowered` | `{ "message": "string", "sessionId"?: "string" }` | Clasifica el mensaje y responde segun la intencion. Retorna `{ success, data: { sessionId, data } }` |
| DELETE | `/session/:sessionId` | — | Elimina el historial de una sesion |
| GET | `/admin` | — | Sirve el panel de administracion |
| GET | `/admin/intents` | — | Lista intenciones (requiere Bearer token) |
| PUT | `/admin/intents/:name` | `{ ...intentFields }` | Actualiza una intencion |
| GET | `/admin/prompts/:filename` | — | Lee un prompt |
| PUT | `/admin/prompts/:filename` | `{ "content": "string" }` | Guarda un prompt |
| POST | `/admin/test` | `{ "message": "string" }` | Clasifica y ejecuta con prompts frescos |

### Intenciones soportadas

| Intent | handlerType | Descripcion |
|--------|-------------|-------------|
| `Greeting` | `simple` | Saludo del usuario |
| `Direct property inquiry` | `dataSearch` | Busqueda con criterios especificos |
| `Indirect property inquiry` | `dataSearch` | Interes general sin criterios |
| `About Sienna` | `simple` | Preguntas sobre el chatbot |
| `Out of context` | `simple` | Mensajes fuera del dominio |

### Schema de intents.json

Cada objeto del array soporta los siguientes campos:

| Campo | Tipo | Requerido | Descripcion |
|-------|------|-----------|-------------|
| `name` | string | si | Nombre exacto del intent (debe coincidir con lo que devuelve el clasificador) |
| `promptFile` | string | si | Nombre del archivo `.txt` dentro de `src/prompts/` |
| `handlerType` | string | si | `"simple"`, `"dataSearch"` o `"static"` |
| `returnsJSON` | boolean | si | Si `true`, extrae el array JSON de la respuesta con `getArrayJSON` |
| `dataInstruction` | string | solo dataSearch | Texto que precede al JSON de datos en el systemInstruction |

---

## Hoja de Ruta (Roadmap)

---

### v1 — Limpieza, reestructuracion y rebranding
**Estado: COMPLETADO**

#### Requerimientos completados

- [x] Separar la logica de `server.js` en capas: `controllers/`, `intents/`, `services/`
- [x] Renombrar `IATraining/` a `prompts/` (nombre semanticamente correcto)
- [x] Eliminar 4 archivos muertos: `geminiHelper.js`, `splitMessage.js`, `deleteCharacter.js`, `getStringBetweenCharacters.js`
- [x] Eliminar la carpeta `helpers/` (solo tenia archivos muertos)
- [x] Crear `src/config/index.js` con variables de entorno centralizadas
- [x] Sacar la API key de Gemini del codigo fuente a variable de entorno
- [x] Corregir el bug de `const chatSession` redeclarado en el switch de `server.js`
- [x] Unificar los casos `Direct property inquiry` e `Indirect property inquiry` en un solo handler
- [x] Crear `package.json` con todas las dependencias declaradas
- [x] Crear `.env.example` como referencia de configuracion
- [x] Rebranding completo: eliminar todo rastro de AlienRealty, Orbitas, ARI
- [x] Renombrar el bot a **Sienna**
- [x] Actualizar todos los prompts (`.txt`) con el nuevo nombre
- [x] Reemplazar URL hardcodeada de AlienRealty en `searchProperties.txt` por placeholder `{property_url}`
- [x] Eliminar URL hardcodeada de AlienRealty en `config/index.js` y `.env.example`
- [x] Crear `src/intents/aboutSienna.js` y `src/prompts/siennaInfo.txt` (generico, sin datos de empresa anterior)
- [x] Decisiones duplicadas en `decisions.txt` eliminadas
- [x] Instalar dependencias (`npm install`)
- [x] Crear el archivo `.env` con los valores reales
- [x] Configurar `PROPERTIES_API_URL` — usando MockAPI.io
- [x] Corregir DTO para compatibilidad con MockAPI: campo `id` en lugar de `id_Property`
- [x] Resolver problema de API Key (nueva key desde aistudio.google.com, modelo cambiado a `gemini-2.5-flash-lite`)
- [x] Migrar SDK de `@google/generative-ai` a `@google/genai` (nueva biblioteca oficial de Google)

#### Requerimientos pendientes de v1

- [ ] Poblar MockAPI con datos reales (reemplazar los items autogenerados con propiedades reales)
- [ ] Editar `src/prompts/siennaInfo.txt` con la descripcion real del negocio/plataforma
- [ ] Editar `src/prompts/searchProperties.txt`: reemplazar `{property_url}` con la URL real de detalle de propiedad

---

### v2 — Configuracion dirigida por datos (config-driven intents)
**Estado: COMPLETADO**

#### Objetivo

Eliminar el acoplamiento entre el codigo y el dominio. Antes de v2, agregar una nueva intencion requeria:
1. Crear un archivo `.js` en `intents/`
2. Editar `chat.controller.js` para importarlo y registrarlo
3. Editar `decisions.txt`

Con v2, solo se edita `intents.json` + se crea el `.txt` del prompt.

#### Requerimientos

- [x] Crear `src/config/intents.json` con la definicion de cada intencion (campo `dataInstruction` agregado para dataSearch)
- [x] Crear `src/config/datasource.json` para configurar la fuente de datos:
  ```json
  {
    "type": "rest",
    "url": "${PROPERTIES_API_URL}",
    "dtoFile": "property.dto.js"
  }
  ```
- [x] Refactorizar `chat.controller.js` para construir el mapa de handlers dinamicamente desde `intents.json`
- [x] Crear `src/intents/handlerFactory.js` que instancie el handler correcto segun `handlerType`
- [x] Soporte para `handlerType: "simple"` (solo prompt + mensaje → texto libre)
- [x] Soporte para `handlerType: "dataSearch"` (fetch de datos + prompt + mensaje → JSON)
- [x] Soporte para `handlerType: "static"` (devuelve el contenido del prompt sin llamar al LLM)
- [x] Schema de `intents.json` documentado en este archivo (JSON no soporta comentarios inline)
- [x] Eliminar los 4 archivos de intents individuales: `greeting.js`, `propertySearch.js`, `aboutSienna.js`, `outOfContext.js`

#### Impacto

Agregar una nueva intencion = editar `intents.json` + crear el `.txt` del prompt. Sin tocar `.js`.

---

### v3 — CLI para scaffoldear nuevos bots
**Estado: COMPLETADO**

#### Objetivo

Un script que genere un nuevo proyecto SIENNA-CHAT-AI desde cero con un comando, similar a `create-react-app`.

#### Requerimientos

- [x] Crear `scripts/create-bot.js` ejecutable via `npm run create`
- [x] El CLI pregunta de forma interactiva (usando `inquirer@8`):
  - Nombre del proyecto (slug)
  - Nombre del asistente (como se presenta al usuario)
  - Dominio del negocio: `real-estate`, `ecommerce`, `generic`
  - Tipo de fuente de datos: REST API / MockAPI / Supabase / Ninguna
  - URL de la API (si aplica)
  - Idioma principal: Español / Ingles / Bilingue
- [x] Copia la estructura base del proyecto (`src/` sin archivos de dominio)
- [x] Reemplaza placeholders `{{ASSISTANT_NAME}}`, `{{DOMAIN_LABEL}}`, `{{DATA_DESCRIPTION}}`, `{{LANGUAGE}}`, `{{BOT_NAME}}` en todos los archivos copiados
- [x] Genera `datasource.json` con la URL provista (o vacía si no hay fuente de datos)
- [x] Si datasource es "Ninguna", elimina intenciones `dataSearch` del `intents.json` generado
- [x] Genera `package.json` con el nombre del bot
- [x] Genera `.env.example` con los campos necesarios
- [x] Genera `README.md` básico con instrucciones de inicio
- [x] Crear templates de prompts + `intents.json` + DTO por dominio: `real-estate`, `ecommerce`, `generic`
- [x] Agregar el script `create` en `package.json`

#### Estructura de templates

```
scripts/
├── create-bot.js
└── templates/domains/
    ├── real-estate/
    │   ├── prompts/         # decisions, greetings, searchItems, botInfo, outOfContext
    │   ├── config/intents.json
    │   └── DTOs/items.dto.js
    ├── ecommerce/
    │   └── ...
    └── generic/
        └── ...
```

#### Dependencias nuevas
- `inquirer@8` — preguntas interactivas en CLI (v8 = última versión CommonJS)
- `fs-extra` — copia de archivos con utilidades adicionales

---

### v4 — Soporte multi-sesion con historial persistente
**Estado: COMPLETADO**

#### Objetivo

Que el bot recuerde el contexto de la conversacion entre mensajes. Cada request ahora mantiene historial por sesion.

#### Requerimientos

- [x] Agregar `sessionId` al body del request: `{ "message": "string", "sessionId": "string" }`
- [x] Si `sessionId` no viene, generar uno automaticamente (UUID v4) y devolverlo en la respuesta
- [x] Crear `src/services/session.service.js` con backend intercambiable via `SESSION_BACKEND`
- [x] **Fase 1 — In-memory:** `Map` en memoria con limpieza automatica cada 60s via `setInterval`
- [x] **Fase 2 — Redis:** `ioredis` con `SETEX` (TTL nativo). Se activa con `SESSION_BACKEND=redis`
- [x] Historial pasado a `createChat(systemInstruction, history)` en `handlerFactory` y `ai.service`
- [x] `chat.controller.js` extrae historial, lo pasa al handler, y persiste el nuevo turno tras cada request
- [x] Historial en formato compatible con `@google/genai`:
  ```json
  [
    { "role": "user", "parts": [{ "text": "mensaje del usuario" }] },
    { "role": "model", "parts": [{ "text": "respuesta del modelo" }] }
  ]
  ```
- [x] Endpoint `DELETE /session/:sessionId` para limpiar historial de una sesion
- [x] Variable de entorno `SESSION_TTL_MINUTES` (default: 30)
- [x] Variable de entorno `SESSION_BACKEND` (`memory` | `redis`)

#### Cambio en la respuesta del API

El endpoint ahora retorna un objeto envuelto:
```json
{ "sessionId": "uuid", "data": <respuesta_del_handler> }
```

#### Dependencias nuevas
- `ioredis` — cliente Redis (se activa solo si `SESSION_BACKEND=redis`)
- `uuid` — generacion de sessionIds

---

### v5 — Panel de administracion web
**Estado: COMPLETADO**

#### Objetivo

Interfaz web para editar prompts, revisar intenciones y probar el bot sin tocar archivos ni código.

#### Requerimientos

##### Backend (API admin)
- [x] Router `src/routes/admin.router.js` protegido con `Authorization: Bearer <token>`
- [x] Variable de entorno `ADMIN_TOKEN` para el token de acceso
- [x] `GET /admin/intents` — lista todas las intenciones con su configuración
- [x] `PUT /admin/intents/:name` — actualiza una intención en `intents.json`
- [x] `GET /admin/prompts/:filename` — lee el contenido de un prompt
- [x] `PUT /admin/prompts/:filename` — sobreescribe un prompt
- [x] `POST /admin/test` — clasifica un mensaje y ejecuta su handler (prompts leídos frescos, sin cache)
- [x] Router montado en `server.js` solo si `ADMIN_ENABLED=true` (true por defecto en no-producción)

##### Frontend (Panel web) — `src/public/admin/index.html`
- [x] Login por token (almacenado en localStorage, auto-login en recargas)
- [x] Sidebar con lista de intenciones + badges por `handlerType`
- [x] Editor de prompt con monospace textarea al seleccionar una intención
- [x] Botón "Guardar cambios" → `PUT /admin/prompts/:filename`
- [x] Botón "↺ Recargar" para descartar cambios locales
- [x] Tab "Probar Bot" — input de mensaje, badge del intent detectado, bloque de respuesta
- [x] Toast de notificaciones (éxito / error)

##### Seguridad
- [x] Panel deshabilitado en producción por defecto (`NODE_ENV=production` requiere `ADMIN_ENABLED=true`)
- [x] Validación de path traversal: solo acepta filenames `^[a-zA-Z0-9_-]+\.txt$`
- [x] No permite crear archivos nuevos vía API (solo editar existentes)
- [x] HTML del panel servido sin auth; auth requerida en todos los endpoints de datos

#### Acceso
```
http://localhost:3000/admin
```

#### Dependencias nuevas
- Ninguna (Node.js nativo + frontend vanilla JS)

---

## Deuda Tecnica Conocida

| Item | Prioridad | Descripcion |
|------|-----------|-------------|
| Cache de propiedades | Resuelto | Cache en memoria con TTL configurable implementado en `src/modules/data/data.repository.js` |
| Rate limiting | Resuelto | `express-rate-limit` aplicado al endpoint de chat, configurable por env |
| Historial de conversacion | Resuelto | Sesiones persistentes en memory/redis con limite configurable de mensajes |
| `{property_url}` en searchProperties.txt | Media | El placeholder debe ser reemplazado con la URL real de detalle de propiedad antes de produccion |
| `siennaInfo.txt` generico | Media | Contiene descripcion generica del bot, debe personalizarse con info real del negocio |
| Tests | Resuelto | Tests de integracion (chat, admin) y unitarios (session, intentEngine) con Vitest + Supertest |
| Logs estructurados | Resuelto | Logger con Pino configurado en `src/config/logger.js` |
| Validacion del schema de respuesta | Resuelto | Entradas validadas con Zod; errores centralizados via `AppError` y `errorHandler` |

---

## Dependencias del Proyecto

```json
{
  "dependencies": {
    "axios": "^1.7.0",
    "compression": "^1.8.1",
    "cors": "^2.8.5",
    "dotenv": "^16.4.0",
    "envalid": "^8.2.0",
    "express": "^4.19.0",
    "express-rate-limit": "^8.5.2",
    "fs-extra": "^11.3.5",
    "groq-sdk": "^1.2.1",
    "helmet": "^8.2.0",
    "inquirer": "^8.2.7",
    "ioredis": "^5.11.1",
    "pino": "^10.3.1",
    "pino-pretty": "^13.1.3",
    "uuid": "^14.0.0",
    "zod": "^4.4.3"
  },
  "devDependencies": {
    "@types/compression": "^1.8.1",
    "@types/cors": "^2.8.19",
    "@types/express": "^5.0.0",
    "@types/fs-extra": "^11.0.4",
    "@types/inquirer": "^9.0.10",
    "@types/node": "^26.0.0",
    "@types/supertest": "^7.2.0",
    "@types/uuid": "^11.0.0",
    "@vitest/coverage-v8": "^3.0.9",
    "nodemon": "^3.1.0",
    "supertest": "^7.2.2",
    "tsx": "^4.22.4",
    "typescript": "^5.7.3",
    "vitest": "^3.0.9"
  }
}
```

---

## Decisiones de Diseno Relevantes

| Decision | Razon |
|----------|-------|
| `groq-sdk` / `openai` | SDKs oficiales. Ambos usan la API de chat completions. El provider se selecciona con `AI_PROVIDER` |
| qwen/qwen3-32b (Groq) / gpt-4o-mini (OpenAI) | Modelos por defecto. Se eliminan bloques `<think>` automaticamente cuando el modelo los genera |
| Factory de providers (`src/modules/ai/factory.ts`) | Permite cambiar entre Groq y OpenAI solo con variables de entorno, sin tocar la logica del chat |
| Dos llamadas a la IA por request | Primera para clasificar el intent, segunda para generar la respuesta. Permite especializar cada llamada con un system prompt distinto |
| Config-driven intents (v2) | Agregar una intencion ya no requiere tocar codigo `.js`. Solo `intents.json` + archivo `.txt` de prompt |
| `handlerFactory` en lugar de archivos por intencion | Centraliza la logica de ejecucion. Los tres tipos (`simple`, `dataSearch`, `static`) cubren todos los casos de uso actuales |
| `datasource.json` con `${VAR}` templates | La URL se resuelve en runtime desde `process.env`, no esta hardcodeada ni en el JSON ni en el codigo |
| `Direct` e `Indirect property inquiry` usan el mismo handlerType | La distincion esta en el clasificador, no en la logica de busqueda |
| Prompts en archivos `.txt` | Permite editar los prompts sin redeployar el servidor. Base para el panel admin de v5 |
| `getArrayJSON` utilitario | Los modelos de IA devuelven texto libre, no JSON puro. Este util extrae el array JSON del texto para que el cliente reciba JSON limpio |
| CLI config-driven (`npm run create`) | Scaffoldea nuevos bots sin copiar código a mano. Los placeholders (`{{ASSISTANT_NAME}}`, etc.) se reemplazan en todos los archivos copiados, incluyendo prompts e intents.json |
| `inquirer@8` (no v9+) | El proyecto usa CommonJS (`require`). Inquirer v9+ es ESM-only — v8 es la última versión compatible con CommonJS |
| DTO genérico en handlerFactory (`Object.values(dtoModule)[0]`) | Permite que cada dominio exporte su función DTO con cualquier nombre sin acoplar el factory al nombre específico del export |
| Historial solo en el handler, no en el clasificador | El chat clasificador es stateless por diseño — su rol es solo detectar intenciones, no mantener conversación. Solo el handler acumula historial |
| Arquitectura en capas (Routes → Controller → Service → Repository) | Separa responsabilidades, facilita tests y permite inyectar repositorios en memoria para desarrollo/testing |
| TypeScript + ESM | Type safety y paridad con `express-react-starter`; build con `tsc` y desarrollo con `tsx` |
| Validacion con Zod | Toda entrada de usuario (body, params, query) se valida antes de llegar al service |
| Logger con Pino | Logs estructurados, configurables por nivel y silenciados en tests |
| Seguridad con Helmet + rate-limit + compression | Proteccion basica lista para produccion |
| Cache de datos REST | La fuente de datos se cachea en memoria con TTL para reducir latencia y costo |
| `session.service.js` con backend intercambiable | El mismo módulo exporta `get/set/del`. Cambiar de memoria a Redis es solo una variable de entorno, sin tocar código |
| Respuesta envuelta en `{ sessionId, data }` (v4) | El cliente necesita saber el `sessionId` para continuar la conversación. El `data` mantiene el contrato previo sin alterar la lógica interna |
| Admin panel sin dependencias frontend (v5) | Vanilla JS + CSS inline en un solo HTML. Sin npm build, sin bundler. Se sirve directamente desde Express con `res.sendFile` |
| `POST /admin/test` lee prompts frescos (v5) | Llama a `createHandler()` en cada test request para que ediciones de prompts se reflejen inmediatamente sin reiniciar el servidor |
| Admin deshabilitado en producción (v5) | `ADMIN_ENABLED` default `true` solo en no-producción. En producción hay que activarlo explícitamente, reduciendo la superficie de ataque |
