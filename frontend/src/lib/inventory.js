// Pure inventory maths for the dashboard and product list. The same shapes
// will come from the API later: a product has sku, name, category, quantity,
// price, and reorderLevel.

export function isLowStock(product) {
  return product.quantity <= product.reorderLevel;
}

export function summarizeInventory(products, movements) {
  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const stockValue = products.reduce(
    (sum, product) => sum + product.quantity * product.price,
    0,
  );
  const lowStock = products
    .filter(isLowStock)
    .sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name));
  const recentMovements = [...movements]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  return {
    totalProducts: products.length,
    totalUnits,
    lowStockCount: lowStock.length,
    stockValue,
    lowStock,
    recentMovements,
  };
}

export function stockStatus(product) {
  if (product.quantity <= 0) return "out-of-stock";
  if (isLowStock(product)) return "low-stock";
  return "in-stock";
}

export function productCategories(products) {
  return [...new Set(products.map((product) => product.category).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b),
  );
}

// Search matches name or SKU, ignoring case and surrounding spaces. Category
// and status use "all" to mean no filter. Results sort by name so the list
// order stays steady while typing.
export function filterProducts(products, { query = "", category = "all", status = "all" } = {}) {
  const needle = query.trim().toLowerCase();
  return products
    .filter((product) => {
      const matchesQuery =
        needle === "" ||
        product.name.toLowerCase().includes(needle) ||
        product.sku.toLowerCase().includes(needle);
      const matchesCategory = category === "all" || product.category === category;
      const matchesStatus = status === "all" || stockStatus(product) === status;
      return matchesQuery && matchesCategory && matchesStatus;
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.sku.localeCompare(b.sku));
}

export function formatMoney(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(value);
}

// Product form validation. Values arrive as strings from the form, so this
// trims text, converts numbers, and reports one clear error per field.
// A SKU must be unique across the catalogue, ignoring case. When editing,
// the product being edited does not clash with itself.
export function validateProduct(values, products, editingSku = null) {
  const errors = {};
  const name = String(values.name ?? "").trim();
  const sku = String(values.sku ?? "").trim().toUpperCase();
  const category = String(values.category ?? "").trim();
  const price = Number(values.price);
  const quantity = Number(values.quantity);
  const reorderLevel = Number(values.reorderLevel);

  if (name === "") errors.name = "Give the product a name.";
  if (sku === "") {
    errors.sku = "Give the product a SKU.";
  } else if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(sku)) {
    errors.sku = "Use letters, numbers, and hyphens only, like KB-01.";
  } else if (
    products.some(
      (product) =>
        product.sku.toUpperCase() === sku &&
        product.sku.toUpperCase() !== String(editingSku ?? "").toUpperCase(),
    )
  ) {
    errors.sku = "Another product already uses this SKU.";
  }
  if (category === "") errors.category = "Give the product a category.";
  if (String(values.price ?? "").trim() === "" || !Number.isFinite(price) || price < 0) {
    errors.price = "Enter a price of 0 or more.";
  }
  if (
    String(values.quantity ?? "").trim() === "" ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    errors.quantity = "Enter a whole number of 0 or more.";
  }
  if (
    String(values.reorderLevel ?? "").trim() === "" ||
    !Number.isInteger(reorderLevel) ||
    reorderLevel < 0
  ) {
    errors.reorderLevel = "Enter a whole number of 0 or more.";
  }

  if (Object.keys(errors).length > 0) return { errors, product: null };
  return {
    errors,
    product: { sku, name, category, quantity, price, reorderLevel },
  };
}

// Adds a new product, or replaces the one being edited in place so the
// catalogue order does not jump around after an edit.
export function upsertProduct(products, product, editingSku = null) {
  if (editingSku === null) return [...products, product];
  return products.map((existing) =>
    existing.sku === editingSku ? product : existing,
  );
}
