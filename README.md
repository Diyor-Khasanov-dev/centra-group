# Dargoh Residence

A private staff portal available in Russian and Uzbek. The director manages worker accounts under **Workers**. Workers can sign in and change their own credentials under the profile avatar. Sign in at `/` to open `/dashboard`. The initial username is `director`. Open **Settings** in the dashboard sidebar to change the username, password, or both. Changes require the current password and sign out other sessions. Use **Sign out** at the bottom of the sidebar to end the current session.

## Local setup

1. Use Node.js 24 and run `npm ci`.
2. Set `MONGODB_URI` and `MONGODB_DB` in `.env.local`. Generate `JWT_SECRET` with `node -p "require('node:crypto').randomBytes(32).toString('base64url')"`.
3. Set `DIRECTOR_PASSWORD` to the initial director password and run `npm run seed:director`. Remove `DIRECTOR_PASSWORD` from `.env.local` afterward.
4. Run `npm run dev` and open the development URL shown by Next.js.

Run `npm run lint` and `npm run build` to check changes. Run `npm start` after a successful production build.

## Production

Deploy a Next.js Node.js server behind HTTPS. Provide `MONGODB_URI`, `MONGODB_DB`, and the same `JWT_SECRET` across replicas using the hosting platform’s secret settings. Use distinct databases and signing keys for development and production. Keep the original public host intact through your reverse proxy so Next.js can validate the origin of sign-in requests.

Run the seed command once against the production database with a MongoDB account that can create the login-window TTL index and the partial unique username index and write the director account. The running app reads and writes accounts and login windows and must be able to ensure the username index (MongoDB’s built-in `readWrite` role includes this). Supply `DIRECTOR_PASSWORD` only to the seed process. Use a new unique password before exposing the portal publicly because the initial password was shared during setup.

The session expires after eight hours and uses an HTTP-only cookie with the Secure attribute in production. Running the seed command with a new password invalidates existing sessions and preserves the current username. Existing installations can keep their MongoDB database and JWT secret. MongoDB enforces a budget of ten attempts per account per ten-minute window. For Internet-facing deployments, also limit sign-in traffic at the ingress per client to reduce the risk of someone exhausting the shared budget.

Worker access starts on the employment start date and includes the optional end date, using Asia/Tashkent time. Blocking is independent of employment dates, preserves the worker record, and immediately invalidates existing sessions. Deleting removes the worker account. The legacy director record and existing JWTs remain compatible.

## Finance

Directors and accountants share the ledger at `/dashboard/finance`. Record income and expenses in UZS or USD and choose cash or transfer. The reporting currency and the manually entered UZS-per-USD rate determine the all-time totals and converted balances. An updated rate changes reporting totals. Each entry keeps its original currency and amount. Existing entries without a currency are treated as UZS.

Date filters apply to the transaction list. Both dates define an inclusive range. A start date alone shows that day only. An end date alone shows operations through that date.

Accountants can download a template, import `.xlsx` files, and export the filtered ledger across pages. Workbooks use a single sheet with localized Russian or Uzbek headers. Imports also accept the older `name, amount, currency, date, kind, method` headers. Uploads support up to 1,000 rows and 512 KiB. Exports preserve the ledger’s applied filters and ordering across pages. Dates use YYYY-MM-DD. Currency codes are UZS and USD, operation types are income and expense, and payment methods are cash and transfer. Imports add entries. Repeating the same set of rows is detected and skipped. Imported entries are visible to both roles.

The application needs read and write access to `finance_entries`, `finance_settings`, and `finance_imports`. Excel import requires MongoDB Atlas, a replica set, or a sharded cluster so a workbook can be committed atomically. Amounts are stored in integer minor units. Deleting an entry removes it from the ledger and its totals while retaining deletion metadata.

## Warehouse

Directors and accountants can view warehouse analytics, stock details, and movement history. Warehousemen can manage products and record receipts and issues from **Warehouse**. Each product has a category and a configurable low-stock threshold. Movements use whole units and an exact UZS unit price. A movement total is quantity × unit price. Inventory value uses moving-average receipt cost and is recalculated after movement edits or deletions. Changes that would make stock negative at any point are rejected. Product cards can be deleted once their movement history is empty.

The warehouseman’s dashboard shows product count, inventory value, low stock, and out of stock. Each card opens the supporting product list. The movement chart shows the last seven days in Tashkent time, and the category chart shows the current inventory value. The app needs read and write access to `warehouse_products` and permission to create its unique product-name index. Each product supports up to 10,000 movements.
