# CIMAGE Student Records

A lightweight student directory for adding, viewing, and removing student records. The interface is built with React and Vite, and an Express server provides the API and serves the production build. Student records are stored in a local JSON file.

## Features

- View the current student directory and total record count.
- Add students with a name, student ID, email address, and course.
- Remove a student from the directory.
- Validate required fields and email addresses.
- Prevent duplicate student IDs (case-insensitive).
- Persist records across server restarts using `data/students.json`.
- Responsive layout for desktop and mobile screens.

## Requirements

- Node.js 18 or later
- npm

## Run locally

From the project directory, install dependencies and build the frontend:

```bash
npm install
npm run build
```

Start the application:

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The server creates `data/students.json` with an empty list if the file does not exist.

To use a different server port, set the `PORT` environment variable before starting the server. For example, in PowerShell:

```powershell
$env:PORT=4000
npm start
```

Then open `http://localhost:4000`.

## Available scripts

| Command          | Description                                                         |
| ---------------- | ------------------------------------------------------------------- |
| `npm run build`  | Build the frontend into `dist/`.                                    |
| `npm start`      | Start the Express server. Build the frontend first to serve the UI. |
| `npm run server` | Start the Express server (same entry point as `npm start`).         |
| `npm run client` | Start the Vite frontend development server.                         |
| `npm run dev`    | Start the Express server and Vite development server concurrently.  |

## API

The Express server exposes the following endpoints:

| Method   | Endpoint                   | Description                                                                    |
| -------- | -------------------------- | ------------------------------------------------------------------------------ |
| `GET`    | `/api/students`            | Return all student records as a JSON array.                                    |
| `POST`   | `/api/students`            | Validate and add a student. Returns the created record with status `201`.      |
| `DELETE` | `/api/students/:studentId` | Remove the student with the matching ID. Returns status `204` when successful. |

Example request to add a student:

```bash
curl -X POST http://localhost:3000/api/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex Morgan","studentId":"STU-1001","email":"alex@example.com","course":"BCA"}'
```

The `name`, `studentId`, `email`, and `course` fields are all required. The server returns a JSON error message for invalid input, a duplicate ID, or a record that cannot be found.

## Data and privacy

Records are stored on the server in `data/students.json`; this file is excluded from Git so local student data is not included in repository commits. A fresh checkout will create an empty data file when the API is first used. Back up this file if you need to preserve records, and avoid committing real student information.

## Project structure

```text
.
├── Assets/          # Application logo
├── data/            # Local student data (created as needed; ignored by Git)
├── src/             # React application and styles
├── app.js           # Express API and static-file serving
├── server.js        # Server entry point
├── index.html       # Vite HTML entry point
└── package.json     # Dependencies and npm scripts
```
