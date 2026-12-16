import { processQueue } from "./processors/index.js";

const once = process.env.WORKER_ONCE === "1" || process.argv.includes("--once");

const results = await processQueue({ once });
console.log(JSON.stringify({ worker: "comprice-collectors", once, results }));

if (!once) {
  const intervalMs = Number(process.env.WORKER_POLL_MS ?? 2000);
  setInterval(() => {
    processQueue({ once: true }).catch((error) => {
      console.error(error);
    });
  }, intervalMs);
}
