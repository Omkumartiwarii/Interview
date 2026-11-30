const express = require('express');
const router = express.Router();
const { adminOnly } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');

// All routes here are protected by adminOnly middleware
router.use(adminOnly);

// Auth check
router.post('/login', adminController.login);

// Questions
router.get('/questions', adminController.getQuestions);
router.post('/questions', adminController.createQuestion);
router.delete('/questions/:id', adminController.deleteQuestion);

// Invites
router.get('/invites', adminController.getInvites);
router.post('/invite', adminController.createInvite);

// Submissions
router.get('/submissions', adminController.getSubmissions);
router.delete('/submissions/:id', adminController.deleteSubmission);

module.exports = router;
