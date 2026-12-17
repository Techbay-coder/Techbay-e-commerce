# Techbay project context

## Objectives

Techbay is a production-oriented multi-vendor marketplace and flagship full-stack portfolio project. Buyers browse products, manage carts, place orders and pay. Sellers maintain profiles, listings, inventory and orders. Pickers collect items from physical shops and fulfil assignments. Administrators manage users, transactions and platform operations. The delivery goals are a tested deployment, a demonstrable end-to-end marketplace and a path to revenue.

## Review baseline

- Reviewed November 27, 2026 at commit `b031eff`. The working tree was clean before this document was added. Local branch `security-fixes` was one commit ahead of the locally recorded `origin/security-fixes`. No remote fetch was performed.
- `npm.cmd run typecheck` passed. Feature status below comes from source inspection. Database connectivity, live HTTP behavior, Postman flows and deployment were not exercised. The test script is a placeholder, and no tests or Postman collection were found in the checkout.
- The baseline describes the November 27 checkout. The implementation sections below reflect later workspace changes.

## Architecture and verified progress

The repository contains an Express and TypeScript API and a separate React, TypeScript and Vite storefront in `frontend/`. The API waits for its MongoDB connection and required indexes before opening its port. The root route reports HTTP liveness. The storefront calls the API directly and has its own dependencies and build.

| Area | Implemented in source | Incomplete or missing |
| --- | --- | --- |
| Accounts and JWT | `/api/users` registration, `/api/users/login` login, admin-only list, self-or-admin detail/update/delete. bcrypt hashing, password projection and response filtering. Register/update select writable fields explicitly. | Role provisioning, account recovery, token invalidation and consistent input validation. Roles include `user`, `buyer`, `seller`, `expediter` and `admin`. Public signup defaults to `user`. Confirm how existing roles map to buyer and picker before changing them. |
| Catalog and inventory | `/api/products` public paginated listing and detail. Admin-only create, update and delete. Product schema stores name, description, category, NGN price, stock and timestamps. | Seller ownership, shop linkage, listing lifecycle and stock-bearing variants. Search, filters, photos and specs are implemented. |
| Cart | Authenticated `/api/cart` read and `/api/cart/items` add/update/delete. JWT subject scopes each cart. Quantity and stock checks, shared response builder and a declared unique user index. | Malformed PATCH bodies return 400, concurrent conflicts return 409, and unavailable lines retain product IDs. Database-backed concurrency checks are pending. |
| Orders | Authenticated `/api/orders` checkout and customer-scoped list/detail. Checkout reads cart and current products, snapshots names and kobo amounts, creates a pending order and clears the cart in one transaction. | Stock reservations, idempotent retries, cancellation and expiry are implemented. Payments, fulfilment transitions, shipping address, seller grouping and picker assignment are pending. Order list caps results at 50 without pagination. |
| Seller, picker and platform operations | Role names exist. Admin can list accounts and manage catalog entries. | Seller onboarding/profile, seller-scoped product and order operations, shop data, picker assignment and fulfilment, admin transaction tools, payment reconciliation, refunds, settlements and commission tracking. |

Cart and Order schemas currently live alongside User in `src/models/user-model.ts`. `src/models/cart.model.ts` and `src/utils/utils.ts` are empty. The product model has a separate file and is re-exported by the user model. `src/middleware/authmiddlware.ts` verifies bearer tokens and provides admin and self-or-admin guards. The older `inputUserAuth` middleware is unused and expects a different registration shape. Keep the modular monolith and move schemas into feature files when nearby work benefits from clearer boundaries.

## Security and correctness findings

| Priority | Finding and impact |
| --- | --- |
| P0 before payments | Verify checkout stock claims, idempotency, rollback and release against a transaction-capable MongoDB database. |
| P0 before public deployment | `authmiddlware.ts` trusts the role and subject in a valid JWT until expiry. Login issues seven-day access tokens. Account deletion, password changes and future role changes have no revocation mechanism. Add immediate invalidation for deleted accounts and changed privileges, explicit token claim checks and authentication rate limits. |
| P0 before public deployment | `user.controller.ts` reads unvalidated body properties before its local error handling on registration and login. Types declared for Express requests do not validate incoming JSON. Validate types, lengths and IDs at the boundary, map invalid input and duplicate email races to consistent client errors, paginate admin user lists and sanitize DB/controller errors in logs and API responses. |
| P1 | Product writes accept prices checkout may reject, and carts calculate totals in floating-point NGN while orders return integer kobo. Define a single money format and plan compatibility for existing products and response consumers. Order schema guards also need to enforce integer amounts, integer quantities and non-empty lines if additional writers are added. |
| P1 | Startup waits for MongoDB and browser origins are configurable. Add runtime database readiness, startup config validation and consistent JSON errors. |
| P1 | Product and user hard deletion can leave cart or order references unresolved. Define archival and account deletion behavior that preserves order history. Add indexes to support verified query patterns, starting with customer order history when pagination is introduced. |

