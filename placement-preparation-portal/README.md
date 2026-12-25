# Placement Preparation Portal

Full-stack placement preparation application built with React/Vite and Spring Boot.

## Project structure

- `frontend/` — student and administrator web application
- `src/main/java/` — Spring Boot REST API, authentication, and business services
- `src/main/resources/` — application configuration

## Student modules

- Dashboard with links to available modules
- Courses
- Placement drives
- Placement roadmap
- Calendar
- Video lessons
- Attendance history and CSV export

## Administrator modules

- Dashboard
- Attendance recording
- Course management
- Placement drive management
- Video lesson management

Disconnected placeholder modules and fabricated dashboard counters have been removed. Student and admin navigation now exposes only the retained modules.

## Run locally

### Backend

Requirements: JDK 25, Maven, MySQL, and MongoDB.

1. Configure environment variables (see below).
2. Run `mvn spring-boot:run` from the project root.

The API listens on port 8080 by default.

### Frontend

Requirements: Node.js and npm.

1. Run `npm install` inside `frontend/`.
2. Run `npm run dev` inside `frontend/`.

Vite listens on port 5173 and proxies `/api` requests to `http://localhost:8080`.

## Backend configuration

The default local configuration connects to MySQL and MongoDB on localhost. Set these environment variables when using different services:

- `PORT`
- `MYSQL_URL`, `MYSQL_USERNAME`, `MYSQL_PASSWORD`
- `MONGO_URI`
- `JWT_SECRET`, `JWT_EXPIRATION`
- `FRONTEND_URLS`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional initial admin account)
- `SEED_SAMPLE_DRIVES` (optional test-only sample placement records; defaults to `false`)

`JWT_SECRET` must be base64-encoded and contain at least 32 bytes. The default key is for local development only. Set a unique secret in deployments and keep it out of source control.

To create an administrator on a fresh database, provide both `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The password must contain at least 12 characters. If either value is omitted, no administrator is created. An existing account with that email is not overwritten. Sample Infosys/TCS/Wipro drive records are also disabled by default; only set `SEED_SAMPLE_DRIVES=true` in a local test environment to create them.

For production, activate the `prod` Spring profile and provide all required database, JWT, frontend-origin, and optional admin-bootstrap environment variables.

## Build and test

Run `npm run lint` and `npm run build` inside `frontend/`.

Run `mvn test` from the project root after configuring the databases.

The uploaded branch has not yet been validated with a complete frontend or backend build in this environment.