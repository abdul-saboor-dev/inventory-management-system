import { useMemo, useState } from "react";
import {
  filterProducts,
  formatMoney,
  productCategories,
  stockStatus,
} from "../lib/inventory.js";
import ProductForm from "../components/ProductForm.jsx";

// The catalogue is owned by App and passed in, so additions and edits here
// also move the dashboard totals. It starts empty, and the API replaces it
// in a later entry.

const STATUS_OPTIONS = [
  { value: "all", label: "All stock levels" },
  { value: "in-stock", label: "In stock" },
  { value: "low-stock", label: "Low stock" },
  { value: "out-of-stock", label: "Out of stock" },
];

const STATUS_LABELS = {
  "in-stock": "In stock",
  "low-stock": "Low stock",
  "out-of-stock": "Out of stock",
};

const inputClassName =
  "min-h-11 w-full rounded-md border border-[#c9d2cb] bg-white px-3 text-sm text-[#1c2420] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b]";

export default function ProductsPage({ products = [], onSaveProduct }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  // null, { type: "add" }, or { type: "edit", sku }
  const [formState, setFormState] = useState(null);
  const [savedMessage, setSavedMessage] = useState("");

  const categories = useMemo(() => productCategories(products), [products]);
  const results = useMemo(
    () => filterProducts(products, { query, category, status }),
    [products, query, category, status],
  );
  const filtersActive = query.trim() !== "" || category !== "all" || status !== "all";

  const editingProduct =
    formState?.type === "edit"
      ? products.find((product) => product.sku === formState.sku) ?? null
      : null;

  function handleSave(product, editingSku) {
    onSaveProduct(product, editingSku);
    setFormState(null);
    setSavedMessage(
      editingSku ? `Saved changes to ${product.name}.` : `Added ${product.name} to the catalogue.`,
    );
  }

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
  }

  return (
    <section
      aria-labelledby="page-title"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <h1 id="page-title" className="text-2xl font-semibold tracking-tight">
        Products
      </h1>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-2xl text-sm leading-6 text-[#4c5a53]">
          Search the catalogue by name or SKU, then narrow it by category or
          stock level.
          {products.length === 0 ? " The list is empty until products are added." : ""}
        </p>
        {formState === null && (
          <button
            type="button"
            onClick={() => {
              setSavedMessage("");
              setFormState({ type: "add" });
            }}
            className="min-h-11 shrink-0 rounded-md bg-[#17352b] px-4 text-sm font-medium text-white hover:bg-[#1f4638] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b]"
          >
            Add product
          </button>
        )}
      </div>

      {savedMessage && (
        <p aria-live="polite" className="mt-4 text-sm font-medium text-[#17352b]">
          {savedMessage}
        </p>
      )}

      {formState !== null && (
        <ProductForm
          key={formState.type === "edit" ? formState.sku : "add"}
          product={editingProduct}
          products={products}
          onSave={handleSave}
          onCancel={() => setFormState(null)}
        />
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="product-search" className="text-sm font-medium">
            Search
          </label>
          <input
            id="product-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name or SKU"
            className={`${inputClassName} mt-1`}
          />
        </div>
        <div>
          <label htmlFor="product-category" className="text-sm font-medium">
            Category
          </label>
          <select
            id="product-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={`${inputClassName} mt-1`}
          >
            <option value="all">All categories</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="product-status" className="text-sm font-medium">
            Stock level
          </label>
          <select
            id="product-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={`${inputClassName} mt-1`}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="mt-6 text-sm text-[#4c5a53]">
        {results.length === 1
          ? "1 product matches."
          : `${results.length} products match.`}
      </p>

      {products.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#b9c4bd] bg-white px-5 py-10 text-center">
          <p className="text-sm font-medium">No products yet.</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#4c5a53]">
            Use Add product above to put the first item in the catalogue
            with its SKU, category, price, and stock quantity.
          </p>
        </div>
      ) : results.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#b9c4bd] bg-white px-5 py-10 text-center">
          <p className="text-sm font-medium">No products match those filters.</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#4c5a53]">
            Try a shorter search, or clear the filters to see the full list.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 min-h-11 rounded-md bg-[#17352b] px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b]"
          >
            Clear search and filters
          </button>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#eef1ee] rounded-lg border border-[#dde2dc] bg-white">
          {results.map((product) => (
            <li
              key={product.sku}
              className="grid gap-2 px-5 py-4 text-sm sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <div>
                <p className="font-medium">{product.name}</p>
                <p className="mt-1 text-[#4c5a53]">
                  {product.sku} · {product.category}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:justify-end">
                <span>{formatMoney(product.price)}</span>
                <span className="text-[#4c5a53]">
                  {product.quantity} in stock
                </span>
                <span
                  className={`font-medium ${
                    stockStatus(product) === "in-stock"
                      ? "text-[#17352b]"
                      : "text-[#8a5a00]"
                  }`}
                >
                  {STATUS_LABELS[stockStatus(product)]}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSavedMessage("");
                    setFormState({ type: "edit", sku: product.sku });
                  }}
                  aria-label={`Edit ${product.name}`}
                  className="min-h-11 rounded-md border border-[#c9d2cb] bg-white px-3 text-sm font-medium hover:bg-[#eef1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b]"
                >
                  Edit
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {filtersActive && products.length > 0 && results.length > 0 && (
        <button
          type="button"
          onClick={clearFilters}
          className="mt-4 min-h-11 rounded-md border border-[#c9d2cb] bg-white px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b]"
        >
          Clear search and filters
        </button>
      )}
    </section>
  );
}
