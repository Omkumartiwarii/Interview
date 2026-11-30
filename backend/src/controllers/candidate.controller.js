const Question = require('../models/Question');
const Invite = require('../models/Invite');
const Submission = require('../models/Submission');
const { sha } = require('../services/mail.service');

// Candidate Login
exports.candidateLogin = async (req, res, next) => {
  try {
    const { name, password, location } = req.body;
    if (!name || !name.trim() || !password) {
      return res.status(400).json({ error: 'Please enter your full name and access password.' });
    }

    const hashedInput = sha(String(password).trim());
    const invite = await Invite.findOne({ passwordHash: hashedInput });

    if (!invite) {
      return res.status(401).json({ error: 'Invalid password. Please check the code received on your email.' });
    }

    // Check if password has already been used
    if (invite.submissionId) {
      const existing = await Submission.findById(invite.submissionId);
      if (!existing || existing.submittedAt) {
        return res.status(403).json({ error: 'This access password has already been used and submitted.' });
      }
      // Resume in-progress session
      return res.json({
        id: existing._id,
        name: existing.name,
        startedAt: existing.firstAccessAt,
        resumed: true,
      });
    }

    // Create fresh submission session
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const submission = await Submission.create({
      name: name.trim(),
      email: invite.email,
      location: {
        ...(location || {}),
        ip: clientIp,
      },
    });

    invite.submissionId = String(submission._id);
    invite.usedAt = new Date();
    await invite.save();

    res.json({
      id: submission._id,
      name: submission.name,
      startedAt: submission.firstAccessAt,
      resumed: false,
    });
  } catch (error) {
    next(error);
  }
};

// Candidate Questions (without correct answers)
exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find()
      .sort({ section: 1, createdAt: 1 })
      .select('-correct');
    res.json(questions);
  } catch (error) {
    next(error);
  }
};

// Candidate Test Submission & Auto-evaluation
exports.submitTest = async (req, res, next) => {
  try {
    const sub = req.sub;
    const questions = await Question.find().lean();
    const byId = Object.fromEntries(questions.map((q) => [String(q._id), q]));

    let score = 0;
    let totalMarks = 0;

    const answers = (req.body.answers || []).map((a) => {
      const q = byId[a.questionId];
      if (q && q.type !== 'written') {
        const given = [...(a.answer || [])].sort().join(',');
        const correct = [...(q.correct || [])].sort().join(',');
        if (given && given === correct) {
          score += q.marks || 1;
        }
      }
      return {
        questionId: a.questionId,
        answer: a.answer || [],
        written: a.written || '',
      };
    });

    questions.forEach((q) => {
      if (q.type !== 'written') {
        totalMarks += q.marks || 1;
      }
    });

    sub.answers = answers;
    sub.submittedAt = new Date();
    sub.durationSec = Math.round((sub.submittedAt - sub.firstAccessAt) / 1000);
    sub.score = score;
    sub.totalMarks = totalMarks;

    await sub.save();

    res.json({
      ok: true,
      message: 'Test answers recorded successfully',
      score,
      totalMarks,
      durationSec: sub.durationSec,
    });
  } catch (error) {
    next(error);
  }
};
