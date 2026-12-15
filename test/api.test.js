const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('health endpoint confirms the API is responding', async () => {
  const response = await fetch(`${baseUrl}/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('product creation rejects missing required fields', async () => {
  const response = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /required/i);
});

test('product retrieval rejects malformed IDs', async () => {
  const response = await fetch(`${baseUrl}/api/products/not-an-id`);

  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Invalid product ID');
});

test('cart creation requires the assignment fields', async () => {
  const response = await fetch(`${baseUrl}/api/cart`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'A non-empty userName is required');
});

test('cart item update rejects malformed IDs', async () => {
  const response = await fetch(`${baseUrl}/api/cart/not-an-id`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ quantity: 2 }),
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Invalid cart item ID');
});

test('order creation requires a user name', async () => {
  const response = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'A non-empty userName is required');
});

test('order retrieval rejects malformed IDs', async () => {
  const response = await fetch(`${baseUrl}/api/orders/not-an-id`);

  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Invalid order ID');
});
