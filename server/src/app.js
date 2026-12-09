import express from "express";
import cors from "cors";
import peopleRoutes from "./routes/people.js";
import expenseRoutes from "./routes/expenses.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/people", peopleRoutes);
app.use("/api/expenses", expenseRoutes);

// Any other URL
app.use((req, res) => {
  res.status(404).json({ error: "Route not found: " + req.method + " " + req.originalUrl });
});

// Last stop for errors, so the server never crashes on bad input.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON" });
  }
  if (err.code === 11000) {
    return res.status(400).json({ error: "That name is already in the group" });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

export default app;
