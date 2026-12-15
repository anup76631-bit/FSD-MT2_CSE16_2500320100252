const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const writableFields = ['productName', 'category', 'price', 'stock', 'description'];

function validateProductBody(body, partial) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }

  const unknownFields = Object.keys(body).filter((field) => !writableFields.includes(field));
  if (unknownFields.length) {
    return `Unknown product field(s): ${unknownFields.join(', ')}`;
  }
  if (!partial && (!body.productName || !body.category || body.price === undefined || body.stock === undefined)) {
    return 'Product name, category, price, and stock are required';
  }
  if (partial && Object.keys(body).length === 0) {
    return 'At least one product field is required';
  }
  if (body.productName !== undefined && (typeof body.productName !== 'string' || !body.productName.trim())) {
    return 'Product name must be a non-empty string';
  }
  if (body.category !== undefined && (typeof body.category !== 'string' || !body.category.trim())) {
    return 'Category must be a non-empty string';
  }
  if (body.price !== undefined && (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0)) {
    return 'Price must be a number greater than zero';
  }
  if (body.stock !== undefined && (!Number.isInteger(body.stock) || body.stock < 0)) {
    return 'Stock must be a non-negative whole number';
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    return 'Description must be a string';
  }
  return null;
}

function invalidBody(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

router.post('/', asyncHandler(async (req, res) => {
  const error = validateProductBody(req.body, false);
  if (error) throw invalidBody(error);

  const product = await Product.create(req.body);
  res.status(201).json(product);
}));

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.status(200).json(products);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw invalidBody('Invalid product ID');
  }
  const product = await Product.findById(req.params.id);
  if (!product) {
    const error = new Error('Product not found');
    error.status = 404;
    throw error;
  }
  res.status(200).json(product);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const error = validateProductBody(req.body, true);
  if (error) throw invalidBody(error);
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw invalidBody('Invalid product ID');
  }

  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    const notFound = new Error('Product not found');
    notFound.status = 404;
    throw notFound;
  }
  res.status(200).json(product);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw invalidBody('Invalid product ID');
  }
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    const error = new Error('Product not found');
    error.status = 404;
    throw error;
  }
  res.status(200).json({ message: 'Product deleted successfully' });
}));

module.exports = router;
