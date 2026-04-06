# Mock Stock - College Event Trading Simulator

A fictional stock market simulation platform for college competitions. Participants trade virtual stocks created by admins, and rankings update in real time.

## Tech Stack

- **Frontend**: React + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: PostgreSQL
- **Real-time**: Socket.IO
- **Auth**: JWT + bcrypt

## Project Structure

- `backend/` API, auth, market engine, PostgreSQL schema, seed script
- `frontend/` React UI for participant and admin experiences

## Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Ensure PostgreSQL exists and DATABASE_URL is correct
npm run seed
npm run dev
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Sample Login IDs

- **Admin**
  - Email: `admin@mockstock.com`
  - Password: `Admin@123`

- **Participant**
  - Email: `participant@mockstock.com`
  - Password: `User@123`

## Core Features Delivered

- JWT auth with participant signup/login + separate admin login
- Participant dashboard (cash, portfolio value, P/L)
- Buy/sell market orders with balance/quantity validation
- Portfolio & transaction history pages
- Leaderboard by net worth
- Admin stock management + market event trigger
- Demand/supply based pricing engine with anti-negative floor
- Socket.IO real-time updates for stocks and leaderboard

## API Summary

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/admin/login`
- `GET /api/participant/dashboard`
- `GET /api/participant/stocks`
- `POST /api/participant/trades`
- `GET /api/participant/portfolio`
- `GET /api/participant/transactions`
- `GET /api/participant/leaderboard`
- `GET /api/admin/users`
- `GET /api/admin/trades`
- `POST /api/admin/stocks`
- `PUT /api/admin/stocks/:id`
- `POST /api/admin/events`

