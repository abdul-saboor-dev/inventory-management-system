import { useState } from "react";
import { validateProduct } from "../lib/inventory.js";

const inputClassName =
  "min-h-11 w-full rounded-md border border-[#c9d2cb] bg-white px-3 text-sm text-[#1c2420] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b] aria-[invalid=true]:border-[#a33b2e]";

const FIELDS = [
  { key: "name", label: "Product name", type: "text", autoComplete: "off" },
  { key: "sku", label: "SKU", type: "text", autoComplete: "off", hint: "Letters, numbers, and hyphens, like KB-01." },
  { key: "category", label: "Category", type: "text", autoComplete: "off" },
  { key: "price", label: "Price (PKR)", type: "number", min: "0", step: "0.01", inputMode: "decimal" },
  { key: "quantity", label: "Quantity in stock", type: "number", min: "0", step: "1", inputMode: "numeric" },
  { key: "reorderLevel", label: "Reorder level", type: "number", min: "0", step: "1", inputMode: "numeric", hint: "At or below this quantity, the product counts as low stock." },
];

function initialValues(product) {
  if (!product) {
    return { name: "", sku: "", category: "", price: "", quantity: "", reorderLevel: "" };
  }
  return {
    name: product.name,
    sku: product.sku,
    category: product.category,
    price: String(product.price),
    quantity: String(product.quantity),
    reorderLevel: String(product.reorderLevel),
  };
}

// Add and edit share one form. Validation lives in lib/inventory.js so the
// rules are tested without rendering anything. Saving hands the clean
// product back to the page, which sends it to the API. If the server
// rejects it, the page returns false and the form stays open.
export default function ProductForm({ product = null, products, onSave, onCancel }) {
  const [values, setValues] = useState(() => initialValues(product));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const editing = product !== null;

  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateProduct(values, products, editing ? product.sku : null);
    setErrors(result.errors);
    if (result.product) {
      setSaving(true);
      try {
        await onSave(result.product, editing ? product.sku : null);
      } finally {
        setSaving(false);
      }
      return;
    }
    const firstErrorField = FIELDS.find((field) => result.errors[field.key]);
    if (firstErrorField) {
      document.getElementById(`product-form-${firstErrorField.key}`)?.focus();
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby="product-form-title"
      className="mt-6 rounded-lg border border-[#dde2dc] bg-white px-5 py-5"
    >
      <h2 id="product-form-title" className="text-base font-semibold">
        {editing ? `Edit ${product.name}` : "Add a product"}
      </h2>
      <p className="mt-1 text-sm leading-6 text-[#4c5a53]">
        Products are saved on the server, so they are still here when you
        come back.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const error = errors[field.key];
          const describedBy = [
            field.hint ? `product-form-${field.key}-hint` : null,
            error ? `product-form-${field.key}-error` : null,
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <div key={field.key}>
              <label htmlFor={`product-form-${field.key}`} className="text-sm font-medium">
                {field.label}
              </label>
              <input
                id={`product-form-${field.key}`}
                type={field.type}
                min={field.min}
                step={field.step}
                inputMode={field.inputMode}
                autoComplete={field.autoComplete}
                value={values[field.key]}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy || undefined}
                onChange={(event) =>
                  setValues((current) => ({ ...current, [field.key]: event.target.value }))
                }
                className={`${inputClassName} mt-1`}
              />
              {field.hint && (
                <p id={`product-form-${field.key}-hint`} className="mt-1 text-sm text-[#4c5a53]">
                  {field.hint}
                </p>
              )}
              {error && (
                <p id={`product-form-${field.key}-error`} className="mt-1 text-sm font-medium text-[#a33b2e]">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-md bg-[#17352b] px-4 text-sm font-medium text-white hover:bg-[#1f4638] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : editing ? "Save changes" : "Add product"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="min-h-11 rounded-md border border-[#c9d2cb] bg-white px-4 text-sm font-medium hover:bg-[#eef1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17352b]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
