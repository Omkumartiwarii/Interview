# ⚡ Interview Assessment Platform

A robust, enterprise-grade assessment platform featuring decoupled **Frontend** and **Backend** architectures, automated candidate evaluation, live telematics (geo-location & IP capture), and one-time password distribution.

---

## 📁 Architecture & Clean Folder Layout

```text
D:\Interview\
├── ⚙️ backend/                        # Standalone Express REST API Service
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # MongoDB connection & reconnect logic
│   │   ├── controllers/
│   │   │   ├── admin.controller.js   # Admin authentication, questions, invites & reviews
│   │   │   └── candidate.controller.js # Candidate login session & test submission
│   │   ├── middleware/
│   │   │   ├── auth.js               # Header security (x-admin-key & x-session)
│   │   │   └── errorHandler.js       # Centralized JSON error formatters
│   │   ├── models/
│   │   │   ├── Question.js           # MCQ, MSQ, True/False, and Written schemas
│   │   │   ├── Invite.js             # One-time hashed passwords and email logs
│   │   │   └── Submission.js         # Candidate responses, telemetry and scoring
│   │   ├── routes/
│   │   │   ├── admin.routes.js       # /api/admin/* endpoints
│   │   │   ├── candidate.routes.js   # /api/login, /api/questions, /api/submit
│   │   │   └── index.js              # Combined API router & health check
│   │   └── services/
│   │       └── mail.service.js       # Nodemailer SMTP dispatcher & password generator
│   ├── .env                          # Backend database & SMTP credentials
│   ├── .env.example
│   ├── package.json
│   └── server.js                     # Core API listener (Port: 3003)
│
├── 🌐 frontend/                       # Decoupled Web Application
│   ├── public/                       # Clean entry HTML templates (Zero duplicate scripts/styles)
│   │   ├── index.html                # Platform portal landing
│   │   ├── admin.html                # Administrator command dashboard
│   │   └── user.html                 # Candidate assessment test portal
│   ├── src/                          # Clean modular frontend source
│   │   ├── css/
│   │   │   └── style.css             # Unified styling, cards, tables & badges
│   │   └── js/
│   │       ├── api.js                # Centralized API service & error parser
│   │       ├── admin.js              # Admin portal controller & UI renderer
│   │       └── user.js               # Candidate assessment logic & section navigator
│   ├── package.json
│   └── server.js                     # Dedicated frontend web server (Port: 3000)
│
├── package.json                      # Unified root workspace runner
├── run-all.js                        # Concurrently launches backend & frontend
└── README.md                         # Documentation
```

---

## 🚀 How to Run the Platform

### Option 1: Run Both Simultaneously (Recommended)
Open a terminal in the root directory:
```bash
cd D:\Interview
npm run dev
```
This starts:
* **Frontend Web App:** [`http://localhost:3000`](http://localhost:3000)
* **Backend REST API:** [`http://localhost:3003`](http://localhost:3003)

---

### Option 2: Run Separately in Individual Terminals

#### 1. Start Backend API:
```bash
cd D:\Interview\backend
npm start
```
*Listens on `http://localhost:3003`*

#### 2. Start Frontend Web App:
```bash
cd D:\Interview\frontend
npm start
```
*Listens on `http://localhost:3000`*

---

## 🔑 Access Portals & Credentials

* **Home Portal:** [`http://localhost:3000`](http://localhost:3000) (or [`http://localhost:3003`](http://localhost:3003))
* **Candidate Test Portal:** [`http://localhost:3000/user.html`](http://localhost:3000/user.html) (or [`http://localhost:3003/user.html`](http://localhost:3003/user.html))
* **Admin Dashboard:** [`http://localhost:3000/admin.html`](http://localhost:3000/admin.html) (or [`http://localhost:3003/admin.html`](http://localhost:3003/admin.html))
  * **Default Password:** `admin123` *(configured in `backend/.env`)*
