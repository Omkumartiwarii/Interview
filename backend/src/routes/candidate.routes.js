const express = require('express');
const router = express.Router();
const { activeSession } = require('../middleware/auth');
const candidateController = require('../controllers/candidate.controller');

// Candidate Login
router.post('/login', candidateController.candidateLogin);

// Candidate Questions (Protected by candidate activeSession)
router.get('/questions', activeSession, candidateController.getQuestions);

// Candidate Submit (Protected by candidate activeSession)
router.post('/submit/:id', activeSession, candidateController.submitTest);

module.exports = router;
