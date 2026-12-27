// The settle-up maths. These are pure functions: no database, no Express,
// so they are easy to test.
//
//   members  - list of names, e.g. ["Aman", "Riya", "Karan"]
//   expenses - list of { paidBy, amount }, e.g. [{ paidBy: "Aman", amount: 900 }]
//
// Money is counted in paise (whole numbers) inside, so 0.1 + 0.2 style
// floating point mistakes can never create a fake payment.

function toPaise(rupees) {
  return Math.round(rupees * 100);
}

function toRupees(paise) {
  return paise / 100;
}

// Works out what everyone paid and what each balance is, in paise.
// An expense paid by someone who is not in `members` is ignored.
function getPaiseBalances(members, expenses) {
  const paid = [];
  for (let i = 0; i < members.length; i++) {
    paid.push(0);
  }

  let total = 0;
  for (const expense of expenses) {
    const index = members.indexOf(expense.paidBy);
    if (index === -1) {
      continue;
    }
    const amount = toPaise(expense.amount);
    paid[index] += amount;
    total += amount;
  }

  // Split the total so the shares add up to the total exactly.
  // If it does not divide evenly (100.00 between 3), the first few
  // members take one extra paisa each.
  const balance = [];
  if (members.length > 0) {
    const baseShare = Math.floor(total / members.length);
    const extraPaise = total - baseShare * members.length;
    for (let i = 0; i < members.length; i++) {
      const share = baseShare + (i < extraPaise ? 1 : 0);
      balance.push(paid[i] - share);
    }
  }

  return { total: total, paid: paid, balance: balance };
}

// Total, share per person, and each member's balance.
// Positive balance = is owed money. Negative balance = owes money.
export function calculateBalances(members, expenses) {
  const result = getPaiseBalances(members, expenses);

  const balances = [];
  for (let i = 0; i < members.length; i++) {
    balances.push({
      name: members[i],
      paid: toRupees(result.paid[i]),
      balance: toRupees(result.balance[i]),
    });
  }

  let share = 0;
  if (members.length > 0) {
    share = toRupees(Math.round(result.total / members.length));
  }

  return { total: toRupees(result.total), share: share, balances: balances };
}

function indexOfLargest(people) {
  let best = 0;
  for (let i = 1; i < people.length; i++) {
    if (people[i].amount > people[best].amount) {
      best = i;
    }
  }
  return best;
}

// Who pays whom. The person who owes the most pays the person who is owed
// the most, the smaller of the two amounts. Repeat until everyone is square.
// That is at most (members - 1) payments.
export function calculateSettlements(members, expenses) {
  const result = getPaiseBalances(members, expenses);

  const debtors = [];
  const creditors = [];
  for (let i = 0; i < members.length; i++) {
    if (result.balance[i] < 0) {
      debtors.push({ name: members[i], amount: -result.balance[i] });
    } else if (result.balance[i] > 0) {
      creditors.push({ name: members[i], amount: result.balance[i] });
    }
  }

  const payments = [];
  while (debtors.length > 0 && creditors.length > 0) {
    const d = indexOfLargest(debtors);
    const c = indexOfLargest(creditors);
    const amount = Math.min(debtors[d].amount, creditors[c].amount);

    payments.push({
      from: debtors[d].name,
      to: creditors[c].name,
      amount: toRupees(amount),
    });

    debtors[d].amount -= amount;
    creditors[c].amount -= amount;

    if (debtors[d].amount === 0) {
      debtors.splice(d, 1);
    }
    if (creditors[c].amount === 0) {
      creditors.splice(c, 1);
    }
  }

  return payments;
}
