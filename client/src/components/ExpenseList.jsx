import { useState } from "react";
import Avatar from "./Avatar.jsx";
import { findPersonByName, formatMoney, formatDate } from "../calculations.js";

// The server already sends expenses newest first.
export default function ExpenseList({ expenses, people, onDeleteExpense }) {
  const [deletingId, setDeletingId] = useState("");

  async function handleDelete(expenseId) {
    setDeletingId(expenseId);
    await onDeleteExpense(expenseId);
    setDeletingId("");
  }

  return (
    <section className="card" aria-labelledby="list-heading">
      <div className="card-head">
        <h2 id="list-heading">Expenses</h2>
        <span className="count">
          {expenses.length} {expenses.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {expenses.length === 0 && (
        <p className="message">Nothing logged yet. Add the first expense using the form.</p>
      )}

      {expenses.length > 0 && (
        <ul className="expense-list">
          {expenses.map((expense) => {
            const payer = findPersonByName(people, expense.paidBy);
            return (
              <li key={expense.id} className="expense-row">
                {payer && <Avatar person={payer} />}
                <div className="expense-text">
                  <p className="expense-title">{expense.description}</p>
                  <p className="expense-sub">
                    {expense.paidBy} paid on {formatDate(expense.date)}
                  </p>
                </div>
                <p className="expense-amount">{formatMoney(expense.amount)}</p>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => handleDelete(expense.id)}
                  disabled={deletingId === expense.id}
                  aria-label={"Delete " + expense.description}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
