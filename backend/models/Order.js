const mongoose = require('mongoose');
const { ORDER_STATUSES, PAYMENT_METHODS } = require('../config/constants');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    color: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' } }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'An order needs at least one item'] },
    shippingAddress: {
      fullName: { type: String, required: [true, 'Full name is required'], trim: true, minlength: 3, maxlength: 60 },
      phone: { type: String, required: [true, 'Phone number is required'], trim: true, match: [/^\+?[\d\s-]{8,15}$/, 'Enter a valid phone number'] },
      address: { type: String, required: [true, 'Street address is required'], trim: true, minlength: 8, maxlength: 200 },
      city: { type: String, required: [true, 'City is required'], trim: true, minlength: 2, maxlength: 60 }
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingCost: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: { values: PAYMENT_METHODS, message: 'Payment method must be one of: ' + PAYMENT_METHODS.join(', ') }, default: PAYMENT_METHODS[0] },
    orderStatus: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true }
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

orderSchema.virtual('orderNumber').get(function () {
  return 'ORD-' + String(this._id).slice(-6).toUpperCase();
});

orderSchema.set('toJSON', { virtuals: true, versionKey: false });

module.exports = mongoose.model('Order', orderSchema);
