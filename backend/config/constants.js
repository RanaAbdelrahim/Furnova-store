module.exports = {
  ORDER_STATUSES: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
  PAYMENT_METHODS: ['Cash on delivery', 'Card on delivery'],
  SHIPPING: { freeOver: 500, flat: 49 },
  MAX_QTY_PER_ITEM: 10,
  MAX_ORDER_LINES: 50,
  ROLES: ['user', 'admin']
};
