<div align="center">

# 🩸 Sweety: Blood Glucose Tracker

**🌐 Live demo:** https://sweety-one-iota.vercel.app
**Patient login:** demo@sweety.app / Demo@12345 · **Doctor login:** doctor@sweety.app / Doctor@12345

> The free API server sleeps when idle, so the **first login can take ~50 seconds**. The live version runs without Redis and the reminder worker; run `docker compose --profile app up` to see the full stack.

**Log blood sugar in seconds. Understand it at a glance.**
A full-stack MERN-style app with **PostgreSQL**, built to be simple enough for elderly users and clear enough for their doctors.

![CI](https://github.com/dikshith-gowda-s/sweety/actions/workflows/ci.yml/badge.svg)
![Tests](https://img.shields.io/badge/tests-77%20passing-2ea44f)
![Stack](https://img.shields.io/badge/stack-React%20·%20Express%20·%20PostgreSQL%20·%20Redis-ff4d8d)

</div>

![Dashboard](docs/screenshots/dashboard.png)

| Login | Readings + insights | Your month in 3D |
| --- | --- | --- |
| ![Login](docs/screenshots/login.png) | ![Insights](docs/screenshots/insights.png) | ![3D month](docs/screenshots/month-3d.png) |
| **Calendar + time in range** | **Reports** | **Trend + history** |
| ![Calendar](docs/screenshots/calendar.png) | ![Reports](docs/screenshots/reports.png) | ![Trend and history](docs/screenshots/trend-history.png) |

<details>
<summary><b>👩‍⚕️ Doctor view and more screenshots (click to open)</b></summary>

| Doctor home | Doctor: insights | Doctor: 3D month |
| --- | --- | --- |
| ![Doctor](docs/screenshots/doctor.png) | ![Doctor insights](docs/screenshots/doctor-insights.png) | ![Doctor 3D](docs/screenshots/doctor-3d.png) |
| **Doctor: calendar** | **Doctor: reports** | **Doctor: trend** |
| ![Doctor calendar](docs/screenshots/doctor-calendar.png) | ![Doctor reports](docs/screenshots/doctor-reports.png) | ![Doctor trend](docs/screenshots/doctor-trend.png) |
| **Share with your doctor** | | |
| ![Share](docs/screenshots/share.png) | | |

</details>

---

## ✅ Assignment checklist

### Required
| Requirement | Status | Where |
| --- | --- | --- |
| Sign up / log in (name, email, password), bcrypt-hashed | ✅ | `server/src/services/authService.js` |
| Users only see their own readings | ✅ | every query filters by `user_id` (others get **404**, not 403) |
| Add / edit / delete / list readings (date, slot, mg/dl) | ✅ | `server/src/routes/readings.js` |
| All 5 validation messages, word for word | ✅ | `server/src/utils/readingValidation.js` (+ same rules in the form) |
| Daily report (with each reading and its slot) | ✅ | `server/src/services/reportsService.js` |
| Month-to-date and previous-month reports | ✅ | same file, `reportRanges()` |
| Highest, lowest, average (1 decimal), count, friendly empty state | ✅ | SQL `MAX / MIN / ROUND(AVG, 1) / COUNT` |

### Bonus (all 7)
| Bonus | Status | Notes |
| --- | --- | --- |
| Pagination `GET /readings?page=1&limit=20` | ✅ | `total` and `totalPages` returned, limit capped at 100 |
| Recharts line chart | ✅ | 7 / 30 / 90 days, target band, **"View as table"** for screen readers, lazy-loaded |
| docker-compose (Postgres + app) | ✅ | one command starts **db, redis, api, worker, web** |
| React Testing Library tests for the reading form | ✅ | 11 form tests (+ 6 more component tests) |
| Redis cache of reports, cleared on change | ✅ | per-user version key, `INCR` on every change, works without Redis |
| BullMQ daily reminder log (< 4 readings) | ✅ | separate worker, 21:00 IST, retries, idempotent |
| Doctor role: views assigned patients' reports | ✅ | patient-controlled sharing, read-only, role checks on every route |

### Extras I added
- 🎯 **Live glucose gauge**: the needle swings to the latest reading, and the zones follow each slot's own target.
- 🏙️ **Your month in 3D** (Three.js): every day is a glowing tower. Taller = higher average, colour = whether the day had a high or a low. Click a tower to open that day.
- 📅 **Month calendar** with 4 status bars per day (one per slot).
- 🍩 **Time-in-range ring**, with this month vs last month.
- 💡 **Plain-language insights**, e.g. *"After lunch is usually your highest reading"* (simple rules on real data, nothing invented).
- 🔊 **Read aloud** (browser speech) and **A+ larger text** for elderly and low-vision users.
- 🌌 **Dark premium theme** with motion that turns off automatically for "Reduce motion" users.
- 🤖 **CI on GitHub Actions** runs all tests on every push.

---

## 🚀 Run it

### Option A: Docker (one command)
~~~bash
git clone https://github.com/dikshith-gowda-s/sweety.git && cd sweety
docker compose --profile app up -d --build
docker compose --profile app exec -e ALLOW_SEED=true api node src/db/seed.js   # demo data
~~~
Open **http://localhost:8088**. Tables are created automatically when the API starts.

### Option B: Local development
**Needs:** Node 20+ and Docker (for PostgreSQL and Redis).

~~~bash
# 1. Database + Redis (Postgres on port 5434; a sweety_test database is created too)
docker compose up -d

# 2. API (terminal 1)
cd server
cp .env.example .env          # then set JWT_SECRET to a long random string
npm install
npm run migrate               # creates the tables
npm run seed                  # demo patient + doctor with 60 days of readings
npm run dev                   # http://localhost:4000

# 3. Website (terminal 2)
cd client
npm install
npm run dev                   # http://localhost:5173 (forwards /api to :4000)

# 4. Reminder worker (optional, terminal 3)
cd server && npm run worker -- --now   # runs once now, then daily at 21:00 IST
~~~

### Tests
~~~bash
cd server && npm test   # 60 API tests against the separate sweety_test database
cd client && npm test   # 17 component tests (React Testing Library)
~~~
Server tests need the Docker database running. They use `server/.env.test` (create it from `.env.example` with `DATABASE_URL=postgres://sweety:sweety@localhost:5434/sweety_test` and an empty `REDIS_URL`), and they clear their own tables before each test, so real data is never touched.

### Demo accounts (created by `npm run seed`)
| Role | Email | Password |
| --- | --- | --- |
| Patient | `demo@sweety.app` | `Demo@12345` |
| Doctor | `doctor@sweety.app` | `Doctor@12345` |

The login page also has **Patient demo** and **Doctor demo** buttons.

---

## 📏 Rules and messages

| Rule | Message shown |
| --- | --- |
| Value missing | `Please enter a glucose value.` |
| Not a whole number, or outside 40–600 | `Value must be between 40 and 600 mg/dl.` |
| Same slot twice on one date | `You already have an After lunch reading for this date.` (slot name changes) |
| A 5th reading on one date | `You can add only 4 readings per day.` |
| Future date | `Date cannot be in the future.` |

The rules are checked in the **form** (instant feedback) **and on the server** (the real guard). "One per slot per day" is also a **`UNIQUE(user_id, reading_date, slot)` constraint** in PostgreSQL, so two clicks at the same moment still can't create a duplicate.

## 📊 How reports are calculated
For a selected date of **15 Oct 2026**:

| Report | Range |
| --- | --- |
| Daily | 15 Oct |
| Month to date | 1 Oct – 15 Oct |
| Monthly (previous month) | 1 Sep – 30 Sep |

"Previous month" = go to the 1st of the selected month and step back one day. That gives the last day of the previous month, so 30/31-day months, leap-year Februaries and January → December all work (there are tests for each).

---

## 🔌 API
All routes except sign-up and log-in need `Authorization: Bearer <token>`.

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/auth/signup` | Create an account (always a patient) |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/readings?page=1&limit=20&date=` | My readings, newest first, paginated |
| POST / PUT / DELETE | `/api/readings[/:id]` | Add / edit / delete a reading |
| GET | `/api/reports?date=` | Daily + month-to-date + monthly in one call (cached) |
| GET | `/api/reports/daily` · `/month-to-date` · `/monthly` | One report |
| GET | `/api/reports/trend?days=7\|30\|90` | Daily averages for the chart |
| GET | `/api/reports/insights?date=` | Calendar, time in range and insights |
| GET / POST / DELETE | `/api/sharing[/:doctorId]` | Patient shares with / stops sharing with a doctor |
| GET | `/api/doctor/patients` | Doctor: patients who shared with me |
| GET | `/api/doctor/patients/:id/reports[/trend\|/insights]` | Doctor: a patient's reports (read-only) |

## 🗂️ Project structure
~~~
sweety/
├── docker-compose.yml        # db + redis (dev); + api, worker, web with --profile app
├── .github/workflows/ci.yml  # tests on every push
├── docs/screenshots/         # images used in this README
├── server/                   # Express API
│   ├── src/
│   │   ├── routes/           # auth, readings, reports, sharing, doctor
│   │   ├── services/         # business logic + SQL
│   │   ├── utils/            # validation, dates, errors
│   │   ├── cache/            # Redis cache with versioned invalidation
│   │   ├── jobs/ worker.js   # BullMQ daily reminder
│   │   └── db/               # schema.sql, migrate.js, seed.js
│   └── tests/                # 60 API tests (Vitest + Supertest)
└── client/                   # React (Vite)
    └── src/
        ├── pages/            # Login, Sign up, Dashboard, Doctor
        ├── components/       # gauge, 3D month, calendar, ring, chart, form…
        └── lib/              # slots/targets, dates, validation rules
~~~

## 🔒 Security
- Passwords hashed with **bcrypt** (10 rounds) and never returned. Login says "Incorrect email or password" for both cases, so emails can't be discovered.
- **Rate limit** on sign-up/log-in (20 tries / 15 min), **helmet** security headers, a strict **CORS** origin, and a 10 KB request body limit.
- **Parameterised SQL** everywhere (no string-built queries).
- Ownership checks return **404**, so other users' data can't even be detected. Nobody can sign up as a doctor.
- Docker images run as a **non-root** user and exclude `.env` files. Only `.env.example` is in Git.

## ♿ Accessibility
Labels on every input, errors linked with `aria-describedby` and announced with `role="alert"`, keyboard-friendly tabs (arrow keys), a native `<dialog>` (focus trap + Esc), a skip link, visible focus rings, status shown with an **icon + word, never colour alone**, a text/table alternative for every chart and the 3D view, 17px base text, an **A+** mode, **Read aloud**, and `prefers-reduced-motion` support.

---

## 📝 Notes

### Assumptions
- **Timezone is India (Asia/Kolkata)** for "today" and "future date" (set by `APP_TIMEZONE`).
- **Values are whole numbers** (mg/dl), as glucose meters show them. 120.5 is rejected with the range message.
- **Slots are fixed**: Morning (fasting), After breakfast, After lunch, After dinner. Since there are 4 slots, the 4-per-day check runs **before** the duplicate check, so a full day shows the 4-per-day message.
- **Monthly = the whole previous calendar month**, relative to the selected date (as in the assignment example).
- **Average** is rounded to 1 decimal by PostgreSQL (`ROUND(AVG(value), 1)`).
- **Target ranges** (fasting 70–130, after meals 70–180 mg/dl) follow common ADA guidance. They are **only used for colours and insights**, are **not medical advice**, and the app says so.
- **Doctor accounts are created by an admin** (here: the seed script). A patient chooses which doctor can see their reports, by email, and can stop at any time.
- **Reminders are logged** in a `reminder_logs` table, not sent by email or SMS (the task asked for a reminder log).
- After sign-up the user is **logged in straight away** (one less step for elderly users).

### Improvements with more time
- Move the JWT from localStorage to an **httpOnly cookie** with refresh tokens.
- **Send reminders** by WhatsApp/SMS/push, with user-chosen times.
- **Hindi and Kannada** translations (the UI text is already in one place per component).
- **Audit log** of every doctor view, plus doctor ↔ patient invitations with consent.
- Personal **targets set by the doctor** instead of general ranges.
- **End-to-end tests** (Playwright) and an **OpenAPI** spec.
- Import readings from **glucose meters / CGM** devices, and an installable **offline PWA**.

### AI assistance (honest disclosure)
I used an AI assistant (Claude) as a pair programmer: for planning, scaffolding, code review and debugging. I made the design decisions, ran and tested every step on my machine, fixed the issues that came up, and I can explain every part of the code, the schema and the trade-offs.

---

Built by **Dikshith Gowda S** · [LinkedIn](https://www.linkedin.com/in/dikshith-gowda-s-59527436a/) · [GitHub](https://github.com/dikshith-gowda-s)
