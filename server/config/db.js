const mongoose = require("mongoose");

const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) throw new Error("MONGO_URI is missing. Create server/.env from server/.env.example");
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }); // fail fast if MongoDB is down
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
