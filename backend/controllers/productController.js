const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertValidId, isValidId, escapeRegex, str } = require('../utils/helpers');

const EDITABLE = ['name', 'description', 'price', 'oldPrice', 'category', 'image', 'images', 'material', 'dimensions', 'colors', 'stock', 'rating', 'reviews', 'popularity', 'isFeatured'];
const pickEditable = (body) => Object.fromEntries(EDITABLE.filter((k) => body && body[k] !== undefined).map((k) => [k, body[k]]));

const SORTS = {
  popularity: { popularity: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  rating: { rating: -1, reviews: -1 },
  newest: { createdAt: -1 },
  name: { name: 1 }
};
const CATEGORY_ORDER = ['Sofas', 'Chairs', 'Tables', 'Beds', 'Wardrobes', 'Decorations', 'Storage'];

// GET /api/products  
exports.getProducts = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = {};

  const category = str(q.category);
  if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i'); // case-insensitive: ?category=sofas
  if (q.featured !== undefined) {
    if (!['true', 'false'].includes(q.featured)) throw new ApiError(400, 'featured must be "true" or "false".');
    filter.isFeatured = q.featured === 'true';
  }
  if (q.inStock === 'true') filter.stock = { $gt: 0 };

  const search = str(q.q);
  if (search) {
    const rx = new RegExp(escapeRegex(search.slice(0, 60)), 'i');
    filter.$or = [{ name: rx }, { category: rx }, { material: rx }, { description: rx }];
  }

  for (const [param, op] of [['minPrice', '$gte'], ['maxPrice', '$lte']]) {
    if (q[param] !== undefined) {
      const n = Number(q[param]);
      if (!Number.isFinite(n) || n < 0) throw new ApiError(400, `${param} must be a positive number.`);
      filter.price = { ...(filter.price || {}), [op]: n };
    }
  }

  const ids = str(q.ids);
  if (ids) {
    const list = ids.split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length > 50) throw new ApiError(400, 'You can request at most 50 ids at once.');
    const bad = list.find((i) => !isValidId(i));
    if (bad) throw new ApiError(400, `Invalid id: "${bad}" is not a valid MongoDB id.`);
    filter._id = { $in: list };
  }

  const sortKey = str(q.sort) || 'popularity';
  if (!SORTS[sortKey]) throw new ApiError(400, `Unknown sort "${sortKey}". Use: ${Object.keys(SORTS).join(', ')}.`);

  let query = Product.find(filter).sort({ ...SORTS[sortKey], _id: 1 });
  if (q.limit !== undefined) {
    const limit = Number(q.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new ApiError(400, 'limit must be a whole number between 1 and 100.');
    query = query.limit(limit);
  }
  res.json(await query);
});

// GET /api/products/categories  
exports.getCategories = asyncHandler(async (req, res) => {
  const rows = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const cats = rows.map((r) => ({ name: r._id, count: r.count }));
  const rank = (n) => { const i = CATEGORY_ORDER.indexOf(n); return i === -1 ? 999 : i; };
  cats.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  res.json(cats);
});

// GET /api/products/:id
exports.getProduct = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'product id');
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found. It may have been removed.');
  res.json(product);
});

// GET /api/products/:id/related 
exports.getRelated = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'product id');
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found. It may have been removed.');
  const same = await Product.find({ category: product.category, _id: { $ne: product._id } }).sort({ popularity: -1 }).limit(4);
  let related = same;
  if (related.length < 4) {
    const others = await Product.find({ category: { $ne: product.category } }).sort({ popularity: -1 }).limit(4 - related.length);
    related = related.concat(others);
  }
  res.json(related);
});

// POST /api/products — admin
exports.createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(pickEditable(req.body));
  res.status(201).json(product);
});

// PUT /api/products/:id — admin
exports.updateProduct = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'product id');
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  product.set(pickEditable(req.body));
  await product.save(); 
  res.json(product);
});

// DELETE /api/products/:id — admin
exports.deleteProduct = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'product id');
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ message: `"${product.name}" was deleted.`, id: product.id });
});
