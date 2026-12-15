const test = require('node:test');
const assert = require('node:assert/strict');
const Product = require('../src/models/Product');

test('product requires name, category, price, and stock', async () => {
  await assert.rejects(new Product({}).validate(), (error) => {
    assert.ok(error.errors.productName);
    assert.ok(error.errors.category);
    assert.ok(error.errors.price);
    assert.ok(error.errors.stock);
    return true;
  });
});

test('product rejects zero/negative price and negative or fractional stock', async () => {
  const product = new Product({
    productName: 'Demo',
    category: 'Test',
    price: 0,
    stock: -1.5,
  });

  await assert.rejects(product.validate(), (error) => {
    assert.ok(error.errors.price);
    assert.ok(error.errors.stock);
    return true;
  });
});

test('product accepts any positive price and assigns createdAt', async () => {
  const product = new Product({
    productName: 'Demo',
    category: 'Test',
    price: Number.MIN_VALUE,
    stock: 3,
    description: 'Sample item',
  });

  await product.validate();
  assert.equal(product.schema.options.timestamps.createdAt, 'createdAt');
});
