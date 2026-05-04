import cors from "cors";
import express, { type Express } from "express";
import { ordersRouter } from "./routes/orders.js";

export function createApp(): Express {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use(ordersRouter);

  app.use((_req, res) => res.status(404).json({ error: "NOT_FOUND" }));

  return app;
}
