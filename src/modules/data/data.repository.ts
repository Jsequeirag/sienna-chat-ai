import axios from "axios";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { AppError } from "../../shared/errors/AppError";
import type { DataRepository } from "../../types/index";

const require = createRequire(import.meta.url);

interface RestDataRepositoryOptions {
  url: string;
  dtoFile?: string;
  cacheTtlSeconds?: number;
  timeoutMs?: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const resolveUrl = (template: string) =>
  template.replace(/\$\{(\w+)\}/g, (_, key) => process.env[key] ?? "");

const resolveDtoPath = (dtoFile: string): string => {
  // data.repository.ts lives at src/modules/data/ or dist/modules/data/
  // DTOs are at src/DTOs/ or dist/DTOs/ respectively
  return path.resolve(__dirname, "..", "..", "DTOs", dtoFile);
};

export const createRestDataRepository = ({
  url,
  dtoFile,
  cacheTtlSeconds = 300,
  timeoutMs = 10_000,
}: RestDataRepositoryOptions): DataRepository => {
  let cache: unknown[] | null = null;
  let cachedAt = 0;
  const TTL_MS = cacheTtlSeconds * 1000;

  const loadDto = (): ((data: unknown[]) => unknown[]) => {
    if (!dtoFile) return (data) => data;
    const dtoModule = require(resolveDtoPath(dtoFile));
    return Object.values(dtoModule)[0] as (data: unknown[]) => unknown[];
  };

  const dtoFn = loadDto();

  return {
    getAll: async () => {
      const now = Date.now();
      if (cache && now - cachedAt < TTL_MS) {
        return cache;
      }

      try {
        const resolvedUrl = resolveUrl(url);
        if (!resolvedUrl) {
          throw new AppError(
            "Data source URL is not configured",
            500,
            "DATA_SOURCE_NOT_CONFIGURED"
          );
        }
        const { data } = await axios.get<unknown[]>(resolvedUrl, {
          timeout: timeoutMs,
        });
        cache = dtoFn(data);
        cachedAt = now;
        return cache;
      } catch (error) {
        if (error instanceof AppError) throw error;
        const message =
          error instanceof Error ? error.message : "Unknown error";
        throw new AppError(
          `Failed to fetch data source: ${message}`,
          502,
          "DATA_SOURCE_ERROR"
        );
      }
    },
    invalidate: () => {
      cache = null;
      cachedAt = 0;
    },
  };
};
