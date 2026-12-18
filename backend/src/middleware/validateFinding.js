const { body, param, query, validationResult } = require('express-validator');
const { SEVERITIES, STATUSES } = require('../models/Finding');

// Checks that the :id in the URL looks like a real MongoDB id.
// Without this, a bad id like "abc" would crash deeper inside Mongoose.
const idRule = [param('id').isMongoId().withMessage('Invalid finding id')];

// Rules for CREATING a finding: title, severity and affectedAsset are required.
const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 120 }).withMessage('Title must be 120 characters or less'),
  body('description').optional().trim()
    .isLength({ max: 2000 }).withMessage('Description must be 2000 characters or less'),
  body('severity').isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
  body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('affectedAsset').trim().notEmpty().withMessage('Affected asset is required')
    .isLength({ max: 120 }).withMessage('Affected asset must be 120 characters or less'),
];

// Rules for UPDATING: every field is optional (you may change just one),
// but if a field IS sent, it must still be valid.
const updateRules = [
  ...idRule,
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: 120 }).withMessage('Title must be 120 characters or less'),
  body('description').optional().trim()
    .isLength({ max: 2000 }).withMessage('Description must be 2000 characters or less'),
  body('severity').optional().isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
  body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('affectedAsset').optional().trim().notEmpty().withMessage('Affected asset cannot be empty')
    .isLength({ max: 120 }).withMessage('Affected asset must be 120 characters or less'),
];

// Rules for LISTING: optional filters in the URL, e.g.
// /api/findings?severity=High&status=Open&search=login
const listRules = [
  query('severity').optional().isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
  query('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  query('search').optional().isString().trim()
    .isLength({ max: 100 }).withMessage('Search must be 100 characters or less'),
];

// Runs AFTER the rules above. If any rule failed, it stops the request
// here and sends back a 400 (Bad Request) with a list of what was wrong.
// If everything passed, it calls next() so the controller can run.
function checkResult(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = { idRule, createRules, updateRules, listRules, checkResult };
