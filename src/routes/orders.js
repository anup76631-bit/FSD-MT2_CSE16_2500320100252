const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

function requestError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function restoreInventory(items) {
  for (const item of items) {
    const result = await Product.updateOne(
      { _id: item.productId },
      { $inc: { stock: item.quantity } },
    );
    if (result.modifiedCount !== 1) {
      throw requestError(`Could not restore stock for "${item.productName}"`, 500);
    }
  }
}

router.post('/', asyncHandler(async (req, res) => {
  const { userName } = req.body || {};
  if (typeof userName !== 'string' || !userName.trim()) {
    throw requestError('A non-empty userName is required', 400);
  }

  const cartItems = await Cart.find({ userName: userName.trim() }).populate('productId');
  if (!cartItems.length) throw requestError('Cannot place an order for an empty cart', 400);

  const orderItems = cartItems.map((item) => {
    const product = item.productId;
    if (!product) throw requestError('A product in this cart no longer exists', 409);
    return {
      productId: product._id,
      productName: product.productName,
      price: product.price,
      quantity: item.quantity,
    };
  });

  const updatedProducts = [];
  for (const item of orderItems) {
    const result = await Product.updateOne(
      { _id: item.productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
    );
    if (result.modifiedCount !== 1) {
      await restoreInventory(updatedProducts);
      throw requestError(`Insufficient stock for "${item.productName}"`, 409);
    }
    updatedProducts.push(item);
  }

  let order;
  try {
    order = await Order.create({
      items: orderItems.map(({ productId, productName, price, quantity }) => ({
        productId,
        productName,
        price,
        quantity,
      })),
      total: orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    });
    const removedCartItems = await Cart.deleteMany({
      _id: { $in: cartItems.map((item) => item._id) },
    });
    if (removedCartItems.deletedCount !== cartItems.length) {
      throw requestError('Cart changed before the order could finish', 409);
    }
  } catch (error) {
    if (order) {
      const removedOrder = await Order.deleteOne({ _id: order._id });
      if (removedOrder.deletedCount !== 1) {
        throw requestError('Could not roll back the incomplete order', 500);
      }
    }
    await restoreInventory(updatedProducts);
    throw error;
  }

  res.status(201).json(order);
}));

router.get('/', asyncHandler(async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.status(200).json(orders);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw requestError('Invalid order ID', 400);
  }
  const order = await Order.findById(req.params.id);
  if (!order) throw requestError('Order not found', 404);
  res.status(200).json(order);
}));

module.exports = router;
