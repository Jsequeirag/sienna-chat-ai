import { describe, it, expect, beforeEach } from "vitest";
import { createMemorySessionRepository } from "../../src/modules/sessions/session.repository";
import type { ChatMessage } from "../../src/types/index";

describe("createMemorySessionRepository", () => {
  let repo: ReturnType<typeof createMemorySessionRepository>;

  beforeEach(() => {
    repo = createMemorySessionRepository(30);
  });

  it("returns empty history for unknown session", async () => {
    const history = await repo.get("unknown");
    expect(history).toEqual([]);
  });

  it("stores and retrieves history", async () => {
    const history: ChatMessage[] = [{ role: "user", content: "Hola" }];
    await repo.set("session-1", history);
    const retrieved = await repo.get("session-1");
    expect(retrieved).toEqual(history);
  });

  it("deletes history", async () => {
    await repo.set("session-1", [{ role: "user", content: "Hola" }]);
    await repo.del("session-1");
    const retrieved = await repo.get("session-1");
    expect(retrieved).toEqual([]);
  });
});
