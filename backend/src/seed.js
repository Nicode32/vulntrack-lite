require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { Finding } = require('./models/Finding');

// Fills the database with a few example findings so the app has something
// to show on first run.   Usage:  npm run seed
// It refuses to run if findings already exist, so it never wipes real data
// by accident. Use "npm run seed -- --reset" to delete everything first.
const samples = [
  { title: 'SQL injection in login form', severity: 'Critical', affectedAsset: 'auth-service',
    description: 'The username field is concatenated into a SQL query. Payload \' OR 1=1 -- logs in as the first user.\nFix: use parameterised queries.' },
  { title: 'S3 bucket allows public listing', severity: 'High', affectedAsset: 'storage/invoices-bucket',
    description: 'Anyone can list and download customer invoices without signing in.' },
  { title: 'Outdated OpenSSL on gateway', severity: 'High', affectedAsset: 'edge-gateway-01',
    description: 'OpenSSL version has known CVEs. Upgrade to the latest patch release.' },
  { title: 'Missing rate limit on password reset', severity: 'Medium', affectedAsset: 'auth-service',
    description: 'Reset emails can be requested thousands of times per minute.' },
  { title: 'Verbose error pages show stack traces', severity: 'Low', affectedAsset: 'web-frontend',
    status: 'Fixed', description: 'Production errors revealed file paths and library versions.' },
  { title: 'Session cookie missing Secure flag', severity: 'Medium', affectedAsset: 'web-frontend',
    status: 'Fixed', description: '' },
];

async function seed() {
  await connectDB(process.env.MONGODB_URI);
  if (process.argv.includes('--reset')) {
    const { deletedCount } = await Finding.deleteMany({});
    console.log(`Deleted ${deletedCount} existing findings`);
  } else if (await Finding.countDocuments()) {
    console.log('Findings already exist, nothing added. Use "npm run seed -- --reset" to start over.');
    return;
  }
  // one at a time, oldest first, so "newest first" ordering looks natural
  for (const s of [...samples].reverse()) await Finding.create(s);
  console.log(`Added ${samples.length} example findings`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
