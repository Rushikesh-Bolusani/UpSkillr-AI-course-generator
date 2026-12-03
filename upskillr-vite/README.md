# UpSkillr

AI course generator: **React + Vite** client, **Express** API, Clerk, Neon Postgres (Drizzle), Gemini, YouTube and Firebase Storage.

## Setup (Node 22+)

```bash
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env.local
# fill in both files, then create the tables
npm run db:push
npm run dev
```

The client runs on http://localhost:5173 and proxies `/api` to http://localhost:5000.

- `server/.env` holds secrets. They never reach the browser.
- `client/.env.local` holds public values only.
- Admins are listed in `ADMIN_EMAILS` in `server/.env`.

## Other commands

| Command | Purpose |
|---|---|
| `npm test` | API tests against an in-memory Postgres |
| `npm run build` | Build the client into `client/dist` |
| `npm start` | Run the API, serving the built client too |
