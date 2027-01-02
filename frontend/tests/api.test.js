import assert from "node:assert/strict";
import test from "node:test";

import { ApiError, createProductsApi, normalizeProduct } from "../src/lib/api.js";

function fakeFetch(handler) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return handler(url, options);
  };
  return { calls, fetchImpl };
}

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return { ok, status, json: async () => body };
}

test("listProducts reads the catalogue and renames _id to id", async () => {
  const { calls, fetchImpl } = fakeFetch(async () =>
    jsonResponse({
      products: [
        { _id: "abc123", sku: "KB-01", name: "Keyboard", category: "Accessories", quantity: 12, price: 4500, reorderLevel: 5 },
      ],
    }),
  );
  const api = createProductsApi({ fetchImpl });

  const products = await api.listProducts();

  assert.equal(calls[0].url, "/api/products");
  assert.equal(products[0].id, "abc123");
  assert.equal(products[0]._id, undefined);
  assert.equal(products[0].sku, "KB-01");
});

test("createProduct posts the product and returns the saved copy", async () => {
  const { calls, fetchImpl } = fakeFetch(async () =>
    jsonResponse({ product: { _id: "new1", sku: "MS-01", name: "Mouse" } }, { status: 201 }),
  );
  const api = createProductsApi({ baseUrl: "https://api.example.com/api/", fetchImpl });

  const saved = await api.createProduct({ sku: "MS-01", name: "Mouse" });

  assert.equal(calls[0].url, "https://api.example.com/api/products");
  assert.equal(calls[0].options.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].options.body), { sku: "MS-01", name: "Mouse" });
  assert.equal(saved.id, "new1");
});

test("updateProduct patches by id", async () => {
  const { calls, fetchImpl } = fakeFetch(async () =>
    jsonResponse({ product: { _id: "abc123", sku: "KB-01", quantity: 9 } }),
  );
  const api = createProductsApi({ fetchImpl });

  const saved = await api.updateProduct("abc123", { quantity: 9 });

  assert.equal(calls[0].url, "/api/products/abc123");
  assert.equal(calls[0].options.method, "PATCH");
  assert.equal(saved.quantity, 9);
});

test("field errors from the API surface as the message and stay attached", async () => {
  const { fetchImpl } = fakeFetch(async () =>
    jsonResponse(
      { errors: { sku: "A product with this SKU already exists." } },
      { ok: false, status: 409 },
    ),
  );
  const api = createProductsApi({ fetchImpl });

  await assert.rejects(
    () => api.createProduct({ sku: "KB-01" }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.message, "A product with this SKU already exists.");
      assert.equal(err.fieldErrors.sku, "A product with this SKU already exists.");
      return true;
    },
  );
});

test("an unreachable server gives a plain, actionable error", async () => {
  const api = createProductsApi({
    fetchImpl: async () => {
      throw new Error("network down");
    },
  });

  await assert.rejects(() => api.listProducts(), /Could not reach the server/);
});

test("normalizeProduct keeps an existing id", () => {
  assert.equal(normalizeProduct({ id: "x1", sku: "KB-01" }).id, "x1");
});
