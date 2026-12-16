# Furniture Store — Phase 2 (Back-end + Front-end integration)

A furniture e-commerce website. **Phase 1** was the front-end (7 pages). **Phase 2** adds a real back-end
(Node.js + Express + MongoDB + Mongoose) and connects every page to it with `fetch()`, so products, accounts and
orders are stored permanently in a database.

## Project idea

Customers browse furniture (sofas, chairs, tables, beds, wardrobes, decorations, storage), add pieces to a cart,
register / log in and place orders, and follow them in "My Account". An **admin** manages products, orders and users from `admin.html`.

## Team

| Full name                             | Student ID | Main contribution                                                                                                                |
| ------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Sohaila Wael Abdelkader               | 2402244238 | Landing: Landing page, landing.css, landing.js, server.js, error middleware, seed script, database configuration                 |
| Jana Mohamed Mohamed Hassan           | 2406245644 | Shop: Shop page, shop.css, shop.js, api.js, Product model, Product API, product routes                                           |
| Menna Nader Mohsen                    | 2402244325 | Product Details: Product details page, product.css, product-details.js, main.js, asyncHandler, Order model                       |
| Saba Mohamed Afifi Abdelshafi         | 2406249661 | Cart: Cart page, cart.css, cart.js, Order controller, Order routes, constants, sanitize middleware                               |
| Farah Hany Said Elsayed Ghanem        | 2406241625 | Authentication: Login/Register pages, auth.css, auth.js, User model, Auth API, JWT middleware, Admin middleware                  |
| Amira Gamal Eldin Mahmoud             | 2402243791 | Dashboard: Dashboard page, dashboard.css, dashboard.js, products.js, responsive.css, product images, data.js, helpers, orderCalc |
| Rana Ahmed Mohamed Mohamed AbdElRahim | 2406245942 | Admin: Admin Dashboard, admin.css, admin.js, smoke-test script                                                                   |

## Technologies

| Layer     | Tools                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Front-end | HTML5, CSS3, vanilla JavaScript, `fetch()`                                                                                                             |
| Back-end  | Node.js, Express.js 4, MongoDB, Mongoose 8                                                                                                             |
| Security  | bcryptjs (password hashing), JSON Web Tokens in HttpOnly cookies, `cors`, `cookie-parser`, `express-rate-limit`, custom auth/admin/sanitize middleware |
| Config    | `dotenv` (`.env`)                                                                                                                                      |

## Folder structure

```
furniture-store/
├── frontend/                 Phase 1 pages + Phase 2 integration (served by the backend)
│   ├── index.html shop.html product-details.html cart.html login.html register.html dashboard.html
│   ├── admin.html            NEW – admin management page
│   ├── css/  js/  assets/
│   └── js/api.js             the only file that calls fetch()
├── backend/
│   ├── server.js             app set-up: middleware, routes, static frontend, start-up
│   ├── seed.js  data.js      fills MongoDB (38 products + first admin)
│   ├── config/               db.js (connection), constants.js (statuses, shipping rule)
│   ├── models/               User.js  Product.js  Order.js
│   ├── routes/               authRoutes.js  productRoutes.js  orderRoutes.js
│   ├── controllers/          authController.js  productController.js  orderController.js
│   ├── middleware/           authMiddleware.js (JWT)  adminMiddleware.js (role)  sanitize.js  errorMiddleware.js
│   ├── utils/                ApiError, asyncHandler, helpers, orderCalc (totals + order validation)
│   ├── scripts/smoke-test.js end-to-end API check
│   ├── .env.example  package.json
├── docs/screenshots/
├── README.md  .gitignore
```

## How to run

