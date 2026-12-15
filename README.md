# Shoprom Wholesale: Full-Stack MERN E-commerce

A responsive wholesale e-commerce website with a customer storefront, a protected admin dashboard and a REST API. Products, collections, users, carts, wishlists and orders are all stored in **MongoDB Atlas** (database name: `final_project`). The design is inspired by a Shopify wholesale theme, using a clean white and light-blue Bootstrap 5 style. No proprietary code or assets are copied.

## Screenshots

**Home page**

![Home page](docs/screenshots/home.png)

**Register page**

![Register page](docs/screenshots/register.png)

**Login page** (Customer and Admin tabs)

![Login page](docs/screenshots/login.png)

![MongoDB Atlas](docs/screenshots/MongoDBAtlas.png)


> Screenshots show a freshly seeded store, so products use placeholder images. Add real photos from the admin dashboard (see below).

## Demo login credentials

These accounts are created by `npm run seed`.

| Role | Email | Password | Where to log in |
|------|-------|----------|-----------------|
| Admin | `admin@shoprom.com` | `Admin@12345` | `/admin/login` (or the **Admin login** tab on the login page) |
| Customer | `customer@shoprom.com` | `Customer@123` | `/login` |

For demo use only. Change the passwords in `backend/seed.js` (and re-seed) before deploying anywhere public.

## Features

**Storefront**
- Home page with category sidebar, sliding collection banners, Today's Deals, Featured, Best Sellers, Most-viewed, Sale, Recently added and Shop by brand
- Catalog, collections, search and a Sale page with price range, availability, sorting and pagination
- Product page with image gallery, variants, quantity, stock status, wishlist and related products
- Register, login, logout, session restored on refresh, forgot/reset password
- Cart (guest cart merged into the account cart after login), wishlist with move-to-cart, checkout (Cash on Delivery or test payment), order confirmation and order history
- Display-only currency switch (USD, EUR, GBP)

**Admin dashboard**
- Overview cards (products, collections, customers, orders, pending, completed) and recent orders
- Product CRUD with variants, publish/unpublish, featured flag, and image upload (Cloudinary) or image URL
- Collection management with banner image (upload or URL); deleting a collection that still has products is blocked
- Orders with status updates (Pending, Confirmed, Processing, Shipped, Delivered, Cancelled); cancelling restocks items
- Customers list with order history, and inventory editing

**Security and data integrity**
- Passwords hashed with bcrypt; JWT stored in an HTTP-only cookie; role-based admin routes
- Rate limiting on login, register and password reset; Helmet; CORS limited to the frontend origin
- Prices, stock and totals are always recalculated on the server; stock is decremented atomically to prevent overselling
- Order items store a snapshot of name, SKU, variant and price

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router, Axios, Bootstrap 5, Vite |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Mongoose |
| Auth | JWT + bcrypt (bcryptjs) |
| Images | Cloudinary (or pasted image URLs) |
| API testing | Postman (`postman_collection.json`) |

## Project structure

```
shoprom/
├── backend/
│   ├── config/        db.js, cloudinary.js
│   ├── controllers/   auth, product, collection, cart, wishlist, order, admin
│   ├── middleware/    auth, admin, validation, errors
│   ├── models/        User, Product, Collection, Cart, Wishlist, Order
│   ├── routes/
│   ├── seed.js        sample collections, products and demo users
│   └── server.js
├── frontend/
│   └── src/           api.js, context/, components/, pages/, admin/, styles.css
├── docs/screenshots/
└── postman_collection.json
```

## Setup

### 1. MongoDB Atlas
1. Create a free cluster, then a database user (Database Access) with read/write permission.
2. Add your IP address under **Network Access**.
3. Click **Connect**, then **Drivers**, and copy the connection string. The database name is `final_project`.

### 2. Backend
```bash
cd backend
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run seed              # 12 collections, 17 products, demo users
npm run dev               # http://localhost:5000  (check /api/health)
```

`backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<db_username>:<db_password>@<cluster-host>/final_project?retryWrites=true&w=majority
DB_NAME=final_project
JWT_SECRET=<long-random-string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COOKIE_SAMESITE=lax
CLOUDINARY_CLOUD_NAME=<optional>
CLOUDINARY_API_KEY=<optional>
CLOUDINARY_API_SECRET=<optional>
```
Never commit `.env`. Cloudinary is only needed for file uploads; pasting image URLs works without it.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev               # http://localhost:5173 (Vite proxies /api to port 5000)
```

### Adding real images
Log in as admin, then **Products → Edit → Images** (upload files or paste a URL) and **Collections → Edit → Banner image**. The collection banners appear in the home page slider and category tiles. Running `npm run seed` again wipes products and collections, including images added by hand.

## API overview

| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/register`, `/login`, `/logout`, `/forgot-password`, `/reset-password`; `GET/PUT /api/auth/me` |
| Products | `GET /api/products`, `/home`, `/featured`, `/:idOrSlug`; admin `POST/PUT/DELETE` |
| Collections | `GET /api/collections`, `/:slug`; admin `POST/PUT/DELETE` |
| Cart | `GET/POST /api/cart`, `PUT/DELETE /api/cart/:itemId`, `POST /api/cart/merge` |
| Wishlist | `GET/POST /api/wishlist`, `DELETE /api/wishlist/:productId` |
| Orders | `POST /api/orders`, `GET /api/orders/my-orders`; admin `GET /api/orders`, `PUT /api/orders/:id/status` |
| Admin | `GET /api/admin/stats`, `/customers`, `/inventory`; `POST /api/admin/upload` |

Import `postman_collection.json` into Postman and set `baseUrl` to `http://localhost:5000/api`.

## Known limitations
- No email service: in development the password-reset link is printed in the server console.
- The contact form and newsletter signup are front-end only.
- The currency switch is display-only; orders are always in USD.
- Payments are Cash on Delivery or a test-payment flag; there is no real gateway.

## Deployment notes
- Backend: set `NODE_ENV=production`, `CLIENT_URL` to the deployed frontend, and `COOKIE_SAMESITE=none` if the frontend and API are on different domains (requires HTTPS).
- Frontend: set `VITE_API_URL=https://<api-host>/api`, then `npm run build`.
- In Atlas, remove any `0.0.0.0/0` entry and allow only your server's IP.

## video explaination

[text](https://drive.google.com/file/d/14vVK0dL2JDK2s8DQ49bI-i3HVD3_dxvt/view?usp=sharing)