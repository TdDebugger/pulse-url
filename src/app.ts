import express, { Express, Request, Response } from "express";
import { isValidHttpUrl } from "./base62";
import { CacheLayer } from "./cache";
import { createRateLimiter } from "./rateLimiter";
import { UrlStore } from "./store";

export interface AppOptions {
    storePath?: string;
    redisUrl?: string;
    rateLimitMax?: number;
}

export function createApp(options: AppOptions = {}): {
    app: Express;
    cache: CacheLayer;
    store: UrlStore;
} {
    const app = express();
    const store = new UrlStore(options.storePath);
    const cache = new CacheLayer(options.redisUrl);

    app.use(express.json());
    app.use(createRateLimiter(options.rateLimitMax ?? 60, 60_000));

    app.get("/health", (_req: Request, res: Response) => {
        res.json({ status: "ok", cacheBackend: cache.backendName() });
    });

    app.post("/shorten", async (req: Request, res: Response) => {
        const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
        if (!isValidHttpUrl(rawUrl)) {
            res.status(400).json({ error: "Provide a valid http:// or https:// URL." });
            return;
        }

        const record = store.create(rawUrl);
        await cache.set(`url:${record.code}`, record.originalUrl, 3600);

        const host = req.get("host") ?? "localhost:3000";
        res.status(201).json({
            code: record.code,
            shortUrl: `${req.protocol}://${host}/${record.code}`,
            originalUrl: record.originalUrl,
        });
    });

    app.get("/api/stats/:code", (req: Request, res: Response) => {
        const code = String(req.params.code);
        const record = store.findByCode(code);
        if (!record) {
            res.status(404).json({ error: "Short link not found." });
            return;
        }
        res.json(record);
    });

    app.get("/:code", async (req: Request, res: Response) => {
        const code = String(req.params.code);
        const cacheKey = `url:${code}`;
        const referrer = req.get("referer") ?? "direct";

        const cachedUrl = await cache.get(cacheKey);
        if (cachedUrl) {
            store.recordClick(code, referrer);
            res.setHeader("X-Cache", "HIT");
            res.redirect(302, cachedUrl);
            return;
        }

        const record = store.findByCode(code);
        if (!record) {
            res.status(404).json({ error: "Short link not found." });
            return;
        }

        await cache.set(cacheKey, record.originalUrl, 3600);
        store.recordClick(code, referrer);
        res.setHeader("X-Cache", "MISS");
        res.redirect(302, record.originalUrl);
    });

    return { app, cache, store };
}