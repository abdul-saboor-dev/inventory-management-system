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
