import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET;

if (!MONGO_URI) {
  console.error("MONGO_URI is missing. Copy .env.example to .env and add your connection string.");
  process.exit(1);
}

if (!JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add a long random value to your .env file.");
  process.exit(1);
}

if (JWT_SECRET === "change_me" || JWT_SECRET.length < 16) {
  if (process.env.NODE_ENV === "production") {
    console.error("JWT_SECRET is too weak for production. Use a long random value.");
    process.exit(1);
  }
  console.warn("Warning: JWT_SECRET is weak. Fine for local testing, never for a deployed app.");
}

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
    console.error("Check: Atlas Network Access (allow your IP, or 0.0.0.0/0 on Render),");
    console.error("Database Access (user and password), and encode special characters in the password.");
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log("SplitEasy API running on port " + PORT);
  });
}

start();
