import Avatar from "./Avatar.jsx";
import { formatMoney } from "../calculations.js";

export default function SettleUp({ payments }) {
  return (
    <section className="card" aria-labelledby="settle-heading">
      <h2 id="settle-heading">Settle up</h2>

      {payments.length === 0 && <p className="message">Everyone is square. Nobody owes anything.</p>}

      {payments.length > 0 && (
        <ul className="payment-list">
          {payments.map((payment) => (
            <li key={payment.from.id + "-" + payment.to.id} className="payment-row">
              <Avatar person={payment.from} size="small" />
              <p className="payment-text">
                <strong>{payment.from.name}</strong> pays <strong>{payment.to.name}</strong>
              </p>
              <Avatar person={payment.to} size="small" />
              <p className="payment-amount">{formatMoney(payment.amount)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
