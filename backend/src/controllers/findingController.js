const { matchedData } = require('express-validator');
const { Finding, SEVERITIES } = require('../models/Finding');

// Note: we don't need try/catch here. In Express 5, if an async function
// throws an error, Express automatically sends it to our central error handler.

// CREATE: saves a new finding and returns it with status 201 ("Created").
// matchedData() gives us ONLY the fields that passed validation, so a user
// can't sneak in extra fields like "_id" or "createdAt".
async function createFinding(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const finding = await Finding.create(data);
  res.status(201).json(finding);
}

// Turns user text into a safe regular expression. Without this, a search like
// "a(b" would crash the query, and ".*" would match everything.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// LIST: returns findings, newest first. Optional filters (already validated):
//   ?severity=High   ?status=Open   ?search=login  (matches title or asset)
async function getFindings(req, res) {
  const { severity, status, search } = matchedData(req, { locations: ['query'] });
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i'); // 'i' = ignore upper/lower case
    filter.$or = [{ title: pattern }, { affectedAsset: pattern }];
  }
  // _id breaks ties: two findings saved in the same millisecond have the same
  // createdAt, and MongoDB ids always grow over time, so newest still comes first.
  const findings = await Finding.find(filter).sort({ createdAt: -1, _id: -1 });
  res.json(findings);
}

// SUMMARY: counts for the dashboard, e.g. { total: 5, open: 3, fixed: 2,
// openBySeverity: { Low: 0, Medium: 1, High: 1, Critical: 1 } }.
// The database does the counting (aggregate) instead of sending every finding.
async function getSummary(req, res) {
  const groups = await Finding.aggregate([
    { $group: { _id: { status: '$status', severity: '$severity' }, count: { $sum: 1 } } },
  ]);

  const openBySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  let open = 0;
  let fixed = 0;
  for (const g of groups) {
    if (g._id.status === 'Open') {
      open += g.count;
      openBySeverity[g._id.severity] += g.count;
    } else {
      fixed += g.count;
    }
  }
  res.json({ total: open + fixed, open, fixed, openBySeverity });
}

// GET ONE: returns a single finding by its id, or 404 if it doesn't exist.
async function getFindingById(req, res) {
  const finding = await Finding.findById(req.params.id);
  if (!finding) return res.status(404).json({ message: 'Finding not found' });
  res.json(finding);
}

// UPDATE: changes only the fields that were sent (e.g. just status: "Fixed").
// We load the finding, copy the new values onto it, then save it,
// which also re-runs the model's rules.
async function updateFinding(req, res) {
  const finding = await Finding.findById(req.params.id);
  if (!finding) return res.status(404).json({ message: 'Finding not found' });

  const updates = matchedData(req, { locations: ['body'] });
  Object.assign(finding, updates);
  await finding.save();
  res.json(finding);
}

// DELETE: removes a finding by id. Returns 404 if it was already gone.
async function deleteFinding(req, res) {
  const finding = await Finding.findByIdAndDelete(req.params.id);
  if (!finding) return res.status(404).json({ message: 'Finding not found' });
  res.json({ message: 'Finding deleted' });
}

module.exports = { createFinding, getFindings, getSummary, getFindingById, updateFinding, deleteFinding };
