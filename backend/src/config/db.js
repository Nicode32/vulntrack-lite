const mongoose = require('mongoose');

// Connects to MongoDB using the link stored in the .env file.
// We do this once when the server starts, and Mongoose reuses
// that connection for every request after that.
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Did you create the .env file?');
  }
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
}

module.exports = connectDB;
