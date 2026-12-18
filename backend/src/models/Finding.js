const mongoose = require('mongoose');

// The allowed values, kept in one place so the model and the
// validation rules always agree with each other.
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Fixed'];

// A "schema" is the shape of one Finding in the database:
// which fields it has, their types, and basic rules.
// This is the database's own safety net (a second check after express-validator).
const findingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    severity: { type: String, required: true, enum: SEVERITIES },
    status: { type: String, enum: STATUSES, default: 'Open' },
    affectedAsset: { type: String, required: true, trim: true, maxlength: 120 },
  },
  // timestamps: true makes Mongoose add "createdAt" and "updatedAt" automatically
  { timestamps: true }
);

// A "model" is the tool we use to read/write Findings in the "findings" collection.
const Finding = mongoose.model('Finding', findingSchema);

module.exports = { Finding, SEVERITIES, STATUSES };
