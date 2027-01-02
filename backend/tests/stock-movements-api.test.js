import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { createApp } from "../src/app.js";

// In-memory stand-ins with the same surface the routes use. The product
// stand-in honours the quantity condition and $inc update, which is what
// keeps stock out from taking more than is on hand.
function createFakeProductModel() {
  const store = new Map();
  const product = {
    id: "0".repeat(23) + "1",
    sku: "KB-01",
    name: "Wireless keyboard",
    category: "Peripherals",
    price: 4500,
    quantity: 12,
    reorderLevel: 3,
  };
  store.set(product.id, product);

  return {
    product,
    async findById(id) {
      return store.get(id) ?? null;
    },
    async findOneAndUpdate(filter, update) {
      const existing = store.get(filter._id);
      if (!existing) return null;
      if (filter.quantity && existing.quantity < filter.quantity.$gte) {
        return null;
      }
      existing.quantity += update.$inc.quantity;
      return existing;
    },
  };
}

function createFakeStockMovementModel() {
  const movements = [];
  let nextId = 1;
  return {
    find(filter) {
      let results = [...movements];
      if (filter.product) {
        results = results.filter((m) => m.product === filter.product);
      }
      if (filter.type) results = results.filter((m) => m.type === filter.type);
      return { sort: async () => results.reverse() };
    },
    async create(data) {
      const movement = { id: String(nextId++).padStart(24, "0"), ...data };
      movements.push(movement);
      return movement;
    },
  };
}

let server;
let baseUrl;
let productModel;

before(async () => {
  productModel = createFakeProductModel();
  server = createApp({
    productModel,
    stockMovementModel: createFakeStockMovementModel(),
  }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

function send(path, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    headers: { "content-type": "application/json" },
    ...options,
  });
}

test("stock in and stock out move the count and record the balance", async () => {
  const productId = productModel.product.id;

  const stockedIn = await send("/api/stock-movements", {
    method: "POST",
    body: JSON.stringify({
      productId,
      type: "in",
      quantity: 8,
      note: "  Supplier delivery  ",
    }),
  });
  assert.equal(stockedIn.status, 201);
  const inBody = await stockedIn.json();
  assert.equal(inBody.product.quantity, 20);
  assert.equal(inBody.movement.balanceAfter, 20);
  assert.equal(inBody.movement.note, "Supplier delivery");

  const stockedOut = await send("/api/stock-movements", {
    method: "POST",
    body: JSON.stringify({ productId, type: "out", quantity: 5 }),
  });
  assert.equal(stockedOut.status, 201);
  const outBody = await stockedOut.json();
  assert.equal(outBody.product.quantity, 15);
  assert.equal(outBody.movement.balanceAfter, 15);
  assert.equal(outBody.movement.note, "");

  const list = await send(`/api/stock-movements?productId=${productId}`);
  assert.equal(list.status, 200);
  const { movements } = await list.json();
  assert.equal(movements.length, 2);
  assert.equal(movements[0].type, "out");

  const outOnly = await send("/api/stock-movements?type=out");
  assert.equal((await outOnly.json()).movements.length, 1);
});

test("stock out cannot take more than is on hand", async () => {
  const response = await send("/api/stock-movements", {
    method: "POST",
    body: JSON.stringify({
      productId: productModel.product.id,
      type: "out",
      quantity: 999,
    }),
  });
  assert.equal(response.status, 409);
  assert.match((await response.json()).errors.quantity, /Only 15 in stock/);
  assert.equal(productModel.product.quantity, 15);
});

test("invalid movements return field errors and unknown products 404", async () => {
  const invalid = await send("/api/stock-movements", {
    method: "POST",
    body: JSON.stringify({ type: "sideways", quantity: 0 }),
  });
  assert.equal(invalid.status, 400);
  const { errors } = await invalid.json();
  assert.ok(errors.productId);
  assert.ok(errors.type);
  assert.ok(errors.quantity);

  for (const productId of ["0".repeat(24), "not-an-id"]) {
    const response = await send("/api/stock-movements", {
      method: "POST",
      body: JSON.stringify({ productId, type: "in", quantity: 1 }),
    });
    assert.equal(response.status, 404);
  }

  const badFilter = await send("/api/stock-movements?type=sideways");
  assert.equal(badFilter.status, 400);
});
