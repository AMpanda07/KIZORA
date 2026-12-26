const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/kizora';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    isConnected = true;
    console.log('[DATABASE] MongoDB connected via Mongoose');
  } catch (error) {
    isConnected = false;
    console.warn('[DATABASE] MongoDB connection unavailable — persistence endpoints require MONGODB_URI:', error.message);
  }
};

const isDBConnected = () => isConnected && mongoose.connection.readyState === 1;

const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
    console.log('[DATABASE] MongoDB connection closed');
  }
};

module.exports = { connectDB, isDBConnected, closeDB };
