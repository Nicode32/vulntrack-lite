// Runs when someone asks for a URL that doesn't exist (e.g. /api/banana).
// Sends a clean 404 instead of Express's default HTML page.
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// The ONE central error handler. Any error thrown anywhere in the app ends up here.
// Express knows it's an error handler because it has 4 inputs (err, req, res, next).
// It turns ugly crashes into simple JSON messages with the right status code.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Mongoose rule broken (e.g. a required field missing) -> 400 Bad Request
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  // A badly formed id slipped through -> 400 Bad Request
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }
  // Request body was not valid JSON (e.g. missing a quote) -> 400 Bad Request
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  // Anything else is our fault -> 500 Internal Server Error.
  // We log the details for ourselves but don't show them to the user.
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
