# Dargoh Residence

A private staff portal available in Russian and Uzbek. The director has read-only access to records and can approve or reject worker requests under **Approvals**. Worker accounts and director settings are read-only in the portal. Workers see their full name in the profile avatar. Sign in at `/` to enter the portal. The director lands on Finance. On smaller screens, navigation sits at the bottom with each role’s main page in the center. The initial username is `director`.

## Local setup

1. Use Node.js 24 and run `npm ci`.
2. Use a MongoDB replica set or Atlas for operation writes. Copy `env.txt` to `.env.local` and replace the sample values. Generate `JWT_SECRET` with `node -p "require('node:crypto').randomBytes(32).toString('base64url')"`.
3. Set `DIRECTOR_PASSWORD` to the initial director password and run `npm run seed:director`. Remove `DIRECTOR_PASSWORD` from `.env.local` afterward.
4. Run `npm run dev` and open the development URL shown by Next.js.

Run `npm run lint` and `npm run build` to check changes. Run `npm start` after a successful production build.

## Production

Deploy a Next.js Node.js server behind HTTPS. Provide `MONGODB_URI`, `MONGODB_DB`, and the same `JWT_SECRET` across replicas using the hosting platform’s secret settings. Use distinct databases and signing keys for development and production. Keep the original public host intact through your reverse proxy so Next.js can validate the origin of sign-in requests.

Run the seed command once against the production database with a MongoDB account that can create the login-window TTL index and the partial unique username index and write the director account. The running app reads and writes accounts and login windows and must be able to ensure the username index (MongoDB’s built-in `readWrite` role includes this). Supply `DIRECTOR_PASSWORD` only to the seed process. Use a new unique password before exposing the portal publicly because the initial password was shared during setup.

The session expires after eight hours and uses an HTTP-only cookie with the Secure attribute in production. Running the seed command with a new password invalidates existing sessions and preserves the current username. Existing installations can keep their MongoDB database and JWT secret. MongoDB enforces a budget of ten attempts per account per ten-minute window. For Internet-facing deployments, also limit sign-in traffic at the ingress per client to reduce the risk of someone exhausting the shared budget.

Worker access starts on the employment start date and includes the optional end date, using Asia/Tashkent time. Blocking is independent of employment dates, preserves the worker record, and immediately invalidates existing sessions. Deleting removes the worker account. The legacy director record and existing JWTs remain compatible.

## Finance

Directors can view the ledger at `/dashboard/finance`. Accountants record income and expenses in UZS or USD, choose cash or transfer, and enter a counterparty. Every USD operation stores its own manually entered UZS-per-USD rate. Summaries and amount sorting use the UZS equivalent of each operation. Choose all time, today, the current Monday–Sunday week, or the current calendar month in Tashkent time. The summary period is independent of transaction filters. Legacy USD entries use the last shared rate when available. Entries without a rate appear after convertible amounts in amount sorts and affected summaries show a dash. Historical USDT entries appear in UZS using their recorded rate. Existing entries without a currency are treated as UZS.

Date filters apply to the transaction list. Both dates define an inclusive range. A start date alone shows that day only. An end date alone shows operations through that date.

Accountants can download a template, import `.xlsx` files, and export the filtered ledger across pages. Workbooks use one sheet with localized Russian or Uzbek headers. Uploads support up to 1,000 rows and 512 KiB. Exports preserve the ledger’s applied filters and ordering across pages. Dates use YYYY-MM-DD. Currency codes are UZS and USD. Each USD row needs an operation rate. Older header formats are accepted, including the six-column format for UZS rows. For older USD workbooks without rates, copy the rows into the new template and fill in the rate column before importing. Operation types are income and expense, and payment methods are cash and transfer. Imports add entries. Repeating the same set of rows is detected and skipped. Imported entries are visible to both roles.

The application needs read and write access to `finance_entries`, `finance_settings`, and `finance_imports`. Excel import requires MongoDB Atlas, a replica set, or a sharded cluster so a workbook can be committed atomically. Amounts are stored in integer minor units. Deleting an entry removes it from the ledger and its totals while retaining deletion metadata.

## Warehouse

Directors and accountants can view the warehouse table, stock quantities, and movement history. Only warehousemen can view the chart dashboard and record receipts or issues. Use **Add operation** and type the product name. The first receipt for a new name creates its stock record. An issue requires an existing product with enough stock. Products have a configurable low-stock threshold and one unit of measurement. Choose kg, liters, or pieces when recording an operation. Kg and liters support three decimal places, while pieces are whole numbers. Existing products without a unit are treated as pieces. Changes that would make stock negative at any point are rejected, and product cards can be deleted once their movement history is empty.

The dashboard shows total products, low stock, and out-of-stock products, with drill-downs for each. The movement chart shows the last seven days in Tashkent time. Older price and category fields can remain in MongoDB for existing records and are excluded from warehouse views. The app needs read and write access to `warehouse_products` and permission to create its unique product-name index. Each product supports up to 10,000 movements. Accountants can export the current stock table as a Russian or Uzbek Excel workbook with numeric quantities.

## Operation approvals

Accountants, warehousemen, and suppliers can create records within their roles. Editing or deleting a finance entry, warehouse product, stock movement, or supplier expense requires director approval for the requester, record, revision, and specific action. The director sees pending requests in the sidebar and can approve or reject them. Reopen the record or refresh its approval status to use the approval.

Approved changes and approval consumption commit in one MongoDB transaction. Deploy with Atlas, a replica set, or a sharded cluster, and grant the application read and write access to `operation_approvals`.

## Supply

Suppliers attach a JPG, PNG, or WebP invoice image up to 4 MB when recording a purchase expense and assign an active warehouseman as the recipient. The assigned warehouseman can open the invoice, review the expense details, and verify receipt. Anyone with access to the expense can open and zoom its invoice. Directors and accountants have read-only access. Supplier edits and deletions require director approval, and editing a verified expense requires the recipient to verify it again.

Amounts are recorded in UZS. The expense total is the quantity multiplied by unit price and rounded to the nearest tiyin. Verification posts one stock receipt at the time of confirmation without creating a Finance entry. If the product already exists, the supply and stock units must match. An approved supply edit or deletion reverses its linked receipt. A reversal that would make historical stock negative is rejected. An edited supply can then be verified again. Previously verified supplies are not automatically backfilled. The app needs read and write access to `supply_expenses` and `supply_sequences`.

Create a private Cloudflare R2 bucket. Leave public access disabled and create a bucket-scoped R2 API token with Object Read & Write permissions. Set `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY` using the values shown in Cloudflare. Keep the credentials server-side. The app streams images from R2 only after checking access to the corresponding expense. The deployment must accept multipart requests of at least 5 MB for this route.

Before switching an existing installation to R2, copy its previously uploaded invoice objects to the new bucket using the exact `invoice.key` values from `supply_expenses`. No MongoDB rewrite is needed. Confirm the copied images open before retiring the previous storage. Expenses created before attachments were added retain their original verification flow.

## Director notifications

The notification bell shows committed finance and warehouse changes, including a summary for each Excel import and a receipt event for each verified supply. The feed is stored in `director_activity`. Finance and warehouse writes that create notifications, and supply verification, require a MongoDB replica set or sharded cluster so the changes and their activity commit together.
