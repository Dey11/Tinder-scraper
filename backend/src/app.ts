import cors from "cors";
import express from "express";
import helmet from "helmet";
import { getConfig } from "./config";
import { prisma } from "./lib/prisma";
import { accessRouter } from "./routes/access.route";
import { jobRouter } from "./routes/jobs.route";

export function createApp() {
  const config = getConfig();
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: config.FRONTEND_ORIGIN,
      credentials: true,
      methods: ["GET", "POST"],
    }),
  );
  app.use(express.json({ limit: "64kb" }));

  app.get("/health/live", (_request, response) => {
    response.status(200).json({ status: "ok" });
  });
  app.get("/health/ready", async (_request, response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      response.status(200).json({ status: "ready" });
    } catch {
      response.status(503).json({ status: "unavailable" });
    }
  });

  app.use("/api/v1/access", accessRouter);
  app.use("/api/v1/jobs", jobRouter);

  app.use((_request, response) => {
    response.status(404).json({ message: "Not found" });
  });

  app.use(
    (
      _error: unknown,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      response.status(500).json({ message: "Internal server error" });
    },
  );

  return app;
}
