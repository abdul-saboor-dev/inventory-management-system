import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { createApp } from "../src/app.js";

// In-memory stand-in with the same surface the routes use, including the
// duplicate key error MongoDB raises for a repeated SKU.
function createFakeProductModel() {
  const store = new Map();
  let nextId = 1;

  function assertUniqueSku(sku, exceptId) {
    for (const product of store.values()) {
      if (product.sku === sku && product.id !== exceptId) {
        const err = new Error("duplicate key");
        err.code = 11000;
        throw err;
      }
    }
  }

  return {
    find(filter) {
      let results = [...store.values()];
      if (filter.category) {
        results = results.filter((p) => p.category === filter.category);
      }
      if (filter.$or) {
        results = results.filter((p) =>
          filter.$or.some(
            (clause) =>
              (clause.name && clause.name.test(p.name)) ||
              (clause.sku && clause.sku.test(p.sku)),
          ),
        );
      }
      return { sort: async () => results };
    },
    async findById(id) {
      return store.get(id) ?? null;
    },
    async create(data) {
      assertUniqueSku(data.sku);
      const id = String(nextId++).padStart(24, "0");
      const product = { id, ...data };
      store.set(id, product);
      return product;
    },
    async findByIdAndUpdate(id, data) {
      const existing = store.get(id);
      if (!existing) return null;
      if (data.sku) assertUniqueSku(data.sku, id);
      const updated = { ...existing, ...data };
      store.set(id, updated);
      return updated;
    },
    async findByIdAndDelete(id) {
      const existing = store.get(id) ?? null;
      store.delete(id);
      return existing;
    },
  };
}

let server;
let baseUrl;

before(async () => {
  server = createApp({ productModel: createFakeProductModel() }).listen(0);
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

const keyboard = {
  sku: "kb-01",
  name: "Wireless keyboard",
  category: "Peripherals",
  price: 4500,
  quantity: 12,
  reorderLevel: 3,
};

test("products can be created, listed, read, updated, and deleted", async () => {
  const created = await send("/api/products", {
    method: "POST",
    body: JSON.stringify(keyboard),
  });
  assert.equal(created.status, 201);
  const { product } = await created.json();
  assert.equal(product.sku, "KB-01");

  const list = await send("/api/products");
  assert.equal(list.status, 200);
  assert.equal((await list.json()).products.length, 1);

  const search = await send("/api/products?q=keyb&category=Peripherals");
  assert.equal((await search.json()).products.length, 1);
  const noMatch = await send("/api/products?q=mouse");
  assert.equal((await noMatch.json()).products.length, 0);

  const read = await send(`/api/products/${product.id}`);
  assert.equal(read.status, 200);
  assert.equal((await read.json()).product.name, "Wireless keyboard");

  const updated = await send(`/api/products/${product.id}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity: 9 }),
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).product.quantity, 9);

  const removed = await send(`/api/products/${product.id}`, {
    method: "DELETE",
  });
  assert.equal(removed.status, 204);

  const gone = await send(`/api/products/${product.id}`);
  assert.equal(gone.status, 404);
});

test("invalid input returns field errors and a duplicate SKU conflicts", async () => {
  const invalid = await send("/api/products", {
    method: "POST",
    body: JSON.stringify({ sku: "bad sku!", price: -1 }),
  });
  assert.equal(invalid.status, 400);
  const { errors } = await invalid.json();
  assert.ok(errors.sku);
  assert.ok(errors.name);
  assert.ok(errors.price);

  const first = await send("/api/products", {
    method: "POST",
    body: JSON.stringify({ ...keyboard, sku: "MS-01", name: "Mouse" }),
  });
  assert.equal(first.status, 201);

  const duplicate = await send("/api/products", {
    method: "POST",
    body: JSON.stringify({ ...keyboard, sku: "ms-01", name: "Other mouse" }),
  });
  assert.equal(duplicate.status, 409);
  assert.ok((await duplicate.json()).errors.sku);
});

test("unknown and malformed ids return a JSON 404", async () => {
  for (const id of ["0".repeat(24), "not-an-id"]) {
    const response = await send(`/api/products/${id}`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Product not found" });
  }

  const emptyUpdate = await send(`/api/products/${"0".repeat(24)}`, {
    method: "PATCH",
    body: JSON.stringify({}),
  });
  assert.equal(emptyUpdate.status, 400);
});
