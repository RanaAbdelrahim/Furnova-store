const ApiError = require('../utils/ApiError');

module.exports = function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'Access denied. This action is for administrators only.'));
  }
  next();
};
