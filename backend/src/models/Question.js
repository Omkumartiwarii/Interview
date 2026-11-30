const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    type: {
      type: String,
      enum: ['mcq', 'msq', 'tf', 'written'],
      required: true,
    },
    section: { type: Number, default: 1, min: 1 },
    options: [String],
    correct: [String],
    marks: { type: Number, default: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
