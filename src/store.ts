import fs from "fs";
import path from "path";
import { encodeBase62 } from "./base62";

export interface UrlRecord {
    code: string;
    originalUrl: string;
    createdAt: string;
    clicks: number;
    dailyClicks: Record<string, number>;
    referrers: Record<string, number>;
}

interface DbSchema {
    counter: number;
    urls: Record<string, UrlRecord>;
}

export class UrlStore {
    private filePath: string;
    private data: DbSchema;

    constructor(filePath = path.join(process.cwd(), "data.json")) {
        this.filePath = filePath;
        this.data = this.load();
    }

    private load(): DbSchema {
        if (fs.existsSync(this.filePath)) {
            const raw = fs.readFileSync(this.filePath, "utf-8");
            return JSON.parse(raw) as DbSchema;
        }
        return { counter: 100000, urls: {} };
    }

    private save(): void {
        fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), "utf-8");
    }

    create(originalUrl: string): UrlRecord {
        this.data.counter += 1;
        const code = encodeBase62(this.data.counter);
        const record: UrlRecord = {
            code,
            originalUrl,
            createdAt: new Date().toISOString(),
            clicks: 0,
            dailyClicks: {},
            referrers: {},
        };
        this.data.urls[code] = record;
        this.save();
        return record;
    }

    findByCode(code: string): UrlRecord | null {
        // Re-reads disk to reflect real storage lookup overhead
        this.data = this.load();
        return this.data.urls[code] ?? null;
    }

    recordClick(code: string, referrer: string): void {
        const record = this.data.urls[code];
        if (!record) return;
        const today = new Date().toISOString().slice(0, 10);
        const refHost = referrer || "direct";

        record.clicks += 1;
        record.dailyClicks[today] = (record.dailyClicks[today] ?? 0) + 1;
        record.referrers[refHost] = (record.referrers[refHost] ?? 0) + 1;
        this.save();
    }
}