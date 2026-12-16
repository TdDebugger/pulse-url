import fs from "fs";
import path from "path";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const TEST_DB = path.join(process.cwd(), "test-data.json");

afterAll(() => {
  if (fs.existsSync(TEST_DB)) {
    fs.unlinkSync(TEST_DB);
  }
});

describe("Pulse-URL API", () => {
  const { app, cache } = createApp({ storePath: TEST_DB, rateLimitMax: 20 });

  afterAll(async () => {
    await cache.close();
  });

  it("shortens a valid URL and rejects invalid input", async () => {
    const bad = await request(app).post("/shorten").send({ url: "not-a-url" });
    expect(bad.status).toBe(400);

    const good = await request(app)
      .post("/shorten")
      .send({ url: "https://github.com" });
    expect(good.status).toBe(201);
    expect(good.body.code).toBeTruthy();
  });

  it("redirects with cache tracking and records click analytics", async () => {
    const created = await request(app)
      .post("/shorten")
      .send({ url: "https://example.com/docs" });
    const { code } = created.body;

    const firstHit = await request(app)
      .get(`/${code}`)
      .set("Referer", "https://linkedin.com");
    expect(firstHit.status).toBe(302);
    expect(firstHit.headers["x-cache"]).toBe("HIT");

    const stats = await request(app).get(`/api/stats/${code}`);
    expect(stats.status).toBe(200);
    expect(stats.body.clicks).toBe(1);
    expect(stats.body.referrers["https://linkedin.com"]).toBe(1);
  });

  it("enforces IP rate limiting with HTTP 429", async () => {
    const limited = createApp({ storePath: TEST_DB, rateLimitMax: 2 });
    await request(limited.app).get("/health");
    await request(limited.app).get("/health");
    const blocked = await request(limited.app).get("/health");

    expect(blocked.status).toBe(429);
    expect(blocked.headers["retry-after"]).toBeDefined();
    await limited.cache.close();
  });
});