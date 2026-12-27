import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { checkUserName, checkEmail, checkPassword } from "../validation.js";

const router = Router();

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

// POST /api/auth/register - body: { name, email, password }
router.post("/register", async (req, res) => {
  const nameCheck = checkUserName(req.body.name);
  if (nameCheck.error) {
    return res.status(400).json({ error: nameCheck.error });
  }
  const emailCheck = checkEmail(req.body.email);
  if (emailCheck.error) {
    return res.status(400).json({ error: emailCheck.error });
  }
  const passwordCheck = checkPassword(req.body.password);
  if (passwordCheck.error) {
    return res.status(400).json({ error: passwordCheck.error });
  }

  const alreadyRegistered = await User.findOne({ email: emailCheck.value });
  if (alreadyRegistered) {
    return res.status(400).json({ error: "That email is already registered. Try logging in." });
  }

  const passwordHash = await bcrypt.hash(passwordCheck.value, 10);
  const user = await User.create({
    name: nameCheck.value,
    email: emailCheck.value,
    passwordHash: passwordHash,
  });

  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

// POST /api/auth/login - body: { email, password }
router.post("/login", async (req, res) => {
  const email = req.body.email;
  const password = req.body.password;
  if (typeof email !== "string" || typeof password !== "string" || email === "" || password === "") {
    return res.status(400).json({ error: "Email and password are required" });
  }

  // The hash is hidden by default, so ask for it here.
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");

  // Same message for "no such email" and "wrong password", so the API
  // does not reveal which emails have accounts.
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!passwordMatches) {
    return res.status(401).json({ error: "Wrong email or password" });
  }

  res.status(200).json({ token: signToken(user._id), user: publicUser(user) });
});

// GET /api/auth/me - who is logged in
router.get("/me", requireAuth, (req, res) => {
  res.status(200).json({ user: { id: req.user.id, name: req.user.name, email: req.user.email } });
});

export default router;
