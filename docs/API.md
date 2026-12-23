# TechStore API

All APIs use relative paths and JSON request/response bodies.

## Authentication
- `POST /api/auth/register` - create a customer account
- `POST /api/auth/login` - return a JWT and public user profile

Protected requests use `Authorization: Bearer <token>`.

## Users
- `GET /api/users/me`
- `PATCH /api/users/me`
- `GET /api/users/me/addresses`
- `POST /api/users/me/addresses`
- `GET /api/admin/users` - admin
- `PATCH /api/admin/users/:id` - admin

## Products
- `GET /api/categories`
- `POST /api/categories` - admin
- `GET /api/products?search=&category=`
- `GET /api/products/:slug`
- `POST /api/admin/products` - admin
- `PATCH /api/admin/products/:id` - admin
- `DELETE /api/admin/products/:id` - admin
- `POST /api/admin/variants` - admin
- `GET /api/admin/dashboard` - admin

## Cart and orders
- `GET /api/cart`
- `POST /api/cart`
- `DELETE /api/cart/:itemId`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:id`
- `GET /api/admin/orders` - admin
- `PATCH /api/admin/orders/:id` - admin
