# Store Rating Web Application

A full-stack web application that allows users to register, browse registered stores, submit and modify ratings (1–5), and view role-specific dashboards for **System Administrators**, **Normal Users**, and **Store Owners**.

---

## Technologies Used

- **Frontend:** React.js (Vite), React Router DOM, Axios, CSS
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `pg`, `cors`, `dotenv`
- **Database:** PostgreSQL

---

## Project Folder Structure

```text
store-rating-app/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Modal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── RatingSelector.jsx
│   │   │   └── SortHeader.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboardPage.jsx
│   │   │   ├── AdminStoresPage.jsx
│   │   │   ├── AdminUsersPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── OwnerDashboardPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── UpdatePasswordPage.jsx
│   │   │   └── UserStoresPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── main.css
│   │   ├── utils/
│   │   │   └── validators.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── schema.sql
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── ownerController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── ratingModel.js
│   │   ├── statsModel.js
│   │   ├── storeModel.js
│   │   └── userModel.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── ownerRoutes.js
│   │   └── userRoutes.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── initDb.js
│   │   └── validators.js
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
```

---

## Installation Instructions

1. **Prerequisites**
   - Node.js (v18+ recommended)
   - PostgreSQL (v14+ recommended)

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

---

## PostgreSQL Database Setup

1. Ensure PostgreSQL is running locally.
2. Create the database (using `psql` or pgAdmin):
   ```sql
   CREATE DATABASE store_rating_db;
   ```
3. Run the database initialization script from the `backend` folder to create the `users`, `stores`, and `ratings` tables, indexes, and seed the default System Administrator:
   ```bash
   cd backend
   npm run db:init
   ```
   > Note: Starting the backend server (`npm start` or `npm run dev`) also automatically runs `initializeDatabase()` so tables and the default admin account are ensured on startup.

---

## Environment Variable Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and update values for your local PostgreSQL setup:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=store_rating_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_SECRET=change_this_to_a_strong_random_secret_key
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

ADMIN_NAME=System Administrator User
ADMIN_EMAIL=admin@storerating.com
ADMIN_PASSWORD=Admin@1234
ADMIN_ADDRESS=100 Corporate Plaza, Admin Block, Tech City
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running the Application

### Run the Backend

```bash
cd backend
npm run dev
```
The Express API runs on `http://localhost:5000`.

### Run the Frontend

```bash
cd frontend
npm run dev
```
The React app runs on `http://localhost:5173`.

---

## Default Administrator Account

When `npm run db:init` (or the backend server) runs for the first time, it seeds the default System Administrator using the `ADMIN_*` environment variables:

- **Email:** `admin@storerating.com`
- **Password:** `Admin@1234`
- **Role:** `ADMIN`

Log in at `http://localhost:5173/login` with these credentials to access the Administrator Dashboard, add stores, and create normal users, admin users, or store owners.

---

## API Endpoint Overview

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new Normal User (`USER`)
- `POST /api/auth/login` — Single login endpoint for all roles (`ADMIN`, `USER`, `STORE_OWNER`)
- `GET /api/auth/me` — Get current authenticated user profile (protected)
- `PUT /api/auth/password` — Update password for authenticated user (protected)

### System Administrator (`/api/admin`, requires `ADMIN` role)
- `GET /api/admin/stats` — Get total users, total stores, and total ratings
- `GET /api/admin/users` — List users with filtering (`name`, `email`, `address`, `role`), sorting (`sortBy`, `sortOrder`), and pagination
- `GET /api/admin/users/:id` — View user details (includes owned store & average rating if `STORE_OWNER`)
- `POST /api/admin/users` — Create a new user (`USER`, `ADMIN`, or `STORE_OWNER`)
- `GET /api/admin/store-owners` — List store owners and assignment status
- `GET /api/admin/stores` — List stores with filtering (`name`, `email`, `address`), sorting, and pagination
- `POST /api/admin/stores` — Create a new store (optionally linking an existing or newly created Store Owner)

### Normal User (`/api/user`, requires `USER` role)
- `GET /api/user/stores` — List and search stores by `name` and `address`, with sorting, overall rating, and current user's submitted rating
- `POST /api/user/stores/:storeId/rating` — Submit a rating (1–5) for a store
- `PUT /api/user/stores/:storeId/rating` — Modify an existing rating (1–5) for a store

### Store Owner (`/api/owner`, requires `STORE_OWNER` role)
- `GET /api/owner/dashboard` — View owned store details, average rating, total ratings, and sortable list of users who rated the store

---

## Validation Rules

Enforced on both frontend and backend:
- **Name:** 20–60 characters
- **Address:** Required, max 400 characters
- **Password:** 8–16 characters, at least 1 uppercase letter and 1 special character
- **Email:** Valid email format
- **Rating:** Integer from 1 to 5
