const Question = require('../models/Question');
const Invite = require('../models/Invite');
const Submission = require('../models/Submission');
const { sha, makePassword, isMailReady, sendPasswordMail } = require('../services/mail.service');

// Admin Login Check
exports.login = (req, res) => {
  res.json({ ok: true, message: 'Admin authentication successful' });
};

// Questions
exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find().sort({ section: 1, createdAt: 1 });
    res.json(questions);
  } catch (error) {
    next(error);
  }
};

exports.createQuestion = async (req, res, next) => {
  try {
    const question = await Question.create(req.body);
    res.status(201).json(question);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deleteQuestion = async (req, res, next) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ ok: true, message: 'Question deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Invites
exports.createInvite = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const password = makePassword();
    // Invalidate prior unused invites for this email
    await Invite.deleteMany({ email, submissionId: { $exists: false } });

    const invite = await Invite.create({
      email,
      passwordHash: sha(password),
      emailSent: false,
    });

    if (!isMailReady()) {
      console.log(`[TEST MODE] Generated password for ${email}: ${password}`);
      return res.json({
        ok: true,
        emailSent: false,
        password,
        note: 'Email settings (SMTP) not set in .env. Share this password with the candidate manually.',
      });
    }

    try {
      await sendPasswordMail(email, password);
      invite.emailSent = true;
      await invite.save();
      res.json({ ok: true, emailSent: true, password });
    } catch (mailErr) {
      console.warn('Mail delivery warning:', mailErr.message);
      res.json({
        ok: true,
        emailSent: false,
        password,
        note: `Email connection timed out (${mailErr.message}). Render Free Tier firewall blocks outgoing SMTP ports (465/587). The access key has been successfully created and saved in the database! Copy and share this password directly with the candidate.`,
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.getInvites = async (req, res, next) => {
  try {
    const list = await Invite.find().sort('-createdAt').select('-passwordHash').lean();
    res.json(
      list.map((i) => ({
        ...i,
        status: i.usedAt ? 'Used' : i.emailSent ? 'Sent' : 'Not emailed',
      }))
    );
  } catch (error) {
    next(error);
  }
};

// Submissions
exports.getSubmissions = async (req, res, next) => {
  try {
    const subs = await Submission.find().sort('-firstAccessAt').lean();
    const qs = await Question.find().lean();
    const byId = Object.fromEntries(qs.map((q) => [String(q._id), q]));

    subs.forEach((s) => {
      s.answers.forEach((a) => {
        a.question = byId[a.questionId];
      });
    });

    res.json(subs);
  } catch (error) {
    next(error);
  }
};

exports.deleteSubmission = async (req, res, next) => {
  try {
    await Submission.findByIdAndDelete(req.params.id);
    res.json({ ok: true, message: 'Submission deleted successfully' });
  } catch (error) {
    next(error);
  }
};
