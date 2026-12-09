import { useState } from "react";
import { MIN_PEOPLE } from "../constants.js";
import { roundToPaise } from "../calculations.js";

export default function ExpenseForm({ people, onAddExpense }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [chosenPayerId, setChosenPayerId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const canAddExpenses = people.length >= MIN_PEOPLE;

  // If the chosen payer was removed, fall back to the first person.
  let payerId = chosenPayerId;
  let payerStillInGroup = false;
  for (const person of people) {
    if (person.id === chosenPayerId) {
      payerStillInGroup = true;
    }
  }
  if (!payerStillInGroup && people.length > 0) {
    payerId = people[0].id;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const cleanDescription = description.trim();
    const cleanAmount = roundToPaise(parseFloat(amount));

    if (cleanDescription === "") {
      setError("Say what the money was spent on.");
      return;
    }
    if (isNaN(cleanAmount) || cleanAmount <= 0) {
      setError("Enter an amount greater than 0.");
      return;
    }
    if (cleanAmount > 100000000) {
      setError("That amount is too large. Check the zeros.");
      return;
    }

    // paidBy is the person's name, which is what the API expects.
    let payerName = "";
    for (const person of people) {
      if (person.id === payerId) {
        payerName = person.name;
      }
    }

    setSaving(true);
    const problem = await onAddExpense({
      description: cleanDescription,
      amount: cleanAmount,
      paidBy: payerName,
    });
    setSaving(false);

    if (problem) {
      setError(problem);
      return;
    }

    setDescription("");
    setAmount("");
    setError("");
  }

  return (
    <section className="card" aria-labelledby="expense-heading">
      <h2 id="expense-heading">Add an expense</h2>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={!canAddExpenses} className="form-fields">
          <div className="field">
            <label htmlFor="expense-description">What was it for?</label>
            <input
              id="expense-description"
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Dinner, cab, tickets"
              autoComplete="off"
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="expense-amount">Amount (&#8377;)</label>
              <input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0"
              />
            </div>

            <div className="field">
              <label htmlFor="expense-payer">Who paid?</label>
              <select
                id="expense-payer"
                value={payerId}
                onChange={(event) => setChosenPayerId(event.target.value)}
              >
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? "Saving..." : "Add expense"}
          </button>
        </fieldset>
      </form>

      {error && (
        <p className="message error" role="alert">
          {error}
        </p>
      )}
      {!canAddExpenses && (
        <p className="message">Add your friends above, then log what each person paid.</p>
      )}
    </section>
  );
}
