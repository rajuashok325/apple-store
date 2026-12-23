# TechStore

TechStore is an Apple-inspired e-commerce application built with vanilla HTML/CSS/JavaScript and four independent Node.js/Express microservices backed by PostgreSQL.

## Structure

```text
frontend/                  Customer website
admin/                     Administrator panel
backend/shared/            PostgreSQL, JWT, validation, and error helpers
backend/services/
  authentication/          Authentication API - port 3001
  user/                    User/address/admin-user API - port 3002
  product/                 Product/category/admin inventory API - port 3003
  order/                   Cart/order API - port 3004
database/                 PostgreSQL schema, migration, and seed scripts
scripts/                   Local health and syntax utilities
tests/                     Node test suite
docs/API.md                API documentation
ecosystem.config.js        PM2 process configuration
```

## Prerequisites

- Node.js 20 or later
- npm
- PostgreSQL 14 or later
- PM2 for process management

## Local setup

1. Copy `.env.example` to `.env` and set a database password and JWT secret:

   ```bash
   cp .env.example .env
   ```

2. Create the PostgreSQL database and role, then set matching values in `.env`.

3. Install dependencies:

   ```bash
   npm install
   ```

4. Apply the schema:

   ```bash
   npm run migrate
   ```

5. Seed the initial administrator (the password is never stored in the repository):

   ```bash
   SEED_ADMIN_PASSWORD='a-local-password' npm run seed
   ```

6. Start all active services:

   ```bash
   npm start
   ```

   Or start each service for development with `npm start --workspace=...`.

7. Run syntax checks and tests:

   ```bash
   npm run check
   npm test
   ```

The AI service is intentionally not implemented or started.

The redesigned interface retrieves product catalogue data from PostgreSQL through the Product microservice. `database/catalogue.js` is a seed source for genuine Apple product names and configurations; prices are explicitly sample catalogue prices in INR.

## Database

`database/schema.sql` defines users, admins, categories, products, variants, inventory, carts, cart items, orders, order items, payments, shipments, addresses, and stock movements. The application does not seed fake API responses.