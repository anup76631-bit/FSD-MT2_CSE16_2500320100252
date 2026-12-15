const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Order = require('../src/models/Order');

test('order stores the required fields and defaults status and date', async () => {
  const order = new Order({
    userName: '  Sam  ',
    products: [{
      productId: new mongoose.Types.ObjectId(),
      productName: 'Desk lamp',
      category: 'Home',
      price: 24.99,
      quantity: 2,
    }],
    totalAmount: 49.98,
  });

  await order.validate();

  assert.equal(order.userName, 'Sam');
  assert.equal(order.orderStatus, 'pending');
  assert.ok(order.orderDate instanceof Date);
});

test('order requires a user, at least one product, and a non-negative total', async () => {
  const order = new Order({
    userName: 'Sam',
    products: [],
    totalAmount: -1,
  });

  await assert.rejects(order.validate(), (error) => {
    assert.ok(error.errors.products);
    assert.ok(error.errors.totalAmount);
    return true;
  });
});
