const Order = require('../models/Order');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertValidId, round2, str } = require('../utils/helpers');
const { parseOrderRequest, calculateTotals } = require('../utils/orderCalc');
const { ORDER_STATUSES } = require('../config/constants');

// POST /api/orders 
exports.createOrder = asyncHandler(async (req, res) => {
  const { lines, shippingAddress, paymentMethod } = parseOrderRequest(req.body);

  const ids = [...new Set(lines.map((l) => l.productId))];
  const products = await Product.find({ _id: { $in: ids } });
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const wanted = new Map(); 
  for (const l of lines) wanted.set(l.productId, (wanted.get(l.productId) || 0) + l.quantity);
  const problems = [];
  for (const [id, qty] of wanted) {
    const p = byId.get(id);
    if (!p) problems.push('One of the products in your cart no longer exists.');
    else if (p.stock === 0) problems.push(`"${p.name}" is out of stock.`);
    else if (p.stock < qty) problems.push(`"${p.name}": only ${p.stock} left in stock (you asked for ${qty}).`);
  }
  if (problems.length) throw new ApiError(400, problems.join(' '), { items: problems.join(' ') });

  const items = lines.map((l) => {
    const p = byId.get(l.productId);
    return { product: p._id, name: p.name, image: p.image, color: l.color, price: p.price, quantity: l.quantity };
  });
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totals = calculateTotals(subtotal);

  const order = new Order({ user: req.user._id, items, shippingAddress, paymentMethod, ...totals });
  await order.validate(); 

  const reduced = [];
  try {
    for (const [id, qty] of wanted) {
      const updated = await Product.findOneAndUpdate({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (!updated) throw new ApiError(400, `"${byId.get(id).name}" just sold out or has less stock than you asked for. Please review your cart.`);
      reduced.push([id, qty]);
    }
    await order.save();
  } catch (err) {
    await Promise.all(reduced.map(([id, qty]) => Product.updateOne({ _id: id }, { $inc: { stock: qty } }))); 
    throw err;
  }

  res.status(201).json(order);
});

// GET /api/orders 
exports.getMyOrders = asyncHandler(async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort('-createdAt'));
});

// GET /api/orders/:id — owner or admin
exports.getOrder = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'order id');
  const order = await Order.findById(req.params.id).populate('user', 'fullName email phone');
  if (!order) throw new ApiError(404, 'Order not found.');
  const ownerId = String(order.user && order.user._id ? order.user._id : order.user);
  if (req.user.role !== 'admin' && ownerId !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }
  res.json(order);
});

// GET /api/orders/admin/all — admin only 
exports.getAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  const status = str(req.query.status);
  if (status) {
    if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, `Unknown status "${status}". Use: ${ORDER_STATUSES.join(', ')}.`);
    filter.orderStatus = status;
  }
  res.json(await Order.find(filter).populate('user', 'fullName email phone').sort('-createdAt'));
});

// PUT /api/orders/:id/status — admin only
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'order id');
  const next = str(req.body && (req.body.orderStatus ?? req.body.status));
  if (!next || !ORDER_STATUSES.includes(next)) {
    throw new ApiError(400, `Status must be one of: ${ORDER_STATUSES.join(', ')}.`, { orderStatus: 'Invalid status' });
  }
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.orderStatus === 'Cancelled' && next !== 'Cancelled') throw new ApiError(400, 'A cancelled order cannot be re-opened. Ask the customer to place a new order.');

  if (next === 'Cancelled' && order.orderStatus !== 'Cancelled') {
    await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
  }
  order.orderStatus = next;
  await order.save();
  res.json(await order.populate('user', 'fullName email phone'));
});
