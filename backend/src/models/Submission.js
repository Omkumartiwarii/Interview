const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String },
  firstAccessAt: { type: Date, default: Date.now },
  submittedAt: { type: Date },
  durationSec: { type: Number },
  location: {
    lat: Number,
    lng: Number,
    place: String,
    ip: String,
  },
  answers: [
    {
      questionId: String,
      answer: [String],
      written: String,
    },
  ],
  score: { type: Number },
  totalMarks: { type: Number },
});

module.exports = mongoose.model('Submission', submissionSchema);
