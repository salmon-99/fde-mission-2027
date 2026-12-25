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

`JWT_SECRET` must be a base64-encoded value containing at least 32 bytes. The default key is for local development only. Set a unique secret in deployments and keep it out of source control.

For production, activate the `prod` Spring profile and provide all required database, JWT, and frontend-origin environment variables.

## Build and test

Run `npm run lint` and `npm run build` inside `frontend/`.

Run `mvn test` from the project root after configuring the databases.

The source upload has not yet been validated with a complete frontend or backend build in this environment.