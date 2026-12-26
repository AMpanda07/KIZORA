// Database initializer with MongoDB support
// KIZORA transformation: streaming removed, review/movie/anime focus

const { MongoClient } = require('mongodb');

const mongoClient = new MongoClient(process.env.MONGODB_URI || 'mongodb://localhost:27017', {
  serverSelectionTimeoutMS: 1500
});
let dbConnection = null;

// Cache for frequently used collections
const collections = {};

const connectDB = async () => {
  try {
    await mongoClient.connect();
    dbConnection = mongoClient.db('kizora');
    console.log('[DATABASE] MongoDB connected successfully');

    // Initialize collections (lazy - only when first accessed)
    // Collections are accessed via getDB() or getCollection()
  } catch (error) {
    console.warn('[DATABASE] MongoDB connection failed - running in stateless mode');
    console.error(error);
    dbConnection = null;
  }
};

const getDB = () => dbConnection;

// Collection accessors - lazy initialization
const getCollection = async name => {
  if (!dbConnection) {
    console.warn(`[DATABASE] Collection ${name} accessed without MongoDB connection`);
    return null;
  }

  if (!collections[name]) {
    collections[name] = dbConnection.collection(name);
  }
  return collections[name];
};

// Close connection helper
const closeDB = async () => {
  if (mongoClient) {
    await mongoClient.close();
    console.log('[DATABASE] MongoDB connection closed');
  }
};

module.exports = { connectDB, getDB, getCollection, closeDB };