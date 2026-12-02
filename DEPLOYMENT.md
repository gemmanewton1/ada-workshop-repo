# Deploying to Vercel with MongoDB Atlas

This is the short version. The app deploys as **one Vercel project** with two
services:

- `/` → React frontend (`react-starter/`)
- `/api/*` → FastAPI backend (`python-starter/`)

The config lives in `vercel.json` at the repo root.

## 1. Create the Atlas database

1. Sign in at <https://cloud.mongodb.com> and create a project.
2. Create a **Free (M0)** cluster. Pick a region close to your Vercel region
   (for example, AWS `eu-west-1` or `us-east-1`).
3. **Database Access** → Add New Database User:
   - Username: `hackathon`
   - Password: generate one and save it
   - Role: `Read and write to any database`
4. **Network Access** → Add IP Address:
   - For a quick start, allow `0.0.0.0/0`.
   - Tighten this later if you know your Vercel egress IPs.
5. **Connect** → **Drivers** → **Python** → copy the connection string. It looks
   like:
   ```
   mongodb+srv://hackathon:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Add the database name before the `?`:
   ```
   mongodb+srv://hackathon:<password>@cluster0.xxxxx.mongodb.net/hackathon?retryWrites=true&w=majority
   ```

## 2. Seed the database

From the repo root, with `mongosh` installed:

```bash
mongosh "mongodb+srv://hackathon:<password>@cluster0.xxxxx.mongodb.net/hackathon" mongo-init/setup.js
```

This creates `customers` and `products` and inserts one sample row of each. The
Docker-only scripts in `mongo-init/` do **not** run automatically on Atlas.

If you do not have `mongosh`, either install it from
<https://www.mongodb.com/try/download/shell> or seed the collections through
Atlas → **Browse Collections**. The app only needs the `customers` and
`products` collections to exist.

## 3. Import the repo into Vercel

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project → Import Git Repository**.
3. Import the repo at its **root** (do not set a Root Directory). Vercel reads
   `vercel.json` and builds both services.
4. If asked for a Framework Preset, choose **Other**. The `vercel.json` services
   config controls the builds.

## 4. Set environment variables

In Vercel → Project → **Settings → Environment Variables**, add for
**Production, Preview, and Development**:

| Name | Value |
|---|---|
| `MONGODB_URI` | The full Atlas URI from step 1 (secret) |
| `DB_NAME` | `hackathon` (must match the database name in the URI) |
| `MONGODB_MAX_POOL_SIZE` | `5` (optional) |
| `CORS_ORIGINS` | Only needed if you later split the frontend onto another domain |

`DB_NAME` defaults to `hackathon` if omitted, but setting it explicitly avoids
surprises if you rename the database.

Do **not** commit the Atlas URI. It belongs only in Vercel's environment
variables.

## 5. Deploy and check

1. Deploy. Vercel builds the React app and the FastAPI function in one project.
2. Open:
   - `/` → React home page
   - `/workshop` → customer form/table
   - `/api/customers` → JSON from FastAPI
   - `/api/docs` → FastAPI Swagger UI
3. Add a customer in `/workshop`, then refresh. If it persists, Atlas is wired up.

## Troubleshooting

- **500 on `/api/customers`**: check the Atlas URI, database user password, and
  Network Access. Test the same URI with `mongosh`.
- **`/api/docs` 404**: the docs are mounted under `/api`; make sure you are not
  opening `/docs`.
- **Page loads but table is empty**: run the seed step. The UI only shows the
  table when at least one customer exists.
- **Vercel says `services` is unsupported**: Services is in Beta. Fall back to
  two Vercel projects from the same repo:
  - Frontend: Root Directory `react-starter/`
  - Backend: Root Directory `python-starter/`
  - Set `REACT_APP_API_URL` on the frontend to the backend URL **plus `/api`**
    (for example, `https://my-backend.vercel.app/api`), and add the frontend
    origin to `CORS_ORIGINS` on the backend.

## Local development (unchanged)

```bash
# Database
docker compose up -d

# Backend (new terminal)
cd python-starter
cp .env.example .env   # first time only
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cd src && uvicorn fastapiproject.main:app --reload --port 8080

# Frontend (new terminal)
cd react-starter
npm install
npm start
```

`npm start` proxies `/api` to `http://localhost:8080`, so the same relative API
paths work locally and on Vercel.
