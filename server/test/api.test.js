// Integration test for all seven routes.
// Run with: npm test   (needs MONGO_URI in .env, or in the environment)
//
// It uses a separate database called "spliteasy_test", so your real data is never touched.

import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "../src/app.js";
import Person from "../src/models/Person.js";
import Expense from "../src/models/Expense.js";

let server;
let baseUrl;

before(async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set. Add it to server/.env first.");
  }
  await mongoose.connect(process.env.MONGO_URI, { dbName: "spliteasy_test" });
  await Person.init();
  await Person.deleteMany({});
  await Expense.deleteMany({});

  server = app.listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});

after(async () => {
  await Person.deleteMany({});
  await Expense.deleteMany({});
  await mongoose.disconnect();
  server.close();
});

async function call(method, path, body) {
  const options = { method: method, headers: { "Content-Type": "application/json" } };
  if (body !== undefined) {
    options.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const response = await fetch(baseUrl + path, options);
  const data = await response.json();
  return { status: response.status, data: data };
}

const NO_SUCH_ID = "000000000000000000000000";

test("people: starts empty", async () => {
  const result = await call("GET", "/api/people");
  assert.equal(result.status, 200);
  assert.deepEqual(result.data, []);
});

test("people: add, reject duplicates and bad names", async () => {
  const aman = await call("POST", "/api/people", { name: "  Aman " });
  assert.equal(aman.status, 201);
  assert.equal(aman.data.name, "Aman");

  const duplicate = await call("POST", "/api/people", { name: "aman" });
  assert.equal(duplicate.status, 400);
  assert.match(duplicate.data.error, /already in the group/);

  const empty = await call("POST", "/api/people", { name: "   " });
  assert.equal(empty.status, 400);

  const missing = await call("POST", "/api/people", {});
  assert.equal(missing.status, 400);

  const tooLong = await call("POST", "/api/people", { name: "x".repeat(21) });
  assert.equal(tooLong.status, 400);

  const notJson = await call("POST", "/api/people", "{ this is not json");
  assert.equal(notJson.status, 400);
  assert.match(notJson.data.error, /valid JSON/);

  await call("POST", "/api/people", { name: "Riya" });
  await call("POST", "/api/people", { name: "Karan" });

  const list = await call("GET", "/api/people");
  assert.equal(list.status, 200);
  assert.deepEqual(list.data.map((p) => p.name), ["Aman", "Riya", "Karan"]);
});

test("expenses: validation", async () => {
  const noDescription = await call("POST", "/api/expenses", { amount: 100, paidBy: "Aman" });
  assert.equal(noDescription.status, 400);
  assert.match(noDescription.data.error, /Description/);

  const zero = await call("POST", "/api/expenses", { description: "X", amount: 0, paidBy: "Aman" });
  assert.equal(zero.status, 400);

  const negative = await call("POST", "/api/expenses", { description: "X", amount: -5, paidBy: "Aman" });
  assert.equal(negative.status, 400);

  const notANumber = await call("POST", "/api/expenses", { description: "X", amount: "abc", paidBy: "Aman" });
  assert.equal(notANumber.status, 400);

  const unknown = await call("POST", "/api/expenses", { description: "X", amount: 10, paidBy: "Nobody" });
  assert.equal(unknown.status, 400);
  assert.match(unknown.data.error, /Unknown person/);

  const noPayer = await call("POST", "/api/expenses", { description: "X", amount: 10 });
  assert.equal(noPayer.status, 400);

  const badDate = await call("POST", "/api/expenses", {
    description: "X",
    amount: 10,
    paidBy: "Aman",
    date: "not a date",
  });
  assert.equal(badDate.status, 400);
});

test("expenses: add, list newest first, edit, delete", async () => {
  const dinner = await call("POST", "/api/expenses", {
    description: "Dinner",
    amount: 900,
    paidBy: "aman",
    date: "2026-12-01T10:00:00Z",
  });
  assert.equal(dinner.status, 201);
  assert.equal(dinner.data.paidBy, "Aman"); // saved with the right capital letter
  assert.equal(dinner.data.amount, 900);

  const snacks = await call("POST", "/api/expenses", {
    description: "Snacks",
    amount: "300",
    paidBy: "Riya",
    date: "2026-12-05T10:00:00Z",
  });
  assert.equal(snacks.status, 201);
  assert.equal(snacks.data.amount, 300);

  const list = await call("GET", "/api/expenses");
  assert.equal(list.status, 200);
  assert.deepEqual(list.data.map((e) => e.description), ["Snacks", "Dinner"]);

  const edited = await call("PUT", "/api/expenses/" + dinner.data._id, {
    description: "Team dinner",
    amount: 1000,
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.description, "Team dinner");
  assert.equal(edited.data.amount, 1000);
  assert.equal(edited.data.paidBy, "Aman");

  const emptyEdit = await call("PUT", "/api/expenses/" + dinner.data._id, {});
  assert.equal(emptyEdit.status, 400);

  const badEdit = await call("PUT", "/api/expenses/" + dinner.data._id, { amount: -1 });
  assert.equal(badEdit.status, 400);

  const unknownPayer = await call("PUT", "/api/expenses/" + dinner.data._id, { paidBy: "Nobody" });
  assert.equal(unknownPayer.status, 400);

  const editMissing = await call("PUT", "/api/expenses/" + NO_SUCH_ID, { amount: 5 });
  assert.equal(editMissing.status, 404);

  const removed = await call("DELETE", "/api/expenses/" + snacks.data._id);
  assert.equal(removed.status, 200);

  const removedAgain = await call("DELETE", "/api/expenses/" + snacks.data._id);
  assert.equal(removedAgain.status, 404);

  const badId = await call("DELETE", "/api/expenses/not-an-id");
  assert.equal(badId.status, 400);
});

test("people: deleting a person also deletes their expenses", async () => {
  const people = (await call("GET", "/api/people")).data;
  let aman = null;
  for (const person of people) {
    if (person.name === "Aman") {
      aman = person;
    }
  }

  const removed = await call("DELETE", "/api/people/" + aman._id);
  assert.equal(removed.status, 200);
  assert.equal(removed.data.deletedExpenses, 1);

  const expenses = await call("GET", "/api/expenses");
  assert.equal(expenses.data.length, 0);

  const again = await call("DELETE", "/api/people/" + aman._id);
  assert.equal(again.status, 404);

  const badId = await call("DELETE", "/api/people/xyz");
  assert.equal(badId.status, 400);
});

test("unknown routes return 404 JSON", async () => {
  const result = await call("GET", "/api/nothing-here");
  assert.equal(result.status, 404);
});
