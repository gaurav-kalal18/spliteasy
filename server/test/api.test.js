// Integration test for the whole API: login, groups, expenses, settle-up.
// Run with: npm test   (needs MONGO_URI in server/.env, or in the environment)
//
// It uses a separate database called "spliteasy_test", so your real data is never touched.

import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Group from "../src/models/Group.js";
import Expense from "../src/models/Expense.js";

let server;
let baseUrl;

before(async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set. Add it to server/.env first.");
  }
  process.env.JWT_SECRET = "test-secret-for-the-test-suite";
  process.env.CLIENT_URL = "http://localhost:5173";

  await mongoose.connect(process.env.MONGO_URI, { dbName: "spliteasy_test" });
  await User.init();
  await User.deleteMany({});
  await Group.deleteMany({});
  await Expense.deleteMany({});

  server = app.listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});

after(async () => {
  await User.deleteMany({});
  await Group.deleteMany({});
  await Expense.deleteMany({});
  await mongoose.disconnect();
  server.close();
});

// Sends a request. Pass a token to log in, a body for JSON.
async function call(method, path, body, token, extraHeaders) {
  const headers = { "Content-Type": "application/json", ...extraHeaders };
  if (token) {
    headers.Authorization = "Bearer " + token;
  }
  const options = { method: method, headers: headers };
  if (body !== undefined) {
    options.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const response = await fetch(baseUrl + path, options);
  const data = await response.json();
  return { status: response.status, data: data, headers: response.headers };
}

const NO_SUCH_ID = "000000000000000000000000";
let aliceToken = "";
let bobToken = "";
let groupId = "";

// ---------- health ----------

test("health route works without a login", async () => {
  const result = await call("GET", "/api/health");
  assert.equal(result.status, 200);
  assert.equal(result.data.status, "ok");
});

// ---------- register and login ----------

test("register: creates an account and returns a token, never the password", async () => {
  const result = await call("POST", "/api/auth/register", {
    name: "Alice",
    email: "  Alice@Example.COM ",
    password: "secret123",
  });
  assert.equal(result.status, 201);
  assert.ok(result.data.token);
  assert.equal(result.data.user.email, "alice@example.com");
  assert.equal(result.data.user.name, "Alice");
  assert.equal(JSON.stringify(result.data).includes("secret123"), false);
  assert.equal(result.data.user.passwordHash, undefined);
  assert.equal(result.data.user.password, undefined);
  aliceToken = result.data.token;

  // In the database it is a bcrypt hash, not the password
  const stored = await User.findOne({ email: "alice@example.com" }).select("+passwordHash");
  assert.notEqual(stored.passwordHash, "secret123");
  assert.match(stored.passwordHash, /^\$2[aby]\$/);
});

test("register: rejects duplicates and bad input", async () => {
  const duplicate = await call("POST", "/api/auth/register", {
    name: "Alice 2",
    email: "alice@example.com",
    password: "another123",
  });
  assert.equal(duplicate.status, 400);
  assert.match(duplicate.data.error, /already registered/);

  const shortPassword = await call("POST", "/api/auth/register", {
    name: "Bob", email: "bob@example.com", password: "123",
  });
  assert.equal(shortPassword.status, 400);

  const badEmail = await call("POST", "/api/auth/register", {
    name: "Bob", email: "not-an-email", password: "secret123",
  });
  assert.equal(badEmail.status, 400);

  const noName = await call("POST", "/api/auth/register", {
    email: "bob@example.com", password: "secret123",
  });
  assert.equal(noName.status, 400);

  const noBody = await call("POST", "/api/auth/register");
  assert.equal(noBody.status, 400);
});

test("login: right password works, wrong password and unknown email are 401", async () => {
  const good = await call("POST", "/api/auth/login", { email: "ALICE@example.com", password: "secret123" });
  assert.equal(good.status, 200);
  assert.ok(good.data.token);

  const wrongPassword = await call("POST", "/api/auth/login", { email: "alice@example.com", password: "nope-nope" });
  assert.equal(wrongPassword.status, 401);

  const unknownEmail = await call("POST", "/api/auth/login", { email: "ghost@example.com", password: "secret123" });
  assert.equal(unknownEmail.status, 401);
  assert.equal(unknownEmail.data.error, wrongPassword.data.error);

  const missing = await call("POST", "/api/auth/login", { email: "alice@example.com" });
  assert.equal(missing.status, 400);
});

test("me: needs a valid token", async () => {
  const noToken = await call("GET", "/api/auth/me");
  assert.equal(noToken.status, 401);

  const badToken = await call("GET", "/api/auth/me", undefined, "this.is.not-a-token");
  assert.equal(badToken.status, 401);

  const good = await call("GET", "/api/auth/me", undefined, aliceToken);
  assert.equal(good.status, 200);
  assert.equal(good.data.user.email, "alice@example.com");
  assert.equal(JSON.stringify(good.data).includes("passwordHash"), false);
});

test("every group and expense route returns 401 without a token", async () => {
  const routes = [
    ["GET", "/api/groups"],
    ["POST", "/api/groups"],
    ["GET", "/api/groups/" + NO_SUCH_ID],
    ["DELETE", "/api/groups/" + NO_SUCH_ID],
    ["GET", "/api/groups/" + NO_SUCH_ID + "/settlements"],
    ["GET", "/api/groups/" + NO_SUCH_ID + "/expenses"],
    ["POST", "/api/groups/" + NO_SUCH_ID + "/expenses"],
    ["PUT", "/api/groups/" + NO_SUCH_ID + "/expenses/" + NO_SUCH_ID],
    ["DELETE", "/api/groups/" + NO_SUCH_ID + "/expenses/" + NO_SUCH_ID],
  ];
  for (const route of routes) {
    const result = await call(route[0], route[1], route[0] === "GET" || route[0] === "DELETE" ? undefined : {});
    assert.equal(result.status, 401, route[0] + " " + route[1] + " should need a login");
  }
});

// ---------- groups ----------

test("groups: create, validate, list", async () => {
  const created = await call("POST", "/api/groups", { name: "Weekend trip", members: ["Aman", "Riya", "Karan"] }, aliceToken);
  assert.equal(created.status, 201);
  assert.deepEqual(created.data.members, ["Aman", "Riya", "Karan"]);
  groupId = created.data._id;

  const oneMember = await call("POST", "/api/groups", { name: "Solo", members: ["Aman"] }, aliceToken);
  assert.equal(oneMember.status, 400);

  const sevenMembers = await call("POST", "/api/groups", { name: "Crowd", members: ["a", "b", "c", "d", "e", "f", "g"] }, aliceToken);
  assert.equal(sevenMembers.status, 400);

  const twice = await call("POST", "/api/groups", { name: "Twins", members: ["Aman", "aman"] }, aliceToken);
  assert.equal(twice.status, 400);

  const noName = await call("POST", "/api/groups", { name: "  ", members: ["A", "B"] }, aliceToken);
  assert.equal(noName.status, 400);

  const notAList = await call("POST", "/api/groups", { name: "X", members: "Aman, Riya" }, aliceToken);
  assert.equal(notAList.status, 400);

  const list = await call("GET", "/api/groups", undefined, aliceToken);
  assert.equal(list.status, 200);
  assert.equal(list.data.length, 1);
  assert.equal(list.data[0].name, "Weekend trip");
});

test("ownership: a second account sees nothing of the first account's data", async () => {
  const bob = await call("POST", "/api/auth/register", { name: "Bob", email: "bob@example.com", password: "bobpass1" });
  assert.equal(bob.status, 201);
  bobToken = bob.data.token;

  const bobList = await call("GET", "/api/groups", undefined, bobToken);
  assert.equal(bobList.status, 200);
  assert.deepEqual(bobList.data, []);

  // Bob guesses Alice's group id: every route says 404, same as for an id that does not exist
  const attempts = [
    ["GET", "/api/groups/" + groupId],
    ["DELETE", "/api/groups/" + groupId],
    ["GET", "/api/groups/" + groupId + "/settlements"],
    ["GET", "/api/groups/" + groupId + "/expenses"],
    ["POST", "/api/groups/" + groupId + "/expenses", { description: "Hack", amount: 5, paidBy: "Aman" }],
  ];
  for (const attempt of attempts) {
    const result = await call(attempt[0], attempt[1], attempt[2], bobToken);
    assert.equal(result.status, 404, attempt[0] + " " + attempt[1] + " should be 404 for another user");
  }
  const missing = await call("GET", "/api/groups/" + NO_SUCH_ID, undefined, bobToken);
  assert.equal(missing.status, 404);

  // And Alice's group is untouched
  const aliceList = await call("GET", "/api/groups", undefined, aliceToken);
  assert.equal(aliceList.data.length, 1);
});

// ---------- expenses inside a group ----------

test("expenses: validation", async () => {
  const path = "/api/groups/" + groupId + "/expenses";

  const noDescription = await call("POST", path, { amount: 100, paidBy: "Aman" }, aliceToken);
  assert.equal(noDescription.status, 400);
  assert.match(noDescription.data.error, /Description/);

  const zero = await call("POST", path, { description: "X", amount: 0, paidBy: "Aman" }, aliceToken);
  assert.equal(zero.status, 400);

  const negative = await call("POST", path, { description: "X", amount: -5, paidBy: "Aman" }, aliceToken);
  assert.equal(negative.status, 400);

  const notANumber = await call("POST", path, { description: "X", amount: "abc", paidBy: "Aman" }, aliceToken);
  assert.equal(notANumber.status, 400);

  const notMember = await call("POST", path, { description: "X", amount: 10, paidBy: "Nobody" }, aliceToken);
  assert.equal(notMember.status, 400);
  assert.match(notMember.data.error, /not a member/);

  const noPayer = await call("POST", path, { description: "X", amount: 10 }, aliceToken);
  assert.equal(noPayer.status, 400);

  const badDate = await call("POST", path, { description: "X", amount: 10, paidBy: "Aman", date: "not a date" }, aliceToken);
  assert.equal(badDate.status, 400);

  const noBody = await call("POST", path, undefined, aliceToken);
  assert.equal(noBody.status, 400);

  const badGroupId = await call("GET", "/api/groups/abc/expenses", undefined, aliceToken);
  assert.equal(badGroupId.status, 400);
});

let dinnerId = "";
let snacksId = "";

test("expenses: add, list newest first, edit, delete", async () => {
  const path = "/api/groups/" + groupId + "/expenses";

  const dinner = await call("POST", path, { description: "Dinner", amount: 900, paidBy: "aman", date: "2026-12-01T10:00:00Z" }, aliceToken);
  assert.equal(dinner.status, 201);
  assert.equal(dinner.data.paidBy, "Aman");
  dinnerId = dinner.data._id;

  const snacks = await call("POST", path, { description: "Snacks", amount: "300", paidBy: "Riya", date: "2026-12-05T10:00:00Z" }, aliceToken);
  assert.equal(snacks.status, 201);
  assert.equal(snacks.data.amount, 300);
  snacksId = snacks.data._id;

  const list = await call("GET", path, undefined, aliceToken);
  assert.equal(list.status, 200);
  assert.deepEqual(list.data.map((e) => e.description), ["Snacks", "Dinner"]);

  const edited = await call("PUT", path + "/" + dinnerId, { description: "Team dinner", amount: 1000 }, aliceToken);
  assert.equal(edited.status, 200);
  assert.equal(edited.data.description, "Team dinner");
  assert.equal(edited.data.amount, 1000);

  assert.equal((await call("PUT", path + "/" + dinnerId, {}, aliceToken)).status, 400);
  assert.equal((await call("PUT", path + "/" + dinnerId, { amount: -1 }, aliceToken)).status, 400);
  assert.equal((await call("PUT", path + "/" + dinnerId, { paidBy: "Nobody" }, aliceToken)).status, 400);
  assert.equal((await call("PUT", path + "/" + NO_SUCH_ID, { amount: 5 }, aliceToken)).status, 404);

  // put the dinner back to 900 for the settle-up test
  await call("PUT", path + "/" + dinnerId, { description: "Dinner", amount: 900 }, aliceToken);
});

test("expenses: an expense id from another group is 404", async () => {
  const other = await call("POST", "/api/groups", { name: "Flat", members: ["Aman", "Riya"] }, aliceToken);
  const otherPath = "/api/groups/" + other.data._id + "/expenses";

  assert.equal((await call("PUT", otherPath + "/" + dinnerId, { amount: 5 }, aliceToken)).status, 404);
  assert.equal((await call("DELETE", otherPath + "/" + dinnerId, undefined, aliceToken)).status, 404);

  await call("DELETE", "/api/groups/" + other.data._id, undefined, aliceToken);
});

// ---------- settle-up ----------

test("settlements: the brief's example (Aman 900, Riya 300, Karan 0)", async () => {
  const result = await call("GET", "/api/groups/" + groupId + "/settlements", undefined, aliceToken);
  assert.equal(result.status, 200);
  assert.equal(result.data.total, 1200);
  assert.equal(result.data.share, 400);
  assert.deepEqual(result.data.balances, [
    { name: "Aman", paid: 900, balance: 500 },
    { name: "Riya", paid: 300, balance: -100 },
    { name: "Karan", paid: 0, balance: -400 },
  ]);
  assert.deepEqual(result.data.payments, [
    { from: "Karan", to: "Aman", amount: 400 },
    { from: "Riya", to: "Aman", amount: 100 },
  ]);
});

test("settlements: a group with no expenses has no payments", async () => {
  const empty = await call("POST", "/api/groups", { name: "Empty", members: ["A", "B"] }, aliceToken);
  const result = await call("GET", "/api/groups/" + empty.data._id + "/settlements", undefined, aliceToken);
  assert.equal(result.status, 200);
  assert.equal(result.data.total, 0);
  assert.deepEqual(result.data.payments, []);
  await call("DELETE", "/api/groups/" + empty.data._id, undefined, aliceToken);
});

test("expenses: delete one", async () => {
  const path = "/api/groups/" + groupId + "/expenses";
  assert.equal((await call("DELETE", path + "/" + snacksId, undefined, aliceToken)).status, 200);
  assert.equal((await call("DELETE", path + "/" + snacksId, undefined, aliceToken)).status, 404);
  assert.equal((await call("DELETE", path + "/abc", undefined, aliceToken)).status, 400);
});

// ---------- deleting a group, CORS ----------

test("groups: deleting a group deletes its expenses", async () => {
  const removed = await call("DELETE", "/api/groups/" + groupId, undefined, aliceToken);
  assert.equal(removed.status, 200);
  assert.equal(removed.data.deletedExpenses, 1);

  assert.equal(await Expense.countDocuments({ group: groupId }), 0);
  assert.equal((await call("DELETE", "/api/groups/" + groupId, undefined, aliceToken)).status, 404);
});

test("CORS: only CLIENT_URL is allowed in a browser", async () => {
  const allowed = await call("GET", "/api/health", undefined, undefined, { Origin: "http://localhost:5173" });
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");

  const blocked = await call("GET", "/api/health", undefined, undefined, { Origin: "https://evil.example.com" });
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);
});

test("unknown routes and bad JSON return JSON errors", async () => {
  assert.equal((await call("GET", "/api/nothing-here")).status, 404);

  const badJson = await call("POST", "/api/auth/login", "{ not json");
  assert.equal(badJson.status, 400);
  assert.match(badJson.data.error, /valid JSON/);
});
