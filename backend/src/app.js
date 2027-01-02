import express from "express";

import { createProductsRouter } from "./routes/products.js";
import { createStockMovementsRouter } from "./routes/stockMovements.js";

export function createApp({ productModel, stockMovementModel } = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      service: "inventory-api",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/products", createProductsRouter({ productModel }));
  app.use(
    "/api/stock-movements",
    createStockMovementsRouter({ productModel, stockMovementModel }),
  );

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  // Express recognises an error handler by its four arguments.
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Request body is not valid JSON" });
    }
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