## Frontend integration

- The React/Vite client and typed catalog adapter are in place. Swagger documents the API, and the Postman checkout collection uses local placeholders and requires an isolated test database.
- Integrate signup/login, Bearer authentication, catalog listing/detail, cart and order history. Standardize validation and error responses, and handle loading, expired authentication, stale items and stock conflicts.
- Agree on the account-role mapping, cart and order currency fields, stable cart line identifiers and pagination before binding UI components to their responses. Enforce all role and ownership checks in the API.
- Add a checkout and payment status UI using server-confirmed state. Build seller, picker and admin screens as their corresponding APIs become available.

## Prioritized MVP roadmap

1. **Make checkout reliable.** Run the Postman smoke test against an isolated transaction-capable MongoDB deployment. Add integration checks for concurrent stock claims, idempotent retries, rollback, release and cart writes overlapping checkout.
2. **Harden API contracts and access.** Deliver runtime validation, consistent errors, authentication throttling and revocation, readiness, log redaction and role/ownership rules. Add integration checks and CI. Complete this before exposing public accounts.
3. **Deliver the storefront and sandbox payment flow.** Build the React buyer journey, capture delivery information, and integrate one payment provider. Verify signed events server-side, match amount, currency and order, and handle duplicate or delayed events, cancellation and reconciliation.
4. **Complete the multi-vendor and fulfilment paths.** Onboard sellers, link products to sellers and physical shops, enforce ownership, and snapshot seller/shop attribution on orders. Implement seller-scoped order work, admin picker assignments and controlled fulfilment transitions. Decide whether launch checkout supports one or multiple sellers per order before enabling seller listings.
5. **Stage, deploy and pilot monetization.** Verify buyer, seller, picker and admin journeys in staging. Set up HTTPS, managed credentials, monitoring, backups and restore verification. Document the architecture and demo flow for the portfolio. Pilot an order commission with explicit accounting for refunds, fees and seller settlements before taking live payments.

## Highest-value next implementation

Restore reliable MongoDB access and verify the implemented checkout workflow before adding payments.

Acceptance requires a single order and stock claim when two buyers compete for the last unit, a retry that returns the original order without a second stock claim, rollback that preserves stock and cart if checkout fails, and release that restores stock only once. Verify existing order reads, ownership checks and cart behavior against the isolated transaction-capable database. This gives payments and fulfilment a reliable order to work from.

## Checkout implementation update — November 28, 2026

- Checkout now requires an `Idempotency-Key` header containing 1–128 letters, digits, underscores or hyphens. Generate a fresh key for each new checkout and keep it for retries. Successful creation returns 201. Replays return 200 with the original order ID and its current state. Keys remain tied to their original orders after cancellation.
- Checkout reserves stock, creates the order and clears the cart in a single transaction. The API builds the required indexes before listening. Pending reservations expire after 15 minutes, and the API checks for expirations every 30 seconds while it is running. Buyers can cancel their own reserved orders via `POST /api/orders/:id/cancel`. Cancellation and expiration restore stock in the same transaction as the status change. Older pending orders without reservation metadata are excluded from release. Stock for a deleted product is not recreated.
- Cart PATCH now returns 400 for malformed bodies. Conflicting cart writes return 409 so the caller can refresh. Cart lines include the product ID even after a product is deleted.
- Payment integration must enforce the reservation deadline and conditionally transition a still-pending order. Other roadmap milestones remain pending.
- TypeScript and diff checks passed. The Postman collection parsed and its scripts compiled. The configured MongoDB ping did not succeed, so live checkout, concurrent last-unit claims, rollback, expiration and the Postman collection run remain pending.

### Set up MongoDB and run the Postman collection

