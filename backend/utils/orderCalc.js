const ApiError = require('./ApiError');
const { isValidId, round2, str } = require('./helpers');
const { SHIPPING, MAX_QTY_PER_ITEM, MAX_ORDER_LINES, PAYMENT_METHODS } = require('../config/constants');

function parseOrderRequest(body) {
  const { items, shippingAddress, paymentMethod } = body || {};
  const errors = {};

  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Your order has no items.', { items: 'Add at least one item' });
  if (items.length > MAX_ORDER_LINES) throw new ApiError(400, `An order can have at most ${MAX_ORDER_LINES} lines.`, { items: 'Too many items' });

  const lines = items.map((raw, i) => {
    const productId = raw && typeof raw.product === 'string' ? raw.product : undefined;
    if (!isValidId(productId)) throw new ApiError(400, `Item ${i + 1}: invalid product id.`, { items: `Item ${i + 1} has an invalid product id` });
    const quantity = Number(raw.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ITEM) {
      throw new ApiError(400, `Item ${i + 1}: quantity must be a whole number between 1 and ${MAX_QTY_PER_ITEM}.`, { items: `Item ${i + 1} has an invalid quantity` });
    }
    return { productId, quantity, color: str(raw.color) ? str(raw.color).slice(0, 40) : '' };
  });

  if (!shippingAddress || typeof shippingAddress !== 'object') errors.shippingAddress = 'Shipping address is required';
  const addr = {};
  for (const f of ['fullName', 'phone', 'address', 'city']) addr[f] = str(shippingAddress && shippingAddress[f]) || '';
  const method = paymentMethod === undefined ? PAYMENT_METHODS[0] : paymentMethod;
  if (!PAYMENT_METHODS.includes(method)) errors.paymentMethod = `Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`;
  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);

  return { lines, shippingAddress: addr, paymentMethod: method };
}

function calculateTotals(subtotal) {
  const sub = round2(subtotal);
  const shippingCost = sub === 0 || sub >= SHIPPING.freeOver ? 0 : SHIPPING.flat;
  return { subtotal: sub, shippingCost, totalPrice: round2(sub + shippingCost) };
}

module.exports = { parseOrderRequest, calculateTotals };
