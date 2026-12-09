import { formatMoney } from "../calculations.js";

export default function Summary({ total, share, peopleCount }) {
  return (
    <section className="card summary" aria-label="Totals">
      <div className="summary-item">
        <p className="summary-label">Total spent</p>
        <p className="summary-number">{formatMoney(total)}</p>
      </div>
      <div className="summary-item">
        <p className="summary-label">
          Each person's share{peopleCount > 0 ? " (split " + peopleCount + " ways)" : ""}
        </p>
        <p className="summary-number">{formatMoney(share)}</p>
      </div>
    </section>
  );
}
