import { useState } from "react";

export default function ExpenseForm({ members, onAddExpense }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payer, setPayer] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Until someone is picked, the first member is the payer.
  const chosenPayer = members.includes(payer) ? payer : members[0];

  async function handleSubmit(event) {
    event.preventDefault();

    const cleanDescription = description.trim();
    const cleanAmount = Math.round(parseFloat(amount) * 100) / 100;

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

    setSaving(true);
    const problem = await onAddExpense({
      description: cleanDescription,
      amount: cleanAmount,
      paidBy: chosenPayer,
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

      <form onSubmit={handleSubmit} className="form-fields">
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
              value={chosenPayer}
              onChange={(event) => setPayer(event.target.value)}
            >
              {members.map((member) => (
                <option key={member} value={member}>
                  {member}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? "Saving..." : "Add expense"}
        </button>
      </form>

      {error && (
        <p className="message error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
