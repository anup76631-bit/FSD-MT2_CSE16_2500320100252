require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

const port = Number(process.env.PORT) || 3000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce_management';

async function start() {
  await mongoose.connect(mongoUri);
  app.listen(port, () => {
    console.log(`E-commerce API listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start the API:', error);
  process.exitCode = 1;
});
