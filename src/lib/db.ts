import mongoose from "mongoose";

// Reuse one connection across hot reloads in development and across route handler calls.
const globalForMongoose = globalThis as unknown as { mongooseConn?: Promise<typeof mongoose> };

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new ConfigError("MONGODB_URI is not set. Copy .env.example to .env.local and add your MongoDB Atlas connection string.");
  }
  if (!globalForMongoose.mongooseConn) {
    globalForMongoose.mongooseConn = mongoose
      .connect(uri, { dbName: process.env.MONGODB_DB || "calorie_tracker", serverSelectionTimeoutMS: 10000 })
      .catch((err) => {
        globalForMongoose.mongooseConn = undefined;
        throw err;
      });
  }
  return globalForMongoose.mongooseConn;
}

export class ConfigError extends Error {}