1. In MongoDB Atlas, create or choose a cluster for development. Create a database user with read/write access to a dedicated test database, and add your current public IP to the project's Network Access list. [Atlas driver setup](https://www.mongodb.com/docs/atlas/driver-connection/)
2. On the cluster, select **Connect → Drivers → Node.js** and copy the supplied connection string. Fill in the database user's credentials locally. URL-encode special characters in those credentials. Save the completed string as `MONGO_URL` in the project's ignored `.env` file. Set `MONGO_DB_NAME` to your dedicated test database name and set `JWT_SECRET` to a strong, locally generated secret. Keep the connection string out of Postman and Git.
3. Run `npm.cmd run dev` from the project root. Wait for the MongoDB and API startup messages. If using local MongoDB, configure it as a replica set. Checkout requires transaction support.
4. In the test database, create a dedicated product through an admin account or Atlas Data Explorer. For a Data Explorer insert into the `products` collection, use a product with string `name`, `description` and `category`, numeric `price` (for example 1000 NGN) and positive whole-number `stock`. Copy its ObjectId.
5. Import `techbay-checkout.postman_collection.json` into Postman. Set the collection's `baseUrl` to your local API address and `productId` to the fixture ObjectId. Run the collection in order. It creates a disposable buyer, logs in, exercises cart validation, checks the stock reservation and checkout replay, cancels twice and checks that stock is restored once. Use an isolated fixture with no concurrent users for this sequential smoke test.

## Storefront and API documentation update — December 11, 2026

- The frontend runs at `http://localhost:5173`. Run `npm.cmd run dev --prefix frontend` from the repository root. Its `VITE_API_BASE_URL` setting points to the backend, which defaults to `http://localhost:5000`. The backend reads its own `PORT` setting. Run each dev server in a separate terminal.
- The storefront homepage lives in `frontend/src/App.tsx`. The catalog page, product card and API client live in `frontend/src/features/catalog/`. The catalog has search, category and stock filters, pagination and a retry button. Product details, login, cart and checkout screens are pending. See [frontend setup](frontend/README.md).
- `GET /api/products` supports search and filtering. Admin product writes accept optional HTTPS photo URLs and structured specs.
- Swagger UI is at `/docs` and the OpenAPI JSON is at `/openapi.json` on the backend. `src/docs/openapi.ts` describes the 20 implemented endpoints. Keep it in sync when route contracts change. Swagger is disabled by default in production and can be enabled with `SWAGGER_ENABLED=true`.
- For separate hosting, build and publish `frontend/dist`. Configure `VITE_API_BASE_URL` before the frontend build and set `FRONTEND_ORIGINS` on the API to the storefront origin.
- Backend build, Swagger smoke checks, frontend build and frontend lint passed during implementation. The last live catalog check returned HTTP 500, and the direct Atlas check failed with a server selection error. The storefront URL was reachable, but live product loading and the checkout integration checks remain unverified.

On December 11, 2026, the local product API responded successfully and reported zero products. Swagger and the storefront both returned HTTP 200. The earlier database failure was no longer blocking catalog reads. Checkout integration checks are still pending.

On December 12, 2026, the frontend login draft was reverted at the user's request. Techbay's login design and Add Product page are pending.

Tailwind CSS was added to Techbay's Vite frontend. The storefront header, catalog filters, product cards, and pagination use utility classes. The frontend build and lint passed.

## Storefront homepage direction — December 16, 2026

- The homepage uses the user's ShopVista screenshot as a visual reference for a warm editorial shopping flow. Techbay has its own name, copy, spacing, colors and component layout.
- The page includes a product search header, generated lifestyle hero, category navigation, catalog filters and cards, editorial category panels, and footer. Search, category filters, stock filters and pagination call the existing catalog API.
- The hero photo is saved at `frontend/public/images/techbay-home-hero.png`. It was generated for Techbay and contains no brand text.
- The empty catalog state remains useful while the database has no products. Real product images come from each product's `images` field.

## Admin product entry — December 17, 2026

- The frontend provides `/admin/login` and `/admin/products/new`. Admin sign-in calls `POST /api/users/login`. Product creation calls the existing admin-protected `POST /api/products` endpoint.
- The product form accepts product name, category, description, NGN price, stock quantity, and up to eight public HTTPS image links. It previews the links before saving. The API stores the links on the product. Direct file uploads and bulk spreadsheet import are not implemented.
- The returned admin token is held in frontend memory and clears on refresh. Public registration assigns the `user` role, so an admin account must be provisioned separately before using the admin pages.
- The frontend production build and lint passed after adding the admin flow.

- Local admin pages return HTTP 200 at `/admin/login` on port 5173. A later live catalog request returned HTTP 200 with zero products, confirming the API could read the connected database. Admin sign-in and product creation still need a real admin account to verify.

## Shared frontend API service — December 17, 2026

- `frontend/src/services/service.ts` now centralizes typed calls for all 20 operations in `src/docs/openapi.ts`: health, users, products, cart and orders. It also handles JSON requests, bearer tokens, timeouts, API errors and optional cancellation signals.
- Catalog browse, admin login and product creation use the shared service. Duplicate feature-specific API clients were removed. The service has types for the documented account, product, cart and order responses.
- Frontend build, lint and backend typecheck passed after the refactor. The live products endpoint returned HTTP 200 with zero products; the catalog is empty until product records are added.
