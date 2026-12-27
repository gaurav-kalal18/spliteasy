import Avatar from "./Avatar.jsx";
import { colorForMember, formatMoney } from "../format.js";

// payments come from the server: [{ from, to, amount }]
export default function SettleUp({ payments, members, hasExpenses }) {
  return (
    <section className="card" aria-labelledby="settle-heading">
      <div className="card-head">
        <h2 id="settle-heading">Settle up</h2>
        {payments.length > 0 && (
          <span className="count">
            {payments.length} {payments.length === 1 ? "payment" : "payments"}
          </span>
        )}
      </div>

      {payments.length === 0 && hasExpenses && (
        <p className="all-settled">All settled. Nobody owes anything.</p>
      )}
      {payments.length === 0 && !hasExpenses && (
        <p className="message">Nothing to settle yet. Add an expense to see who pays whom.</p>
      )}

      {payments.length > 0 && (
        <ul className="payment-list">
          {payments.map((payment) => (
            <li key={payment.from + "-" + payment.to} className="payment-row">
              <Avatar name={payment.from} color={colorForMember(members, payment.from)} size="small" />
              <p className="payment-text">
                <strong>{payment.from}</strong> pays <strong>{payment.to}</strong>
              </p>
              <Avatar name={payment.to} color={colorForMember(members, payment.to)} size="small" />
              <p className="payment-amount">{formatMoney(payment.amount)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
