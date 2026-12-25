# Placement Preparation Portal

A full-stack placement preparation application with a React/Vite frontend and Spring Boot backend.

## Project structure

- `frontend/` — student and administrator web application
- `src/main/java/` — Spring Boot REST API, authentication, and services
- `src/main/resources/` — application configuration

## Features retained

### Student
- Dashboard with links to active portal modules
- Courses
- Placement drives
- Placement roadmap
- Calendar
- Video lessons
- Attendance history and CSV export

### Administrator
- Dashboard
- Attendance recording
- Course management
- Placement drive management
- Video lesson management

Nonfunctional placeholder modules and demo dashboard widgets have been removed from the student navigation and dashboard. Existing backend APIs and database models are retained.

## Run locally

### Backend
1. Install JDK 25 and Maven.
2. Configure MySQL and MongoDB connection settings using environment variables or `src/main/resources/application.properties`.
3. Run `mvn spring-boot:run` from this folder.

The API listens on port 8080 by default.

### Frontend
1. Install Node.js and npm.
2. Run `npm install` inside `frontend/`.
3. Run `npm run dev` inside `frontend/`.

Vite listens on port 5173 and proxies `/api` requests to `http://localhost:8080`.

## Configuration

Important environment variables include:

- `PORT`
- `MYSQL_URL`, `MYSQL_USERNAME`, `MYSQL_PASSWORD`
- `MONGO_URI`
- `JWT_SECRET`, `JWT_EXPIRATION`
- `FRONTEND_URLS`

Use a strong, unique `JWT_SECRET` outside local development. Never commit production credentials.

## Build checks

Run `npm run build` inside `frontend/` and `mvn test` from this project folder after configuring the required database services.