# CodeAlpha Full Stack Development Internship

Welcome to my **CodeAlpha Full Stack Development Internship** repository. This repository brings together the full-stack web applications I built during the internship, showcasing end-to-end frontend interfaces, RESTful backend APIs, JWT authentication, and persistent SQLite databases.

---

## Projects Overview

| # | Project | Description | Documentation |
|---|---|---|---|
| 1 | **[NexaMart – E-commerce Application](./ecommerce-store/)** | Full-stack Indian e-commerce marketplace with catalog browsing, user-isolated cart, checkout, and 5-stage order tracking. | [NexaMart README](./ecommerce-store/README.md) |
| 2 | **[TaskFlow – Project Management Tool](./project-management-tool/)** | Full-stack project and task management platform with JWT authentication, Kanban board, and role-based project collaboration. | [TaskFlow README](./project-management-tool/README.md) |

---

## Project 1: NexaMart – E-commerce Application

**Folder:** [`./ecommerce-store/`](./ecommerce-store/)

NexaMart is an Indian e-commerce marketplace built with React, Express, and SQLite.

### Key Features
- **Indian Localisation**: Prices formatted in Indian Rupees (`₹`, `en-IN` numbering), Indian PIN code and phone number validation, and simulated UPI, Credit/Debit/RuPay, and Cash on Delivery (COD) checkout flows.
- **32-Product Catalog & Today's Deals**: Browse products across Electronics, Fashion, Home & Kitchen, and Books with search, category filtering, sorting, and live discount deals.
- **User-Isolated Shopping Cart**: Empty default carts with `localStorage` isolation per user ID, quantity updates, coupon code support (`FESTIVE20` / `NEXA20`), and 18% GST calculation.
- **Server-Side Order Processing & 5-Stage Tracking**: Server-calculated totals, transactional SQLite stock updates, user-scoped order history, and a 5-stage visual delivery tracking timeline.
- **Authentication**: User registration, login, and profile endpoints secured with `bcryptjs` password hashing and Bearer JWT tokens.

---

## Project 2: TaskFlow – Project Management Tool

**Folder:** [`./project-management-tool/`](./project-management-tool/)

TaskFlow is a modern project and task management workspace built with React, Express, and SQLite.

### Key Features
- **JWT Authentication & Session Persistence**: Secure account registration, login, and session restoration (`GET /api/auth/me`) backed by `bcryptjs` and signed JWTs.
- **Interactive Dashboard**: Responsive dark navy sidebar layout, live search across tasks and projects, KPI summary cards (`Total Projects`, `Total Tasks`, `In Progress`, `Completed`), and recent project progress tracking.
- **Kanban Board & Task Management**: Create tasks via modal (`title`, `description`, `priority`, `dueDate`, `status`, `project`), filter tasks by status, and drag-and-drop or update statuses across `To Do`, `In Progress`, and `Completed` columns with SQLite persistence.
- **Project Details & Role-Based Collaboration**: View project details, edit project metadata (`owner`/`admin`), delete projects with cascading cleanup (`owner` only), and add or remove registered collaborators by email with role-based access control (`owner`, `admin`, `member`).

---

## Technologies Used

- **Frontend**: React 19, Vite, CSS3, `lucide-react`
- **Backend**: Node.js, Express.js
- **Database**: SQLite via `better-sqlite3` (with foreign key enforcement and WAL mode)
- **Authentication & Security**: JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Tooling**: `oxlint`, npm

---

## Repository Folder Structure

```text
codeAlpha_tasks/
├── README.md                      # Root portfolio overview (this file)
├── .gitignore                     # Repository-wide Git ignore rules
├── ecommerce-store/               # Project 1: NexaMart E-commerce Application
│   ├── backend/                   # Express API & SQLite database setup
│   ├── src/                       # React frontend components & services
│   ├── package.json
│   └── README.md                  # NexaMart setup & API guide
└── project-management-tool/       # Project 2: TaskFlow Project Management Tool
    ├── backend/                   # Express API & SQLite database setup
    ├── src/                       # React dashboard, auth & Kanban UI
    ├── package.json
    └── README.md                  # TaskFlow setup & API guide
```

---

## Getting Started

Each project is self-contained with its own frontend and backend dependencies, environment template, and database configuration.

For detailed prerequisites, environment variable setup, installation steps, API references, and instructions to run both servers, please refer to each project's individual `README.md`:

- **[NexaMart Setup & Run Guide](./ecommerce-store/README.md)**
- **[TaskFlow Setup & Run Guide](./project-management-tool/README.md)**

---

## Conclusion

These two projects demonstrate building complete full-stack applications from UI design and responsive state management in React to relational data modeling, authentication, authorization, and REST API design with Express and SQLite.
