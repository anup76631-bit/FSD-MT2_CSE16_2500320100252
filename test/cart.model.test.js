const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Cart = require('../src/models/Cart');

test('cart item stores the required fields and defaults addedAt', async () => {
  const cartItem = new Cart({
    userName: '  Sam  ',
    productId: new mongoose.Types.ObjectId(),
    quantity: 2,
  });

  await cartItem.validate();

  assert.equal(cartItem.userName, 'Sam');
  assert.ok(cartItem.addedAt instanceof Date);
});

test('cart item rejects missing fields and invalid quantities', async () => {
  const cartItem = new Cart({
    userName: 'Sam',
    productId: new mongoose.Types.ObjectId(),
    quantity: 0,
  });

  await assert.rejects(cartItem.validate(), (error) => {
    assert.ok(error.errors.quantity);
    return true;
  });
});
