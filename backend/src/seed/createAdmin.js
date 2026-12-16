require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB } = require('../config/db');
const { User } = require('../models/User');
const { validatePassword } = require('../utils/authValidation');

async function createAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env first.');
  }
  validatePassword(ADMIN_PASSWORD);

  await connectDB();

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error('An account with ADMIN_EMAIL already exists.');
  }

  await User.create({
    name: ADMIN_NAME.trim(),
    email,
    username: email.split('@')[0].slice(0, 50),
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: 'admin',
    department: 'Administration',
  });

  console.log(`Administrator account created for ${email}.`);
}

createAdmin()
  .catch((err) => {
    console.error('Could not create administrator:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
