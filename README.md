# EduManage

EduManage is a JavaScript MERN project with separate React and Express applications. The frontend uses the Express API for session, student, dashboard, and team operations; MongoDB provides persistent data.

## Frontend preview

The client includes:

- Dashboard with student metrics, department distribution, recent registrations, and activity.
- Student directory with search, department/status filters, pagination, profile details, add/edit forms, and deletion.
- Team member directory with role filtering and local invitation/removal interactions.
- Login, registration, profile settings, and a 404 screen.
- Responsive navigation, notifications, loading skeletons, and empty states.

Authentication uses an HTTP-only JWT cookie. The existing browser-local demo data no longer drives authenticated student or user operations.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB Community Server locally, or a MongoDB connection string

## Setup

Install the frontend and backend dependencies:

```powershell
cd client
npm install
Copy-Item .env.example .env

cd ..\server
npm install
Copy-Item .env.example .env
```

Update `server/.env` with a reachable MongoDB URI and a unique `JWT_SECRET` of at least 32 characters. The backend selects the `edumanage` database for local MongoDB and Atlas connections. Do not commit `.env` files. The frontend defaults to `/api`, which Vite proxies to the backend on port 5000.

## Development

Start the backend in one terminal:

```powershell
cd server
npm run dev
```

Start the frontend in another terminal:

```powershell
cd client
npm run dev
```

The Vite development server prints its local URL (normally `http://localhost:5173`). The API listens on `http://localhost:5000`; check `http://localhost:5000/api/health` for service and database status.

The API requires a working `MONGODB_URI` and exits if the database cannot be reached. The server health endpoint reports MongoDB connection state.

Backend endpoint documentation is available in [server/API.md](server/API.md).

## Available scripts

| Directory | Command | Purpose |
| --- | --- | --- |
| `client` | `npm run dev` | Start Vite |
| `client` | `npm run build` | Create the production frontend bundle |
| `client` | `npm run preview` | Preview the production bundle |
| `client` | `npm run lint` | Run ESLint |
| `server` | `npm run dev` | Start the API with Node watch mode |
| `server` | `npm start` | Start the API |

## Project layout

```text
edumanage/
├── client/
│   ├── src/
│   │   ├── app/          # Application entry and route composition
│   │   ├── components/   # Shared layout and UI components
│   │   ├── context/      # Browser-local demo state
│   │   ├── data/         # Demo data
│   │   ├── features/     # Reserved for feature modules
│   │   ├── lib/          # Shared client utilities and API instance
│   │   ├── pages/        # Dashboard, student, account, and auth screens
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/       # Environment and database configuration
│   │   ├── controllers/  # Request handlers
│   │   ├── middleware/   # Express middleware and error handling
│   │   ├── models/       # Mongoose models
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── utils/        # Shared server utilities
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```
