require('dotenv').config(); // reads the .env file into process.env
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// Starting point of the backend: first connect to the database,
// then start listening for requests. If the database fails,
// we print the reason and stop, because the app is useless without it.
async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Could not start server:', err.message);
    process.exit(1);
  }
}

start();
