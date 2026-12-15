const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

function requestError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateUserName(userName) {
  if (typeof userName !== 'string' || !userName.trim()) {
    throw requestError('A non-empty userName is required', 400);
  }
  return userName.trim();
}

function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw requestError('Quantity must be a positive whole number', 400);
  }
}

async function findProductWithStock(productId, quantity) {
  if (!mongoose.isValidObjectId(productId)) {
    throw requestError('A valid productId is required', 400);
  }
  validateQuantity(quantity);

  const product = await Product.findById(productId);
  if (!product) throw requestError('Product not found', 404);
  if (quantity > product.stock) {
    throw requestError('Requested quantity exceeds available stock', 409);
  }
  return product;
}

router.post('/', asyncHandler(async (req, res) => {
  const body = req.body || {};
  const userName = validateUserName(body.userName);
  const product = await findProductWithStock(body.productId, body.quantity);

  const cartItem = await Cart.create({
    userName,
    productId: product._id,
    quantity: body.quantity,
  });
  await cartItem.populate('productId');
  res.status(201).json(cartItem);
}));

router.get('/:userName', asyncHandler(async (req, res) => {
  const userName = validateUserName(req.params.userName);
  const cartItems = await Cart.find({ userName })
    .populate('productId')
    .sort({ addedAt: -1 });
  res.status(200).json(cartItems);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw requestError('Invalid cart item ID', 400);
  }
  const quantity = req.body && req.body.quantity;
  const cartItem = await Cart.findById(req.params.id);
  if (!cartItem) throw requestError('Cart item not found', 404);

  await findProductWithStock(cartItem.productId, quantity);
  cartItem.quantity = quantity;
  await cartItem.save();
  await cartItem.populate('productId');
  res.status(200).json(cartItem);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw requestError('Invalid cart item ID', 400);
  }
  const cartItem = await Cart.findByIdAndDelete(req.params.id);
  if (!cartItem) throw requestError('Cart item not found', 404);
  res.status(200).json({ message: 'Cart item removed successfully' });
}));

module.exports = router;
