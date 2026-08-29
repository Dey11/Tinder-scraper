import "dotenv/config";
import { createApp } from "./app";
import { getConfig } from "./config";
import { prisma } from "./lib/prisma";

const config = getConfig();
const app = createApp();
const server = app.listen(config.PORT, () => {
  console.log(`API listening on port ${config.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}; shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
