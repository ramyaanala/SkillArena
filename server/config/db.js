const mongoose = require('mongoose');

// Fail fast instead of hanging requests when MongoDB is offline
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/competition_portal';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.warn(`⚠️ MongoDB not connected — running without database: ${error.message}`);
    return false;
  }
};

module.exports = connectDB;
