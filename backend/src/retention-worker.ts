import "dotenv/config";
import { getConfig } from "./config";
import { prisma } from "./lib/prisma";
import { deleteExpiredByokData } from "./repository/search.repository";

const config = getConfig();
const intervalMs = config.BYOK_CLEANUP_INTERVAL_MINUTES * 60 * 1000;

let activeCleanup: Promise<void> | undefined;
let shuttingDown = false;

/** Runs one cleanup at a time so a slow database cannot create overlapping sweeps. */
function runCleanup(): Promise<void> {
  if (activeCleanup) return activeCleanup;

  activeCleanup = deleteExpiredByokData()
    .then(({ searchLogs, locations }) => {
      if (searchLogs + locations > 0) {
        console.log(
          `Removed ${searchLogs} expired BYOK search logs and ${locations} expired BYOK location graphs`,
        );
      }
    })
    .catch(() => {
      console.error("BYOK retention cleanup failed");
    })
    .finally(() => {
      activeCleanup = undefined;
    });

  return activeCleanup;
}

const timer = setInterval(() => {
  if (!shuttingDown) void runCleanup();
}, intervalMs);

void runCleanup();
console.log(
  `BYOK retention worker running every ${config.BYOK_CLEANUP_INTERVAL_MINUTES} minutes`,
);

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(timer);
  console.log(`Received ${signal}; stopping BYOK retention worker`);
  await activeCleanup;
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
