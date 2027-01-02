// Product API client. The frontend talks to the Express backend under /api,
// which Vite proxies to port 4000 in development. Set VITE_API_BASE_URL to
// point at a deployed API instead. The fetch implementation is injectable so
// the request and error handling can be tested without a server.

export class ApiError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.fieldErrors = fieldErrors;
  }
}

// The API returns MongoDB documents, so the id arrives as _id. The UI works
// with a plain id everywhere else.
export function normalizeProduct(product) {
  if (!product) return product;
  const { _id, ...rest } = product;
  return { ...rest, id: product.id ?? _id };
}

export function createProductsApi({ baseUrl = "/api", fetchImpl = fetch } = {}) {
  const base = baseUrl.replace(/\/$/, "");

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetchImpl(`${base}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
    } catch {
      throw new ApiError(
        "Could not reach the server. Check that the backend is running, then try again.",
      );
    }

    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const fieldErrors = body?.errors ?? {};
      const firstFieldError = Object.values(fieldErrors)[0];
      throw new ApiError(
        firstFieldError ?? body?.error ?? "The server could not complete that request.",
        fieldErrors,
      );
    }
    return body;
  }

  return {
    async listProducts() {
      const body = await request("/products");
      return (body?.products ?? []).map(normalizeProduct);
    },

    async createProduct(product) {
      const body = await request("/products", {
        method: "POST",
        body: JSON.stringify(product),
      });
      return normalizeProduct(body.product);
    },

    async updateProduct(id, product) {
      const body = await request(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(product),
      });
      return normalizeProduct(body.product);
    },
  };
}

export const productsApi = createProductsApi({
  baseUrl: import.meta.env?.VITE_API_BASE_URL || "/api",
});
