import assert from "node:assert/strict";
import test from "node:test";

import { isLowStock, summarizeInventory } from "../src/lib/inventory.js";

const products = [
  { sku: "KB-01", name: "Keyboard", quantity: 12, price: 4500, reorderLevel: 5 },
  { sku: "MS-01", name: "Mouse", quantity: 3, price: 1800, reorderLevel: 5 },
  { sku: "CB-01", name: "Cable", quantity: 5, price: 600, reorderLevel: 5 },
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
  assert.equal(summary.totalProducts, 3);
  assert.equal(summary.totalUnits, 20);
  assert.equal(summary.stockValue, 12 * 4500 + 3 * 1800 + 5 * 600);
});

test("low stock includes the reorder level and sorts emptiest first", () => {
  const summary = summarizeInventory(products, []);
  assert.deepEqual(
    summary.lowStock.map((product) => product.sku),
    ["MS-01", "CB-01"],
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
