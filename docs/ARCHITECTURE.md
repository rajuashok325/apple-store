# TechStore microservices architecture

The backend remains split into four independent Express processes:

| Service | Port | Data ownership |
|---|---:|---|
| Authentication | 3001 | `users.password_hash`, login and registration |
| User | 3002 | profiles, addresses and user administration |
| Product | 3003 | categories, products, variants and inventory |
| Order | 3004 | carts, orders, order items, payments and shipments |

AI service 3005 is intentionally not implemented or started.

Each service has its own `server.js`, routes, validation, error handling, package definition and PostgreSQL pool module. Shared utilities provide only JWT, validation and response helpers.

The frontend uses relative API URLs and never stores the catalogue or permanent shopping state in browser storage. JWTs are held temporarily in browser storage because they are credentials, not catalogue/database state.

## Catalogue prices

The seed catalogue contains genuine Apple product names and real representative configurations. INR prices in `database/catalogue.js` are sample catalogue prices, not a claim of official or live Apple prices.

## Local startup

1. Copy `.env.example` to `.env` and configure PostgreSQL.
2. `npm install`
3. `npm run migrate`
4. `SEED_ADMIN_PASSWORD='local-only-password' npm run seed`
5. Start services with `npx pm2 start ecosystem.config.js`
6. Start `npm run dev` for the source-only local frontend/API proxy.

Do not expose database credentials or commit `.env`.
