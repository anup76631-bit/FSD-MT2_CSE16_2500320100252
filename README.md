# FSD-MT2_CSE16_2500320100252

## E-commerce Management REST API

Backend API built with Node.js, Express, MongoDB, and Mongoose. It implements product management, shopping carts, and order placement.

## Setup

1. Install Node.js 20.19 or newer and MongoDB.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `MONGODB_URI` if your MongoDB server uses a different address.
4. Run `npm start` (or `npm run dev` for automatic restarts).

The API listens on port `3000` by default. `GET /health` checks that the HTTP server is responding.

## Product API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/products` | Add a product |
| GET | `/api/products` | List products; optionally filter with `?category=...` |
| GET | `/api/products/:id` | Retrieve a product |
| PUT | `/api/products/:id` | Update one or more product fields |
| DELETE | `/api/products/:id` | Delete a product |

Product JSON uses `productName`, `category`, `price`, `stock`, and optional `description`. Name and category are required, price must be greater than zero, and stock must be a non-negative whole number. `createdAt` is set automatically.

Example:

```json
{
  "productName": "Desk lamp",
  "category": "Home",
  "price": 24.99,
  "stock": 12,
  "description": "LED desk lamp"
}
```

## Shopping cart API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/cart` | Create an empty cart |
| GET | `/api/cart/:cartId` | Retrieve a cart and its calculated total |
| POST | `/api/cart/:cartId/items` | Add product `{ "productId": "...", "quantity": 2 }` |
| PUT | `/api/cart/:cartId/items/:productId` | Set item quantity with `{ "quantity": 3 }` |
| DELETE | `/api/cart/:cartId/items/:productId` | Remove an item |
| DELETE | `/api/cart/:cartId` | Delete a cart |

Cart creation returns the cart `_id`, which is used as `cartId`. Quantities are positive whole numbers and cannot exceed available product stock.

## Order API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/orders` | Place an order from `{ "cartId": "..." }` |
| GET | `/api/orders` | List orders |
| GET | `/api/orders/:id` | Retrieve an order |

Placing an order snapshots item names and prices, checks and decreases stock, and removes the cart after a successful order. Orders start with `pending` status.

## Responses and validation

Successful creation returns HTTP `201`; successful reads and updates return `200`. Invalid input returns `400`, missing resources return `404`, and stock conflicts return `409`. Errors use JSON with a `message` field; validation errors also include an `errors` array.

Run the model validation tests with `npm test`.
