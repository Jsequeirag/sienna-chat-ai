#!/usr/bin/env node
import inquirer from "inquirer";
import fse from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, "..");
const TEMPLATES_DIR = path.join(__dirname, "templates", "domains");
const SRC_DIR = path.join(ROOT, "src");

const DOMAIN_LABELS: Record<string, string> = {
  "real-estate": "bienes raíces",
  ecommerce: "e-commerce",
  generic: "asistente virtual",
};

const DATA_DESCS: Record<string, string> = {
  "real-estate": "propiedades",
  ecommerce: "productos",
  generic: "elementos",
};

const LANGUAGES: Record<string, string> = {
  Español: "español",
  Ingles: "inglés",
  Bilingue: "español e inglés",
};

// Files/dirs inside src/ that are domain-specific and will come from templates
const DOMAIN_SPECIFIC = ["prompts", "DTOs"];
const DOMAIN_SPECIFIC_FILES = [
  path.join("config", "intents.json"),
  path.join("config", "datasource.json"),
];

interface Answers {
  botName: string;
  assistantName: string;
  domain: keyof typeof DOMAIN_LABELS;
  datasourceType: "REST API" | "MockAPI" | "Supabase" | "Ninguna";
  apiUrl?: string;
  language: keyof typeof LANGUAGES;
}

async function replacePlaceholders(filePath: string, map: Record<string, string>) {
  let content = await fse.readFile(filePath, "utf8");
  for (const [key, val] of Object.entries(map)) {
    content = content.split(key).join(val);
  }
  await fse.writeFile(filePath, content, "utf8");
}

async function replacePlaceholdersInDir(dir: string, map: Record<string, string>) {
  const entries = await fse.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await replacePlaceholdersInDir(fullPath, map);
    } else {
      await replacePlaceholders(fullPath, map);
    }
  }
}

