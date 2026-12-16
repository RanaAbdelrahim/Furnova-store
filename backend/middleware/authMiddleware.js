const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const COOKIE_NAME = 'token';
const EXPIRES_DAYS = Number(process.env.JWT_EXPIRES_DAYS) || 7;

const cookieOptions = () => ({
  httpOnly: true,                                   
  sameSite: 'lax',                                  
  secure: process.env.NODE_ENV === 'production',    
  path: '/',
  maxAge: EXPIRES_DAYS * 24 * 60 * 60 * 1000
});

function issueToken(res, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: `${EXPIRES_DAYS}d` });
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

function clearToken(res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
}

async function userFromRequest(req) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) throw new ApiError(401, 'You are not logged in. Please log in to continue.');
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, err.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again.' : 'Invalid login token. Please log in again.');
  }
  const user = await User.findById(decoded.id); 
  if (!user) throw new ApiError(401, 'The account for this session no longer exists. Please log in again.');
  return user;
}

const protect = asyncHandler(async (req, res, next) => {
  req.user = await userFromRequest(req);
  next();
});

module.exports = { protect, userFromRequest, issueToken, clearToken, COOKIE_NAME };
