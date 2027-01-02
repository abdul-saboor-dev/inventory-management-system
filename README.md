# Inventory Management System

An inventory management system built in daily entries, morning and evening. Each entry is one real, working step, so the project grows in public day by day.

## What it will do

- Products with SKU, category, price, and stock quantity
- Stock in and stock out movements with history
- Low stock alerts
- Suppliers and categories
- Authentication with admin and staff roles
- Reports for stock value and movement history

## Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express
- Database: MongoDB, Mongoose, Zod validation
- Auth: JWT, role based access

## Daily entries

- **2026-12-31 (Day 1, Evening)** · Created the repository, project plan, roadmap, and repository structure.
- **2026-12-31 (Day 1, Evening, second entry)** · Built the frontend scaffold with React, Vite, and Tailwind CSS: a layout shell with sidebar navigation, a mobile menu, and honest empty states for each planned screen. Verified with a production build.

- **2027-01-01 (Day 2, Morning)** · Built the dashboard screen with summary cards for products, units in stock, low stock, and stock value, plus reordering and recent movement panels. Totals are computed by tested summary functions from the product list, which is still empty, so the dashboard shows honest zeros. The Day 1 frontend scaffold ships in this same commit.

- **2027-01-01 (Day 2, Midday)** · Built the product list screen with search by name or SKU plus category and stock level filters, a live match count, and separate empty states for no products and no matches. The search and filter logic is covered by tests, and the catalogue stays empty until products are added.

- **2027-01-01 (Day 2, Night)** · Built the add and edit product form with tested validation for name, SKU, category, price, quantity, and reorder level, including duplicate SKU checks. The catalogue now lives in shared app state, so saved products appear in the list and move the dashboard totals for the browser session until the backend is connected.

- **2027-01-01 (Day 2, Evening)** · Scaffolded the backend with Node.js and Express: an app factory with JSON body parsing, a `GET /api/health` route, JSON 404 and error handling, and a server entry point on port 4000. Covered by tests for the health route, unknown routes, and malformed JSON.
- **2027-01-02 (Day 3, Morning)** · Added the product model and validation on the backend: a Mongoose schema with a unique uppercase SKU, category index, and timestamps, Zod schemas for full and partial product input that trim text and report one error per field, and a MongoDB connection helper that reads `MONGODB_URI` from the environment. Covered by tests that run without a database connection.
- **2027-01-02 (Day 3, Midday)** · Added the product CRUD API: list with search and category filter, read, create, partial update, and delete under `/api/products`, with field errors for invalid input and a conflict response for a duplicate SKU. Covered by HTTP tests against an in-memory model stand-in, so they run without a database.
- **2027-01-02 (Day 3, Night)** · Connected the frontend to the product API: the catalogue loads from `GET /api/products` on start, adding and editing save through the API, and the list has loading, error, and retry states when the backend is unreachable. Vite proxies `/api` to the backend in development, and the API client is covered by tests with a fake fetch.
- **2027-01-02 (Day 3, Evening)** · Added stock in and stock out movements on the backend: each movement records the product, type, quantity, an optional note, and the balance afterwards, and the product count moves in the same atomic update so stock out can never take more than is on hand. Movements list newest first with product and type filters, covered by HTTP tests against in-memory model stand-ins.

See [PLAN.md](PLAN.md) for the full daily entry roadmap.

## Running it locally

```bash
cd backend
npm install
npm run dev
```

Then open `http://localhost:4000/api/health`. Set `PORT` in the environment to use a different port. Set `MONGODB_URI` so product endpoints can reach MongoDB.

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to the backend on port 4000. To use a deployed API instead, set `VITE_API_BASE_URL` (see `frontend/.env.example`).

Product endpoints: `GET /api/products` (optional `q` and `category` query parameters), `GET /api/products/:id`, `POST /api/products`, `PATCH /api/products/:id`, and `DELETE /api/products/:id`. Stock movement endpoints: `GET /api/stock-movements` (optional `productId` and `type` query parameters) and `POST /api/stock-movements` with `productId`, `type` (`in` or `out`), `quantity`, and an optional `note`.
