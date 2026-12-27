import { Router } from "express";
import Expense from "../models/Expense.js";
import {
  checkObjectId,
  checkDescription,
  checkAmount,
  checkPaidBy,
  checkDate,
} from "../validation.js";

// Mounted at /api/groups/:id/expenses. By the time a request gets here,
// app.js has already checked the login and that the group belongs to the
// user, and put the group in req.group.
const router = Router();

// GET /api/groups/:id/expenses - newest first
router.get("/", async (req, res) => {
  const expenses = await Expense.find({ group: req.group._id }).sort({ date: -1, _id: -1 });
  res.status(200).json(expenses);
});

// POST /api/groups/:id/expenses - body: { description, amount, paidBy, date? }
router.post("/", async (req, res) => {
  const descriptionCheck = checkDescription(req.body.description);
  if (descriptionCheck.error) {
    return res.status(400).json({ error: descriptionCheck.error });
  }
  const amountCheck = checkAmount(req.body.amount);
  if (amountCheck.error) {
    return res.status(400).json({ error: amountCheck.error });
  }
  const paidByCheck = checkPaidBy(req.body.paidBy, req.group.members);
  if (paidByCheck.error) {
    return res.status(400).json({ error: paidByCheck.error });
  }

  const newExpense = {
    group: req.group._id,
    description: descriptionCheck.value,
    amount: amountCheck.value,
    paidBy: paidByCheck.value,
  };

  if (req.body.date !== undefined) {
    const dateCheck = checkDate(req.body.date);
    if (dateCheck.error) {
      return res.status(400).json({ error: dateCheck.error });
    }
    newExpense.date = dateCheck.value;
  }

  const expense = await Expense.create(newExpense);
  res.status(201).json(expense);
});

// Finds an expense that is inside THIS group, or sends the error itself.
async function findExpenseInGroup(req, res) {
  const idCheck = checkObjectId(req.params.expenseId);
  if (idCheck.error) {
    res.status(400).json({ error: idCheck.error });
    return null;
  }

  const expense = await Expense.findOne({ _id: req.params.expenseId, group: req.group._id });
  if (!expense) {
    res.status(404).json({ error: "Expense not found" });
    return null;
  }
  return expense;
}

// PUT /api/groups/:id/expenses/:expenseId - send any of: description, amount, paidBy, date
router.put("/:expenseId", async (req, res) => {
  const expense = await findExpenseInGroup(req, res);
  if (!expense) {
    return;
  }

  const body = req.body;
  const nothingToChange =
    body.description === undefined &&
    body.amount === undefined &&
    body.paidBy === undefined &&
    body.date === undefined;
  if (nothingToChange) {
    return res.status(400).json({
      error: "Send at least one of: description, amount, paidBy, date",
    });
  }

  if (body.description !== undefined) {
    const check = checkDescription(body.description);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }
    expense.description = check.value;
  }

  if (body.amount !== undefined) {
    const check = checkAmount(body.amount);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }
    expense.amount = check.value;
  }

  if (body.paidBy !== undefined) {
    const check = checkPaidBy(body.paidBy, req.group.members);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }
    expense.paidBy = check.value;
  }

  if (body.date !== undefined) {
    const check = checkDate(body.date);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }
    expense.date = check.value;
  }

  await expense.save();
  res.status(200).json(expense);
});

// DELETE /api/groups/:id/expenses/:expenseId
router.delete("/:expenseId", async (req, res) => {
  const expense = await findExpenseInGroup(req, res);
  if (!expense) {
    return;
  }

  await expense.deleteOne();
  res.status(200).json({ message: "Expense deleted", expense: expense });
});

export default router;
