const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is missing. Copy .env.example to .env and set it.');
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error('\nCould not connect to MongoDB.');
    console.error('  -> Is MongoDB running? (see "Start MongoDB" in the README)');
    console.error('  -> Is MONGO_URI in .env correct?');
    console.error(`  Details: ${err.message}\n`);
    throw err;
  }
}

module.exports = connectDB;
