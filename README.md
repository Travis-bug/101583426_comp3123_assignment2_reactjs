# StaffVault — COMP 3123 Assignment 2 (Full Stack MERN)

Full-stack Employee Management application built on a hardened Express/MongoDB REST API (Assignment 1) and a React frontend using Axios, React Router, Tailwind CSS, TanStack Query, and TanStack Table.

## Architecture & Project Structure

```text
comp3123_assignment2_reactjs/
├── docker-compose.yml
├── README.md
├── .gitignore
├── postman/
│   └── COMP3123_Assignment2.postman_collection.json
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   ├── config/        # Environment parsing, MongoDB connection, Winston logger
│   ├── controllers/   # HTTP layer for user, employee, and health endpoints
│   ├── middleware/    # JWT auth, rate limiters, Multer uploads, validation, error handling
│   ├── models/        # Mongoose User & Employee schemas
│   ├── routes/        # Express routers
│   ├── services/      # Business logic & server-side ownership enforcement
│   ├── validators/    # express-validator schemas
│   ├── tests/         # Node test runner + Supertest integration suite
│   ├── uploads/       # Uploaded employee profile pictures
│   └── logs/          # Local Winston logs (app.log, error.log)
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── .env.example
    └── src/
        ├── api/       # Axios instance, 401/429 interceptors, API wrappers
        ├── context/   # AuthContext (token + user persistence)
        ├── hooks/     # TanStack Query hooks & debounce hook
        ├── components/# ProtectedRoute, Navbar, EmployeeTable (TanStack Table), modals
        └── pages/     # LoginPage, SignupPage, EmployeesDashboardPage, EmployeeDetailPage
```

## Quick Start

### Option 1: Docker Compose (Recommended)

```bash
docker compose up --build
```

- **Frontend (Nginx + React):** `http://localhost:3000`
- **Backend API:** `http://localhost:5050`
- **Health Check:** `http://localhost:5050/health`
- **MongoDB Database:** `comp3123_assignment2`

> **Note on Docker networking:** The browser-side React app runs on the user's machine, not inside the Docker network. In Docker Compose, Nginx serves the SPA on `:3000` and reverse-proxies `/api/*`, `/uploads/*`, and `/health` to `http://backend:5050` internally.

### Option 2: Local Development

1. Start MongoDB locally on `mongodb://localhost:27017`.
2. Configure and start the backend:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run dev
   ```
3. Configure and start the frontend:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

## API Reference

### Health

| Method | Endpoint  | Status      | Purpose                                |
| ------ | --------- | ----------- | -------------------------------------- |
| GET    | `/health` | `200`/`503` | Server uptime and MongoDB connectivity |

### Users (`/api/v1/user`)

| Method | Endpoint              | Status | Purpose                                       |
| ------ | --------------------- | ------ | --------------------------------------------- |
| POST   | `/api/v1/user/signup` | `201`  | Register user (bcrypt-hashed password)        |
| POST   | `/api/v1/user/login`  | `200`  | Login via username or email, returns JWT      |

### Employees (`/api/v1/emp`, Protected via `Authorization: Bearer <jwt>`)

| Method | Endpoint                         | Status | Purpose                                            |
| ------ | -------------------------------- | ------ | -------------------------------------------------- |
| GET    | `/api/v1/emp/employees`          | `200`  | List employees owned by the authenticated user     |
| GET    | `/api/v1/emp/employees/search`   | `200`  | Search owned employees by `q`, `department`, `position` |
| POST   | `/api/v1/emp/employees`          | `201`  | Create employee (JSON or `multipart/form-data`)    |
| GET    | `/api/v1/emp/employees/:eid`     | `200`  | Get one owned employee (`403` if owned by another) |
| PUT    | `/api/v1/emp/employees/:eid`     | `200`  | Update owned employee and/or replace profile photo |
| DELETE | `/api/v1/emp/employees?eid=xxx`  | `204`  | Delete owned employee and remove uploaded photo    |

## Security & Design Highlights

- **Per-User Ownership:** `req.user.id` comes exclusively from the verified JWT. Any client-supplied `user` field is ignored. Direct access to another user's employee ID explicitly returns `403 Forbidden` (while invalid ObjectIds return `400` and missing records return `404`). Search queries always apply `{ user: req.user.id }` as the mandatory base filter and escape regex metacharacters.
- **CORS & Helmet:** `cors` restricts browser origins to `CORS_ORIGIN`, while `helmet` configures `Cross-Origin-Resource-Policy: cross-origin` so uploaded images in `/uploads` render across origins in local dev.
- **File Uploads:** `authMiddleware` executes *before* Multer (`uploadProfilePicture`) so unauthenticated requests cannot write to disk. Only JPEG, PNG, and WEBP files up to 2 MB are accepted, stored with UUID filenames, and cleaned up automatically on validation failure, update replacement, or delete.
- **Rate Limiting & Logging:** Two-tier `express-rate-limit` protects `/signup` and `/login` (`429 Too Many Requests` with `Retry-After`) and `/api/v1/emp`. Winston logs requests and security events to `backend/logs/app.log` and `backend/logs/error.log` while recursively redacting passwords, tokens, and secrets.
- **Frontend Resilience:** Axios interceptors attach the Bearer token, clear stale sessions on `401`, surface `429` cooldown timers, and map `400` validation errors onto form fields.

## Running Backend Tests

```bash
cd backend
npm test
```
