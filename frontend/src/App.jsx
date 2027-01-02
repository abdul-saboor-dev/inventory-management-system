import { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import PlaceholderPage from "./pages/PlaceholderPage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import { productsApi } from "./lib/api.js";

const VIEWS = {
  dashboard: {
    title: "Dashboard",
    description: "Stock totals and low stock warnings from the product catalogue.",
  },
  products: {
    title: "Products",
    description: "Search the catalogue by name or SKU, then narrow it by category or stock level.",
  },
  movements: {
    title: "Stock movements",
    description: "Stock in and stock out entries will be recorded here with their history.",
  },
  suppliers: {
    title: "Suppliers",
    description: "Supplier records will be managed here once the suppliers module is built.",
  },
  reports: {
    title: "Reports",
    description: "Stock value and movement history reports will be generated here.",
  },
};

export default function App() {
  const [activeView, setActiveView] = useState("dashboard");
  const [navOpen, setNavOpen] = useState(false);
  // The catalogue lives here so the dashboard totals and the product list
  // read the same products. It loads from the API on start, and saves go
  // back through the API so the server stays the source of truth.
  const [products, setProducts] = useState([]);
  const [loadState, setLoadState] = useState("loading");
  const [loadError, setLoadError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoadState("loading");
    setLoadError("");
    try {
      setProducts(await productsApi.listProducts());
      setLoadState("ready");
    } catch (err) {
      setLoadState("error");
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function saveProduct(product, editingSku) {
    const existing = editingSku
      ? products.find((item) => item.sku === editingSku)
      : null;
    const saved = existing?.id
      ? await productsApi.updateProduct(existing.id, product)
      : await productsApi.createProduct(product);
    setProducts((current) => {
      const index = current.findIndex(
        (item) => item.id === saved.id || item.sku === editingSku,
      );
      if (index === -1) return [...current, saved];
      return current.map((item, i) => (i === index ? saved : item));
    });
    setLoadState("ready");
    setLoadError("");
    return saved;
  }
  const view = VIEWS[activeView];

  return (
    <div className="flex min-h-screen">
      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        open={navOpen}
        onClose={() => setNavOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 items-center gap-3 border-b border-[#dde2dc] bg-white px-4 sm:px-6">
          <button
            type="button"
            aria-label="Open navigation"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md border border-[#c9d2cb] text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b] lg:hidden"
          >
            <span aria-hidden="true">&#9776;</span>
          </button>
          <p className="text-sm font-medium text-[#4c5a53]">
            Inventory <span aria-hidden="true">/</span> {view.title}
          </p>
        </header>
        <main className="flex-1">
          {activeView === "dashboard" ? (
            <DashboardPage products={products} />
          ) : activeView === "products" ? (
            <ProductsPage
              products={products}
              onSaveProduct={saveProduct}
              loadState={loadState}
              loadError={loadError}
              onRetry={loadProducts}
            />
          ) : (
            <PlaceholderPage title={view.title} description={view.description} />
          )}
        </main>
      </div>
    </div>
  );
}
