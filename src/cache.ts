import Redis from "ioredis";

interface MemoryEntry {
    value: string;
    expiresAt: number;
}

export class CacheLayer {
    private redis: Redis | null = null;
    private redisReady = false;
    private memoryStore = new Map<string, MemoryEntry>();

    constructor(redisUrl = process.env.REDIS_URL) {
        if (redisUrl) {
            this.redis = new Redis(redisUrl, {
                lazyConnect: true,
                maxRetriesPerRequest: 1,
            });
            this.redis.on("error", () => {
                this.redisReady = false;
            });
            this.redis
                .connect()
                .then(() => {
                    this.redisReady = true;
                })
                .catch(() => {
                    this.redisReady = false;
                });
        }
    }

    async get(key: string): Promise<string | null> {
        if (this.redis && this.redisReady) {
            return this.redis.get(key);
        }
        const entry = this.memoryStore.get(key);
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) {
            this.memoryStore.delete(key);
            return null;
        }
        return entry.value;
    }

    async set(key: string, value: string, ttlSeconds = 3600): Promise<void> {
        if (this.redis && this.redisReady) {
            await this.redis.set(key, value, "EX", ttlSeconds);
            return;
        }
        this.memoryStore.set(key, {
            value,
            expiresAt: Date.now() + ttlSeconds * 1000,
        });
    }

    backendName(): string {
        return this.redis && this.redisReady ? "redis" : "memory-ttl-fallback";
    }

    async close(): Promise<void> {
        if (this.redis) {
            await this.redis.quit().catch(() => { });
        }
    }
}