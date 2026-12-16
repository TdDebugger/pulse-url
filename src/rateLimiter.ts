import { Request, Response, NextFunction } from "express";

export function createRateLimiter(maxRequests = 60, windowMs = 60_000) {
    const hits = new Map<string, number[]>();

    return (req: Request, res: Response, next: NextFunction): void => {
        const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
        const now = Date.now();
        const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < windowMs);

        if (recent.length >= maxRequests) {
            const retryAfterSec = Math.ceil((windowMs - (now - recent[0])) / 1000);
            res.setHeader("Retry-After", String(Math.max(retryAfterSec, 1)));
            res.status(429).json({
                error: "Too many requests. Please slow down.",
                retryAfterSeconds: Math.max(retryAfterSec, 1),
            });
            return;
        }

        recent.push(now);
        hits.set(ip, recent);
        next();
    };
}