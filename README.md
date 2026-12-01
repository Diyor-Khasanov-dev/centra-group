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

Directors and accountants share the ledger at `/dashboard/finance`. Record income or expenses in UZS and choose cash or transfer. The summary covers all recorded dates and shows income, expenses, and the difference for each payment method. Filters and sorting apply to the transaction list.

Entries store exact amounts in tiyin in the `finance_entries` collection. The running application needs read and write access to that collection. Deleting an entry removes it from the ledger and its totals while retaining the deleted record and deletion metadata in MongoDB.
