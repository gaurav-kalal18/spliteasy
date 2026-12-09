import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("MONGO_URI is missing. Copy .env.example to .env and add your connection string.");
  process.exit(1);
}

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
    console.error("Check: Atlas Network Access (allow your IP), Database Access (user and password),");
    console.error("and encode special characters in the password.");
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log("SplitEasy API running on http://localhost:" + PORT);
  });
}

start();
