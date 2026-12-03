# EduManage — Student Management System

**EduManage** is a full-stack, multi-tenant Student Management System built with **React 19**, **Vite**, **Tailwind CSS v4**, **Express 5**, and **MongoDB (Mongoose)**. Designed for schools, academies, and universities, it provides secure institutional accounts, student enrollment tracking, real-time analytics, and role-based team access in a crisp, responsive interface.

---

## Features

### Authentication & Security
- **Institutional Registration & Login**: Create an institution administrator workspace or sign in using email and password.
- **Session Management**: Stateless JWT authentication delivered via `HTTP-only` cookies and `X-Auth-Token` headers, with server-side `tokenVersion` revocation on logout or account deactivation.
- **Password & Input Hardening**: `bcryptjs` password hashing (12 salt rounds), strict `zod` request validation, `helmet` security headers, and rate-limited auth endpoints.

### Student Registry & CRUD
- **Full Lifecycle Management**: Create, view, edit, and delete student records with unique auto-incremented institutional IDs (`EDU-00001`, `EDU-00002`, ...).
- **Search, Filtering & Sorting**: Partial, case-insensitive search across name, student ID, email, department, and course, combined with collapsible filters for department, course, academic year, status (`Active`, `Inactive`, `Pending`), and enrollment date range.
- **Server-Side Pagination**: Configurable page sizes (`10`, `25`, `50`, `100`) and sortable columns (`Student ID`, `Name`, `Department`, `Enrolled`, `Status`).

### Dashboard & Enrollment Analytics
- **Live KPI Cards**: Total students, active students, new registrations for the selected window, inactive students, and pending reviews.
- **Time-Range Analytics**: Switch between `7 Days`, `30 Days`, `90 Days`, `This Year`, or a `Custom` date range (`startDate` – `endDate`).
- **Visual Breakdown**: Department distribution bars, daily/weekly/monthly registration trend chart, institution-wide enrollment status share, recent registrations table, and inline quick search.

### Team Access & Multi-Tenant Isolation (RBAC)
- **Strict Tenant Isolation**: Every query and student counter is scoped by `institutionId`.
- **Role-Based Access Control**: `Admin` accounts manage institution team members (`Registrar` and `Faculty` invitations via expiring secure links) and can activate/deactivate or remove accounts while protecting the last active administrator.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router 7, Vite 7, Tailwind CSS v4, Lucide Icons, Axios |
| **Backend** | Node.js (20.19+ / 22.12+), Express 5, Zod, Helmet, Express Rate Limit |
| **Database** | MongoDB Atlas / Local MongoDB via Mongoose 8 (with local JSON fallback when offline) |
| **Auth** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, HTTP-only cookies |
| **Testing** | Node.js native test runner (`node --test`), Supertest, `mongodb-memory-server` |

---

## Prerequisites

- **Node.js** `20.19+` or `22.12+`
- **npm** (workspaces enabled)
- **MongoDB** (MongoDB Atlas connection string or local MongoDB Community Server)

---

## Environment Configuration

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Configure the following variables in `.env`:

```env
PORT=3000
CLIENT_URL=http://localhost:3000
JWT_EXPIRES_IN=1d
JWT_SECRET=your-32-character-minimum-secret-key
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/edumanage
VITE_API_BASE_URL=
```

> **Note:** The backend selects the `edumanage` database automatically. If `MONGODB_URI` is omitted or temporarily unreachable, the server falls back to persistent local JSON storage under `server/.data/` so development can continue uninterrupted. Never commit `.env` files to version control.

---

## Getting Started

Install workspace dependencies from the repository root:

```bash
npm install
```

Start the application (builds the React client and serves both the frontend and Express API on port `3000`):

```bash
npm run dev
```

Open **http://localhost:3000** in your browser, or verify service and database status at **http://localhost:3000/api/health**.

---

## Available Scripts

Run these commands from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Build the frontend bundle and start the Express server on port `3000` |
| `npm run build` | Build the production React frontend (`client/dist`) |
| `npm start` | Start the Express server in production mode |
| `npm run lint` | Run ESLint across `@edumanage/client` |
| `npm test` | Run all 32 backend API & security tests against `mongodb-memory-server` |

Workspace-specific scripts (for running Vite HMR separately during UI work):

- `npm run dev --workspace=@edumanage/client` — Start Vite dev server
- `npm run dev --workspace=@edumanage/server` — Start Express API in `--watch` mode

---

## API Overview

Full request/response documentation is available in [`server/API.md`](server/API.md). Core route groups include:

- `GET /api/health` — Service and MongoDB connection status
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/accept-invitation` — Authentication & sessions
- `GET /api/dashboard/stats` — KPI totals, department & status breakdowns, trend buckets, and recent registrations
- `GET/POST /api/students`, `GET/PUT/DELETE /api/students/:id` — Student registry CRUD, search, filtering, sorting, and pagination
- `GET/PUT /api/users/me`, `GET /api/users`, `POST /api/users/invite`, `GET/PUT/DELETE /api/users/:id` — Profile and Admin team management

---

## Project Structure

```text
edumanage/
├── client/
│   ├── public/               # Favicon and static assets
│   ├── src/
│   │   ├── app/              # App root, routing, chunk retry & error boundary
│   │   ├── assets/           # Auth showcase imagery
│   │   ├── components/       # Shell layout, BrandLogo, AuthShowcase, UI primitives
│   │   ├── context/          # Global auth, dashboard, and directory state
│   │   ├── lib/              # Axios API client and error helpers
│   │   ├── pages/            # Dashboard, Students, StudentFormPage, StudentDetails, Users, Profile, Auth
│   │   ├── index.css         # Tailwind CSS v4 theme tokens and component layer styles
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/           # Environment validation (Zod) and MongoDB connection
│   │   ├── controllers/      # Route handlers for auth, dashboard, students, users
│   │   ├── middleware/       # Auth, RBAC, rate limiting, validation, error handler
│   │   ├── models/           # Mongoose schemas (User, Student, Counter)
│   │   ├── routes/           # Express API routers
│   │   ├── services/         # Student domain logic and counter sequencing
│   │   ├── store/            # Local persistent fallback store
│   │   ├── utils/            # JWT helpers, HttpError, response serializers
│   │   ├── validators/       # Strict Zod schemas
│   │   ├── app.js            # Express app & SPA static serving
│   │   └── server.js         # Entry point
│   ├── test/
│   │   └── api.test.js       # 32 automated API, RBAC, and tenant isolation tests
│   ├── API.md
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```
