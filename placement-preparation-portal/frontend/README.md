# Portal frontend

React 19 and Vite frontend for the Placement Preparation Portal.

## Development
```bash
npm install
npm run dev
```

The Vite development server proxies API requests from `/api` to `http://localhost:8080`.

## Checks
```bash
npm run lint
npm run build
```

## Routes

Student routes are protected and include dashboard, courses, drives, roadmap, calendar, videos, and attendance.

Administrator routes are protected and include dashboard, attendance, courses, drives, and videos.