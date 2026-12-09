// Run with: npm test
import {
  getTotalSpent,
  getSharePerPerson,
  getBalances,
  getSettlements,
} from "./calculations.js";

let failures = 0;

function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((ok ? "PASS  " : "FAIL  ") + label);
  if (!ok) {
    console.log("   expected:", JSON.stringify(expected));
    console.log("   actual:  ", JSON.stringify(actual));
    failures++;
  }
}

// The example from the Week 1 brief
const aman = { id: "a", name: "Aman" };
const riya = { id: "r", name: "Riya" };
const karan = { id: "k", name: "Karan" };
const people = [aman, riya, karan];
const expenses = [
  { id: "1", description: "Dinner", amount: 900, paidBy: "Aman" },
  { id: "2", description: "Snacks", amount: 300, paidBy: "Riya" },
];

const total = getTotalSpent(expenses);
check("total spent is 1200", total, 1200);
check("share per person is 400", getSharePerPerson(total, people.length), 400);

const rows = getBalances(people, expenses);
check("Aman is owed 500", rows[0].balance, 500);
check("Riya owes 100", rows[1].balance, -100);
check("Karan owes 400", rows[2].balance, -400);

const payments = getSettlements(rows);
const summary = [];
for (const p of payments) {
  summary.push(p.from.name + " pays " + p.to.name + " " + p.amount);
}
check("settle-up payments", summary, ["Karan pays Aman 400", "Riya pays Aman 100"]);

// Uneven split: 100 between 3 people must still finish and add up
const trio = [aman, riya, karan];
const oddExpenses = [{ id: "9", description: "Cab", amount: 100, paidBy: "Aman" }];
const oddRows = getBalances(trio, oddExpenses);
const oddPayments = getSettlements(oddRows);
check("uneven split gives 2 payments", oddPayments.length, 2);

// Nothing spent yet
check("no expenses means zero total", getTotalSpent([]), 0);
check("no people means zero share", getSharePerPerson(500, 0), 0);

if (failures > 0) {
  console.log("\n" + failures + " check(s) failed");
  process.exit(1);
}
console.log("\nAll checks passed");
