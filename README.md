# Dargoh Residence

A private director portal. Sign in at `/` to open `/dashboard`. The initial username is `director`. Open **Settings** in the dashboard sidebar to change the username, password, or both. Changes require the current password and sign out other sessions. Use **Sign out** at the bottom of the sidebar to end the current session.

## Local setup

1. Use Node.js 24 and run `npm ci`.
2. Copy `env.txt` to `.env.local`. Fill in the MongoDB connection string and database name. Generate `JWT_SECRET` with the command in the template.
3. Set `DIRECTOR_PASSWORD` to the initial director password and run `npm run seed:director`. Remove `DIRECTOR_PASSWORD` from `.env.local` afterward.
4. Run `npm run dev` and open the development URL shown by Next.js.

Run `npm run lint` and `npm run build` to check changes. Run `npm start` after a successful production build.

## Production

Deploy a Next.js Node.js server behind HTTPS. Provide `MONGODB_URI`, `MONGODB_DB`, and the same `JWT_SECRET` across replicas using the hosting platform’s secret settings. Use distinct databases and signing keys for development and production. Keep the original public host intact through your reverse proxy so Next.js can validate the origin of sign-in requests.

Run the seed command once against the production database with a MongoDB account that can create the login-window TTL index and write the director account. The running app reads and updates the director account and writes login windows. Supply `DIRECTOR_PASSWORD` only to the seed process. Use a new unique password before exposing the portal publicly because the initial password was shared during setup.

The session expires after eight hours and uses an HTTP-only cookie with the Secure attribute in production. Running the seed command with a new password invalidates existing sessions and preserves the current username. Existing installations can keep their MongoDB database and JWT secret. MongoDB enforces a shared budget of ten attempts per ten-minute window for the director account. For Internet-facing deployments, also limit sign-in traffic at the ingress per client to reduce the risk of someone exhausting the shared budget.
