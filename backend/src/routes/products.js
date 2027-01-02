import { Router } from "express";

import { Product } from "../models/Product.js";
import { parseProductInput } from "../validation/product.js";

// Product CRUD. The model is injected so tests can run the full HTTP layer
// against an in-memory stand-in, with no database connection needed. In
// production the real Mongoose model is used.
export function createProductsRouter({ productModel = Product } = {}) {
  const router = Router();

  router.get("/", async (req, res) => {
    const filter = {};
    const search = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const category =
      typeof req.query.category === "string" ? req.query.category.trim() : "";

    if (category) filter.category = category;
    if (search) {
      const pattern = new RegExp(escapeRegExp(search), "i");
      filter.$or = [{ name: pattern }, { sku: pattern }];
    }

    const products = await productModel.find(filter).sort({ createdAt: -1 });
    res.json({ products });
  });

  router.get("/:id", async (req, res) => {
    const product = await findProduct(productModel, req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    return res.json({ product });
  });

  router.post("/", async (req, res) => {
    const { data, errors } = parseProductInput(req.body ?? {});
    if (errors) return res.status(400).json({ errors });

    try {
      const product = await productModel.create(data);
      return res.status(201).json({ product });
    } catch (err) {
      if (isDuplicateSku(err)) return duplicateSku(res);
      throw err;
    }
  });

  router.patch("/:id", async (req, res) => {
    const { data, errors } = parseProductInput(req.body ?? {}, {
      partial: true,
    });
    if (errors) return res.status(400).json({ errors });
    if (!isProductId(req.params.id)) {
      return res.status(404).json({ error: "Product not found" });
    }

    try {
      const product = await productModel.findByIdAndUpdate(
        req.params.id,
        data,
        { new: true, runValidators: true },
      );
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      return res.json({ product });
    } catch (err) {
      if (isDuplicateSku(err)) return duplicateSku(res);
      throw err;
    }
  });

  router.delete("/:id", async (req, res) => {
    if (!isProductId(req.params.id)) {
      return res.status(404).json({ error: "Product not found" });
    }
    const product = await productModel.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    return res.status(204).end();
  });

  return router;
}

async function findProduct(productModel, id) {
  if (!isProductId(id)) return null;
  return productModel.findById(id);
}

// MongoDB ids are 24 hex characters. Anything else cannot match a product,
// so it is a plain not found rather than a database cast error.
function isProductId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

function isDuplicateSku(err) {
  return err?.code === 11000;
}

function duplicateSku(res) {
  return res
    .status(409)
    .json({ errors: { sku: "A product with this SKU already exists." } });
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
