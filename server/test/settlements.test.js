// Unit tests for the settle-up maths. No database needed.
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateBalances, calculateSettlements } from "../src/settlements.js";

// Applies the payments to the balances and returns what is left, in paise.
// After a correct settle-up, everyone is at zero.
function leftoverAfterPayments(members, expenses) {
  const summary = calculateBalances(members, expenses);
  const payments = calculateSettlements(members, expenses);

  const left = {};
  for (const row of summary.balances) {
    left[row.name] = Math.round(row.balance * 100);
  }
  for (const payment of payments) {
    left[payment.from] += Math.round(payment.amount * 100); // the debtor pays, so their debt shrinks
    left[payment.to] -= Math.round(payment.amount * 100); // the creditor receives, so what they are owed shrinks
  }
  return left;
}

function assertEveryoneAtZero(members, expenses) {
  const left = leftoverAfterPayments(members, expenses);
  for (const name of members) {
    assert.equal(left[name], 0, name + " should be at zero after the payments");
  }
}

// ---- The four cases from the brief ----

test("case 1: three people (Aman 900, Riya 300, Karan 0)", () => {
  const members = ["Aman", "Riya", "Karan"];
  const expenses = [
    { paidBy: "Aman", amount: 900 },
    { paidBy: "Riya", amount: 300 },
  ];

  const summary = calculateBalances(members, expenses);
  assert.equal(summary.total, 1200);
  assert.equal(summary.share, 400);
  assert.deepEqual(summary.balances, [
    { name: "Aman", paid: 900, balance: 500 },
    { name: "Riya", paid: 300, balance: -100 },
    { name: "Karan", paid: 0, balance: -400 },
  ]);

  assert.deepEqual(calculateSettlements(members, expenses), [
    { from: "Karan", to: "Aman", amount: 400 },
    { from: "Riya", to: "Aman", amount: 100 },
  ]);
  assertEveryoneAtZero(members, expenses);
});

test("case 2: four people (A 1000, B 600, C and D 0)", () => {
  const members = ["A", "B", "C", "D"];
  const expenses = [
    { paidBy: "A", amount: 1000 },
    { paidBy: "B", amount: 600 },
  ];

  const summary = calculateBalances(members, expenses);
  assert.equal(summary.total, 1600);
  assert.equal(summary.share, 400);
  assert.deepEqual(
    summary.balances.map((row) => row.balance),
    [600, 200, -400, -400]
  );

  const payments = calculateSettlements(members, expenses);
  assert.equal(payments.length, 3);
  assertEveryoneAtZero(members, expenses);
});

test("case 3: already even, so no payments", () => {
  const members = ["A", "B", "C"];
  const expenses = [
    { paidBy: "A", amount: 100 },
    { paidBy: "B", amount: 100 },
    { paidBy: "C", amount: 100 },
  ];

  assert.deepEqual(calculateSettlements(members, expenses), []);
  const summary = calculateBalances(members, expenses);
  assert.equal(summary.share, 100);
  assert.deepEqual(
    summary.balances.map((row) => row.balance),
    [0, 0, 0]
  );
});

test("case 4: no expenses, so no payments and no crash", () => {
  const members = ["A", "B"];

  assert.deepEqual(calculateSettlements(members, []), []);
  assert.deepEqual(calculateBalances(members, []), {
    total: 0,
    share: 0,
    balances: [
      { name: "A", paid: 0, balance: 0 },
      { name: "B", paid: 0, balance: 0 },
    ],
  });
});

// ---- Extra checks ----

test("rounding: 100 between 3 people never makes a fake payment", () => {
  const members = ["A", "B", "C"];
  const expenses = [{ paidBy: "A", amount: 100 }];

  const payments = calculateSettlements(members, expenses);
  assert.equal(payments.length, 2);
  for (const payment of payments) {
    assert.ok(payment.amount >= 0.01);
    assert.equal(payment.amount, Math.round(payment.amount * 100) / 100);
  }
  assertEveryoneAtZero(members, expenses);
});

test("floating point: 0.1 + 0.2 style amounts stay exact", () => {
  const members = ["A", "B"];
  const expenses = [
    { paidBy: "A", amount: 0.1 },
    { paidBy: "A", amount: 0.2 },
  ];

  const summary = calculateBalances(members, expenses);
  assert.equal(summary.total, 0.3);
  assert.equal(summary.share, 0.15);
  assertEveryoneAtZero(members, expenses);
});

test("never more than (members - 1) payments, and always settles to zero", () => {
  const members = ["A", "B", "C", "D", "E", "F"];
  const amounts = [12.5, 340, 99.99, 0.01, 1500.5, 77.77, 5, 260.25, 18.4, 1000];

  // A few different mixes of who paid what.
  for (let start = 0; start < 6; start++) {
    const expenses = [];
    for (let i = 0; i < amounts.length; i++) {
      expenses.push({ paidBy: members[(start + i * 2) % members.length], amount: amounts[i] });
    }

    const payments = calculateSettlements(members, expenses);
    assert.ok(payments.length <= members.length - 1);
    assertEveryoneAtZero(members, expenses);
  }
});

test("an expense paid by a non-member is ignored", () => {
  const members = ["A", "B"];
  const expenses = [
    { paidBy: "A", amount: 100 },
    { paidBy: "Stranger", amount: 500 },
  ];

  const summary = calculateBalances(members, expenses);
  assert.equal(summary.total, 100);
  assert.deepEqual(calculateSettlements(members, expenses), [{ from: "B", to: "A", amount: 50 }]);
});

test("a group with no members does not crash", () => {
  assert.deepEqual(calculateSettlements([], []), []);
  assert.deepEqual(calculateBalances([], []), { total: 0, share: 0, balances: [] });
});
