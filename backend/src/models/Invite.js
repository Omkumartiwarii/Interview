const mongoose = require('mongoose');

const inviteSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, index: true },
    emailSent: { type: Boolean, default: false },
    submissionId: { type: String },
    usedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Invite', inviteSchema);
