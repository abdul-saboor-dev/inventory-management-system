import { formatMoney, summarizeInventory } from "../lib/inventory.js";

// Movements stay empty until stock in and stock out are built. Products
// come from the shared catalogue in App, so totals move as products are
// added or edited.
const MOVEMENTS = [];

function SummaryCard({ label, value, note, accent }) {
  return (
    <article
      className={`rounded-lg border bg-white px-5 py-4 ${
        accent ? "border-[#e8b34b]" : "border-[#dde2dc]"
      }`}
    >
      <h2 className="text-sm font-medium text-[#4c5a53]">{label}</h2>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-[#4c5a53]">{note}</p>
    </article>
  );
}

export default function DashboardPage({ products = [] }) {
  const summary = summarizeInventory(products, MOVEMENTS);

  return (
    <section aria-labelledby="page-title" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 id="page-title" className="text-2xl font-semibold tracking-tight">
        Dashboard
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4c5a53]">
        A first look at the stockroom. Totals below are worked out from the
        product list{products.length === 0 ? ", which is empty until products are added" : ""}.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Products"
          value={summary.totalProducts}
          note="Distinct items in the catalogue."
        />
        <SummaryCard
          label="Units in stock"
          value={summary.totalUnits}
          note="Every unit across all products."
        />
        <SummaryCard
          label="Low stock"
          value={summary.lowStockCount}
          note="At or below their reorder level."
          accent={summary.lowStockCount > 0}
        />
        <SummaryCard
          label="Stock value"
          value={formatMoney(summary.stockValue)}
          note="Quantity multiplied by price."
        />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-[#dde2dc] bg-white px-5 py-5">
          <h2 className="text-base font-semibold">Needs reordering</h2>
          {summary.lowStock.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-[#4c5a53]">
              Nothing needs reordering. Low stock items will be listed here,
              emptiest first, once products exist.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#eef1ee]">
              {summary.lowStock.map((product) => (
                <li key={product.sku} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span className="font-medium">{product.name}</span>{" "}
                    <span className="text-[#4c5a53]">({product.sku})</span>
                  </span>
                  <span className="font-medium">{product.quantity} left</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-lg border border-[#dde2dc] bg-white px-5 py-5">
          <h2 className="text-base font-semibold">Recent movement</h2>
          {summary.recentMovements.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-[#4c5a53]">
              No stock has moved yet. The latest stock in and stock out
              entries will appear here.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#eef1ee]">
              {summary.recentMovements.map((movement) => (
                <li key={movement.id} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm">
                  <span className="font-medium">{movement.productName}</span>
                  <span>
                    {movement.type === "in" ? "Stock in" : "Stock out"} · {movement.quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}
