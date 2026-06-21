import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIST_DIR = path.resolve(__dirname, "../dist");

function isRelativeImport(source: string): boolean {
  return source.startsWith("./") || source.startsWith("../");
}

function addJsExtension(source: string): string {
  if (source.endsWith(".js") || source.endsWith(".json")) return source;
  return `${source}.js`;
}

function fixImportsInFile(filePath: string): void {
  let content = fs.readFileSync(filePath, "utf8");
  let changed = false;

  const fromRegex = /from\s+(["'])([^"']+)\1/g;
  const importRegex = /import\s+(["'])([^"']+)\1/g;

  content = content.replace(fromRegex, (match, quote, source) => {
    if (isRelativeImport(source)) {
      changed = true;
      return `from ${quote}${addJsExtension(source)}${quote}`;
    }
    return match;
  });

  content = content.replace(importRegex, (match, quote, source) => {
    if (isRelativeImport(source)) {
      changed = true;
      return `import ${quote}${addJsExtension(source)}${quote}`;
    }
    return match;
  });

  if (changed) {
    fs.writeFileSync(filePath, content, "utf8");
  }
}

function walkDir(dir: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath);
    } else if (entry.name.endsWith(".js")) {
      fixImportsInFile(fullPath);
    }
  }
}

if (!fs.existsSync(DIST_DIR)) {
  console.error(`Dist directory not found: ${DIST_DIR}`);
  process.exit(1);
}

walkDir(DIST_DIR);
console.log("Fixed relative imports in dist/");
