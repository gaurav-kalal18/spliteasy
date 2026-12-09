import { Router } from "express";
import Person from "../models/Person.js";
import Expense from "../models/Expense.js";
import { checkObjectId, checkPersonName } from "../validation.js";

const router = Router();

// GET /api/people - list everyone, oldest first
router.get("/", async (req, res) => {
  const people = await Person.find().sort({ createdAt: 1, _id: 1 });
  res.status(200).json(people);
});

// POST /api/people - add a person. Body: { name }
router.post("/", async (req, res) => {
  const nameCheck = checkPersonName(req.body.name);
  if (nameCheck.error) {
    return res.status(400).json({ error: nameCheck.error });
  }

  const alreadyThere = await Person.findOne({ name: nameCheck.value }).collation({
    locale: "en",
    strength: 2,
  });
  if (alreadyThere) {
    return res.status(400).json({ error: nameCheck.value + " is already in the group" });
  }

  const person = await Person.create({ name: nameCheck.value });
  res.status(201).json(person);
});

// DELETE /api/people/:id - remove a person and every expense they paid
router.delete("/:id", async (req, res) => {
  const idCheck = checkObjectId(req.params.id);
  if (idCheck.error) {
    return res.status(400).json({ error: idCheck.error });
  }

  const person = await Person.findById(req.params.id);
  if (!person) {
    return res.status(404).json({ error: "Person not found" });
  }

  const deletedExpenses = await Expense.deleteMany({ paidBy: person.name });
  await person.deleteOne();

  res.status(200).json({
    message: person.name + " was removed",
    person: person,
    deletedExpenses: deletedExpenses.deletedCount,
  });
});

export default router;
