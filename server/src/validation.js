// Small helpers that check request bodies.
// Each one returns { error: "message" } when something is wrong,
// or { value: cleanedValue } when the input is fine.

import mongoose from "mongoose";

export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 6;
export const MAX_PERSON_NAME_LENGTH = 20;
export const MAX_USER_NAME_LENGTH = 50;
export const MAX_GROUP_NAME_LENGTH = 40;
export const MAX_DESCRIPTION_LENGTH = 100;
export const MAX_AMOUNT = 100000000;
export const MIN_PASSWORD_LENGTH = 6;

export function checkObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    return { error: "Invalid id: " + id };
  }
  return { value: id };
}

// Trims the text and squeezes repeated spaces into one.
function cleanText(text) {
  return text.trim().replace(/\s+/g, " ");
}

export function checkUserName(rawName) {
  if (typeof rawName !== "string" || rawName.trim() === "") {
    return { error: "Name is required" };
  }
  const name = cleanText(rawName);
  if (name.length > MAX_USER_NAME_LENGTH) {
    return { error: "Name must be " + MAX_USER_NAME_LENGTH + " characters or fewer" };
  }
  return { value: name };
}

export function checkEmail(rawEmail) {
  if (typeof rawEmail !== "string" || rawEmail.trim() === "") {
    return { error: "Email is required" };
  }
  const email = rawEmail.trim().toLowerCase();
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!looksLikeEmail || email.length > 254) {
    return { error: "Enter a valid email address" };
  }
  return { value: email };
}

export function checkPassword(password) {
  if (typeof password !== "string" || password === "") {
    return { error: "Password is required" };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: "Password must be at least " + MIN_PASSWORD_LENGTH + " characters" };
  }
  // bcrypt only reads the first 72 bytes, so longer passwords would be silently cut.
  if (Buffer.byteLength(password) > 72) {
    return { error: "Password is too long (72 bytes at most)" };
  }
  return { value: password };
}

export function checkGroupName(rawName) {
  if (typeof rawName !== "string" || rawName.trim() === "") {
    return { error: "Group name is required" };
  }
  const name = cleanText(rawName);
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    return { error: "Group name must be " + MAX_GROUP_NAME_LENGTH + " characters or fewer" };
  }
  return { value: name };
}

// members must be a list of 2 to 6 different names.
export function checkMembers(rawMembers) {
  if (!Array.isArray(rawMembers)) {
    return { error: "members must be a list of names" };
  }
  if (rawMembers.length < MIN_MEMBERS || rawMembers.length > MAX_MEMBERS) {
    return { error: "A group needs " + MIN_MEMBERS + " to " + MAX_MEMBERS + " members" };
  }

  const members = [];
  for (const rawMember of rawMembers) {
    if (typeof rawMember !== "string" || rawMember.trim() === "") {
      return { error: "Every member needs a name" };
    }
    const member = cleanText(rawMember);
    if (member.length > MAX_PERSON_NAME_LENGTH) {
      return { error: "Member names must be " + MAX_PERSON_NAME_LENGTH + " characters or fewer" };
    }
    for (const existing of members) {
      if (existing.toLowerCase() === member.toLowerCase()) {
        return { error: member + " is listed twice" };
      }
    }
    members.push(member);
  }
  return { value: members };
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
  const rounded = Math.round(amount * 100) / 100;
  if (rounded <= 0) {
    return { error: "Amount must be at least 0.01" };
  }
  return { value: rounded };
}

export function checkDate(rawDate) {
  const date = new Date(rawDate);
  if (isNaN(date.getTime())) {
    return { error: "Date is not valid" };
  }
  return { value: date };
}

// paidBy has to be one of the group's members. Returns the member's saved
// spelling, so "aman" is stored as "Aman".
export function checkPaidBy(rawPaidBy, members) {
  if (typeof rawPaidBy !== "string" || rawPaidBy.trim() === "") {
    return { error: "paidBy is required" };
  }
  const wanted = rawPaidBy.trim().toLowerCase();
  for (const member of members) {
    if (member.toLowerCase() === wanted) {
      return { value: member };
    }
  }
  return { error: rawPaidBy.trim() + " is not a member of this group" };
}
