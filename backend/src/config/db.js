import mongoose from "mongoose";

// Connects once at server start. The URI comes from the environment so no
// credentials live in the repository. Tests do not call this, they exercise
// the model and validation without a database.
export async function connectDb(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy backend/.env.example and fill it in.");
  }
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  await mongoose.connect(uri);
  return mongoose.connection;
}
