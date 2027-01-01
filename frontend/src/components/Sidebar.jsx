const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Products" },
  { id: "movements", label: "Stock movements" },
  { id: "suppliers", label: "Suppliers" },
  { id: "reports", label: "Reports" },
];

export default function Sidebar({ activeView, onSelect, open, onClose }) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#17352b] text-[#eef3f0] transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-lg font-semibold leading-tight">Stockroom</p>
          <p className="mt-1 text-sm text-[#b9cdc4]">Inventory management</p>
        </div>
        <nav aria-label="Main" className="flex-1 px-3 py-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = item.id === activeView;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      onSelect(item.id);
                      onClose();
                    }}
                    className={`flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b34b] ${
                      active
                        ? "bg-[#e8b34b] text-[#17352b]"
                        : "text-[#d7e4dd] hover:bg-white/10"
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="border-t border-white/10 px-5 py-4 text-xs text-[#b9cdc4]">
          Built in daily entries. Each screen arrives in its own step.
        </p>
      </aside>
    </>
  );
}
