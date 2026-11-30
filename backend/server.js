require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectDB = require('./src/config/db');
const apiRoutes = require('./src/routes');
const { errorHandler } = require('./src/middleware/errorHandler');

const app = express();

// 1. CORS Configuration (Allows frontend on any development port)
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key', 'x-session'],
  })
);

// 2. Body Parser
app.use(express.json());

// 3. API Routes
app.use('/api', apiRoutes);

// 4. Static Assets & Frontend Pages Serving
const frontendDir = path.join(__dirname, '..', 'frontend');
const publicDir = path.join(frontendDir, 'public');
const srcDir = path.join(frontendDir, 'src');

if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
}
if (fs.existsSync(srcDir)) {
  app.use('/css', express.static(path.join(srcDir, 'css')));
  app.use('/js', express.static(path.join(srcDir, 'js')));
  app.use('/src', express.static(srcDir));
}

// Friendly direct routes
app.get('/admin', (req, res) => res.sendFile(path.join(publicDir, 'admin.html')));
app.get('/admin.html', (req, res) => res.sendFile(path.join(publicDir, 'admin.html')));
app.get('/user', (req, res) => res.sendFile(path.join(publicDir, 'user.html')));
app.get('/user.html', (req, res) => res.sendFile(path.join(publicDir, 'user.html')));
app.get('/', (req, res) => {
  if (fs.existsSync(path.join(publicDir, 'index.html'))) {
    return res.sendFile(path.join(publicDir, 'index.html'));
  }
  res.json({
    name: 'Interview Assessment Platform API',
    status: 'online',
    version: '2.0.0',
    documentation: '/api/health',
  });
});

// 5. Error Handling
app.use(errorHandler);

// 6. Connect to DB and Start Server
const PORT = process.env.PORT || 3003;

connectDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Backend API & Web Server running on http://localhost:${PORT}`);
    console.log(`   👉 Admin Portal:     http://localhost:${PORT}/admin.html`);
    console.log(`   👉 Candidate Portal: http://localhost:${PORT}/user.html`);
    const mailConfigured = !!(process.env.SMTP_USER && process.env.SMTP_PASS);
    console.log(
      mailConfigured
        ? '📧 Email Service: Active'
        : '⚠️  Email Service: Disabled (Test mode - passwords displayed in admin dashboard)'
    );
  });
});
