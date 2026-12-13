# TaskFlow – Project Management Tool

TaskFlow is a full-stack SaaS-style project management application built with **React**, **Express**, and **SQLite**. It provides JWT-authenticated user workspaces, project management with role-based collaboration, task tracking, and an interactive Kanban board backed by persistent SQLite storage.

---

## Key Features

- **JWT Authentication & Session Persistence**: Registration, login, and profile restoration (`GET /api/auth/me`) using `bcryptjs` password hashing and signed JSON Web Tokens.
- **Responsive Dashboard**: Dark navy sidebar navigation (`Overview`, `My Tasks`, `Projects`, `Team`, `Settings`), live search across tasks and projects, notification popover, and KPI summary cards (`Total Projects`, `Total Tasks`, `In Progress`, `Completed`).
- **Project Management**:
  - Create projects and view live completion progress computed from project tasks.
  - Open **Project Details** to inspect project tasks, progress, and team members.
  - Edit project name/description (`owner` / `admin`) and delete projects (`owner` only, cascading tasks and memberships).
- **Role-Based Project Collaboration**:
  - Add registered collaborators by email (`member` or `admin`) and remove non-owner members (`owner` / `admin` only).
  - Strict project-level authorization checks prevent unauthorized users from viewing or modifying other users' projects.
- **Task Tracking & Kanban Board**:
  - Create tasks via modal (`title`, `description`, `priority`, `dueDate`, `status`, `project`).
  - Filter tasks by status (`All`, `To Do`, `In Progress`, `Completed`) in **My Tasks**.
  - Drag-and-drop cards or switch task statuses across three Kanban columns (`To Do`, `In Progress`, `Completed`) with immediate SQLite persistence.

---

## Technologies Used

### Frontend
- **React 19** & **Vite 8**
- **CSS3** (component-scoped stylesheets and CSS custom properties)
- **lucide-react** (icons)
- **oxlint** (linting)

### Backend
- **Node.js** & **Express 5** (CommonJS)
- **better-sqlite3** (SQLite database with foreign keys and WAL mode)
- **jsonwebtoken** & **bcryptjs** (authentication and password hashing)
- **cors** & **dotenv**

---

## Project Folder Structure

```text
project-management-tool/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── favicon.svg
├── src/
│   ├── main.jsx
│   ├── index.css
│   ├── App.jsx
│   ├── App.css
│   ├── components/
│   │   ├── AuthPages.jsx / AuthPages.css
│   │   ├── CreateTaskModal.jsx / CreateTaskModal.css
│   │   ├── Header.jsx / Header.css
│   │   ├── KanbanBoard.jsx / KanbanBoard.css
│   │   ├── MyTasks.jsx / MyTasks.css
│   │   ├── ProjectDetails.jsx / ProjectDetails.css
│   │   ├── RecentProjects.jsx / RecentProjects.css
│   │   ├── SecondaryViews.jsx / SecondaryViews.css
│   │   ├── Sidebar.jsx / Sidebar.css
│   │   └── SummaryCards.jsx / SummaryCards.css
│   └── utils/
│       ├── auth.js
│       ├── formatters.js
│       └── tasksApi.js
└── backend/
    ├── .env.example
    ├── package.json
    └── src/
        ├── server.js
        ├── config/
        │   └── db.js
        ├── middleware/
        │   └── auth.js
        └── routes/
            ├── authRoutes.js
            ├── projectRoutes.js
            └── taskRoutes.js
```

---

## Prerequisites

- **Node.js** `v18+` (recommended `v20+` or `v22+` for `node --watch-path`)
- **npm** `v9+`

---

## Installation & Setup

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd project-management-tool
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
cd ..
```

### 4. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and set a strong, private `JWT_SECRET`:

```bash
cp backend/.env.example backend/.env
```

`backend/.env.example`:

```env
PORT=5001
JWT_SECRET=your_jwt_secret_here
```

> **Security Note:** Never commit `backend/.env` or SQLite database files (`backend/data/*.db`) to version control. The SQLite database file (`backend/data/taskflow.db`) is created and initialized automatically on server startup.

---

## Running Both Servers

Open two terminals in the project root:

### Terminal 1 — Backend API (`http://localhost:5001`)

```bash
npm run dev --prefix backend
```

For production start without file watching:

```bash
npm start --prefix backend
```

### Terminal 2 — Frontend App (`http://localhost:5173`)

```bash
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser and register a new account via **Create Account**.

---

## API Overview

All `/api/projects` and `/api/tasks` routes require an `Authorization: Bearer <token>` header.

### Health Check
- `GET /api/health` — Returns `{ "success": true, "message": "TaskFlow API is running" }`.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password` >= 8 chars); returns `{ user: { id, name }, token }`.
- `POST /api/auth/login` — Authenticate user (`email`, `password`); returns `{ user: { id, name }, token }`.
- `GET /api/auth/me` — *(Protected)* Returns the authenticated user's profile (`id`, `name`, `email`, `created_at`).

### Projects (`/api/projects`)
- `GET /api/projects` — List projects owned by or shared with the authenticated user.
- `POST /api/projects` — Create a new project (`name`, optional `description`); creator becomes `owner`.
- `GET /api/projects/:id` — Get project details, computed progress, tasks, and members (authorized users only).
- `PATCH /api/projects/:id` — Update project `name` or `description` (`owner` or `admin` only).
- `DELETE /api/projects/:id` — Delete a project and cascade its tasks/memberships (`owner` only).
- `POST /api/projects/:id/members` — Add a registered user by `email` with role `member` or `admin` (`owner` or `admin` only).
- `DELETE /api/projects/:id/members/:userId` — Remove a non-owner member from the project (`owner` or `admin` only).

### Tasks (`/api/tasks`)
- `GET /api/tasks` — List tasks belonging to the authenticated user's accessible projects.
- `POST /api/tasks` — Create a task (`title`, `description`, `priority`, `dueDate`, `status`, optional `projectId`). If no `projectId` is supplied and the user has no projects yet, a default `"My Workspace"` project is created automatically.
- `PATCH /api/tasks/:id` — Update task fields (`title`, `description`, `status`, `priority`, `dueDate`, `projectId`).
- `DELETE /api/tasks/:id` — Delete a task.

---

## Authentication & Role-Based Access Control

- **JWT Middleware** (`backend/src/middleware/auth.js`): Extracts and verifies Bearer tokens against `process.env.JWT_SECRET` and attaches `{ id }` to `req.user`. Missing, invalid, or expired tokens return HTTP `401`.
- **Project Roles**:
  - **`owner`**: Full access — view project & tasks, create/update/delete tasks, edit project details, add/remove members, and delete the project.
  - **`admin`**: View project & tasks, create/update/delete tasks, edit project details, and add/remove non-owner members. Cannot delete the project or remove the owner.
  - **`member`**: View project details, tasks, and members, and manage tasks within the project. Cannot edit/delete the project or manage members.
- **Data Isolation**: Users outside a project receive `403 Forbidden` when attempting to read, edit, delete, or modify members/tasks on unauthorized projects.

---

## Frontend Scripts

- `npm run dev` — Start Vite development server
- `npm run lint` — Run `oxlint` across frontend source files
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
