// Small helpers that check request bodies.
// Each one returns { error: "message" } when something is wrong,
// or { value: cleanedValue } when the input is fine.

import mongoose from "mongoose";
import Person from "./models/Person.js";

export const MAX_NAME_LENGTH = 20;
export const MAX_DESCRIPTION_LENGTH = 100;
export const MAX_AMOUNT = 100000000;

export function checkObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    return { error: "Invalid id: " + id };
  }
  return { value: id };
}

export function checkPersonName(rawName) {
  if (typeof rawName !== "string" || rawName.trim() === "") {
    return { error: "Name is required" };
  }

  const name = rawName.trim().replace(/\s+/g, " ");
  if (name.length > MAX_NAME_LENGTH) {
    return { error: "Name must be " + MAX_NAME_LENGTH + " characters or fewer" };
  }
  return { value: name };
}

export function checkDescription(rawDescription) {
  if (typeof rawDescription !== "string" || rawDescription.trim() === "") {
    return { error: "Description is required" };
  }

  const description = rawDescription.trim();
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return { error: "Description must be " + MAX_DESCRIPTION_LENGTH + " characters or fewer" };
  }
  return { value: description };
}

export function checkAmount(rawAmount) {
  // Accept 900 or "900", but nothing else.
  let amount = rawAmount;
  if (typeof rawAmount === "string" && rawAmount.trim() !== "") {
    amount = Number(rawAmount);
  }

  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    return { error: "Amount must be a number" };
  }
  if (amount <= 0) {
    return { error: "Amount must be greater than 0" };
  }
  if (amount > MAX_AMOUNT) {
    return { error: "Amount is too large" };
  }

  // Money has 2 decimal places at most.
  return { value: Math.round(amount * 100) / 100 };
}

export function checkDate(rawDate) {
  const date = new Date(rawDate);
  if (isNaN(date.getTime())) {
    return { error: "Date is not valid" };
  }
  return { value: date };
}

// Looks the person up in the database. Returns the saved version of the name,
// so "aman" is stored as "Aman".
export async function checkPaidBy(rawPaidBy) {
  if (typeof rawPaidBy !== "string" || rawPaidBy.trim() === "") {
    return { error: "paidBy is required" };
  }

  const person = await Person.findOne({ name: rawPaidBy.trim() }).collation({
    locale: "en",
    strength: 2,
  });

  if (!person) {
    return { error: "Unknown person: " + rawPaidBy.trim() };
  }
  return { value: person.name };
}
