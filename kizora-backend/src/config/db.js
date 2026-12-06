// No-op database initializer (MongoDB dependency removed)
const connectDB = async () => {
  console.log('[DATABASE] Running in stateless API mode (No MongoDB connection required).');
};

module.exports = connectDB;