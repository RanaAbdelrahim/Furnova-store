const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { issueToken, clearToken } = require('../middleware/authMiddleware');

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password, confirmPassword } = req.body || {};
  const errors = {};
  for (const [name, value] of Object.entries({ fullName, email, phone, password })) {
    if (value === undefined || value === null || value === '') errors[name] = `${name === 'fullName' ? 'Full name' : name[0].toUpperCase() + name.slice(1)} is required`;
    else if (typeof value !== 'string') errors[name] = `${name} must be text`;
  }
  if (!errors.password && confirmPassword !== undefined && confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);

  const taken = await User.exists({ email: email.trim().toLowerCase() });
  if (taken) throw new ApiError(400, 'An account with this email already exists.', { email: 'An account with this email already exists.' });

  const user = await User.create({ fullName, email, phone, password });

  issueToken(res, user);
  res.status(201).json({ message: 'Account created successfully.', user });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const errors = {};
  if (typeof email !== 'string' || !email.trim()) errors.email = 'Email is required';
  if (typeof password !== 'string' || !password) errors.password = 'Password is required';
  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  const ok = user ? await user.comparePassword(password) : (await bcrypt.compare(password, DUMMY_HASH), false);
  if (!ok) throw new ApiError(401, 'Invalid email or password.');

  issueToken(res, user);
  res.json({ message: 'Logged in successfully.', user }); 
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  clearToken(res);
  res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/me 
exports.updateMe = asyncHandler(async (req, res) => {
  const { fullName, phone } = req.body || {};
  if (fullName !== undefined) {
    if (typeof fullName !== 'string') throw new ApiError(400, 'Full name must be text', { fullName: 'Full name must be text' });
    req.user.fullName = fullName;
  }
  if (phone !== undefined) {
    if (typeof phone !== 'string') throw new ApiError(400, 'Phone must be text', { phone: 'Phone must be text' });
    req.user.phone = phone;
  }
  await req.user.save();
  res.json({ message: 'Profile updated.', user: req.user });
});

// GET /api/auth/users — admin only
exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort('-createdAt'); 
  res.json(users);
});
