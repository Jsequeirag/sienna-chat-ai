import request from "supertest";
import type { Application } from "express";
import { describe, it, expect } from "vitest";
import { createApp } from "../../src/app";
import { createMemorySessionRepository } from "../../src/modules/sessions/session.repository";
import { createFakeAIProvider } from "../helpers/fakeAIProvider";
import { createFakeDataRepository } from "../helpers/fakeDataRepository";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const createTestApp = (aiOptions = {}, data: unknown[] = []): Application => {
  const aiProvider = createFakeAIProvider(aiOptions);
  const sessionRepository = createMemorySessionRepository(30);
  const dataRepository = createFakeDataRepository(data);

  return createApp({
    aiProvider,
    sessionRepository,
    dataRepository,
    promptsDir: path.join(__dirname, "../../src/prompts"),
    intentsFile: path.join(__dirname, "../../src/config/intents.json"),
    adminEnabled: false,
    rateLimiter: (_req, _res, next) => next(),
  });
};

describe("GET /health", () => {
  it("returns ok status", async () => {
    const app = createTestApp();
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
  });
});

describe("POST /searchPropertiesIAPowered", () => {
  it("returns 400 when message is missing", async () => {
    const app = createTestApp();
    const res = await request(app).post("/searchPropertiesIAPowered").send({});
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("processes a greeting intent and returns a sessionId", async () => {
    const app = createTestApp({ classifyAs: "Greeting" });
    const res = await request(app)
      .post("/searchPropertiesIAPowered")
      .send({ message: "Hola" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.sessionId).toBeDefined();
    expect(typeof res.body.data.sessionId).toBe("string");
    expect(res.body.data.data).toBe("¡Hola! Soy Sienna 🤖");
  });

  it("reuses sessionId when provided", async () => {
    const app = createTestApp({ classifyAs: "Greeting" });
    const sessionId = "550e8400-e29b-41d4-a716-446655440000";
    const res = await request(app)
      .post("/searchPropertiesIAPowered")
      .send({ message: "Hola", sessionId });

    expect(res.status).toBe(200);
    expect(res.body.data.sessionId).toBe(sessionId);
  });

  it("returns JSON array for dataSearch intent", async () => {
    const fakeData = [
      {
        id_Property: 1,
        title: "Casa en San José",
        price: "$200,000",
        description: "Hermosa casa",
      },
    ];
    const app = createTestApp(
      {
        classifyAs: "Direct property inquiry",
        responseText: '[{"title":"Casa"}]',
      },
      fakeData
    );
    const res = await request(app)
      .post("/searchPropertiesIAPowered")
      .send({ message: "Casas en venta" });

    expect(res.status).toBe(200);
    expect(res.body.data.data).toEqual([{ title: "Casa" }]);
  });
});

describe("DELETE /session/:sessionId", () => {
  it("deletes an existing session", async () => {
    const app = createTestApp({ classifyAs: "Greeting" });
    const sessionId = "550e8400-e29b-41d4-a716-446655440000";

    await request(app)
      .post("/searchPropertiesIAPowered")
      .send({ message: "Hola", sessionId });

    const res = await request(app).delete(`/session/${sessionId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.ok).toBe(true);
  });

  it("returns 400 for invalid sessionId", async () => {
    const app = createTestApp();
    const res = await request(app).delete("/session/not-a-uuid");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });
});
