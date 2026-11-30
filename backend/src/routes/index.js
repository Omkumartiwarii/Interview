const express = require('express');
const router = express.Router();
const adminRoutes = require('./admin.routes');
const candidateRoutes = require('./candidate.routes');

// Healthcheck
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Interview Backend API',
  });
});

// Diagnostic SMTP Test
router.get('/test-smtp', async (req, res) => {
  const net = require('net');
  const nodemailer = require('nodemailer');

  function testPort(host, port, timeout = 3000) {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      socket.setTimeout(timeout);
      socket.on('connect', () => {
        socket.destroy();
        resolve({ port, status: 'OPEN' });
      });
      socket.on('timeout', () => {
        socket.destroy();
        resolve({ port, status: 'TIMED_OUT' });
      });
      socket.on('error', (err) => {
        socket.destroy();
        resolve({ port, status: 'ERROR', error: err.message });
      });
      socket.connect(port, host);
    });
  }

  const port465 = await testPort('smtp.gmail.com', 465);
  const port587 = await testPort('smtp.gmail.com', 587);

  res.json({
    host: 'smtp.gmail.com',
    port465,
    port587,
    env_smtp_user: !!process.env.SMTP_USER,
    env_smtp_pass: !!process.env.SMTP_PASS,
  });
});

// Mount modular sub-routers
router.use('/admin', adminRoutes);
router.use('/', candidateRoutes);

module.exports = router;
