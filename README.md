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
│   │   │   ├── admin.controller.js   # Admin authentication, question bank, invites & reviews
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
│   ├── public/
│   │   ├── index.html                # Platform portal landing
│   │   ├── admin.html                # Administrator command dashboard
│   │   └── user.html                 # Candidate assessment test portal
│   ├── src/
│   │   ├── css/
│   │   │   └── style.css             # Unified styling, cards, tables & badges
│   │   └── js/
│   │       ├── config.js             # Centralized API endpoint discovery
│   │       ├── admin.js              # Admin UI logic with transparent error handling
│   │       └── user.js               # Candidate UI logic, timer & section navigator
│   ├── package.json
│   └── server.js                     # Lightweight static server (Port: 3000)
│
├── package.json                      # Unified root management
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
* **Backend REST API:** `http://localhost:3003`
* **Frontend Web App:** `http://localhost:3000`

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

* **Home Portal:** [`http://localhost:3000`](http://localhost:3000)
* **Candidate Test Portal:** [`http://localhost:3000/user.html`](http://localhost:3000/user.html)
* **Admin Dashboard:** [`http://localhost:3000/admin.html`](http://localhost:3000/admin.html)
  * **Default Password:** `admin123` *(configured in `backend/.env`)*

---

## 🛡️ Key Improvements Made

1. **Clean Separation of Concerns**: Decoupled frontend static client and backend Express API into independent modules.
2. **Eliminated "Request failed" Ambiguity**: The `api()` client now intercepts network issues, non-JSON HTML error responses (404/500), and CORS failures, returning actionable error messages instead of generic `"Request failed"`.
3. **CORS Support**: Backend now accepts cross-origin requests from frontend port 3000, 5500, or any development port.
4. **Resilient Error Middleware**: Backend exceptions now consistently return standard JSON envelopes (`{ error: "..." }`) rather than leaking raw Express HTML.
5. **Centralized Configuration**: `config.js` in the frontend dynamically detects the API endpoint without hardcoded strings.
