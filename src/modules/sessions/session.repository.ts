import Redis from "ioredis";
import type { SessionRepository, ChatMessage } from "../../types/index";

interface MemoryEntry {
  history: ChatMessage[];
  lastAccess: number;
}

export const createMemorySessionRepository = (
  ttlMinutes = 30
): SessionRepository => {
  const store = new Map<string, MemoryEntry>();
  const TTL_MS = ttlMinutes * 60 * 1000;

  const cleanup = () => {
    const now = Date.now();
    for (const [sid, entry] of store) {
      if (now - entry.lastAccess > TTL_MS) store.delete(sid);
    }
  };

  const interval = setInterval(cleanup, 60_000);
  interval.unref?.();

  return {
    get: async (sid: string) => store.get(sid)?.history ?? [],
    set: async (sid: string, history: ChatMessage[]) => {
      store.set(sid, { history, lastAccess: Date.now() });
    },
    del: async (sid: string) => {
      store.delete(sid);
    },
  };
};

export const createRedisSessionRepository = (
  redisUrl: string,
  ttlMinutes = 30
): SessionRepository => {
  const redis = new Redis(redisUrl);
  const TTL_SECONDS = ttlMinutes * 60;
  const key = (sid: string) => `session:${sid}`;

  return {
    get: async (sid: string) => {
      const data = await redis.get(key(sid));
      return data ? (JSON.parse(data) as ChatMessage[]) : [];
    },
    set: async (sid: string, history: ChatMessage[]) => {
      await redis.setex(key(sid), TTL_SECONDS, JSON.stringify(history));
    },
    del: async (sid: string) => {
      await redis.del(key(sid));
    },
  };
};
