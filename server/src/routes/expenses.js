import { Router } from "express";
import Expense from "../models/Expense.js";
import {
  checkObjectId,
  checkDescription,
  checkAmount,
  checkPaidBy,
  checkDate,
} from "../validation.js";

const router = Router();

// GET /api/expenses - list all expenses, newest first
router.get("/", async (req, res) => {
  const expenses = await Expense.find().sort({ date: -1, _id: -1 });
  res.status(200).json(expenses);
});

// POST /api/expenses - add an expense. Body: { description, amount, paidBy, date? }
router.post("/", async (req, res) => {
  const descriptionCheck = checkDescription(req.body.description);
  if (descriptionCheck.error) {
    return res.status(400).json({ error: descriptionCheck.error });
  }

  const amountCheck = checkAmount(req.body.amount);
  if (amountCheck.error) {
    return res.status(400).json({ error: amountCheck.error });
  }

  const paidByCheck = await checkPaidBy(req.body.paidBy);
  if (paidByCheck.error) {
    return res.status(400).json({ error: paidByCheck.error });
  }

  const newExpense = {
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

// PUT /api/expenses/:id - edit an expense. Send any of: description, amount, paidBy, date
router.put("/:id", async (req, res) => {
  const idCheck = checkObjectId(req.params.id);
  if (idCheck.error) {
    return res.status(400).json({ error: idCheck.error });
  }

  const expense = await Expense.findById(req.params.id);
  if (!expense) {
    return res.status(404).json({ error: "Expense not found" });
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
    const check = await checkPaidBy(body.paidBy);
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

// DELETE /api/expenses/:id - delete one expense
router.delete("/:id", async (req, res) => {
  const idCheck = checkObjectId(req.params.id);
  if (idCheck.error) {
    return res.status(400).json({ error: idCheck.error });
  }

  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) {
    return res.status(404).json({ error: "Expense not found" });
  }

  res.status(200).json({ message: "Expense deleted", expense: expense });
});

export default router;
