import { Router } from "express";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import { loadGroup } from "../middleware/loadGroup.js";
import { checkGroupName, checkMembers } from "../validation.js";
import { calculateBalances, calculateSettlements } from "../settlements.js";

// requireAuth is applied in app.js, so every route here needs a login.
const router = Router();

// GET /api/groups - only the logged-in user's groups, newest first
router.get("/", async (req, res) => {
  const groups = await Group.find({ owner: req.user.id }).sort({ createdAt: -1, _id: -1 });
  res.status(200).json(groups);
});

// POST /api/groups - body: { name, members }
router.post("/", async (req, res) => {
  const nameCheck = checkGroupName(req.body.name);
  if (nameCheck.error) {
    return res.status(400).json({ error: nameCheck.error });
  }
  const membersCheck = checkMembers(req.body.members);
  if (membersCheck.error) {
    return res.status(400).json({ error: membersCheck.error });
  }

  const group = await Group.create({
    name: nameCheck.value,
    owner: req.user.id,
    members: membersCheck.value,
  });
  res.status(201).json(group);
});

// GET /api/groups/:id - one group
router.get("/:id", loadGroup, (req, res) => {
  res.status(200).json(req.group);
});

// DELETE /api/groups/:id - the group and all of its expenses
router.delete("/:id", loadGroup, async (req, res) => {
  const deletedExpenses = await Expense.deleteMany({ group: req.group._id });
  await req.group.deleteOne();

  res.status(200).json({
    message: req.group.name + " was deleted",
    deletedExpenses: deletedExpenses.deletedCount,
  });
});

// GET /api/groups/:id/settlements - totals, balances and who pays whom
router.get("/:id/settlements", loadGroup, async (req, res) => {
  const expenses = await Expense.find({ group: req.group._id });
  const summary = calculateBalances(req.group.members, expenses);
  const payments = calculateSettlements(req.group.members, expenses);

  res.status(200).json({
    total: summary.total,
    share: summary.share,
    balances: summary.balances,
    payments: payments,
  });
});

export default router;
