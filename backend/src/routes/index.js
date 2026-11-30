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

// Mount modular sub-routers
router.use('/admin', adminRoutes);
router.use('/', candidateRoutes);

module.exports = router;
