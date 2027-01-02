import { Router } from "express";

import { Product } from "../models/Product.js";
import { StockMovement } from "../models/StockMovement.js";
import { parseStockMovementInput } from "../validation/stockMovement.js";

// Stock in and stock out. Models are injected so tests can run the full
// HTTP layer against in-memory stand-ins, with no database needed.
export function createStockMovementsRouter({
  productModel = Product,
  stockMovementModel = StockMovement,
} = {}) {
  const router = Router();

  router.get("/", async (req, res) => {
    const filter = {};
    const productId =
      typeof req.query.productId === "string" ? req.query.productId.trim() : "";
    const type = typeof req.query.type === "string" ? req.query.type.trim() : "";

    if (type && type !== "in" && type !== "out") {
      return res
        .status(400)
        .json({ errors: { type: "Choose stock in or stock out." } });
    }
    if (productId) {
      if (!isProductId(productId)) {
        return res.status(404).json({ error: "Product not found" });
      }
      filter.product = productId;
    }
    if (type) filter.type = type;

    const movements = await stockMovementModel
      .find(filter)
      .sort({ createdAt: -1 });
    return res.json({ movements });
  });

  router.post("/", async (req, res) => {
    const { data, errors } = parseStockMovementInput(req.body ?? {});
    if (errors) return res.status(400).json({ errors });
    if (!isProductId(data.productId)) {
      return res.status(404).json({ error: "Product not found" });
    }

    const delta = data.type === "in" ? data.quantity : -data.quantity;
    // For stock out, the quantity condition sits in the same atomic update,
    // so two requests at once cannot both take the last units and push the
    // count below zero.
    const filter = { _id: data.productId };
    if (data.type === "out") filter.quantity = { $gte: data.quantity };

    const product = await productModel.findOneAndUpdate(
      filter,
      { $inc: { quantity: delta } },
      { new: true, runValidators: true },
    );

    if (!product) {
      const existing = await productModel.findById(data.productId);
      if (!existing) {
        return res.status(404).json({ error: "Product not found" });
      }
      return res.status(409).json({
        errors: {
          quantity: `Only ${existing.quantity} in stock, so ${data.quantity} cannot go out.`,
        },
      });
    }

    try {
      const movement = await stockMovementModel.create({
        product: data.productId,
        type: data.type,
        quantity: data.quantity,
        balanceAfter: product.quantity,
        note: data.note,
      });
      return res.status(201).json({ movement, product });
    } catch (err) {
      // The count already moved. Put it back before failing, so the product
      // never shows stock that has no movement behind it.
      await productModel.findOneAndUpdate(
        { _id: data.productId },
        { $inc: { quantity: -delta } },
        { new: true },
      );
      throw err;
    }
  });

  return router;
}

function isProductId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}
