# POS: point-of-sale with a live SignalR dashboard

[![CI](https://github.com/SangitaZare/pos/actions/workflows/ci.yml/badge.svg)](https://github.com/SangitaZare/pos/actions/workflows/ci.yml)

A small point-of-sale system: a cashier screen with a product catalogue, cart and checkout, receipts with QR codes, and a store dashboard that updates in real time as sales are made. **ASP.NET Core (.NET 10) Web API + SignalR + Angular 21.**

![Live store dashboard](docs/screenshots/live-dashboard.png)

| Cashier screen | Receipt with QR code |
|---|---|
| ![Cashier cart](docs/screenshots/cashier-cart.png) | ![Receipt](docs/screenshots/receipt.png) |

## What it does

- **Cashier screen.** Tap products into a cart, adjust quantities, pick Cash / UPI / Card, check out. Out-of-stock products are disabled and low stock is flagged.
- **Server-side checkout rules.** The server decides the price (the client never sends one), merges duplicate cart lines, rejects unknown products and insufficient stock, and saves the sale, its line items and the stock reduction in one `SaveChanges`.
- **Receipts with QR codes.** Every sale has a receipt page, and `GET /api/sales/{id}/qr` returns a PNG QR code (QRCoder) that points to it. The base URL comes from the `ReceiptBaseUrl` setting.
- **Live dashboard over SignalR.** Revenue, sales count, items sold, average sale, a live sales tape, a low-stock panel and a payment split update as sales happen. A "Live" badge shows the connection state, with automatic reconnect.
- **Real-time events.** The API broadcasts `SaleCreated`, `StockUpdated`, `ProductChanged` and `ProductDeleted` from its controllers; the hub itself is listen-only.
- **Inventory endpoints.** Create, update and delete products, adjust stock (`PATCH /api/products/{id}/stock`, never below zero) and list low-stock items. A product with sales history cannot be deleted.
- **EF Core migrations** with SQLite and 3 seeded products, applied automatically at startup. Prices display in INR.

## Stack

| Layer | Tech |
|---|---|
| API | ASP.NET Core Web API (.NET 10), SignalR, EF Core with SQLite and migrations, QRCoder, Swagger UI |
| Frontend | Angular 21 (standalone components, signals), TypeScript, `@microsoft/signalr`, Vitest |

## Run it locally

```bash
# 1. API: creates pos.db and seeds 3 products on first start (migrations run at startup)
cd backend
dotnet run --launch-profile https          # https://localhost:7064 (Swagger UI at /swagger)

# 2. Frontend
cd frontend
npm install
npm start                                  # http://localhost:4200
```

Open **Cashier** (`/`) and **Dashboard** (`/dashboard`) in two windows, then complete a sale to watch the dashboard update. The frontend calls `https://localhost:7064` (set in `frontend/src/app/api.service.ts`), and the API allows CORS from `http://localhost:4200`.

## Repository layout

```
backend/    Controllers (Products, Sales), Hubs/PosHub.cs, Models, Dtos, Data (DbContext + migrations)
frontend/   Angular app: pos (cashier), dashboard, receipt, api.service, realtime.service
docs/       screenshots
```

## Tests

```bash
cd frontend && npm test -- --watch=false
```

12 Vitest unit tests cover the cashier (cart totals, stock cap, checkout payload and errors, live stock and delete events), the receipt page and the app shell, using mocked API and SignalR services, so no backend is needed. CI builds the API and runs these tests plus the Angular build on every push and pull request. On Node 25 or newer, set `NODE_OPTIONS=--no-webstorage` first: Node's built-in `localStorage` clashes with the test environment.

## Known limitations

This is a demo, not a production POS.

- **No authentication or authorization.** Anyone who can reach the API can create, edit or delete products and adjust stock.
- **Stock is not concurrency-safe.** Checkout reads stock, checks it and decrements it with no concurrency token, so two simultaneous checkouts of the last unit could both succeed. I have not reproduced this.
- **Product management is API-only.** There is no UI for adding, editing or restocking products (use Swagger).
- **No backend tests.** The checkout rules are exercised by hand and through the UI, not by an automated suite.
