# Salon Assist

Appointment booking for **every kind of service business**, with salons first: salons, spas, nail studios, garages, pet groomers, plus independent **masters** (freelance pros such as stylists, barbers, plumbers, electricians, mechanics, AC technicians, cleaners). Built as a **React frontend**, **FastAPI backend**, **PostgreSQL database**. Converted from the original single-file HTML with the same design, icons and sections.

## Fully self-contained

Nothing is loaded from a CDN or third-party server when someone uses the app:

| What | Where it lives |
|---|---|
| Photos (20) + car illustration | `frontend/public/images/` |
| Font: Plus Jakarta Sans (OFL) | `frontend/public/fonts/` |
| Icons (50, Lucide shapes, ISC) | `frontend/src/icons/` — own `<Icon>` component, no icon library |
| Styles | `frontend/src/styles/app.css` — plain compiled CSS (source: `tailwind.src.css` + `tailwind.config.js`) |
| Router | `frontend/src/router/` — own History-API router |
| App Store / Play badges, favicon, Google/Apple logos | inline SVG in the code |
| Login tokens (JWT), password hashing, AI HTTP calls | Python standard library (`backend/app/security.py`, `routers/ai.py`) |

Dependencies are only the framework layer: **React + React DOM** (runtime), **Vite** (build), and **FastAPI, Uvicorn, SQLAlchemy, psycopg, Pydantic** (backend).

The only outbound things left are ordinary links the user clicks (Instagram/Facebook/Twitter, "Open in Google Maps") and the optional Gemini AI call made by the server when `GEMINI_API_KEY` is set.

`scripts/fetch_assets.sh` + the **Build static assets** GitHub Action re-download photos/font and recompile `app.css` whenever classes in `frontend/src` change.

```
salon-assist/
├── backend/                 FastAPI app
│   ├── app/
│   │   ├── main.py          app, CORS, startup (create tables + seed)
│   │   ├── config.py        env settings
│   │   ├── database.py      SQLAlchemy engine/session
│   │   ├── models.py        tables
│   │   ├── schemas.py       request validation
│   │   ├── serializers.py   JSON shapes for the UI
│   │   ├── security.py      PBKDF2 password hashing, stdlib JWT, role guards
│   │   ├── seed.py          demo data (salons, masters, products, history)
│   │   ├── services/        the algorithms
│   │   │   ├── availability.py   live slot engine, staff auto-assignment
│   │   │   ├── ranking.py        search relevance, Bayesian rating, recommendations
│   │   │   ├── hours.py          opening-hours parsing, "open now", time windows
│   │   │   └── payments.py       mock gateway: Luhn, expiry, CVV checks
│   │   └── routers/         auth, catalog, bookings, shop (cart/orders/wishlist), partner, ai
│   └── requirements.txt
├── frontend/                React app
│   ├── src/
│   │   ├── api/client.js    fetch wrapper + JWT
│   │   ├── context/         global state (user, cart, favorites, modals, toast, dark mode)
│   │   ├── icons/           SVG icon set + <Icon> component
│   │   ├── router/          History-API router (Routes, Link, NavLink, hooks)
│   │   ├── styles/          tailwind.src.css (source) → app.css (compiled, shipped)
│   │   ├── components/      Header, Footer, cards, modals (booking, payment, receipt, filters, AI try-on…)
│   │   ├── pages/           Explore, Salons, Salon detail, Masters, Products, Product detail, Bookings, Partner, Login
│   │   └── lib/utils.js
│   ├── public/          images/, fonts/, favicon.svg (served by the site itself)
│   └── tailwind.config.js   design tokens, used only to compile app.css
├── scripts/             fetch_assets.sh + images.txt (asset provenance)
├── database/schema.sql      PostgreSQL structure (also auto-created by the API)
├── render.yaml              Render Blueprint (DB + API + static site)
└── docker-compose.yml       local Postgres
```

## Demo accounts (seeded)

| Role | Email | Password |
|---|---|---|
| Customer | `name@example.com` | `password123` |
| Salon partner (owns Luxe & Glow Studio) | `partner@luxeglow.com` | `partner123` |

Test card `4242 4242 4242 4242` pays; `4000 0000 0000 0002` is always declined. In demo mode the registration OTP is shown on screen because no SMS provider is connected.

## How the logic works

