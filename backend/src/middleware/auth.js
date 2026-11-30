const mongoose = require('mongoose');
const Submission = require('../models/Submission');

function adminOnly(req, res, next) {
  const adminKey = req.headers['x-admin-key'];
  if (!adminKey || adminKey !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Wrong admin password' });
  }
  next();
}

async function activeSession(req, res, next) {
  try {
    const id = req.headers['x-session'] || req.params.id;
    if (!id || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ error: 'Invalid or missing session token. Please login first.' });
    }

    const sub = await Submission.findById(id);
    if (!sub) {
      return res.status(401).json({ error: 'Session not found. Please login again.' });
    }

    if (sub.submittedAt) {
      return res.status(403).json({ error: 'Test has already been submitted.' });
    }

    req.sub = sub;
    next();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

module.exports = {
  adminOnly,
  activeSession,
};
