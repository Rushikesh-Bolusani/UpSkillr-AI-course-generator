# UpSkillr-AI-course-generator

UpSkillr: an AI-powered course generator that turns any topic into a structured course with chapters and videos. Built with React, Vite, Express, PostgreSQL and Gemini.

AI course generator: **React + Vite** client, **Express** API, Clerk, Neon Postgres (Drizzle), Gemini, YouTube and Firebase Storage.

## Setup (Node 22+)

```bash
git clone https://github.com/Rushikesh-Bolusani/UpSkillr-AI-course-generator.git
cd UpSkillr-AI-course-generator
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

## Author

Maintained by [Rushikesh-Bolusani](https://github.com/Rushikesh-Bolusani).

## Acknowledgements

Based on [ai-course-generator](https://github.com/mrpankajpandey/ai-course-generator) by mrpankajpandey, with later changes by Vigneshbolusani18.
