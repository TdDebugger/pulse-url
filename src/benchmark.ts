import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { CacheLayer } from "./cache";
import { UrlStore } from "./store";

async function runBenchmark(): Promise<void> {
    const benchDb = path.join(process.cwd(), "bench-data.json");
    const store = new UrlStore(benchDb);
    const cache = new CacheLayer();

    const record = store.create("https://github.com/trending");
    await cache.set(`url:${record.code}`, record.originalUrl, 3600);

    const iterations = 200;

    const t0 = performance.now();
    for (let i = 0; i < iterations; i++) {
        store.findByCode(record.code);
    }
    const diskAvgMs = (performance.now() - t0) / iterations;

    const t1 = performance.now();
    for (let i = 0; i < iterations; i++) {
        await cache.get(`url:${record.code}`);
    }
    const cacheAvgMs = (performance.now() - t1) / iterations;

    const speedup = (diskAvgMs / Math.max(cacheAvgMs, 0.0001)).toFixed(1);

    console.log("\n### Redirect Lookup Latency Benchmark (Copy into README.md)\n");
    console.log("| Lookup Path | Iterations | Avg Latency | Speedup |");
    console.log("| :--- | :---: | :---: | :---: |");
    console.log(`| Uncached Disk Store | ${iterations} | ${diskAvgMs.toFixed(4)} ms | 1.0x |`);
    console.log(`| Cache-Aside (${cache.backendName()}) | ${iterations} | ${cacheAvgMs.toFixed(4)} ms | **${speedup}x faster** |`);

    await cache.close();
    if (fs.existsSync(benchDb)) fs.unlinkSync(benchDb);
}

runBenchmark();