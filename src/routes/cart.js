const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function notFound(message) {
  const error = new Error(message);
  error.status = 404;
  return error;
}

function formatCart(cart) {
  const items = cart.items.map((item) => {
    const product = item.productId;
    return {
      product: product && product._id ? product : null,
      quantity: item.quantity,
      lineTotal: product && product._id ? product.price * item.quantity : null,
    };
  });
  const availableItems = items.filter((item) => item.product);
  return {
    _id: cart._id,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    total: availableItems.reduce((sum, item) => sum + item.lineTotal, 0),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
}

async function loadCart(cartId) {
  if (!mongoose.isValidObjectId(cartId)) {
    throw badRequest('Invalid cart ID');
  }
  const cart = await Cart.findById(cartId).populate('items.productId');
  if (!cart) throw notFound('Cart not found');
  return cart;
}

async function validateStock(productId, quantity) {
  if (!mongoose.isValidObjectId(productId)) {
    throw badRequest('Invalid product ID');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw badRequest('Quantity must be a positive whole number');
  }
  const product = await Product.findById(productId);
  if (!product) throw notFound('Product not found');
  if (quantity > product.stock) {
    const error = new Error('Requested quantity exceeds available stock');
    error.status = 409;
    throw error;
  }
  return product;
}

router.post('/', asyncHandler(async (req, res) => {
  const cart = await Cart.create({ items: [] });
  res.status(201).json(formatCart(cart));
}));

router.get('/:cartId', asyncHandler(async (req, res) => {
  const cart = await loadCart(req.params.cartId);
  res.status(200).json(formatCart(cart));
}));

router.post('/:cartId/items', asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body || {};
  const cart = await loadCart(req.params.cartId);
  await validateStock(productId, quantity);

  const item = cart.items.find((entry) => entry.productId && entry.productId._id.toString() === productId);
  const newQuantity = (item ? item.quantity : 0) + quantity;
  const product = await Product.findById(productId);
  if (!product || newQuantity > product.stock) {
    const error = new Error('Requested quantity exceeds available stock');
    error.status = 409;
    throw error;
  }
  if (item) item.quantity = newQuantity;
  else cart.items.push({ productId, quantity });

  await cart.save();
  await cart.populate('items.productId');
  res.status(200).json(formatCart(cart));
}));

router.put('/:cartId/items/:productId', asyncHandler(async (req, res) => {
  const { quantity } = req.body || {};
  await validateStock(req.params.productId, quantity);
  const cart = await loadCart(req.params.cartId);
  const item = cart.items.find((entry) => entry.productId && entry.productId._id.toString() === req.params.productId);
  if (!item) throw notFound('Product is not in this cart');

  item.quantity = quantity;
  await cart.save();
  await cart.populate('items.productId');
  res.status(200).json(formatCart(cart));
}));

router.delete('/:cartId/items/:productId', asyncHandler(async (req, res) => {
  const cart = await loadCart(req.params.cartId);
  const originalLength = cart.items.length;
  cart.items = cart.items.filter((item) => !item.productId || item.productId._id.toString() !== req.params.productId);
  if (cart.items.length === originalLength) throw notFound('Product is not in this cart');

  await cart.save();
  await cart.populate('items.productId');
  res.status(200).json(formatCart(cart));
}));

router.delete('/:cartId', asyncHandler(async (req, res) => {
  const cart = await Cart.findByIdAndDelete(req.params.cartId);
  if (!cart) throw notFound('Cart not found');
  res.status(200).json({ message: 'Cart deleted successfully' });
}));

module.exports = router;
