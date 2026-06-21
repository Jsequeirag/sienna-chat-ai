import request from "supertest";
import type { Application } from "express";
import { describe, it, expect } from "vitest";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "../../src/app";
import { createMemorySessionRepository } from "../../src/modules/sessions/session.repository";
import { createFakeAIProvider } from "../helpers/fakeAIProvider";
import { createFakeDataRepository } from "../helpers/fakeDataRepository";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_TOKEN = "test-admin-token";

const createTestApp = (): Application => {
  const aiProvider = createFakeAIProvider({ classifyAs: "Greeting" });
  const sessionRepository = createMemorySessionRepository(30);
  const dataRepository = createFakeDataRepository([]);

  return createApp({
    aiProvider,
    sessionRepository,
    dataRepository,
    promptsDir: path.join(__dirname, "../../src/prompts"),
    intentsFile: path.join(__dirname, "../../src/config/intents.json"),
    adminEnabled: true,
    adminToken: ADMIN_TOKEN,
    rateLimiter: (_req, _res, next) => next(),
  });
};

describe("Admin API", () => {
  it("serves admin panel without auth", async () => {
    const app = createTestApp();
    const res = await request(app).get("/admin");
    expect(res.status).toBe(200);
    expect(res.text).toContain("Sienna");
  });

  it("returns 401 without token", async () => {
    const app = createTestApp();
    const res = await request(app).get("/admin/intents");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("UNAUTHORIZED");
  });

  it("lists intents with valid token", async () => {
    const app = createTestApp();
    const res = await request(app)
      .get("/admin/intents")
      .set("Authorization", `Bearer ${ADMIN_TOKEN}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("reads a prompt with valid token", async () => {
    const app = createTestApp();
    const res = await request(app)
      .get("/admin/prompts/greetings.txt")
      .set("Authorization", `Bearer ${ADMIN_TOKEN}`);
    expect(res.status).toBe(200);
    expect(res.body.data.filename).toBe("greetings.txt");
    expect(res.body.data.content).toContain("Sienna");
  });

  it("rejects invalid filename", async () => {
    const app = createTestApp();
    const res = await request(app)
      .get("/admin/prompts/invalid..txt")
      .set("Authorization", `Bearer ${ADMIN_TOKEN}`);
    expect(res.status).toBe(400);
  });

  it("tests a message and returns intent", async () => {
    const app = createTestApp();
    const res = await request(app)
      .post("/admin/test")
      .set("Authorization", `Bearer ${ADMIN_TOKEN}`)
      .send({ message: "Hola" });
    expect(res.status).toBe(200);
    expect(res.body.data.intent).toBe("Greeting");
  });
});
