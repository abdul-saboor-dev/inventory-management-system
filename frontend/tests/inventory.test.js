import assert from "node:assert/strict";
import test from "node:test";

import {
  filterProducts,
  isLowStock,
  productCategories,
  stockStatus,
  summarizeInventory,
  upsertProduct,
  validateProduct,
} from "../src/lib/inventory.js";

const products = [
  { sku: "KB-01", name: "Keyboard", category: "Accessories", quantity: 12, price: 4500, reorderLevel: 5 },
  { sku: "MS-01", name: "Mouse", category: "Accessories", quantity: 3, price: 1800, reorderLevel: 5 },
  { sku: "CB-01", name: "Cable", category: "Cables", quantity: 5, price: 600, reorderLevel: 5 },
  { sku: "MN-01", name: "Monitor", category: "Displays", quantity: 0, price: 32000, reorderLevel: 2 },
];

test("empty inventory summarises to zeros", () => {
  const summary = summarizeInventory([], []);
  assert.equal(summary.totalProducts, 0);
  assert.equal(summary.totalUnits, 0);
  assert.equal(summary.lowStockCount, 0);
  assert.equal(summary.stockValue, 0);
  assert.deepEqual(summary.lowStock, []);
  assert.deepEqual(summary.recentMovements, []);
});

test("totals and stock value are computed from the products", () => {
  const summary = summarizeInventory(products, []);
  assert.equal(summary.totalProducts, 4);
  assert.equal(summary.totalUnits, 20);
  assert.equal(summary.stockValue, 12 * 4500 + 3 * 1800 + 5 * 600);
});

test("low stock includes the reorder level and sorts emptiest first", () => {
  const summary = summarizeInventory(products, []);
  assert.deepEqual(
    summary.lowStock.map((product) => product.sku),
    ["MN-01", "MS-01", "CB-01"],
  );
  assert.equal(isLowStock(products[0]), false);
});

test("recent movements are newest first and capped at five", () => {
  const movements = Array.from({ length: 7 }, (_, index) => ({
    id: index + 1,
    productName: "Keyboard",
    type: "in",
    quantity: 1,
    createdAt: `2027-01-0${index + 1}T10:00:00Z`,
  }));
  const summary = summarizeInventory([], movements);
  assert.deepEqual(
    summary.recentMovements.map((movement) => movement.id),
    [7, 6, 5, 4, 3],
  );
});

test("stock status separates out of stock from low stock", () => {
  assert.equal(stockStatus(products[0]), "in-stock");
  assert.equal(stockStatus(products[1]), "low-stock");
  assert.equal(stockStatus(products[3]), "out-of-stock");
});

test("categories are unique and sorted", () => {
  assert.deepEqual(productCategories(products), ["Accessories", "Cables", "Displays"]);
  assert.deepEqual(productCategories([]), []);
});

test("search matches name and SKU without case sensitivity", () => {
  assert.deepEqual(
    filterProducts(products, { query: " key " }).map((product) => product.sku),
    ["KB-01"],
  );
  assert.deepEqual(
    filterProducts(products, { query: "mn-" }).map((product) => product.sku),
    ["MN-01"],
  );
});

test("category and stock filters combine with search", () => {
  assert.deepEqual(
    filterProducts(products, { category: "Accessories", status: "low-stock" }).map(
      (product) => product.sku,
    ),
    ["MS-01"],
  );
  assert.deepEqual(filterProducts(products, { query: "mouse", category: "Cables" }), []);
  assert.deepEqual(
    filterProducts(products).map((product) => product.name),
    ["Cable", "Keyboard", "Monitor", "Mouse"],
  );
});

test("a valid form entry becomes a clean product", () => {
  const { errors, product } = validateProduct(
    { name: "  Headphones ", sku: " hd-01 ", category: "Audio", price: "6500", quantity: "12", reorderLevel: "5" },
    products,
  );
  assert.deepEqual(errors, {});
  assert.deepEqual(product, {
    sku: "HD-01",
    name: "Headphones",
    category: "Audio",
    quantity: 12,
    price: 6500,
    reorderLevel: 5,
  });
});

test("blank and out of range fields each get an error", () => {
  const { errors, product } = validateProduct(
    { name: "", sku: "bad sku!", category: " ", price: "-1", quantity: "2.5", reorderLevel: "" },
    products,
  );
  assert.equal(product, null);
  assert.deepEqual(Object.keys(errors).sort(), [
    "category",
    "name",
    "price",
    "quantity",
    "reorderLevel",
    "sku",
  ]);
});

test("a duplicate SKU is rejected, but editing keeps its own SKU", () => {
  const values = { name: "Keyboard", sku: "KB-01", category: "Accessories", price: "4500", quantity: "12", reorderLevel: "5" };
  assert.match(validateProduct(values, products).errors.sku, /already uses/);
  assert.deepEqual(validateProduct(values, products, "KB-01").errors, {});
});

test("upsert adds new products and replaces edited ones in place", () => {
  const added = upsertProduct(products, { sku: "HD-01", name: "Headphones" });
  assert.equal(added.length, products.length + 1);
  assert.equal(added.at(-1).sku, "HD-01");

  const edited = upsertProduct(products, { ...products[1], quantity: 9 }, "MS-01");
  assert.equal(edited.length, products.length);
  assert.equal(edited[1].quantity, 9);
  assert.equal(products[1].quantity, 3);
});
