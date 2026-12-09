// All the money logic lives here, away from React, so it is easy to test.
// Totals are always calculated from the expenses array. They are never stored.

export function roundToPaise(value) {
  return Math.round(value * 100) / 100;
}

export function getTotalSpent(expenses) {
  let total = 0;
  for (const expense of expenses) {
    total += expense.amount;
  }
  return total;
}

export function getSharePerPerson(total, peopleCount) {
  if (peopleCount === 0) {
    return 0;
  }
  return total / peopleCount;
}

// One row per person: how much they paid, and paid minus equal share.
// Positive balance = is owed money. Negative balance = owes money.
export function getBalances(people, expenses) {
  const total = getTotalSpent(expenses);
  const share = getSharePerPerson(total, people.length);
  const rows = [];

  for (const person of people) {
    let paid = 0;
    for (const expense of expenses) {
      if (expense.paidBy === person.name) {
        paid += expense.amount;
      }
    }
    rows.push({
      person: person,
      paid: roundToPaise(paid),
      balance: roundToPaise(paid - share),
    });
  }

  return rows;
}

// Turns balances into a short list of "X pays Y" payments.
// Biggest debtor pays the biggest creditor first, until everyone is square.
export function getSettlements(balanceRows) {
  const debtors = [];
  const creditors = [];

  for (const row of balanceRows) {
    if (row.balance < 0) {
      debtors.push({ person: row.person, amount: -row.balance });
    } else if (row.balance > 0) {
      creditors.push({ person: row.person, amount: row.balance });
    }
  }

  debtors.sort(byAmountDescending);
  creditors.sort(byAmountDescending);

  const payments = [];
  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const amount = Math.min(debtors[d].amount, creditors[c].amount);

    payments.push({
      from: debtors[d].person,
      to: creditors[c].person,
      amount: amount,
    });

    debtors[d].amount = roundToPaise(debtors[d].amount - amount);
    creditors[c].amount = roundToPaise(creditors[c].amount - amount);

    if (debtors[d].amount === 0) {
      d++;
    }
    if (creditors[c].amount === 0) {
      c++;
    }
  }

  return payments;
}

function byAmountDescending(a, b) {
  return b.amount - a.amount;
}

export function findPersonByName(people, name) {
  for (const person of people) {
    if (person.name === name) {
      return person;
    }
  }
  return null;
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export function formatMoney(amount) {
  return (
    "\u20B9" +
    amount.toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  );
}
