require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const User = require('./models/User');
const products = require('./data');

const RESET = process.argv.includes('--reset');

async function seedProducts() {
  if (RESET) {
    const { deletedCount } = await Product.deleteMany({});
    console.log(`Reset: removed ${deletedCount} existing products.`);
  }

  const existing = new Set((await Product.find({}, 'name')).map((p) => p.name));
  const fresh = products.filter((p) => !existing.has(p.name));
  if (fresh.length) await Product.create(fresh); 

  console.log(`Products: ${fresh.length} inserted, ${products.length - fresh.length} already present, ${await Product.countDocuments()} total.`);
}

async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn('Admin: skipped — set ADMIN_EMAIL, ADMIN_PASSWORD (and ADMIN_NAME) in .env to create the first admin.');
    return;
  }
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`Admin: existing user ${email} was promoted to admin.`);
    } else {
      console.log(`Admin: ${email} already exists.`);
    }
    return;
  }
  await User.create({ fullName: ADMIN_NAME || 'Store Admin', email, phone: process.env.ADMIN_PHONE || '+20 100 000 0000', password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`Admin: created ${email}.`);
}

(async () => {
  try {
    await connectDB();
    await seedProducts();
    await seedAdmin();
    console.log('Seeding finished.');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
