import { useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import PlaceholderPage from "./pages/PlaceholderPage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import { upsertProduct } from "./lib/inventory.js";

const VIEWS = {
  dashboard: {
    title: "Dashboard",
    description: "Stock totals, low stock warnings, and recent movement will live here once products exist.",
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
  // read the same products. It starts empty and lasts for this browser
  // session until the API replaces it in a later entry.
  const [products, setProducts] = useState([]);

  function saveProduct(product, editingSku) {
    setProducts((current) => upsertProduct(current, product, editingSku));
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
            <ProductsPage products={products} onSaveProduct={saveProduct} />
          ) : (
            <PlaceholderPage title={view.title} description={view.description} />
          )}
        </main>
      </div>
    </div>
  );
}
