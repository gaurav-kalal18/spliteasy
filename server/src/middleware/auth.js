import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// Reads "Authorization: Bearer <token>", checks it, and sets req.user.
// Anything wrong with the token gets a 401.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const parts = header.split(" ");
  const scheme = parts[0];
  const token = parts[1];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Login required" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
  }

  req.user = { id: user._id, name: user.name, email: user.email };
  next();
}
