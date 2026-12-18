const express = require('express');
const findingRoutes = require('./routes/findings');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Builds the Express app: turns on JSON reading, plugs in the routes,
// and adds the error handlers at the very end.
// We keep this separate from server.js so the tests can use the app
// without starting a real server or connecting to the real database.
const app = express();

app.use(express.json()); // lets us read JSON sent by the frontend (req.body)

// A tiny "are you alive?" check. Open http://localhost:5000/api/health in a browser.
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/findings', findingRoutes);

// These two MUST come last, after all routes.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
