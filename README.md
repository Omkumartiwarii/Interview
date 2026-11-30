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
│   ├── public/                       # Clean entry HTML templates (Zero duplicate scripts/styles)
│   │   ├── index.html                # Platform portal landing
│   │   ├── admin.html                # Administrator command dashboard
│   │   └── user.html                 # Candidate assessment test portal
│   ├── src/                          # Clean modular frontend source
│   │   ├── css/
│   │   │   └── style.css             # Unified styling, cards, tables & badges
│   │   └── js/
│   │       ├── api.js                # Centralized API service, cloud resolver & error parser
│   │       ├── admin.js              # Admin portal controller & UI renderer
│   │       └── user.js               # Candidate assessment logic & section navigator
│   ├── vercel.json                   # Vercel deployment routes & clean URLs
│   ├── package.json
│   └── server.js                     # Dedicated frontend web server (Port: 3000)
│
├── render.yaml                       # Render Cloud Blueprint for 1-click backend deployment
├── vercel.json                       # Root Vercel deployment blueprint
├── package.json                      # Unified root workspace runner
├── run-all.js                        # Concurrently launches backend & frontend
└── README.md                         # Documentation
```

---

## 🚀 Local Development Guide

### Option 1: Run Both Simultaneously (Recommended)
Open a terminal in the root directory:
```bash
cd D:\Interview
npm run dev
```
This starts:
* **Frontend Web App:** [`http://localhost:3000`](http://localhost:3000)
* **Backend REST API:** [`http://localhost:3003`](http://localhost:3003)

### Option 2: Run Separately in Individual Terminals
1. **Backend:**
   ```bash
   cd D:\Interview\backend
   npm start
   ```
2. **Frontend:**
   ```bash
   cd D:\Interview\frontend
   npm start
   ```

---

## 🌐 Cloud Deployment Guide: Render (Backend) & Vercel (Frontend)

### Part 1: Deploy Backend on Render

1. Log in to your [Render Dashboard](https://dashboard.render.com/).
2. Click **New +** $\to$ **Web Service**.
3. Connect your GitHub repository (`Omkumartiwarii/Interview` or `multiworkwala/Interview`).
4. Configure the settings:
   * **Name:** `interview-assessment-backend`
   * **Region:** Any (e.g. `Oregon` or `Singapore`)
   * **Root Directory:** `backend`
   * **Runtime:** `Node`
   * **Build Command:** `npm install`
   * **Start Command:** `node server.js`
   * **Plan:** Free
5. In **Environment Variables**, add the following:
   | Key | Example Value | Description |
   | :--- | :--- | :--- |
   | `MONGO_URI` | `mongodb+srv://...` | Your MongoDB connection string |
   | `ADMIN_PASSWORD` | `admin123` | Password to access the admin panel |
   | `PORT` | `10000` | Port assigned by Render |
   | `SMTP_HOST` | `smtp.gmail.com` | Email SMTP host (optional) |
   | `SMTP_PORT` | `465` | Email SMTP port (optional) |
   | `SMTP_USER` | `your_email@gmail.com` | Email user (optional) |
   | `SMTP_PASS` | `xxxx xxxx xxxx xxxx` | Gmail App Password (optional) |
   | `MAIL_FROM` | `"Interview Team <email@gmail.com>"` | Sender header (optional) |
   | `FRONTEND_URL` | `https://your-app.vercel.app` | Vercel frontend URL |
6. Click **Deploy Web Service**.
7. Once deployed, copy your Render Web Service URL (e.g., `https://interview-assessment-backend.onrender.com`).

---

### Part 2: Deploy Frontend on Vercel

1. Log in to your [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **Add New...** $\to$ **Project**.
3. Import your GitHub repository (`Omkumartiwarii/Interview`).
4. Configure the Project:
   * **Framework Preset:** `Other`
   * **Root Directory:** `frontend` *(or leave as root `/`, both are pre-configured with `vercel.json`)*
   * **Build and Output Settings:** Leave default (No build command needed for static files).
5. Click **Deploy**.
6. Once deployed, open your Vercel URL (e.g., `https://interview-platform.vercel.app`).

---

### Part 3: Connecting Frontend to Backend

The frontend includes a dynamic cloud resolver:
1. In the header of the site, click **⚙️ API URL**.
2. Paste your Render backend URL (e.g. `https://interview-assessment-backend.onrender.com`).
3. Click OK — the setting will be saved in your browser immediately without re-deploying!
4. *(Alternatively, update `DEFAULT_RENDER_API` in `frontend/src/js/api.js` and push to Git)*.
