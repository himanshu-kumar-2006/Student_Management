# Student Database Management Server (MongoDB)

A minimal Student Database Management Server built with **Node.js**, **Express**, and **MongoDB (Mongoose)** featuring a **transparent glassmorphic UI** (with dark & light translucent modes).

## Features

- **MongoDB Persistence** via Mongoose (`Student` schema with validation & unique indexes on `studentId` and `email`)
  - Departments presets: `BCA` (`1-3` yrs), `BBA` (`1-3` yrs), `B.TECH` (`1-4` yrs), `MBA` (`1-2` yrs), `MCA` (`1-2` yrs)
  - CGP: `0.00` to `10.00`
  - Status: `Active`, `Suspended`, `Graduated`, `Left`
- **REST API** (`GET`, `POST`, `PUT`, `DELETE` + search, department/year/status filtering, sorting, pagination, and stats)
- **Minimal Transparent UI** served directly from `public/` using frosted `backdrop-filter` glass layers and a Dark/Light transparent theme toggle
- **Live DB Status Indicator** via `/api/health`

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` (already created from `.env.example`):
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/student_db
   ```
3. Ensure MongoDB is running locally on `127.0.0.1:27017` (or update `MONGODB_URI` for MongoDB Atlas).
4. Start the server:
   ```bash
   npm start
   ```
   Then open `http://localhost:3000`.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & MongoDB connection health |
| `GET` | `/api/students` | List students (`search`, `department`, `year`, `status`, `sort`, `page`, `limit`) |
| `GET` | `/api/students/:id` | Get a student by `_id` or `studentId` |
| `POST` | `/api/students` | Create a new student |
| `PUT` | `/api/students/:id` | Update a student |
| `DELETE` | `/api/students/:id` | Delete a student |