async function main() {
  console.log("\n=== SIENNA-CHAT-AI — Crear nuevo bot ===\n");

  const answers = await inquirer.prompt<Answers>([
    {
      type: "input",
      name: "botName",
      message: "Nombre del proyecto (slug, ej: my-chatbot):",
      validate: (v: string) =>
        /^[a-z0-9-]+$/.test(v.trim()) ||
        "Solo letras minusculas, numeros y guiones",
    },
    {
      type: "input",
      name: "assistantName",
      message: "Nombre del asistente (como se presenta al usuario):",
      validate: (v: string) => v.trim().length > 0 || "Requerido",
    },
    {
      type: "list",
      name: "domain",
      message: "Dominio del negocio:",
      choices: [
        { name: "Bienes raíces", value: "real-estate" },
        { name: "E-commerce", value: "ecommerce" },
        { name: "Genérico", value: "generic" },
      ],
    },
    {
      type: "list",
      name: "datasourceType",
      message: "Tipo de fuente de datos:",
      choices: ["REST API", "MockAPI", "Supabase", "Ninguna"],
    },
    {
      type: "input",
      name: "apiUrl",
      message: "URL de la API:",
      when: (a: Answers) => a.datasourceType !== "Ninguna",
      validate: (v: string) => v.trim().length > 0 || "Requerido",
    },
    {
      type: "list",
      name: "language",
      message: "Idioma principal del bot:",
      choices: ["Español", "Ingles", "Bilingue"],
    },
  ]);

  const botName = answers.botName.trim();
  const assistantName = answers.assistantName.trim();
  const destDir = path.resolve(process.cwd(), botName);

  if (await fse.pathExists(destDir)) {
    console.error(`\nError: ya existe una carpeta "${botName}"`);
    process.exit(1);
  }

  console.log(`\nCreando proyecto en ${destDir}...\n`);

  // Copy base src excluding domain-specific paths
  await fse.copy(SRC_DIR, path.join(destDir, "src"), {
    filter: (src: string) => {
      const rel = path.relative(SRC_DIR, src).replace(/\\/g, "/");
      if (rel === "") return true;
      if (DOMAIN_SPECIFIC.some((d) => rel === d || rel.startsWith(d + "/")))
        return false;
      if (DOMAIN_SPECIFIC_FILES.map((f) => f.replace(/\\/g, "/")).includes(rel))
        return false;
      return true;
    },
  });

  // Copy build helper
  await fse.copy(
    path.join(__dirname, "fix-dist-imports.ts"),
    path.join(destDir, "scripts", "fix-dist-imports.ts")
  );

  // Copy domain template files
  const domainDir = path.join(TEMPLATES_DIR, answers.domain);
  await fse.copy(
    path.join(domainDir, "prompts"),
    path.join(destDir, "src", "prompts")
  );
  await fse.copy(
    path.join(domainDir, "config", "intents.json"),
    path.join(destDir, "src", "config", "intents.json")
  );
  await fse.copy(
    path.join(domainDir, "DTOs"),
    path.join(destDir, "src", "DTOs")
  );

  // datasource.json
  const hasData = answers.datasourceType !== "Ninguna";
  await fse.writeJSON(
    path.join(destDir, "src", "config", "datasource.json"),
    {
      type: "rest",
      url: hasData ? answers.apiUrl!.trim() : "",
      dtoFile: "items.dto.ts",
    },
    { spaces: 2 }
  );

  // If no datasource, strip dataSearch intents
  if (!hasData) {
    const intentsPath = path.join(destDir, "src", "config", "intents.json");
    const intents = (await fse.readJSON(intentsPath)) as Array<{
      handlerType: string;
    }>;
    await fse.writeJSON(
      intentsPath,
      intents.filter((i) => i.handlerType !== "dataSearch"),
      { spaces: 2 }
    );
  }

  // Replace placeholders across all copied files
  const map: Record<string, string> = {
    "{{ASSISTANT_NAME}}": assistantName,
    "{{DOMAIN_LABEL}}": DOMAIN_LABELS[answers.domain],
    "{{DATA_DESCRIPTION}}": DATA_DESCS[answers.domain],
    "{{LANGUAGE}}": LANGUAGES[answers.language],
    "{{BOT_NAME}}": botName,
  };
  await replacePlaceholdersInDir(path.join(destDir, "src"), map);

  // package.json
  await fse.writeJSON(
    path.join(destDir, "package.json"),
    {
      name: botName,
      version: "1.0.0",
      description: `${assistantName} — chatbot powered by Sienna-Chat-AI`,
      type: "module",
      main: "dist/server.js",
      scripts: {
        start: "node dist/server.js",
        dev: "tsx watch src/server.ts",
        build:
          "tsc -p tsconfig.build.json && tsx scripts/fix-dist-imports.ts && cp -r src/config/*.json dist/config/ && cp -r src/prompts dist/prompts && cp -r src/public dist/public",
        test: "vitest run",
        "test:watch": "vitest",
        "test:coverage": "vitest run --coverage",
        create: "tsx scripts/create-bot.ts",
      },
      dependencies: {
        axios: "^1.7.0",
        compression: "^1.8.1",
        cors: "^2.8.5",
        dotenv: "^16.4.0",
        envalid: "^8.2.0",
        express: "^4.19.0",
        "express-rate-limit": "^8.5.2",
        "fs-extra": "^11.3.5",
        "groq-sdk": "^1.2.1",
        helmet: "^8.2.0",
        openai: "^6.44.0",
        inquirer: "^8.2.7",
        ioredis: "^5.11.1",
        pino: "^10.3.1",
        "pino-pretty": "^13.1.3",
        uuid: "^14.0.0",
        zod: "^4.4.3",
      },
      devDependencies: {
        "@types/compression": "^1.8.1",
        "@types/cors": "^2.8.19",
        "@types/express": "^5.0.0",
        "@types/fs-extra": "^11.0.4",
        "@types/inquirer": "^9.0.10",
        "@types/node": "^26.0.0",
        "@types/supertest": "^7.2.0",
        "@types/uuid": "^11.0.0",
        "@vitest/coverage-v8": "^3.0.9",
        nodemon: "^3.1.0",
        supertest: "^7.2.2",
        tsx: "^4.22.4",
        typescript: "^5.7.3",
        vitest: "^3.0.9",
      },
    },
    { spaces: 2 }
  );

  // tsconfig.json
  await fse.writeJSON(
    path.join(destDir, "tsconfig.json"),
    {
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        lib: ["ES2022"],
        outDir: "./dist",
        rootDir: ".",
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        resolveJsonModule: true,
        declaration: true,
        declarationMap: true,
        sourceMap: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noFallthroughCasesInSwitch: true,
      },
      include: ["src/**/*.ts", "tests/**/*.ts", "vitest.config.ts", "scripts/**/*.ts"],
      exclude: ["node_modules", "dist"],
    },
    { spaces: 2 }
  );

  // tsconfig.build.json
  await fse.writeJSON(
    path.join(destDir, "tsconfig.build.json"),
    {
      extends: "./tsconfig.json",
      compilerOptions: {
        rootDir: "./src",
        outDir: "./dist",
      },
      include: ["src/**/*.ts"],
      exclude: ["tests", "**/*.test.ts", "**/*.spec.ts"],
    },
    { spaces: 2 }
  );

  // vitest.config.ts
  await fse.writeFile(
    path.join(destDir, "vitest.config.ts"),
    `import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
  },
});
`
  );

  // .env.example
  const envLines = [
    "AI_PROVIDER=groq                         # groq | openai",
    "",
    "# Groq",
    "GROQ_API_KEY=your_groq_api_key_here      # Obtener en console.groq.com",
    "GROQ_MODEL=qwen/qwen3-32b",
    "GROQ_REASONING_EFFORT=default            # none | default | (vacío = no enviar)",
    "",
    "# OpenAI",
    "OPENAI_API_KEY=your_openai_api_key_here  # Obtener en platform.openai.com",
    "OPENAI_MODEL=gpt-4o-mini",
    "OPENAI_API_BASE_URL=                     # Opcional: URL base para proxies/Azure",
    "PORT=3000",
    "NODE_ENV=development",
    "CORS_ORIGIN=*",
    "LOG_LEVEL=info",
    "SESSION_BACKEND=memory",
    "SESSION_TTL_MINUTES=30",
    "REDIS_URL=redis://localhost:6379",
    "MAX_HISTORY_MESSAGES=20",
    "ADMIN_TOKEN=your_secret_admin_token_here",
    "ADMIN_ENABLED=true",
    "RATE_LIMIT_WINDOW_MS=900000",
    "RATE_LIMIT_MAX=100",
  ];
  if (hasData) {
    envLines.splice(
      11,
      0,
      `PROPERTIES_API_URL=${answers.apiUrl!.trim()}`,
      "DATA_CACHE_TTL_SECONDS=300"
    );
  }
  await fse.writeFile(
    path.join(destDir, ".env.example"),
    envLines.join("\n") + "\n"
  );

  // README.md
  await fse.writeFile(
    path.join(destDir, "README.md"),
    generateReadme(assistantName, hasData)
  );

  console.log(`Proyecto "${botName}" creado correctamente!\n`);
  console.log("Proximos pasos:");
  console.log(`  cd ${botName}`);
  console.log("  cp .env.example .env   (o copy en Windows)");
  console.log("  # Edita .env con tu GROQ_API_KEY u OPENAI_API_KEY");
  console.log("  npm install");
  console.log("  npm run dev\n");
}

function generateReadme(assistantName: string, hasData: boolean) {
  return `# ${assistantName}

Chatbot conversacional generado con **SIENNA-CHAT-AI**.

## Configuracion

\`\`\`bash
cp .env.example .env
# Edita .env con tu AI_PROVIDER y tu API Key (Groq: https://console.groq.com / OpenAI: https://platform.openai.com)
npm install
npm run dev
\`\`\`

Servidor en: http://localhost:3000

## Endpoint

\`POST /searchPropertiesIAPowered\`

\`\`\`json
{ "message": "tu mensaje aqui" }
\`\`\`

## Personalizar

- Prompts: \`src/prompts/\`
- Intenciones: \`src/config/intents.json\`${hasData ? "\n- Fuente de datos: \`src/config/datasource.json\`" : ""}

---
Generado con [SIENNA-CHAT-AI](https://github.com/Jsequeirag/sienna-chatAI-framwwork)
`;
}

main().catch((err: Error) => {
  console.error("Error:", err.message);
  process.exit(1);
});
