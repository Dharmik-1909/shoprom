const mongoose = require('mongoose');
module.exports = async function connectDB() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set in backend/.env');
  const conn = await mongoose.connect(process.env.MONGO_URI, {
    dbName: process.env.DB_NAME || 'final_project',
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`MongoDB Atlas connected: host=${conn.connection.host} db=${conn.connection.name}`);
};