- **Live slot scheduling**: slots come from each salon's opening hours for that date, sized to the total duration of the chosen services, in 30-minute steps. A slot is free only if the chosen staff (or at least one staff member qualified for those service categories) has no overlapping confirmed booking. Past times today are hidden.
- **No double booking**: the booking endpoint locks the salon row (`SELECT … FOR UPDATE`), re-checks the slot, then saves. If someone grabbed it first you get a 409 and pick another time.
- **Auto-assignment**: if the customer doesn't choose staff, the least busy qualified person that day gets the job.
- **Ranking**: salons are ordered by a Bayesian (IMDb-style) rating so a 5.0 with 3 reviews doesn't beat a 4.9 with 200, plus text relevance (name > category > service > address) and a small boost for the searched location. Time-slot search ("Morning", "Evening") filters to salons open in that window on that date.
- **Recommendations**: content-based. Interests come from the user's preferred services at sign-up plus categories they've actually booked, mixed with rating quality.
- **Reviews**: only customers who booked a salon can review it; the rating is updated as a running average.
- **Cart & checkout**: stock is checked when adding and re-checked under a row lock at checkout; 5% UAE VAT; stock decremented on purchase.
- **Partner dashboard**: real bookings count, week-over-week change, this month's revenue vs last month, rating, active services, upcoming appointments.
- **AI try-on**: with `GEMINI_API_KEY` set the backend sends the photo to Google's image model 3 times in parallel (the key never reaches the browser). Without a key it shows sample looks.

## Run locally

Needs Python 3.11+, Node 18+, Docker (or any Postgres).

```bash
# 1. Database
docker compose up -d

# 2. Backend  (http://localhost:8000, docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env && export $(grep -v '^#' .env | xargs)   # or set the vars your own way
uvicorn app.main:app --reload

# 3. Frontend (http://localhost:5173)
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

Tables are created and demo data is seeded automatically on first start.

## Put it on GitHub

```bash
gh auth login            # once
./push_to_github.sh salon-assist          # add --private for a private repo
```

Or by hand: create an empty repo on github.com, then `git remote add origin <url> && git push -u origin main`.

## Deploy on Render

1. Render dashboard → **New → Blueprint** → connect the GitHub repo.
2. Render reads `render.yaml` and creates the free Postgres DB, the API (`salon-assist-api`) and the website (`salon-assist-web`). `SECRET_KEY` is generated, `DATABASE_URL` and the frontend's `VITE_API_URL` are wired automatically.
3. Optional: add `GEMINI_API_KEY` on the API service for real AI images.
4. Open the `salon-assist-web` URL. The free API sleeps after inactivity, so the first request can take ~30–50 s.

If the website can't reach the API, set `VITE_API_URL` on the static site to the API's full URL (e.g. `https://salon-assist-api.onrender.com`) and redeploy.

## API overview

| Method | Path | What |
|---|---|---|
| POST | `/api/auth/login`, `/register`, `/register-business`, `/otp`, `/social` | auth |
| GET | `/api/auth/me` | current user |
| GET | `/api/vendors?q=&location=&date=&time_window=&sort=&max_price=` | ranked salon search |
| GET | `/api/vendors/recommended` | personalised picks |
| GET | `/api/vendors/{id}` · `/availability?date=&service_ids=&staff_ids=` | detail · live slots |
| POST | `/api/vendors/{id}/reviews` | add review |
| GET | `/api/freelancers` · `/{id}` · `/{id}/availability` | masters |
| GET | `/api/products?q=&category=&sort=` · `/{id}` | shop |
| GET | `/api/brands` | brands |
| GET/POST | `/api/bookings` · POST `/{code}/cancel` | bookings |
| GET/POST/PATCH/DELETE | `/api/cart` · POST `/api/cart/checkout` · GET `/api/orders` | cart & orders |
| GET | `/api/wishlist` · POST `/api/wishlist/toggle` | favourites |
| GET | `/api/partner/dashboard` · POST/PATCH/DELETE `/api/partner/services` | partner portal |
| POST | `/api/ai/tryon` | AI style try-on |

Interactive docs: `/docs` on the API.

## Notes for production

Payments, social sign-in and SMS OTP are honest stand-ins: swap in Stripe/Network International, Google/Apple OAuth and an SMS provider (Twilio, etc.) and set `DEMO_MODE=false`. For schema changes over time, add Alembic migrations.
