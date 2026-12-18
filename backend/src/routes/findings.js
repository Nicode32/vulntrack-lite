const express = require('express');
const c = require('../controllers/findingController');
const { idRule, createRules, updateRules, listRules, checkResult } = require('../middleware/validateFinding');

// A router is a mini "address book": it maps a URL + method to a function.
// Each line reads left to right: URL -> validation rules -> check -> controller.
// All of these paths start with /api/findings (set in app.js).
const router = express.Router();

router.post('/', createRules, checkResult, c.createFinding);       // Create
router.get('/', listRules, checkResult, c.getFindings);             // List (with optional filters)
router.get('/summary', c.getSummary);                              // Counts for the dashboard
router.get('/:id', idRule, checkResult, c.getFindingById);         // Get one
router.put('/:id', updateRules, checkResult, c.updateFinding);     // Update
router.delete('/:id', idRule, checkResult, c.deleteFinding);       // Delete

module.exports = router;
