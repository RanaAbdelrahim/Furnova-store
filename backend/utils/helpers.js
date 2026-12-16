const mongoose = require('mongoose');
const ApiError = require('./ApiError');

const isValidId = (id) => typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;

function assertValidId(id, label = 'id') {
  if (!isValidId(id)) throw new ApiError(400, `Invalid ${label}: "${id}" is not a valid MongoDB id.`);
}

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const str = (v) => (typeof v === 'string' ? v.trim() : undefined);

module.exports = { isValidId, assertValidId, escapeRegex, round2, str };
