import assert from "node:assert/strict";
import test from "node:test";

import { Product } from "../src/models/Product.js";
import { parseProductInput } from "../src/validation/product.js";

const valid = {
  sku: " kb-01 ",
  name: "  Wireless keyboard ",
  category: " Peripherals ",
  price: 4500,
  quantity: 12,
  reorderLevel: 3,
};

test("product input is trimmed and the SKU is uppercased", () => {
  const { data, errors } = parseProductInput(valid);
  assert.equal(errors, null);
  assert.deepEqual(data, {
    sku: "KB-01",
    name: "Wireless keyboard",
    category: "Peripherals",
    price: 4500,
    quantity: 12,
    reorderLevel: 3,
  });
});

test("reorder level defaults to zero when omitted", () => {
  const { reorderLevel, ...withoutReorder } = valid;
  const { data, errors } = parseProductInput(withoutReorder);
  assert.equal(errors, null);
  assert.equal(data.reorderLevel, 0);
});

test("invalid product input reports one error per field", () => {
  const { data, errors } = parseProductInput({
    sku: "bad sku!",
    name: " ",
    category: "",
    price: -1,
    quantity: 1.5,
    reorderLevel: -2,
  });
  assert.equal(data, null);
  assert.deepEqual(Object.keys(errors).sort(), [
    "category",
    "name",
    "price",
    "quantity",
    "reorderLevel",
    "sku",
  ]);
});

test("partial updates accept a subset and reject an empty body", () => {
  assert.deepEqual(parseProductInput({ price: 5000 }, { partial: true }).data, {
    price: 5000,
  });
  assert.equal(parseProductInput({}, { partial: true }).data, null);
});

test("product model validates without a database connection", async () => {
  const product = new Product({
    sku: "kb-01",
    name: "Wireless keyboard",
    category: "Peripherals",
    price: 4500,
    quantity: 12,
    reorderLevel: 3,
  });
  await product.validate();
  assert.equal(product.sku, "KB-01");
  assert.equal(product.toJSON().sku, "KB-01");
  assert.equal(product.toJSON().__v, undefined);

  const broken = new Product({ sku: "bad sku", price: -1, quantity: 1.5 });
  await assert.rejects(broken.validate(), (err) => {
    assert.ok(err.errors.sku);
    assert.ok(err.errors.name);
    assert.ok(err.errors.category);
    assert.ok(err.errors.price);
    assert.ok(err.errors.quantity);
    return true;
  });
});