**1. Install**: [Node.js](https://nodejs.org) 18+ and [MongoDB Community](https://www.mongodb.com/try/download/community) (or a free MongoDB Atlas cluster).

**2. Start MongoDB** (local install):

- Windows: it runs as a service after installation (or start the _MongoDB Server_ service). To check: `mongosh`.
- macOS (Homebrew): `brew services start mongodb-community`
- Linux: `sudo systemctl start mongod`
- Docker: `docker run -d -p 27017:27017 --name mongo mongo:7`
- Atlas: put your `mongodb+srv://…` string into `MONGO_URI`.

**3. Configure** — create `backend/.env` from the template and edit it:

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```

| Variable                                      | Meaning                                                                                                                                         |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                        | server port (default `5000`)                                                                                                                    |
| `MONGO_URI`                                   | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/furniture_store`                                                                     |
| `JWT_SECRET`                                  | long random secret used to sign login tokens (≥ 16 chars; generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `JWT_EXPIRES_DAYS`                            | how long a login lasts (default 7)                                                                                                              |
| `CLIENT_ORIGINS`                              | extra front-end origins allowed by CORS (only needed if you don't use the site served by this server)                                           |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the first admin account created by the seed                                                                                                     |

**4. Install, seed, run**

```bash
npm install
npm run seed      # inserts the products and creates the admin account
npm run dev       # http://localhost:5000
```

Open **http://localhost:5000**. The back-end also serves the `frontend/` folder, so there is one server and no CORS problems.
`npm start` runs without auto-reload. `npm run seed:reset` wipes the products and inserts them again.
The seed is safe to run repeatedly: products are matched by name and never duplicated, and admin edits are not overwritten.

_Running the front-end separately_ (e.g. VS Code Live Server on port 5500): keep the back-end running on port 5000; `js/api.js` then calls `http://localhost:5000/api` and the origin must be listed in `CLIENT_ORIGINS`.

**5. Initial admin**: after `npm run seed`, log in at `/login.html` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` — you are sent to the admin page. Change these values before deploying anywhere public.

**6. Check everything works** (server running): `npm run test:api` runs a smoke test against the real database.

## Database (MongoDB collections)

| Model       | Fields (highlights)                                                                                                                                                                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product** | name, description, price, oldPrice, category, image, images[], material, dimensions{width,depth,height}, colors[], stock, rating, reviews, popularity, isFeatured, createdAt                                                                                     |
| **User**    | fullName, email (unique), phone, password (bcrypt hash, never returned), role (`user`/`admin`), createdAt                                                                                                                                                        |
| **Order**   | user → User, items[]{product → Product, name, price, image, color, quantity}, shippingAddress{fullName,phone,address,city}, subtotal, shippingCost, totalPrice, paymentMethod, orderStatus (`Pending` `Processing` `Shipped` `Delivered` `Cancelled`), createdAt |

Order items store a snapshot of name/price/image so old orders stay correct if a product is edited or deleted.

## API routes

Errors always look like `{ "message": "…", "errors": { "field": "…" } }`. Codes: 200 OK, 201 created, 400 invalid/missing data or bad id, 401 not logged in / expired, 403 not allowed, 404 not found, 500 server error.

**Products** — `/api/products`
| Method | Route | Access | Function |
|---|---|---|---|
| GET | `/api/products` | public | all products. Query: `category`, `featured`, `q` (search), `sort` (`popularity` `price-asc` `price-desc` `rating` `newest` `name`), `limit`, `minPrice`, `maxPrice`, `inStock`, `ids` |
| GET | `/api/products/categories` | public | categories with counts |
| GET | `/api/products/:id` | public | one product (400 bad id, 404 missing) |
| GET | `/api/products/:id/related` | public | 4 related products |
| POST | `/api/products` | admin | add a product |
| PUT | `/api/products/:id` | admin | edit a product |
| DELETE | `/api/products/:id` | admin | delete a product |

**Orders** — `/api/orders` (login required)
| Method | Route | Access | Function |
|---|---|---|---|
| GET | `/api/orders` | user | my orders |
| POST | `/api/orders` | user | create an order (server checks stock, recalculates prices/total, reduces stock) |
| GET | `/api/orders/:id` | owner or admin | one order (403 for someone else's) |
| GET | `/api/orders/admin/all` | admin | all orders (`?status=`) |
| PUT | `/api/orders/:id/status` | admin | change status (cancelling restocks the items) |

**Auth** — `/api/auth`
| Method | Route | Access | Function |
|---|---|---|---|
| POST | `/api/auth/register` | public | create account (role is always `user`) and log in |
| POST | `/api/auth/login` | public | log in (sets the cookie) |
| POST | `/api/auth/logout` | public | clear the cookie |
| GET | `/api/auth/me` | user | current user |
| PUT | `/api/auth/me` | user | update own name / phone |
| GET | `/api/auth/users` | admin | list registered users |

## Authentication & authorization (how it works)

1. **Register / login** → the server checks the data, and answers with a **JWT** (it contains only the user id, signed with `JWT_SECRET`, expires in 7 days).
2. The JWT is stored in an **HttpOnly cookie** (`SameSite=Lax`, `Secure` in production). JavaScript on the page can never read it, which protects it from XSS theft; the browser sends it automatically with every `fetch(..., { credentials: "include" })`.
3. **Authentication** = `middleware/authMiddleware.js` (`protect`): reads the cookie, verifies the signature/expiry, loads the user from MongoDB. Missing/invalid/expired → **401**.
4. **Authorization** = `middleware/adminMiddleware.js`: after `protect`, only `role === "admin"` continues, otherwise **403**. Order routes also check ownership (a user can only read their own orders).
5. `admin.html` is also guarded by the server (visitors are redirected to login, normal users get 403) and again in the page script. The role can never be set through the API: registration copies only name/email/phone/password.

## Password hashing

`models/User.js` has a `pre('save')` hook: before a user is stored, **bcryptjs** generates a random salt and hashes the password (12 rounds) — only the hash is saved. At login `bcrypt.compare(plain, hash)` hashes the typed password with the stored salt and compares. The password field is `select: false` and removed in `toJSON`, so it never appears in a response. Login errors are identical for "unknown email" and "wrong password".

## Other security measures

Input validation in Mongoose schemas + controllers · NoSQL-operator stripping (`middleware/sanitize.js`) · regex-escaped search · JSON body limit 100 kb · login/register rate limit · secrets only in `.env` (git-ignored) · order totals always computed on the server from database prices · stock decrements are atomic (`$gte` guard) with rollback.

## Screenshots

| Landing (dark)                         | Landing (light)                         |
| -------------------------------------- | --------------------------------------- |
| ![](docs/screenshots/landing-dark.png) | ![](docs/screenshots/landing-light.png) |

| Shop (dark)                         | Shop (light)                         |
| ----------------------------------- | ------------------------------------ |
| ![](docs/screenshots/shop-dark.png) | ![](docs/screenshots/shop-light.png) |

| Product details                           | Cart                           |
| ----------------------------------------- | ------------------------------ |
| ![](docs/screenshots/product-details.png) | ![](docs/screenshots/cart.png) |

| Login                           |
| ------------------------------- |
| ![](docs/screenshots/login.png) |
