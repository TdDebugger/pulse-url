# Pulse-URL — High-Speed URL Shortener & Click Analytics

Backend URL shortening service using Base62 encoding, Redis cache-aside lookups (with automatic in-memory TTL fallback), sliding-window IP rate limiting (`HTTP 429`), and per-link referrer/daily click tracking.

## Tech Stack
- **Backend & Caching:** TypeScript, Express, Redis (`ioredis`)
- **Testing & Ops:** Vitest, Supertest, Docker Compose

## Quickstart
```bash
npm install
npm run build && npm start
```
- **Endpoints:** `POST /shorten`, `GET /:code`, `GET /api/stats/:code`, `GET /health`
- **Tests & Latency Benchmark:** Run `npm test` or `npm run bench` (or `docker compose up --build` to run with Redis).
